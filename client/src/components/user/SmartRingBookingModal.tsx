import { useEffect, useId, useRef, useState } from 'react';
import type { FC, FormEvent, ReactNode } from 'react';
import {
  FiArrowLeft, FiCheck, FiChevronLeft, FiAlertCircle, FiInfo, FiX, FiUsers, FiRefreshCw,
  FiHome, FiBriefcase, FiMapPin, FiClock, FiEdit2
} from 'react-icons/fi';
import {
  SMART_RING_IMAGE_SRC, SMART_RING_PRICE, SMART_RING_PRODUCT_NAME, SMART_RING_SIZES,
  createBookingReference, formatINR, initialsOf, saveSmartRingBooking
} from './smartRingBooking';
import type { SmartRingAddressType, SmartRingBooking } from './smartRingBooking';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export interface SmartRingUserProfile {
  id: string | null;
  name: string;
  phone: string;
  email: string;
}

interface Recipient {
  id: string;
  name: string;
  relationship: string;
  type: 'self' | 'dependent';
  age?: number;
  phone: string;
  email: string;
  avatar?: string;
  detail?: string;
}

interface DeliveryForm {
  recipientName: string;
  phone: string;
  alternatePhone: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  city: string;
  state: string;
  postalCode: string;
  addressType: SmartRingAddressType;
}
type DeliveryField = Exclude<keyof DeliveryForm, 'addressType'>;

const EMPTY_DELIVERY: DeliveryForm = {
  recipientName: '', phone: '', alternatePhone: '', email: '', addressLine1: '', addressLine2: '',
  landmark: '', city: '', state: '', postalCode: '', addressType: 'Home'
};

const COUNTRY = 'India';
const INDIAN_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh',
  'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry',
  'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand',
  'West Bengal'
];

const STEPS = ['For Whom?', 'Ring Size', 'Delivery', 'Payment'] as const;
type Step = 1 | 2 | 3 | 4 | 5; // 5 = confirmation

/** Indian mobile: optional +91 / 0 prefix, then 10 digits starting 6–9. Returns the 10 digits or null. */
const normalizeMobile = (raw: string) => {
  let d = raw.replace(/[\s\-()]/g, '');
  if (d.startsWith('+91')) d = d.slice(3);
  else if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
};
const formatMobile = (d: string) => (d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : d);

const validateDelivery = (f: DeliveryForm) => {
  const e: Partial<Record<DeliveryField, string>> = {};
  if (f.recipientName.trim().length < 2) e.recipientName = 'Enter the recipient’s full name.';
  if (!f.phone.trim()) e.phone = 'Enter a mobile number.';
  else if (!normalizeMobile(f.phone)) e.phone = 'Enter a valid 10-digit Indian mobile number.';
  if (f.alternatePhone.trim()) {
    const alt = normalizeMobile(f.alternatePhone);
    if (!alt) e.alternatePhone = 'Enter a valid 10-digit Indian mobile number, or leave it blank.';
    else if (alt === normalizeMobile(f.phone)) e.alternatePhone = 'Use a different number from the mobile number.';
  }
  if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = 'Enter a valid email address, or leave it blank.';
  if (!f.addressLine1.trim()) e.addressLine1 = 'Enter the house, flat or building number.';
  if (!f.addressLine2.trim()) e.addressLine2 = 'Enter the street or area.';
  if (!f.city.trim()) e.city = 'Enter the city.';
  if (!f.state) e.state = 'Select the state.';
  if (!f.postalCode.trim()) e.postalCode = 'Enter the PIN code.';
  else if (!/^[1-9]\d{5}$/.test(f.postalCode.trim())) e.postalCode = 'PIN code must be 6 digits.';
  return e;
};

const FIELD_ORDER: DeliveryField[] = [
  'recipientName', 'phone', 'alternatePhone', 'email', 'addressLine1', 'addressLine2', 'landmark', 'city', 'state', 'postalCode'
];

/* ---------- Small presentational pieces ---------- */

const Avatar: FC<{ name: string; src?: string; size?: 'sm' | 'md' }> = ({ name, src, size = 'md' }) => {
  const cls = size === 'sm' ? 'w-9 h-9 text-[12px]' : 'w-11 h-11 text-[13px]';
  return src ? (
    <img src={src} alt="" className={`${cls} rounded-full object-cover border border-line shrink-0`} />
  ) : (
    <span aria-hidden className={`${cls} rounded-full bg-brand-soft text-brand font-bold flex items-center justify-center shrink-0`}>
      {initialsOf(name)}
    </span>
  );
};

const inputCls = (invalid: boolean) =>
  `w-full h-11 px-3.5 rounded-lg border bg-surface text-fg text-[14px] placeholder:text-fg-subtle outline-none transition-colors focus:ring-2 focus:ring-primary/25 ${
    invalid ? 'border-danger focus:border-danger' : 'border-line hover:border-line-strong focus:border-primary'
  }`;

const Field: FC<{
  id: string;
  label: string;
  optional?: boolean;
  error?: string;
  className?: string;
  children: (a11y: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode;
}> = ({ id, label, optional, error, className = '', children }) => (
  <div className={className}>
    <label htmlFor={id} className="block text-[13px] font-semibold text-fg-muted mb-1.5">
      {label}
      {optional ? <span className="font-normal text-fg-subtle"> (optional)</span> : <span aria-hidden className="text-danger"> *</span>}
    </label>
    {children({ id, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-err` : undefined })}
    {error && (
      <p id={`${id}-err`} className="mt-1.5 text-[12px] font-medium text-danger flex items-start gap-1">
        <FiAlertCircle aria-hidden className="w-3.5 h-3.5 mt-px shrink-0" />
        {error}
      </p>
    )}
  </div>
);

const SummaryRow: FC<{ label: string; children: ReactNode }> = ({ label, children }) => (
  <div className="flex items-start justify-between gap-4 py-2 text-[13px]">
    <dt className="text-fg-muted shrink-0">{label}</dt>
    <dd className="text-fg font-semibold text-right min-w-0 break-words">{children}</dd>
  </div>
);

const StatusPill: FC<{ children: ReactNode }> = ({ children }) => (
  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning/10 text-[color-mix(in_srgb,var(--zc-warning)_78%,var(--zc-text))] border border-warning/25 text-[12px] font-bold">
    <FiClock aria-hidden className="w-3 h-3" />
    {children}
  </span>
);

/* ---------- Modal ---------- */

/** Mount only while open (with a fresh `key` per booking) so every booking starts clean. */
interface Props {
  profile: SmartRingUserProfile;
  ringSize: number | null;
  onRingSizeChange: (size: number) => void;
  /** Opens the page's existing size guide dialog (it stacks above this one). */
  onOpenSizeGuide: () => void;
  sizeGuideOpen: boolean;
  onClose: () => void;
  onViewOrder: (booking: SmartRingBooking) => void;
}

const SmartRingBookingModal: FC<Props> = ({
  profile, ringSize, onRingSizeChange, onOpenSizeGuide, sizeGuideOpen, onClose, onViewOrder
}) => {
  const uid = useId();
  const titleId = `${uid}-title`;
  const [step, setStep] = useState<Step>(1);
  const [recipientId, setRecipientId] = useState<string | null>(null);
  const [delivery, setDelivery] = useState<DeliveryForm>(EMPTY_DELIVERY);
  const [errors, setErrors] = useState<Partial<Record<DeliveryField, string>>>({});
  const [announce, setAnnounce] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [created, setCreated] = useState<SmartRingBooking | null>(null);
  const submittingRef = useRef(false);
  const lastPrefill = useRef({ recipientName: '', phone: '', email: '' });

  const [dependents, setDependents] = useState<Recipient[]>([]);
  const [depState, setDepState] = useState<'loading' | 'error' | 'done'>('loading');
  const [depReload, setDepReload] = useState(0);

  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const guideBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevGuideOpen = useRef(sizeGuideOpen);

  /* Dependents come from the existing Family endpoint (GET /api/user/dependents). */
  useEffect(() => {
    const ctrl = new AbortController();
    const token = sessionStorage.getItem('user_token') || localStorage.getItem('user_token') || '';
    fetch(`${API_URL}/api/user/dependents`, { headers: { Authorization: `Bearer ${token}` }, signal: ctrl.signal })
      .then(async (res) => {
        const result = await res.json();
        if (!res.ok || !result.success) throw new Error(result.message || 'Failed to load dependents.');
        const rows: Recipient[] = (Array.isArray(result.data) ? result.data : []).map(
          (row: { id: number | string; name?: string; relation?: string; age?: number; phone?: string; email?: string; avatar?: string }) => ({
            id: `dep-${row.id}`,
            name: row.name || 'Family member',
            relationship: row.relation || 'Family',
            type: 'dependent' as const,
            age: typeof row.age === 'number' ? row.age : undefined,
            phone: row.phone || '',
            email: row.email || '',
            avatar: row.avatar || undefined
          })
        );
        setDependents(rows);
        setDepState('done');
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setDepState('error');
      });
    return () => ctrl.abort();
  }, [depReload]);

  /* Move focus to the step heading (and scroll the body to the top) on each step change. */
  useEffect(() => {
    if (confirmDiscard) return;
    bodyRef.current?.scrollTo({ top: 0 });
    const t = window.setTimeout(() => headingRef.current?.focus({ preventScroll: true }), 30);
    return () => window.clearTimeout(t);
  }, [step, confirmDiscard]);

  /* When the stacked size guide closes, return focus to the button that opened it. */
  useEffect(() => {
    if (prevGuideOpen.current && !sizeGuideOpen) guideBtnRef.current?.focus({ preventScroll: true });
    prevGuideOpen.current = sizeGuideOpen;
  }, [sizeGuideOpen]);

  const self: Recipient = {
    id: profile.id ? `self-${profile.id}` : 'self',
    name: profile.name || 'Myself',
    relationship: 'Self',
    type: 'self',
    phone: profile.phone,
    email: profile.email,
    detail: [profile.phone && formatMobile(normalizeMobile(profile.phone) || profile.phone), profile.email].filter(Boolean).join(' · ')
  };
  const recipients = [self, ...dependents];
  const recipient = recipients.find((r) => r.id === recipientId) || null;
  const sizeInfo = SMART_RING_SIZES.find((s) => s.size === ringSize) || null;

  const dirty =
    !!recipientId || ringSize !== null ||
    (Object.keys(EMPTY_DELIVERY) as (keyof DeliveryForm)[]).some((k) => k !== 'addressType' && delivery[k] !== '');

  const requestClose = () => {
    if (step === 5 || !dirty) onClose();
    else setConfirmDiscard(true);
  };

  /* Prefill contact fields from the chosen recipient, without overwriting anything the user typed. */
  const applyPrefill = (r: Recipient) => {
    const next = { recipientName: r.name === 'Myself' ? '' : r.name, phone: r.phone, email: r.email };
    const prev = lastPrefill.current;
    setDelivery((d) => {
      const out = { ...d };
      (Object.keys(next) as (keyof typeof next)[]).forEach((k) => {
        if (d[k] === '' || d[k] === prev[k]) out[k] = next[k];
      });
      return out;
    });
    lastPrefill.current = next;
  };

  const goTo = (s: Step) => {
    setAnnounce('');
    setStep(s);
  };

  const setField = (k: DeliveryField, v: string) => {
    setDelivery((d) => ({ ...d, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
    if (announce) setAnnounce('');
  };

  const blurField = (k: DeliveryField) => {
    const msg = validateDelivery(delivery)[k];
    const touched = delivery[k] !== '';
    if (touched || errors[k]) setErrors((e) => ({ ...e, [k]: msg }));
  };

  const submitDelivery = (e?: FormEvent) => {
    e?.preventDefault();
    const found = validateDelivery(delivery);
    setErrors(found);
    const bad = FIELD_ORDER.filter((k) => found[k]);
    if (bad.length) {
      setAnnounce(`${bad.length} ${bad.length === 1 ? 'field needs' : 'fields need'} attention before you can continue.`);
      document.getElementById(`${uid}-${bad[0]}`)?.focus();
      return;
    }
    goTo(4);
  };

  const confirmBooking = () => {
    if (submittingRef.current || !recipient || !sizeInfo) return;
    submittingRef.current = true;
    const now = new Date();
    const phone = normalizeMobile(delivery.phone) || delivery.phone.trim();
    const alt = delivery.alternatePhone.trim() ? normalizeMobile(delivery.alternatePhone) || delivery.alternatePhone.trim() : undefined;
    const booking: SmartRingBooking = {
      id: createBookingReference(now),
      createdAt: now.toISOString(),
      source: 'this-device',
      recipient: { id: recipient.id, name: recipient.name, relationship: recipient.relationship, type: recipient.type },
      product: { name: SMART_RING_PRODUCT_NAME, ringSize: String(sizeInfo.size), quantity: 1, unitPrice: SMART_RING_PRICE },
      delivery: {
        recipientName: delivery.recipientName.trim(),
        phone,
        alternatePhone: alt,
        email: delivery.email.trim() || undefined,
        addressLine1: delivery.addressLine1.trim(),
        addressLine2: delivery.addressLine2.trim() || undefined,
        landmark: delivery.landmark.trim() || undefined,
        city: delivery.city.trim(),
        state: delivery.state,
        postalCode: delivery.postalCode.trim(),
        country: COUNTRY,
        addressType: delivery.addressType
      },
      payment: { totalAmount: SMART_RING_PRICE, status: 'Pending' },
      orderStatus: 'Pending Confirmation'
    };
    if (!saveSmartRingBooking(profile.id, booking)) {
      submittingRef.current = false;
      setSaveError(
        profile.id
          ? 'This booking request couldn’t be saved in this browser. Check that site storage is allowed, then try again.'
          : 'Your account details couldn’t be read, so this booking request can’t be saved. Sign in again, then try again.'
      );
      return;
    }
    setSaveError('');
    setCreated(booking);
    setStep(5);
  };

  const canContinue = step === 1 ? !!recipient : step === 2 ? !!sizeInfo : true;
  const fullAddress = [
    delivery.addressLine1, delivery.addressLine2, delivery.landmark && `Near ${delivery.landmark}`,
    delivery.city, delivery.state && `${delivery.state} ${delivery.postalCode}`.trim(), COUNTRY
  ].filter(Boolean).join(', ');

  const stepTitle: Record<Exclude<Step, 5>, { title: string; desc: string }> = {
    1: { title: 'Who is this Smart Ring for?', desc: 'Select the person who will be using the ZoroCare Smart Ring.' },
    2: { title: 'Choose Your Ring Size', desc: 'Select the appropriate ring size for a comfortable fit.' },
    3: { title: 'Where should we deliver your Smart Ring?', desc: 'Enter the delivery address where you would like to receive your Smart Ring.' },
    4: { title: 'Review Your Order & Payment', desc: 'Review your Smart Ring booking information before confirming your request.' }
  };

  /* ---------- Step bodies ---------- */

  const recipientCard = (r: Recipient) => {
    const selected = recipientId === r.id;
    return (
      <label
        key={r.id}
        className={`relative flex items-center gap-3 p-3 sm:p-3.5 rounded-xl border cursor-pointer transition-colors has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-primary/40 ${
          selected ? 'border-primary bg-brand-soft' : 'border-line bg-surface hover:border-line-strong hover:bg-surface-2'
        }`}
      >
        <input
          type="radio"
          name={`${uid}-recipient`}
          value={r.id}
          checked={selected}
          onChange={() => { setRecipientId(r.id); applyPrefill(r); }}
          className="sr-only"
        />
        <Avatar name={r.name} src={r.avatar} />
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-bold text-fg truncate">{r.name}</span>
          <span className="block text-[12px] text-fg-muted truncate">
            {r.relationship}
            {typeof r.age === 'number' && r.age > 0 ? ` · Age ${r.age}` : ''}
            {r.type === 'self' && r.detail ? ` · ${r.detail}` : ''}
          </span>
        </span>
        <span
          aria-hidden
          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${selected ? 'border-primary bg-primary' : 'border-line-strong'}`}
        >
          {selected && <span className="w-2 h-2 rounded-full bg-white" />}
        </span>
      </label>
    );
  };

  const stepBody = () => {
    if (step === 1) {
      return (
        <fieldset className="space-y-5 min-w-0">
          <legend className="sr-only">Who is this Smart Ring for?</legend>
          <div>
            <h4 className="text-[12px] font-bold uppercase tracking-wide text-fg-subtle mb-2">Myself</h4>
            {recipientCard(self)}
          </div>
          <div>
            <h4 className="text-[12px] font-bold uppercase tracking-wide text-fg-subtle mb-2">Family members</h4>
            {depState === 'loading' && (
              <div className="space-y-2" aria-busy="true" aria-label="Loading family members">
                {[0, 1].map((i) => <div key={i} className="h-[66px] rounded-xl bg-surface-2 border border-line motion-safe:animate-pulse" />)}
              </div>
            )}
            {depState === 'error' && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-line bg-surface-2">
                <p className="text-[13px] text-fg-muted flex items-center gap-2">
                  <FiAlertCircle aria-hidden className="w-4 h-4 text-danger shrink-0" />
                  Family members couldn’t be loaded.
                </p>
                <button
                  type="button"
                  onClick={() => { setDepState('loading'); setDepReload((n) => n + 1); }}
                  className="inline-flex items-center gap-1.5 min-h-10 px-3.5 rounded-lg border border-line bg-surface text-[13px] font-semibold text-fg hover:bg-surface-2"
                >
                  <FiRefreshCw aria-hidden className="w-3.5 h-3.5" /> Retry
                </button>
              </div>
            )}
            {depState === 'done' && dependents.length === 0 && (
              <div className="flex items-start gap-3 p-3.5 rounded-xl border border-dashed border-line-strong">
                <FiUsers aria-hidden className="w-5 h-5 text-fg-subtle shrink-0 mt-0.5" />
                <p className="text-[13px] text-fg-muted">
                  No family members added yet. You can add them from the <span className="font-semibold text-fg">Family</span> page and book a ring for them later.
                </p>
              </div>
            )}
            {depState === 'done' && dependents.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">{dependents.map(recipientCard)}</div>
            )}
          </div>
        </fieldset>
      );
    }

    if (step === 2) {
      return (
        <div className="space-y-5">
          <div className="flex items-center gap-4 p-3.5 rounded-xl border border-line bg-surface-2">
            <div className="w-16 h-16 rounded-lg bg-surface border border-line p-2 shrink-0 flex items-center justify-center">
              <img src={SMART_RING_IMAGE_SRC} alt={SMART_RING_PRODUCT_NAME} className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <p className="text-[14px] font-bold text-fg">{SMART_RING_PRODUCT_NAME}</p>
              <p className="text-[12px] text-fg-muted">Titanium · 24×7 heart rate, SpO₂ and sleep tracking</p>
              <p className="text-[14px] font-bold text-fg mt-0.5">{formatINR(SMART_RING_PRICE)}</p>
            </div>
          </div>

          <fieldset className="min-w-0" aria-labelledby={`${uid}-sizes`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <span id={`${uid}-sizes`} className="text-[13px] font-bold text-fg">Ring size <span aria-hidden className="text-danger">*</span></span>
              <button
                ref={guideBtnRef}
                type="button"
                onClick={onOpenSizeGuide}
                className="inline-flex items-center gap-1.5 min-h-10 px-2 -mx-2 rounded-lg text-[13px] font-semibold text-brand hover:underline"
              >
                <FiInfo aria-hidden className="w-4 h-4" /> View Ring Size Guide
              </button>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {SMART_RING_SIZES.map((s) => {
                const selected = ringSize === s.size;
                return (
                  <label
                    key={s.size}
                    className={`flex flex-col items-center justify-center min-h-[60px] rounded-xl border cursor-pointer transition-colors has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-primary/40 ${
                      selected ? 'border-primary bg-primary text-white' : 'border-line bg-surface text-fg hover:border-primary/50 hover:bg-surface-2'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${uid}-size`}
                      value={s.size}
                      checked={selected}
                      onChange={() => onRingSizeChange(s.size)}
                      className="sr-only"
                    />
                    <span className="text-[15px] font-bold leading-none">Size {s.size}</span>
                    <span className={`text-[11px] mt-1 ${selected ? 'text-white/80' : 'text-fg-subtle'}`}>{s.mm}</span>
                  </label>
                );
              })}
            </div>
            <p className="text-[12px] text-fg-subtle mt-2.5">Inner circumference shown under each size, as listed in the size guide.</p>
          </fieldset>
        </div>
      );
    }

    if (step === 3) {
      const f = (k: DeliveryField) => ({
        value: delivery[k],
        onChange: (e: { target: { value: string } }) => setField(k, e.target.value),
        onBlur: () => blurField(k)
      });
      return (
        <form id={`${uid}-delivery`} noValidate onSubmit={submitDelivery} className="space-y-5">
          <section aria-labelledby={`${uid}-contact`}>
            <h4 id={`${uid}-contact`} className="text-[12px] font-bold uppercase tracking-wide text-fg-subtle mb-3">Contact</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3.5">
              <Field id={`${uid}-recipientName`} label="Recipient full name" error={errors.recipientName} className="sm:col-span-2">
                {(a) => <input {...a} {...f('recipientName')} autoComplete="name" maxLength={80} className={inputCls(!!errors.recipientName)} />}
              </Field>
              <Field id={`${uid}-phone`} label="Mobile number" error={errors.phone}>
                {(a) => <input {...a} {...f('phone')} type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" maxLength={16} className={inputCls(!!errors.phone)} />}
              </Field>
              <Field id={`${uid}-alternatePhone`} label="Alternate mobile" optional error={errors.alternatePhone}>
                {(a) => <input {...a} {...f('alternatePhone')} type="tel" inputMode="tel" autoComplete="off" maxLength={16} className={inputCls(!!errors.alternatePhone)} />}
              </Field>
              <Field id={`${uid}-email`} label="Email address" optional error={errors.email} className="sm:col-span-2">
                {(a) => <input {...a} {...f('email')} type="email" inputMode="email" autoComplete="email" maxLength={120} className={inputCls(!!errors.email)} />}
              </Field>
            </div>
            <p className="text-[12px] text-fg-subtle mt-2.5">Changes here apply to this delivery only; profiles aren’t updated.</p>
          </section>

          <section aria-labelledby={`${uid}-addr`}>
            <h4 id={`${uid}-addr`} className="text-[12px] font-bold uppercase tracking-wide text-fg-subtle mb-3">Address</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3.5">
              <Field id={`${uid}-addressLine1`} label="House, flat or building no." error={errors.addressLine1}>
                {(a) => <input {...a} {...f('addressLine1')} autoComplete="address-line1" maxLength={120} className={inputCls(!!errors.addressLine1)} />}
              </Field>
              <Field id={`${uid}-addressLine2`} label="Street or area" error={errors.addressLine2}>
                {(a) => <input {...a} {...f('addressLine2')} autoComplete="address-line2" maxLength={120} className={inputCls(!!errors.addressLine2)} />}
              </Field>
              <Field id={`${uid}-landmark`} label="Landmark" optional className="sm:col-span-2">
                {(a) => <input {...a} {...f('landmark')} autoComplete="off" maxLength={80} className={inputCls(false)} />}
              </Field>
              <Field id={`${uid}-city`} label="City" error={errors.city}>
                {(a) => <input {...a} {...f('city')} autoComplete="address-level2" maxLength={60} className={inputCls(!!errors.city)} />}
              </Field>
              <Field id={`${uid}-state`} label="State" error={errors.state}>
                {(a) => (
                  <select {...a} {...f('state')} autoComplete="address-level1" className={`${inputCls(!!errors.state)} ${delivery.state ? '' : 'text-fg-subtle'}`}>
                    <option value="">Select state</option>
                    {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                )}
              </Field>
              <Field id={`${uid}-postalCode`} label="PIN code" error={errors.postalCode}>
                {(a) => <input {...a} {...f('postalCode')} inputMode="numeric" autoComplete="postal-code" maxLength={6} className={inputCls(!!errors.postalCode)} />}
              </Field>
              <div>
                <label htmlFor={`${uid}-country`} className="block text-[13px] font-semibold text-fg-muted mb-1.5">Country</label>
                <input id={`${uid}-country`} value={COUNTRY} readOnly aria-describedby={`${uid}-country-note`} className={`${inputCls(false)} bg-surface-2 text-fg-muted`} />
                <p id={`${uid}-country-note`} className="sr-only">Delivery is available in India only.</p>
              </div>
            </div>
          </section>

          <fieldset className="min-w-0">
            <legend className="text-[12px] font-bold uppercase tracking-wide text-fg-subtle mb-3">Address type</legend>
            <div className="grid grid-cols-3 gap-2 max-w-md">
              {([['Home', FiHome], ['Work', FiBriefcase], ['Other', FiMapPin]] as const).map(([t, Icon]) => {
                const selected = delivery.addressType === t;
                return (
                  <label
                    key={t}
                    className={`flex items-center justify-center gap-2 min-h-11 rounded-lg border cursor-pointer text-[13px] font-semibold transition-colors has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-primary/40 ${
                      selected ? 'border-primary bg-brand-soft text-brand' : 'border-line bg-surface text-fg-muted hover:bg-surface-2'
                    }`}
                  >
                    <input type="radio" name={`${uid}-atype`} value={t} checked={selected} onChange={() => setDelivery((d) => ({ ...d, addressType: t }))} className="sr-only" />
                    <Icon aria-hidden className="w-4 h-4" /> {t}
                  </label>
                );
              })}
            </div>
          </fieldset>
        </form>
      );
    }

    if (step === 4) {
      const editBtn = (to: Step, what: string) => (
        <button
          type="button"
          onClick={() => goTo(to)}
          aria-label={`Edit ${what}`}
          className="inline-flex items-center gap-1 min-h-9 px-2 -mr-2 rounded-lg text-[12px] font-semibold text-brand hover:bg-brand-soft"
        >
          <FiEdit2 aria-hidden className="w-3.5 h-3.5" /> Edit
        </button>
      );
      return (
        <div className="space-y-4">
          <section className="flex items-center gap-4 p-3.5 rounded-xl border border-line">
            <div className="w-16 h-16 rounded-lg bg-surface-2 border border-line p-2 shrink-0 flex items-center justify-center">
              <img src={SMART_RING_IMAGE_SRC} alt={SMART_RING_PRODUCT_NAME} className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-bold text-fg">{SMART_RING_PRODUCT_NAME}</p>
              <p className="text-[12px] text-fg-muted">Size {sizeInfo?.size} · Qty 1</p>
            </div>
            <p className="text-[15px] font-bold text-fg shrink-0">{formatINR(SMART_RING_PRICE)}</p>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="rounded-xl border border-line p-3.5" aria-labelledby={`${uid}-bk`}>
              <div className="flex items-center justify-between">
                <h4 id={`${uid}-bk`} className="text-[13px] font-bold text-fg">Booking</h4>
              </div>
              <dl className="divide-y divide-line">
                <div className="py-2">
                  <dt className="sr-only">Booked for</dt>
                  <dd className="flex items-center gap-2.5">
                    <Avatar name={recipient?.name || ''} src={recipient?.avatar} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold text-fg truncate">{recipient?.name}</span>
                      <span className="block text-[12px] text-fg-muted">{recipient?.relationship}</span>
                    </span>
                    {editBtn(1, 'recipient')}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2 text-[13px]">
                  <dt className="text-fg-muted">Ring size</dt>
                  <dd className="flex items-center gap-2 font-semibold text-fg">Size {sizeInfo?.size} {editBtn(2, 'ring size')}</dd>
                </div>
              </dl>
            </section>

            <section className="rounded-xl border border-line p-3.5" aria-labelledby={`${uid}-dl`}>
              <div className="flex items-center justify-between">
                <h4 id={`${uid}-dl`} className="text-[13px] font-bold text-fg">Delivery</h4>
                {editBtn(3, 'delivery details')}
              </div>
              <div className="text-[13px] text-fg-muted space-y-0.5 pt-1">
                <p className="font-semibold text-fg">
                  {delivery.recipientName}{' '}
                  <span className="ml-1 align-middle px-1.5 py-px rounded bg-surface-2 border border-line text-[11px] font-semibold text-fg-muted">{delivery.addressType}</span>
                </p>
                <p>{formatMobile(normalizeMobile(delivery.phone) || delivery.phone)}</p>
                <p className="break-words">{fullAddress}</p>
              </div>
            </section>
          </div>

          <section className="rounded-xl border border-line p-3.5" aria-labelledby={`${uid}-pr`}>
            <h4 id={`${uid}-pr`} className="text-[13px] font-bold text-fg">Price details</h4>
            <dl className="divide-y divide-line">
              <SummaryRow label="Smart Ring price (1 item)">{formatINR(SMART_RING_PRICE)}</SummaryRow>
              <div className="flex items-center justify-between gap-4 pt-2.5 pb-1">
                <dt className="text-[14px] font-bold text-fg">Total payable</dt>
                <dd className="text-[17px] font-bold text-fg">{formatINR(SMART_RING_PRICE)}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-line bg-surface-2 p-3.5" aria-labelledby={`${uid}-pay`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 id={`${uid}-pay`} className="text-[13px] font-bold text-fg">Payment</h4>
              <StatusPill>Payment Pending</StatusPill>
            </div>
            <p className="text-[13px] text-fg-muted mt-2 flex items-start gap-2">
              <FiInfo aria-hidden className="w-4 h-4 mt-0.5 shrink-0 text-brand" />
              <span>
                Online payment isn’t available yet, so no payment details are collected. Your booking request will be recorded.
                Payment integration will be available soon.
              </span>
            </p>
          </section>

          {saveError && (
            <p role="alert" className="text-[13px] font-medium text-danger flex items-start gap-2 p-3 rounded-lg border border-danger/30 bg-danger/10">
              <FiAlertCircle aria-hidden className="w-4 h-4 mt-0.5 shrink-0" /> {saveError}
            </p>
          )}
        </div>
      );
    }

    /* Step 5: confirmation */
    return (
      <div className="max-w-lg mx-auto text-center pt-2 sm:pt-4">
        <div className="mx-auto w-14 h-14 rounded-full bg-success/15 text-success flex items-center justify-center">
          <FiCheck aria-hidden className="w-7 h-7 stroke-[3]" />
        </div>
        <dl className="mt-5 text-left rounded-xl border border-line divide-y divide-line px-3.5">
          <SummaryRow label="Booking reference"><span className="font-mono">{created?.id}</span></SummaryRow>
          <SummaryRow label="Booked for">{created?.recipient.name} ({created?.recipient.relationship})</SummaryRow>
          <SummaryRow label="Ring size">Size {created?.product.ringSize}</SummaryRow>
          <SummaryRow label="Total payable">{formatINR(created?.payment.totalAmount ?? SMART_RING_PRICE)}</SummaryRow>
          <SummaryRow label="Payment status"><StatusPill>Pending</StatusPill></SummaryRow>
          <SummaryRow label="Booking status"><StatusPill>Pending Confirmation</StatusPill></SummaryRow>
        </dl>
        <p className="text-[13px] text-fg-muted mt-4 leading-relaxed">
          Your Smart Ring booking request has been saved on this device. Payment and order confirmation will be completed once the
          required integrations are available.
        </p>
      </div>
    );
  };

  /* ---------- Layout ---------- */

  const current = step === 5 ? null : stepTitle[step];

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="zc-modal-overlay zc-modal-full z-50"
        onMouseDown={(e) => { if (e.target === e.currentTarget) requestClose(); }}
      >
        <div
          className="bg-surface text-fg w-full sm:max-w-[760px] sm:h-[min(720px,calc(100dvh-2rem))] rounded-xl border border-line shadow-lg relative flex flex-col overflow-hidden"
          style={{ paddingTop: 0, paddingBottom: 0 }}
        >
          {/* Header */}
          <header data-tour="ring-booking-header" className="shrink-0 border-b border-line px-3 sm:px-6 pt-[max(env(safe-area-inset-top),0.5rem)] sm:pt-5 pb-3 sm:pb-4 [@media(max-height:520px)]:!py-2">
            <div className="flex items-center gap-2 sm:gap-3 min-h-11">
              {step > 1 && step < 5 && (
                <button
                  type="button"
                  onClick={() => goTo((step - 1) as Step)}
                  aria-label="Back to previous step"
                  className="sm:hidden w-11 h-11 -ml-1 rounded-full flex items-center justify-center text-fg hover:bg-surface-2"
                >
                  <FiChevronLeft aria-hidden className="w-6 h-6" />
                </button>
              )}
              <div className="min-w-0 flex-1">
                <h2 id={titleId} className="font-heading text-[16px] sm:text-[19px] font-bold text-fg leading-tight truncate">
                  {step === 5 ? 'Smart Ring Booking Request Created' : 'Book a Smart Ring'}
                </h2>
                {step < 5 && (
                  <p className="text-[12px] sm:text-[13px] text-fg-muted mt-0.5 truncate">
                    <span className="sm:hidden">Step {step} of 4 · {STEPS[step - 1]}</span>
                    <span className="hidden sm:inline [@media(max-height:520px)]:!hidden">Complete the following steps to book your Smart Ring.</span>
                  </p>
                )}
              </div>
              <button data-tour="ring-booking-close"
                type="button"
                data-zc-close
                onClick={requestClose}
                aria-label={step === 5 ? 'Close' : 'Close booking'}
                className="w-11 h-11 -mr-1 rounded-full flex items-center justify-center text-fg-muted hover:text-fg hover:bg-surface-2 shrink-0"
              >
                <FiX aria-hidden className="w-5 h-5" />
              </button>
            </div>

            {step < 5 && (
              <>
                {/* Phones: compact progress bar */}
                <div className="sm:hidden mt-2 grid grid-cols-4 gap-1.5" aria-hidden>
                  {STEPS.map((_, i) => (
                    <span key={i} className={`h-1 rounded-full ${i < step ? 'bg-primary' : 'bg-line'}`} />
                  ))}
                </div>
                {/* Tablet and desktop: labelled step indicator */}
                <ol className="hidden sm:flex items-center mt-4 [@media(max-height:520px)]:!mt-1.5" aria-label={`Step ${step} of 4`}>
                  {STEPS.map((label, i) => {
                    const n = i + 1;
                    const state = n < step ? 'done' : n === step ? 'current' : 'todo';
                    return (
                      <li key={label} className={`flex items-center ${n < 4 ? 'flex-1' : ''}`} aria-current={state === 'current' ? 'step' : undefined}>
                        <span className="flex items-center gap-2 shrink-0">
                          <span
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold border-2 ${
                              state === 'done' ? 'bg-primary border-primary text-white'
                                : state === 'current' ? 'border-primary text-brand bg-brand-soft'
                                  : 'border-line-strong text-fg-subtle'
                            }`}
                          >
                            {state === 'done' ? <FiCheck aria-hidden className="w-3.5 h-3.5 stroke-[3]" /> : n}
                          </span>
                          <span className={`text-[13px] font-semibold whitespace-nowrap ${state === 'todo' ? 'text-fg-subtle' : 'text-fg'}`}>
                            {label}
                            <span className="sr-only">{state === 'done' ? ' (completed)' : state === 'current' ? ' (current step)' : ''}</span>
                          </span>
                        </span>
                        {n < 4 && <span aria-hidden className={`flex-1 h-0.5 mx-3 rounded-full ${n < step ? 'bg-primary' : 'bg-line'}`} />}
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </header>

          {/* Body */}
          <div ref={bodyRef} className="relative flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5 [@media(max-height:520px)]:!py-3">
            {current && (
              <div className="mb-5">
                <h3 ref={headingRef} tabIndex={-1} className="font-heading text-[17px] sm:text-[18px] font-bold text-fg outline-none">
                  {current.title}
                </h3>
                <p className="text-[13px] text-fg-muted mt-1">{current.desc}</p>
              </div>
            )}
            {step === 5 && <h3 ref={headingRef} tabIndex={-1} className="sr-only">Booking request created</h3>}
            {stepBody()}
            <p aria-live="polite" role="status" className={announce ? 'mt-4 text-[13px] font-medium text-danger' : 'sr-only'}>
              {announce}
            </p>
          </div>

          {/* Footer */}
          <footer className="shrink-0 border-t border-line bg-surface px-4 sm:px-6 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] sm:py-4 [@media(max-height:520px)]:!py-2">
            {step === 5 ? (
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => created && onViewOrder(created)}
                  className="h-12 sm:h-11 px-6 rounded-lg bg-primary hover:bg-primary-hover text-white text-[14px] font-bold"
                >
                  View My Order
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                {step === 4 && (
                  <div className="sm:hidden min-w-0">
                    <p className="text-[11px] text-fg-muted leading-none">Total payable</p>
                    <p className="text-[16px] font-bold text-fg mt-1">{formatINR(SMART_RING_PRICE)}</p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={requestClose}
                  className="hidden sm:inline-flex items-center h-11 px-3 -ml-3 rounded-lg text-[14px] font-semibold text-fg-muted hover:text-fg hover:bg-surface-2"
                >
                  Cancel
                </button>
                <div className="flex-1" />
                {step > 1 && (
                  <button
                    type="button"
                    onClick={() => goTo((step - 1) as Step)}
                    className="hidden sm:inline-flex items-center gap-1.5 h-11 px-4 rounded-lg border border-line bg-surface text-[14px] font-semibold text-fg hover:bg-surface-2"
                  >
                    <FiArrowLeft aria-hidden className="w-4 h-4" /> Back
                  </button>
                )}
                {step === 4 ? (
                  <button
                    key="confirm"
                    type="button"
                    onClick={confirmBooking}
                    className="flex-1 sm:flex-none h-12 sm:h-11 px-6 rounded-lg bg-primary hover:bg-primary-hover text-white text-[14px] font-bold whitespace-nowrap"
                  >
                    Confirm Booking
                  </button>
                ) : step === 3 ? (
                  <button
                    key="submit-delivery"
                    type="submit"
                    form={`${uid}-delivery`}
                    className="w-full sm:w-auto h-12 sm:h-11 px-6 rounded-lg bg-primary hover:bg-primary-hover text-white text-[14px] font-bold"
                  >
                    Continue
                  </button>
                ) : (
                  <button
                    key={`continue-${step}`}
                    type="button"
                    disabled={!canContinue}
                    onClick={() => goTo((step + 1) as Step)}
                    className="w-full sm:w-auto h-12 sm:h-11 px-6 rounded-lg bg-primary hover:bg-primary-hover text-white text-[14px] font-bold disabled:bg-line disabled:text-fg-subtle disabled:cursor-not-allowed disabled:shadow-none"
                  >
                    Continue
                  </button>
                )}
              </div>
            )}
          </footer>
        </div>
      </div>

      {confirmDiscard && (
        <div role="dialog" aria-modal="true" aria-labelledby={`${uid}-discard`} aria-describedby={`${uid}-discard-d`} className="zc-modal-overlay z-50">
          <div className="bg-surface text-fg w-full max-w-sm rounded-xl border border-line shadow-lg p-5">
            <h3 id={`${uid}-discard`} className="font-heading text-[17px] font-bold">Discard this booking?</h3>
            <p id={`${uid}-discard-d`} className="text-[13px] text-fg-muted mt-1.5">
              Your selections and delivery details will be lost.
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 mt-5">
              <button
                type="button"
                data-zc-close
                onClick={() => setConfirmDiscard(false)}
                className="h-11 px-4 rounded-lg border border-line bg-surface text-[14px] font-semibold text-fg hover:bg-surface-2"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={() => { setConfirmDiscard(false); onClose(); }}
                className="h-11 px-4 rounded-lg border border-danger/50 text-danger hover:bg-danger/10 text-[14px] font-bold"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SmartRingBookingModal;
