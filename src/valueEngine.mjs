// All coverage rules, prices and claims are synthetic in this MVP.
import {POINTS_PER_SAR,maxRewardCost} from './loyalty.mjs';
export {POINTS_PER_SAR} from './loyalty.mjs';
export function compare(data,serviceId,priority='distance',context={}){
 const {insuranceClass='VIP',includeNew=false,order=null,region='الرياض'}=context;
 const service=data.services.find(s=>s.id===serviceId);if(!service)throw Error('Unknown service');
 const provider=id=>data.providers.find(p=>p.id===id);
 const offers=data.offers.filter(o=>o.serviceId===serviceId&&provider(o.providerId)?.region===region&&(includeNew||o.release!=='alert'));
 const reasons=o=>[...(o.inNetwork===true&&provider(o.providerId)?.insuranceClasses?.includes(insuranceClass)&&o.insuranceClasses?.includes(insuranceClass)?[]:['خارج شبكة الوثيقة']),...(o.covered===true?[]:['التغطية غير مؤكدة']),...(o.clinicalMatch===true?[]:['الملاءمة غير مؤكدة']),...(provider(o.providerId)?.accreditationDemo===true?[]:['الاعتماد غير مؤكد']),...(Number.isFinite(o.insurerPaidSar)&&o.insurerPaidSar>=0&&Number.isFinite(o.memberCopaySar)&&o.memberCopaySar>=0?[]:['التكلفة غير مؤكدة']),...(order&&(!order.nonUrgent||!order.transferAllowed)&&o.providerId!==order.originalProviderId?['لا يسمح بتغيير المنشأة']:[]),...(order&&o.waitHours>order.latestSafeHours?['تقدير الانتظار التجريبي يتجاوز المدة المحددة']:[])];
 const eligible=offers.filter(o=>!reasons(o).length),baseline=eligible.find(o=>o.providerId===(order?.originalProviderId||service.referenceProviderId));
 const results=eligible.map(o=>{const p=provider(o.providerId);const gap=baseline?baseline.insurerPaidSar-o.insurerPaidSar:null;const proposed=gap>0&&o.memberCopaySar<=baseline.memberCopaySar?(service.rewardTiers.find(t=>gap>=t.minGapSar)?.rewardSar??0):0;const rewardPoints=proposed>0&&gap-maxRewardCost(proposed*POINTS_PER_SAR)-service.platformFeeSar>0?proposed*POINTS_PER_SAR:0;const reward=maxRewardCost(rewardPoints);const fee=reward>0?service.platformFeeSar:0;
 return {...o,provider:p,grossDifferenceSar:gap,rewardSar:reward,rewardPoints,feeSar:fee,potentialNetDifferenceSar:gap===null?null:gap-reward-fee};});
 results.sort((a,b)=>priority==='distance'?a.provider.distanceKm-b.provider.distanceKm:priority==='time'?a.waitHours-b.waitHours:priority==='report'?a.reportHours-b.reportHours:priority==='reward'?b.rewardPoints-a.rewardPoints:priority==='copay'?a.memberCopaySar-b.memberCopaySar:priority==='cost'?a.insurerPaidSar-b.insurerPaidSar:a.provider.distanceKm-b.provider.distanceKm);
 return {service,baselineProviderId:baseline?.providerId??null,referenceInsurerPaidSar:baseline?.insurerPaidSar??null,results,excluded:offers.filter(o=>reasons(o).length).map(o=>({providerId:o.providerId,reasons:reasons(o)}))};
}
export function savingsAlert(previous,current,order,selectedOffer=null){
 if(!order.nonUrgent||!order.transferAllowed)return null;
 const bestCost=Math.min(...previous.map(o=>o.insurerPaidSar)),bestWait=Math.min(...previous.map(o=>o.waitHours));
 return current.filter(o=>!previous.some(p=>p.id===o.id)&&o.waitHours<=order.latestSafeHours&&(!selectedOffer||o.waitHours<=selectedOffer.waitHours)&& (o.insurerPaidSar<bestCost||o.waitHours<bestWait)).sort((a,b)=>a.insurerPaidSar-b.insurerPaidSar||a.waitHours-b.waitHours)[0]??null;
}
export function impact({volume,baselineLowShare,afterLowShare,priceGapSar,rewardSar,feeSar,fixedCostSar}){
 if(!Number.isInteger(volume)||volume<0||![baselineLowShare,afterLowShare].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||![priceGapSar,rewardSar,feeSar,fixedCostSar].every(v=>Number.isFinite(v)&&v>=0))throw Error('Invalid inputs');
 const rewarded=volume*afterLowShare,gross=volume*(afterLowShare-baselineLowShare)*priceGapSar,programCost=rewarded*(rewardSar+feeSar)+fixedCostSar;return {grossSavingsSar:gross,programCostSar:programCost,netSavingsSar:gross-programCost,roi:programCost?(gross-programCost)/programCost:null};
}
export function intelligence(data,claims,share=.2){
 return data.services.flatMap(service=>[...new Set(claims.filter(c=>c.serviceId===service.id).map(c=>`${c.region}|${c.insuranceClass}`))].map(key=>{const [region,insuranceClass]=key.split('|');const rows=claims.filter(c=>c.serviceId===service.id&&c.region===region&&c.insuranceClass===insuranceClass);const options=compare(data,service.id,'cost',{insuranceClass,region}).results;if(!options.length)return null;const low=options[0];let count=0,gross=0,net=0;for(const c of rows){if(!options.some(o=>o.providerId===c.providerId)||c.paidSar<=low.insurerPaidSar)continue;const gap=c.paidSar-low.insurerPaidSar;const proposed=service.rewardTiers.find(t=>gap>=t.minGapSar)?.rewardSar??0;const reserved=maxRewardCost(proposed*POINTS_PER_SAR);const reward=reserved>0&&gap-reserved-service.platformFeeSar>0?reserved:0;const fee=reward?service.platformFeeSar:0;if(gap-reward-fee<=0)continue;count+=c.count;gross+=c.count*gap;net+=c.count*(gap-reward-fee);}return {service:service.nameAr,region,insuranceClass,volume:rows.reduce((s,c)=>s+c.count,0),count,low:low.provider.nameAr,lowCost:low.insurerPaidSar,highCost:Math.max(...rows.map(c=>c.paidSar)),gross:Math.round(gross*share),net:Math.round(net*share)};}).filter(Boolean)).sort((a,b)=>b.net-a.net);
}
