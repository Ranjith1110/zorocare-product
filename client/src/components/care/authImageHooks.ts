import { useEffect, useState } from 'react';
import { careBlob } from './careApi';
import type { Account } from './careApi';

/** Object URL for a protected image fetched with the account token; undefined while loading or when none exists. */
export function useAuthImage(role:Account,path:string|null,version?:number) {
    const key=role+path+version;
    const [loaded,setLoaded]=useState<{key:string;url?:string}>();
    useEffect(()=>{
        if(!path)return;
        let url:string|undefined;
        let active=true;
        careBlob(role,path).then(blob=>{
            if(!active)return;
            url=URL.createObjectURL(blob);
            setLoaded({key,url});
        }).catch(()=>{if(active)setLoaded({key});});
        return ()=>{active=false;if(url)URL.revokeObjectURL(url);};
    },[role,path,key]);
    return path&&loaded?.key===key?loaded.url:undefined;
}

/** Formats a rupee amount string such as "2499.50" as ₹2,499.50. */
export const rupees=(value?:string|null)=>value==null?'—':'₹'+Number(value).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
