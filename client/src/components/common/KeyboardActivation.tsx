import { useEffect } from 'react';

/**
 * Lets keyboard users activate clickable non-button elements (cards marked
 * `role="button"`) with Enter or Space, by forwarding to their existing onClick.
 */
const KeyboardActivation = () => {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const el = e.target as HTMLElement | null;
            if (!el || el.getAttribute('role') !== 'button') return;
            const tag = el.tagName;
            if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
            e.preventDefault();
            el.click();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);
    return null;
};

export default KeyboardActivation;
