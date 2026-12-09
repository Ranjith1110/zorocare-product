import { Router } from 'express';
import writeXlsx from 'write-excel-file/node';
import pool from '../config/db.js';
import { choice, download, endpoint, limited, respond, scopedAdminId } from './core.js';
import type { CareRequest } from './core.js';
import { orderFilters } from './orders.js';
import { documentTable, makePdf } from './pdf.js';

type Group={label:string; count:number};
type Report={ totals:Record<string,number|string>; trend:Group[]; statuses:Group[]; stores:Group[]; locations:Group[];
    categories:Group[]; medicines:Group[]; sources:Group[] };

async function analytics(req:CareRequest):Promise<Report> {
    const f=orderFilters(req);
    const {rows}=await pool.query(`WITH matched AS (
        SELECT o.*,s.name AS store_name,s.city FROM care_orders o JOIN care_stores s ON s.id=o.store_id
        WHERE ($1::integer IS NULL OR s.operator_id=$1)`+f.conditions+`
    ), lines AS (
        SELECT i.* FROM care_order_items i JOIN matched o ON o.id=i.order_id
    ), totals AS (
        SELECT count(*)::integer AS orders,count(DISTINCT user_id)::integer AS customers,
            (SELECT count(*)::integer FROM lines) AS line_items,(SELECT COALESCE(sum(quantity),0)::text FROM lines) AS units,
            COALESCE(sum(total),0)::text AS order_value,COALESCE(round(avg(total)),0)::text AS average_value,
            count(*) FILTER(WHERE status='pending')::integer AS pending,
            count(*) FILTER(WHERE status='delivered')::integer AS delivered,
            count(*) FILTER(WHERE status='cancelled')::integer AS cancelled
        FROM matched
    ), trend AS (SELECT created_at::date::text AS label,count(*)::integer AS count FROM matched GROUP BY created_at::date),
    statuses AS (SELECT status AS label,count(*)::integer AS count FROM matched GROUP BY status),
    stores AS (SELECT store_name || ' (' || store_id || ')' AS label,count(*)::integer AS count FROM matched GROUP BY store_id, store_name),
    locations AS (SELECT concat_ws(' ',city,pin) AS label,count(*)::integer AS count FROM matched GROUP BY city,pin),
    categories AS (SELECT category AS label,count(DISTINCT order_id)::integer AS count FROM lines GROUP BY category),
    medicines AS (SELECT medicine_name || ' ' || strength AS label,sum(quantity)::integer AS count FROM lines GROUP BY medicine_name,strength),
    sources AS (SELECT source AS label,count(*)::integer AS count FROM matched GROUP BY source)
    SELECT to_jsonb(totals) AS totals,
        COALESCE((SELECT jsonb_agg(trend ORDER BY label) FROM trend),'[]') AS trend,
        COALESCE((SELECT jsonb_agg(statuses ORDER BY label) FROM statuses),'[]') AS statuses,
        COALESCE((SELECT jsonb_agg(stores ORDER BY count DESC,label) FROM stores),'[]') AS stores,
        COALESCE((SELECT jsonb_agg(locations ORDER BY count DESC,label) FROM locations),'[]') AS locations,
        COALESCE((SELECT jsonb_agg(categories ORDER BY count DESC,label) FROM categories),'[]') AS categories,
        COALESCE((SELECT jsonb_agg(medicines ORDER BY count DESC,label) FROM medicines),'[]') AS medicines,
        COALESCE((SELECT jsonb_agg(sources ORDER BY count DESC,label) FROM sources),'[]') AS sources
    FROM totals`,[scopedAdminId(req.user),...f.values]);
    return rows[0];
}

export const reports=Router();
reports.get('/',endpoint(async(req,res)=>respond(res,await analytics(req))));
reports.get('/export/:format',limited(10,60000),endpoint(async(req,res)=>{
    const format=choice(req.params.format,['xlsx','pdf'],'Format');
    const report=await analytics(req);
    const totals=Object.entries(report.totals).map(([key,value])=>[
        key.endsWith('_value')?key.replaceAll('_',' ')+' (INR)':key.replaceAll('_',' '),
        key.endsWith('_value')?(Number(value)/100).toFixed(2):String(value),
    ]);
    const groups={ 'Order trend':report.trend,'Statuses':report.statuses,'Medical stores':report.stores,
        'Locations':report.locations,'Medicine categories':report.categories,'Medicine units':report.medicines,'Order sources':report.sources };
    if(format==='xlsx'){
        const data=await writeXlsx([
            { sheet:'Summary', data:[['Metric','Value'],...totals]},
            ...Object.entries(groups).map(([sheet,items])=>({sheet,data:[['Name','Count'],...items.map(item=>[item.label,item.count])]})),
        ]).toBuffer();
        download(res,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','ZoroCare-medicine-orders.xlsx',data);
        return;
    }
    const data=await makePdf('Medicine order report',doc=>{
        doc.fontSize(10).text('Order values in INR. Payment settlement is not a report metric.').moveDown();
        documentTable(doc,['Metric','Value'],totals,[350,157]);
        for(const [label,items] of Object.entries(groups)) {
            if(doc.y>700) doc.addPage();
            doc.fontSize(13).text(label).moveDown(.4);
            documentTable(doc,['Name','Count'],items.map(item=>[item.label,String(item.count)]),[350,157]);
        }
    });
    download(res,'application/pdf','ZoroCare-medicine-orders.pdf',data);
}));
