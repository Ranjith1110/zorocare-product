import { FileHeart } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { BeneficiarySelector, MemberHeading, MemberLoad, MemberNotice } from '../../components/user/MemberShared';
import { useAuth } from '../../hooks/useAuth';
import { useMemberData } from '../../hooks/useMemberData';
import { getDependents, getReportAvailability } from '../../services/memberPortalService';

const loadDependents = (_member: string, signal: AbortSignal) => getDependents(signal);

export default function UserMyHealth() {
    const { session } = useAuth();
    const [params, setParams] = useSearchParams();
    const beneficiary = params.get('beneficiary') ?? 'self';
    const reports = useMemberData(getReportAvailability, beneficiary);
    const dependents = useMemberData(loadDependents, session?.user.id.toString() ?? '', session?.user.permissions?.dependent === true);

    return <div className="member-portal member-inner">
        <MemberHeading title="Health Reports" description="Check the availability of clinical and lab records for each beneficiary." />
        <section className="member-panel member-flow">
            <h2><FileHeart size={22} aria-hidden="true" /> Your reports</h2>
            <MemberLoad {...dependents} />
            <BeneficiarySelector label="Reports for" name={session?.user.name} value={beneficiary} dependents={dependents.data}
                disabled={dependents.loading} onChange={value => setParams(value === 'self' ? {} : { beneficiary: value })} />
            <MemberLoad {...reports} />
            {beneficiary !== 'self' && reports.error && <button className="member-text-button" type="button" onClick={() => setParams({})}>Switch to Myself</button>}
            {reports.data?.availability === 'unavailable' && <MemberNotice title="Health reports are currently unavailable">
                Clinical report delivery has yet to be connected. Preview and download will be available after secure delivery is set up.
            </MemberNotice>}
        </section>
    </div>;
}
