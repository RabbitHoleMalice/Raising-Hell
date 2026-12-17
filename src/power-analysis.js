(function(){
"use strict";
// Pacifica combat pattern interpretation // source jⒶ883rw0c%7C<
// Reads documented descriptions and surfaces plausible combos. It does not
// invent combat rules, stack unsupported damage modifiers, or mutate records.
const RULES=[
 {id:"condition-payoff",sameDaemonOnly:true,a:"conditionApply",b:"conditionPayoff",name:"Condition → Punisher",weight:9,
  detail:"Apply burn, chill, shock or corrosion, then use a move that explicitly hits harder against a conditioned target. A consuming attack may remove the condition."},
 {id:"debuff-payoff",a:"targetDebuff",b:"debuffPayoff",name:"Debuff Stack → Exploit",weight:8,
  detail:"Apply target-stat debuffs, then use a move that explicitly scales with the number of debuffs on the target."},
 {id:"firewall-force",sameDaemonOnly:true,a:"firewallBuff",b:"firewallAsForce",name:"Harden → Firewall Strike",weight:10,
  detail:"Increase the daemon's Firewall before using an attack explicitly described as using Firewall as Force."},
 {id:"clock-faster",sameDaemonOnly:true,a:"clockBuff",b:"fasterScaling",name:"Clock Boost → Speed Scaling",weight:9,
  detail:"Increase own Clock before a move stated to hit harder when faster than the target."},
 {id:"clock-debuff",a:"clockDebuff",b:"fasterScaling",name:"Slow Target → Outpace",weight:8,
  detail:"Lower the opponent's Clock before a move that explicitly favors being faster than the target."},
 {id:"buff-momentum",sameDaemonOnly:true,a:"selfBuff",b:"buffScaling",name:"Stack Buffs → Momentum",weight:9,
  detail:"Build active self-buffs before an attack explicitly described as scaling with the number of buffs on the daemon. Check buff durations before using the attack."},
 {id:"force-buff",sameDaemonOnly:true,a:"forceBuff",b:"directDamage",name:"Force Setup → Strike",weight:5,
  detail:"Buff own Force before a documented damaging hit. Exact numeric scaling is not specified."},
 {id:"buff-relay",a:"selfBuff",b:"buffRelay",name:"Prebuff → Team Handoff",weight:10,
  sameDaemonOnly:true,
  detail:"Load a stat buff on the sender, then use its documented buff-transfer handoff into the next daemon."},
 {id:"relay-finisher",a:"buffRelay",b:"finisher",name:"Relay → Finisher",weight:7,
  crossDaemonOnly:true,
  detail:"An explicitly buff-transferring sender can hand a prepared buff to a finisher on the next daemon, if the handoff order and buff duration permit."},
 {id:"relay-burst",a:"buffRelay",b:"highDamage",name:"Relay → Heavy Hit",weight:6,
  crossDaemonOnly:true,
  detail:"Pass an existing sender buff to the next daemon's heavy attack if the swap order preserves it."},
 {id:"debuff-breach",a:"firewallDebuff",b:"directDamage",name:"Firewall Strip → Damage",weight:6,
  detail:"Lower the target's Firewall before an offensive hit. Exact damage impact depends on combat rules."},
 {id:"condition-lock",a:"conditionApply",b:"swapLock",name:"Condition → Hold in Place",weight:6,
  detail:"Apply a lasting condition and prevent the target from swapping or recalling while the condition is active."},
 {id:"trap-delayed",a:"swapLock",b:"delayedAttack",name:"Containment → Charged Hit",weight:7,
  detail:"Keep a target present while a charging move prepares its next-round strike; targeting and timing still matter."},
 {id:"runner-wall",a:"jackoutLock",b:"wallDamage",name:"Jackout Lock → Blackwall Pressure",weight:9,
  detail:"Prevent an enemy runner from jacking out while a second move pressures the Blackwall. Confirm target and durations."},
 {id:"protect-burst",sameDaemonOnly:true,a:"guard",b:"delayedAttack",name:"Guard → Charged Attack",weight:5,
  detail:"Reduce exposure while preparing a delayed attack. Guard duration may not cover the full charge; confirm timing."},
 {id:"sustain-cost",sameDaemonOnly:true,a:"recovery",b:"selfCost",name:"Recovery → Risky Burst",weight:6,
  detail:"Pair healing or life-steal with a strong attack that costs Integrity or harms the user; recovery timing matters."},
 {id:"reflect-counter",sameDaemonOnly:true,a:"reflect",b:"retaliation",name:"Reflect → Counterpressure",weight:5,
  detail:"Punish incoming hits through reflection and a conditional counter; trigger order must be checked."},
 {id:"cloak-strike",sameDaemonOnly:true,a:"vanish",b:"finisher",name:"Vanish → Execution",weight:6,
  detail:"Use a vanish phase before a finishing hit. Confirm whether the finishing action preserves concealment or requires a swap."},
 {id:"anti-vanish-hit",a:"detectVanish",b:"directDamage",name:"Reveal → Punish",weight:5,
  detail:"Find a vanished target, then apply direct-damage pressure while it is targetable."},
 {id:"move-lock-hit",a:"moveLock",b:"directDamage",name:"Silence → Pressure",weight:5,
  detail:"Lock the target's last move before applying follow-up damage while the lock is active."},
 {id:"cleanse-guard",sameDaemonOnly:true,a:"cleanse",b:"guard",name:"Cleanse → Survival",weight:4,
  detail:"Clear your own conditions and pair that recovery with a defensive option to stabilize."},
 {id:"guard-pierce",a:"guardPierce",b:"finisher",name:"Break Guard → Finish",weight:5,
  detail:"An attack that ignores a guard can precede a finishing move if the enemy remains vulnerable."},
 {id:"buff-strip-hit",a:"buffStrip",b:"directDamage",name:"Strip Buffs → Pressure",weight:5,
  detail:"Remove the target's current buffs before applying damage."},
 {id:"status-handoff",a:"conditionApply",b:"conditionPayoff",name:"Cross-Daemon Status Exploit",weight:8,
  crossDaemonOnly:true,
  detail:"One daemon applies a status; another exploits a conditioned target, if the status remains during the swap."}
];
const DOCTRINE_TRAITS={
 "Strong Offense":{directDamage:2,highDamage:3,forceBuff:3,crit:2,guardPierce:2,finisher:1},
 "Strong Defense":{guard:4,reflect:4,invulnerable:5,firewallBuff:3,recovery:3,cleanse:2},
 "Control & Debuffs":{targetDebuff:4,swapLock:4,jackoutLock:3,moveLock:5,buffStrip:4},
 "Healing & Buffs":{recovery:5,lifeSteal:4,selfBuff:4,cleanse:3,buffRelay:3},
 "Protection":{guard:4,invulnerable:5,swapLock:3,jackoutLock:3,firewallBuff:3},
 "Hybrid / Adaptive":{directDamage:1,guard:1,recovery:1,targetDebuff:1,swapLock:1},
 "Stealth":{vanish:6,returnDeck:5,firstAction:3,detectVanish:2,clockBuff:4,moveLock:3},
 "Condition Warfare":{conditionApply:5,conditionPayoff:7,debuffPayoff:3,targetDebuff:3},
 "Tempo / Initiative":{clockBuff:6,clockDebuff:4,fasterScaling:7,firstAction:5,multiHit:3},
 "Firewall Assault":{firewallBuff:6,firewallAsForce:9,guard:3,wallDamage:2},
 "Attrition / Leech":{lifeSteal:7,recovery:5,conditionApply:4,guard:3,cleanse:3},
 "Lockdown / Containment":{swapLock:7,jackoutLock:7,moveLock:7,throwDeck:6,buffStrip:3},
 "Blackwall Breach":{wallDamage:9,jackoutLock:4,firewallAsForce:4,firewallBuff:3},
 "Relay / Handoff":{buffRelay:12,selfBuff:6,forceBuff:4,clockBuff:4,firewallBuff:4,recovery:2},
 "Execution / Finisher":{finisher:8,percentFinisher:7,firewallDebuff:4,guardPierce:3,conditionPayoff:4,highDamage:3},
 "Counterstrike":{reflect:8,retaliation:7,reactiveGuard:6,guard:5,invulnerable:4,recovery:3},
 "Momentum / Buff Stack":{selfBuff:6,firewallBuff:4,clockBuff:4,forceBuff:4,buffScaling:10,highDamage:2}
};
const TAG_CACHE=new WeakMap();
function tags(power){
 if(power&&typeof power==='object'&&TAG_CACHE.has(power))return TAG_CACHE.get(power);
 const s=String(power?.abilities||"").toLowerCase();
 const name=String(power?.power_name||"").toLowerCase();
 const t=new Set();
 const add=(key,test)=>{if(test)t.add(key);};
 const target=(/\btarget\b|target's|\benemy\b/).test(s);
 const status=/(?:burns?|corrodes?|chills?|shocks?)\s+(?:the\s+)?(?:target|whoever|enemy)|\btarget.*\b(?:burns?|corrodes?|chills?|shocks?)\b|\b(?:burns?|corrodes?|chills?|shocks?)\b.*\b(?:\d+\s+rounds)\b/.test(s);
 add("conditionApply",status);
 add("conditionPayoff",/harder.*target.*condition|uses that condition up|harder against a target with a condition/.test(s));
 add("debuffPayoff",/harder for every debuff/.test(s));
 add("targetDebuff",/(?:target'?s?|enemy).{0,20}(?:firewall|clock|force)\s*-\s*\d|(?:force|clock|firewall)\s*-\s*\d/.test(s) && target);
 add("firewallDebuff",/(?:target'?s?|enemy).{0,25}firewall\s*-\s*\d/.test(s));
 add("clockDebuff",/(?:target'?s?|enemy).{0,25}clock\s*-\s*\d/.test(s));
 add("firewallBuff",/(?:own|its|self).{0,20}firewall\s*\+\s*\d|firewall\s*\+\s*\d/.test(s) && !/target.{0,12}firewall\s*\+\s*\d/.test(s));
 add("clockBuff",/(?:own|its|self).{0,20}clock\s*\+\s*\d|own\s*clock\s*\+\s*\d/.test(s));
 add("forceBuff",/(?:own|its|self).{0,20}force\s*\+\s*\d|own\s*force\s*\+\s*\d/.test(s));
 add("selfBuff",t.has("firewallBuff")||t.has("clockBuff")||t.has("forceBuff"));
 add("buffScaling",/harder for every buff|harder.*buffs? (?:it |the daemon )?carries/.test(s));
 add("firewallAsForce",/uses?\s+(?:(?:its|their|own)\s+)?firewall\s+as\s+force/.test(s));
 add("fasterScaling",/harder.*faster/.test(s));
 add("slowerScaling",/harder.*slower/.test(s));
 add("firstAction",/goes first/.test(s));
 add("highDamage",/\bpower\s+(?:9[0-9]|1[0-9]{2}|[2-9]\d{2})\b/.test(s));
 add("directDamage",/\bpower\s+\d+\b/.test(s)||/takes?\s*\d+%\s+of\s+(?:what|target)/.test(s));
 add("multiHit",/\d+\s+to\s+\d+\s+hits|2-3 hits/.test(s));
 add("crit",/crit chance/.test(s));
 add("finisher",/half integrity or less|take?s?\s*\d+%\s+of\s+(?:what|target)|harder against a target at half/.test(s));
 add("percentFinisher",/take?s?\s*\d+%\s+of\s+(?:what|target)/.test(s));
 add("guard",/blocks?\s+\d+%|cannot drop below 1 integrity/.test(s)||power?.category==="Guard");
 add("invulnerable",/cannot drop below 1 integrity/.test(s));
 add("reflect",/throws?\s+\d+%.*back/.test(s));
 add("reactiveGuard",/burns?\s+whoever\s+hits|corrodes?\s+whoever\s+hits|shocks?\s+whoever\s+hits|attacker.?s?\s+clock\s*-\s*\d/.test(s));
 add("retaliation",/double if (?:it was hit first|first hit)|double if it was hit first/.test(s));
 add("recovery",/restores?\s+\d+%.*integrity|heals?\s+itself from the damage|restore\s+\d+%\s+integrity/.test(s));
 add("lifeSteal",/heals?\s+itself from the damage/.test(s));
 add("cleanse",/clears?\s+its own debuffs? and condition|clear.*(?:debuff|condition)/.test(s));
 add("selfCost",/hurts itself|costs?\s+\d+%\s+of\s+its\s+integri|own\s+(?:firewall|force)\s*-\s*\d+/.test(s));
 add("swapLock",/cannot swap or recall|no swap or recall/.test(s));
 add("jackoutLock",/cannot jack out/.test(s));
 add("moveLock",/locks?\s+(?:the\s+)?target'?s?\s+last move/.test(s));
 add("throwDeck",/throws?\s+(?:the\s+)?target back to (?:its\s+)?deck/.test(s));
 add("wallDamage",/damag\w*\s+(?:the\s+)?blackwall/.test(s));
 add("vanish",/vanishes?\s+this\s+round/.test(s));
 add("detectVanish",/finds?\s+a\s+vanished\s+target/.test(s));
 add("returnDeck",/returns?\s+to\s+the\s+deck/.test(s));
 add("buffRelay",/buffs?\s+go\s+to\s+the\s+next\s+daemon/.test(s));
 add("buffStrip",/wipes?\s+(?:the\s+)?target'?s?\s+buffs?/.test(s));
 add("delayedAttack",/gathers?\s+this\s+round|strikes?\s+the\s+next|vanishes?\s+this\s+round,\s*strikes?\s+the\s+next/.test(s));
 add("guardPierce",/ignores?\s+a\s+guard/.test(s));
 if(power&&typeof power==='object')TAG_CACHE.set(power,t);
 return t;
}
function traitScore(power,doctrine){
 const w=DOCTRINE_TRAITS[doctrine]||{};
 const found=tags(power);
 let result=0;
 for(const tag of found)result+=Number(w[tag]||0);
 // Do not claim a move is purely beneficial when the text states a cost.
 const desc=String(power?.abilities||"").toLowerCase();
 if(/loses?\s+(?:its\s+)?next\s+turn|hurts itself|costs?\s+\d+%\s+of\s+its\s+integri/.test(desc))result-=2;
 if(/(?:2|3|5)\s+rounds?\s+to\s+recover/.test(desc))result-=1;
 return result;
}
function combinations(a,b,opts={}){
 const same=opts.sameDaemon===true;
 if(!a||!b || (same&&Number(a.level)===Number(b.level)))return [];
 const ta=tags(a),tb=tags(b),result=[];
 for(const r of RULES){
  if(r.sameDaemonOnly&&!same)continue;
  if(r.crossDaemonOnly&&same)continue;
  if(ta.has(r.a)&&tb.has(r.b))result.push({id:r.id,name:r.name,weight:r.weight,why:r.detail,first:a,second:b});
  if(r.a!==r.b && ta.has(r.b)&&tb.has(r.a))result.push({id:r.id,name:r.name,weight:r.weight,why:r.detail,first:b,second:a});
 }
 return result;
}
function lineupCombos(powers,opts={}){
 const out=[];
 for(let i=0;i<powers.length;i++)for(let j=i+1;j<powers.length;j++){
  out.push(...combinations(powers[i],powers[j],opts));
 }
 out.sort((a,b)=>b.weight-a.weight);
 return out;
}
function catalogueCombos(powers,doctrine,limit=5){
 const suggestions=lineupCombos(powers,{sameDaemon:true});
 // Prefer combinations aligned with the selected path and distinct moves.
 suggestions.sort((a,b)=>
    (b.weight+traitScore(b.first,doctrine)*.12+traitScore(b.second,doctrine)*.12)-
    (a.weight+traitScore(a.first,doctrine)*.12+traitScore(a.second,doctrine)*.12));
 const seen=new Set();
 return suggestions.filter(c=>{
   const k=[c.first.id,c.second.id].sort().join("|");
   if(seen.has(k))return false;
   seen.add(k);return true;
 }).slice(0,limit);
}

const PATH_PREREQS={
 "Condition Warfare":{all:[["conditionApply"],["conditionPayoff","debuffPayoff"]],reason:"Requires an actual condition application and a documented condition/debuff payoff. Without both, this path is mostly speculative."},
 "Tempo / Initiative":{all:[["clockBuff","clockDebuff"],["fasterScaling","firstAction"]],reason:"Best supported when Clock manipulation and speed-sensitive/first-action moves both exist."},
 "Firewall Assault":{all:[["firewallAsForce"]],reason:"Requires a documented move that explicitly uses Firewall as Force; ordinary Firewall buffs alone do not establish this path."},
 "Attrition / Leech":{all:[["lifeSteal","recovery"]],reason:"Requires life-steal or direct integrity recovery; passive durability alone is not leeching."},
 "Lockdown / Containment":{all:[["swapLock","jackoutLock","moveLock","throwDeck"]],reason:"Requires at least one documented enemy escape/action denial effect."},
 "Blackwall Breach":{all:[["wallDamage"]],reason:"Requires an explicit Blackwall-damaging move."},
 "Relay / Handoff":{all:[["buffRelay"]],reason:"Requires an actual buff-transfer move. A normal self-buff cannot be assumed to transfer to allies."},
 "Execution / Finisher":{all:[["finisher","percentFinisher","highDamage"]],reason:"Requires a high-damage, health-dependent or finishing move."},
 "Counterstrike":{all:[["reflect","retaliation","reactiveGuard"]],reason:"Requires a move with reflected damage or a documented response to being hit."},
 "Momentum / Buff Stack":{all:[["selfBuff"],["buffScaling"]],reason:"Requires both an explicit self-buff and a move that scales with how many buffs are active."},
 "Stealth":{all:[["vanish","returnDeck"]],reason:"Requires a vanishing or deck-return effect; a fast move alone does not grant invisibility."}
};
function pathSupport(powers,doctrine){
 const config=PATH_PREREQS[doctrine],full=new Set();
 for(const p of powers)for(const t of tags(p))full.add(t);
 if(!config)return {supported:powers.length>0,reason:"Uses the documented move categories and current stat priorities.",missing:[]};
 const missing=config.all.filter(group=>!group.some(t=>full.has(t)));
 return {supported:missing.length===0,reason:config.reason,missing:missing.map(g=>g.join(" or "))};
}
function routePossibilities(powers,profiles,limit=7){
 const ideas=[];
 for(const profile of profiles||[]){
  const support=pathSupport(powers,profile.name);
  if(!support.supported)continue;
  const ranked=powers.map(p=>({
    power:p,
    rating:traitScore(p,profile.name)*.7+Number(profile.weights?.[p.category]||0)*1.4
  })).sort((a,b)=>b.rating-a.rating);
  const selected=[],used=new Set();
  for(const entry of ranked){
    if(used.has(Number(entry.power.level)))continue;
    selected.push(entry.power);used.add(Number(entry.power.level));
    if(selected.length>=4)break;
  }
  const combos=lineupCombos(selected,{sameDaemon:true});
  const synergyBoost=combos.slice(0,3).reduce((v,c)=>v+c.weight,0)*.28;
  const rating=selected.reduce((v,p)=>v+traitScore(p,profile.name)+Number(profile.weights?.[p.category]||0),0)+synergyBoost;
  ideas.push({name:profile.name,rating,supported:true,sample:selected,comboCount:combos.length});
 }
 return ideas.sort((a,b)=>b.rating-a.rating).slice(0,limit);
}
window.RHPowerAnalysis={tags,traitScore,combinations,lineupCombos,catalogueCombos,pathSupport,routePossibilities,RULES,DOCTRINE_TRAITS};

})();