import { useSearchParams } from 'react-router-dom';
import { ClipboardList, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { memberCatalogue } from '../../constants/memberCatalogue';
import { BeneficiarySelector, MemberHeading, MemberLoad, MemberNotice, RecordRow } from '../../components/user/MemberShared';
import SurfaceDialog from '../../components/common/SurfaceDialog';
import { useAuth } from '../../hooks/useAuth';
import { useMemberData } from '../../hooks/useMemberData';
import { getDependents, getHistorySummary, getMemberHistory, getServiceRequest } from '../../services/memberPortalService';
import { amountLabel, paymentStatuses, requestTime, statuses } from '../../utils/memberBooking';
import { shortDate } from '../../utils/memberDates';

const loadDependents = (_member: string, signal: AbortSignal) => getDependents(signal);
const filterKeys = ['beneficiary', 'status', 'service', 'from', 'to', 'offset'] as const;

export default function UserHistory({ bookings = false }: { bookings?: boolean }) {
    const { session } = useAuth();
    const [params, setParams] = useSearchParams();
    const beneficiary = params.get('beneficiary') ?? 'self';
    const record = params.get('record');
    const [searchText, setSearchText] = useState('');
    const query = new URLSearchParams();
    for (const key of filterKeys) {
        const value = params.get(key);
        if (value) query.set(key, value);
    }
    const requestFilters = new URLSearchParams(query);
    if (searchText) requestFilters.set('q', searchText);
    const history = useMemberData(getMemberHistory, requestFilters.toString());
    const summary = useMemberData(getHistorySummary, beneficiary);
    const dependents = useMemberData(loadDependents, session?.user.id.toString() ?? '', session?.user.permissions?.dependent === true);
    const offset = Number(query.get('offset') ?? 0);
    const filters = new URLSearchParams(query);
    filters.delete('offset');

    function setFilter(key: string, value?: string) {
        const next = new URLSearchParams(query);
        if (key !== 'offset' && key !== 'record') next.delete('offset');
        if (value !== undefined && value !== '') next.set(key, value);
        else next.delete(key);
        setParams(next);
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const next = new URLSearchParams();
        if (beneficiary !== 'self') next.set('beneficiary', beneficiary);
        for (const [key, value] of new FormData(event.currentTarget)) {
            if (typeof value !== 'string') continue;
            if (key === 'q') setSearchText(value.trim());
            else if (value.trim()) next.set(key, value.trim());
        }
        setParams(next);
    }

    function closeDetail() {
        const next = new URLSearchParams(params);
        next.delete('record');
        setParams(next, { replace: true });
    }

    return <div className="member-portal">
        <MemberHeading title={bookings ? 'My Bookings' : 'Service History'}
            description={bookings ? 'Track your healthcare requests and see their current status.' : 'Review your healthcare requests and authorized family records.'} />
        <MemberLoad {...summary} />
        {summary.data && <dl className="member-history-summary">
            <div><dt>Total bookings</dt><dd>{Object.values(summary.data).reduce((sum, value) => sum + value, 0)}</dd></div>
            <div><dt>Completed</dt><dd>{summary.data.completed ?? 0}</dd></div>
            <div><dt>Upcoming</dt><dd>{(summary.data.confirmed ?? 0) + (summary.data.upcoming ?? 0)}</dd></div>
            <div><dt>Cancelled</dt><dd>{summary.data.cancelled ?? 0}</dd></div>
        </dl>}
        <div className="member-record-layout">
            <section className="member-panel member-flow" aria-label="Filter service history">
                <h2>Filters</h2>
                <MemberLoad {...dependents} />
                <BeneficiarySelector label="History for" name={session?.user.name} value={beneficiary} onChange={value => setFilter('beneficiary', value)}
                    dependents={dependents.data} disabled={dependents.loading} />
                {beneficiary !== 'self' && !dependents.loading && !dependents.data?.some(item => item.canBook && item.id === beneficiary) &&
                    <button className="member-text-button" type="button" onClick={() => setFilter('beneficiary')}>Switch to Myself</button>}
                <form className="member-form" onSubmit={submit} key={filters.toString() + ':' + searchText}>
                    <label className="member-field">Status <select name="status" defaultValue={query.get('status') ?? ''}>
                        <option value="">All statuses</option>
                        {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select></label>
                    <label className="member-field">Service <select name="service" defaultValue={query.get('service') ?? ''}>
                        <option value="">All services</option>
                        {memberCatalogue.filter(item => item.slug !== 'health' && (!item.permission ||
                            item.permission.some(key => session?.user.permissions?.[key] === true)))
                            .map(item => <option key={item.slug} value={item.slug}>{item.title}</option>)}
                        {session?.user.permissions?.smartRing && <option value="smart-ring">Smart Ring</option>}
                        {session?.user.permissions?.sponsoredServices && <option value="sponsored-services">Sponsored Services</option>}
                    </select></label>
                    <label className="member-field">From (UTC) <input type="date" name="from" defaultValue={query.get('from') ?? ''} /></label>
                    <label className="member-field">To (UTC) <input type="date" name="to" defaultValue={query.get('to') ?? ''} /></label>
                    <label className="member-field">Search <input type="search" name="q" defaultValue={searchText} placeholder="Service, location or reference" maxLength={120} /></label>
                    <div className="member-actions"><button type="submit" className="member-primary">Apply filters</button>
                        <button type="button" className="member-secondary" onClick={() => { setSearchText(''); setParams(beneficiary === 'self' ? {} : { beneficiary }); }}>Clear</button></div>
                </form>
            </section>

            <section className="member-panel member-flow" aria-label="Service requests">
                <h2><ClipboardList size={21} aria-hidden="true" /> {bookings ? 'Booking requests' : 'Healthcare records'}</h2>
                <MemberLoad {...history} />
                {history.data?.items.length === 0 && <MemberNotice title="No matching requests">
                    Submitted service requests will appear here. Try clearing the filters to view more.
                </MemberNotice>}
                <div className="member-record-list">
                    {history.data?.items.map(request => <RecordRow key={request.reference} request={request} onOpen={() => setFilter('record', request.reference)} />)}
                </div>
                {history.data && (offset > 0 || history.data.nextOffset !== null) && <div className="member-actions">
                    <button className="member-secondary" type="button" disabled={offset <= 0} onClick={() => setFilter('offset', offset > 20 ? String(offset - 20) : undefined)}>Previous page</button>
                    <button className="member-secondary" type="button" disabled={history.data.nextOffset === null} onClick={() => setFilter('offset', String(history.data?.nextOffset))}>Next page</button>
                </div>}
            </section>
        </div>
        {record && <RequestDetail reference={record} onDismiss={closeDetail} dependentNames={dependents.data?.map(item => [item.id, item.fullName])}
            memberName={session?.user.name ?? 'Myself'} />}
    </div>;
}

function RequestDetail({ reference, onDismiss, dependentNames, memberName }: {
    reference: string; onDismiss: () => void; dependentNames?: [string, string][]; memberName: string;
}) {
    const request = useMemberData(getServiceRequest, reference);
    const data = request.data;
    return <SurfaceDialog name="Request details" onDismiss={onDismiss} className="member-dialog member-detail-dialog">
        <div className="member-section-heading"><h2>Request details</h2>
            <button type="button" className="workspace-icon" aria-label="Close request details" onClick={onDismiss}><X size={20} aria-hidden="true" /></button>
        </div>
        <MemberLoad {...request} />
        {data && <section className="member-flow">
            <div><h3>{data.offeringTitle ?? 'Home Sample Collection'}</h3><span className="member-status" data-status={data.status}>{statuses[data.status]}</span></div>
            <dl className="member-details">
                <div><dt>Reference</dt><dd>{data.reference}</dd></div>
                <div><dt>Beneficiary</dt><dd>{data.dependentId ? dependentNames?.find(([id]) => id === data.dependentId)?.[1] ?? 'Authorized dependent' : memberName}</dd></div>
                <div><dt>Requested on</dt><dd>{shortDate(data.createdAt)}</dd></div>
                {data.collectionAddress && <div><dt>Collection address</dt><dd>{data.collectionAddress}</dd></div>}
                {data.provider && <div><dt>Provider</dt><dd>{data.provider}</dd></div>}
                {data.location && <div><dt>Location or mode</dt><dd>{data.location}</dd></div>}
                <div><dt>{data.status === 'pending_confirmation' ? 'Requested time' : 'Appointment time'}</dt><dd>{requestTime(data)}</dd></div>
                {data.amountMinor !== null && data.currency && <div><dt>Quoted price</dt><dd>{amountLabel(data.amountMinor, data.currency)}</dd></div>}
                <div><dt>Payment</dt><dd>{paymentStatuses[data.paymentStatus]}</dd></div>
                <div><dt>Documents</dt><dd>No documents available</dd></div>
            </dl>
            {data.status === 'pending_confirmation' && <MemberNotice title="Awaiting confirmation">The appointment still needs provider confirmation.</MemberNotice>}
        </section>}
    </SurfaceDialog>;
}
