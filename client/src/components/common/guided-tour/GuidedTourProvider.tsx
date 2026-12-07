import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FC, ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { GuidedTourContext } from './tourContext';
import type { GuidedTourApi, TourUi } from './tourContext';
import { markIntroShown, markTour, readProgress, roleFromPath, statusOfTour } from './tourStorage';
import type { PortalRole } from './tourTypes';
import { findTarget } from './tourUtils';

/** The tour UI (overlay, dialogs, step content) loads on demand so idle dashboards do not pay for it. */
const GuidedTourRoot = lazy(() => import('./GuidedTourRoot'));

const NONE: TourUi = { kind: 'none' };
const WELCOME_DELAY_MS = 700;

/**
 * Single, app-wide provider. Holds only lightweight state: which tour UI is open, the registered
 * navigation and a progress revision counter. Everything else lives in the lazily loaded root.
 */
const GuidedTourProvider: FC<{ children: ReactNode }> = ({ children }) => {
    const { pathname } = useLocation();
    const role = roleFromPath(pathname);
    // The open surface is remembered together with the portal it belongs to, so signing out of one
    // portal and into another can never resume a tour that belonged to the previous account.
    const [owned, setOwned] = useState<{ role: PortalRole | null; ui: TourUi }>({ role: null, ui: NONE });
    const setUi = useCallback((next: TourUi | ((prev: TourUi) => TourUi)) => {
        setOwned((prev) => ({ role, ui: typeof next === 'function' ? next(prev.role === role ? prev.ui : NONE) : next }));
    }, [role]);
    const [navPaths, setNavPaths] = useState<string[]>([]);
    const [revision, setRevision] = useState(0);
    const returnFocus = useRef<HTMLElement | null>(null);

    // Nothing is shown outside the authenticated portals (derived, so logout closes any open tour).
    const activeUi: TourUi = role && owned.role === role ? owned.ui : NONE;
    const idle = activeUi.kind === 'none';

    const registerNav = useCallback((paths: string[]) => {
        setNavPaths((prev) => (prev.length === paths.length && prev.every((p, i) => p === paths[i]) ? prev : paths));
    }, []);

    const rememberFocus = useCallback(() => {
        const active = document.activeElement;
        returnFocus.current = active instanceof HTMLElement && active !== document.body ? active : null;
    }, []);

    const openLauncher = useCallback(() => {
        rememberFocus();
        setUi({ kind: 'launcher' });
    }, [rememberFocus, setUi]);

    const startTour = useCallback(
        (tourId: string) => {
            if (returnFocus.current === null) rememberFocus();
            setUi({ kind: 'tour', tourId });
        },
        [rememberFocus, setUi]
    );

    // First visit of an account: offer the welcome once. It is marked as shown the moment it opens.
    useEffect(() => {
        if (!role || !idle || navPaths.length === 0 || readProgress(role).introShown) return undefined;
        const timer = window.setTimeout(() => {
            markIntroShown(role);
            setUi((prev) => (prev.kind === 'none' ? { kind: 'welcome' } : prev));
        }, WELCOME_DELAY_MS);
        return () => window.clearTimeout(timer);
    }, [role, idle, navPaths, pathname, setUi]);

    const close = useCallback(() => {
        setUi(NONE);
        const target = returnFocus.current;
        returnFocus.current = null;
        window.setTimeout(() => {
            const el = target && target.isConnected ? target : findTarget(['account-menu', 'nav-more']);
            el?.focus({ preventScroll: true });
        }, 0);
    }, [setUi]);

    const finishTour = useCallback(
        (tourId: string, version: number, status: 'completed' | 'skipped') => {
            if (role) markTour(role, tourId, status, version);
            setRevision((n) => n + 1);
            if (status === 'completed') setUi({ kind: 'complete', tourId });
            else close();
        },
        [role, close, setUi]
    );

    // Reads storage on every call; `revision` in the context value re-renders consumers after writes.
    const statusOf = useCallback(
        (tourId: string, version: number) => (role ? statusOfTour(readProgress(role), tourId, version) : 'new'),
        [role]
    );

    const api = useMemo<GuidedTourApi>(
        () => ({ role, navPaths, registerNav, openLauncher, startTour, revision, statusOf }),
        [role, navPaths, registerNav, openLauncher, startTour, revision, statusOf]
    );

    return (
        <GuidedTourContext.Provider value={api}>
            {children}
            {role && !idle && (
                <Suspense fallback={null}>
                    <GuidedTourRoot
                        ui={activeUi}
                        role={role}
                        navPaths={navPaths}
                        statusOf={statusOf}
                        onStart={startTour}
                        onOpenLauncher={() => setUi({ kind: 'launcher' })}
                        onClose={close}
                        onFinishTour={finishTour}
                    />
                </Suspense>
            )}
        </GuidedTourContext.Provider>
    );
};

export default GuidedTourProvider;
