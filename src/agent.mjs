// Grounded decision-support tools. No scheduling or booking integration.
import {compare} from './valueEngine.mjs';
export const preferenceLabels={time:'أقل وقت وصول تقديري',distance:'أقرب منشأة',report:'أسرع تقرير تقديري',reward:'أعلى نقاط',copay:'أقل مبلغ عليك'};
const norm=s=>String(s??'').normalize('NFKC').replace(/[\u064B-\u065F\u0670]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').toLowerCase().trim();
const matchers={time:/اسرع|موعد سريع|اليوم|بكره|غدا|مستعجل|انتظار|fast|soon|today/,distance:/اقرب|قريب|مساف|بعيد|جنب|near|close|distance/,report:/نتيج|تقرير|result|report/,reward:/نقاط|مكاف|رصيد|points|reward/,copay:/ارخص|اقل مبلغ|اقل تكلف|ادفع|تحمل|سعر|فلوس|cheap|cost|copay/};
export function parseIntent(text,offers=[],previous=[]){
 const t=norm(text);
 // Unsupported explicit numeric constraints must not be silently ignored by the fallback.
 if(/(?:[0-9٠-٩]+\s*(?:كم|كيلو|ساع|دقيق|ريال|km|hour|min|sar))|(?:بعد العصر|قبل الظهر|بعد الظهر|طبيبه|طبيب[ ]انثى)/.test(t))return {action:'unknown',preferences:[],providerIndex:-1};
 let preferences=Object.entries(matchers).filter(([,re])=>re.test(t)).sort((a,b)=>t.search(a[1])-t.search(b[1])).map(([p])=>p);
 if(preferences.includes('report')&&preferences.includes('time')&&!/موعد|اليوم|بكره|غدا|انتظار|appointment/.test(t))preferences=preferences.filter(p=>p!=='time');
 if(/لا يهمني|ما يهمني|مو مهم|غير مهم|مو ضروري/.test(t))return {action:'unknown',preferences:[],providerIndex:-1};
 const provider=offers.find(o=>norm(o.provider.nameAr).length>2&&t.includes(norm(o.provider.nameAr)))??null;
 const bookingRequest=/احجز|حجز|ابغ[اي] موعد|ابي موعد|book|reserve/.test(t)&&!/لا تحجز|الغ|cancel|don.t book|not book/.test(t);
 const noBooking=/لا تحجز|الغ|cancel|don.t book|not book/.test(t);
 const clinical=/تشخيص|علاج|دواء|جرعه|اعراض|الم شديد|الم صدر|طارئ|طوارئ|diagnos|symptom|emergency|medication/.test(t);
 let action=clinical?'medical':noBooking?'keep':bookingRequest?'unsupported':/كل الخيارات|اعرض|قارن|مقارن|compare|all options/.test(t)?'compare':/تفاصيل|ليش|لماذا|اشرح|مواصفات|تقييم|كم سعر|كم نقط|why|details/.test(t)?'details':preferences.length||provider?'recommend':/افضل|انسب|best|recommend/.test(t)?'compare':'unknown';
 if(action==='details'&&!preferences.length)preferences=previous;
 return {action,preferences,providerIndex:provider?offers.indexOf(provider):-1};
}
export function availableOffers(data,order,context){
 const result=compare(data,order.serviceId,'distance',{...context,order});
 return {...result,offers:result.results};
}
// Order selected priorities explicitly; no composite score or quality ranking.
export function recommend(offers,preferences=[]){
 const prefs=[...new Set(preferences)].filter(p=>Object.hasOwn(preferenceLabels,p));
 if(!prefs.length)return null;
 const get={time:o=>-o.waitHours,distance:o=>-o.provider.distanceKm,report:o=>-o.reportHours,reward:o=>o.rewardPoints,copay:o=>-o.memberCopaySar};
 const complete=offers.filter(o=>prefs.every(p=>Number.isFinite(get[p](o))));
 return [...complete].sort((a,b)=>{for(const p of prefs){const diff=get[p](b)-get[p](a);if(diff)return diff;}return a.id.localeCompare(b.id);})[0]??null;
}
export function validateIntent(value,offers){
 if(!value||!['recommend','details','compare','unsupported','keep','medical','unknown'].includes(value.action)||!Array.isArray(value.preferences)||!value.preferences.every(p=>Object.hasOwn(preferenceLabels,p))||!Number.isInteger(value.providerIndex)||value.providerIndex< -1||value.providerIndex>=offers.length)return null;
 return {...value,preferences:[...new Set(value.preferences)]};
}
export function agentStep({intent,offers,previousPreferences=[],previousOfferId=null}){
 const safe=validateIntent(intent,offers)??{action:'unknown',preferences:[],providerIndex:-1};
 const prefs=safe.preferences.length?safe.preferences:previousPreferences.length?previousPreferences:[];
 if(safe.action==='unsupported')return {kind:'unsupported',preferences:prefs,offer:null};
 if(safe.action==='medical')return {kind:'medical',preferences:prefs,offer:null};
 if(safe.action==='keep')return {kind:'keep',preferences:prefs,offer:null};
 if(safe.action==='unknown')return {kind:'unknown',preferences:prefs,offer:null};
 if(safe.action==='compare')return {kind:'compare',preferences:prefs,offer:null};
 const named=offers[safe.providerIndex];
 const prior=offers.find(o=>o.id===previousOfferId);
 const offer=named??(safe.action==='details'&&!safe.preferences.length?prior:null)??recommend(offers,prefs);
 return {kind:offer?safe.action:prefs.length?'none':'unknown',preferences:prefs,offer};
}

export function mergeSelected(intent,selected=[]){
 if(!intent||intent.action!=='recommend')return intent;
 return {...intent,preferences:[...new Set([...selected,...intent.preferences])].filter(p=>Object.hasOwn(preferenceLabels,p))};
}
