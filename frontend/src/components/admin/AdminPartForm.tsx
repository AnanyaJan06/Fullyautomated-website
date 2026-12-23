'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ApiError } from '@/lib/api';
import { adminService } from '@/services/admin.service';
import { IconClose, IconImage } from '@/components/admin/AdminIcons';
import type { AdminPartPayload, DatabasePart } from '@/types';

type Props = {
  part?: DatabasePart | null;
  onClose: () => void;
  onSaved: (part: DatabasePart) => void | Promise<void>;
};

const inputClass =
  'w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#4C4D51] focus:ring-4 focus:ring-[#facc15]/25';
const labelClass = 'mb-1.5 block text-xs font-bold text-neutral-700';

function isPreviewableImage(url: string): boolean {
  return url.startsWith('/images/') || /^https:\/\/.+/i.test(url);
}

export function AdminPartForm({ part, onClose, onSaved }: Props) {
  const reduceMotion = useReducedMotion();
  const isEditing = Boolean(part);
  const dialogRef = useRef<HTMLElement>(null);
  const [name, setName] = useState(part?.part ?? '');
  const [catalogId, setCatalogId] = useState(part?.catalogId ?? '');
  const [title, setTitle] = useState(part?.title ?? '');
  const [trim, setTrim] = useState(part?.trim ?? '');
  const [availability, setAvailability] = useState(part?.availability ?? 'in stock');
  const [partType, setPartType] = useState<'engine' | 'transmission'>(part?.partType ?? 'engine');
  const [make, setMake] = useState(part?.make ?? '');
  const [model, setModel] = useState(part?.model ?? '');
  const [year, setYear] = useState(String(part?.year ?? new Date().getFullYear()));
  const [condition, setCondition] = useState<'new' | 'refurbished' | 'used'>(part?.condition ?? 'new');
  const [price, setPrice] = useState(part ? String(part.price) : '');
  const [description, setDescription] = useState(part?.description ?? '');
  const [images, setImages] = useState((part?.images ?? []).join('\n'));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const previewImages = useMemo(
    () =>
      images
        .split(/\r?\n/)
        .map((item) => item.trim())
        .filter((item) => item && isPreviewableImage(item))
        .slice(0, 8),
    [images]
  );

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';
    dialogRef.current
      ?.querySelector<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'
      )
      ?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, []);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose, saving]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const imageList = images
      .split(/\r?\n/)
      .map((image) => image.trim())
      .filter(Boolean);
    if (imageList.length > 8) {
      setError('Add up to 8 image URLs, one per line.');
      return;
    }
    const numericPrice = Number(price);
    const numericYear = Number(year);
    if (!Number.isFinite(numericPrice) || numericPrice < 0 || numericPrice > 10_000_000) {
      setError('Enter a price between 0 and 10,000,000.');
      return;
    }
    if (!Number.isInteger(numericYear) || numericYear < 1886 || numericYear > 2100) {
      setError('Enter a valid model year between 1886 and 2100.');
      return;
    }

    const payload: AdminPartPayload = {
      catalogId: catalogId.trim() || undefined,
      title: title.trim(),
      part: name.trim(),
      partType,
      make: make.trim(),
      model: model.trim(),
      trim: trim.trim(),
      year: numericYear,
      currency: 'USD',
      availability,
      productType: part?.productType ?? 'Auto Parts & Accessories',
      condition,
      price: numericPrice,
      description: description.trim(),
      images: imageList,
    };

    setSaving(true);
    try {
      const response =
        isEditing && part
          ? await adminService.updatePart(part.id, payload)
          : await adminService.createPart(payload);
      await onSaved(response.data.part);
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'Unable to save this catalogue part. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#4C4D51]/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-labelledby="part-form-title"
        ref={dialogRef}
        initial={{ opacity: 0, y: reduceMotion ? 0 : 20, scale: reduceMotion ? 1 : 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: reduceMotion ? 0 : 12, scale: reduceMotion ? 1 : 0.99 }}
        transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.22, 0.61, 0.36, 1] }}
        className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-neutral-200 bg-white shadow-2xl sm:rounded-3xl"
        onKeyDown={(event) => {
          if (event.key !== 'Tab' || !dialogRef.current) return;
          const focusable = Array.from(
            dialogRef.current.querySelectorAll<HTMLElement>(
              'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href]'
            )
          );
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
      >
        {/* Graphite Modal Header */}
        <header className="flex shrink-0 items-start justify-between gap-4 bg-[#4C4D51] px-5 py-5 text-white sm:px-7">
          <div>
            <div className="inline-flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#facc15]">
              <span className="h-1.5 w-5 rounded-full bg-[#facc15]" />
              Catalogue Management
            </div>
            <h2 id="part-form-title" className="mt-1.5 text-xl font-black tracking-tight text-white">
              {isEditing ? 'Edit Catalogue Part' : 'Add New Catalogue Part'}
            </h2>
            <p className="mt-1 text-xs text-white/75">
              {isEditing
                ? 'Update fitment specs, pricing, or media for this storefront listing.'
                : 'Publish a verified engine or transmission assembly to your storefront.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close part editor"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white/85 transition hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15] disabled:opacity-50"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          <div className="space-y-6">
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
              >
                {error}
              </p>
            )}

            {/* Section 1: Part Identity */}
            <fieldset className="rounded-2xl border border-neutral-200/80 bg-neutral-50/50 p-4 sm:p-5">
              <legend className="px-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-neutral-500">
                Part Details
              </legend>
              <div className="mt-2 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="admin-catalog-id">Catalogue ID</label>
                  <input id="admin-catalog-id" className={inputClass} maxLength={40} value={catalogId} onChange={(event) => setCatalogId(event.target.value)} placeholder="AUTO000001" />
                </div>
                <div>
                  <label className={labelClass} htmlFor="admin-product-title">Product title</label>
                  <input id="admin-product-title" className={inputClass} maxLength={250} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Auto generated if blank" />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass} htmlFor="admin-part-name">
                    Part name
                  </label>
                  <input
                    id="admin-part-name"
                    className={inputClass}
                    required
                    minLength={2}
                    maxLength={140}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Engine Long Block Assembly"
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="admin-part-type">
                    Part type
                  </label>
                  <select
                    id="admin-part-type"
                    className={inputClass}
                    value={partType}
                    onChange={(event) => setPartType(event.target.value as 'engine' | 'transmission')}
                  >
                    <option value="engine">Engine</option>
                    <option value="transmission">Transmission</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass} htmlFor="admin-part-condition">
                    Condition
                  </label>
                  <select
                    id="admin-part-condition"
                    className={inputClass}
                    value={condition}
                    onChange={(event) =>
                      setCondition(event.target.value as 'new' | 'refurbished' | 'used')
                    }
                  >
                    <option value="new">New</option>
                    <option value="refurbished">Refurbished</option>
                    <option value="used">Used</option>
                  </select>
                </div>
              </div>
            </fieldset>

            {/* Section 2: Vehicle Fitment & Price */}
            <fieldset className="rounded-2xl border border-neutral-200/80 bg-neutral-50/50 p-4 sm:p-5">
              <legend className="px-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-neutral-500">
                Vehicle Fitment &amp; Pricing
              </legend>
              <div className="mt-2 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="admin-part-make">
                    Vehicle make
                  </label>
                  <input
                    id="admin-part-make"
                    className={inputClass}
                    required
                    maxLength={80}
                    value={make}
                    onChange={(event) => setMake(event.target.value)}
                    placeholder="BMW"
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="admin-part-model">
                    Vehicle model
                  </label>
                  <input
                    id="admin-part-model"
                    className={inputClass}
                    required
                    maxLength={100}
                    value={model}
                    onChange={(event) => setModel(event.target.value)}
                    placeholder="M3 Competition"
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="admin-part-year">
                    Model year
                  </label>
                  <input
                    id="admin-part-year"
                    className={`${inputClass} tabular-nums`}
                    type="number"
                    inputMode="numeric"
                    min={1886}
                    max={2100}
                    step={1}
                    required
                    value={year}
                    onChange={(event) => setYear(event.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="admin-part-trim">Trim / engine</label>
                  <input id="admin-part-trim" className={inputClass} maxLength={250} value={trim} onChange={(event) => setTrim(event.target.value)} placeholder="6-226" />
                </div>
                <div>
                  <label className={labelClass} htmlFor="admin-part-availability">Availability</label>
                  <select id="admin-part-availability" className={inputClass} value={availability} onChange={(event) => setAvailability(event.target.value as typeof availability)}>
                    <option value="in stock">In stock</option>
                    <option value="out of stock">Out of stock</option>
                    <option value="backorder">Backorder</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass} htmlFor="admin-part-price">
                    Price (USD)
                  </label>
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-neutral-500"
                    >
                      $
                    </span>
                    <input
                      id="admin-part-price"
                      className={`${inputClass} pl-8 tabular-nums`}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={10000000}
                      step="0.01"
                      required
                      value={price}
                      onChange={(event) => setPrice(event.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                </div>
              </div>
            </fieldset>

            {/* Section 3: Description & Media */}
            <fieldset className="rounded-2xl border border-neutral-200/80 bg-neutral-50/50 p-4 sm:p-5">
              <legend className="px-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-neutral-500">
                Description &amp; Media
              </legend>
              <div className="mt-2 space-y-4">
                <div>
                  <label className={labelClass} htmlFor="admin-part-description">
                    Description
                  </label>
                  <textarea
                    id="admin-part-description"
                    className={`${inputClass} min-h-28 resize-y`}
                    maxLength={5000}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Describe the part, condition, and included components."
                  />
                  <p className="mt-1 text-right text-[11px] font-medium text-neutral-400 tabular-nums">
                    {description.length.toLocaleString()} / 5,000
                  </p>
                </div>

                <div>
                  <label className={labelClass} htmlFor="admin-part-images">
                    Image paths or HTTPS URLs
                  </label>
                  <textarea
                    id="admin-part-images"
                    className={`${inputClass} min-h-24 resize-y font-mono text-xs`}
                    value={images}
                    onChange={(event) => setImages(event.target.value)}
                    placeholder={'/images/parts/engine-assembly-1.svg\nhttps://cdn.example.com/part.webp'}
                  />
                  <p className="mt-1.5 text-xs leading-5 text-neutral-500">
                    One image per line (up to 8). Use site paths under{' '}
                    <code className="rounded bg-neutral-200/70 px-1 py-0.5 text-[11px] font-semibold text-neutral-800">
                      /images/
                    </code>{' '}
                    or secure HTTPS URLs. Leave blank to use default images.
                  </p>

                  {previewImages.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {previewImages.map((src, idx) => (
                        <div
                          key={`${src}-${idx}`}
                          className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm"
                        >
                          <img
                            src={src}
                            alt={`Preview ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  {previewImages.length === 0 && (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-neutral-300 bg-white px-3.5 py-2.5 text-xs text-neutral-500">
                      <IconImage className="h-4 w-4 text-neutral-400" />
                      <span>Default catalogue placeholder imagery will be used when left blank.</span>
                    </div>
                  )}
                </div>
              </div>
            </fieldset>
          </div>

          <footer className="mt-6 flex flex-col-reverse gap-2.5 border-t border-neutral-200 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-neutral-300 bg-white px-5 py-2.5 text-sm font-bold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#facc15] px-6 py-2.5 text-sm font-extrabold text-neutral-950 shadow-sm transition hover:bg-[#eab308] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
            >
              {saving && (
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-950/30 border-t-neutral-950"
                />
              )}
              {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add part'}
            </button>
          </footer>
        </form>
      </motion.section>
    </motion.div>
  );
}
