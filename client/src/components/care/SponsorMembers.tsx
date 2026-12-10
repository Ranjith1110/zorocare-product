import { useState } from 'react';
import Button from '../common/Button';
import { sponsorKinds } from '../../../../server/src/care/healthRules';
import { care, query } from './careApi';
import type { Account } from './careApi';
import { Dialog, Field, Notice, Picker } from './CareUi';
import { useCare, useCareAction } from './careHooks';
import type { Organization } from './healthTypes';

interface Member {id:number;name:string;email:string|null;corporate_id:number|null;corporate_name:string|null;insurance_broker_id:number|null;broker_name:string|null}
const labels={corporate:'Corporate',insurance:'Insurance Broker'} as const;

/** Links a platform user to the corporate or insurance broker that sponsors them. Sponsored packages are offered only through this link. */
export function SponsorMembers({role,close}:{role:Account;close:()=>void}) {
    const [search,setSearch]=useState('');
    const [editing,setEditing]=useState<number>();
    const [kind,setKind]=useState('');
    const [organization,setOrganization]=useState('');
    const list=useCare<{items:Member[]}>(role,'/health/sponsorship/users'+query({q:search}));
    const orgs=useCare<{items:Organization[]}>(role,kind&&kind!=='none'?'/health/organizations?kind='+kind:null);
    const action=useCareAction();
    async function save(member:Member) {
        const hit=await action.run(()=>care(role,'/health/sponsorship/users/'+member.id,{method:'PUT',body:{sponsorKind:kind||'none',organizationId:organization||undefined}}),'Eligibility updated.');
        if(hit!==undefined){setEditing(undefined);list.reload();}
    }
    return <Dialog title="Eligible members for sponsored packages" onClose={close}>
        <p className="mb-3 text-xs text-fg-muted">A member sees sponsored packages only for the corporate or insurance broker linked here.</p>
        <Field label="Search members" type="search" value={search} onChange={e=>setSearch(e.target.value)}/>
        <Notice error={list.error||(action.notice?.error?action.notice.text:undefined)} loading={list.loading} text={action.notice&&!action.notice.error?action.notice.text:undefined}/>
        <ul className="mt-3 divide-y divide-line">{(list.data?.items??[]).map(member=><li key={member.id} className="py-2">
            <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{member.name}</span>
                    <span className="block text-xs text-fg-muted">{member.corporate_name?'Corporate: '+member.corporate_name:member.broker_name?'Insurance Broker: '+member.broker_name:'Not linked'}</span></span>
                <Button variant="neutral" onClick={()=>{setEditing(member.id);setKind(member.corporate_id?'corporate':member.insurance_broker_id?'insurance':'');setOrganization(String(member.corporate_id??member.insurance_broker_id??''));}}>Change</Button>
            </div>
            {editing===member.id&&<div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <Picker label="Assigned To" value={kind} onChange={v=>{setKind(v);setOrganization('');}} empty="Not linked" options={sponsorKinds.map(v=>({value:v,label:labels[v]}))}/>
                <Picker label="Organization" value={organization} onChange={setOrganization} empty={kind?'Select organization':'—'} options={(orgs.data?.items??[]).map(o=>({value:String(o.id),label:o.name}))}/>
                <Button disabled={action.busy||(!!kind&&!organization)} onClick={()=>void save(member)}>Save</Button>
            </div>}
        </li>)}</ul>
    </Dialog>;
}
