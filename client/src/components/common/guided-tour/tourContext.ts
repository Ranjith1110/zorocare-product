import { createContext, useContext } from 'react';
import type { PortalRole, TourStatus } from './tourTypes';

export type TourUi =
    | { kind: 'none' }
    | { kind: 'welcome' }
    | { kind: 'launcher' }
    | { kind: 'tour'; tourId: string }
    | { kind: 'complete'; tourId: string };

export interface GuidedTourApi {
    /** Portal the current URL belongs to, or `null` on the website / login screens. */
    role: PortalRole | null;
    /** Existing, permission-filtered navigation paths registered by the active navbar. */
    navPaths: string[];
    registerNav: (paths: string[]) => void;
    openLauncher: () => void;
    startTour: (tourId: string) => void;
    /** Re-renders consumers after progress changes. */
    revision: number;
    statusOf: (tourId: string, version: number) => TourStatus;
}

export const GuidedTourContext = createContext<GuidedTourApi | null>(null);

/** Returns `null` outside a provider so navbars stay usable if the tour is ever unmounted. */
export const useGuidedTour = (): GuidedTourApi | null => useContext(GuidedTourContext);
