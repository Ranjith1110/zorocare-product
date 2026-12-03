import { useEffect } from 'react';

/**
 * Global, presentation-only accessibility layer for the app's existing modal
 * overlays (elements with `role="dialog"` + class `zc-modal-overlay`):
 *  - moves focus into a dialog when it opens and restores it when it closes
 *  - keeps Tab focus inside the top-most dialog
 *  - Escape activates the dialog's own close button (`data-zc-close`), so the
 *    existing close handlers run unchanged
 *  - locks background scroll while a dialog is open
 */
const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const topDialog = (): HTMLElement | null => {
    const all = document.querySelectorAll<HTMLElement>('.zc-modal-overlay[role="dialog"]');
    return all.length ? all[all.length - 1] : null;
};

const ModalA11y = () => {
    useEffect(() => {
        let lastFocused: HTMLElement | null = null;
        let openCount = 0;

        const sync = () => {
            const count = document.querySelectorAll('.zc-modal-overlay[role="dialog"]').length;
            if (count > openCount) {
                if (openCount === 0) lastFocused = document.activeElement as HTMLElement | null;
                const dlg = topDialog();
                if (dlg && !dlg.contains(document.activeElement)) {
                    const visible = (sel: string) =>
                        Array.from(dlg.querySelectorAll<HTMLElement>(sel)).find((el) => el.offsetParent !== null) || null;
                    const target =
                        visible('[autofocus]') ||
                        visible('input:not([type="hidden"]):not([type="file"]), select, textarea') ||
                        visible(FOCUSABLE);
                    if (!dlg.hasAttribute('tabindex')) dlg.setAttribute('tabindex', '-1');
                    (target || dlg).focus({ preventScroll: true });
                }
            }
            if (count === 0 && openCount > 0) {
                if (lastFocused && document.contains(lastFocused)) lastFocused.focus({ preventScroll: true });
                lastFocused = null;
            }
            document.body.style.overflow = count > 0 ? 'hidden' : '';
            openCount = count;
        };

        const onKey = (e: KeyboardEvent) => {
            const dlg = topDialog();
            if (!dlg) return;
            if (e.key === 'Escape') {
                const close = dlg.querySelector<HTMLElement>('[data-zc-close]');
                if (close) {
                    e.preventDefault();
                    close.click();
                }
                return;
            }
            if (e.key === 'Tab') {
                const items = Array.from(dlg.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
                    (el) => el.offsetParent !== null || el === document.activeElement
                );
                if (!items.length) return;
                const first = items[0];
                const last = items[items.length - 1];
                if (e.shiftKey && (document.activeElement === first || !dlg.contains(document.activeElement))) {
                    e.preventDefault();
                    last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        };

        const observer = new MutationObserver(sync);
        observer.observe(document.body, { childList: true, subtree: true });
        document.addEventListener('keydown', onKey);
        return () => {
            observer.disconnect();
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, []);

    return null;
};

export default ModalA11y;
