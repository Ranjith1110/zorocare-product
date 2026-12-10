import { useId, useState } from 'react';
import Button from '../common/Button';

/** Chip-style list entry for services, coverage areas and similar short text lists. Validation of the list itself stays in the shared server rules. */
export function ListInput({ label, value, onChange, suggestions, placeholder, error, required, disabled, helper, name }: {
    label: string; value: string[]; onChange: (next: string[]) => void; suggestions?: readonly string[]; placeholder?: string;
    error?: string; required?: boolean; disabled?: boolean; helper?: string; name?: string;
}) {
    const id = useId();
    const [draft, setDraft] = useState('');
    function add(text: string) {
        const entry = text.trim().replace(/\s+/g, ' ');
        if (!entry || value.some(item => item.toLowerCase() === entry.toLowerCase())) { setDraft(''); return; }
        onChange([...value, entry]);
        setDraft('');
    }
    return <div className="grid min-w-0 gap-1 text-sm font-medium text-fg">
        <label htmlFor={id}>{label}{required && <span aria-hidden="true"> *</span>}</label>
        <div className="flex gap-2">
            <input id={id} name={name} value={draft} list={suggestions ? id + '-list' : undefined} disabled={disabled} placeholder={placeholder}
                aria-invalid={!!error || undefined} aria-describedby={error ? id + '-error' : undefined}
                onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(draft); } }}
                className={'w-full min-w-0 rounded-lg border bg-surface px-3 py-2 text-sm font-normal text-fg focus-visible:outline-2 focus-visible:outline-offset-1 ' + (error ? 'border-danger focus-visible:outline-danger' : 'border-line focus-visible:outline-brand')} />
            <Button variant="neutral" disabled={disabled || !draft.trim()} onClick={() => add(draft)}>Add</Button>
        </div>
        {suggestions && <datalist id={id + '-list'}>{suggestions.filter(item => !value.includes(item)).map(item => <option key={item} value={item} />)}</datalist>}
        {helper && <span className="text-xs font-normal text-fg-muted">{helper}</span>}
        {value.length > 0 && <ul className="flex flex-wrap gap-1.5" aria-label={'Added: ' + label}>{value.map(item => <li key={item} className="flex max-w-full items-center gap-1 rounded-md bg-brand-soft px-2 py-1 text-xs font-medium text-brand">
            <span className="break-all">{item}</span>
            <button type="button" disabled={disabled} aria-label={'Remove ' + item} className="rounded px-1 hover:bg-surface/60" onClick={() => onChange(value.filter(entry => entry !== item))}>×</button>
        </li>)}</ul>}
        {error && <span id={id + '-error'} role="alert" className="break-words text-xs font-medium text-danger">{error}</span>}
    </div>;
}
