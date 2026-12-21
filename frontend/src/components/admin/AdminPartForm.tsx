'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ApiError } from '@/lib/api';
import { adminService } from '@/services/admin.service';
import type { AdminPartPayload, DatabasePart } from '@/types';

type Props = {
  part?: DatabasePart | null;
  onClose: () => void;
  onSaved: (part: DatabasePart) => void | Promise<void>;
};

const inputClass = 'w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-amber-500 focus:ring-4 focus:ring-amber-100';
const labelClass = 'mb-1.5 block text-xs font-bold text-neutral-700';

export function AdminPartForm({ part, onClose, onSaved }: Props) {
  const reduceMotion = useReducedMotion();
  const isEditing = Boolean(part);
  const dialogRef = useRef<HTMLElement>(null);
  const [name, setName] = useState(part?.part ?? '');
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

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.querySelector<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])')?.focus();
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
    const imageList = images.split(/\r?\n/).map((image) => image.trim()).filter(Boolean);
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
      part: name.trim(),
      partType,
      make: make.trim(),
      model: model.trim(),
      year: numericYear,
      condition,
      price: numericPrice,
      description: description.trim(),
      images: imageList,
    };

    setSaving(true);
    try {
      const response = isEditing && part
        ? await adminService.updatePart(part.id, payload)
        : await adminService.createPart(payload);
      await onSaved(response.data.part);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Unable to save this catalogue part. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-neutral-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }}
      onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}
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
        className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onKeyDown={(event) => {
          if (event.key !== 'Tab' || !dialogRef.current) return;
          const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href]'));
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
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-neutral-200 bg-white px-5 py-4 sm:px-7">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-neutral-500">Catalogue management</p>
            <h2 id="part-form-title" className="mt-1 text-xl font-black text-neutral-950">{isEditing ? 'Edit part' : 'Add a part'}</h2>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close part editor" className="rounded-lg p-2 text-xl leading-none text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-50">×</button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-5 px-5 py-5 sm:px-7 sm:py-6">
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className={labelClass} htmlFor="admin-part-name">Part name</label><input id="admin-part-name" className={inputClass} required minLength={2} maxLength={140} value={name} onChange={(event) => setName(event.target.value)} placeholder="Engine Long Block Assembly" /></div>
            <div><label className={labelClass} htmlFor="admin-part-type">Part type</label><select id="admin-part-type" className={inputClass} value={partType} onChange={(event) => setPartType(event.target.value as 'engine' | 'transmission')}><option value="engine">Engine</option><option value="transmission">Transmission</option></select></div>
            <div><label className={labelClass} htmlFor="admin-part-condition">Condition</label><select id="admin-part-condition" className={inputClass} value={condition} onChange={(event) => setCondition(event.target.value as 'new' | 'refurbished' | 'used')}><option value="new">New</option><option value="refurbished">Refurbished</option><option value="used">Used</option></select></div>
            <div><label className={labelClass} htmlFor="admin-part-make">Vehicle make</label><input id="admin-part-make" className={inputClass} required maxLength={80} value={make} onChange={(event) => setMake(event.target.value)} placeholder="BMW" /></div>
            <div><label className={labelClass} htmlFor="admin-part-model">Vehicle model</label><input id="admin-part-model" className={inputClass} required maxLength={100} value={model} onChange={(event) => setModel(event.target.value)} placeholder="M3 Competition" /></div>
            <div><label className={labelClass} htmlFor="admin-part-year">Model year</label><input id="admin-part-year" className={inputClass} type="number" inputMode="numeric" min={1886} max={2100} step={1} required value={year} onChange={(event) => setYear(event.target.value)} /></div>
            <div><label className={labelClass} htmlFor="admin-part-price">Price (USD)</label><div className="relative"><span aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-neutral-500">$</span><input id="admin-part-price" className={`${inputClass} pl-8`} type="number" inputMode="decimal" min={0} max={10000000} step="0.01" required value={price} onChange={(event) => setPrice(event.target.value)} placeholder="0.00" /></div></div>
            <div className="sm:col-span-2"><label className={labelClass} htmlFor="admin-part-description">Description</label><textarea id="admin-part-description" className={`${inputClass} min-h-28 resize-y`} maxLength={5000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe the part, condition, and included components." /><p className="mt-1 text-right text-[11px] text-neutral-400">{description.length.toLocaleString()} / 5,000</p></div>
            <div className="sm:col-span-2"><label className={labelClass} htmlFor="admin-part-images">Image paths or HTTPS URLs</label><textarea id="admin-part-images" className={`${inputClass} min-h-24 resize-y font-mono text-xs`} value={images} onChange={(event) => setImages(event.target.value)} placeholder={'/images/parts/engine-assembly-1.svg\nhttps://cdn.example.com/part.webp'} /><p className="mt-1 text-xs leading-5 text-neutral-500">One image per line, up to 8. Use site paths under <code>/images/</code> or secure HTTPS URLs. Leave blank to use the catalogue’s default images.</p></div>
          </div>

          <footer className="flex flex-col-reverse gap-2 border-t border-neutral-100 pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-neutral-300 px-4 py-2.5 text-sm font-bold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#facc15] px-5 py-2.5 text-sm font-extrabold text-neutral-950 transition hover:bg-[#eab308] disabled:cursor-wait disabled:opacity-60">{saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add part'}</button>
          </footer>
        </form>
      </motion.section>
    </motion.div>
  );
}
