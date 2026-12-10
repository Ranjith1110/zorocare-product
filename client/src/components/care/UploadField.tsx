import { useEffect, useId, useRef, useState } from 'react';
import Button from '../common/Button';
import { fileSize, fileType, imageLimits, sizeLabel, uploadRules } from '../../../../server/src/care/uploadRules';
import type { UploadKind } from '../../../../server/src/care/uploadRules';

export function UploadField({kind,file,select,error,required,existing,onPreview,busy,onPending}:{
    kind:UploadKind;file?:File;select:(file?:File,error?:string)=>void;error?:string;required?:boolean;existing?:boolean;
    onPreview?:()=>void;busy?:boolean;onPending:(checking:boolean)=>void;
}) {
    const id=useId();
    const input=useRef<HTMLInputElement>(null);
    const revision=useRef(0);
    const [preview,setPreview]=useState<{file:File;url:string}>();
    const [checking,setChecking]=useState(false);
    const rule=uploadRules[kind];
    const extensions=Object.keys(rule.types);
    const accept=extensions.map(ext=>'.'+ext).join(',');
    useEffect(()=>{
        if(!file || !/\.(jpe?g|png|webp)$/i.test(file.name))return;
        const url=URL.createObjectURL(file);
        const timer=setTimeout(()=>setPreview({file,url}),0);
        return ()=>{ clearTimeout(timer);URL.revokeObjectURL(url); };
    },[file]);

    async function choose(files:FileList|null) {
        if(!files?.length)return;
        const selected=files[0];
        const ticket=++revision.current;
        select(undefined);
        setChecking(true);
        onPending(true);
        try {
            if(files.length!==1)throw new Error('Choose one file.');
            const {mime,extension}=fileType(kind,selected.name,selected.type);
            fileSize(kind,selected.size);
            const bytes=new Uint8Array(await selected.slice(0,8).arrayBuffer());
            const header=Array.from(bytes).map(byte=>byte.toString(16).padStart(2,'0')).join('');
            const signature={'image/png':'89504e470d0a1a0a','image/jpeg':'ffd8ff',
                'image/webp':'52494646','application/pdf':'255044462d','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'504b0304'}[mime];
            if(signature&&!header.startsWith(signature))throw new Error('The file contents do not match its extension.');
            if(mime.startsWith('image/')) {
                let image:ImageBitmap;
                try { image=await createImageBitmap(selected); }
                catch { throw new Error('The image is unreadable.'); }
                try {
                    if(image.width>imageLimits.side||image.height>imageLimits.side||image.width*image.height>imageLimits.pixels) {
                        throw new Error('Choose an image up to 2,400 pixels per side and four megapixels.');
                    }
                } finally {image.close();}
            }
            if(extension==='pdf'&&!/%%EOF[ \r\n\t]*$/.test(await selected.slice(-2048).text())) {
                throw new Error('Choose a readable PDF document.');
            }
            if(ticket===revision.current)select(selected);
        } catch(error) {
            if(ticket===revision.current)select(undefined,(error as Error).message);
        } finally {
            if(ticket===revision.current){setChecking(false);onPending(false);}
            if(input.current)input.current.value='';
        }
    }

    return <div className="grid min-w-0 gap-1 text-sm" onDragOver={e=>e.preventDefault()} onDrop={e=>{
        e.preventDefault();
        if(!busy)void choose(e.dataTransfer.files);
    }}>
        <label htmlFor={id} className="font-medium text-fg">{rule.label}{required&&<span aria-hidden="true"> *</span>}</label>
        <input id={id} name={kind==='inventory'?'file':kind} ref={input} type="file" accept={accept} disabled={busy}
            aria-required={required||undefined} aria-invalid={!!error||undefined} aria-describedby={id+'-hint'+(error?' '+id+'-error':'')}
            onChange={e=>void choose(e.currentTarget.files)}
            className={'w-full min-w-0 rounded-lg border bg-surface px-2 py-1 text-sm text-fg file:mr-2 file:rounded-md file:border-0 file:bg-brand-soft file:px-2 file:py-1 file:text-brand '+(error?'border-danger':'border-line')}/>
        <p id={id+'-hint'} className="break-words text-xs text-fg-muted">
            {extensions.join(', ').toUpperCase()} · Maximum {sizeLabel(kind)}. {rule.guidance} Click to choose or drop a file here.
        </p>
        {checking&&<p role="status" className="text-xs text-fg-muted">Checking file…</p>}
        {error&&<p id={id+'-error'} role="alert" className="break-words text-xs font-medium text-danger">{error}</p>}
        {file&&<div className="flex min-w-0 flex-wrap items-center gap-2 rounded border border-line px-2 py-1">
            {preview?.file===file&&<img src={preview.url} alt="" className="h-10 w-16 shrink-0 object-contain" />}
            <span className="min-w-0 flex-1 break-all text-xs">{file.name} · {Math.max(1,Math.round(file.size/1024))} KB</span>
            <Button variant="neutral" disabled={busy} aria-label={'Remove selected '+rule.label.toLowerCase()} onClick={()=>select(undefined)}>Remove</Button>
        </div>}
        {existing&&<div className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
            <span>{file?'The current file stays on record until you save the replacement.':'Existing file on record. Choose a file to replace it.'}</span>
            {error&&!file&&<Button variant="neutral" disabled={busy} onClick={()=>select(undefined)}>Keep existing file</Button>}
            {error&&!file&&<Button variant="neutral" disabled={busy} onClick={()=>select(undefined)}>Keep existing file</Button>}
            {onPreview&&<Button variant="neutral" disabled={busy} onClick={onPreview}>View existing {rule.label.toLowerCase()}</Button>}
        </div>}
    </div>;
}
