import type { ReactNode } from 'react';
import { StatusBadge } from '../../common/service-management/serviceUi';
import type { Tone } from '../../common/service-management/serviceAccents';
import { human } from '../../care/display';

export function Chips<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (value: T) => void; label: string }) {
    return <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map(option => <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}
            className={'rounded-lg border px-3 py-1.5 text-[13px] font-semibold transition-colors ' + (value === option.value ? 'border-transparent bg-brand-soft text-brand' : 'border-transparent text-fg-muted hover:text-brand')}>{option.label}</button>)}
    </div>;
}

const tones: Record<string, Tone> = { completed: 'success', released: 'success', active: 'success', confirmed: 'info', scheduled: 'info', in_progress: 'info', sample_collected: 'info',
    pending: 'warning', draft: 'warning', cancelled: 'danger', inactive: 'neutral', superseded: 'neutral' };
export const Status = ({ value, label }: { value: string; label?: string }) => <StatusBadge status={label ?? human(value)} tone={tones[value] ?? 'neutral'} />;

export function Toolbar({ children }: { children: ReactNode }) {
    return <div className="mb-3 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">{children}</div>;
}
