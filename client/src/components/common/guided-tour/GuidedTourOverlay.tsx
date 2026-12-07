import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FC } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import GuidedTourTooltip from './GuidedTourTooltip';
import type { TooltipLayout } from './GuidedTourTooltip';
import type { GuidedTourStep, ResolvedTour } from './tourTypes';
import { computeFloating, findTarget, isEditable, isPinned, measure, prefersReducedMotion, safeClick, sameBox, waitFor } from './tourUtils';
import type { Box, Viewport } from './tourUtils';

export type TourExit = 'completed' | 'skipped' | 'cancelled';

interface Props {
    tour: ResolvedTour;
    onExit: (status: TourExit) => void;
}

const PAD = 6;
const readViewport = (): Viewport => ({ w: window.innerWidth, h: window.innerHeight });
const sameVia = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

interface Chrome {
    /** Height of the visible bottom navigation (phones/tablets), 0 when absent. */
    navH: number;
    /** Bottom edge of the sticky app bar, 0 when absent. */
    barBottom: number;
}

const readChrome = (): Chrome => {
    const nav = document.querySelector<HTMLElement>('.zc-bottom-nav');
    const bar = document.querySelector<HTMLElement>('.zc-appbar');
    const navH = nav && getComputedStyle(nav).display !== 'none' ? nav.offsetHeight : 0;
    const barBottom = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
    return { navH, barBottom };
};

/**
 * Runs one tour: resolves each step's target (navigating with the existing router when needed),
 * spotlights it and positions the card. All listeners and observers exist only while mounted.
 */
const nextFrames = (count: number) =>
    new Promise<void>((resolve) => {
        const tick = (left: number) => (left <= 0 ? resolve() : window.requestAnimationFrame(() => tick(left - 1)));
        tick(count);
    });

/** True when every remaining step is an optional, same-page step whose target is not on screen. */
const onlyAbsentOptionalLeft = (steps: GuidedTourStep[], from: number) =>
    from < steps.length && steps.slice(from).every((s) => s.optional && !s.route && !s.openVia && !!s.target && !findTarget(s.target));

const GuidedTourOverlay: FC<Props> = ({ tour, onExit }) => {
    const { steps } = tour;
    const navigate = useNavigate();
    const { pathname } = useLocation();

    const [index, setIndex] = useState(0);
    const [skipped, setSkipped] = useState<number[]>([]);
    const [resolved, setResolved] = useState<{ key: string; el: HTMLElement | null } | null>(null);
    const [epoch, setEpoch] = useState(0);
    const [rect, setRect] = useState<Box | null>(null);
    const [vp, setVp] = useState<Viewport>(readViewport);
    const [chrome, setChrome] = useState<Chrome>({ navH: 0, barBottom: 0 });
    const [size, setSize] = useState<{ w: number; h: number } | null>(null);
    const [animate, setAnimate] = useState(false);

    const navigateRef = useRef(navigate);
    useEffect(() => {
        navigateRef.current = navigate;
    }, [navigate]);
    const dirRef = useRef<1 | -1>(1);
    const pendingClose = useRef<string | string[] | undefined>(undefined);
    const expectedPath = useRef(pathname);
    const exitedRef = useRef(false);

    const step = steps[index];
    const key = `${index}:${epoch}`;
    const ready = resolved?.key === key;
    const el = ready ? resolved.el : null;

    const total = steps.length - skipped.length;
    const position = steps.slice(0, index + 1).filter((_, i) => !skipped.includes(i)).length;

    const closeRevealed = useCallback(() => {
        if (pendingClose.current !== undefined) safeClick(pendingClose.current);
        pendingClose.current = undefined;
    }, []);

    const exit = useCallback(
        (status: TourExit) => {
            if (exitedRef.current) return;
            exitedRef.current = true;
            closeRevealed();
            onExit(status);
        },
        [closeRevealed, onExit]
    );

    const lastIndex = steps.length - 1;
    const go = useCallback(
        (next: number, dir: 1 | -1) => {
            if (next > lastIndex) {
                exit('completed');
                return;
            }
            if (next < 0) return;
            if (dir === 1 && onlyAbsentOptionalLeft(steps, next)) {
                exit('completed');
                return;
            }
            const nextStep = steps[next];
            if (pendingClose.current !== undefined && !sameVia(nextStep.closeVia, pendingClose.current)) closeRevealed();
            dirRef.current = dir;
            setIndex(next);
        },
        [steps, lastIndex, exit, closeRevealed]
    );

    const goRef = useRef(go);
    useEffect(() => {
        goRef.current = go;
    }, [go]);

    // --- Resolve the current step: navigate, reveal if needed, wait for the target, bring it into view.
    useEffect(() => {
        let cancelled = false;
        let waiter: { cancel: () => void } | null = null;
        const current = steps[index];

        const run = async () => {
            if (current.route && current.route !== window.location.pathname) {
                expectedPath.current = current.route;
                navigateRef.current(current.route);
                // Let the router commit the new page before looking for anything on it.
                await nextFrames(2);
                if (cancelled) return;
            }
            let target = current.target ? findTarget(current.target) : null;
            if (current.target && !target && pendingClose.current !== undefined) {
                // An earlier step left a view open (a form, a workspace). Put the page back before looking further.
                closeRevealed();
                await nextFrames(2);
                if (cancelled) return;
                target = findTarget(current.target);
            }
            if (current.target && !target) {
                // Wait for the target OR the existing control that reveals it, whichever shows up first.
                const first = waitFor(
                    () => findTarget(current.target) ?? (current.openVia ? findTarget(current.openVia) : null),
                    current.route || current.openVia ? 3500 : current.optional ? 700 : 1800
                );
                waiter = first;
                await first.promise;
                if (cancelled) return;
                target = findTarget(current.target);
                // Reveal with the existing control. Two presses at most: some screens need one press to
                // reach the page that holds the real button (e.g. "Book Another Ring" -> "Book a Smart Ring").
                for (let attempt = 0; attempt < 2 && !target && current.openVia; attempt += 1) {
                    if (!safeClick(current.openVia)) break;
                    pendingClose.current = current.closeVia;
                    await nextFrames(3);
                    if (cancelled) return;
                    target = findTarget(current.target);
                }
                if (!target && current.openVia && pendingClose.current !== undefined) {
                    const second = waitFor(() => findTarget(current.target), 2500);
                    waiter = second;
                    target = await second.promise;
                    if (cancelled) return;
                }
            }
            if (target && current.activate) {
                safeClick(current.activate);
                await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
                if (cancelled) return;
            }
            if (target && !isPinned(target)) target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'auto' });
            if (!target && current.target && current.optional) {
                setSkipped((prev) => (prev.includes(index) ? prev : [...prev, index]));
                const nextIndex = index + dirRef.current;
                if (nextIndex < 0) goRef.current(index + 1, 1);
                else goRef.current(nextIndex, dirRef.current);
                return;
            }
            setChrome(readChrome());
            setRect(target ? measure(target) : null);
            setResolved({ key: `${index}:${epoch}`, el: target });
            window.requestAnimationFrame(() => setAnimate(true));
        };
        void run();

        return () => {
            cancelled = true;
            waiter?.cancel();
        };
    }, [index, epoch, steps, closeRevealed]);

    // --- Keep the spotlight aligned while the page scrolls, resizes or re-renders.
    useEffect(() => {
        if (!el) return undefined;
        let raf = 0;
        const run = () => {
            raf = 0;
            if (!el.isConnected) {
                setEpoch((n) => n + 1);
                return;
            }
            setChrome(readChrome());
            setVp(readViewport());
            const next = measure(el);
            setRect((prev) => (sameBox(prev, next) ? prev : next));
        };
        const schedule = () => {
            if (!raf) raf = window.requestAnimationFrame(run);
        };
        window.addEventListener('resize', schedule);
        window.addEventListener('orientationchange', schedule);
        window.addEventListener('scroll', schedule, true);
        window.visualViewport?.addEventListener('resize', schedule);
        const ro = new ResizeObserver(schedule);
        ro.observe(el);
        ro.observe(document.documentElement);
        const mo = new MutationObserver(schedule);
        mo.observe(document.body, { childList: true, subtree: true });
        schedule();
        return () => {
            if (raf) window.cancelAnimationFrame(raf);
            window.removeEventListener('resize', schedule);
            window.removeEventListener('orientationchange', schedule);
            window.removeEventListener('scroll', schedule, true);
            window.visualViewport?.removeEventListener('resize', schedule);
            ro.disconnect();
            mo.disconnect();
        };
    }, [el]);

    // --- Leaving the page the tour put us on (browser back, sign-out) ends the tour quietly.
    const lastPath = useRef(pathname);
    useEffect(() => {
        if (pathname === lastPath.current) return;
        lastPath.current = pathname;
        if (pathname !== expectedPath.current) exit('cancelled');
    }, [pathname, exit]);

    // --- Keyboard: arrows move, Escape closes, Tab stays inside the card. Capture phase so the page's
    //     own dialog handlers do not also react to the same key.
    const next = useCallback(() => go(index + 1, 1), [go, index]);
    const prev = useCallback(() => {
        let i = index - 1;
        while (i >= 0 && skipped.includes(i)) i -= 1;
        go(i, -1);
    }, [go, index, skipped]);
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                exit('skipped');
                return;
            }
            if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !isEditable(e.target) && !e.altKey && !e.metaKey && !e.ctrlKey) {
                e.preventDefault();
                e.stopPropagation();
                if (e.key === 'ArrowRight') next();
                else prev();
                return;
            }
            if (e.key === 'Tab') {
                const card = document.querySelector<HTMLElement>('[data-tour-card]');
                if (!card) return;
                const items = Array.from(card.querySelectorAll<HTMLElement>('button:not([disabled])'));
                if (!items.length) return;
                const first = items[0];
                const last = items[items.length - 1];
                const active = document.activeElement;
                if (!card.contains(active)) {
                    e.preventDefault();
                    e.stopPropagation();
                    (e.shiftKey ? last : first).focus();
                } else if (e.shiftKey && active === first) {
                    e.preventDefault();
                    e.stopPropagation();
                    last.focus();
                } else if (!e.shiftKey && active === last) {
                    e.preventDefault();
                    e.stopPropagation();
                    first.focus();
                }
            }
        };
        window.addEventListener('keydown', onKey, true);
        return () => window.removeEventListener('keydown', onKey, true);
    }, [exit, next, prev]);

    const onSize = useCallback((s: { w: number; h: number }) => setSize((p) => (p && p.w === s.w && p.h === s.h ? p : s)), []);

    // --- Placement
    const sheetMode = vp.w < 640 && vp.h >= 480;
    const targetRect = el ? rect : null;
    const pinnedLow = useMemo(() => {
        if (!el || !targetRect) return false;
        return isPinned(el) && targetRect.top + targetRect.height / 2 > vp.h / 2;
    }, [el, targetRect, vp.h]);

    // Cards never sit behind the bottom bar that tablets and phones show.
    const usable = useMemo<Viewport>(() => ({ ...vp, h: vp.h - chrome.navH }), [vp, chrome.navH]);

    const layout: TooltipLayout = useMemo(() => {
        if (sheetMode) return { mode: 'sheet', side: pinnedLow ? 'top' : 'bottom', bottomOffset: chrome.navH };
        const width = Math.min(340, vp.w - 24);
        if (!size) return { mode: 'float', width, pos: null };
        const r = computeFloating(targetRect, { w: width, h: size.h }, usable, step.placement ?? 'auto', PAD);
        return { mode: 'float', width, pos: { top: r.top, left: r.left } };
    }, [sheetMode, pinnedLow, chrome.navH, vp, usable, size, targetRect, step.placement]);

    // Late layout changes (a page that scrolls itself to the top after the route settles, content that
    // finishes loading) can leave the target off screen. Bring it back once per step.
    const rescued = useRef('');
    useEffect(() => {
        if (!el || !targetRect || rescued.current === key || isPinned(el)) return;
        const offscreen = targetRect.top > vp.h - 24 || targetRect.top + targetRect.height < 24;
        if (!offscreen) return;
        rescued.current = key;
        el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'auto' });
    }, [el, targetRect, vp.h, key]);

    // Larger screens: when the card would not fit beside or around the target, scroll once so the target
    // sits just under the app bar and the card has the whole remaining height beneath it.
    const fitScrolled = useRef('');
    useEffect(() => {
        if (!el || !targetRect || !size || layout.mode !== 'float' || isPinned(el) || fitScrolled.current === key) return;
        const result = computeFloating(targetRect, size, usable, step.placement ?? 'auto', PAD);
        if (!result.overlaps) return;
        fitScrolled.current = key;
        const height = targetRect.height + PAD * 2;
        const room = usable.h - chrome.barBottom - 20;
        if (height + 12 + size.h > room) return;
        const delta = targetRect.top - PAD - (chrome.barBottom + 8);
        if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'auto' });
    }, [el, targetRect, size, layout.mode, usable, chrome.barBottom, key, step.placement]);

    // Phones: scroll the page so the target sits in the strip the card leaves free.
    useEffect(() => {
        if (!el || !targetRect || !size || layout.mode !== 'sheet' || isPinned(el)) return;
        const zoneTop = chrome.barBottom + 8;
        const zoneBottom = vp.h - chrome.navH - size.h - 24;
        const bottom = targetRect.top + targetRect.height + PAD;
        const top = targetRect.top - PAD;
        let delta = 0;
        if (bottom - top > zoneBottom - zoneTop) delta = top - zoneTop;
        else if (bottom > zoneBottom) delta = bottom - zoneBottom;
        else if (top < zoneTop) delta = top - zoneTop;
        if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'auto' });
    }, [el, targetRect, size, layout.mode, chrome, vp.h]);

    const spot = rect
        ? { top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 }
        : null;
    const motion = animate && !prefersReducedMotion() ? 'transition-[top,left,width,height] duration-200 ease-out' : '';

    return createPortal(
        <div className="fixed inset-0 z-[1000]" data-tour-layer data-tour-step={ready ? step.id : undefined} data-tour-missing={ready && !el ? 'true' : undefined}>
            {/* Swallows clicks so the tour can never trigger the page underneath. */}
            <div className="absolute inset-0" onClick={(e) => e.stopPropagation()} aria-hidden="true" />
            {spot && (!ready || el) ? (
                <div
                    aria-hidden="true"
                    className={`pointer-events-none fixed rounded-xl border-2 border-brand shadow-[0_0_0_100vmax_var(--zc-overlay)] ${motion}`}
                    style={spot}
                />
            ) : (
                <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-overlay" />
            )}
            {ready && (
                <GuidedTourTooltip
                    step={step}
                    position={position}
                    total={total}
                    layout={layout}
                    animate={animate}
                    isFirst={position === 1}
                    isLast={index === lastIndex || steps.slice(index + 1).every((_, i) => skipped.includes(index + 1 + i)) || onlyAbsentOptionalLeft(steps, index + 1)}
                    onSize={onSize}
                    onPrev={prev}
                    onNext={next}
                    onSkip={() => exit('skipped')}
                    onClose={() => exit('skipped')}
                />
            )}
            <div role="status" aria-live="polite" className="sr-only">
                {ready ? `Step ${position} of ${total}: ${step.title}. ${step.description}` : ''}
            </div>
        </div>,
        document.body
    );
};

export default GuidedTourOverlay;
