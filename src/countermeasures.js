(function(){
"use strict";
// COUNTERMEASURES // PACIFICA THREAT INTELLIGENCE
// SOURCE / CREATOR: jⒶ883rw0c%7C<
// The engine uses read-only documented powers and transparent, non-empirical
// heuristics; it never presents a model score as a verified combat win rate.
const $=id=>document.getElementById(id);
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const TYPES=["Ghost","Rot","Leo","Pyre","Frost","Swarm","Bastion","Jolt","Darkwall","Custodian"];
const ALIASES={Jolt:["Jolt","Volt"],Darkwall:["Darkwall","Blackwall"]};
const CATS=["Hit","Weaken","Guard","Heal","Wall","Boost","Control"];
const MATCHUPS={
 Pyre:{strong:["Frost","Swarm"],weak:["Bastion","Ghost"]},
 Frost:{strong:["Jolt","Leo"],weak:["Pyre","Rot"]},
 Jolt:{strong:["Bastion","Ghost"],weak:["Frost","Swarm"]},
 Bastion:{strong:["Leo","Pyre"],weak:["Jolt","Rot"]},
 Ghost:{strong:["Pyre","Rot"],weak:["Jolt","Swarm"]},
 Swarm:{strong:["Jolt","Ghost"],weak:["Pyre","Leo"]},
 Leo:{strong:["Rot","Swarm"],weak:["Frost","Bastion"]},
 Rot:{strong:["Bastion","Frost"],weak:["Leo","Ghost"]}
};
const STOP=new Set(["the","this","that","they","them","was","were","does","done","doesnt","did","from","with","when","then","like","into","some","able","being","been","their","have","has","had","your","ours","enemy","daemon","power","attack","attacks","looked","looks","look","used","uses","using","used","does","thing","and","for","all","two","one","three","four","there","here","what","where","while","very","that","those","after","before","against","other","about","could","would","around","seemed","might","seems","doing","more","less","took","taking","this","then","next","just","out","get","got","not","can","its","him","her"]);
const SYNONYMS={
 burning:"burn",burned:"burn",burnt:"burn",flames:"burn",fire:"burn",flaming:"burn",
 chilled:"chill",freezes:"chill",frozen:"chill",freezing:"chill",ice:"chill",
 shocked:"shock",shocking:"shock",electric:"shock",lightning:"shock",electrical:"shock",
 corrosion:"corrode",corroded:"corrode",corroding:"corrode",rusted:"corrode",
 disappearing:"vanish",disappeared:"vanish",invisible:"vanish",invisibility:"vanish",
 cloaked:"vanish",cloaking:"vanish",hidden:"vanish",hiding:"vanish",
 shield:"guard",shielded:"guard",block:"guard",blocked:"guard",defensive:"guard",defend:"guard",
 healed:"heal",healing:"heal",recovered:"heal",recovery:"heal",regenerates:"heal",
 buffed:"buff",buffs:"buff",boosted:"buff",boosts:"buff",
 slowed:"slow",slowing:"slow",speed:"clock",faster:"clock",quicker:"clock",
 locked:"lock",locking:"lock",trapped:"lock",stunned:"lock",
 damaged:"damage",damages:"damage",hurts:"damage",hurt:"damage",
 debuffs:"debuff",weakened:"debuff",weakening:"debuff"
};
let current=null,ranked=[],catalogueByType=new Map();
const tagger=p=>window.RHPowerAnalysis?.tags?.(p)||new Set();
function canonical(name){
 const n=String(name||"").trim().toLowerCase();
 return n==="volt"?"Jolt":n==="blackwall"?"Darkwall":TYPES.find(x=>x.toLowerCase()===n)||"";
}
function data(){return window.RaisingHellApp?.getData?.()||{};}
function poolFor(name,source=data()){
 const types=(ALIASES[name]||[name]).map(x=>x.toLowerCase());
 return (source.powers||[]).filter(p=>p.power_name&&types.includes(String(p.daemon_name||"").toLowerCase()));
}
function words(text){
 return [...new Set(String(text||"").toLowerCase().replace(/[^a-z0-9]+/g," ").split(/\s+/)
  .filter(w=>w.length>=3&&!STOP.has(w)).map(w=>SYNONYMS[w]||w)
  .filter(w=>w.length>=3&&!STOP.has(w)))];
}
function indexOfPowers(powers){
 const df=new Map();
 for(const p of powers){
  for(const t of words(p.power_name+" "+(p.abilities||"")))df.set(t,(df.get(t)||0)+1);
 }
 return {df,count:powers.length};
}
function idf(t,index){return Math.log(1+(index.count+1)/(1+(index.df.get(t)||0)));}
function matchPower(text,p,index){
 const query=words(text);
 if(!query.length)return 0;
 const body=new Set(words(p.power_name+" "+(p.abilities||"")));
 const title=new Set(words(p.power_name));
 let sum=0,matched=0,exact=0;
 for(const t of query){
  const weight=idf(t,index);
  sum+=weight;
  if(body.has(t)){
   matched+=weight*(title.has(t)?1.25:1);
   exact++;
  }
 }
 const ratio=matched/Math.max(sum,1);
 const compact=String(text||"").toLowerCase().replace(/\s+/g," ").trim();
 const titleText=String(p.power_name||"").toLowerCase().trim();
 const named=titleText.length>=4&&(compact===titleText||compact.includes(titleText));
 // Favor unique, mechanism-specific overlap over generic "attack" words.
 const total=Math.min(1,named?.96:ratio*.8+(exact>=2?.1:0));
 return Math.max(0,total);
}
function focusCategories(text){
 const s=String(text||"").toLowerCase(),out=Object.fromEntries(CATS.map(c=>[c,0]));
 const flags=[
  [/hit|damage|blast|burst|attack|strike|heavy|nuke|crit|shoot|gun|explod/, "Hit",1],
  [/burn|shock|chill|frost|freeze|corrode|debuff|drain|slow|weaken|rust/,"Weaken",1],
  [/guard|shield|block|protect|defen|reflect|counter|firewall/,"Guard",1],
  [/heal|recover|regen|repair|leech|steal.*life/,"Heal",1],
  [/blackwall|\bwall\b|breach/,"Wall",1],
  [/buff|boost|amplif|hasten|clock|speed/,"Boost",1],
  [/lock|control|stun|silenc|contain|jam|swap|vanish|cloak|stealth|invis|hide/,"Control",1]
 ];
 for(const [re,cat,weight] of flags)if(re.test(s))out[cat]+=weight;
 return out;
}
function damageHint(text){
 const parts=String(text||"").match(/\d+(?:\.\d+)?/g)||[];
 if(!parts.length)return null;
 const n=parts.map(Number).filter(x=>Number.isFinite(x)&&x>=0&&x<=1000);
 return n.length?Math.max(...n):null;
}
function damagePowerSimilarity(amount,p){
 if(amount==null)return 0;
 const desc=String(p?.abilities||"");
 const match=desc.match(/\bpower\s*(\d{1,3})\b/i);
 if(!match)return 0;
 const delta=Math.abs(Number(match[1])-amount);
 return delta<=2?.5:delta<=8?.28:delta<=16?.13:0;
}
function inferType(source,observations,focus,damage,index){
 const types=TYPES.filter(name=>poolFor(name,source).length);
 if(!types.length)return {type:"",certainty:0,alts:[]};
 const scores=types.map(type=>{
  const pool=poolFor(type,source);
  let value=0;
  for(const obs of observations){
   let top=0;
   for(const p of pool)top=Math.max(top,matchPower(obs,p,index));
   value+=top;
  }
  if(focus){
   const cats=focusCategories(focus);
   const favorable=pool.filter(p=>cats[p.category]>0).length/Math.max(1,pool.length);
   value+=favorable*.17;
  }
  if(damage!=null){
   const matching=pool.reduce((best,p)=>Math.max(best,damagePowerSimilarity(damage,p)),0);
   value+=matching*.25;
  }
  return {type,value};
 }).sort((a,b)=>b.value-a.value);
 const top=scores[0],next=scores[1];
 const evidence=observations.length>0&&top.value>.34;
 const margin=top.value-(next?.value||0);
 return {
  type:evidence&&margin>.08?top.type:"",
  certainty:evidence?Math.min(.74,Math.max(.18,margin*.65+top.value*.16)):.08,
  alts:scores.slice(0,3)
 };
}
function descriptionMatch(observations,pool,index){
 const claims=observations.map((text,i)=>{
  const matches=pool.map(p=>({p,similarity:matchPower(text,p,index)}))
    .sort((a,b)=>b.similarity-a.similarity).slice(0,7);
  return {i,text,matches,top:matches[0]?.similarity||0};
 }).sort((a,b)=>b.top-a.top);
 const used=new Set(),levels=new Set(),assigned=[];
 for(const claim of claims){
  const pick=claim.matches.find(x=>x.similarity>=.23&&!used.has(String(x.p.id))&&!levels.has(Number(x.p.level)));
  if(pick){
   used.add(String(pick.p.id));levels.add(Number(pick.p.level));
   assigned.push({text:claim.text,position:claim.i,power:pick.p,confidence:pick.similarity,kind:"matched",
     alternatives:claim.matches.filter(x=>x.p.id!==pick.p.id).slice(0,2)});
  }else assigned.push({text:claim.text,position:claim.i,power:null,confidence:0,kind:"unresolved",alternatives:claim.matches.slice(0,2)});
 }
 return assigned.sort((a,b)=>a.position-b.position);
}
function enemyDoctrine(powers,source,focus){
 if(!powers.length&&!String(focus||"").trim())return "";
 const profiles=source.buildProfiles||[];
 if(!profiles.length)return "";
 const fc=focusCategories(focus),s=String(focus||"").toLowerCase();
 return profiles.map(p=>{
  let value=0;
  for(const power of powers){
    value+=Number(p.weights?.[power.category]||0)*.9+
      (window.RHPowerAnalysis?.traitScore?.(power,p.name)||0)*.5;
  }
  for(const c of CATS)value+=Number(fc[c]||0)*Number(p.weights?.[c]||0)*.55;
  if(p.name==="Stealth"&&/stealth|cloak|invis|vanish|hidden/.test(s))value+=7;
  return {name:p.name,value};
 }).sort((a,b)=>b.value-a.value)[0]?.name||"";
}
function estimate(input,source=data()){
 const all=source.powers||[],index=indexOfPowers(all);
 const descriptions=(input.powers||[]).map(x=>String(x||"").trim()).filter(Boolean);
 const typed=canonical(input.type),focus=String(input.focus||"").trim(),
   damage=String(input.damage||"").trim(),damageValue=damageHint(damage);
 const hasInformation=!!(typed||focus||damage||descriptions.length);
 if(!hasInformation) return null;
 const inferred=typed?{type:typed,certainty:1,alts:[]}:inferType(source,descriptions,focus,damageValue,index);
 const type=typed||inferred.type;
 const pool=type?poolFor(type,source):all;
 const matched=descriptionMatch(descriptions,pool,index);
 const taken=new Set(matched.filter(m=>m.power).map(m=>String(m.power.id)));
 const usedLevels=new Set(matched.filter(m=>m.power).map(m=>Number(m.power.level)));
 const filled=matched.filter(m=>m.power).map(m=>({power:m.power,kind:"matched",confidence:m.confidence,from:m.text}));
 const remaining=Math.max(0,4-filled.length);
 const candidates=[];
 if(type&&(focus||damageValue!=null)&&remaining){
  for(const p of pool){
   if(taken.has(String(p.id))||usedLevels.has(Number(p.level)))continue;
   const catWeight=focusCategories(focus);
   const overlap=matchPower(focus,p,index);
   const numeric=damagePowerSimilarity(damageValue,p);
   const value=overlap*.7+(catWeight[p.category]||0)*.12+numeric*.8;
   if(value>.23)candidates.push({p,value});
  }
  candidates.sort((a,b)=>b.value-a.value);
  for(const item of candidates){
   if(filled.length>=4)break;
   if(usedLevels.has(Number(item.p.level)))continue;
   usedLevels.add(Number(item.p.level));taken.add(String(item.p.id));
   filled.push({power:item.p,kind:"possible",confidence:Math.min(.38,item.value*.55),from:focus||damage});
  }
 }
 const sourcePowers=filled.map(x=>x.power);
 const threats=focusCategories(focus+" "+damage+" "+descriptions.join(" "));
 if(damageValue!=null)threats.Hit+=.8;
 for(const part of filled){
  if(part.power?.category)threats[part.power.category]+=
    part.kind==="matched"?(part.confidence>=.55?1:.65):.28;
 }
 const extras=new Set(sourcePowers.flatMap(p=>[...tagger(p)]));
 const focusText=(focus+" "+damage+" "+descriptions.join(" ")).toLowerCase();
 if(/cloak|stealth|vanish|invis/.test(focusText))extras.add("vanish");
 if(/burn|shock|chill|corrode|status/.test(focusText))extras.add("conditionApply");
 if(/buff|boost|amplif/.test(focusText))extras.add("selfBuff");
 if(/heal|regenerat|leech/.test(focusText))extras.add("recovery");
 if(/blackwall/.test(focusText))extras.add("wallDamage");
 if(/lock|silenc|stop.*swap/.test(focusText))extras.add("moveLock");
 const knownMatches=filled.filter(x=>x.kind==="matched");
 const avg=knownMatches.length?knownMatches.reduce((v,x)=>v+x.confidence,0)/knownMatches.length:0;
 const coverage=(typed?.2:inferred.type?inferred.certainty*.12:0)+
   Math.min(.54,knownMatches.length*.11+avg*.23)+(focus?.08:0)+(damage?.07:0);
 const confidence=Math.max(.08,Math.min(.93,coverage));
 const doctrine=enemyDoctrine(sourcePowers,source,focus);
 return {
  type,typed:!!typed,inferredType:inferred,observations:descriptions,claims:matched,
  slots:filled.slice(0,4),unknown:Math.max(0,4-filled.length),sourcePowers,
  damage,damageValue,focus,threats,tags:extras,doctrine,confidence,
  evidenceCount:descriptions.length+(typed?1:0)+(focus?1:0)+(damage?1:0),
  raw:input
 };
}
function typeAdvantage(defender,enemyType){
 if(!enemyType||!MATCHUPS[defender])return {points:0,label:"Unknown matchup",explanation:"Enemy type unconfirmed."};
 const entry=MATCHUPS[defender];
 if(entry.strong.includes(enemyType))return {points:12,label:"Favorable type matchup",explanation:defender+" is strong against "+enemyType+" in the published combat chart."};
 if(entry.weak.includes(enemyType))return {points:-12,label:"Unfavorable type matchup",explanation:defender+" is weak against "+enemyType+" in the published combat chart."};
 return {points:0,label:"Neutral type matchup",explanation:"No type advantage is documented for this pairing."};
}
function counterNeeds(enemy){
 const needs=Object.fromEntries(CATS.map(cat=>[cat,0]));
 const counts=enemy.threats;
 needs.Guard=counts.Hit*1.5+counts.Wall*.6;
 needs.Heal=counts.Hit*.7+counts.Weaken*1.1;
 needs.Control=counts.Hit*.6+counts.Heal*1.1+counts.Boost*.8+counts.Wall*.8;
 needs.Weaken=counts.Guard*1.0+counts.Heal*.8+counts.Boost*.7;
 needs.Hit=counts.Heal*1.2+counts.Control*.7+counts.Wall*.7;
 needs.Boost=counts.Control*.6+counts.Hit*.35;
 needs.Wall=counts.Wall*.3;
 return needs;
}
function counterPowerValue(power,enemy,doctrine,profile){
 const needs=counterNeeds(enemy),tags=tagger(power);
 let value=Number(profile?.weights?.[power.category]||0)*.66+
   Number(needs[power.category]||0)*2.3;
 const danger=enemy.tags;
 const add=(condition,tag,boost)=>{if(condition&&tags.has(tag))value+=boost;};
 add(danger.has("vanish"),"detectVanish",12);
 add(danger.has("selfBuff"),"buffStrip",10);
 add(danger.has("conditionApply"),"cleanse",10);
 add(danger.has("fasterScaling")||danger.has("clockBuff"),"clockDebuff",6);
 add(danger.has("firewallAsForce"),"firewallDebuff",6);
 add(danger.has("wallDamage"),"moveLock",5);
 add(danger.has("recovery"),"finisher",4);
 add(danger.has("swapLock")||danger.has("moveLock"),"firstAction",4);
 add(enemy.damageValue>=100,"invulnerable",8);
 add(enemy.damageValue>=100,"guard",4);
 if(tags.has("guard"))value+=needs.Guard*.8;
 if(tags.has("recovery"))value+=needs.Heal*.6;
 if(tags.has("moveLock"))value+=needs.Control*.45;
 value+=(window.RHPowerAnalysis?.traitScore?.(power,doctrine)||0)*.36;
 return value;
}
function previewLoadout(pool,enemy,doc,profile){
 const selected=[],levels=new Set();
 for(let slot=0;slot<4;slot++){
  let best=null,bestScore=-Infinity;
  for(const p of pool){
   if(levels.has(Number(p.level)))continue;
   let score=counterPowerValue(p,enemy,doc,profile);
   for(const existing of selected){
    if(window.RHPowerAnalysis){
      const combos=window.RHPowerAnalysis.combinations(p,existing,{sameDaemon:true});
      if(combos.length)score+=Math.max(...combos.map(x=>x.weight))*.62;
    }
   }
   score-=selected.filter(q=>q.category===p.category).length*.9;
   if(score>bestScore){bestScore=score;best=p;}
  }
  if(!best)break;
  selected.push(best);levels.add(Number(best.level));
 }
 return selected;
}
function evaluateBuild(type,powers,enemy,source=data(),doc="",partial=false){
 const adv=typeAdvantage(type,enemy.type);
 const active=powers.slice(0,4),found=new Set(active.flatMap(p=>[...tagger(p)]));
 const counts=Object.fromEntries(CATS.map(c=>[c,active.filter(p=>p.category===c).length]));
 const threats=enemy.threats,critical=enemy.tags;
 let score=46+adv.points,good=[],gaps=[];
 const impact=[
  ["direct damage",threats.Hit,counts.Guard+counts.Heal,["guard","recovery","invulnerable"],5],
  ["status conditions",threats.Weaken,counts.Heal+counts.Guard,["cleanse","recovery"],5],
  ["control and locks",threats.Control,counts.Control+counts.Hit,["firstAction","moveLock","cleanse"],3.5],
  ["defensive layers",threats.Guard,counts.Hit+counts.Weaken,["guardPierce","firewallDebuff","buffStrip"],3.5],
  ["enemy recovery",threats.Heal,counts.Hit+counts.Control,["finisher","highDamage","moveLock"],3.5],
  ["enemy buffs",threats.Boost,counts.Weaken+counts.Control,["buffStrip","moveLock","targetDebuff"],4],
  ["Blackwall pressure",threats.Wall,counts.Guard+counts.Control,["moveLock","jackoutLock","wallDamage"],4]
 ];
 for(const [name,exposure,categories,tagNames,weight] of impact){
   if(exposure<.5)continue;
   const tagMatch=tagNames.filter(t=>found.has(t)).length;
   const response=Math.min(1.3,(categories>0?.55:0)+tagMatch*.47);
   score+=Math.min(10,exposure*weight)*(response-.46);
   if(response>=.65)good.push("Response to "+name+": "+(tagMatch?"documented counter ability":"supporting "+categories+" role move(s)")+".");
   else gaps.push("Limited answer to "+name+".");
 }
 const special=[
  ["vanish / concealment","detectVanish",8],
  ["buff transfer","buffStrip",5],
  ["conditions / status","cleanse",7],
  ["Firewall-scaled hits","firewallDebuff",5]
 ];
 if(critical.has("vanish")){
  if(found.has("detectVanish")){score+=8;good.push("Can identify a vanished enemy.");}
  else{score-=5;gaps.push("No documented way to reveal a vanished enemy.");}
 }
 if(critical.has("selfBuff")&&found.has("buffStrip")){score+=6;good.push("Can strip enemy buffs.");}
 if(critical.has("conditionApply")&&found.has("cleanse")){score+=6;good.push("Can clear conditions.");}
 if(critical.has("firewallAsForce")&&found.has("firewallDebuff")){score+=5;good.push("Can reduce Firewall used for offensive scaling.");}
 if(critical.has("wallDamage")&&found.has("moveLock")){score+=4;good.push("May interrupt repeated Blackwall attacks by locking a move.");}
 if(enemy.damageValue!=null){
  if(enemy.damageValue>=100&&!found.has("guard")&&!found.has("recovery")&&!found.has("invulnerable")){score-=5;gaps.push("Observed high damage without clear survival tools.");}
 }
 const combos=window.RHPowerAnalysis?.lineupCombos?.(active,{sameDaemon:true})||[];
 const uniqueCombos=new Set(combos.map(x=>[x.first.id,x.second.id].sort().join("|")));
 score+=Math.min(6,uniqueCombos.size*1.7);
 if(partial)score-=Math.max(0,4-active.length)*3.5;
 if(active.length<1)score-=19;
 const percentage=Math.max(14,Math.min(89,Math.round(score)));
 const width=Math.max(10,Math.min(28,Math.round(11+(1-enemy.confidence)*15+(partial?5:0))));
 return {type,doctrine:doc,active,percentage,range:[Math.max(5,percentage-width),Math.min(95,percentage+width)],
  adv,good:[...new Set(good)].slice(0,4),gaps:[...new Set(gaps)].slice(0,4),
  combos:combos.slice(0,3),uncertainty:width,partial};
}
function proposeCounters(enemy,source=data()){
 const profiles=source.buildProfiles||[],options=[];
 for(const type of TYPES){
  const pool=poolFor(type,source);
  if(!pool.length)continue;
  for(const profile of profiles){
   const path=profile.name;
   const support=window.RHPowerAnalysis?.pathSupport?.(pool,path)||{supported:true};
   if(!support.supported)continue;
   const powers=previewLoadout(pool,enemy,path,profile);
   if(powers.length<2)continue;
   const entry=evaluateBuild(type,powers,enemy,source,path);
   // Slight preference for actionable, documented answers when scores tie.
   const quality=powers.reduce((s,p)=>s+counterPowerValue(p,enemy,path,profile),0)/powers.length;
   options.push({...entry,rank:entry.percentage+Math.min(8,quality*.23)});
  }
 }
 options.sort((a,b)=>b.rank-a.rank);
 const results=[];
 for(const c of options){
  const same=results.filter(x=>x.type===c.type);
  if(same.some(x=>{
   const original=new Set(x.active.map(p=>String(p.id)));
   return c.active.filter(p=>original.has(String(p.id))).length>=3;
  }))continue;
  results.push(c);
  if(results.length===3)break;
 }
 return results;
}
function levelLabel(p){return "Lv "+Number(p.level)+" · "+String(p.power_name||"Unnamed power");}
function severity(conf){return conf>=.68?"Higher":conf>=.36?"Moderate":"Low";}
function threatLabel(enemy){
 return Object.entries(enemy.threats).filter(x=>x[1]>.6)
  .sort((a,b)=>b[1]-a[1]).slice(0,4).map(([c])=>c).join(" / ")||"Not enough classified effects";
}
function renderEnemy(enemy){
 const target=$("cmEnemyOutput");
 const typeLabel=enemy.type?esc(enemy.type):"Unknown";
 const typeNote=enemy.typed?"Reported daemon type":enemy.type?"Type inferred from observed descriptions (tentative)":"Type undetermined; all known types considered";
 const slots=enemy.slots.map(m=>'<div class="cm-power-slot">'+
  '<span class="cm-slot-index">'+(enemy.slots.indexOf(m)+1)+'</span>'+
  '<div><strong>'+esc(m.power.power_name)+'</strong><small>'+esc("Lv "+m.power.level+" · "+m.power.category)+'</small>'+
  '<p>'+esc(m.power.abilities||"No recorded ability description")+'</p>'+
  '<small class="cm-source">'+(m.kind==="matched"?"Observation match":"Contextual possibility")+
  ' · '+Math.round(m.confidence*100)+'% text-match strength</small></div></div>').join("");
 const empty=Array.from({length:enemy.unknown},(_,i)=>
  '<div class="cm-power-slot cm-unknown"><span class="cm-slot-index">'+(enemy.slots.length+i+1)+'</span>'+
  '<div><strong>Unknown active slot</strong><small>Not enough observations to identify a move.</small></div></div>').join("");
 const unresolved=enemy.claims.filter(x=>!x.power);
 const note=unresolved.length?'<div class="cm-caution">Unmatched observed descriptions: '+
  unresolved.map(x=>esc(x.text)).join(" / ")+
  '. No recorded move was assigned to these observations.</div>':'';
 const alt=!enemy.typed&&!enemy.type&&enemy.inferredType.alts?.length?
  '<p class="muted">Possible types based on limited clues: '+
  enemy.inferredType.alts.map(x=>esc(x.type)).join(", ")+'. These are not confirmed.</p>':'';
 target.innerHTML='<div class="cm-estimate-header"><div>'+
  '<span class="eyebrow">OPPONENT PROFILE // RECONSTRUCTION</span><h4>'+typeLabel+
  '</h4><p>'+esc(typeNote)+'</p></div>'+
  '<div class="cm-confidence"><strong>'+severity(enemy.confidence)+'</strong><small>overall evidence confidence</small>'+
  '<span>'+Math.round(enemy.confidence*100)+'% evidence index</span></div></div>'+
  '<div class="cm-summary-grid"><div><small>LIKELY DOCTRINE</small><strong>'+esc(enemy.doctrine||"Uncertain")+
  '</strong></div><div><small>DOCUMENTED THREATS</small><strong>'+esc(threatLabel(enemy))+
  '</strong></div><div><small>DAMAGE REPORTED</small><strong>'+esc(enemy.damage||"Not supplied")+
  '</strong></div></div>'+
  '<div class="cm-power-grid">'+slots+empty+'</div>'+note+alt+
  '<p class="cm-model-note">These are comparisons with the current power catalog, not proof of the enemy build. Match percentages indicate text similarity, not identification certainty. Unseen powers and unknown levels remain unknown.</p>';
}
function cardCounter(c,index){
 const abilities=c.active.map(p=>'<li><b>'+esc(p.power_name)+'</b> <small>Lv '+Number(p.level)+
  ' · '+esc(p.category||"Unclassified")+'</small></li>').join("");
 const why=c.good.length?c.good.map(x=>'<li>'+esc(x)+'</li>').join(""):'<li>Primary basis: '+esc(c.adv.explanation)+'</li>';
 const caution=c.gaps.length?'<p class="cm-build-caveat">'+esc(c.gaps[0])+'</p>':'';
 return '<article class="cm-counter-card">'+
   '<div class="cm-counter-card-head"><span class="cm-counter-index">0'+index+'</span><div><h4>'+esc(c.type)+'</h4><small>'+esc(c.doctrine)+'</small></div>'+
   '<div class="cm-chance"><strong>'+c.percentage+'%</strong><span>MODEL ESTIMATE</span></div></div>'+
   '<div class="cm-chance-track"><i style="width:'+c.percentage+'%"></i></div>'+
   '<div class="cm-chance-range">Illustrative success estimate '+c.range[0]+'–'+c.range[1]+
   '% · '+esc(c.adv.label)+'</div>'+
   '<div class="cm-card-columns"><div><h5>FINAL FOUR POWERS</h5><ul>'+abilities+'</ul></div>'+
   '<div><h5>WHY IT COUNTERS</h5><ul>'+why+'</ul></div></div>'+
   caution+'</article>';
}
function renderCounters(suggestions,enemy){
 const target=$("cmCounterOutput");
 if(!suggestions.length){target.innerHTML='<p class="cm-caution">There are not enough documented powers to recommend a counter build.</p>';return;}
 target.innerHTML='<p class="cm-model-note">Each suggestion is a distinct legal four-power loadout. Multiple builds may use the same daemon type. The percentages are <b>heuristic success estimates, not measured win probabilities</b>. Wide ranges reflect incomplete enemy intelligence.</p>'+
  '<div class="cm-counter-list">'+suggestions.map((c,i)=>cardCounter(c,i+1)).join("")+'</div>'+
  '<div class="cm-weakness-note">Counter-build ranking uses the published daemon matchup chart, documented abilities, internal move synergy and identified enemy threats. Check timing, cooldowns, status persistence and swap rules in actual combat.</div>';
}
function populateCustomMoves(){
 const type=$("cmCustomDaemon").value,powers=poolFor(type);
 const selections=[1,2,3,4].map(i=>$("cmCustomPower"+i).value);
 const options='<option value="">No power selected</option>'+
  powers.slice().sort((a,b)=>Number(a.level)-Number(b.level)||String(a.power_name).localeCompare(String(b.power_name)))
  .map(p=>'<option value="'+esc(p.id)+'">'+esc(levelLabel(p))+'</option>').join("");
 for(let i=1;i<=4;i++){
  const sel=$("cmCustomPower"+i);
  sel.innerHTML=options;
  if(powers.some(p=>String(p.id)===String(selections[i-1])))sel.value=selections[i-1];
 }
}
function customPowerSet(){
 const type=$("cmCustomDaemon").value,pool=poolFor(type);
 const ids=[1,2,3,4].map(i=>$("cmCustomPower"+i).value).filter(Boolean);
 const powers=ids.map(id=>pool.find(p=>String(p.id)===id)).filter(Boolean);
 const used=new Set(),levels=new Set();
 for(const power of powers){
  if(used.has(String(power.id)))throw Error("One power cannot fill multiple active slots.");
  if(levels.has(Number(power.level)))throw Error("Two active powers cannot both be learned from the same level.");
  used.add(String(power.id));levels.add(Number(power.level));
 }
 return powers;
}
function analyzeCustom(){
 if(!current){$("cmCustomStatus").textContent="Analyze an enemy first.";return null;}
 const type=$("cmCustomDaemon").value,doc=$("cmCustomDoctrine").value,
  notes=$("cmCustomNotes").value.trim();
 if(!type){$("cmCustomStatus").textContent="Choose your daemon type.";return null;}
 const pool=poolFor(type);
 if(!pool.length){$("cmCustomStatus").textContent="No powers are documented for this daemon type yet.";return null;}
 let picked;
 try{picked=customPowerSet();}
 catch(e){$("cmCustomStatus").textContent=e.message;return null;}
 let final=picked,generated=false;
 if(!final.length){
  if(!doc){$("cmCustomStatus").textContent="Select at least one power, or choose a doctrine to generate a build.";return null;}
  final=window.RHBuild?.plan?.(pool[0].daemon_name,doc)?.finalPowers?.slice(0,4)||
    previewLoadout(pool,current,doc,(data().buildProfiles||[]).find(p=>p.name===doc));
  generated=true;
 }
 const partial=final.length<4;
 const score=evaluateBuild(type,final,current,data(),doc,partial);
 const html='<div class="cm-custom-result">'+
  '<div class="cm-estimate-header"><div><span class="eyebrow">YOUR CUSTOM COUNTERMEASURE</span>'+
  '<h4>'+esc(type)+'</h4><p>'+esc(doc||"Manually configured")+" · "+final.length+"/4 active power slots"+
  (generated?" · doctrine-optimized loadout":"")+'</p></div>'+
  '<div class="cm-chance"><strong>'+score.percentage+'%</strong><span>MODEL ESTIMATE</span></div></div>'+
  '<p>Illustrative success range: <strong>'+score.range[0]+'–'+score.range[1]+
  '%</strong> · '+esc(score.adv.label)+'</p>'+
  '<ol class="cm-custom-active">'+final.map(p=>'<li>'+esc(levelLabel(p))+'</li>').join("")+'</ol>'+
  '<div class="cm-custom-eval-grid"><div><h5>STRENGTHS</h5><ul>'+
  (score.good.map(x=>'<li>'+esc(x)+'</li>').join("")||'<li>'+esc(score.adv.explanation)+'</li>')+
  '</ul></div><div><h5>VULNERABILITIES</h5><ul>'+
  (score.gaps.map(x=>'<li>'+esc(x)+'</li>').join("")||'<li>No major documented gap identified in the available evidence.</li>')+
  '</ul></div></div>'+
  (partial?'<p class="cm-caution">Only '+final.length+' slot(s) specified. Unlisted slots were not silently filled; this estimate has additional uncertainty.</p>':'')+
  (notes?'<p class="cm-model-note">Your strategy notes were retained for context, but unverified tactics are not counted as proven combat abilities.</p>':'')+
  '<p class="cm-model-note"><b>These percentages are heuristic comparison scores displayed as illustrative success estimates, not statistical odds.</b> Real outcomes depend on timing, encounter rules, decisions, gear and missing intelligence.</p></div>';
 $("cmCustomOutput").innerHTML=html;
 $("cmCustomStatus").textContent="Custom countermeasure evaluated.";
 return score;
}
function inputEnemy(){
 return {type:$("cmEnemyType").value,
  focus:$("cmEnemyFocus").value,damage:$("cmEnemyDamage").value,
  powers:[1,2,3,4].map(i=>$("cmEnemyPower"+i).value)};
}
async function analyzeEnemy(event){
 event?.preventDefault?.();
 const status=$("cmStatus"),button=$("cmAnalyzeBtn");
 if(!data().powers?.length){status.textContent="Power catalog is still loading; refresh if it remains unavailable.";return;}
 const profile=estimate(inputEnemy());
 if(!profile){
  status.textContent="No observations yet. Add any detail you have; all fields are optional.";
  return;
 }
 button.disabled=true;status.textContent="Decoding observations against documented move signatures…";
 await new Promise(resolve=>setTimeout(resolve,0));
 try{
  current=profile;
  ranked=proposeCounters(profile);
  renderEnemy(profile);renderCounters(ranked,profile);
  $("cmCustomAnalyzeBtn").disabled=false;
  $("cmCustomOutput").innerHTML="";
  $("cmCustomStatus").textContent="Choose a daemon and power set to test it against this estimated opponent.";
  status.textContent="Enemy profile estimated from "+profile.evidenceCount+
   " supplied clue(s). "+ranked.length+" counter-build options prepared.";
 }catch(e){status.textContent="Analysis could not complete: "+(e?.message||String(e));}
 finally{button.disabled=false;}
}
function reset(){
 current=null;ranked=[];$("cmEnemyOutput").innerHTML='<div class="cm-awaiting">Enter any observation above and choose Decode Enemy to reconstruct the likely build.</div>';
 $("cmCounterOutput").innerHTML='<div class="cm-awaiting">Counter builds will appear once the enemy profile has been estimated.</div>';
 $("cmCustomOutput").innerHTML="";$("cmCustomAnalyzeBtn").disabled=true;
 $("cmCustomStatus").textContent="Analyze an enemy first, then choose a custom daemon.";
 $("cmStatus").textContent="Observations cleared. No database changes were made.";
}
function refresh(){
 if(!$("cmEnemyType"))return;
 const source=data(),available=TYPES.filter(name=>poolFor(name,source).length);
 const choices=[...new Set([...available,...TYPES])];
 const daemonOpts=choices.map(name=>'<option value="'+esc(name)+'">'+esc(name)+
  (available.includes(name)?"":" — powers not documented yet")+'</option>').join("");
 const old=$("cmEnemyType").value,prev=$("cmCustomDaemon").value,oldDoc=$("cmCustomDoctrine").value;
 $("cmEnemyType").innerHTML='<option value="">Unknown / unidentified</option>'+daemonOpts;
 if(choices.includes(old))$("cmEnemyType").value=old;
 $("cmCustomDaemon").innerHTML='<option value="">Choose daemon…</option>'+daemonOpts;
 if(choices.includes(prev))$("cmCustomDaemon").value=prev;
 $("cmCustomDoctrine").innerHTML='<option value="">None / manually selected powers</option>'+
  (source.buildProfiles||[]).map(p=>'<option value="'+esc(p.name)+'">'+esc(p.name)+'</option>').join("");
 if((source.buildProfiles||[]).some(p=>p.name===oldDoc))$("cmCustomDoctrine").value=oldDoc;
 populateCustomMoves();
}
function init(){
 if(!$("cmEnemyForm"))return;
 refresh();
 $("cmEnemyForm").addEventListener("submit",analyzeEnemy);
 $("cmEnemyForm").addEventListener("reset",()=>setTimeout(reset,0));
 $("cmCustomDaemon").addEventListener("change",populateCustomMoves);
 $("cmCustomForm").addEventListener("submit",event=>{event.preventDefault();analyzeCustom();});
}
window.RHCountermeasures={refresh,estimate,proposeCounters,evaluateBuild,analyzeCustom,
 canonical,matchPower,counterNeeds,MATCHUPS};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
})();