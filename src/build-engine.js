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
    "Hybrid / Adaptive":{Integrity:3,Firewall:3,Force:3,Clock:3}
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
      if(rule.doctrine_name && rule.doctrine_name!==doc)continue;
      if(pair(p.category,candidate.category)===pair(rule.category_a,rule.category_b))s+=Number(rule.bonus)||0;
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
      "Protection":/guard|barrier|shield|wall|block|cannot|prevent|firewall/
    };
    if(cues[doc]&&cues[doc].test(txt))score+=1.1;
    return score;
  }
  function bonusStat(stat,counts,doc,move,picks){
    var w=statWeights(doc);
    var score=Number(w[stat]||0)*1.65;
    score+=statPowerAffinity(stat,move);
    for(var p of picks.slice(-3))score+=statPowerAffinity(stat,p)*.28;
    if(doc==="Hybrid / Adaptive")score-=counts[stat]*1.5;
    else if(counts[stat]>=5)score-=(counts[stat]-4)*.8;
    return score;
  }
  function recommended(daemon,doc){
    var levels=getLevels(daemon), beam=[{picks:[],choices:[],counts:totals(),score:0}];
    for(var lvl of levels){
      var moves=choices(daemon,Number(lvl.level));
      if(!moves.length)moves=[null];
      var next=[];
      for(var statePath of beam)for(var move of moves)for(var stat of STATS){
        var score=statePath.score+scorePower(move,doc)+synergy(statePath.picks,move,doc)
          +bonusStat(stat,statePath.counts,doc,move,statePath.picks);
        var counts={...statePath.counts};counts[stat]++;
        next.push({score:score,counts:counts,
          picks:move?statePath.picks.concat([move]):statePath.picks,
          choices:statePath.choices.concat([{level:Number(lvl.level),stat:stat,move:move}])});
      }
      next.sort((a,b)=>b.score-a.score);
      beam=next.slice(0,90);
    }
    return beam[0]||{picks:[],choices:[],counts:totals(),score:0};
  }
  function choicesHtml(c){
    var p=c.move;
    return '<div class="rh-level"><div class="rh-level-number">LV '+c.level+'</div>'+
      '<div class="rh-level-main">'+
      '<div class="rh-stat-grant"><span>+1 '+esc(c.stat)+'</span><small>'+esc(tips[c.stat])+'</small></div>'+
      (p?'<strong>'+esc(p.power_name)+'</strong><div>'+esc(p.abilities||"Ability details pending")+'</div><small class="rh-move-tag">'+esc(p.category||"Unclassified")+'</small>':
        '<span class="muted">No move entered at this level — stat point still awarded.</span>')+
      '</div></div>';
  }
  function breakdown(steps,doc,manual){
    var picks=steps.map(s=>s.move).filter(Boolean);
    var count=totals(), cc={};
    for(var s of steps)if(s.stat&&count[s.stat]!=null)count[s.stat]++;
    for(var p of picks)cc[p.category||"Unclassified"]=(cc[p.category||"Unclassified"]||0)+1;
    var scores=state.profiles.map(pr=>{
      var w=statWeights(pr.name),score=0;
      for(var s of steps){
        if(s.stat)score+=Number(w[s.stat]||0)*1.65+statPowerAffinity(s.stat,s.move);
        if(s.move)score+=scorePower(s.move,pr.name);
      }
      var prev=[];for(var p of picks){score+=synergy(prev,p,pr.name);prev.push(p);}
      return {name:pr.name,score:score};
    }).sort((a,b)=>b.score-a.score);
    var identity=doc||scores[0]?.name||"Unknown";
    var statShape=STATS.map(s=>s+" "+count[s]).join(" · ");
    var catShape=Object.entries(cc).sort((a,b)=>b[1]-a[1]).map(e=>e[0]+" ×"+e[1]).join(", ")||"No moves selected";
    var missing=CATS.filter(c=>!cc[c]);
    var slots=steps.filter(s=>s.stat).length;
    var poor=picks.filter(p=>!p.category||!p.abilities).length;
    var synergies=[];
    for(var i=0;i<picks.length;i++)for(var j=i+1;j<picks.length;j++)
      for(var rule of state.rules)
        if(pair(picks[i].category,picks[j].category)===pair(rule.category_a,rule.category_b))
          synergies.push(rule.rationale);
    var lines=[];
    lines.push((manual?"Closest build identity: ":"Doctrine: ")+identity);
    if(scores[1])lines.push("Secondary tendency: "+scores.find(s=>s.name!==identity)?.name);
    lines.push("LEVEL PROGRESSION 1–10\n"+slots+"/10 available stat points assigned · "+picks.length+"/10 move choices selected");
    lines.push("STAT POINTS ADDED\n"+statShape);
    lines.push("MOVE CATEGORIES\n"+catShape);
    lines.push("SYNERGIES\n"+([...new Set(synergies)].slice(0,4).join(" • ")||"No strong category pairing detected"));
    lines.push("COVERAGE GAPS\n"+(missing.join(", ")||"No categorical gaps"));
    if(picks.some(p=>/firewall\s+as\s+force/i.test(p.abilities||""))){
      lines.push("MOVE / STAT INTERACTION\nFirewall-as-Force scaling detected. Firewall allocation can serve both offense and defense.");
    }
    if(slots<10)lines.push("UNALLOCATED POINTS\n"+(10-slots)+" stat point(s) still need assigning; one is available at each level.");
    if(poor)lines.push("CONFIDENCE\n"+poor+" chosen move(s) have incomplete category or ability descriptions.");
    lines.push("SCORING NOTE\nStat weighting is a build-design heuristic; no unpublished combat formulas or base stat values are assumed.");
    $("analysisOutput").textContent=lines.join("\n\n");
    $("pathStatus").textContent=picks.length+" MOVES / "+slots+" STAT POINTS";
  }
  function renderRecommended(daemon,doc){
    var best=recommended(daemon,doc);
    $("buildPath").classList.remove("empty");
    $("buildPath").innerHTML='<div class="rh-build-key">One stat point and up to one newly unlocked move at each level, 1 through 10.</div>'+
      best.choices.map(choicesHtml).join("");
    $("analyzeBtn").classList.add("hidden");
    breakdown(best.choices,doc,false);
  }
  function renderManual(daemon){
    var out='<div class="rh-build-key">Assign exactly one stat point per level. Choose up to one unlocked move at each level.</div>';
    for(var lvl of getLevels(daemon)){
      var moves=choices(daemon,Number(lvl.level));
      out+='<div class="rh-level"><div class="rh-level-number">LV '+lvl.level+'</div><div class="rh-manual-controls">'+
        '<label>Stat point<select class="rh-stat-select" data-level="'+lvl.level+'"><option value="">Select stat…</option>'+
        STATS.map(s=>'<option value="'+s+'">+1 '+s+'</option>').join("")+'</select></label>'+
        '<label>New move<select class="rh-move-select" data-level="'+lvl.level+'"><option value="">'+(moves.length?"Select move…":"No moves defined")+'</option>'+
        moves.map(p=>'<option value="'+p.id+'">'+esc(p.power_name)+' — '+esc(p.category||"Unclassified")+'</option>').join("")+'</select></label></div></div>';
    }
    $("buildPath").innerHTML=out;
    $("buildPath").classList.remove("empty");
    $("analyzeBtn").classList.remove("hidden");
    $("pathStatus").textContent="MANUAL / LV 1–10";
    $("analysisOutput").textContent="Assign a stat point and select a move at each available level, then choose Analyze.";
  }
  function analyzeManual(){
    var steps=[];
    for(var lvl=1;lvl<=10;lvl++){
      var stat=$('.rh-stat-select[data-level="'+lvl+'"]')?.value||"";
      var id=$('.rh-move-select[data-level="'+lvl+'"]')?.value||"";
      steps.push({level:lvl,stat:stat,move:state.powers.find(p=>String(p.id)===id)||null});
    }
    breakdown(steps,null,true);
  }
  window.RHBuild={
    setData:function(d){state=d;},
    recommend:renderRecommended,
    manual:renderManual,
    analyzeManual:analyzeManual
  };
})();