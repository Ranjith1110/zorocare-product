import { dateRange, intRule, textRule } from '../../../../server/src/care/validationRules';
import type { FieldErrors } from '../../../../server/src/care/validationRules';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CareApiError, care } from './careApi';
import type { Account, Filters } from './careApi';

type Response<T> = { key: string; data?: T; error?: string };
export function useCare<T>(role: Account, path: string | null, refreshMs?: number) {
    const [revision, setRevision]=useState(0);
    const [response, setResponse]=useState<Response<T>>();
    const key=role+':'+path+':'+revision;
    useEffect(()=>{
        if(!path)return;
        const controller=new AbortController();
        let busy=false;
        const request=async()=>{
            if(busy || controller.signal.aborted)return;
            busy=true;
            try {
                const data=await care<T>(role,path,{signal:controller.signal});
                if(!controller.signal.aborted)setResponse({key,data});
            } catch(error) {
                if(!controller.signal.aborted)setResponse({key,error:error instanceof Error?error.message:'Unable to load data.'});
            } finally {busy=false;}
        };
        void request();
        const timer=refreshMs?window.setInterval(()=>{
            if(document.visibilityState==='visible') void request();
        },refreshMs):undefined;
        return ()=>{controller.abort();window.clearInterval(timer);};
    },[role,path,key,refreshMs]);
    const reload=useCallback(()=>setRevision(n=>n+1),[]);
    return { data:response?.key===key?response.data:undefined,error:response?.key===key?response.error:undefined,
        loading:!!path&&response?.key!==key,reload };
}

const filterRules = {
    q:textRule('Search',100,true), location:textRule('Location',80,true), category:textRule('Category',100,true),
    store:intRule('Store ID'), doctor:intRule('Doctor ID'),
};

function filterErrors(filters:Filters) {
    const issues:FieldErrors={};
    try {dateRange(filters.start,filters.end);}
    catch(error) {Object.assign(issues,(error as {fields?:FieldErrors}).fields);}
    for(const key of Object.keys(filterRules) as (keyof typeof filterRules)[]) {
        if(filters[key]==null||filters[key]==='')continue;
        try {filterRules[key](filters[key]);}
        catch(error) {issues[key]=(error as Error).message;}
    }
    return issues;
}

export function useFilters() {
    const [state,setFilters]=useState<{ filters:Filters; applied:Filters }>({filters:{page:1},applied:{page:1}});
    function set(key:string,value:string|number) {
        setFilters(old=>{
            const filters={...old.filters,...(key==='page'?{}:{page:1}),[key]:value};
            return { filters, applied:Object.keys(filterErrors(filters)).length?old.applied:filters };
        });
    }
    return {...state,set,page:Number(state.applied.page??1),issues:filterErrors(state.filters)};
}

export function useCareAction() {
    const [busy,setBusy]=useState(false);
    const [notice,setNotice]=useState<{text:string;error?:boolean}>();
    const active=useRef(false);
    async function run<T>(task:()=>Promise<T>, message?:string, fieldFailure?:(error:unknown)=>void) {
        if(active.current)return;
        active.current=true;
        setBusy(true);
        setNotice(undefined);
        try {
            const result=await task();
            if(message)setNotice({text:message});
            return result;
        } catch(error) {
            if (fieldFailure && error instanceof CareApiError && Object.keys(error.fields).length) fieldFailure(error);
            else setNotice({text:error instanceof Error?error.message:'Unable to complete this operation.',error:true});
        } finally {
            active.current=false;
            setBusy(false);
        }
    }
    return {busy,notice,run};
}
