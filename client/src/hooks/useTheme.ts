import { useContext } from 'react';
import { ThemeContext } from '../context/themeContext';

export function useTheme() {
    const theme = useContext(ThemeContext);
    if (!theme) throw new Error('ThemeProvider is required.');
    return theme;
}
