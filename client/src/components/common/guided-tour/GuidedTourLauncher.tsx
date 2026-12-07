import type { FC } from 'react';
import { FiCompass } from 'react-icons/fi';
import { useGuidedTour } from './tourContext';

interface Props {
    /** `menu`: row inside the desktop account dropdown. `sheet`: tile row inside the mobile/tablet Menu sheet. */
    variant: 'menu' | 'sheet';
    /** Lets the host menu close itself before the picker opens. */
    onActivate?: () => void;
}

/**
 * The single entry point for starting tours manually. It only talks to the provider, so the
 * navbars stay unaware of tour content.
 */
const GuidedTourLauncher: FC<Props> = ({ variant, onActivate }) => {
    const tour = useGuidedTour();
    if (!tour || !tour.role) return null;

    const open = () => {
        onActivate?.();
        tour.openLauncher();
    };

    if (variant === 'sheet') {
        return (
            <button
                type="button"
                data-tour="tour-launcher"
                onClick={open}
                className="zc-press flex min-h-12 w-full items-center gap-3 rounded-xl border border-line bg-surface px-4 text-[14px] font-semibold text-fg hover:bg-surface-2"
            >
                <FiCompass className="h-5 w-5 text-fg-muted" aria-hidden="true" />
                Guided Tour
            </button>
        );
    }

    return (
        <button
            type="button"
            data-tour="tour-launcher"
            onClick={open}
            className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-[13px] font-semibold text-fg hover:bg-surface-2"
        >
            <FiCompass className="h-4 w-4 text-fg-muted" aria-hidden="true" />
            Guided Tour
        </button>
    );
};

export default GuidedTourLauncher;
