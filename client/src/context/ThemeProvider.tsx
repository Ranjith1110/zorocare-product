import { useLayoutEffect, useState, type ReactNode } from 'react';
import { ThemeContext } from './themeContext';
import type { ThemePreference } from '../types/theme';

const key = 'zorocare.theme';
const scheme = '(prefers-color-scheme: dark)';

function savedPreference(value: string | null): ThemePreference {
    return value === 'light' || value === 'dark' ? value : 'system';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [preference, setPreference] = useState<ThemePreference>(() => {
        try { return savedPreference(localStorage.getItem(key)); } catch { return 'system'; }
    });

    useLayoutEffect(() => {
        const media = window.matchMedia(scheme);
        const apply = () => {
            document.documentElement.dataset.appTheme =
                preference === 'system' ? (media.matches ? 'dark' : 'light') : preference;
        };
        apply();
        if (preference === 'system') media.addEventListener('change', apply);
        return () => media.removeEventListener('change', apply);
    }, [preference]);

    useLayoutEffect(() => {
        const sync = (event: StorageEvent) => {
            if (event.key === key || event.key === null) setPreference(savedPreference(event.newValue));
        };
        window.addEventListener('storage', sync);
        return () => window.removeEventListener('storage', sync);
    }, []);

    const change = (value: ThemePreference) => {
        try { localStorage.setItem(key, value); } catch { /* Keep the current tab usable. */ }
        setPreference(value);
    };

    return <ThemeContext.Provider value={{ preference, setPreference: change }}>{children}</ThemeContext.Provider>;
}
