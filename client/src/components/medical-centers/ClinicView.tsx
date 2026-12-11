import { useState } from 'react';
import Button from '../common/Button';
import { careBlob, formatDate } from '../care/careApi';
import { Dialog, Facts, Notice, Preview } from '../care/CareUi';
import { useCare, useCareAction } from '../care/careHooks';
import { StatusPill } from './ClinicParts';
import type { Clinic } from './types';

/** Read-only details dialog. It loads the latest record rather than trusting the list row. */
export function ClinicView({ role, id, close, edit }: { role: 'admin' | 'superadmin'; id: number; close: () => void; edit: () => void }) {
    const detail = useCare<Clinic>(role, '/medical-centers/' + id);
    const action = useCareAction();
    const [file, setFile] = useState<Blob>();
    const c = detail.data;
    async function open(kind: 'document' | 'image') {
        const blob = await action.run(() => careBlob(role, '/medical-centers/' + id + '/file/' + kind));
        if (blob) setFile(blob);
    }
    return <Dialog title={c?.name ?? 'Clinic details'} onClose={close}>
        <Notice error={detail.error || (action.notice?.error ? action.notice.text : undefined)} loading={detail.loading} />
        {c && <>
            <div className="mb-3"><StatusPill clinic={c} /></div>
            <Facts items={[['Type', c.provider_type], ['Registration number', c.registration], ['Description', c.description], ['Contact person', c.contact_person], ['Designation', c.designation],
                ['Mobile', c.mobile], ['Alternate mobile', c.alt_mobile], ['Email', c.email], ['Website', c.website], ['Address', c.address], ['Area', c.locality], ['City', c.city],
                ['District', c.district], ['State', c.state], ['Country', c.country], ['PIN code', c.pin], ['Coordinates', c.latitude != null && c.longitude != null ? c.latitude + ', ' + c.longitude : null],
                ['Operating days', c.operating_days?.join(', ')], ['Operating hours', c.opening_time && c.closing_time ? c.opening_time + ' – ' + c.closing_time : null],
                ['Clinic visit', c.clinic_visit ? 'Available' : 'Not available'], ['Home sample collection', c.supports_home_collection ? 'Available' : 'Not available'],
                ['Accepting new bookings', c.accepting_bookings ? 'Yes' : 'No'], ['Verified', c.verified_at ? formatDate(c.verified_at) : 'Not verified'], ['Onboarded', formatDate(c.created_at)]]} />
            <div className="mt-4 flex flex-wrap justify-end gap-2">
                {c.has_document && <Button variant="neutral" disabled={action.busy} onClick={() => void open('document')}>View registration document</Button>}
                {c.has_image && <Button variant="neutral" disabled={action.busy} onClick={() => void open('image')}>View logo</Button>}
                <Button variant="neutral" onClick={close}>Close</Button>
                <Button variant="primary" onClick={edit}>Edit</Button>
            </div>
        </>}
        {file && <Preview blob={file} title="Medical center file" close={() => setFile(undefined)} restricted />}
    </Dialog>;
}
