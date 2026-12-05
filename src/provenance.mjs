// Public market observations are strictly separated from eligible synthetic insurance offers.
export function publicReferences(dataset,serviceId,sort='source'){
 const rows=dataset.records.filter(r=>r.sourceType==='public_published'&&r.serviceIds.includes(serviceId));
 const metric=sort==='cash'?'cashPriceSar':sort==='report'?'reportHours':null;
 return metric?[...rows].sort((a,b)=>(a[metric]??Infinity)-(b[metric]??Infinity)):rows;
}
// Date-only example: actual elapsed days, not booking availability or wait alone.
// Only matched, completed, non-urgent line items with usable dates enter the estimate.
export function accessDays(rows){
 const seen=new Set(),days=[];
 for(const r of rows){if(!r.id||seen.has(r.id)||r.status!=='completed'||r.nonUrgent!==true||r.matched!==true)continue;
 const a=Date.parse(r.approvedDate),b=Date.parse(r.servicedDate);if(!Number.isFinite(a)||!Number.isFinite(b)||b<a)continue;
 seen.add(r.id);days.push((b-a)/86400000);}
 return {count:days.length,meanDays:days.length?days.reduce((s,x)=>s+x,0)/days.length:null};
}
