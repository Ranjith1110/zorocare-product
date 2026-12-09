/** Authenticated portals. */
export type PortalRole = 'superadmin' | 'admin' | 'insurance' | 'corporate' | 'user' | 'doctor';

export type TourPlacement = 'top' | 'bottom' | 'left' | 'right' | 'auto';

/** One highlighted element (or one centred message) in a tour. */
export interface GuidedTourStep {
    id: string;
    /**
     * `data-tour` value(s) of the element to highlight. A list means "responsive alternatives":
     * the first one that is actually visible wins (e.g. desktop navbar vs. mobile bottom bar).
     * Omit for a centred message.
     */
    target?: string | string[];
    title: string;
    description: string;
    /** Route this step lives on. `{base}` is replaced with the portal prefix (e.g. `/admin`). */
    route?: string;
    placement?: TourPlacement;
    /** Existing permission keys (same ones the navbars use). The step shows if ANY is granted. */
    permissionKeys?: string[];
    /** Skip silently when the target is not on screen instead of showing a fallback. */
    optional?: boolean;
    /**
     * Existing, non-mutating control (`data-tour` value) to click when the target is not yet on
     * screen, e.g. a tab, a "More" sheet or the button that opens an existing form view.
     */
    openVia?: string | string[];
    /**
     * Existing, non-mutating control to click when entering the step even though the target is
     * already on screen (e.g. selecting a tab so its content is showing while the tab is explained).
     */
    activate?: string | string[];
    /** Control to click when leaving the step so the screen is returned to how it was found. */
    closeVia?: string | string[];
}

export interface GuidedTourConfig {
    id: string;
    title: string;
    /** One line shown in the tour picker. */
    summary: string;
    roles: PortalRole[];
    /** Module route (with `{base}`); the tour is only offered when this route is in the user's navigation. */
    route?: string;
    /** Other navigation paths (with `{base}`) that also make this module reachable for the signed-in account. */
    alsoVia?: string[];
    level: 'overview' | 'module';
    /** Sub-tours of one module (e.g. each service in Service Management) are listed together under this label. */
    group?: 'service';
    /** Bump to show a refreshed tour as "not completed" again. */
    version: number;
    steps: GuidedTourStep[];
}

export type TourStatus = 'new' | 'completed' | 'skipped';

export interface TourRecord {
    status: 'completed' | 'skipped';
    version: number;
    at: number;
}

export interface TourProgress {
    introShown: boolean;
    tours: Record<string, TourRecord>;
}

/** Tour with `{base}` resolved and permission/availability filtering applied. */
export interface ResolvedTour {
    config: GuidedTourConfig;
    steps: GuidedTourStep[];
}
