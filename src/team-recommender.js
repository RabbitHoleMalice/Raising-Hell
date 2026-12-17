(function(){
"use strict";
// SOURCE / CREATOR: jⒶ883rw0c%7C<
// Read-only purpose-based recommendations for documented four-slot daemon builds.
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const CATS=["Hit","Weaken","Guard","Heal","Wall","Boost","Control"];
const TYPES=["Ghost","Rot","Leo","Pyre","Frost","Swarm","Bastion","Jolt","Darkwall","Custodian"];
const ALIASES={Jolt:["Jolt","Volt"],Darkwall:["Darkwall","Blackwall"]};
const GOALS=[
 ["assault","Offensive assault / high damage","Strong Offense,Execution / Finisher,Momentum / Buff Stack,Tempo / Initiative","Hit:5,Boost:3,Weaken:2","highDamage:5,finisher:4,forceBuff:2,guardPierce:3"],
 ["stealth","Stealth / infiltration / evasion","Stealth,Tempo / Initiative,Lockdown / Containment,Hybrid / Adaptive","Control:4,Weaken:3,Boost:3","vanish:8,returnDeck:6,firstAction:4,moveLock:3"],
 ["hold","Defensive hold / team protection","Protection,Strong Defense,Counterstrike,Healing & Buffs","Guard:5,Heal:4,Wall:3,Control:2","guard:4,reflect:4,invulnerable:6,recovery:3"],
 ["contain","Control / anti-runner containment","Lockdown / Containment,Control & Debuffs,Stealth,Execution / Finisher","Control:5,Weaken:4,Wall:3","swapLock:6,jackoutLock:7,moveLock:6,throwDeck:5"],
 ["blackwall","Blackwall breach / wall pressure","Blackwall Breach,Firewall Assault,Lockdown / Containment,Protection","Wall:6,Control:3,Guard:2,Boost:2","wallDamage:9,jackoutLock:5,firewallAsForce:4"],
 ["sustain","Long engagement / attrition","Attrition / Leech,Healing & Buffs,Strong Defense,Counterstrike","Heal:5,Guard:4,Weaken:3","recovery:5,lifeSteal:7,cleanse:4,reflect:3"],
 ["relay","Team buffs / daemon handoff","Relay / Handoff,Healing & Buffs,Momentum / Buff Stack,Hybrid / Adaptive","Boost:6,Heal:3,Guard:2","buffRelay:10,selfBuff:6,recovery:2"],
 ["status","Conditions / debuff warfare","Condition Warfare,Control & Debuffs,Lockdown / Containment,Execution / Finisher","Weaken:5,Control:4,Hit:3","conditionApply:7,conditionPayoff:8,debuffPayoff:6,targetDebuff:4"],
 ["tempo","Speed / initiative","Tempo / Initiative,Stealth,Strong Offense,Hybrid / Adaptive","Boost:5,Hit:3,Weaken:3","clockBuff:7,clockDebuff:6,fasterScaling:9,firstAction:5"],
 ["finish","Execution / finisher squad","Execution / Finisher,Strong Offense,Condition Warfare,Lockdown / Containment","Hit:5,Weaken:4,Control:3","finisher:8,percentFinisher:7,firewallDebuff:4,highDamage:4"],
 ["counter","Counterattack / retaliation","Counterstrike,Strong Defense,Protection,Attrition / Leech","Guard:5,Hit:4,Heal:3","reflect:7,reactiveGuard:6,retaliation:6,invulnerable:4"],
 ["balanced","Balanced / adaptive team","Hybrid / Adaptive,Strong Defense,Control & Debuffs,Healing & Buffs,Strong Offense","Hit:3,Weaken:3,Guard:3,Heal:3,Wall:3,Boost:3,Control:3","directDamage:2,guard:2,recovery:2,swapLock:2"]
];
function mapWeights(s){const o={};for(const x of s.split(",")){const parts=x.split(":");if(parts.length===2)o[parts[0]]=Number(parts[1]);}return o;}
const PURPOSES=GOALS.map(([id,label,docs,cats,traits])=>({id,label,docs:docs.split(","),cats:mapWeights(cats),traits:mapWeights(traits)}));
let current=null,requestId=0;
function data(){return window.RaisingHellApp?.getData?.()||{};}
function profiles(d){return (d.buildProfiles||[]).filter(p=>p&&p.name);}
function purpose(id){return PURPOSES.find(x=>x.id===id);}
function catalogue(d,name){
 const choices=ALIASES[name]||[name];
 return (d.powers||[]).filter(p=>p.power_name&&choices.some(n=>n.toLowerCase()===String(p.daemon_name).toLowerCase()));
}
function tags(p){return window.RHPowerAnalysis?.tags?.(p)||new Set();}
function scorePower(p,doc,profile,primary,secondary,additional){
 let score=Number(profile?.weights?.[p.category]||0)*1.5+
   Number(primary.cats[p.category]||0)+Number(secondary?.cats?.[p.category]||0)*.45+
   Number(additional?.cats?.[p.category]||0)*.30;
 score+=(window.RHPowerAnalysis?.traitScore?.(p,doc)||0)*.6;
 const t=tags(p);
 for(const [tag,value] of Object.entries(primary.traits))if(t.has(tag))score+=value*1.5;
 for(const [tag,value] of Object.entries(secondary?.traits||{}))if(t.has(tag))score+=value*.65;
 for(const [tag,value] of Object.entries(additional?.traits||{}))if(t.has(tag))score+=value*.4;
 return score;
}
function estimate(pool,doc,profile,primary,secondary,additional){
 const active=[],usedLevels=new Set();
 for(let slot=0;slot<4;slot++){
   let selected=null,best=-Infinity;
   for(const p of pool){
     if(usedLevels.has(Number(p.level)))continue;
     let grade=scorePower(p,doc,profile,primary,secondary,additional);
     if(window.RHPowerAnalysis){
       const combos=active.flatMap(q=>window.RHPowerAnalysis.combinations(p,q,{sameDaemon:true}));
       if(combos.length)grade+=Math.min(9,Math.max(...combos.map(c=>c.weight)));
     }
     grade-=active.filter(x=>x.category===p.category).length*1.1;
     if(grade>best){best=grade;selected=p;}
   }
   if(!selected)break;
   active.push(selected);usedLevels.add(Number(selected.level));
 }
 const vec=Object.fromEntries(CATS.map(c=>[c,active.filter(p=>p.category===c).length/Math.max(1,active.length)]));
 const support=window.RHPowerAnalysis?.pathSupport?.(pool,doc)||{supported:true,reason:""};
 const allTags=new Set(active.flatMap(p=>[...tags(p)]));
 const coverage=Object.entries(primary.traits).reduce((n,[tag,weight])=>n+(allTags.has(tag)?weight:0),0);
 const secondaryCoverage=Object.entries(secondary?.traits||{}).reduce((n,[tag,weight])=>n+(allTags.has(tag)?weight:0),0);
 const additionalCoverage=Object.entries(additional?.traits||{}).reduce((n,[tag,weight])=>n+(allTags.has(tag)?weight:0),0);
 const fit=active.reduce((n,p)=>n+scorePower(p,doc,profile,primary,secondary,additional),0)/Math.max(1,active.length)+
    coverage*1.7+secondaryCoverage*.6+additionalCoverage*.38+(support.supported?8:-24);
 return {active,vec,fit,support};
}
function availableDocs(ps,primary,secondary,additional){
 const names=new Set(ps.map(p=>p.name));
 return [...new Set([...primary.docs,...(secondary?.docs||[]),...(additional?.docs||[]),"Hybrid / Adaptive","Healing & Buffs","Strong Defense"])]
 .filter(n=>names.has(n)).slice(0,12);
}
function options(d,primary,secondary,additional){
 const ps=profiles(d),docs=availableDocs(ps,primary,secondary,additional);
 const options=[];
 for(const name of TYPES){
   const pool=catalogue(d,name);
   if(!pool.length)continue;
   for(const doctrine of docs){
     const profile=ps.find(p=>p.name===doctrine);
     if(!profile)continue;
     const v=estimate(pool,doctrine,profile,primary,secondary,additional);
     options.push({name,actual:pool[0].daemon_name,doctrine,requested:false,
       pool,active:v.active,vec:v.vec,fit:v.fit,support:v.support});
   }
 }
 options.sort((a,b)=>b.fit-a.fit);
 const distinct=new Map();
 for(const item of options)if(!distinct.has(item.name))distinct.set(item.name,item);
 const shortlist=[...distinct.values()],seen=new Set(shortlist.map(x=>x.name+"|"+x.doctrine));
 for(const item of options){
   if(shortlist.length>=16)break;
   const key=item.name+"|"+item.doctrine;
   if(!seen.has(key)){seen.add(key);shortlist.push(item);}
 }
 return shortlist.sort((a,b)=>b.fit-a.fit).slice(0,14);
}
function pairFit(a,b,cache){
 const key=[a.name+"|"+a.doctrine,b.name+"|"+b.doctrine].sort().join("::");
 if(cache.has(key))return cache.get(key);
 let combo=0;
 if(window.RHPowerAnalysis){
   const found=[];
   for(const p of a.active)for(const q of b.active)found.push(...window.RHPowerAnalysis.combinations(p,q,{sameDaemon:false}));
   found.sort((x,y)=>y.weight-x.weight);
   combo=found.slice(0,3).reduce((n,x)=>n+x.weight,0)*.55;
 }
 const shared=CATS.reduce((n,c)=>n+Math.min(a.vec[c]||0,b.vec[c]||0),0);
 const result=Math.min(16,combo)+4*(1-shared);
 cache.set(key,result);return result;
}
function rank(members,primary,secondary,additional,cache){
 const [a,b,c]=members;
 let n=members.reduce((x,m)=>x+m.fit,0)+pairFit(a,b,cache)+pairFit(a,c,cache)+pairFit(b,c,cache);
 const present=new Set(members.flatMap(m=>Object.keys(m.vec).filter(cat=>m.vec[cat]>0)));
 n+=present.size*1.5;
 if(primary.id==="balanced")n+=present.size*1.1;
 if(new Set(members.map(x=>x.doctrine)).size===3)n+=3;
 if(secondary)for(const cat of CATS)n+=Math.max(...members.map(m=>m.vec[cat]))*Number(secondary.cats[cat]||0)*.3;
 if(additional)for(const cat of CATS)n+=Math.max(...members.map(m=>m.vec[cat]))*Number(additional.cats[cat]||0)*.2;
 return n;
}
function suggest(request,provided){
 const d=provided||data(),main=purpose(request.purpose),
   secondary=purpose(request.secondary),additional=purpose(request.additional);
 if(!main)throw Error("Choose a primary team purpose.");
 const chosen=[request.purpose,request.secondary,request.additional].filter(Boolean);
 if(chosen.some(id=>!purpose(id)))throw Error("A selected purpose is unavailable.");
 if(new Set(chosen).size!==chosen.length)
   throw Error("Choose different purposes, or leave an optional purpose blank.");
 // The system now chooses all three doctrines; there are no doctrine inputs.
 const candidates=options(d,main,secondary,additional);
 if(candidates.length<3)throw Error("Insufficient documented daemon data for this mission.");
 let best=null,high=-Infinity;
 const cache=new Map();
 for(const a of candidates)for(const b of candidates){
   if(a.name===b.name)continue;
   for(const c of candidates){
     if(c.name===a.name||c.name===b.name)continue;
     const score=rank([a,b,c],main,secondary,additional,cache);
     if(score>high){high=score;best=[a,b,c];}
   }
 }
 if(!best)throw Error("A team of three distinct documented daemons could not be assembled.");
 return {members:best,purpose:main,secondary,additional,score:high};
}
function getSelections(){
 return {purpose:$("teamPrimaryPurpose").value,secondary:$("teamSecondaryPurpose").value,
  additional:$("teamAdditionalPurpose").value};
}
function comboSuggestions(members){
 if(!window.RHPowerAnalysis)return [];
 const found=[];
 for(let i=0;i<members.length;i++)for(let j=i+1;j<members.length;j++)
 for(const a of members[i].moves)for(const b of members[j].moves){
   for(const combo of window.RHPowerAnalysis.combinations(a,b,{sameDaemon:false})){
     found.push({...combo,from:members[i].moves.some(p=>p.id===combo.first.id)?members[i].name:members[j].name,
       to:members[j].moves.some(p=>p.id===combo.second.id)?members[j].name:members[i].name});
   }
 }
 const unique=new Map();
 for(const combo of found.sort((a,b)=>b.weight-a.weight)){
   const key=combo.id+"|"+combo.first.id+"|"+combo.second.id;
   if(!unique.has(key))unique.set(key,combo);
 }
 return [...unique.values()].slice(0,3);
}
function render(recommendation){
 const output=$("teamSuggestOutput"),members=recommendation.builds;
 const combo=comboSuggestions(members),caveat=members.some(m=>!m.support.supported);
 const cards=members.map((m,i)=>'<article class="team-suggestion-card">'+
   '<div class="team-suggestion-top"><span class="team-suggestion-seal">'+(i+1)+'</span><div><strong>'+esc(m.name)+'</strong>'+
   '<small>'+esc(m.doctrine)+'</small></div><span class="team-suggestion-choice">'+
   (m.requested?"YOUR DOCTRINE":"SUGGESTED DOCTRINE")+'</span></div>'+
   '<div class="team-suggestion-cats">'+esc([...new Set(m.moves.map(p=>p.category).filter(Boolean))].join(" / "))+'</div>'+
   '<div class="team-suggestion-moves">'+m.moves.map(p=>'<span>'+esc(p.power_name)+'</span>').join("")+'</div>'+
   (!m.support.supported?'<p class="team-suggestion-caution">Provisional: '+esc(m.support.reason)+'</p>':'')+
   '</article>').join("");
 const combos=combo.length?'<div class="team-suggestion-combos">'+combo.map(x=>
  '<div><b>'+esc(x.name)+'</b><span>'+esc(x.from)+' · '+esc(x.first.power_name)+
  ' → '+esc(x.to)+' · '+esc(x.second.power_name)+'</span></div>').join("")+'</div>':
  '<p class="muted">Complementary doctrine and move roles were found, but no specific cross-daemon power interaction is documented among these final four-slot builds.</p>';
 output.innerHTML='<div class="team-suggestion-heading"><div><span class="eyebrow">MISSION PROFILE // LINEUP IDENTIFIED</span>'+
  '<h4>RECOMMENDED THREE-DAEMON TEAM</h4><p>'+esc(recommendation.purpose.label)+
  (recommendation.secondary?' + '+esc(recommendation.secondary.label):'')+
  (recommendation.additional?' + '+esc(recommendation.additional.label):'')+
  ' · final four active powers per daemon</p></div><span class="chip">3 DAEMONS</span></div>'+
  '<div class="team-suggestion-cards">'+cards+'</div>'+
  '<div class="team-suggestion-why"><h4>TEAM COMPATIBILITY</h4><p>'+
  (caveat?"Some suggested doctrines have incomplete mechanical support in the available move lists. Those builds are marked provisional.":
  "All three suggested doctrines have documented support in their daemon move catalogs.")+'</p>'+combos+
  '<p class="muted">This is a heuristic lineup, not a guaranteed win rate. Specific combos depend on combat timing, status duration and swapping mechanics.</p></div>'+
  '<div class="team-apply-line"><button type="button" class="primary" id="teamApplyBtn">APPLY TO TEAM ANALYSIS</button>'+
  '<span class="muted">Fills the three selectors above. You can then remove one member to analyze a pair.</span></div>';
 output.classList.remove("hidden");
}
async function onSuggest(){
 const btn=$("teamSuggestBtn"),status=$("teamSuggestStatus"),id=++requestId;
 btn.disabled=true;current=null;$("teamSuggestOutput").classList.add("hidden");
 try{
   const source=data();
   if(!source.powers?.length)throw Error("Power catalog is still loading. Refresh if it does not appear.");
   status.textContent="Comparing mission roles and daemon powers…";
   await new Promise(resolve=>setTimeout(resolve,0));
   const found=suggest(getSelections(),source),builds=[];
   for(let i=0;i<3;i++){
     if(id!==requestId)return;
     const choice=found.members[i];
     status.textContent="Verifying final four-slot loadout "+(i+1)+" of 3…";
     await new Promise(resolve=>setTimeout(resolve,0));
     const plan=window.RHBuild?.plan?.(choice.actual,choice.doctrine);
     builds.push({...choice,moves:(plan?.finalPowers||choice.active).slice(0,4)});
   }
   if(id!==requestId)return;
   current={...found,builds};
   render(current);
   status.textContent="Team proposed. Apply it above for complete synergy analysis.";
 }catch(err){status.textContent="Unable to recommend a team: "+(err.message||String(err));}
 finally{if(id===requestId)btn.disabled=false;}
}
function applyTeam(){
 if(!current)return;
 for(let i=1;i<=3;i++){
  const m=current.builds[i-1],daemon=$("synDaemon"+i),doctrine=$("synDoctrine"+i);
  if(!daemon||!doctrine)return;
  daemon.value=m.name;doctrine.disabled=false;doctrine.value=m.doctrine;
 }
 window.RHSynergy?.refresh?.();
 $("teamSuggestStatus").textContent="Recommended team applied to the existing synergy analysis.";
 $("synergyOutput")?.scrollIntoView?.({behavior:"smooth",block:"start"});
}
function refresh(){
 if(!$("teamPrimaryPurpose"))return;
 const ids=["teamPrimaryPurpose","teamSecondaryPurpose","teamAdditionalPurpose"];
 const before=Object.fromEntries(ids.map(id=>[id,$(id).value]));
 const list=PURPOSES.map(g=>'<option value="'+g.id+'">'+esc(g.label)+'</option>').join("");
 $("teamPrimaryPurpose").innerHTML='<option value="">Choose your mission…</option>'+list;
 $("teamSecondaryPurpose").innerHTML='<option value="">None — primary purpose only</option>'+list;
 $("teamAdditionalPurpose").innerHTML='<option value="">None — no additional purpose</option>'+list;
 for(const id of ids)if(before[id]&&[...$(id).options].some(o=>o.value===before[id]))$(id).value=before[id];
}
function init(){
 if(!$("teamSuggestBtn"))return;
 refresh();
 $("teamSuggestBtn").addEventListener("click",onSuggest);
 $("teamSuggestOutput").addEventListener("click",event=>{
  if(event.target.closest("#teamApplyBtn"))applyTeam();
 });
}
window.RHTeamRecommender={refresh,suggest,purposes:PURPOSES};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
})();