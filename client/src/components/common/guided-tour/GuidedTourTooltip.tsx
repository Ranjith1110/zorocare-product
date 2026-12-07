import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import type { CSSProperties, FC } from 'react';
import { FiX } from 'react-icons/fi';
import Button from '../Button';
import type { GuidedTourStep } from './tourTypes';

export type TooltipLayout =
    /** `pos` stays null until the card has been measured, so it never flashes in the wrong place. */
    | { mode: 'float'; width: number; pos: { top: number; left: number } | null }
    | { mode: 'sheet'; side: 'top' | 'bottom'; bottomOffset: number };

interface Props {
    step: GuidedTourStep;
    position: number;
    total: number;
    layout: TooltipLayout;
    animate: boolean;
    isFirst: boolean;
    isLast: boolean;
    onSize: (size: { w: number; h: number }) => void;
    onPrev: () => void;
    onNext: () => void;
    onSkip: () => void;
    onClose: () => void;
}

/**
 * Compact step card. On phones it is a bottom panel that sits above the bottom navigation (or at the
 * top when the target lives in the bottom bar); on tablets and desktops it floats beside the target.
 */
const GuidedTourTooltip: FC<Props> = ({ step, position, total, layout, animate, isFirst, isLast, onSize, onPrev, onNext, onSkip, onClose }) => {
    const rootRef = useRef<HTMLDivElement>(null);
    const titleId = useId();
    const descId = useId();

    // Report the card's size so placement can avoid covering the target.
    useLayoutEffect(() => {
        const el = rootRef.current;
        if (!el) return undefined;
        const ro = new ResizeObserver(() => onSize({ w: el.offsetWidth, h: el.offsetHeight }));
        ro.observe(el);
        return () => ro.disconnect();
    }, [onSize]);

    // Keyboard users land on the primary action of each step; the live region announces the content.
    const ready = layout.mode === 'sheet' || layout.pos !== null;
    useEffect(() => {
        if (ready) rootRef.current?.querySelector<HTMLElement>('[data-tour-primary]')?.focus({ preventScroll: true });
    }, [step.id, ready]);

    const sheet = layout.mode === 'sheet';
    const style: CSSProperties =
        layout.mode === 'float'
            ? layout.pos
                ? { top: layout.pos.top, left: layout.pos.left, width: layout.width }
                : { top: 0, left: 0, width: layout.width, visibility: 'hidden' }
            : layout.side === 'bottom'
              ? { bottom: `calc(${layout.bottomOffset}px + 8px)`, left: 'max(8px, env(safe-area-inset-left))', right: 'max(8px, env(safe-area-inset-right))' }
              : { top: 'max(8px, env(safe-area-inset-top))', left: 'max(8px, env(safe-area-inset-left))', right: 'max(8px, env(safe-area-inset-right))' };

    return (
        <div
            ref={rootRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            data-tour-card
            style={style}
            className={`fixed z-[1001] border border-line bg-surface text-fg shadow-[0_12px_32px_-12px_rgb(22_0_44/0.45)] ${
                sheet ? 'rounded-2xl p-4' : 'rounded-xl p-4'
            } ${animate && !sheet ? 'transition-[top,left] duration-200 ease-out motion-reduce:transition-none' : ''}`}
        >
            <div className="flex items-start justify-between gap-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">
                    Step {position} of {total}
                </p>
                <button
                    type="button"
                    aria-label="Close tour"
                    onClick={onClose}
                    className="-mr-1.5 -mt-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg max-sm:h-11 max-sm:w-11"
                >
                    <FiX className="h-4 w-4" aria-hidden="true" />
                </button>
            </div>

            <h2 id={titleId} className="mt-0.5 text-[15px] font-bold leading-snug text-fg">
                {step.title}
            </h2>
            <p id={descId} className="mt-1.5 text-[13px] leading-relaxed text-fg-muted">
                {step.description}
            </p>

            <div
                role="progressbar"
                aria-label="Tour progress"
                aria-valuemin={1}
                aria-valuemax={total}
                aria-valuenow={position}
                className="mt-3 h-1 overflow-hidden rounded-full bg-surface-2"
            >
                <div className="h-full rounded-full bg-brand transition-[width] duration-200 motion-reduce:transition-none" style={{ width: `${(position / total) * 100}%` }} />
            </div>

            <div className="mt-3 flex items-center justify-between gap-2">
                <button
                    type="button"
                    onClick={onSkip}
                    className="min-h-9 rounded-md px-1 text-[12px] font-semibold text-fg-muted hover:text-fg hover:underline max-sm:min-h-11"
                >
                    Skip tour
                </button>
                <div className="flex items-center gap-2">
                    <Button variant="neutral" onClick={onPrev} disabled={isFirst} className="!min-h-9 !px-3 !text-[13px] max-sm:!min-h-11">
                        Previous
                    </Button>
                    <Button data-tour-primary variant="primary" onClick={onNext} className="!min-h-9 !px-4 !text-[13px] max-sm:!min-h-11">
                        {isLast ? 'Finish Tour' : 'Next'}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default GuidedTourTooltip;
