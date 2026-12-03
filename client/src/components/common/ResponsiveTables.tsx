import { useEffect } from 'react';

/**
 * Presentation-only helper for record tables marked with `data-zc-stack`.
 * Copies each column heading into the matching cell's `data-label`, and tags the
 * status and actions columns (`data-zc-role`), so that on phones the CSS in
 * index.css can show each row as a record card: identity first, status as a badge,
 * details in a compact two-column grid and the existing actions along the bottom.
 * Table data, sorting, actions and handlers are untouched.
 */
const roleFor = (heading: string) => {
    if (/^actions?$|^manage$/i.test(heading)) return 'actions';
    if (/status/i.test(heading)) return 'status';
    return '';
};

const label = () => {
    document.querySelectorAll<HTMLTableElement>('table[data-zc-stack]').forEach((table) => {
        const heads = Array.from(table.querySelectorAll('thead th')).map((th) => (th.textContent || '').trim());
        table.querySelectorAll('tbody tr').forEach((tr) => {
            let col = 0;
            Array.from(tr.children).forEach((cell) => {
                const td = cell as HTMLTableCellElement;
                const span = td.colSpan || 1;
                const text = span > 1 ? '' : heads[col] || '';
                if (td.getAttribute('data-label') !== text) td.setAttribute('data-label', text);
                const role = span > 1 ? '' : roleFor(text);
                if ((td.getAttribute('data-zc-role') || '') !== role) {
                    if (role) td.setAttribute('data-zc-role', role);
                    else td.removeAttribute('data-zc-role');
                }
                col += span;
            });
        });
    });
};

const ResponsiveTables = () => {
    useEffect(() => {
        let frame = 0;
        const schedule = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(label);
        };
        schedule();
        const observer = new MutationObserver(schedule);
        observer.observe(document.body, { childList: true, subtree: true });
        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
        };
    }, []);
    return null;
};

export default ResponsiveTables;
