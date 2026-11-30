import { createContext } from 'react';
import type { ThemePreference } from '../types/theme';

export const ThemeContext = createContext<{
    preference: ThemePreference;
    setPreference: (value: ThemePreference) => void;
} | null>(null);
