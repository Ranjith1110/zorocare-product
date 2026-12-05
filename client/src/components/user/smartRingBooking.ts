/**
 * Smart Ring booking: product constants, the booking record shape and its
 * frontend-only persistence.
 *
 * Bookings are booking *requests* saved in this browser tab only (sessionStorage,
 * the same mechanism the Smart Ring module already used). They are not sent to a
 * server, no payment is taken, and every record stays "Payment Pending" /
 * "Pending Confirmation" until real order and payment APIs exist. When they do,
 * replace `loadSmartRingBookings` / `saveSmartRingBooking` with API calls that
 * return the same `SmartRingBooking` shape and map server statuses onto
 * `SmartRingOrderStatus` / `SmartRingPaymentStatus`.
 */

/* ---------- Product (single source for the values already shown on the page) ---------- */

export const SMART_RING_PRODUCT_NAME = 'Zoro Care Smart Ring';
export const SMART_RING_IMAGE_SRC = '/home/ecosystem-features/smart-ring.png';
/** The existing Smart Ring price shown on the page (₹7,999). */
export const SMART_RING_PRICE = 7999;

/** Supported sizes and inner circumferences, exactly as listed in the existing size guide. */
export const SMART_RING_SIZES: ReadonlyArray<{ size: number; mm: string }> = [
  { size: 6, mm: '51.9 mm' },
  { size: 7, mm: '54.4 mm' },
  { size: 8, mm: '57.0 mm' },
  { size: 9, mm: '59.5 mm' },
  { size: 10, mm: '62.1 mm' },
  { size: 11, mm: '64.6 mm' }
];

export const formatINR = (amount: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

/* ---------- Booking record ---------- */

export type SmartRingAddressType = 'Home' | 'Work' | 'Other';
/** Statuses the frontend can show today, plus the ones a future order API is expected to return. */
export type SmartRingOrderStatus =
  | 'Pending Confirmation'
  | 'Order Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';
export type SmartRingPaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export interface SmartRingBooking {
  id: string;
  createdAt: string;
  /** Where the record lives. Only 'this-device' exists until the order API is available. */
  source: 'this-device';
  recipient: {
    id: string;
    name: string;
    relationship: string;
    type: 'self' | 'dependent';
  };
  product: {
    name: string;
    ringSize: string;
    quantity: number;
    unitPrice: number;
  };
  delivery: {
    recipientName: string;
    phone: string;
    alternatePhone?: string;
    email?: string;
    addressLine1: string;
    addressLine2?: string;
    landmark?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    addressType: SmartRingAddressType;
  };
  payment: {
    totalAmount: number;
    status: SmartRingPaymentStatus;
  };
  orderStatus: SmartRingOrderStatus;
}

/* ---------- Order timeline ---------- */

export const SMART_RING_ORDER_STAGES = [
  'Booking Request Created',
  'Payment Confirmation',
  'Order Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered'
] as const;
export type SmartRingOrderStage = (typeof SMART_RING_ORDER_STAGES)[number];
export type SmartRingStageState = 'completed' | 'pending' | 'upcoming';

/**
 * State of each timeline stage, derived only from the record's own statuses
 * (never from time). With today's frontend-only records this always gives:
 * created = completed, payment + confirmation = pending, the rest upcoming.
 */
export const getSmartRingTimeline = (booking: SmartRingBooking) => {
  const paid = booking.payment.status === 'Paid';
  const fulfilment: SmartRingOrderStatus[] = ['Order Confirmed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'];
  const reached = fulfilment.indexOf(booking.orderStatus); // -1 while pending confirmation

  return SMART_RING_ORDER_STAGES.map((stage): { stage: SmartRingOrderStage; state: SmartRingStageState } => {
    if (stage === 'Booking Request Created') return { stage, state: 'completed' };
    if (stage === 'Payment Confirmation') return { stage, state: paid ? 'completed' : 'pending' };
    const idx = fulfilment.indexOf(stage as SmartRingOrderStatus);
    if (idx <= reached) return { stage, state: 'completed' };
    if (stage === 'Order Confirmed') return { stage, state: 'pending' };
    return { stage, state: 'upcoming' };
  });
};

/* ---------- Persistence (this browser tab only, scoped to the signed-in user) ---------- */

const storageKey = (userId: string) => `user_smart_ring_bookings:${userId}`;
/** Pre-existing single-order key written by the earlier Smart Ring booking panel. */
const LEGACY_ORDER_KEY = 'user_smart_ring_order';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isStr = (v: unknown): v is string => typeof v === 'string';

const isBooking = (v: unknown): v is SmartRingBooking => {
  if (!isObj(v)) return false;
  const { recipient, product, delivery, payment } = v;
  return (
    isStr(v.id) && isStr(v.createdAt) && isStr(v.orderStatus) &&
    isObj(recipient) && isStr(recipient.name) && isStr(recipient.relationship) &&
    isObj(product) && isStr(product.ringSize) && typeof product.unitPrice === 'number' &&
    isObj(delivery) && isStr(delivery.recipientName) && isStr(delivery.phone) && isStr(delivery.addressLine1) &&
    isStr(delivery.city) && isStr(delivery.state) && isStr(delivery.postalCode) &&
    isObj(payment) && typeof payment.totalAmount === 'number' && isStr(payment.status)
  );
};

const readJSON = (key: string): unknown => {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null; // storage unavailable or malformed JSON
  }
};

/**
 * Converts the earlier panel's single order (no payment was ever taken) into the
 * current shape so it stays visible. Its address was one free-text line.
 */
const fromLegacy = (v: unknown, selfName: string): SmartRingBooking | null => {
  if (!isObj(v) || !isStr(v.orderId) || typeof v.ringSize !== 'number') return null;
  const isSelf = v.bookingFor !== 'Dependent';
  return {
    id: v.orderId,
    createdAt: isStr(v.orderedAt) ? v.orderedAt : '',
    source: 'this-device',
    recipient: {
      id: isSelf ? 'self' : 'dependent',
      name: isSelf ? selfName || 'Myself' : 'Family member',
      relationship: isSelf ? 'Self' : 'Dependent',
      type: isSelf ? 'self' : 'dependent'
    },
    product: { name: SMART_RING_PRODUCT_NAME, ringSize: String(v.ringSize), quantity: 1, unitPrice: SMART_RING_PRICE },
    delivery: {
      recipientName: isSelf ? selfName || '' : '',
      phone: '',
      addressLine1: isStr(v.address) ? v.address : '',
      city: '',
      state: '',
      postalCode: '',
      country: 'India',
      addressType: 'Home'
    },
    payment: { totalAmount: SMART_RING_PRICE, status: 'Pending' },
    orderStatus: 'Pending Confirmation'
  };
};

/** Newest first. Malformed entries are skipped; nothing is thrown. */
export const loadSmartRingBookings = (userId: string | null, selfName = ''): SmartRingBooking[] => {
  const list: SmartRingBooking[] = [];
  if (userId) {
    const stored = readJSON(storageKey(userId));
    if (Array.isArray(stored)) stored.forEach((b) => isBooking(b) && list.push(b));
  }
  const legacy = fromLegacy(readJSON(LEGACY_ORDER_KEY), selfName);
  if (legacy && !list.some((b) => b.id === legacy.id)) list.push(legacy);
  const time = (b: SmartRingBooking) => Date.parse(b.createdAt) || 0;
  return list.sort((a, b) => time(b) - time(a));
};

/** Appends a booking (never replaces an existing one). Returns false if it could not be saved. */
export const saveSmartRingBooking = (userId: string | null, booking: SmartRingBooking): boolean => {
  if (!userId) return false;
  try {
    const stored = readJSON(storageKey(userId));
    const list = Array.isArray(stored) ? stored.filter(isBooking) : [];
    if (list.some((b) => b.id === booking.id)) return true;
    list.push(booking);
    sessionStorage.setItem(storageKey(userId), JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
};

/** Local reference such as ZR-BKG-20261205-7Q4K. Not an order or payment ID. */
export const createBookingReference = (date = new Date()) => {
  const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  return `ZR-BKG-${ymd}-${suffix}`;
};

export const formatBookingDate = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso || '—';
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
};

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('') || '?';
