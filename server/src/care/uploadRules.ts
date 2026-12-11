/* Shared metadata and file selection checks. Stored files use generated download names. */
const MiB = 1024 * 1024;
const jpeg={jpg:['image/jpeg'],jpeg:['image/jpeg']};
const png={png:['image/png']};
const webp={webp:['image/webp']};
const documents={pdf:['application/pdf'],...jpeg,...png};

export const uploadRules = {
    photo:{label:'Doctor photo',types:{...jpeg,...png},maxBytes:MiB,guidance:'Recommended: 512 × 512 px.'},
    signature:{label:'Doctor signature',types:{...png,...jpeg},maxBytes:MiB,guidance:'Recommended: 600 × 200 px with a clear transparent or white background.'},
    packageImage:{label:'Package image',types:{...jpeg,...png,...webp},maxBytes:2*MiB,guidance:'Recommended: 1200 × 800 px (3:2).'},
    programImage:{label:'Program image',types:{...jpeg,...png,...webp},maxBytes:2*MiB,guidance:'Recommended: 1200 × 800 px (3:2).'},
    certificate:{label:'Medical certificate',types:documents,maxBytes:2*MiB,guidance:'Choose a clear, readable document. A4 is recommended.'},
    document:{label:'Pharmacy licence',types:documents,maxBytes:2*MiB,guidance:'Choose a clear, readable document. A4 is recommended.'},
    partnerImage:{label:'Partner image / logo',types:{...jpeg,...png,...webp},maxBytes:2*MiB,guidance:'Recommended: 1200 × 800 px (3:2) for a photo, or 512 × 512 px for a logo.'},
    partnerDocument:{label:'Registration document',types:documents,maxBytes:2*MiB,guidance:'Choose a clear, readable document. A4 is recommended.'},
    nriImage:{label:'NRI package image',types:{...jpeg,...png,...webp},maxBytes:2*MiB,guidance:'Recommended: 1200 × 800 px (3:2).'},
    lensImage:{label:'Lens image',types:{...jpeg,...png,...webp},maxBytes:2*MiB,guidance:'Recommended: 800 × 800 px (1:1).'},
    prescription:{label:'Optical prescription',types:documents,maxBytes:2*MiB,guidance:'Choose a clear, readable document.'},
    clinicImage:{label:'Clinic logo / image',types:{...jpeg,...png,...webp},maxBytes:2*MiB,guidance:'Recommended: 512 × 512 px for a logo, or 1200 × 800 px for a photo.'},
    clinicDocument:{label:'Registration document',types:documents,maxBytes:2*MiB,guidance:'Choose a clear, readable document. A4 is recommended.'},
    employeeImage:{label:'Employee profile image',types:{...jpeg,...png,...webp},maxBytes:2*MiB,guidance:'Recommended: 512 × 512 px.'},
    qualification:{label:'Qualification document',types:documents,maxBytes:2*MiB,guidance:'Choose a clear, readable document. A4 is recommended.'},
    clinicReport:{label:'Medical report',types:documents,maxBytes:2*MiB,guidance:'Choose a clear, readable report. A4 is recommended.'},
    clinicImport:{label:'Clinic Excel file',types:{xlsx:['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/zip']},maxBytes:2*MiB,guidance:'Use the ZoroCare clinic template. Up to 1,000 clinic rows.'},
    inventory:{label:'Inventory file',types:{
        xlsx:['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/zip'],
        csv:['text/csv','application/csv','text/plain','application/vnd.ms-excel'],
    },maxBytes:MiB,guidance:'Use the inventory template. Up to 500 medicine rows.'},
} satisfies Record<string,{label:string;types:Record<string,string[]>;maxBytes:number;guidance:string}>;

export type UploadKind=keyof typeof uploadRules;
export const imageLimits={side:2400,pixels:4_000_000};

export function fileType(kind: UploadKind, name: unknown, mime: unknown) {
    const rule=uploadRules[kind];
    if(typeof name!=='string'||name.length>255||name!==name.trim()||name.startsWith('.')||/[/\\\p{Cc}\u202A-\u202E\u2066-\u2069]/u.test(name)||
        /\.(?:exe|com|cmd|bat|scr|msi|ps1|vbs|js|jar|php|html?|svg)(?:\.|$)/i.test(name)) {
        throw new Error('Choose a file with a safe filename.');
    }
    const extension=name.split('.').pop()?.toLowerCase()??'';
    const types: Record<string,string[]> = rule.types;
    if(!name.includes('.') || !Object.hasOwn(types,extension)) {
        throw new Error('Use one of these formats: '+Object.keys(types).join(', ').toUpperCase()+'.');
    }
    const allowed=types[extension];
    if(typeof mime!=='string'|| (mime!==''&&mime!=='application/octet-stream'&&!allowed.includes(mime))) {
        throw new Error('The file type does not match its extension.');
    }
    return { extension, mime:allowed[0] };
}

export function fileSize(kind: UploadKind, bytes: number) {
    if (bytes <= 0) throw new Error('The selected file is empty.');
    if (bytes > uploadRules[kind].maxBytes) throw new Error('Choose a file no larger than '+sizeLabel(kind)+'.');
}

export function sizeLabel(kind: UploadKind) { return (uploadRules[kind].maxBytes/MiB)+' MB'; }
