(function(){
  "use strict";
  // DAEMON SYNERGY // jⒶ883rw0c%7C<
  // Read-only team analysis; never modifies the catalog, inventory, or account data.
  const DAEMONS=["Ghost","Rot","Leo","Pyre","Frost","Swarm","Bastion","Jolt","Darkwall","Custodian"];
  const ALIASES={Jolt:["Jolt","Volt"],Darkwall:["Darkwall","Blackwall"],Custodian:["Custodian"]};
  const CATS=["Hit","Weaken","Guard","Heal","Wall","Boost","Control"];
  const STATS=["Integrity","Firewall","Force","Clock"];
  const ROLE={
    Hit:"damage pressure",Weaken:"target debuffs",Guard:"damage prevention",
    Heal:"recovery",Wall:"barrier / node pressure",Boost:"buff support",Control:"control / denial"
  };
  const FALLBACK=[
    {name:"Strong Offense",weights:{Hit:5,Boost:3,Weaken:2},stat_weights:{Force:5,Clock:3,Firewall:1,Integrity:1}},
    {name:"Strong Defense",weights:{Guard:5,Heal:4,Wall:4},stat_weights:{Firewall:5,Integrity:4.5,Clock:1.5,Force:.7}},
    {name:"Control & Debuffs",weights:{Control:5,Weaken:5,Wall:2},stat_weights:{Clock:5,Force:2,Firewall:1.6,Integrity:1}},
    {name:"Healing & Buffs",weights:{Heal:5,Boost:5,Guard:2},stat_weights:{Integrity:5,Firewall:3.4,Clock:1.5,Force:1}},
    {name:"Protection",weights:{Wall:5,Guard:5,Heal:3,Control:3},stat_weights:{Firewall:5,Integrity:4.2,Clock:2.3,Force:.5}},
    {name:"Stealth",weights:{Hit:1,Weaken:4,Guard:2,Heal:0,Wall:1,Boost:2,Control:5},stat_weights:{Integrity:1,Firewall:2,Force:1.5,Clock:5}},
    {name:"Condition Warfare",weights:{"Hit":4,"Weaken":5,"Guard":1,"Heal":1,"Wall":1,"Boost":2,"Control":3},stat_weights:{"Integrity":1,"Firewall":1,"Force":4,"Clock":4}},
    {name:"Tempo / Initiative",weights:{"Hit":4,"Weaken":3,"Guard":1,"Heal":0,"Wall":0,"Boost":5,"Control":3},stat_weights:{"Integrity":1,"Firewall":1,"Force":3,"Clock":5}},
    {name:"Firewall Assault",weights:{"Hit":4,"Weaken":2,"Guard":4,"Heal":2,"Wall":4,"Boost":4,"Control":1},stat_weights:{"Integrity":3,"Firewall":5,"Force":2,"Clock":1}},
    {name:"Attrition / Leech",weights:{"Hit":3,"Weaken":4,"Guard":3,"Heal":5,"Wall":1,"Boost":1,"Control":2},stat_weights:{"Integrity":5,"Firewall":3,"Force":2,"Clock":1}},
    {name:"Lockdown / Containment",weights:{"Hit":2,"Weaken":4,"Guard":2,"Heal":0,"Wall":3,"Boost":1,"Control":5},stat_weights:{"Integrity":2,"Firewall":3,"Force":1,"Clock":5}},
    {name:"Blackwall Breach",weights:{"Hit":4,"Weaken":2,"Guard":3,"Heal":1,"Wall":5,"Boost":3,"Control":2},stat_weights:{"Integrity":2,"Firewall":5,"Force":4,"Clock":1}},
    {name:"Relay / Handoff",weights:{"Hit":1,"Weaken":2,"Guard":3,"Heal":3,"Wall":1,"Boost":5,"Control":3},stat_weights:{"Integrity":3,"Firewall":3,"Force":1,"Clock":4}},
    {name:"Execution / Finisher",weights:{"Hit":5,"Weaken":4,"Guard":0,"Heal":1,"Wall":0,"Boost":2,"Control":3},stat_weights:{"Integrity":1,"Firewall":1,"Force":5,"Clock":4}},
    {name:"Counterstrike",weights:{"Hit":4,"Weaken":2,"Guard":5,"Heal":3,"Wall":2,"Boost":2,"Control":1},stat_weights:{"Integrity":4,"Firewall":4,"Force":3,"Clock":1}},
    {name:"Momentum / Buff Stack",weights:{Hit:5,Weaken:1,Guard:2,Heal:1,Wall:0,Boost:5,Control:0},stat_weights:{Integrity:1,Firewall:3,Force:4,Clock:3}},
    {name:"Hybrid / Adaptive",weights:{Hit:2,Weaken:2,Guard:2,Heal:2,Wall:2,Boost:2,Control:2},
      stat_weights:{Integrity:3,Firewall:3,Force:3,Clock:3}}
  ];
  const PAIRS=[
    ["Boost","Hit","boosts supporting offensive moves"],
    ["Weaken","Hit","debuffs opening damage windows"],
    ["Guard","Wall","layered prevention and barriers"],
    ["Heal","Guard","sustain and mitigation"],
    ["Control","Weaken","lockdown plus debuffs"],
    ["Heal","Boost","healing and offensive support"],
    ["Wall","Control","space denial and restriction"]
  ];
  const $=id=>document.getElementById(id);
  const escape=v=>String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const sum=x=>x.reduce((a,b)=>a+b,0);
  const maxCat=vec=>Object.keys(vec).sort((a,b)=>vec[b]-vec[a])[0];
  let data={powers:[],levels:[],buildProfiles:[],synergyRules:[]};

  function latest(){
    if(window.RaisingHellApp?.getData){
      const live=window.RaisingHellApp.getData();
      if(live&&Array.isArray(live.powers))data=live;
    }
    return data;
  }
  function profiles(){
    const live=latest().buildProfiles||[];
    return live.length?live:FALLBACK;
  }
  function nameMatches(name,powerName){
    return (ALIASES[name]||[name]).some(n=>n.toLowerCase()===String(powerName||"").toLowerCase());
  }
  function known(name,doctrine){
    const catalogue=(latest().powers||[]).filter(p=>nameMatches(name,p.daemon_name)&&p.power_name);
    const actual=catalogue.find(p=>nameMatches(name,p.daemon_name))?.daemon_name||name;
    // Only the four final equipped powers enter team role, coverage and synergy.
    // Project build planner implements level-by-level skip/replacement and stats.
    const plan=window.RHBuild?.plan?.(actual,doctrine||"Hybrid / Adaptive");
    const list=plan?.finalPowers?.slice(0,4)||catalogue.slice(0,4);
    const counts=Object.fromEntries(CATS.map(c=>[c,0]));
    const abilities=[];
    list.forEach(p=>{if(p.category in counts)counts[p.category]++;if(p.abilities)abilities.push(String(p.abilities));});
    const total=sum(Object.values(counts));
    const vec=Object.fromEntries(CATS.map(c=>[c,total?counts[c]/total:0]));
    const levels=new Set(catalogue.map(p=>Number(p.level)));
    const unclassified=list.length-total;
    return {name,list,counts,vec,total,levels,abilities,ready:total>0,
      catalogueCount:catalogue.length,slotCount:list.length,unclassified,
      stats:plan?.counts||null,finalPowers:list,
      caveat:name==="Jolt"&&catalogue.some(p=>p.daemon_name==="Volt")?
        "Jolt evaluated using existing Volt power rows.":null
    };
  }
  function doctrineScore(powerCounts,doctrine){
    if(!doctrine)return 0;
    const p=profiles().find(x=>x.name===doctrine);
    if(!p)return 0;
    const weights=p.weights||{};
    return CATS.reduce((score,c)=>score+Number(powerCounts.vec[c]||0)*Number(weights[c]||0),0)/5;
  }
  function desiredVector(doctrine){
    const p=profiles().find(x=>x.name===doctrine);
    if(!p)return null;
    const w=p.weights||{},max=Math.max(1,...CATS.map(c=>Number(w[c]||0)));
    return Object.fromEntries(CATS.map(c=>[c,Number(w[c]||0)/max]));
  }
  function dominantCategories(x){
    return CATS.filter(c=>x.vec[c]>=.17).sort((a,b)=>x.vec[b]-x.vec[a]);
  }
  function mechanicalLinks(a,b){
    const engine=window.RHPowerAnalysis;
    if(!engine)return [];
    const links=[];
    for(const left of a.finalPowers||[])for(const right of b.finalPowers||[]){
      for(const match of engine.combinations(left,right,{sameDaemon:false})){
        links.push({...match,
          fromDaemon:nameMatches(a.name,match.first.daemon_name)?a.name:b.name,
          toDaemon:nameMatches(b.name,match.second.daemon_name)?b.name:a.name});
      }
    }
    const unique=new Map();
    for(const c of links){
      const k=c.id+"|"+String(c.first.id)+"|"+String(c.second.id);
      if(!unique.has(k)||unique.get(k).weight<c.weight)unique.set(k,c);
    }
    return [...unique.values()].sort((x,y)=>y.weight-x.weight).slice(0,7);
  }
  function pairScore(a,b,doctrineA,doctrineB){
    // Distinct roles and ability-based two-way combo score, with overlap penalty.
    let complement=0,overlap=0,combo=0;
    const av=a.vec,bv=b.vec;
    for(const cat of CATS){
      complement+=(av[cat]+bv[cat]>0?Math.max(av[cat],bv[cat]):0);
      overlap+=Math.min(av[cat],bv[cat]);
    }
    for(const [left,right] of PAIRS){
      combo+=(av[left]*bv[right]+bv[left]*av[right]);
    }
    const doctrineFit=(doctrineScore(a,doctrineA)+doctrineScore(b,doctrineB))/2;
    const defensive=(Math.max(av.Guard,bv.Guard)+Math.max(av.Heal,bv.Heal)+Math.max(av.Wall,bv.Wall))/3;
    // Normalize around a 0-100 comparative index, not a guaranteed game win-rate.
    return Math.max(0,Math.min(100,Math.round(26+Math.max(0,complement-1)*20+combo*35+defensive*10+doctrineFit*14-overlap*8)));
  }
  function teamScore(members){
    const ready=members.filter(m=>m.stats.ready);
    if(ready.length<2)return null;
    const pairings=[];
    for(let i=0;i<ready.length;i++)for(let j=i+1;j<ready.length;j++){
      const specific=mechanicalLinks(ready[i].stats,ready[j].stats);
      const benefit=Math.min(17,Math.round(specific.slice(0,3).reduce((acc,c)=>acc+c.weight,0)*.6));
      const baseline=pairScore(ready[i].stats,ready[j].stats,ready[i].doctrine,ready[j].doctrine);
      pairings.push({a:ready[i],b:ready[j],score:Math.min(100,baseline+benefit),specific});
    }
    const cats=Object.fromEntries(CATS.map(c=>[c,ready.reduce((acc,m)=>acc+m.stats.vec[c],0)/ready.length]));
    const active=[];
    for(const pair of pairings){
      for(const [a,b,rationale] of PAIRS){
        const v=pair.a.stats.vec[a]*pair.b.stats.vec[b]+pair.b.stats.vec[a]*pair.a.stats.vec[b];
        if(v>.018)active.push({what:rationale,weight:v});
      }
    }
    active.sort((a,b)=>b.weight-a.weight);
    return {
      index:Math.round(sum(pairings.map(p=>p.score))/pairings.length),
      coverage:cats,
      pairs:pairings,
      combos:[...new Set(active.map(x=>x.what))].slice(0,4),
      powerCombos:pairings.flatMap(p=>p.specific).sort((a,b)=>b.weight-a.weight).slice(0,8),
      observed:ready.length,
      possible:members.length
    };
  }
  function readSelection(){
    return [1,2,3].map(i=>({
      slot:i,daemon:$("synDaemon"+i).value,
      doctrine:$("synDoctrine"+i).value
    })).filter(x=>x.daemon).map(m=>({...m,stats:known(m.daemon,m.doctrine)}));
  }
  function displaySelection(members){
    const output=$("synergyOutput");
    const notes=$("synergyStatus");
    if(members.length<2){
      notes.textContent="Choose at least two different daemons to analyze the team.";
      output.innerHTML='<div class="synergy-empty">Select two or three daemons to unlock the team analysis.</div>';
      return;
    }
    if(new Set(members.map(x=>x.daemon)).size!==members.length){
      notes.textContent="Each daemon can only occupy one team slot.";
      output.innerHTML='<div class="synergy-empty">Choose different daemon types in each slot.</div>';
      return;
    }
    const score=teamScore(members);
    const ready=members.filter(m=>m.stats.ready);
    const pending=members.filter(m=>!m.stats.ready);
    const allC=Object.fromEntries(CATS.map(c=>[c,0]));
    const dominant={};
    ready.forEach(m=>{for(const c of CATS)allC[c]+=m.stats.vec[c];dominant[m.daemon]=dominantCategories(m.stats);});
    const coverage=CATS.filter(c=>allC[c]>=.20).sort((a,b)=>allC[b]-allC[a]);
    const gaps=CATS.filter(c=>allC[c]<.13);
    const boosts=ready.filter(m=>m.stats.vec.Boost>=.12);
    const damage=ready.filter(m=>m.stats.vec.Hit>=.2);
    const sustain=ready.filter(m=>m.stats.vec.Heal>=.12||m.stats.vec.Guard>=.18);
    const pressure=ready.filter(m=>m.stats.vec.Weaken>=.12||m.stats.vec.Control>=.14);
    const strengths=[];
    if(boosts.length&&damage.length&&boosts.some(x=>damage.some(y=>x.daemon!==y.daemon)))strengths.push("Damage setup: one daemon can support another's offensive moves.");
    if(sustain.length&&damage.length&&sustain.some(x=>damage.some(y=>x.daemon!==y.daemon)))strengths.push("Frontline support: defensive or recovery moves complement offensive pressure.");
    if(pressure.length&&damage.length&&pressure.some(x=>damage.some(y=>x.daemon!==y.daemon)))strengths.push("Control-to-strike sequencing: debuffs or denial may create attack openings.");
    if(coverage.length>=5)strengths.push("Broad category coverage: multiple combat functions are represented.");
    if(score?.combos.length)strengths.push(...score.combos.slice(0,2).map(x=>"Potential interaction: "+x+"."));
    if(!strengths.length)strengths.push("The final equipped moves provide some shared pressure, but no clear cross-role combo dominates.");

    const weaknesses=[];
    if(!sustain.length)weaknesses.push("Limited protection/recovery: few documented Guard or Heal options in this team.");
    if(allC.Control<.13&&allC.Weaken<.13)weaknesses.push("Limited lockdown or debuffs against hostile runners.");
    if(allC.Hit<.25)weaknesses.push("Low documented direct-damage coverage.");
    if(gaps.length)weaknesses.push("Thin or absent roles: "+gaps.map(c=>ROLE[c]).join(", ")+".");
    if(pending.length)weaknesses.push("Uncertain: "+pending.map(x=>x.daemon).join(", ")+" has no documented final four-slot loadout yet; its contribution cannot be reliably scored.");
    if(score&&score.pairs.some(p=>p.score<45))weaknesses.push("Some pairings share roles without offering strong cross-category setup.");
    if(!weaknesses.length)weaknesses.push("No obvious category gap in the current moves; effectiveness still depends on level, choices and encounter.");

    const lines=[];
    if(score)lines.push('<div class="synergy-metric"><strong>'+score.index+'<small>/ 100</small></strong><div><span>RELATIVE TEAM FIT</span><p>Based only on each daemon’s final four equipped powers after levels 1–10, including skips and replacements. Comparative heuristic, not a win-rate.</p></div></div>');
    else lines.push('<div class="synergy-note">Provisional analysis: fewer than two selected daemons have documented powers. Role scoring will activate when their catalogue entries exist.</div>');
    lines.push('<div class="synergy-members">'+members.map(m=>{
      const roles=m.stats.ready?dominant[m.daemon].slice(0,3).map(c=>ROLE[c]).join(" · ")||"Unclassified":"Move data pending";
      return '<div class="synergy-member"><div><b>'+escape(m.daemon)+'</b><span>'+escape(m.doctrine||"Doctrine: None (balanced loadout)")+'</span></div><small>'+escape(roles)+'</small><small>'+m.stats.slotCount+'/4 final active powers · '+m.stats.catalogueCount+' catalogue choices</small>'+
        '<small>'+m.stats.finalPowers.map(p=>escape(p.power_name)).join(' • ')+(m.stats.caveat?' · '+escape(m.stats.caveat):'')+'</small></div>';
    }).join("")+'</div>');
    if(score){
      lines.push('<div class="synergy-section"><h3>PAIR COMPLEMENT</h3><div class="synergy-pairs">'+score.pairs.map(p=>{
        return '<div><b>'+escape(p.a.daemon)+' + '+escape(p.b.daemon)+'</b><span>'+p.score+' / 100</span><div class="synergy-meter"><i style="width:'+p.score+'%"></i></div></div>';
      }).join("")+'</div></div>');
    }
    if(score){
      const documented=(score.powerCombos||[]).slice(0,6);
      lines.push('<div class="synergy-section synergy-power-links"><h3>POWER-TO-POWER COMBO SUGGESTIONS</h3>'+
        (documented.length?'<div class="synergy-power-list">'+documented.map(c=>
          '<div class="synergy-power-link"><strong>'+escape(c.name)+'</strong>'+
          '<div class="synergy-power-pair">'+escape(c.fromDaemon)+' · '+escape(c.first.power_name)+
          ' → '+escape(c.toDaemon)+' · '+escape(c.second.power_name)+'</div>'+
          '<p>'+escape(c.why)+'</p></div>').join("")+'</div>':
          '<p class="muted">No specific cross-daemon mechanical pairing is documented among the selected final four-slot loadouts. The category-level complement score still applies.</p>')+
        '<p class="muted synergy-combo-warning">Only equipped powers count. Timing, duration, swap rules and prerequisites can affect whether a suggested sequence works in combat.</p></div>');
    }
    lines.push('<div class="synergy-two"><section class="synergy-section"><h3>STRENGTHS</h3><ul>'+strengths.map(x=>'<li>'+escape(x)+'</li>').join("")+'</ul></section>'+
      '<section class="synergy-section"><h3>WEAKNESSES</h3><ul>'+weaknesses.map(x=>'<li>'+escape(x)+'</li>').join("")+'</ul></section></div>');

    const alternatives=findAlternatives(members,score);
    let altHtml='<div class="synergy-section"><h3>ALTERNATIVES FOR YOUR PLAYSTYLE</h3>';
    if(alternatives.length)altHtml+='<p class="muted">Keeping the first daemon as your anchor, these substitutes can improve the modeled balance of moves and selected doctrines.</p>'+
      '<div class="synergy-alts">'+alternatives.map(a=>'<div><div><b>'+escape(a.name)+'</b><span>'+escape(a.doctrine||"None")+'</span></div><p>Replace '+escape(a.replaces)+'. '+escape(a.reason)+'</p><small>Suggested team fit '+a.score+'/100'+(score?' · '+(a.score-score.index>=0?'+':'')+(a.score-score.index)+' vs. selected team':'')+'</small></div>').join("")+'</div>';
    else altHtml+='<p class="muted">No stronger four-slot final loadout replacement was supported by the currently documented powers. Try changing a doctrine or adding powers for upcoming daemons.</p>';
    altHtml+='</div>';
    lines.push(altHtml);
    lines.push('<p class="synergy-disclaimer">Each daemon is modeled with four final active power slots (never every move learned across ten levels). Skip keeps existing powers; new moves may replace equipped slots. Results use current move data and optional doctrine weights, not unpublished combat formulas. Future types remain provisional.</p>');
    output.innerHTML=lines.join("");
    notes.textContent=score?members.length+" selected // "+ready.length+" with known powers // team analysis ready":
      members.length+" selected // "+ready.length+" with known powers // preliminary only";
  }
  function findAlternatives(members,current){
    if(!current||!members[0]?.stats.ready)return [];
    const anchor=members[0];
    const occupied=new Set(members.map(m=>m.daemon));
    const proposals=[];
    const analyzer=window.RHPowerAnalysis;
    const powers=latest().powers||[];
    // Cheap document-only prefilter first; optimize full four-slot paths
    // for the three most promising replacement scenarios, not every type.
    const candidates=[];
    for(let slot=1;slot<members.length;slot++){
      const doctrine=members[slot].doctrine||"";
      for(const name of DAEMONS){
        if(occupied.has(name))continue;
        const catalogue=powers.filter(p=>nameMatches(name,p.daemon_name)&&p.power_name);
        if(!catalogue.length)continue;
        const counts=Object.fromEntries(CATS.map(c=>[c,0]));
        catalogue.forEach(p=>{if(p.category in counts)counts[p.category]++;});
        const total=catalogue.length;
        let rough=0;
        for(const cat of CATS){
          const share=counts[cat]/Math.max(total,1);
          rough+=share*(1-(anchor.stats.vec[cat]||0))*7;
        }
        if(doctrine){
          const pr=profiles().find(p=>p.name===doctrine);
          if(pr)for(const cat of CATS)rough+=counts[cat]/Math.max(total,1)*Number(pr.weights?.[cat]||0);
        }
        if(analyzer){
          const support=analyzer.pathSupport(catalogue,doctrine||"Hybrid / Adaptive");
          if(!support.supported)rough-=6;
          const sample=anchor.stats.finalPowers||[];
          for(const a of sample){
            for(const b of catalogue){
              const hits=analyzer.combinations(a,b,{sameDaemon:false});
              if(hits.length)rough+=Math.max(...hits.map(x=>x.weight))*.035;
            }
          }
        }
        candidates.push({name,slot,doctrine,rough});
      }
    }
    candidates.sort((a,b)=>b.rough-a.rough);
    for(const candidate of candidates.slice(0,3)){
      const stats=known(candidate.name,candidate.doctrine);
      if(!stats.ready)continue;
      const lineup=members.map((m,i)=>i===candidate.slot?
        {...m,daemon:candidate.name,stats,doctrine:candidate.doctrine}:m);
      const check=teamScore(lineup);
      if(!check||check.index<current.index+3)continue;
      const chief=dominantCategories(stats)[0];
      proposals.push({
        name:candidate.name,doctrine:candidate.doctrine,
        replaces:members[candidate.slot].daemon,score:check.index,
        reason:"Documented "+(ROLE[chief]||"mixed coverage")+
          " may better complement "+anchor.daemon+
          (anchor.doctrine?"'s "+anchor.doctrine+" focus":"")+"."
      });
    }
    return proposals.sort((a,b)=>b.score-a.score).slice(0,3);
  }

  function refresh(){
    const opts=['<option value="">— Choose daemon —</option>'].concat(DAEMONS.map(name=>'<option value="'+name+'">'+name+'</option>')).join("");
    const ps=profiles(),docs=['<option value="">None — no doctrine</option>'].concat(ps.map(x=>'<option value="'+escape(x.name)+'">'+escape(x.name)+'</option>')).join("");
    [1,2,3].forEach(i=>{
      const daemon=$("synDaemon"+i),doctrine=$("synDoctrine"+i);
      if(!daemon||!doctrine)return;
      const a=daemon.value,b=doctrine.value;
      daemon.innerHTML=opts;doctrine.innerHTML=docs;
      if(DAEMONS.includes(a))daemon.value=a;
      if(ps.some(x=>x.name===b))doctrine.value=b;
      doctrine.disabled=!daemon.value;
    });
  }
  function update(){
    [1,2,3].forEach(i=>{$("synDoctrine"+i).disabled=!$("synDaemon"+i).value;});
    displaySelection(readSelection());
  }
  function initialize(){
    if(!$("synergyOutput"))return;
    latest();refresh();
    [1,2,3].forEach(i=>["synDaemon","synDoctrine"].forEach(prefix=>$(prefix+i).addEventListener("change",update)));
    $("synergyAnalyze").addEventListener("click",update);
    $("synergyReset").addEventListener("click",()=>{
      [1,2,3].forEach(i=>{$("synDaemon"+i).value="";$("synDoctrine"+i).value="";$("synDoctrine"+i).disabled=true;});
      update();
    });
    update();
  }
  window.RHSynergy={refresh:function(){latest();refresh();update();window.RHTeamRecommender?.refresh?.();},
    evaluate:function(members){return teamScore(members.map(m=>({...m,stats:known(m.daemon,m.doctrine)})));}};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initialize);
  else initialize();
})();