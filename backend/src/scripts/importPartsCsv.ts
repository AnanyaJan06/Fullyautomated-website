import { readFile } from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { DEFAULT_PART_PRODUCT_TYPE, Part, PartAvailability, PartCondition } from '../models/Part.model';
import { classifyPartType } from '../utils/partType';

type CsvPart = {
  catalogId: string;
  title: string;
  part: string;
  partType: 'engine' | 'transmission';
  year: number;
  make: string;
  model: string;
  trim?: string;
  price: number;
  currency: 'USD';
  availability: PartAvailability;
  condition: PartCondition;
  productType: string;
  description: string;
  images: string[];
};

type ImportIssue = { row: number; catalogId: string; message: string };
const BATCH_SIZE = 500;

function argument(name: string): string | undefined {
  const inline = process.argv.find((value) => value.startsWith(`--${name}=`));
  if (inline) return inline.slice(name.length + 3);
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function parseCsv(source: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  for (let index = source.charCodeAt(0) === 0xfeff ? 1 : 0; index < source.length; index += 1) {
    const character = source[index];
    if (quoted) {
      if (character === '"' && source[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === ',') {
      row.push(field);
      field = '';
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && source[index + 1] === '\n') index += 1;
      row.push(field);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      field = '';
    } else {
      field += character;
    }
  }

  if (quoted) throw new Error('The CSV ends inside a quoted field. Re-export it from Google Sheets and try again.');
  if (field.length || row.length) {
    row.push(field);
    if (row.some((value) => value.trim())) rows.push(row);
  }
  return rows;
}

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function normalizeAvailability(value: string): PartAvailability | null {
  const normalized = value.trim().toLowerCase().replace(/[_-]+/g, ' ');
  if (!normalized || ['in stock', 'available', 'instock'].includes(normalized)) return 'in stock';
  if (['out of stock', 'unavailable', 'sold out', 'outofstock'].includes(normalized)) return 'out of stock';
  if (['backorder', 'back order', 'on backorder'].includes(normalized)) return 'backorder';
  return null;
}

function parseImages(value: string): string[] {
  const trimmed = value.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[')) {
    const parsed: unknown = JSON.parse(trimmed);
    if (!Array.isArray(parsed) || parsed.some((image) => typeof image !== 'string')) {
      throw new Error('images must be a JSON array of URL strings or a single image URL.');
    }
    return [...new Set(parsed.map((image) => image.trim()).filter(Boolean))];
  }
  return [...new Set(trimmed.split(/[|;]/).map((image) => image.trim()).filter(Boolean))];
}

function mapRow(row: string[], headers: Map<string, number>, rowNumber: number): CsvPart {
  const get = (...names: string[]): string => {
    for (const name of names) {
      const index = headers.get(name);
      if (index !== undefined) return (row[index] ?? '').trim();
    }
    return '';
  };
  const requiredText = (label: string, ...names: string[]): string => {
    const value = get(...names);
    if (!value) throw new Error(`${label} is required.`);
    return value;
  };

  const catalogId = requiredText('id/catalogId', 'id', 'catalog_id', 'catalogid').toUpperCase();
  if (catalogId.length > 40) throw new Error('id/catalogId must be 40 characters or fewer.');
  const part = requiredText('part', 'part');
  if (part.length > 140) throw new Error('part must be 140 characters or fewer.');
  const make = requiredText('make', 'make');
  if (make.length > 80) throw new Error('make must be 80 characters or fewer.');
  const model = requiredText('model', 'model');
  if (model.length > 100) throw new Error('model must be 100 characters or fewer.');
  const yearText = requiredText('year', 'year');
  const year = Number(yearText);
  if (!Number.isInteger(year) || year < 1886 || year > 2100) throw new Error('year must be a whole number from 1886 to 2100.');

  const priceText = requiredText('price', 'price').replace(/[$,\s]/g, '');
  const price = Number(priceText);
  if (!Number.isFinite(price) || price < 0 || Math.round(price * 100) !== price * 100) {
    throw new Error('price must be a non-negative number with no more than two decimal places.');
  }
  const currency = (get('currency') || 'USD').toUpperCase();
  if (currency !== 'USD') throw new Error(`currency "${currency}" is not supported by the storefront; only USD is accepted.`);

  const title = get('title') || [part, year, make, model, get('trim')].filter(Boolean).join(' - ');
  if (title.length > 250) throw new Error('title must be 250 characters or fewer.');
  const description = get('description');
  if (description.length > 5000) throw new Error('description must be 5,000 characters or fewer.');
  const suppliedType = get('part_type', 'parttype').toLowerCase();
  const partType = suppliedType === 'engine' || suppliedType === 'transmission'
    ? suppliedType
    : classifyPartType(part, `${title} ${description}`);
  if (!partType) throw new Error('partType could not be identified as engine or transmission. Add a partType column or correct the part/title.');

  const conditionValue = (get('condition') || 'new').toLowerCase() as PartCondition;
  if (!['new', 'refurbished', 'used'].includes(conditionValue)) throw new Error('condition must be new, refurbished, or used.');
  const availability = normalizeAvailability(get('availability'));
  if (!availability) throw new Error('availability must be in stock, out of stock, or backorder.');
  const images = parseImages(get('images', 'image', 'image_url', 'image_urls'));
  if (images.length > 8) throw new Error('images can contain at most 8 URLs.');
  if (images.some((image) => image.length > 2048)) throw new Error('each image URL must be 2,048 characters or fewer.');
  if (images.some((image) => !(image.startsWith('/images/') && !image.startsWith('//') && !image.includes('..') && !image.includes('\\')) && !/^https:\/\//i.test(image))) {
    throw new Error('images must contain HTTPS URLs or site paths such as /images/part.jpg.');
  }

  const trim = get('trim') || undefined;
  if (trim && trim.length > 250) throw new Error('trim must be 250 characters or fewer.');
  const productType = get('product_type', 'producttype') || DEFAULT_PART_PRODUCT_TYPE;
  if (productType.length > 120) throw new Error('product_type must be 120 characters or fewer.');

  return {
    catalogId,
    title,
    part,
    partType,
    year,
    make,
    model,
    trim,
    price,
    currency: 'USD',
    availability,
    condition: conditionValue,
    productType,
    description,
    images,
  };
}

function csvEscape(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

async function importParts(): Promise<void> {
  const fileArgument = argument('file');
  if (!fileArgument) throw new Error('Pass a CSV path with --file, for example --file "./data/parts.csv".');
  const filePath = path.resolve(process.cwd(), fileArgument);
  const shouldWrite = process.argv.includes('--write');
  const reportPath = path.resolve(process.cwd(), argument('report') || 'parts-import-errors.csv');
  const records = parseCsv(await readFile(filePath, 'utf8'));
  if (records.length < 2) throw new Error('The CSV must have a header row and at least one part row.');

  const headers = new Map(records[0].map((name, index) => [normalizeHeader(name), index]));
  const valid: CsvPart[] = [];
  const issues: ImportIssue[] = [];
  const seen = new Set<string>();

  records.slice(1).forEach((row, index) => {
    const rowNumber = index + 2;
    let catalogId = row[headers.get('id') ?? headers.get('catalog_id') ?? -1]?.trim() ?? '';
    try {
      const part = mapRow(row, headers, rowNumber);
      catalogId = part.catalogId;
      if (seen.has(part.catalogId)) throw new Error('Duplicate id/catalogId in this CSV. Keep one row per catalogue ID.');
      seen.add(part.catalogId);
      valid.push(part);
    } catch (error) {
      issues.push({ row: rowNumber, catalogId, message: error instanceof Error ? error.message : 'Invalid row.' });
    }
  });

  const report = [
    ['row', 'catalogId', 'error'].join(','),
    ...issues.map((issue) => [String(issue.row), csvEscape(issue.catalogId), csvEscape(issue.message)].join(',')),
  ].join('\n');
  if (issues.length) {
    const { writeFile } = await import('node:fs/promises');
    await writeFile(reportPath, report, 'utf8');
  }

  console.log(`CSV rows: ${records.length - 1}`);
  console.log(`Valid unique parts: ${valid.length}`);
  console.log(`Rejected rows: ${issues.length}${issues.length ? ` (report: ${reportPath})` : ''}`);
  if (!shouldWrite) {
    console.log('Dry run only. No database records were changed. Add --write to import these rows.');
    return;
  }

  await connectDB();
  await Part.init();
  let inserted = 0;
  let updated = 0;
  for (let offset = 0; offset < valid.length; offset += BATCH_SIZE) {
    const batch = valid.slice(offset, offset + BATCH_SIZE);
    const result = await Part.bulkWrite(batch.map((part) => ({
      updateOne: {
        filter: { catalogId: part.catalogId },
        update: { $set: part },
        upsert: true,
      },
    })), { ordered: false });
    inserted += result.upsertedCount;
    updated += result.modifiedCount;
    console.log(`Processed ${Math.min(offset + batch.length, valid.length)} / ${valid.length}`);
  }
  console.log(`Import complete: ${inserted} inserted, ${updated} updated, ${issues.length} rejected.`);
}

importParts()
  .catch((error) => {
    console.error('Part CSV import failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
