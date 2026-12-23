import { Request, Response } from 'express';
import { FilterQuery } from 'mongoose';
import { Part, IPart, PartType } from '../models/Part.model';
import { env } from '../config/env';
import { ApiResponse } from '../utils/ApiResponse';

type ChatMessage = { role: 'user' | 'assistant'; content: string };
type SearchPartsInput = {
  year: number;
  make: string;
  model: string;
  partType: PartType;
  keywords?: string;
};
type AssistantPart = {
  id: string;
  catalogId: string;
  title: string;
  part: string;
  partType: PartType;
  make: string;
  model: string;
  trim: string;
  year: number;
  currency: string;
  availability: string;
  productType: string;
  condition: string;
  description: string;
  images: string[];
  price: number;
};
type OpenAiToolCall = { id: string; function: { name: string; arguments: string } };
type OpenAiMessage = { role: 'assistant'; content: string | null; tool_calls?: OpenAiToolCall[] };
type OpenAiResponse = { choices?: Array<{ message?: OpenAiMessage }> };

const requestTimes = new Map<string, number[]>();
const MAX_MESSAGE_LENGTH = 1200;
const MAX_HISTORY = 12;

const systemPrompt = `You are Automobilic's friendly part-finding assistant. Help shoppers find products in the store catalog.
The current catalog lists only engine and transmission assemblies. If someone asks for another kind of part, explain that the catalog currently lists engines and transmissions, and offer to search those.
For a vehicle search, first find out whether the shopper needs an engine or a transmission. After they choose, ask them to type the vehicle year, make, and model, with “2024 Kia Sportage” as an example. They can provide all three together or across messages. If details are partial, ask only for what is missing; never guess. For example, “2024 Kia” is missing the model, and “2014 Sportage” is missing the make.
Call search_parts only after you have the part type and all three vehicle details. You may include specific engine/transmission wording as keywords when it helps narrow results. Only describe products returned by the tool. If there are no results, say no exact listing was found and ask whether they want to try a different vehicle/category or contact support. Do not make up prices, inventory, compatibility, warranties, or product URLs. Keep replies brief and conversational.`;

const tools = [{
  type: 'function',
  function: {
    name: 'search_parts',
    description: 'Search the real parts catalog for a vehicle and an engine or transmission.',
    parameters: {
      type: 'object',
      properties: {
        year: { type: 'integer', description: 'Vehicle model year.' },
        make: { type: 'string', description: 'Vehicle make.' },
        model: { type: 'string', description: 'Vehicle model.' },
        partType: { type: 'string', enum: ['engine', 'transmission'] },
        keywords: { type: 'string', description: 'Optional words that describe the requested assembly.' },
      },
      required: ['year', 'make', 'model', 'partType'],
      additionalProperties: false,
    },
  },
}];

function takeRateLimit(ip: string): boolean {
  const now = Date.now();
  if (requestTimes.size > 5000) {
    for (const [key, timestamps] of requestTimes) {
      if (!timestamps.some((timestamp) => now - timestamp < 60_000)) requestTimes.delete(key);
    }
  }
  const recent = (requestTimes.get(ip) ?? []).filter((timestamp) => now - timestamp < 60_000);
  if (recent.length >= 12) {
    requestTimes.set(ip, recent);
    return false;
  }
  recent.push(now);
  requestTimes.set(ip, recent);
  return true;
}

function cleanString(value: unknown, maxLength = 80): string | null {
  if (typeof value !== 'string') return null;
  const result = value.trim();
  return result.length > 0 && result.length <= maxLength ? result : null;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function searchCatalog(input: SearchPartsInput): Promise<AssistantPart[]> {
  const filter: FilterQuery<IPart> = {
    make: { $regex: `^${escapeRegex(input.make)}$`, $options: 'i' },
    model: { $regex: `^${escapeRegex(input.model)}$`, $options: 'i' },
    year: input.year,
    partType: input.partType,
    availability: { $ne: 'out of stock' },
  };
  const keywords = (input.keywords ?? '').trim().split(/\s+/).filter((word) => word.length > 1).slice(0, 5);
  if (keywords.length) {
    filter.$and = keywords.map((word) => {
      const regex = new RegExp(escapeRegex(word), 'i');
      return { $or: [{ part: regex }, { title: regex }, { trim: regex }, { description: regex }] };
    });
  }

  const rows = await Part.find(filter)
    .select('catalogId title part partType make model trim year currency availability condition productType description images price')
    .sort({ createdAt: -1, _id: -1 })
    .limit(5)
    .lean();
  return rows.map((part) => ({
    id: String(part._id),
    catalogId: part.catalogId || `AUTO${String(part._id).slice(-6).toUpperCase()}`,
    title: part.title || part.part,
    part: part.part,
    partType: part.partType,
    make: part.make,
    model: part.model,
    trim: part.trim || '',
    year: part.year,
    currency: part.currency || 'USD',
    availability: part.availability || 'in stock',
    productType: part.productType || 'Auto Parts & Accessories',
    condition: part.condition,
    description: part.description || '',
    images: part.images ?? [],
    price: part.price,
  }));
}

async function requestModel(messages: unknown[]): Promise<OpenAiMessage> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.openAiApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: env.openAiModel,
      messages,
      tools,
      tool_choice: 'auto',
      max_tokens: 450,
      temperature: 0.2,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  const payload = await response.json().catch(() => ({})) as OpenAiResponse & { error?: { message?: string } };
  if (!response.ok) {
    throw new Error(payload.error?.message || `AI service request failed (${response.status}).`);
  }
  const message = payload.choices?.[0]?.message;
  if (!message) throw new Error('AI service returned an empty response.');
  return message;
}

export async function chatWithPartAssistant(req: Request, res: Response): Promise<void> {
  if (!env.openAiApiKey) {
    ApiResponse.error(res, 'The part assistant is not configured yet. Add OPENAI_API_KEY to the backend environment.', 503);
    return;
  }
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  if (!takeRateLimit(clientIp)) {
    ApiResponse.error(res, 'Please wait a minute before sending another message.', 429);
    return;
  }

  const body = req.body as { messages?: unknown };
  if (!Array.isArray(body?.messages) || body.messages.length < 1 || body.messages.length > MAX_HISTORY) {
    ApiResponse.error(res, 'Send between 1 and 12 recent chat messages.', 400);
    return;
  }

  const messages: ChatMessage[] = [];
  for (const item of body.messages) {
    if (!item || typeof item !== 'object') {
      ApiResponse.error(res, 'Chat message format is invalid.', 400);
      return;
    }
    const message = item as Record<string, unknown>;
    const content = cleanString(message.content, MAX_MESSAGE_LENGTH);
    if (!content || !['user', 'assistant'].includes(String(message.role))) {
      ApiResponse.error(res, 'Each chat message needs a valid role and text.', 400);
      return;
    }
    messages.push({ role: message.role as ChatMessage['role'], content });
  }
  if (messages[messages.length - 1]?.role !== 'user') {
    ApiResponse.error(res, 'The latest chat message must be from the shopper.', 400);
    return;
  }

  try {
    const conversation: unknown[] = [{ role: 'system', content: systemPrompt }, ...messages];
    let matchedParts: AssistantPart[] = [];
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const reply = await requestModel(conversation);
      if (!reply.tool_calls?.length) {
        ApiResponse.success(res, {
          message: reply.content?.trim() || 'I could not form a reply. Please try asking another way.',
          parts: matchedParts,
        });
        return;
      }

      conversation.push(reply);
      for (const call of reply.tool_calls) {
        if (call.function.name !== 'search_parts') continue;
        let rawInput: unknown;
        try { rawInput = JSON.parse(call.function.arguments); } catch { rawInput = null; }
        const input = rawInput as Partial<SearchPartsInput> | null;
        const make = cleanString(input?.make);
        const model = cleanString(input?.model);
        const partType = input?.partType;
        const year = Number(input?.year);
        if (!make || !model || !Number.isInteger(year) || year < 1886 || year > 2100 || !['engine', 'transmission'].includes(String(partType))) {
          conversation.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify({ error: 'Vehicle details were invalid. Ask the shopper to clarify.' }) });
          continue;
        }
        const keywords = typeof input?.keywords === 'string' ? input.keywords.slice(0, 100) : '';
        matchedParts = await searchCatalog({ year, make, model, partType: partType as PartType, keywords });
        conversation.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify({ parts: matchedParts }) });
      }
    }
    ApiResponse.success(res, {
      message: 'I have the vehicle details, but could not complete the catalog lookup. Please try again.',
      parts: matchedParts,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown assistant error';
    if (message.includes('timed out') || message.includes('Timeout')) {
      ApiResponse.error(res, 'The assistant took too long to respond. Please try again.', 504);
      return;
    }
    ApiResponse.error(res, 'The part assistant is temporarily unavailable. Please try again shortly.', 502);
  }
}
