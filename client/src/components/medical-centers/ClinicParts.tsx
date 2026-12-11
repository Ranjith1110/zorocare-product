import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { FiMoreVertical } from 'react-icons/fi';
import { useAuthImage } from '../care/authImageHooks';
import type { Account } from '../care/careApi';
import { StatusBadge } from '../common/service-management/serviceUi';
import { initials, standing } from './types';
import type { Clinic } from './types';

const palette = ['bg-teal-500', 'bg-purple-500', 'bg-orange-500', 'bg-blue-500', 'bg-pink-500', 'bg-emerald-500', 'bg-indigo-500'];

export function Avatar({ role, clinic, size = 'sm' }: { role: Account; clinic: Pick<Clinic, 'id' | 'name' | 'has_image'>; size?: 'sm' | 'lg' }) {
    const src = useAuthImage(role, clinic.has_image ? '/medical-centers/' + clinic.id + '/file/image' : null);
    const box = size === 'lg' ? 'h-16 w-16 rounded-xl text-2xl' : 'h-8 w-8 rounded-full text-xs';
    return src ? <img src={src} alt="" className={box + ' shrink-0 object-cover'} />
        : <span aria-hidden="true" className={box + ' flex shrink-0 items-center justify-center font-bold text-white ' + palette[clinic.id % palette.length]}>{initials(clinic.name)}</span>;
}

export function StatusPill({ clinic }: { clinic: Pick<Clinic, 'active' | 'verified_at' | 'registration'> }) {
    const text = standing(clinic);
    return <StatusBadge status={text} tone={text === 'Active' ? 'success' : text === 'Inactive' ? 'neutral' : 'warning'} />;
}

export interface MenuItem { label: string; onSelect: () => void; danger?: boolean; hidden?: boolean }

/** Small accessible actions menu: closes on outside click, Escape and selection. */
export function ActionsMenu({ label, items, align = 'right' }: { label: string; items: MenuItem[]; align?: 'left' | 'right' }) {
    const [open, setOpen] = useState(false);
    const box = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!open) return;
        const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
        const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('mousedown', away); document.addEventListener('keydown', key);
        return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', key); };
    }, [open]);
    const shown = items.filter(item => !item.hidden);
    return <div ref={box} className="relative">
        <button type="button" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(v => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-fg-subtle hover:bg-surface-2 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <FiMoreVertical className="h-4 w-4" /></button>
        {open && <ul role="menu" className={'absolute z-30 mt-1 min-w-44 rounded-lg border border-line bg-surface py-1 shadow-md ' + (align === 'right' ? 'right-0' : 'left-0')}>
            {shown.map(item => <li key={item.label} role="none"><button type="button" role="menuitem" onClick={() => { setOpen(false); item.onSelect(); }}
                className={'block w-full px-3 py-2 text-left text-[13px] hover:bg-surface-2 ' + (item.danger ? 'text-danger' : 'text-fg')}>{item.label}</button></li>)}
        </ul>}
    </div>;
}

export function StatCard({ title, value, note, icon, tone }: { title: string; value: ReactNode; note: ReactNode; icon: ReactNode; tone: string }) {
    return <div className="min-w-0 rounded-xl border border-line bg-surface p-4">
        <div className="flex items-start gap-3">
            <span className={'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ' + tone}>{icon}</span>
            <div className="min-w-0"><p className="text-[11px] font-semibold text-fg-muted">{title}</p>
                <p className="font-heading text-2xl font-bold leading-tight text-fg">{value}</p>
                <p className="mt-0.5 text-[11px] text-fg-subtle">{note}</p></div>
        </div>
    </div>;
}
