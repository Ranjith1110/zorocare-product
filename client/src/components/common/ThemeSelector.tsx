import { useEffect, useState } from 'react';
import type { FC } from 'react';
import { FiSun, FiMoon, FiMonitor } from 'react-icons/fi';
import { getThemePreference, setThemePreference, subscribeTheme } from './theme';
import type { ThemePreference } from './theme';

interface ThemeSelectorProps {
    /** `menu`: compact row for profile dropdowns. `panel`: full-width row for mobile menus / settings. */
    variant?: 'menu' | 'panel';
    className?: string;
}

const OPTIONS: { value: ThemePreference; label: string; Icon: typeof FiSun }[] = [
    { value: 'light', label: 'Light', Icon: FiSun },
    { value: 'dark', label: 'Dark', Icon: FiMoon },
    { value: 'system', label: 'System', Icon: FiMonitor },
];

const ThemeSelector: FC<ThemeSelectorProps> = ({ variant = 'menu', className = '' }) => {
    const [pref, setPref] = useState<ThemePreference>(getThemePreference);

    useEffect(() => subscribeTheme(setPref), []);

    const isPanel = variant === 'panel';

    return (
        <div data-tour="theme-selector" className={`${isPanel ? '' : 'px-3 py-2'} ${className}`}>
            <p
                id={`zc-theme-label-${variant}`}
                className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle"
            >
                Appearance
            </p>
            <div
                role="radiogroup"
                aria-labelledby={`zc-theme-label-${variant}`}
                className="grid grid-cols-3 gap-1 rounded-lg border border-line bg-surface-2 p-1"
            >
                {OPTIONS.map(({ value, label, Icon }) => {
                    const active = pref === value;
                    return (
                        <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => {
                                setThemePreference(value);
                                setPref(value);
                            }}
                            className={`flex min-h-9 items-center justify-center gap-1.5 rounded-md px-1.5 text-[12px] font-semibold transition-colors ${
                                active
                                    ? 'bg-surface text-brand shadow-sm ring-1 ring-line'
                                    : 'text-fg-muted hover:text-fg'
                            } ${isPanel ? 'min-h-10 text-[13px]' : ''}`}
                        >
                            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{label}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default ThemeSelector;
