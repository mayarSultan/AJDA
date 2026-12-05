// Demo policy: value at redemption; the maximum tier is reserved at issuance.
export const POINTS_PER_SAR=10;
export const TIER_HALALAS={Silver:10,Gold:12,Platinum:15};
export const levelFor=lifetime=>lifetime>=3000?'Platinum':lifetime>=1000?'Gold':'Silver';
export function pointsValue(points,tier){if(!Number.isSafeInteger(points)||points<0||!Object.hasOwn(TIER_HALALAS,tier))throw Error('Invalid points or tier');return points*TIER_HALALAS[tier]/100;}
export const maxRewardCost=points=>pointsValue(points,'Platinum');
export function spendPoints(balance,amount){if(!Number.isSafeInteger(balance)||balance<0||!Number.isSafeInteger(amount)||amount<=0||amount>balance)throw Error('Invalid points');return balance-amount;}
export function walletTransaction({balance,lifetime,amount,action,recipient='',partner=''}){if(!['redeem','gift','donate'].includes(action))throw Error('Invalid action');if(action==='gift'&&!recipient.trim())throw Error('Missing recipient');if(action==='redeem'&&!partner.trim())throw Error('Missing partner');const remaining=spendPoints(balance,amount),tier=levelFor(lifetime);return {remaining,lifetime,amount,action,tier,valueSar:pointsValue(amount,tier),remainingValueSar:pointsValue(remaining,tier)};}
