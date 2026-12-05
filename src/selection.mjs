// Local demo selection only. No appointment, referral transfer, or external confirmation.
export function recordChoice(offer,order,insuranceClass,eligible){
 const verified=eligible.find(o=>o.id===offer?.id&&o.serviceId===order.serviceId);
 if(!verified)throw Error('Ineligible choice');
 return {id:`SEL-${order.id}`,orderId:order.id,offerId:verified.id,insuranceClass,release:verified.release??'initial',rewardPoints:verified.rewardPoints};
}
export function settleChoice(selection,order,eligible,settled={}){
 if(!selection||selection.orderId!==order.id||Object.hasOwn(settled,order.id))return null;
 const offer=eligible.find(o=>o.id===selection.offerId&&o.serviceId===order.serviceId);
 if(!offer||offer.rewardPoints!==selection.rewardPoints)return null;
 return {...selection,simulatedVerifiedClaim:true};
}
