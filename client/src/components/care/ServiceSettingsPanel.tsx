import { useState } from 'react';
import { Notice } from './CareUi';
import { SaveBar, SettingToggle, SettingsGroup } from '../common/service-management/serviceUi';
import { care } from './careApi';
import type { Account } from './careApi';
import { useCare, useCareAction } from './careHooks';
import type { SettingItem } from './healthTypes';

/** Existing settings layout, backed by persisted values. Toggles save together with the save button. */
export function ServiceSettingsPanel({role,service,title}:{role:Account;service:'health_checkup'|'care_program'|'wellness_program';title:string}) {
    const data=useCare<{items:SettingItem[]}>(role,'/settings/'+service);
    const [edits,setEdits]=useState<Record<string,boolean>>({});
    const action=useCareAction();
    const items=data.data?.items??[];
    const dirty=Object.keys(edits).filter(key=>items.find(item=>item.key===key)?.enabled!==edits[key]);
    async function save() {
        const values=Object.fromEntries(dirty.map(key=>[key,edits[key]]));
        const result=await action.run(()=>care<{items:SettingItem[]}>(role,'/settings/'+service,{method:'PUT',body:{values}}),'Settings saved.');
        if(result){setEdits({});data.reload();}
    }
    return <div className="max-w-4xl space-y-6" data-tour="svc-settings">
        <Notice error={data.error||(action.notice?.error?action.notice.text:undefined)} loading={data.loading} text={action.notice&&!action.notice.error?action.notice.text:undefined}/>
        {items.length>0&&<SettingsGroup title={title}>
            {items.map(item=><SettingToggle key={item.key} title={item.title} desc={item.desc} checked={edits[item.key]??item.enabled}
                disabled={action.busy} onChange={value=>setEdits(old=>({...old,[item.key]:value}))}/>)}
        </SettingsGroup>}
        {items.some(item=>item.effect.startsWith('Stored only'))&&<p className="text-xs text-fg-muted">Saved, but not yet acted on by the platform: {items.filter(item=>item.effect.startsWith('Stored only')).map(item=>item.title+' ('+item.effect.replace('Stored only. ','').replace(/\.$/,'')+')').join('; ')}.</p>}
        {items.length>0&&<SaveBar label={action.busy?'Saving…':'Save Settings'} disabled={action.busy||!dirty.length} onSave={()=>void save()}/>}
    </div>;
}
