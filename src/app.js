(() => {
  const cfg = window.RAISING_HELL_CONFIG || {};
  const SOURCE_ATTRIBUTION = cfg.sourceAttribution || 'jⒶ883rw0c%7C<';
  const hasDb = Boolean(cfg.supabaseUrl && cfg.supabasePublishableKey && window.supabase);

  // Canonicalize any external source attribution to the project attribution.
  (() => {
    const raw = window.location.href;
    if (!/(?:utm_)?source=/i.test(raw)) return;
    const next = raw.replace(/([?&](?:utm_)?source=)([^&#]*)/gi, (_, prefix) => prefix + SOURCE_ATTRIBUTION);
    if (next !== raw) window.history.replaceState({}, document.title, next);
  })();

  ['author','creator','generator'].forEach(name => {
    const meta = document.createElement('meta');
    meta.name = name;
    meta.content = SOURCE_ATTRIBUTION;
    document.head.appendChild(meta);
  });
  const client = hasDb ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabasePublishableKey) : null;

  let powers = [];
  let levels = [];
  let vaultEntries = [];
  let buildProfiles = [
    {name:'Strong Offense', description:'Direct damage with boosts and setup pressure.', weights:{Hit:5,Boost:3,Weaken:2,Control:1,Guard:0,Heal:0,Wall:0}},
    {name:'Strong Defense', description:'Survival through guarding, recovery and barriers.', weights:{Guard:5,Heal:4,Wall:4,Control:1,Hit:0,Boost:0,Weaken:0}},
    {name:'Control & Debuffs', description:'Target denial, weakening and setup.', weights:{Control:5,Weaken:5,Wall:2,Hit:2,Guard:1,Boost:0,Heal:0}},
    {name:'Healing & Buffs', description:'Recovery, sustain and enhancement.', weights:{Heal:5,Boost:5,Guard:2,Wall:1,Hit:1,Control:0,Weaken:0}},
    {name:'Protection', description:'Preventing harm and controlling safe space.', weights:{Wall:5,Guard:5,Heal:3,Control:3,Weaken:1,Hit:0,Boost:0}},
    {name:'Hybrid / Adaptive', description:'Balanced multi-role path.', weights:{Hit:2,Weaken:2,Guard:2,Heal:2,Wall:2,Boost:2,Control:2}}
  ];
  let synergyRules = [
    {a:'Boost',b:'Hit',bonus:2,doctrine:'Strong Offense',reason:'Boost amplifies damage pressure.'},
    {a:'Weaken',b:'Hit',bonus:2,doctrine:'Strong Offense',reason:'Weaken creates stronger damage windows.'},
    {a:'Guard',b:'Heal',bonus:2,doctrine:'Strong Defense',reason:'Prevention plus recovery improves sustain.'},
    {a:'Guard',b:'Wall',bonus:2,doctrine:'Strong Defense',reason:'Guard and barriers layer defense.'},
    {a:'Control',b:'Weaken',bonus:3,doctrine:'Control & Debuffs',reason:'Denial plus weakening compounds suppression.'},
    {a:'Wall',b:'Control',bonus:2,doctrine:'Control & Debuffs',reason:'Space denial reinforces control.'},
    {a:'Heal',b:'Boost',bonus:3,doctrine:'Healing & Buffs',reason:'Recovery plus enhancement forms a support loop.'},
    {a:'Wall',b:'Guard',bonus:3,doctrine:'Protection',reason:'Barriers and guarding create layered prevention.'},
    {a:'Wall',b:'Heal',bonus:2,doctrine:'Protection',reason:'Barrier windows create time to recover.'},
    {a:'Wall',b:'Control',bonus:2,doctrine:'Protection',reason:'Space control protects allies and denies approaches.'}
  ];

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const pairKey = (a,b) => [a||'',b||''].sort().join('|');

  document.querySelectorAll('.nav-btn[data-page]').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn[data-page]').forEach(b => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === `page-${btn.dataset.page}`));
    document.body.dataset.page = btn.dataset.page;
  }));

  document.body.dataset.page = 'library';

  const categoryOptions = ['', 'Hit','Weaken','Guard','Heal','Wall','Boost','Control'];
  const powerFields = $('powerFields');
  for (let i=1;i<=3;i++) {
    powerFields.insertAdjacentHTML('beforeend', `<div class="power-block"><h4>POWER ${i}</h4><label>Power ${i}<input id="power${i}" type="text" /></label><label>Abilities<textarea id="abilities${i}"></textarea></label><label>Category<select id="category${i}">${categoryOptions.map(c=>`<option value="${c}">${c||'Select category…'}</option>`).join('')}</select></label></div>`);
  }

  function renderProfiles(){
    $('buildCategory').innerHTML = '<option value="">Select doctrine…</option>' + buildProfiles.map(p=>`<option>${esc(p.name)}</option>`).join('');
  }

  function profileByName(name){ return buildProfiles.find(p=>p.name===name); }
  function basePowerScore(power, doctrine){
    const profile=profileByName(doctrine); if(!profile) return 0;
    let score = Number(profile.weights?.[power.category] || 0);
    const text = `${power.power_name||''} ${power.abilities||''}`.toLowerCase();
    const terms={
      'Strong Offense':['damage','power ','double','crit','attack','hit'],
      'Strong Defense':['block','resist','armor','integrity','reduce'],
      'Control & Debuffs':['force -','clock -','slow','stun','lock','disable','vanish','weaken'],
      'Healing & Buffs':['restore','heal','boost','increase','repair','regen'],
      'Protection':['block','wall','barrier','shield','guard','protect']
    };
    if((terms[doctrine]||[]).some(t=>text.includes(t))) score += 0.75;
    return score;
  }

  function synergyBonus(existing, candidate, doctrine){
    let bonus=0;
    const reasons=[];
    for(const prior of existing){
      for(const rule of synergyRules){
        if(rule.doctrine && rule.doctrine!==doctrine) continue;
        if(pairKey(prior.category,candidate.category)===pairKey(rule.a,rule.b)){
          bonus += Number(rule.bonus)||0; reasons.push(rule.reason);
        }
      }
    }
    return {bonus,reasons};
  }

  function recommendPath(daemon, doctrine){
    const levelRows = levels.filter(l=>l.daemon_name===daemon).sort((a,b)=>a.level-b.level);
    let beam=[{picks:[],score:0,reasons:[]}];
    for(const lvl of levelRows){
      const choices=powers.filter(p=>p.daemon_name===daemon && p.level===lvl.level && p.power_name);
      if(!choices.length) continue;
      const expanded=[];
      for(const path of beam){
        for(const choice of choices){
          const syn=synergyBonus(path.picks,choice,doctrine);
          expanded.push({picks:[...path.picks,choice],score:path.score+basePowerScore(choice,doctrine)+syn.bonus,reasons:[...path.reasons,...syn.reasons]});
        }
      }
      expanded.sort((a,b)=>b.score-a.score);
      beam=expanded.slice(0,60);
    }
    return beam[0] || {picks:[],score:0,reasons:[]};
  }

  function doctrineScores(selection){
    const out={};
    for(const profile of buildProfiles){
      let score=selection.reduce((s,p)=>s+basePowerScore(p,profile.name),0);
      for(let i=0;i<selection.length;i++) for(let j=i+1;j<selection.length;j++) score += synergyBonus([selection[i]],selection[j],profile.name).bonus;
      out[profile.name]=score;
    }
    return out;
  }

  function populateDaemons(){
    const ds=[...new Set(levels.map(l=>l.daemon_name).filter(Boolean))].sort();
    $('daemonSelect').innerHTML='<option value="">Select daemon…</option>'+ds.map(d=>`<option>${esc(d)}</option>`).join('');
  }

  function renderData(){
    const q=$('searchBox').value.toLowerCase();
    const rows=powers.filter(r=>r.power_name).map(r=>({...r,placeholder:false}));
    for(const l of levels){
      if(!rows.some(p=>p.daemon_name===l.daemon_name&&Number(p.level)===Number(l.level)))
        rows.push({daemon_name:l.daemon_name,level:l.level,power_name:'',abilities:'',category:'',placeholder:true});
    }
    rows.sort((a,b)=>a.daemon_name.localeCompare(b.daemon_name)||a.level-b.level||(a.slot||0)-(b.slot||0));
    const data=rows.filter(r=>[r.daemon_name,r.level,r.power_name,r.abilities,r.category].join(' ').toLowerCase().includes(q));
    $('recordCount').textContent=`${powers.filter(x=>x.power_name).length} POWERS / ${levels.length} LEVELS`;
    document.querySelector('#dataTable tbody').innerHTML=data.map(r=>`<tr>
      <td>${esc(r.daemon_name)}</td><td>${r.level}</td>
      <td>${r.placeholder?'<span class="muted">Move pending</span>':esc(r.power_name)}</td>
      <td>${esc(r.abilities||'')}</td><td>${esc(r.category||'Unclassified')}</td>
      <td><button class="nav-btn data-edit-btn" type="button" data-edit-daemon="${esc(r.daemon_name)}" data-edit-level="${Number(r.level)}">EDIT</button></td>
    </tr>`).join('');
  }

  function levelCard(level,content){ return `<div class="level-card"><strong>LEVEL ${level}</strong><div>${content}</div></div>`; }

  function renderRecommended(daemon,doctrine){
    if(window.RHBuild){window.RHBuild.recommend(daemon,doctrine);return;}
    const result=recommendPath(daemon,doctrine);
    $('buildPath').classList.remove('empty');
    $('buildPath').innerHTML=result.picks.map(p=>levelCard(p.level,`<div class="power-choice"><div class="name">${esc(p.power_name)}</div><div>${esc(p.abilities||'Ability details pending')}</div><div class="meta">${esc(p.category||'UNCLASSIFIED')}</div></div>`)).join('') || 'No populated powers are available for this daemon yet.';
    $('pathStatus').textContent=`${result.picks.length} LEVELS / SCORE ${result.score.toFixed(1)}`;
    $('analyzeBtn').classList.add('hidden');
    renderAnalysis(result.picks,doctrine,true,result.reasons);
  }

  function renderManual(daemon){
    if(window.RHBuild){window.RHBuild.manual(daemon);return;}
    const ls=levels.filter(l=>l.daemon_name===daemon).sort((a,b)=>a.level-b.level);
    $('buildPath').classList.remove('empty');
    $('buildPath').innerHTML=ls.map(l=>{
      const opts=powers.filter(p=>p.daemon_name===daemon&&p.level===l.level&&p.power_name);
      if(!opts.length) return levelCard(l.level,'<span class="muted">No powers entered for this level yet.</span>');
      return levelCard(l.level,`<select class="manual-select" data-level="${l.level}"><option value="">Choose power…</option>${opts.map(o=>`<option value="${o.id}">${esc(o.power_name)} — ${esc(o.category||'UNCLASSIFIED')}</option>`).join('')}</select>`);
    }).join('');
    $('pathStatus').textContent='MANUAL';
    $('analyzeBtn').classList.remove('hidden');
    $('analysisOutput').textContent='Choose one power at each populated level, then analyze the build.';
  }

  function renderAnalysis(selection,requestedDoctrine=null,recommended=false,pathReasons=[]){
    if(!selection.length){$('analysisOutput').textContent='No powers selected.';return;}
    const scores=doctrineScores(selection);
    const ranked=Object.entries(scores).sort((a,b)=>b[1]-a[1]);
    const counts={Hit:0,Weaken:0,Guard:0,Heal:0,Wall:0,Boost:0,Control:0,Unclassified:0};
    selection.forEach(p=>counts[p.category||'Unclassified']=(counts[p.category||'Unclassified']||0)+1);
    const strengths=Object.entries(counts).filter(([,n])=>n).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([c,n])=>`${c} ×${n}`);
    const absent=['Hit','Weaken','Guard','Heal','Wall','Boost','Control'].filter(c=>!counts[c]);
    const activeSynergies=[];
    for(let i=0;i<selection.length;i++) for(let j=i+1;j<selection.length;j++){
      for(const rule of synergyRules){ if(pairKey(selection[i].category,selection[j].category)===pairKey(rule.a,rule.b)) activeSynergies.push(rule.reason); }
    }
    const uniqueSynergies=[...new Set([...pathReasons,...activeSynergies])].slice(0,5);
    const top=ranked[0], second=ranked[1];
    const lines=[];
    lines.push(`${recommended?'Recommended doctrine':'Closest build identity'}: ${requestedDoctrine||top[0]}`);
    if(!recommended) lines.push(`Secondary identity: ${second?.[0]||'n/a'}`);
    lines.push(`Category shape: ${strengths.join(', ')}`);
    lines.push(`Synergy: ${uniqueSynergies.length?uniqueSynergies.join(' • '):'No strong category-pair synergy detected yet.'}`);
    lines.push(`Weak / absent coverage: ${absent.join(', ')||'None obvious'}`);
    if(top&&second&&top[1] < second[1]*1.18) lines.push('Build identity is hybridized rather than sharply specialized.');
    const pending=selection.filter(p=>!p.abilities||!p.category).length;
    if(pending) lines.push(`Confidence note: ${pending} selected power${pending===1?'':'s'} still ${pending===1?'has':'have'} incomplete category/ability data.`);
    $('analysisOutput').textContent=lines.join('\n\n');
  }

  $('modeSelect').addEventListener('change',e=>$('categoryWrap').classList.toggle('hidden',e.target.value==='manual'));
  $('generateBtn').addEventListener('click',()=>{
    const daemon=$('daemonSelect').value,mode=$('modeSelect').value;
    if(!daemon){$('analysisOutput').textContent='Choose a daemon first.';return;}
    if(mode==='manual'){renderManual(daemon);return;}
    const doctrine=$('buildCategory').value;
    if(!doctrine){$('analysisOutput').textContent='Choose a build category.';return;}
    renderRecommended(daemon,doctrine);
  });
  $('analyzeBtn').addEventListener('click',()=>{
    const ids=[...document.querySelectorAll('.manual-select')].map(s=>s.value).filter(Boolean);
    if(window.RHBuild){window.RHBuild.analyzeManual();return;}
    renderAnalysis(ids.map(id=>powers.find(p=>String(p.id)===String(id))).filter(Boolean));
  });
  $('searchBox').addEventListener('input',renderData);

  async function getAdminState(){
    if(!client) return {signed:false,admin:false,user:null};
    const {data:{session}}=await client.auth.getSession();
    const user=session?.user||null;
    if(!user) return {signed:false,admin:false,user:null};
    const {data,error}=await client.rpc('raising_hell_is_admin');
    return {signed:true,admin:Boolean(data&&!error),user};
  }

  async function updateAuthUI(){
    if(!client){ $('authState').textContent='DATABASE NOT CONNECTED'; $('authDetail').textContent='Supabase is unavailable.'; return; }
    const state=await getAdminState();
    $('authState').textContent=!state.signed?'ADMIN LOGIN REQUIRED':state.admin?'RAISING HELL ADMIN':'SIGNED IN / NO ADMIN ACCESS';
    $('authDetail').textContent=!state.signed?'Use your Nanchon username and password.':state.admin?`Signed in as ${state.user.user_metadata?.username || state.user.email?.split('@')[0] || 'admin'}.`:`${state.user.user_metadata?.username || state.user.email || 'This account'} is authenticated but is not authorized to edit Raising Hell.`;
    $('authUsername').classList.toggle('hidden',state.signed); $('authPassword').classList.toggle('hidden',state.signed); $('authBtn').classList.toggle('hidden',state.signed); $('signOutBtn').classList.toggle('hidden',!state.signed);
  }
  $('authBtn').addEventListener('click',async()=>{
    if(!client)return;
    const username=$('authUsername').value.trim().toLowerCase();
    const password=$('authPassword').value;
    if(!username||!password){ $('authDetail').textContent='Enter your Nanchon username and password.'; return; }
    $('authDetail').textContent='Authenticating…';
    const email=username.includes('@')?username:`${username}@nanchon.invalid`;
    const {error}=await client.auth.signInWithPassword({email,password});
    if(error){ $('authDetail').textContent='Login failed. Check your Nanchon username and password.'; return; }
    $('authPassword').value='';
    await updateAuthUI();
  });
  $('signOutBtn').addEventListener('click',async()=>{if(client)await client.auth.signOut();await updateAuthUI();});
  if(client)client.auth.onAuthStateChange(()=>{ updateAuthUI(); updateVaultAuthUI(); loadVault(); });

  $('entryForm').addEventListener('submit',async e=>{
    e.preventDefault(); const status=$('entryStatus');
    if(!client){status.textContent='Database is unavailable.';return;}
    const auth=await getAdminState(); if(!auth.signed){status.textContent='Sign in before writing.';return;} if(!auth.admin){status.textContent='This account is not authorized as a Raising Hell admin.';return;}
    const daemonName=$('daemon').value.trim(), level=Number($('level').value);
    const ps=[1,2,3].map(i=>({slot:i,power_name:$(`power${i}`).value.trim()||null,abilities:$(`abilities${i}`).value.trim()||null,category:$(`category${i}`).value||null}));
    status.textContent='Writing…';
    const {error:writeErr}=await client.rpc('raising_hell_upsert_entry', {
      p_daemon_name: daemonName,
      p_level: level,
      p_powers: ps.filter(p=>p.power_name)
    });
    if(writeErr){status.textContent=writeErr.message;return;}
    status.textContent='Entry committed.'; e.target.reset(); await loadData();
  });


  function vaultGroupKey(row, mode){
    if(mode==='item'){
      return row.net_item ? `ITEM // ${row.net_item}` : `DAEMON // ${row.daemon || 'None'}`;
    }
    return row.daemon && row.daemon!=='None' ? `DAEMON // ${row.daemon}` : `ITEM // ${row.net_item || 'Unspecified'}`;
  }

  function vaultSecondary(row, mode){
    if(mode==='item'){
      return row.daemon && row.daemon!=='None' ? `Daemon: ${row.daemon}` : '';
    }
    return row.net_item ? `Net Item: ${row.net_item}` : '';
  }

  function renderVault(){
    const tableWrap=$('vaultTableWrap'), locked=$('vaultLocked');
    const groupMode=$('vaultGroupBy').value;
    const q=$('vaultSearch').value.trim().toLowerCase();
    const filtered=vaultEntries.filter(r=>[r.name,r.daemon,r.net_item,r.age,r.item_number,r.entered_by_name].join(' ').toLowerCase().includes(q));
    filtered.sort((a,b)=>{
      const ga=vaultGroupKey(a,groupMode).toLowerCase(), gb=vaultGroupKey(b,groupMode).toLowerCase();
      return ga.localeCompare(gb) || Number(a.age)-Number(b.age) || String(a.name).localeCompare(String(b.name));
    });

    const groups=new Map();
    for(const row of filtered){
      const key=vaultGroupKey(row,groupMode);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(row);
    }

    const body=[];
    for(const [key,rows] of groups){
      const total=rows.reduce((sum,r)=>sum+Number(r.item_number||0),0);
      body.push(`<tr class="vault-group-row"><td colspan="5">${esc(key)}<span class="vault-group-total">TOTAL AVAILABLE // ${total}</span></td></tr>`);
      for(const r of rows){
        const secondary=vaultSecondary(r,groupMode);
        const when=r.created_at ? new Date(r.created_at).toLocaleString() : '';
        body.push(`<tr><td><strong>${esc(r.name)}</strong>${secondary?`<div class="meta">${esc(secondary)}</div>`:''}</td><td>${Number(r.age)}</td><td>${Number(r.item_number)}</td><td>${esc(r.entered_by_name||'unknown')}</td><td>${esc(when)}</td></tr>`);
      }
    }

    document.querySelector('#vaultTable tbody').innerHTML=body.join('');
    const totalAvailable=filtered.reduce((sum,r)=>sum+Number(r.item_number||0),0);
    $('vaultCount').textContent=`${filtered.length} RECORDS`;
    $('vaultSummary').textContent=`${totalAvailable} total available // grouped by ${groupMode==='item'?'Net Item':'Daemon'}`;
    locked.classList.add('hidden');
    tableWrap.classList.remove('hidden');
  }

  async function loadVault(){
    if(!client)return;
    const {data:{session}}=await client.auth.getSession();
    if(!session){
      vaultEntries=[];
      $('vaultCount').textContent='LOCKED';
      $('vaultSummary').textContent='Sign in to access inventory.';
      $('vaultLocked').textContent='Sign in on the right to view The Vault.';
      $('vaultLocked').classList.remove('hidden');
      $('vaultTableWrap').classList.add('hidden');
      return;
    }
    const {data,error}=await client.from('raising_hell_vault_entries').select('*').order('created_at',{ascending:false});
    if(error){
      $('vaultLocked').textContent='Vault read failed: '+error.message;
      $('vaultLocked').classList.remove('hidden');
      $('vaultTableWrap').classList.add('hidden');
      return;
    }
    vaultEntries=data||[];
    renderVault();
  }

  async function updateVaultAuthUI(){
    if(!client){
      $('vaultAuthState').textContent='DATABASE NOT CONNECTED';
      $('vaultAuthDetail').textContent='Supabase is unavailable.';
      return;
    }
    const state=await getAdminState();
    const username=state.user?.user_metadata?.username || state.user?.email?.split('@')[0] || 'user';
    $('vaultAuthState').textContent=!state.signed?'LOGIN REQUIRED':state.admin?'VAULT WRITE ACCESS':'VAULT READ ACCESS';
    $('vaultAuthDetail').textContent=!state.signed
      ? 'Use the same Nanchon username and password.'
      : state.admin
        ? `Signed in as ${username}. New entries will be attributed automatically.`
        : `Signed in as ${username}. You may view The Vault, but Raising Hell admin access is required to add entries.`;
    $('vaultUsername').classList.toggle('hidden',state.signed);
    $('vaultPassword').classList.toggle('hidden',state.signed);
    $('vaultAuthBtn').classList.toggle('hidden',state.signed);
    $('vaultSignOutBtn').classList.toggle('hidden',!state.signed);
    document.querySelectorAll('#vaultForm input,#vaultForm select,#vaultForm button').forEach(el=>el.disabled=!state.admin);
  }

  $('vaultGroupBy').addEventListener('change',()=>renderVault());
  $('vaultSearch').addEventListener('input',()=>renderVault());

  $('vaultAuthBtn').addEventListener('click',async()=>{
    if(!client)return;
    const username=$('vaultUsername').value.trim().toLowerCase();
    const password=$('vaultPassword').value;
    if(!username||!password){ $('vaultAuthDetail').textContent='Enter your Nanchon username and password.'; return; }
    $('vaultAuthDetail').textContent='Authenticating…';
    const email=username.includes('@')?username:`${username}@nanchon.invalid`;
    const {error}=await client.auth.signInWithPassword({email,password});
    if(error){ $('vaultAuthDetail').textContent='Login failed. Check your Nanchon username and password.'; return; }
    $('vaultPassword').value='';
    await updateAuthUI();
    await updateVaultAuthUI();
    await loadVault();
  });

  $('vaultSignOutBtn').addEventListener('click',async()=>{
    if(client)await client.auth.signOut();
    await updateAuthUI();
    await updateVaultAuthUI();
    await loadVault();
  });

  $('vaultForm').addEventListener('submit',async e=>{
    e.preventDefault();
    const status=$('vaultStatus');
    if(!client){status.textContent='Database is unavailable.';return;}
    const auth=await getAdminState();
    if(!auth.signed){status.textContent='Sign in before writing.';return;}
    if(!auth.admin){status.textContent='Raising Hell admin access is required.';return;}

    const name=$('vaultName').value.trim();
    const daemon=$('vaultDaemon').value;
    const age=Number($('vaultAge').value);
    const netItem=$('vaultNetItem').value.trim();
    const itemNumber=Number($('vaultItemNumber').value);

    if(daemon==='None'&&!netItem){status.textContent='Choose a daemon or enter a Net Item.';return;}
    status.textContent='Writing…';
    const {error}=await client.rpc('raising_hell_add_vault_entry',{
      p_name:name,
      p_daemon:daemon,
      p_age:age,
      p_net_item:netItem||null,
      p_item_number:itemNumber
    });
    if(error){status.textContent=error.message;return;}

    status.textContent='Vault entry committed.';
    e.target.reset();
    $('vaultDaemon').value='None';
    $('vaultAge').value='0';
    $('vaultItemNumber').value='1';
    await loadVault();
  });

  async function loadData(){
    if(!client){$('analysisOutput').textContent='Database unavailable.';return;}
    const [levelRes,powerRes,profileRes,synergyRes]=await Promise.all([
      client.from('raising_hell_level_catalog').select('*').order('daemon_name').order('level'),
      client.from('raising_hell_power_catalog').select('*').not('power_name','is',null).order('daemon_name').order('level').order('slot'),
      client.from('raising_hell_build_profiles').select('*').eq('active',true).order('display_order'),
      client.from('raising_hell_synergy_rules').select('*')
    ]);
    if(levelRes.error||powerRes.error){
      $('analysisOutput').textContent='Database read failed: '+(levelRes.error?.message||powerRes.error?.message||'unknown error');
      return;
    }
    levels=levelRes.data||[]; powers=powerRes.data||[];
    if(profileRes.data?.length) buildProfiles=profileRes.data.map(p=>({name:p.name,description:p.description,weights:p.weights,stat_weights:p.stat_weights}));
    if(synergyRes.data?.length) synergyRules=synergyRes.data.map(r=>({a:r.category_a,b:r.category_b,bonus:Number(r.bonus),doctrine:r.doctrine_name,reason:r.rationale}));
    renderProfiles(); populateDaemons(); renderData();
    if(window.RHBuild)window.RHBuild.setData({levels,powers,profiles:buildProfiles,rules:synergyRules});
    if(window.RHSynergy)window.RHSynergy.refresh();
    $('analysisOutput').textContent='Choose a daemon and build doctrine, or switch to manual mode.';
  }

  window.RaisingHellApp={client,getAdminState,refresh:loadData,getData:()=>({levels,powers,buildProfiles,synergyRules})};
  loadData(); updateAuthUI(); updateVaultAuthUI(); loadVault();
})();