import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';
import { FieldError, checkField } from './validationRules.js';
import { fileSize, fileType, imageLimits, sizeLabel, uploadRules } from './uploadRules.js';
import type { UploadKind } from './uploadRules.js';

export function unpackFile(kind: UploadKind, value: unknown) {
    const field=kind==='inventory'||kind==='clinicImport'?'file':kind;
    if(!value||typeof value!=='object'||Array.isArray(value)) {
        throw new FieldError({[field]:uploadRules[kind].label+' is required.'});
    }
    const source=value as Record<string,unknown>;
    const type=checkField(field,()=>fileType(kind,source.name,source.mime),undefined);
    const encoded=source.data;
    if(typeof encoded!=='string'||encoded.length>Math.ceil(uploadRules[kind].maxBytes/3)*4) {
        throw new FieldError({[field]:'Choose a file no larger than '+sizeLabel(kind)+'.'});
    }
    if(!encoded) throw new FieldError({[field]:'The selected file is empty.'});
    if(encoded.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
        throw new FieldError({[field]:'The file could not be decoded.'});
    }
    const content=Buffer.from(encoded,'base64');
    if(content.toString('base64')!==encoded) throw new FieldError({[field]:'The file could not be decoded.'});
    checkField(field,()=>fileSize(kind,content.length),undefined);
    return { ...type, content };
}

export async function asset(kind: Exclude<UploadKind,'inventory'|'clinicImport'>, value: unknown) {
    const { mime,content }=unpackFile(kind,value);
    if(mime==='application/pdf') {
        try {
            if(content.subarray(0,5).toString()!=='%PDF-' || !/%%EOF[ \r\n\t]*$/.test(content.subarray(-2048).toString('latin1'))) {
                throw new Error('Invalid PDF header or trailer');
            }
            const pdf=await PDFDocument.load(content,{throwOnInvalidObject:true,updateMetadata:false,capNumbers:true});
            if(pdf.getPageCount()<1) throw new Error('No pages');
        } catch {
            throw new FieldError({[kind]:'Choose a readable, unencrypted PDF document.'});
        }
    } else {
        const image=sharp(content,{limitInputPixels:imageLimits.pixels,failOn:'warning'});
        let metadata: Awaited<ReturnType<typeof image.metadata>>;
        try { metadata=await image.metadata(); }
        catch { throw new FieldError({[kind]:'The image is unreadable or exceeds the supported dimensions.'}); }
        if(mime!=='image/'+metadata.format) throw new FieldError({[kind]:'The file contents do not match the image extension.'});
        if(!metadata.width||!metadata.height||metadata.width>imageLimits.side||metadata.height>imageLimits.side||
            metadata.width*metadata.height>imageLimits.pixels||(metadata.pages??1)>1) {
            throw new FieldError({[kind]:'Choose a single image up to 2,400 pixels per side and four megapixels.'});
        }
        try {
            // Decode all pixels for validation without changing the stored image.
            await image.raw().toBuffer();
        } catch { throw new FieldError({[kind]:'The image is corrupt or incomplete.'}); }
    }
    return { mime,content };
}
