import Button from '../common/Button';
import { care } from './careApi';
import type { Account } from './careApi';
import { useCare, useCareAction } from './careHooks';
import { Dialog, Notice } from './CareUi';

interface Plan { action: 'delete' | 'archive' | 'blocked'; name: string; label: string; message: string }

/**
 * Shared confirmation for removing a Service Catalog record. The backend decides what will happen
 * (permanent delete, archive because of history, or blocked by a live workflow) and the same decision
 * is applied again when the user confirms, so the dialog can never promise something else.
 */
export function RemovalDialog({ role, path, noun, onClose, onDone }: {
    role: Account; path: string; noun: string; onClose: () => void; onDone: (message: string) => void;
}) {
    const plan = useCare<Plan>(role, path + '/removal');
    const action = useCareAction();
    const decided = plan.data;
    const title = (decided?.action === 'archive' ? 'Archive ' : 'Delete ') + noun;
    async function confirm() {
        const result = await action.run(() => care<{ action: string; name: string }>(role, path, { method: 'DELETE' }));
        if (result) onDone(`${result.name} was ${result.action === 'archive' ? 'archived' : 'deleted'}.`);
    }
    return <Dialog title={title} onClose={onClose}>
        <Notice loading={plan.loading} error={plan.error || (action.notice?.error ? action.notice.text : undefined)} />
        {decided && <div className="space-y-3 text-sm">
            <p className="break-words text-fg">Selected {decided.label}: <strong>{decided.name}</strong></p>
            <p className={'rounded-lg border px-3 py-2 ' + (decided.action === 'blocked' ? 'border-amber-500/40 bg-amber-50 text-amber-800 dark:text-amber-200'
                : 'border-line bg-surface-2 text-fg-muted')}>{decided.message}</p>
        </div>}
        <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Button variant="neutral" onClick={onClose}>{decided?.action === 'blocked' ? 'Close' : 'Cancel'}</Button>
            {decided && decided.action !== 'blocked' && <Button variant="danger" disabled={action.busy} onClick={() => void confirm()}>
                {action.busy ? 'Working…' : decided.action === 'archive' ? 'Archive ' + noun : 'Delete permanently'}
            </Button>}
        </div>
    </Dialog>;
}
