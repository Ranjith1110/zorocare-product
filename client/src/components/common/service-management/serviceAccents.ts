/**
 * Per-service accent colours. Only the icon chips and chart strokes use these; actions, tabs and
 * focus states always use the brand tokens so every service reads as one product in Light and Dark.
 * The palette scales (`bg-*-50`, `text-*-600`) are remapped for dark mode in index.css.
 */
export type AccentKey = 'purple' | 'pink' | 'orange' | 'emerald' | 'red' | 'teal' | 'blue' | 'indigo';

export interface AccentStyle {
  /** Soft chip: icon background + glyph colour. */
  chip: string;
  /** Solid bar / dot fill. */
  bar: string;
  /** Hex used for SVG strokes (same hue as `bar`). */
  stroke: string;
}

export const ACCENTS: Record<AccentKey, AccentStyle> = {
  purple: { chip: 'bg-purple-50 text-purple-600', bar: 'bg-purple-500', stroke: '#a855f7' },
  pink: { chip: 'bg-pink-50 text-pink-600', bar: 'bg-pink-500', stroke: '#ec4899' },
  orange: { chip: 'bg-orange-50 text-orange-600', bar: 'bg-orange-500', stroke: '#f97316' },
  emerald: { chip: 'bg-emerald-50 text-emerald-600', bar: 'bg-emerald-500', stroke: '#10b981' },
  red: { chip: 'bg-red-50 text-red-600', bar: 'bg-red-500', stroke: '#ef4444' },
  teal: { chip: 'bg-teal-50 text-teal-600', bar: 'bg-teal-500', stroke: '#14b8a6' },
  blue: { chip: 'bg-blue-50 text-blue-600', bar: 'bg-blue-500', stroke: '#3b82f6' },
  indigo: { chip: 'bg-indigo-50 text-indigo-600', bar: 'bg-indigo-500', stroke: '#6366f1' },
};

export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'brand';

export const TONES: Record<Tone, string> = {
  success: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-red-700',
  info: 'bg-blue-50 text-blue-700',
  neutral: 'bg-surface-2 text-fg-muted',
  brand: 'bg-brand-soft text-brand',
};

/** Maps the status words used across the service screens to a badge tone. */
export const toneForStatus = (status: string): Tone => {
  const s = status.toLowerCase();
  if (/^(active|completed|approved|dispatched|confirmed|delivered|paid|enrolled|live|resolved|success)/.test(s)) return 'success';
  if (/^(pending|new|scheduled|processing|review|upcoming|awaiting|in review|documents)/.test(s)) return 'warning';
  if (/^(cancel|reject|inactive|failed|declined|expired|suspended|blocked)/.test(s)) return 'danger';
  if (/^(in[- ]transit|in[- ]progress|ongoing|shipped|out for)/.test(s)) return 'info';
  return 'neutral';
};
