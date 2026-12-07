import { useId, useRef, useState } from 'react';
import type { ChangeEvent, FC, ReactNode, TextareaHTMLAttributes } from 'react';
import { FiArrowLeft, FiCheckCircle, FiImage, FiInbox, FiSearch, FiUploadCloud, FiX } from 'react-icons/fi';

import Button from '../Button';
import Input from '../Input';
import Select from '../Select';
import ToggleSwitch from '../ToggleSwitch';
import { ACCENTS, TONES, toneForStatus } from './serviceAccents';
import type { AccentKey, Tone } from './serviceAccents';

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

/** Bordered surface used for every card, table frame and form section. */
export const Panel: FC<{ children: ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`rounded-xl border border-line bg-surface ${className}`}>{children}</div>
);

/** Section title row with optional description and right-aligned actions (wraps on phones). */
export const SectionHeader: FC<{ title: string; subtitle?: string; actions?: ReactNode }> = ({ title, subtitle, actions }) => (
  <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div className="min-w-0">
      <h3 className="text-[15px] font-semibold leading-snug text-fg">{title}</h3>
      {subtitle && <p className="mt-0.5 text-[12px] text-fg-muted">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 sm:shrink-0">{actions}</div>}
  </div>
);

/** Search + actions row. Search grows on phones; actions stay on one line where they fit. */
export const Toolbar: FC<{ children: ReactNode }> = ({ children }) => (
  <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">{children}</div>
);

export const SearchField: FC<{
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}> = ({ value, onChange, placeholder, className = '' }) => (
  <div className={`w-full sm:w-72 ${className}`}>
    <Input
      type="search"
      value={value}
      onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder.replace(/\.+$/, '')}
      iconLeft={<FiSearch className="h-4 w-4" />}
    />
  </div>
);

export const StatusBadge: FC<{ status: string; tone?: Tone; className?: string }> = ({ status, tone, className = '' }) => (
  <span
    className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ${TONES[tone ?? toneForStatus(status)]} ${className}`}
  >
    {status}
  </span>
);

export const EmptyState: FC<{ title: string; hint?: string }> = ({ title, hint }) => (
  <div className="flex flex-col items-center justify-center gap-1.5 px-4 py-10 text-center">
    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2 text-fg-subtle">
      <FiInbox className="h-5 w-5" />
    </span>
    <p className="text-[13px] font-semibold text-fg">{title}</p>
    {hint && <p className="text-[12px] text-fg-muted">{hint}</p>}
  </div>
);

/** Square icon-only action button with an accessible name. */
export const IconAction: FC<{ label: string; icon: ReactNode; onClick?: () => void }> = ({ label, icon, onClick }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-fg-subtle transition-colors hover:bg-surface-2 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
  >
    {icon}
  </button>
);

/* ------------------------------------------------------------------ */
/* Tables                                                              */
/* ------------------------------------------------------------------ */

/**
 * Record table. Desktop: a clean table with a sticky-looking header. Below 1024px the global
 * `data-zc-stack` rules turn each row into a record card (first cell = identity, a "Status" column
 * becomes the corner badge, an "Actions" column runs along the bottom).
 */
export const DataTable: FC<{ head: string[]; children: ReactNode; empty?: boolean; emptyTitle?: string; emptyHint?: string; minWidth?: number }> = ({
  head,
  children,
  empty = false,
  emptyTitle = 'No records found',
  emptyHint = 'Try a different search or filter.',
  minWidth = 720,
}) => (
  <Panel className="overflow-hidden max-lg:overflow-visible max-lg:border-0 max-lg:bg-transparent">
    <div className="overflow-x-auto max-lg:overflow-visible">
      <table data-zc-stack className="w-full border-collapse text-left" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-line bg-surface-2">
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {empty ? (
            <tr>
              <td colSpan={head.length}>
                <EmptyState title={emptyTitle} hint={emptyHint} />
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  </Panel>
);

export const Tr: FC<{ children: ReactNode }> = ({ children }) => <tr className="transition-colors hover:bg-surface-2/60">{children}</tr>;

export const Td: FC<{ children: ReactNode; strong?: boolean; muted?: boolean; className?: string }> = ({ children, strong, muted, className = '' }) => (
  <td className={`px-4 py-3 align-middle text-[13px] ${strong ? 'font-semibold text-fg' : muted ? 'text-fg-muted' : 'text-fg'} ${className}`}>{children}</td>
);

/** Image that falls back to a neutral tile when the source cannot be loaded. */
export const ImageWithFallback: FC<{ src?: string; alt: string; className?: string; fallback?: ReactNode }> = ({ src, alt, className = '', fallback }) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) {
    return (
      <span role="img" aria-label={alt} className={`flex items-center justify-center bg-surface-2 text-fg-subtle ${className}`}>
        {fallback ?? <FiImage className="h-5 w-5" />}
      </span>
    );
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailedSrc(src)} className={className} />;
};

/** Avatar / thumbnail + two text lines, used as the identity cell of a record. */
export const Identity: FC<{ title: string; subtitle?: string; img?: string; initials?: string }> = ({ title, subtitle, img, initials }) => {
  const letters = initials ?? title.slice(0, 2).toUpperCase();
  return (
    <div className="flex min-w-0 items-center gap-3">
      {img ? (
        <ImageWithFallback
          src={img}
          alt=""
          className="h-9 w-9 shrink-0 rounded-lg border border-line object-cover"
          fallback={<span className="text-[12px] font-semibold text-brand">{letters}</span>}
        />
      ) : (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-[12px] font-semibold text-brand">{letters}</span>
      )}
      <div className="min-w-0">
        <p className="break-words text-[13px] font-semibold text-fg lg:truncate">{title}</p>
        {subtitle && <p className="break-words text-[12px] text-fg-muted lg:truncate">{subtitle}</p>}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Charts (illustrative sample data)                                   */
/* ------------------------------------------------------------------ */

export const ChartCard: FC<{ title: string; range?: string; children: ReactNode }> = ({ title, range, children }) => (
  <Panel className="flex min-w-0 flex-col p-4">
    <div className="mb-3 flex items-center justify-between gap-2">
      <h4 className="text-[13px] font-semibold text-fg">{title}</h4>
      {range && <span className="rounded-md bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-fg-muted">{range}</span>}
    </div>
    {children}
  </Panel>
);

const smoothPath = (pts: Array<[number, number]>) => {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i += 1) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const cx = (x0 + x1) / 2;
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  return d;
};

export const TrendArea: FC<{ values: number[]; accent: AccentKey; xLabels?: string[]; unit?: string; label: string }> = ({
  values,
  accent,
  xLabels,
  unit = '',
  label,
}) => {
  const gid = useId().replace(/:/g, '');
  const max = Math.max(...values, 1);
  const top = Math.ceil(max / 10) * 10 || max;
  const pts: Array<[number, number]> = values.map((v, i) => [(i / (values.length - 1)) * 100, 36 - (v / top) * 32]);
  const line = smoothPath(pts);
  const stroke = ACCENTS[accent].stroke;
  const fmt = (n: number) => (n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : String(Math.round(n)));
  return (
    <figure className="m-0" aria-label={label}>
      <div className="flex h-40 gap-2">
        <div className="flex flex-col justify-between pb-1 text-[11px] font-medium text-fg-subtle" aria-hidden>
          <span>{fmt(top)}{unit}</span>
          <span>{fmt(top / 2)}{unit}</span>
          <span>0</span>
        </div>
        <div className="relative min-w-0 flex-1 border-b border-l border-line">
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-full w-full" role="img" aria-label={label}>
            <defs>
              <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
                <stop offset="100%" stopColor={stroke} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={`${line} L100,40 L0,40 Z`} fill={`url(#${gid})`} />
            <path d={line} fill="none" stroke={stroke} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
      </div>
      {xLabels && (
        <div className="ml-9 mt-1 flex justify-between text-[11px] font-medium text-fg-subtle" aria-hidden>
          {xLabels.map((l) => (
            <span key={l}>{l}</span>
          ))}
        </div>
      )}
    </figure>
  );
};

export const BarRows: FC<{ rows: Array<{ label: string; value: number; display: string }>; accent: AccentKey }> = ({ rows, accent }) => {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,6.5rem)_1fr_auto] items-center gap-3 sm:grid-cols-[minmax(0,8rem)_1fr_auto]">
          <span className="truncate text-[12px] font-medium text-fg-muted" title={r.label}>{r.label}</span>
          <span className="h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden>
            <span className={`block h-full rounded-full ${ACCENTS[accent].bar}`} style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <span className="text-right text-[12px] font-semibold tabular-nums text-fg">{r.display}</span>
        </li>
      ))}
    </ul>
  );
};

export const Donut: FC<{ segments: Array<{ label: string; value: number; color: string }>; centerLabel: string; centerValue: string }> = ({
  segments,
  centerLabel,
  centerValue,
}) => {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = 15.9155;
  const arcs = segments.reduce<Array<{ s: (typeof segments)[number]; len: number; start: number }>>((acc, s) => {
    const start = acc.length ? acc[acc.length - 1].start + acc[acc.length - 1].len : 0;
    acc.push({ s, len: (s.value / total) * 100, start });
    return acc;
  }, []);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
      <div className="relative h-32 w-32 shrink-0">
        <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90" role="img" aria-label={`${centerLabel}: ${segments.map((x) => `${x.label} ${x.value}`).join(', ')}`}>
          <circle cx="18" cy="18" r={r} fill="none" strokeWidth="4" className="stroke-surface-2" />
          {arcs.map(({ s, len, start }) => (
            <circle
              key={s.label}
              cx="18"
              cy="18"
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth="4"
              strokeDasharray={`${Math.max(len - 1, 0)} ${100 - Math.max(len - 1, 0)}`}
              strokeDashoffset={-start}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-heading text-lg font-bold leading-none text-fg">{centerValue}</span>
          <span className="mt-0.5 text-[11px] text-fg-muted">{centerLabel}</span>
        </div>
      </div>
      <ul className="m-0 w-full list-none space-y-2 p-0">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-3 text-[12px]">
            <span className="flex min-w-0 items-center gap-2 text-fg-muted">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} aria-hidden />
              <span className="truncate">{s.label}</span>
            </span>
            <span className="font-semibold tabular-nums text-fg">{s.value}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

export const SettingToggle: FC<{ title: string; desc: string; defaultChecked?: boolean }> = ({ title, desc, defaultChecked = false }) => (
  <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-surface px-4 py-3">
    <div className="min-w-0">
      <p className="text-[13px] font-semibold text-fg">{title}</p>
      <p className="mt-0.5 text-[12px] leading-snug text-fg-muted">{desc}</p>
    </div>
    <ToggleSwitch defaultChecked={defaultChecked} label={title} />
  </div>
);

/** A titled group of settings: toggles in a responsive grid, optional fields, and a save button. */
export const SettingsGroup: FC<{ title: string; children: ReactNode }> = ({ title, children }) => (
  <section className="space-y-3">
    <h3 className="text-[14px] font-semibold text-fg">{title}</h3>
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{children}</div>
  </section>
);

/* ------------------------------------------------------------------ */
/* Forms                                                               */
/* ------------------------------------------------------------------ */

/** Full-width add/edit screen shown inside a tab: back button, title, and the form body. */
export const FormPage: FC<{ title: string; subtitle: string; onBack: () => void; children: ReactNode }> = ({ title, subtitle, onBack, children }) => (
  <div className="mx-auto max-w-4xl">
    <div className="mb-5 flex items-start gap-3">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back to list"
        className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-fg hover:bg-surface-2"
      >
        <FiArrowLeft className="h-4 w-4" />
      </button>
      <div className="min-w-0">
        <h3 className="text-[17px] font-semibold leading-tight text-fg">{title}</h3>
        <p className="mt-0.5 text-[12px] text-fg-muted">{subtitle}</p>
      </div>
    </div>
    {children}
  </div>
);

export const FormCard: FC<{ title: string; children: ReactNode }> = ({ title, children }) => (
  <Panel className="p-4 sm:p-5">
    <h4 className="mb-4 border-b border-line pb-2.5 text-[13px] font-semibold text-fg">{title}</h4>
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{children}</div>
  </Panel>
);

export const FormActions: FC<{ submitLabel: string; icon?: ReactNode; onCancel: () => void }> = ({ submitLabel, icon, onCancel }) => (
  <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
    <Button variant="neutral" onClick={onCancel} className="w-full sm:w-auto">Cancel</Button>
    <Button type="submit" variant="primary" icon={icon} className="w-full sm:w-auto">{submitLabel}</Button>
  </div>
);

export const TextareaField: FC<{ label: string; required?: boolean; wide?: boolean } & TextareaHTMLAttributes<HTMLTextAreaElement>> = ({
  label,
  required,
  wide = true,
  className = '',
  ...rest
}) => {
  const id = useId();
  return (
    <div className={`space-y-1.5 ${wide ? 'md:col-span-2' : ''}`}>
      <label htmlFor={id} className="block text-[13px] font-semibold text-fg-muted">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <textarea
        id={id}
        required={required}
        rows={3}
        className={`w-full resize-none rounded-lg border border-line bg-surface px-4 py-2.5 text-[14px] text-fg outline-none transition-all placeholder:text-fg-subtle focus:border-primary focus:ring-2 focus:ring-primary/20 ${className}`}
        {...rest}
      />
    </div>
  );
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Real image picker with validation and preview (JPEG/PNG/WebP, 5 MB). The selected file stays in
 * the browser: the sample records on these screens are not persisted anywhere.
 */
export const ImageUploadField: FC<{ label: string; hint: string; onChange: (previewUrl: string | null) => void }> = ({ label, hint, onChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState('');
  const urlRef = useRef<string | null>(null);

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      setError('Choose a JPEG, PNG or WebP image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Image is larger than 5 MB.');
      return;
    }
    setError('');
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    const url = URL.createObjectURL(file);
    urlRef.current = url;
    setPreview(url);
    onChange(url);
  };

  const remove = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setPreview(null);
    setError('');
    onChange(null);
  };

  return (
    <div className="md:col-span-2">
      <span className="mb-1.5 block text-[13px] font-semibold text-fg-muted">{label}</span>
      <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-line-strong bg-surface-2 p-4 sm:flex-row sm:items-center">
        {preview ? (
          <img src={preview} alt="Selected preview" className="h-20 w-32 shrink-0 rounded-lg border border-line object-cover" />
        ) : (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface text-brand ring-1 ring-line">
            <FiUploadCloud className="h-5 w-5" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-fg">{preview ? 'Image selected' : 'No image selected'}</p>
          <p className="text-[12px] text-fg-muted">{hint} · JPEG, PNG or WebP up to 5 MB</p>
          {error && <p role="alert" className="mt-1 text-[12px] font-medium text-red-600">{error}</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => inputRef.current?.click()}>{preview ? 'Change' : 'Browse files'}</Button>
          {preview && (
            <Button variant="neutral" onClick={remove} icon={<FiX className="h-4 w-4" />} aria-label="Remove image">
              Remove
            </Button>
          )}
        </div>
        <input ref={inputRef} type="file" accept={IMAGE_TYPES.join(',')} className="sr-only" tabIndex={-1} aria-hidden onChange={pick} />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Small shared controls                                               */
/* ------------------------------------------------------------------ */

export const FilterSelect: FC<{ value: string; onChange: (value: string) => void; options: string[]; label: string; allLabel?: string; className?: string }> = ({
  value,
  onChange,
  options,
  label,
  allLabel = 'All statuses',
  className = '',
}) => (
  <div className={`w-full sm:w-44 ${className}`}>
    <Select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      options={options.map((o) => (o === 'All' ? { label: allLabel, value: 'All' } : o))}
      placeholder=""
      aria-label={label}
    />
  </div>
);

export const SaveBar: FC<{ label: string; onSave?: () => void }> = ({ label, onSave }) => (
  <div className="flex justify-end pt-1">
    <Button variant="primary" icon={<FiCheckCircle className="h-4 w-4" />} onClick={onSave} className="w-full sm:w-auto">{label}</Button>
  </div>
);

/** Two-up grid for overview charts: stacked below 1024px, side by side above. */
export const OverviewGrid: FC<{ children: ReactNode }> = ({ children }) => <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">{children}</div>;

/** Vertical rhythm wrapper for a tab panel. */
export const TabStack: FC<{ children: ReactNode }> = ({ children }) => <div className="space-y-4">{children}</div>;

/** Segmented user-type tag used by history tables. */
export const UserTypeBadge: FC<{ type: string }> = ({ type }) => (
  <StatusBadge status={type} tone={type === 'Corporate' ? 'brand' : type === 'Insurance' ? 'warning' : 'success'} />
);

/** Card with a header image, overlay chips, details and a footer; used for packages, partners and programs. */
export const MediaCard: FC<{
  img?: string;
  title: string;
  chips?: ReactNode;
  children?: ReactNode;
  footerLeft: ReactNode;
  footerRight?: ReactNode;
}> = ({ img, title, chips, children, footerLeft, footerRight }) => (
  <Panel className="flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md">
    <div className="relative h-32 shrink-0 bg-surface-2 sm:h-36">
      <ImageWithFallback src={img} alt={title} className="h-full w-full object-cover" fallback={<FiImage className="h-7 w-7" />} />
      {chips && <div className="absolute right-2.5 top-2.5 flex flex-wrap justify-end gap-1.5">{chips}</div>}
    </div>
    <div className="flex flex-1 flex-col p-4">
      <h4 className="mb-2 text-[14px] font-semibold leading-snug text-fg">{title}</h4>
      <div className="mb-3 flex-1 space-y-1.5 text-[12px] text-fg-muted">{children}</div>
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex min-w-0 items-center gap-1.5 text-[12px] font-medium text-fg-muted">{footerLeft}</div>
        {footerRight}
      </div>
    </div>
  </Panel>
);

/** Overlay chip for MediaCard images; readable over any photo in Light and Dark. */
export const ImageChip: FC<{ children: ReactNode; tone?: 'light' | 'dark' }> = ({ children, tone = 'light' }) => (
  <span className={`rounded-md px-2 py-1 text-[11px] font-semibold shadow-sm ${tone === 'dark' ? 'bg-ink/85 text-white' : 'bg-surface/95 text-fg'}`}>{children}</span>
);

/** Line with a leading icon inside a MediaCard body. */
export const MetaLine: FC<{ icon: ReactNode; children: ReactNode }> = ({ icon, children }) => (
  <p className="flex items-start gap-1.5 leading-snug">
    <span className="mt-0.5 shrink-0 text-fg-subtle">{icon}</span>
    <span className="min-w-0">{children}</span>
  </p>
);

/** Responsive grid for MediaCards. */
export const CardGrid: FC<{ children: ReactNode }> = ({ children }) => (
  <div className="grid grid-cols-1 gap-3.5 min-[560px]:grid-cols-2 xl:grid-cols-3">{children}</div>
);
