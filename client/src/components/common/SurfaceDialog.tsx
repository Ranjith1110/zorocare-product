import { useEffect, useRef, type ReactNode } from 'react';

export default function SurfaceDialog({ children, name, onDismiss, className = '' }: {
    children: ReactNode;
    name: string;
    onDismiss: () => void;
    className?: string;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const pointerOnBackdrop = useRef(false);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        const previous = document.activeElement;
        dialog.showModal();
        return () => {
            dialog.close();
            if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
        };
    }, []);

    return (
        <dialog
            ref={ref}
            aria-label={name}
            className={`surface-dialog ${className}`}
            onCancel={event => { event.preventDefault(); onDismiss(); }}
            onPointerDown={event => { pointerOnBackdrop.current = event.target === event.currentTarget; }}
            onClick={event => {
                if (pointerOnBackdrop.current && event.target === event.currentTarget) onDismiss();
                pointerOnBackdrop.current = false;
            }}
        >
            {children}
        </dialog>
    );
}
