import React, {useState,useEffect,useRef} from 'react';
import {parseIntent,agentStep,preferenceLabels,validateIntent,mergeSelected} from './agent.mjs';
import {pointsValue,levelFor} from './loyalty.mjs';
const sar=n=>`${Number(n).toLocaleString('en-US',{maximumFractionDigits:2})} ر.س`;
const number=n=>Number(n).toLocaleString('en-US');
export const initialAgent=()=>({messages:[],preferences:[],offerId:null});
const endpoint=import.meta.env?.VITE_AJDA_AGENT_URL;
export default function AgentPanel({offers,order,service,insuranceClass,lifetime,session,setSession,onCompare,onSelect,completed,reviews}){
 const [text,setText]=useState(''),[busy,setBusy]=useState(false),[selected,setSelected]=useState([]),[mode,setMode]=useState('');
 const abort=useRef(null),mounted=useRef(true);useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;abort.current?.abort();}},[]);
  async function send(raw,forced=null){
  const q=raw.trim()||selected.map(p=>preferenceLabels[p]).join('، ');if(!q||busy||completed)return;
  if(!raw.trim()&&selected.length)forced={action:'recommend',preferences:selected,providerIndex:-1};
  let intent=forced??parseIntent(q,offers,session.preferences);setMode(forced?'criteria':'local');
  // Optional LLM interprets language only. All facts and actions remain local and validated.
  if(endpoint&&!forced&&intent.action!=='medical'&&intent.action!=='keep'&&intent.action!=='unsupported'){
   setBusy(true);const controller=new AbortController();abort.current=controller;
   const timeout=setTimeout(()=>controller.abort(),24000);
   try{const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:q,providers:offers.map(o=>o.provider.nameAr),previousPreferences:session.preferences}),signal:controller.signal});if(res.ok){const parsed=validateIntent(await res.json(),offers);if(parsed){intent=parsed;setMode('ai');}}}catch{}finally{clearTimeout(timeout);if(mounted.current)setBusy(false);}
   if(!mounted.current||abort.current!==controller)return;
  }
  intent=mergeSelected(intent,selected);
  if(selected.length&&intent.action==='unknown'&&!raw.trim())intent={action:'recommend',preferences:selected,providerIndex:-1};
  const out=agentStep({intent,offers,previousPreferences:session.preferences,previousOfferId:session.offerId});
  let reply='';const o=out.offer;
  if(out.kind==='medical')reply='أقدر أساعدك في تنسيق الخدمة التي طلبها طبيبك، وليس في التشخيص أو تغيير العلاج. إذا كانت الحالة طارئة تواصل مع الطوارئ فورًا.';
  else if(out.kind==='keep')reply='أكيد، لن أغير اختيارك الحالي.';
  else if(out.kind==='unsupported')reply='أجدى يساعدك على المقارنة والاختيار فقط. تواصل مباشرة مع المنشأة لتنسيق الموعد والتحقق من توفر الخدمة.';
  else if(out.kind==='unknown')reply='ما قدرت أتحقق من كل شروط طلبك. تقدر تحدد الأولويات المتاحة هنا: الانتظار التقديري، القرب، وقت التقرير التقديري، النقاط، أو المبلغ عليك.';
  else if(out.kind==='compare')reply=`عندك ${offers.length} خيارات مطابقة لطلبك وشبكة ${insuranceClass}. تقدر تقارن بينها وتختار بنفسك.`;
  else if(out.kind==='none'||out.kind==='stale')reply='ما لقيت خيارًا متاحًا يطابق الطلب الآن. خلّنا نراجع الخيارات الحالية بدون تغيير اختيارك.';
  else if(o){const rv=reviews[o.id];const reasons=out.preferences.map(p=>preferenceLabels[p]).join(' ثم ');const rating=rv?` · تقييم تجريبي ${rv.rating.toFixed(1)}/5`:'';
   reply=`${out.kind==='details'?'هذه تفاصيل':'أقترح لك'} ${o.provider.nameAr}${out.kind==='recommend'&&reasons?` حسب ترتيب أولوياتك: ${reasons}`:''}. تقدير وقت الوصول للخدمة ${o.waitHours} ساعة، المسافة ${o.provider.distanceKm} كم، والتقرير ${o.reportHours} ساعة. المبلغ عليك ${sar(o.memberCopaySar)}${rating}. نقاطك ${number(o.rewardPoints)} نقطة (${sar(pointsValue(o.rewardPoints,levelFor(lifetime+o.rewardPoints)))} عند إضافتها). ${o.tradeoffAr||''} كل القيم لهذه المنشأة الافتراضية تجريبية، وليست بيانات مواعيد حية. المراجع العامة المنشورة متاحة في صفحة المقارنة. تأكد من المنشأة مباشرة. تقدر تختار المنشأة أو تعرض البدائل.`;}

  setSession(s=>({...s,preferences:out.preferences,offerId:o?.id??(out.kind==='stale'?null:s.offerId),messages:[...s.messages,{role:'user',text:q},{role:'agent',text:reply,kind:out.kind,offerId:o?.id??null}]}));setText('');setSelected([]);
 }
 const last=session.messages.at(-1),target=offers.find(o=>o.id===last?.offerId);
 return <section className="agent-panel" aria-label="مساعد أجدى"><div className="agent-head"><span className="agent-symbol" aria-hidden="true">✦</span><div className="grow"><b>مساعد أجدى الذكي</b><small>AJDA Agent{mode==='ai'?' · AI متصل':mode==='local'?' · الوضع المحلي':''}</small></div><button className="text-btn" disabled={busy} onClick={()=>{setSession(initialAgent());setSelected([]);setText('');setMode('')}}>محادثة جديدة</button></div><div className="agent-chat" aria-live="polite"><div className="agent-bubble">وصلني طلبك: {service.nameAr}. لقيت {offers.length} خيارات ضمن فئة {insuranceClass}. اكتب وش يهمك، أو حدد أكثر من أولوية بالترتيب الذي يناسبك. البيانات تجريبية؛ لا ترسل معلومات شخصية أو صحية.</div>{session.messages.map((m,i)=><div className={`agent-bubble ${m.role==='user'?'agent-user':''}`} key={i}>{m.text}</div>)}{busy&&<div className="agent-bubble">أراجع طلبك…</div>}</div>{!completed&&<><div className="agent-chips">{Object.entries(preferenceLabels).map(([id,label])=><button type="button" className={`agent-chip ${selected.includes(id)?'selected':''}`} aria-pressed={selected.includes(id)} disabled={busy} key={id} onClick={()=>setSelected(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id])}>{selected.includes(id)?`${selected.indexOf(id)+1}. `:''}{label}</button>)}</div>{target&&['recommend','details'].includes(last.kind)&&<div className="agent-next"><b>{target.provider.nameAr}</b><span>وقت وصول تقديري (تجريبي) {target.waitHours} ساعة · {number(target.rewardPoints)} نقطة</span><div className="row wrap"><button className="primary" disabled={busy} onClick={()=>onSelect(target)}>اختيار المنشأة</button><button className="outline" disabled={busy} onClick={()=>onCompare(session.preferences,target.id)}>عرض كل الخيارات</button></div></div>}{last?.kind==='compare'&&<button className="outline wide" onClick={()=>onCompare(session.preferences,null)}>عرض الخيارات</button>}<form className="agent-input" onSubmit={e=>{e.preventDefault();send(text)}}><textarea rows={3} aria-label="رسالتك لمساعد أجدى" value={text} maxLength={350} disabled={busy} onChange={e=>setText(e.target.value)} placeholder="مثلاً: أبي مركز قريب ونتيجة سريعة ونقاط أكثر"/><button type="submit" className="primary" disabled={busy||(!text.trim()&&!selected.length)}>ابحث لي</button></form></>}</section>;
}
