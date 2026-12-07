import { forwardRef } from 'react';
import type { ReactNode } from 'react';
import { FiCheck, FiClock, FiInfo, FiPackage } from 'react-icons/fi';
import {
  SMART_RING_IMAGE_SRC, formatBookingDate, formatINR, getSmartRingTimeline, initialsOf
} from './smartRingBooking';
import type { SmartRingBooking, SmartRingOrderStage, SmartRingStageState } from './smartRingBooking';

interface Props {
  bookings: SmartRingBooking[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

const STAGE_NOTE: Record<SmartRingOrderStage, Partial<Record<SmartRingStageState, string>>> = {
  'Booking Request Created': { completed: 'Saved on this device' },
  'Payment Confirmation': { pending: 'Awaiting online payment', completed: 'Payment received' },
  'Order Confirmed': { pending: 'Awaiting confirmation', completed: 'Confirmed by ZoroCare' },
  Processing: {},
  Shipped: {},
  'Out for Delivery': {},
  Delivered: {}
};
const STATE_LABEL: Record<SmartRingStageState, string> = { completed: 'Completed', pending: 'Pending', upcoming: 'Upcoming' };

const Badge = ({ tone, children }: { tone: 'warning' | 'neutral'; children: ReactNode }) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[12px] font-bold whitespace-nowrap ${
      tone === 'warning' ? 'bg-warning/10 text-[color-mix(in_srgb,var(--zc-warning)_78%,var(--zc-text))] border-warning/25' : 'bg-surface-2 text-fg-muted border-line'
    }`}
  >
    {children}
  </span>
);

const StageDot = ({ state, n }: { state: SmartRingStageState; n: number }) => (
  <span
    aria-hidden
    className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold shrink-0 border-2 ${
      state === 'completed' ? 'bg-primary border-primary text-white'
        : state === 'pending' ? 'bg-surface border-warning text-warning'
          : 'bg-surface border-line-strong text-fg-subtle'
    }`}
  >
    {state === 'completed' ? <FiCheck className="w-4 h-4 stroke-[3]" /> : state === 'pending' ? <FiClock className="w-3.5 h-3.5" /> : n}
  </span>
);

const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="rounded-xl border border-line p-3.5 sm:p-4 min-w-0">
    <h4 className="text-[12px] font-bold uppercase tracking-wide text-fg-subtle mb-2.5">{title}</h4>
    {children}
  </section>
);

const SmartRingOrderSection = forwardRef<HTMLDivElement, Props>(({ bookings, activeId, onSelect }, ref) => {
  const booking = bookings.find((b) => b.id === activeId) || bookings[0];
  if (!booking) return null;
  const timeline = getSmartRingTimeline(booking);
  const d = booking.delivery;
  const address = [
    d.addressLine1, d.addressLine2, d.landmark && `Near ${d.landmark}`, d.city, [d.state, d.postalCode].filter(Boolean).join(' '), d.country
  ].filter(Boolean).join(', ');
  const total = booking.payment.totalAmount;

  return (
    <div data-tour="ring-order" ref={ref} className="bg-surface rounded-xl border border-line shadow-xs scroll-mt-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 p-4 sm:p-5 border-b border-line">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0">
            <FiPackage aria-hidden className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 id="smart-ring-order-heading" tabIndex={-1} className="font-heading text-[17px] font-bold text-fg outline-none">
              Your Smart Ring Order
            </h3>
            <p className="text-[12px] text-fg-muted mt-0.5">
              <span className="font-mono font-semibold text-fg">{booking.id}</span>
              <span aria-hidden> · </span>
              <span>Booked {formatBookingDate(booking.createdAt)}</span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <Badge tone="warning"><FiClock aria-hidden className="w-3 h-3" /> {booking.orderStatus}</Badge>
          <Badge tone="warning">Payment {booking.payment.status}</Badge>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <p className="flex items-start gap-2 text-[12px] text-fg-muted">
          <FiInfo aria-hidden className="w-4 h-4 shrink-0 text-brand mt-px" />
          This is a booking request saved on this device only. It hasn’t been sent to ZoroCare yet, and no payment has been taken.
        </p>

        {bookings.length > 1 && (
          <div role="group" aria-label="Your booking requests" className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {bookings.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-pressed={b.id === booking.id}
                onClick={() => onSelect(b.id)}
                className={`shrink-0 min-h-10 px-3 rounded-lg border text-left text-[12px] transition-colors ${
                  b.id === booking.id ? 'border-primary bg-brand-soft text-brand' : 'border-line text-fg-muted hover:bg-surface-2'
                }`}
              >
                <span className="font-semibold">{b.recipient.name}</span> · Size {b.product.ringSize}
              </button>
            ))}
          </div>
        )}

        {/* Details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          <Block title="Product">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-lg bg-surface-2 border border-line p-1.5 shrink-0 flex items-center justify-center">
                <img src={SMART_RING_IMAGE_SRC} alt={booking.product.name} className="w-full h-full object-contain" />
              </div>
              <div className="min-w-0 text-[13px]">
                <p className="font-bold text-fg">{booking.product.name}</p>
                <p className="text-fg-muted">Size {booking.product.ringSize} · Qty {booking.product.quantity}</p>
              </div>
            </div>
            <dl className="mt-3 pt-2.5 border-t border-line text-[13px] space-y-1">
              <div className="flex justify-between gap-3"><dt className="text-fg-muted">Price</dt><dd className="font-semibold text-fg">{formatINR(booking.product.unitPrice)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="font-semibold text-fg">Total payable</dt><dd className="font-bold text-fg">{formatINR(total)}</dd></div>
            </dl>
          </Block>

          <Block title="Booked for">
            <div className="flex items-center gap-3">
              <span aria-hidden className="w-10 h-10 rounded-full bg-brand-soft text-brand text-[13px] font-bold flex items-center justify-center shrink-0">
                {initialsOf(booking.recipient.name)}
              </span>
              <div className="min-w-0 text-[13px]">
                <p className="font-bold text-fg truncate">{booking.recipient.name}</p>
                <p className="text-fg-muted">{booking.recipient.relationship}</p>
              </div>
            </div>
          </Block>

          <Block title="Delivery">
            <div className="text-[13px] text-fg-muted space-y-0.5">
              {d.recipientName && (
                <p className="font-semibold text-fg">
                  {d.recipientName}{' '}
                  <span className="ml-1 align-middle px-1.5 py-px rounded bg-surface-2 border border-line text-[11px] font-semibold text-fg-muted">{d.addressType}</span>
                </p>
              )}
              {d.phone && <p>{d.phone.length === 10 ? `+91 ${d.phone.slice(0, 5)} ${d.phone.slice(5)}` : d.phone}</p>}
              <p className="break-words">{address || '—'}</p>
            </div>
          </Block>
        </div>

        {/* Timeline */}
        <section data-tour="ring-timeline" aria-labelledby="smart-ring-track-heading">
          <h4 id="smart-ring-track-heading" className="text-[12px] font-bold uppercase tracking-wide text-fg-subtle mb-3">Order status</h4>

          {/* Desktop: horizontal */}
          <ol className="hidden lg:grid grid-cols-7">
            {timeline.map(({ stage, state }, i) => (
              <li key={stage} className="relative flex flex-col items-center text-center px-1" aria-current={state === 'pending' && i === 1 ? 'step' : undefined}>
                {i > 0 && (
                  <span aria-hidden className={`absolute top-4 right-1/2 w-full h-0.5 ${state === 'completed' ? 'bg-primary' : 'bg-line'}`} />
                )}
                <StageDot state={state} n={i + 1} />
                <p className={`mt-2 text-[12px] font-semibold leading-tight ${state === 'upcoming' ? 'text-fg-subtle' : 'text-fg'}`}>{stage}</p>
                <p className={`text-[11px] mt-0.5 ${state === 'pending' ? 'text-warning font-semibold' : 'text-fg-subtle'}`}>
                  {STAGE_NOTE[stage][state] || STATE_LABEL[state]}
                </p>
                {STAGE_NOTE[stage][state] && <span className="sr-only">({STATE_LABEL[state]})</span>}
              </li>
            ))}
          </ol>

          {/* Phones and tablets: vertical */}
          <ol className="lg:hidden">
            {timeline.map(({ stage, state }, i) => (
              <li key={stage} className="relative flex gap-3 pb-4 last:pb-0" aria-current={state === 'pending' && i === 1 ? 'step' : undefined}>
                {i < timeline.length - 1 && (
                  <span aria-hidden className={`absolute left-4 top-8 bottom-0 w-0.5 -translate-x-1/2 ${timeline[i + 1].state === 'completed' ? 'bg-primary' : 'bg-line'}`} />
                )}
                <StageDot state={state} n={i + 1} />
                <div className="min-w-0 pt-1">
                  <p className={`text-[13px] font-semibold leading-tight ${state === 'upcoming' ? 'text-fg-subtle' : 'text-fg'}`}>{stage}</p>
                  <p className={`text-[12px] mt-0.5 ${state === 'pending' ? 'text-warning font-semibold' : 'text-fg-subtle'}`}>
                    {STAGE_NOTE[stage][state] || STATE_LABEL[state]}
                    {stage === 'Booking Request Created' && ` · ${formatBookingDate(booking.createdAt)}`}
                  </p>
                  {STAGE_NOTE[stage][state] && <span className="sr-only">({STATE_LABEL[state]})</span>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
});
SmartRingOrderSection.displayName = 'SmartRingOrderSection';

export default SmartRingOrderSection;
