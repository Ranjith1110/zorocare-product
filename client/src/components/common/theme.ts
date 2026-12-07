import { TOUR_STORAGE_PREFIX } from './guided-tour/tourStorage';
/**
 * Theme preference (Light / Dark / System), presentation only.
 * Stored under its own key so it survives sign-in / sign-out storage clearing.
 */
export type ThemePreference = 'light' | 'dark' | 'system';

export const THEME_STORAGE_KEY = 'zorocare_theme';
const THEME_EVENT = 'zorocare:theme-change';

const isPreference = (v: unknown): v is ThemePreference =>
    v === 'light' || v === 'dark' || v === 'system';

export const getThemePreference = (): ThemePreference => {
    try {
        const v = localStorage.getItem(THEME_STORAGE_KEY);
        return isPreference(v) ? v : 'system';
    } catch {
        return 'system';
    }
};

const systemPrefersDark = () =>
    typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;

export const resolveTheme = (pref: ThemePreference): 'light' | 'dark' =>
    pref === 'system' ? (systemPrefersDark() ? 'dark' : 'light') : pref;

export const applyTheme = (pref: ThemePreference = getThemePreference()) => {
    const root = document.documentElement;
    const resolved = resolveTheme(pref);
    root.classList.toggle('dark', resolved === 'dark');
    root.style.colorScheme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#101114' : '#f5f6f9');
};

export const setThemePreference = (pref: ThemePreference) => {
    try {
        localStorage.setItem(THEME_STORAGE_KEY, pref);
    } catch {
        /* storage unavailable: still apply for this page view */
    }
    applyTheme(pref);
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: pref }));
};

export const subscribeTheme = (cb: (pref: ThemePreference) => void) => {
    const handler = () => cb(getThemePreference());
    window.addEventListener(THEME_EVENT, handler);
    window.addEventListener('storage', handler);
    return () => {
        window.removeEventListener(THEME_EVENT, handler);
        window.removeEventListener('storage', handler);
    };
};

/** Call once at startup: applies the stored theme and follows OS changes in System mode. */
export const initTheme = () => {
    applyTheme();
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onChange = () => {
        if (getThemePreference() === 'system') applyTheme('system');
    };
    mq?.addEventListener?.('change', onChange);
    window.addEventListener('storage', (e) => {
        if (e.key === THEME_STORAGE_KEY || e.key === null) applyTheme();
    });
};

/**
 * Same effect as localStorage.clear() for every other key, but keeps the
 * theme preference and the (non-sensitive) guided-tour progress. Used by the
 * login screens' existing storage reset.
 */
export const clearLocalStoragePreservingTheme = () => {
    const kept: Array<[string, string]> = [];
    try {
        for (let i = 0; i < localStorage.length; i += 1) {
            const key = localStorage.key(i);
            if (key !== null && (key === THEME_STORAGE_KEY || key.startsWith(TOUR_STORAGE_PREFIX))) {
                const value = localStorage.getItem(key);
                if (value !== null) kept.push([key, value]);
            }
        }
    } catch {
        /* storage unavailable: nothing to keep */
    }
    localStorage.clear();
    for (const [key, value] of kept) {
        try {
            localStorage.setItem(key, value);
        } catch {
            /* ignore */
        }
    }
};
