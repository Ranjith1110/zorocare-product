import { accountFetch } from '../common/accountFetch';

export type Account = 'user' | 'doctor' | 'admin' | 'superadmin';
export type Filters = Record<string, string | number | undefined>;
export type Paged<T> = { items: T[]; hasMore: boolean };
const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '') + '/api/care';

export function query(filters: Filters) {
    const params = new URLSearchParams();
    for (const [key,value] of Object.entries(filters)) if (value !== undefined && value !== '') params.set(key,String(value));
    return params.size ? '?' + params.toString() : '';
}

export function mountingRole(path: string): Account {
    if (path.startsWith('/super-admin')) return 'superadmin';
    if (path.startsWith('/admin')) return 'admin';
    return path.startsWith('/doctor') ? 'doctor' : 'user';
}

function url(role: Account, path: string) {
    return base + '/' + (role === 'admin' || role === 'superadmin' ? 'management' : role) + path;
}

export class CareApiError extends Error {
    readonly fields:Record<string,string>;
    constructor(message:string,fields:Record<string,string> = {}) {
        super(message);
        this.fields=fields;
    }
}

export async function requestError(response: Response) {
    const payload = await response.json().catch(() => null);
    const fields = payload?.fields && typeof payload.fields === 'object'
        ? Object.fromEntries(Object.entries(payload.fields).filter((entry):entry is [string,string]=>typeof entry[1]==='string')) : {};
    return new CareApiError(payload?.message || 'The request could not be completed. Try again.',fields);
}

export async function care<T>(role: Account, path: string, options?: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown; signal?: AbortSignal; room?: string;
}): Promise<T> {
    const headers: Record<string,string> = {};
    if (options?.body !== undefined) headers['Content-Type'] = 'application/json';
    if (options?.room) headers['X-Care-Room'] = options.room;
    const response = await accountFetch(role,url(role,path),{
        method:options?.method, headers, signal:options?.signal,
        body:options?.body===undefined?undefined:JSON.stringify(options.body),
    });
    if (!response.ok) throw await requestError(response);
    return (await response.json()).data as T;
}

export async function careBlob(role: Account, path: string, options?: { body: unknown }) {
    const response = await accountFetch(role,url(role,path),options && {
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(options.body),
    });
    if (!response.ok) throw await requestError(response);
    return response.blob();
}

export function downloadFile(blob: Blob, filename: string) {
    const anchor=document.createElement('a');
    const url=URL.createObjectURL(blob);
    anchor.href=url;
    anchor.download=filename;
    anchor.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),5000);
}

export function encodeFile(file: File, limit: number) {
    if (file.size > limit) return Promise.reject(new Error('This file exceeds the allowed upload size.'));
    return new Promise<string>((resolve,reject)=>{
        const reader=new FileReader();
        reader.onerror=()=>reject(new Error('The file could not be read.'));
        reader.onload=()=>resolve(String(reader.result).split(',')[1] ?? '');
        reader.readAsDataURL(file);
    });
}

export function formatDate(value: string | null | undefined) {
    return value ? new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}) : '—';
}

export function money(paise: number | string) {
    return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(Number(paise)/100);
}

export function shortRef(value: string) {
    return value.slice(0,8).toUpperCase();
}
