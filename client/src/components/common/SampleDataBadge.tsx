import type { FC } from 'react';

interface SampleDataBadgeProps {
    /** Use `onDark` inside coloured hero banners. */
    tone?: 'default' | 'onDark';
    className?: string;
}

/**
 * Marks widgets whose figures are static placeholders in the current build
 * (not loaded from the API), so they are not mistaken for live health data.
 */
const SampleDataBadge: FC<SampleDataBadgeProps> = ({ tone = 'default', className = '' }) => (
    <span
        title="Illustrative figures. This widget is not yet connected to live data."
        className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
            tone === 'onDark'
                ? 'bg-white/15 text-white/90 ring-1 ring-white/20'
                : 'bg-surface-2 text-fg-subtle ring-1 ring-line'
        } ${className}`}
    >
        Sample
    </span>
);

export default SampleDataBadge;
