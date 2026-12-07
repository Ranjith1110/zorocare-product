import type { TourPlacement } from './tourTypes';

export interface Box {
    top: number;
    left: number;
    width: number;
    height: number;
}

export interface Viewport {
    w: number;
    h: number;
}

const asList = (v: string | string[] | undefined): string[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

const isVisible = (el: HTMLElement): boolean => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
};

/** First visible `[data-tour]` element among the given names, in order. */
export const findTarget = (names: string | string[] | undefined): HTMLElement | null => {
    for (const name of asList(names)) {
        const matches = document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`);
        for (const el of matches) if (isVisible(el)) return el;
    }
    return null;
};

/**
 * Resolves as soon as `probe()` returns a value. Uses a MutationObserver (no polling) and gives up
 * after `timeout` ms. Observers are removed on completion or `cancel()`.
 */
export const waitFor = <T>(probe: () => T | null, timeout: number) => {
    let observer: MutationObserver | null = null;
    let timer = 0;
    let done = false;
    let finish: (v: T | null) => void = () => undefined;
    const promise = new Promise<T | null>((resolve) => {
        finish = (v) => {
            if (done) return;
            done = true;
            observer?.disconnect();
            window.clearTimeout(timer);
            resolve(v);
        };
        const now = probe();
        if (now) {
            finish(now);
            return;
        }
        observer = new MutationObserver(() => {
            const hit = probe();
            if (hit) finish(hit);
        });
        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'style', 'hidden', 'aria-selected', 'aria-expanded'],
        });
        timer = window.setTimeout(() => finish(probe()), timeout);
    });
    return { promise, cancel: () => finish(null) };
};

export const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/** True for elements that do not move with the page (fixed bars, sticky headers in view). */
export const isPinned = (el: HTMLElement): boolean => {
    for (let n: HTMLElement | null = el; n && n !== document.body; n = n.parentElement) {
        const pos = getComputedStyle(n).position;
        if (pos === 'fixed') return true;
        if (pos === 'sticky') {
            const r = n.getBoundingClientRect();
            if (r.bottom > 0 && r.top < window.innerHeight) return true;
        }
    }
    return false;
};

export const measure = (el: HTMLElement): Box => {
    const r = el.getBoundingClientRect();
    return { top: r.top, left: r.left, width: r.width, height: r.height };
};

export const sameBox = (a: Box | null, b: Box | null) =>
    a === b || (!!a && !!b && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height);

export type FloatingPlacement = 'top' | 'bottom' | 'left' | 'right' | 'center';

export interface FloatingResult {
    top: number;
    left: number;
    placement: FloatingPlacement;
    /** True when no side could keep the card clear of the target (very tall targets). */
    overlaps: boolean;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max));

/**
 * Picks the first side with room (preferred side first) so the card never covers the spotlight,
 * and keeps it inside the viewport.
 */
export const computeFloating = (
    target: Box | null,
    size: { w: number; h: number },
    vp: Viewport,
    pref: TourPlacement = 'auto',
    pad = 6,
    gap = 12,
    margin = 12
): FloatingResult => {
    const { w, h } = size;
    if (!target) {
        return { top: Math.max(margin, (vp.h - h) / 2), left: Math.max(margin, (vp.w - w) / 2), placement: 'center', overlaps: false };
    }
    const t = { top: target.top - pad, left: target.left - pad, right: target.left + target.width + pad, bottom: target.top + target.height + pad };
    const cx = target.left + target.width / 2;
    const cy = target.top + target.height / 2;
    const fit = (side: FloatingPlacement): FloatingResult | null => {
        if (side === 'bottom') {
            const top = t.bottom + gap;
            if (top + h > vp.h - margin) return null;
            return { top, left: clamp(cx - w / 2, margin, vp.w - w - margin), placement: side, overlaps: false };
        }
        if (side === 'top') {
            const top = t.top - gap - h;
            if (top < margin) return null;
            return { top, left: clamp(cx - w / 2, margin, vp.w - w - margin), placement: side, overlaps: false };
        }
        const top = clamp(cy - h / 2, margin, vp.h - h - margin);
        if (side === 'right') {
            const left = t.right + gap;
            if (left + w > vp.w - margin) return null;
            return { top, left, placement: side, overlaps: false };
        }
        const left = t.left - gap - w;
        if (left < margin) return null;
        return { top, left, placement: side, overlaps: false };
    };
    const order: FloatingPlacement[] = ['bottom', 'top', 'right', 'left'];
    if (pref !== 'auto') {
        order.splice(order.indexOf(pref), 1);
        order.unshift(pref);
    }
    for (const side of order) {
        const hit = fit(side);
        if (hit) return hit;
    }
    // Nothing fits (target nearly fills the screen): dock in the roomier half and accept overlap.
    const above = t.top;
    const below = vp.h - t.bottom;
    const top = above > below ? margin : vp.h - h - margin;
    return { top, left: clamp(cx - w / 2, margin, vp.w - w - margin), placement: above > below ? 'top' : 'bottom', overlaps: true };
};

export const isEditable = (el: EventTarget | null): boolean => {
    if (!(el instanceof HTMLElement)) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
};

/** Click an existing, non-mutating control. Never clicks submit buttons or disabled controls. */
export const safeClick = (names: string | string[] | undefined): boolean => {
    const el = findTarget(names);
    if (!el) return false;
    if (el instanceof HTMLButtonElement && (el.disabled || (el.form !== null && el.type === 'submit'))) return false;
    el.click();
    return true;
};
