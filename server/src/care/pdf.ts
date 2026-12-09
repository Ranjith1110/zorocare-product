import { existsSync, readFileSync } from 'node:fs';
import PDFDocument from 'pdfkit';

export function makePdf(title: string, render: (doc: PDFKit.PDFDocument) => void): Promise<Buffer> {
    return new Promise((resolve,reject) => {
        const doc = new PDFDocument({ size:'A4',margin:44,bufferPages:true,info:{Title:title,Author:'ZoroCare'} });
        const chunks: Buffer[] = [];
        doc.on('data',(chunk: Buffer)=>chunks.push(chunk));
        doc.on('error',reject);
        doc.on('end',()=>resolve(Buffer.concat(chunks)));
        try {
            const font=process.env.CARE_PDF_FONT;
            if (font) doc.registerFont('Clinical',font);
            doc.font(font?'Clinical':'Helvetica').fontSize(10).fillColor('#241530');
            const logo=process.env.CARE_PDF_LOGO ?? new URL('../../../client/public/logo-stright.png',import.meta.url);
            if(existsSync(logo)) {
                doc.image(readFileSync(logo),44,44,{fit:[112,34]});
                doc.x=44;
                doc.y=90;
            } else doc.fontSize(26).fillColor('#5301ab').text('ZoroCare');
            doc.fontSize(16).fillColor('#241530').text(title).moveDown();
            render(doc);
            const range=doc.bufferedPageRange();
            for (let index=range.start; index<range.start+range.count; index++) {
                doc.switchToPage(index);
                const bottom=doc.page.margins.bottom;
                doc.page.margins.bottom=0;
                doc.fontSize(8).fillColor('#586477').text('ZoroCare  |  '+(index-range.start+1)+' / '+range.count,44,808,{width:507,align:'right',lineBreak:false});
                doc.page.margins.bottom=bottom;
            }
            doc.end();
        } catch (error) {
            doc.end();
            reject(error);
        }
    });
}

export function documentTable(doc: PDFKit.PDFDocument, columns: string[], rows: string[][], widths: number[]) {
    const draw = (cells: string[], header = false) => {
        const x=44;
        const top=doc.y;
        const heights=cells.map((value,i)=>doc.heightOfString(value,{width:widths[i]-10}));
        const height=Math.max(...heights)+10;
        if(header) doc.rect(x,top,widths.reduce((a,b)=>a+b,0),height).fill('#f4effc');
        doc.fillColor('#241530');
        let left=x;
        for (let i=0;i<cells.length;i++) {
            doc.text(cells[i],left+5,top+5,{width:widths[i]-10});
            left+=widths[i];
        }
        doc.moveTo(x,top+height).lineTo(left,top+height).strokeColor('#e2d9ec').stroke();
        doc.x=x;
        doc.y=top+height+1;
    };
    doc.fontSize(9);
    draw(columns,true);
    for (const row of rows) {
        const expected=Math.max(...row.map((value,i)=>doc.heightOfString(value,{width:widths[i]-10})))+14;
        if(doc.y+expected>doc.page.height-55){
            doc.addPage();
            draw(columns,true);
        }
        draw(row);
    }
    doc.moveDown();
}
