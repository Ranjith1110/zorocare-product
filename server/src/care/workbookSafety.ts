import yauzl from 'yauzl';
import { FieldError } from './validationRules.js';

export interface WorkbookLimits {
    /** Highest allowed column (1 = A) and row on every worksheet; omit to skip the cell-position check. */
    columns?: number;
    rows?: number;
    limitMessage?: string;
}

const columnNumber = (letters: string) => [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);

/** Rejects workbooks with formulas, external links, macros, embedded content, DTDs or oversized/expanding archives. */
export function safeWorkbook(data: Buffer, limits: WorkbookLimits = {}): Promise<void> {
    return new Promise((resolve, reject) => {
        const invalid = (message = 'Invalid or oversized Excel workbook.') => reject(new FieldError({ file: message }));
        yauzl.fromBuffer(data,{lazyEntries:true,validateEntrySizes:true},(err,zip)=>{
            if(err||!zip){invalid();return;}
            let expanded=0;
            let count=0;
            let failed=false;
            const stop=(reason?:string)=>{if(!failed){failed=true;zip.close();invalid(reason);}};
            zip.on('error',()=>stop());
            zip.on('end',()=>{if(!failed)resolve();});
            zip.on('entry',(entry:yauzl.Entry)=>{
                if(++count>120 || entry.uncompressedSize>4_000_000 || expanded+entry.uncompressedSize>8_000_000 ||
                    (/^xl\/(externalLinks|embeddings)\//i).test(entry.fileName)) {stop();return;}
                expanded+=entry.uncompressedSize;
                const markup=/\.(xml|rels)$/i.test(entry.fileName);
                if (/vbaProject|activeX|connections\.xml/i.test(entry.fileName)) {stop('Workbook macros and external content are unsupported.');return;}
                const chunks:Buffer[]=[];
                if(entry.fileName.endsWith('/')){zip.readEntry();return;}
                zip.openReadStream(entry,(error,stream)=>{
                    if(error||!stream){stop();return;}
                    stream.on('error',()=>stop());
                    if(markup) stream.on('data',chunk=>chunks.push(chunk));
                    stream.on('end',()=>{
                        if(failed)return;
                        if(markup) {
                            const xml=Buffer.concat(chunks).toString('utf8');
                            if(/\0|<!DOCTYPE|<!ENTITY|TargetMode\s*=\s*["']External|<(?:(?:[\w.-]+):)?f(?=[\s/>])/i.test(xml)) {
                                stop('Use an Excel workbook without formulas, external links or embedded documents.');
                                return;
                            }
                            if(limits.columns&&limits.rows&&/^xl\/worksheets\/[^/]+\.xml$/i.test(entry.fileName)) {
                                for(const match of xml.matchAll(/<(?:(?:[\w.-]+):)?c\b[^>]*\br\s*=\s*(["'])(.*?)\1/gi)) {
                                    const cell=/^([A-Z]{1,3})([1-9]\d*)$/.exec(match[2]);
                                    if(!cell||columnNumber(cell[1])>(limits.columns??0)||Number(cell[2])>(limits.rows??0)) {
                                        stop(limits.limitMessage);
                                        return;
                                    }
                                }
                            }
                        }
                        zip.readEntry();
                    });
                    stream.resume();
                });
            });
            zip.readEntry();
        });
    });
}
