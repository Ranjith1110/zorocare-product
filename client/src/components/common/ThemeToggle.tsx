import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';

const themes = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
] as const;

export default function ThemeToggle() {
    const { preference, setPreference } = useTheme();
    return (
        <div className="appearance-picker" role="group" aria-label="Appearance">
            {themes.map(({ value, label, icon: Icon }) => (
                <button type="button" key={value} aria-pressed={value === preference} onClick={() => setPreference(value)}>
                    <Icon size={15} aria-hidden="true" />{label}
                </button>
            ))}
        </div>
    );
}
