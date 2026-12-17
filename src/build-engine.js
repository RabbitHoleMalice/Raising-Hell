(function () {
  "use strict";
  var STATS=["Integrity","Firewall","Force","Clock"];
  var CATS=["Hit","Weaken","Guard","Heal","Wall","Boost","Control"];
  var state={levels:[],powers:[],profiles:[],rules:[]};
  var $=id=>document.getElementById(id);
  var esc=v=>String(v==null?"":v).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  var pair=(a,b)=>[a||"",b||""].sort().join("|");
  var totals=()=>({Integrity:0,Firewall:0,Force:0,Clock:0});
  var defaultWeights={
    "Strong Offense":{Integrity:1,Firewall:1,Force:5,Clock:3},
    "Strong Defense":{Integrity:4.5,Firewall:5,Force:.7,Clock:1.5},
    "Control & Debuffs":{Integrity:1,Firewall:1.6,Force:2,Clock:5},
    "Healing & Buffs":{Integrity:5,Firewall:3.4,Force:1,Clock:1.5},
    "Protection":{Integrity:4.2,Firewall:5,Force:.5,Clock:2.3},
    "Hybrid / Adaptive":{Integrity:3,Firewall:3,Force:3,Clock:3},
    "Stealth":{Integrity:1,Firewall:2,Force:1.5,Clock:5},
    "Condition Warfare":{Integrity:1,Firewall:1,Force:4,Clock:4},
    "Tempo / Initiative":{Integrity:1,Firewall:1,Force:3,Clock:5},
    "Firewall Assault":{Integrity:3,Firewall:5,Force:2,Clock:1},
    "Attrition / Leech":{Integrity:5,Firewall:3,Force:2,Clock:1},
    "Lockdown / Containment":{Integrity:2,Firewall:3,Force:1,Clock:5},
    "Blackwall Breach":{Integrity:2,Firewall:5,Force:4,Clock:1},
    "Relay / Handoff":{Integrity:3,Firewall:3,Force:1,Clock:4},
    "Execution / Finisher":{Integrity:1,Firewall:1,Force:5,Clock:4},
    "Counterstrike":{Integrity:4,Firewall:4,Force:3,Clock:1},
    "Momentum / Buff Stack":{Integrity:1,Firewall:3,Force:4,Clock:3}
  };
  var tips={
    Integrity:"sustain and resilience",
    Firewall:"damage prevention and Firewall-scaling moves",
    Force:"direct pressure and offensive output",
    Clock:"tempo, initiative and speed-related control"
  };
  function profile(name){return state.profiles.find(p=>p.name===name)||{};}
  function statWeights(name){return profile(name).stat_weights||defaultWeights[name]||defaultWeights["Hybrid / Adaptive"];}
  function getLevels(daemon){
    var src=state.levels.filter(l=>l.daemon_name===daemon);
    return Array.from({length:10},(_,i)=>i+1).map(lvl=>src.find(l=>Number(l.level)===lvl)||{level:lvl,daemon_name:daemon,powers:[]});
  }
  function choices(daemon,level){
    return state.powers.filter(p=>p.daemon_name===daemon && Number(p.level)===level && p.power_name);
  }
  function synergy(picks,candidate,doc){
    if(!candidate)return 0;
    var s=0;
    for(var p of picks)for(var rule of state.rules){
      if((rule.doctrine_name||rule.doctrine) && (rule.doctrine_name||rule.doctrine)!==doc)continue;
      if(pair(p.category,candidate.category)===pair(rule.category_a||rule.a,rule.category_b||rule.b))s+=Number(rule.bonus)||0;
    }
    return s;
  }
  function statPowerAffinity(stat,power){
    if(!power)return 0;
    var txt=((power.power_name||"")+" "+(power.abilities||"")).toLowerCase();
    var score=0;
    if(stat==="Firewall"){
      if(/firewall\s+as\s+force|uses?\s+(its|own|their)?\s*firewall\s+as\s+force/.test(txt))score+=4.4;
      else if(/firewall|blocks?\s+\d|shield|barrier|reflect|guard/.test(txt))score+=1.4;
    }
    if(stat==="Integrity"&&/integrity|restor|repa|heal|surviv|regen/.test(txt))score+=2.2;
    if(stat==="Clock"&&/clock|first|speed|faster|slower|tempo|initiative|quick|turn order/.test(txt))score+=2.25;
    if(stat==="Force"&&/force|power \d+|damage|hit|attack|strike|blast|pierc/.test(txt))score+=1.75;
    return score;
  }
  function scorePower(power,doc){
    if(!power)return 0;
    var w=profile(doc).weights||{};
    var score=Number(w[power.category]||0)*2;
    var txt=((power.power_name||"")+" "+(power.abilities||"")).toLowerCase();
    var cues={
      "Strong Offense":/power \d+|damage|double|strike|hit|force/,
      "Strong Defense":/block|firewall|resist|reduce|integrity|shield/,
      "Control & Debuffs":/clock|slow|stun|force -|cannot|lock|disable|vanish|weaken/,
      "Healing & Buffs":/heal|restor|repa|buff|increase|boost|integrity/,
      "Protection":/guard|barrier|shield|wall|block|cannot|prevent|firewall/,
      "Stealth":/stealth|invisib|hidden|conceal|cloak|shadow|ghost|undetect|silent|sneak|evad|vanish|disappear|unseen|mask|ambush|blind|trace|detect|jam|disrupt|decoy|distract|divert|misdirect/
    };
    if(cues[doc]&&cues[doc].test(txt))score+=doc==="Stealth"?3.4:1.1;
    if(doc==="Stealth"){
      if(/stealth|invisib|hidden|conceal|cloak|shadow|undetect|silent|sneak|evad|vanish|disappear|unseen|mask|ambush/.test(txt))score+=3.8;
      if(/trace|detect|jam|blind|distract|divert|misdirect|decoy|disable|disrupt|lockdown/.test(txt))score+=2;
      if(power.category==="Hit"&&!/silent|unseen|stealth|ambush|backstab/.test(txt))score-=1.5;
    }
    if(window.RHPowerAnalysis)score+=window.RHPowerAnalysis.traitScore(power,doc)*0.9;
    return score;
  }
  function bonusStat(stat,counts,doc,move,picks){
    var w=statWeights(doc);
    var score=Number(w[stat]||0)*1.65;
    score+=statPowerAffinity(stat,move);
    for(var p of picks.slice(-3))score+=statPowerAffinity(stat,p)*.28;
    if(doc==="Hybrid / Adaptive")score-=counts[stat]*1.5;
    else if(counts[stat]>=5)score-=(counts[stat]-4)*.8;
    if(doc==="Stealth"&&stat==="Clock"&&move&&/stealth|invisib|hidden|conceal|cloak|shadow|evad|vanish|undetect|silent/.test((move.power_name+" "+(move.abilities||"")).toLowerCase()))score+=1.3;
    return score;
  }

  // Each daemon may only retain four active powers. A new move fills a free
  // slot or replaces one occupied slot. Skipping preserves the loadout.
  const MAX_SLOTS=4;
  const PLAN_CACHE=new Map();
  const EQUIPPED_CACHE=new Map();
  function equippedScore(active,doc){
    const key=doc+"|"+active.map(p=>String(p.id)).sort().join(",");
    if(EQUIPPED_CACHE.has(key))return EQUIPPED_CACHE.get(key);
    let score=0;
    for(let i=0;i<active.length;i++){
      score+=scorePower(active[i],doc);
      for(let j=0;j<i;j++)score+=synergy([active[j]],active[i],doc);
    }
    const kinds=new Set(active.map(p=>p.category).filter(Boolean));
    score+=kinds.size*1.5;
    if(doc==="Hybrid / Adaptive")score+=kinds.size*2;
    if(window.RHPowerAnalysis){
      const candidates=window.RHPowerAnalysis.lineupCombos(active,{sameDaemon:true});
      const bestByPair=new Map();
      for(const c of candidates){
        const k=[String(c.first.id),String(c.second.id)].sort().join("|");
        if(!bestByPair.has(k)||c.weight>bestByPair.get(k))bestByPair.set(k,c.weight);
      }
      score+=[...bestByPair.values()].sort((a,b)=>b-a).slice(0,3).reduce((t,v)=>t+v*0.85,0);
    }
    if(EQUIPPED_CACHE.size>65000)EQUIPPED_CACHE.clear();
    EQUIPPED_CACHE.set(key,score);
    return score;
  }
  function abilityAffinity(active,stats){
    let score=0;
    for(const p of active)for(const k of STATS)score+=statPowerAffinity(k,p)*(stats[k]||0)*.14;
    return score;
  }
  function allocate(active,move,slot){
    let result=active.slice();
    if(!move)return result;
    if(result.some(x=>String(x.id)===String(move.id)))return result;
    if(result.length<MAX_SLOTS)result.push(move);
    else if(slot>=0&&slot<MAX_SLOTS)result[slot]=move;
    return result;
  }
  function actionsFor(active,moves){
    const actions=[{move:null,replace:-1}];
    for(const move of moves){
      if(active.some(x=>String(x.id)===String(move.id)))continue;
      if(active.length<MAX_SLOTS)actions.push({move,replace:-1});
      else for(let i=0;i<MAX_SLOTS;i++)actions.push({move,replace:i});
    }
    return actions;
  }
  function plan(daemon,doctrine){
    const doc=doctrine||"Hybrid / Adaptive";
    const key=daemon+"|"+doc;
    if(PLAN_CACHE.has(key))return PLAN_CACHE.get(key);
    let beam=[{active:[],counts:totals(),steps:[],score:0}];
    for(let level=1;level<=10;level++){
      const opts=choices(daemon,level);
      const next=[];
      for(const path of beam){
        const actions=actionsFor(path.active,opts);
        for(const action of actions){
          const active=allocate(path.active,action.move,action.replace);
          const prevPower=equippedScore(path.active,doc);
          const powerDelta=equippedScore(active,doc)-prevPower;
          for(const stat of STATS){
            const counts={...path.counts};counts[stat]++;
            const newAffinity=abilityAffinity(active,counts);
            const oldAffinity=abilityAffinity(path.active,path.counts);
            const score=path.score+powerDelta*2+
              bonusStat(stat,path.counts,doc,action.move,active)+
              (newAffinity-oldAffinity);
            next.push({
              active,counts,score,
              steps:path.steps.concat([{level,stat,move:action.move,
                replace:action.replace,
                action:action.move?(path.active.length<MAX_SLOTS?"add":"replace"):"skip",
                active:active.slice()}])
            });
          }
        }
      }
      // Keep diverse beams instead of crowding out future strategic paths
      // with duplicate loadouts/stat distributions.
      next.sort((a,b)=>b.score-a.score);
      const selected=[],keys=new Set();
      for(const x of next){
        const k=x.active.map(p=>p.id).sort().join(",")+"|"+STATS.map(t=>x.counts[t]).join(",");
        if(keys.has(k))continue;
        keys.add(k);selected.push(x);
        if(selected.length>=110)break;
      }
      beam=selected;
    }
    const best=beam[0]||{active:[],counts:totals(),steps:[],score:0};
    const result={...best,daemon,doctrine:doc,slots:best.active.length,finalPowers:best.active.slice()};
    PLAN_CACHE.set(key,result);
    return result;
  }
  function equippedHTML(active){
    let out='<div class="rh-final-title">FINAL EQUIPPED POWERS <span>'+active.length+'/4 SLOTS</span></div>';
    out+='<div class="rh-equipped-grid">';
    for(let i=0;i<MAX_SLOTS;i++){
      const p=active[i];
      out+='<div class="rh-equipped-slot"><small>SLOT '+(i+1)+'</small>'+
        (p?'<strong>'+esc(p.power_name)+'</strong><em>'+esc(p.category||"Unclassified")+'</em><p>'+esc(p.abilities||"Ability description pending")+'</p>':
        '<span class="muted">Empty</span>')+'</div>';
    }
    return out+'</div>';
  }
  function choicesHtml(c){
    const p=c.move;
    const label=c.action==="skip"?"SKIP - keep the power the same":
      c.action==="replace"?"REPLACE SLOT "+(c.replace+1):"ADD TO FREE SLOT";
    return '<div class="rh-level"><div class="rh-level-number">LV '+c.level+'</div>'+
      '<div class="rh-level-main"><div class="rh-stat-grant"><span>+1 '+esc(c.stat)+'</span><small>'+esc(tips[c.stat])+'</small></div>'+
      '<small class="rh-move-tag">'+esc(label)+'</small>'+
      (p?'<strong>'+esc(p.power_name)+'</strong><div>'+esc(p.abilities||"Ability details pending")+'</div>':
        '<span class="muted">Existing powers remain equipped.</span>')+
      '</div></div>';
  }
  function breakdown(steps,doc,manual,warning){
    const equipped=steps.length?steps[steps.length-1].active||[]:[];
    const count=totals(),cc={};
    for(const s of steps)if(s.stat&&count[s.stat]!=null)count[s.stat]++;
    for(const p of equipped)cc[p.category||"Unclassified"]=(cc[p.category||"Unclassified"]||0)+1;
    const scores=state.profiles.map(pr=>{
      let score=equippedScore(equipped,pr.name);
      const w=statWeights(pr.name);
      for(const stat of STATS)score+=(count[stat]||0)*Number(w[stat]||0);
      score+=abilityAffinity(equipped,count);
      return {name:pr.name,score};
    }).sort((a,b)=>b.score-a.score);
    const identity=doc||scores[0]?.name||"Unknown";
    const missed=CATS.filter(c=>!cc[c]);
    const changes=steps.filter(s=>s.move).length;
    const skips=steps.filter(s=>s.action==="skip").length;
    const missing=equipped.filter(p=>!p.category||!p.abilities).length;
    const pairs=[];
    for(let i=0;i<equipped.length;i++)for(let j=i+1;j<equipped.length;j++)
      for(const rule of state.rules)
        if(pair(equipped[i].category,equipped[j].category)===pair(rule.category_a||rule.a,rule.category_b||rule.b))
          pairs.push(rule.rationale||rule.reason);
    const lines=[
      (manual?"Closest final build identity: ":"Recommended doctrine: ")+identity,
      "FOUR-SLOT FINAL LOADOUT\n"+equipped.length+"/4 equipped"+
        " · "+changes+" moves selected during progression"+
        " · "+skips+" skip decisions",
      "STAT POINTS (LEVELS 1–10)\n"+STATS.map(k=>k+" "+count[k]).join(" · ")+" · "+
        steps.filter(s=>s.stat).length+"/10 assigned",
      "EQUIPPED POWER CATEGORIES\n"+
        (Object.entries(cc).map(([k,v])=>k+" ×"+v).join(", ")||"No active powers"),
      "EQUIPPED POWER SYNERGIES\n"+([...new Set(pairs)].slice(0,4).join(" • ")||
        "No strong category pairing among final equipped powers."),
      "COVERAGE GAPS\n"+(missed.join(", ")||"No categorical gaps"),
      "DESIGN RULE\nOnly the final four active powers count. Skipped levels keep the existing loadout; selecting a move after all slots are filled replaces an equipped move."
    ];
    if(window.RHPowerAnalysis){
      const analyzer=window.RHPowerAnalysis;
      const activeMatches=analyzer.lineupCombos(equipped,{sameDaemon:true});
      const shown=new Set();
      const named=[];
      for(const c of activeMatches){
        const key=[String(c.first.id),String(c.second.id)].sort().join("|");
        if(shown.has(key))continue;
        shown.add(key);named.push(c);
        if(named.length===4)break;
      }
      lines.push("DOCUMENTED POWER COMBINATIONS (FINAL FOUR)\n"+
        (named.map(c=>c.first.power_name+" → "+c.second.power_name+
          " — "+c.name+": "+c.why).join("\n")||"No specific mechanism-level pairings in the four currently equipped moves."));
      const altNames=scores.filter(x=>x.name!==identity).slice(0,4).map(x=>x.name);
      if(altNames.length)lines.push("OTHER PATH IDENTITIES\n"+altNames.join(" • ")+
        "\nThese match aspects of this loadout; selecting a doctrine generates its own optimized four-slot build.");
      const daemon=equipped[0]?.daemon_name||$("daemonSelect")?.value;
      const pool=state.powers.filter(p=>p.daemon_name===daemon&&p.power_name);
      const support=analyzer.pathSupport(pool,identity);
      if(!support.supported)lines.push("DOCTRINE SUPPORT WARNING\\n"+
        support.reason+" Missing: "+support.missing.join("; ")+
        "\\nThe optimizer will still produce a provisional loadout, but should not be read as documented support for the core mechanic.");
      const routes=analyzer.routePossibilities(pool,state.profiles,7)
        .filter(route=>route.name!==identity);
      if(routes.length)lines.push("MORE SOURCE-SUPPORTED PATHS FOR "+daemon.toUpperCase()+
        "\\n"+routes.map(r=>r.name).join(" • ")+
        "\\nThese are candidate build paths using the current complete catalog, not free additional active powers.");
      const activeIds=new Set(equipped.map(p=>String(p.id)));
      const alternatives=analyzer.catalogueCombos(pool,identity,20)
        .filter(c=>!(activeIds.has(String(c.first.id))&&activeIds.has(String(c.second.id))))
        .slice(0,3);
      if(alternatives.length)lines.push("ALTERNATIVE TWO-POWER ROUTES\n"+
        alternatives.map(c=>c.first.power_name+" (Lv "+c.first.level+") → "+
          c.second.power_name+" (Lv "+c.second.level+") — "+c.name).join("\n")+
        "\nThese are options, not extra active slots; equip both within the four-slot limit.");
    }
    if(equipped.some(p=>/firewall\s+as\s+force/i.test(p.abilities||"")))
      lines.push("STAT INTERACTION\nA final equipped move uses Firewall as Force.");
    if(missing)lines.push("DATA CONFIDENCE\n"+missing+" final power(s) have incomplete descriptions/categories.");
    if(warning)lines.push("UNRESOLVED CHOICES\n"+warning);
    lines.push("RATING NOTE\nStat weighting and power synergy are design heuristics, not undisclosed combat formulas.");
    $("analysisOutput").textContent=lines.join("\n\n");
    $("pathStatus").textContent=equipped.length+"/4 EQUIPPED · "+steps.filter(s=>s.stat).length+" STAT POINTS";
  }
  function renderRecommended(daemon,doc){
    const best=plan(daemon,doc);
    $("buildPath").classList.remove("empty");
    $("buildPath").innerHTML='<div class="rh-build-key">One stat point per level. Choose a new move, skip to keep powers unchanged, or replace an equipped power when all four slots are filled.</div>'+
      equippedHTML(best.finalPowers)+best.steps.map(choicesHtml).join("");
    $("analyzeBtn").classList.add("hidden");
    breakdown(best.steps,doc,false);
  }
  function renderManual(daemon){
    let out='<div class="rh-build-key">One stat point each level. Selecting Skip preserves the current four-slot loadout. Replacing a power is required after all four slots are filled.</div>'+
      '<div id="rhManualFinal"></div>';
    for(let level=1;level<=10;level++){
      const moves=choices(daemon,level);
      out+='<div class="rh-level"><div class="rh-level-number">LV '+level+'</div>'+
        '<div class="rh-manual-controls"><label>Stat point<select class="rh-stat-select" data-level="'+level+'"><option value="">Choose stat…</option>'+
        STATS.map(k=>'<option value="'+k+'">+1 '+k+'</option>').join("")+'</select></label>'+
        '<label>Move decision<select class="rh-move-select" data-level="'+level+'">'+
        '<option value="">Skip - keep the power the same</option>'+
        moves.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.power_name)+' — '+esc(p.category||"Unclassified")+'</option>').join("")+
        '</select></label><label class="rh-replace-wrap hidden" data-level="'+level+'">Replace equipped power<select class="rh-replace-select" data-level="'+level+'"><option value="">Choose occupied slot…</option></select></label></div></div>';
    }
    $("buildPath").innerHTML=out;
    $("buildPath").classList.remove("empty");
    $("analyzeBtn").classList.remove("hidden");
    $("pathStatus").textContent="MANUAL · FOUR ACTIVE SLOTS";
    $("analysisOutput").textContent="Choose a stat and optionally a move at each level. Skip is available at every level. Replace an occupied slot when the loadout is full.";
    document.querySelectorAll(".rh-move-select,.rh-replace-select").forEach(el=>{
      el.addEventListener("change",updateManualLoadout);
    });
    updateManualLoadout();
  }
  function readManual(updateUI){
    const steps=[],active=[],warnings=[];
    for(let level=1;level<=10;level++){
      const stat=document.querySelector('.rh-stat-select[data-level="'+level+'"]')?.value||"";
      const moveId=document.querySelector('.rh-move-select[data-level="'+level+'"]')?.value||"";
      const replacement=document.querySelector('.rh-replace-select[data-level="'+level+'"]');
      const wrapper=document.querySelector('.rh-replace-wrap[data-level="'+level+'"]');
      const move=state.powers.find(p=>String(p.id)===moveId&&Number(p.level)===level)||null;
      const needsReplace=!!move&&active.length>=MAX_SLOTS&&!active.some(p=>String(p.id)===String(move.id));
      if(updateUI&&wrapper){
        wrapper.classList.toggle("hidden",!needsReplace);
        if(needsReplace&&replacement){
          const old=replacement.value;
          replacement.innerHTML='<option value="">Choose occupied slot…</option>'+
            active.map((p,i)=>'<option value="'+i+'">Slot '+(i+1)+' — '+esc(p.power_name)+'</option>').join("");
          if(active[Number(old)]&&old!=="")replacement.value=old;
        }
      }
      let action="skip",replace=-1;
      if(move&&!active.some(p=>String(p.id)===String(move.id))){
        if(active.length<MAX_SLOTS){active.push(move);action="add";}
        else if(replacement&&replacement.value!==""){
          replace=Number(replacement.value);active[replace]=move;action="replace";
        }else warnings.push("Level "+level+": select a power slot to replace before equipping "+move.power_name+".");
      }else if(move)warnings.push("Level "+level+": this power is already equipped; it remains unchanged.");
      steps.push({level,stat,move:action==="skip"?null:move,action,replace,active:active.slice()});
    }
    return {steps,active:active.slice(),warnings};
  }
  function updateManualLoadout(){
    const m=readManual(true);
    const holder=$("rhManualFinal");
    if(holder)holder.innerHTML=equippedHTML(m.active)+
      (m.warnings.length?'<div class="rh-build-warning">'+esc(m.warnings.join(" "))+'</div>':'');
    $("pathStatus").textContent=m.active.length+"/4 EQUIPPED · MANUAL";
  }
  function analyzeManual(){
    const m=readManual(true);
    breakdown(m.steps,null,true,m.warnings.join(" "));
  }
  window.RHBuild={
    setData:function(d){state=d;PLAN_CACHE.clear();EQUIPPED_CACHE.clear();},
    plan:plan,
    capacity:MAX_SLOTS,
    recommend:renderRecommended,
    manual:renderManual,
    analyzeManual:analyzeManual
  };
})();