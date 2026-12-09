export const options=(labels:readonly string[])=>labels.map(value=>({value,label:human(value)}));
export const human=(status:string)=>status.replaceAll('_',' ').replace(/^\w/,letter=>letter.toUpperCase());

export const orderStatuses=['pending','confirmed','processing','ready','out_for_delivery','delivered','cancelled'];
