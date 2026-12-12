(function(){
  "use strict";
  var api=window.RaisingHellApp||{};
  var client=api.client;
  var $=id=>document.getElementById(id);
  var esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  var cats=["Hit","Weaken","Guard","Heal","Wall","Boost","Control"];
  var editing=null;
  var before=[];

  async function authState(){
    if(!client)return {signed:false,admin:false};
    return await api.getAdminState();
  }
  async function updateAuth(){
    var s=await authState();
    $("dataAuthState").textContent=s.admin?"ADMIN • EDIT ENABLED":s.signed?"SIGNED IN • VIEW ONLY":"READ ONLY";
    ["dataUsername","dataPassword","dataSignInBtn"].forEach(id=>$(id).classList.toggle("hidden",s.signed));
    $("dataSignOutBtn").classList.toggle("hidden",!s.signed);
    if(s.admin)$("dataLoginMessage").textContent="Signed in. You may refresh the source and edit individual levels.";
    else if(s.signed)$("dataLoginMessage").textContent="Administrator permission required for edits and sync.";
    else $("dataLoginMessage").textContent="Sign in to edit or refresh.";
  }
  $("dataSignInBtn").addEventListener("click",async()=>{
    if(!client)return;
    var username=$("dataUsername").value.trim().toLowerCase();
    var password=$("dataPassword").value;
    if(!username||!password){$("dataLoginMessage").textContent="Enter your username and password.";return;}
    $("dataLoginMessage").textContent="Authenticating…";
    var email=username.indexOf("@")>=0?username:username+"@nanchon.invalid";
    var r=await client.auth.signInWithPassword({email:email,password:password});
    $("dataPassword").value="";
    if(r.error){$("dataLoginMessage").textContent="Login failed: "+r.error.message;return;}
    await updateAuth();
  });
  $("dataSignOutBtn").addEventListener("click",async()=>{
    await client.auth.signOut(); await updateAuth();
  });

  $("dataSyncBtn").addEventListener("click",async()=>{
    var s=await authState();
    if(!s.admin){$("dataSyncStatus").textContent="Sign in as a Raising Hell admin above before refreshing.";return;}
    var btn=$("dataSyncBtn");btn.disabled=true;btn.textContent="SYNCING…";
    $("dataSyncStatus").textContent="Fetching current Daemon Powers sheet and applying non-overridden changes…";
    try{
      var r=await client.functions.invoke("raising-hell-sheet-sync",{method:"POST",body:{}});
      if(r.error){
        var message=r.error.message;
        if(r.error.context && typeof r.error.context.json==="function"){
          try{message=(await r.error.context.json()).error||message;}catch(_){}
        }
        throw new Error(message);
      }
      if(!r.data || !r.data.ok)throw new Error((r.data&&r.data.error)||"Unexpected sync response");
      await api.refresh();
      $("dataSyncStatus").textContent="Sheet updated: "+r.data.levels+" levels, "+r.data.named_powers+
        " moves. "+r.data.manual_edits_preserved+" manually edited slots protected.";
    }catch(err){
      $("dataSyncStatus").textContent="Spreadsheet refresh failed: "+(err.message||String(err));
    }finally{
      btn.disabled=false;btn.textContent="↻ UPDATE FROM SPREADSHEET";
    }
  });

  function currentValues(daemon,level){
    var dataset=api.getData();
    var l=(dataset.levels||[]).find(r=>r.daemon_name===daemon&&Number(r.level)===Number(level));
    var powers=l?.powers||[];
    return [1,2,3].map(slot=>{
      var power=powers.find(p=>Number(p.slot)===slot)||{};
      return {slot:slot,power_name:power.power_name||"",
        abilities:power.abilities||"",category:power.category||"",
        manual_override:Boolean(power.manual_override)};
    });
  }
  async function edit(daemon,level){
    var s=await authState();
    if(!s.admin){
      $("dataLoginMessage").textContent="Sign in as a Raising Hell admin above to edit this level.";
      $("dataLoginBar").scrollIntoView({behavior:"smooth",block:"center"});
      return;
    }
    editing={daemon:daemon,level:Number(level)};
    before=currentValues(daemon,Number(level));
    $("dataEditTitle").textContent=daemon+" // Level "+level;
    $("dataEditStatus").textContent="";
    $("dataEditPowerFields").innerHTML=before.map(row=>{
      var idx=row.slot;
      var options='<option value="">Unclassified</option>'+cats.map(cat=>'<option value="'+cat+'"'+(row.category===cat?' selected':'')+'>'+cat+'</option>').join("");
      return '<fieldset class="data-edit-slot">'+
        '<legend>POWER '+idx+(row.manual_override?' • MANUAL OVERRIDE':' • SHEET MANAGED')+'</legend>'+
        '<label>Move<input id="editPower'+idx+'" value="'+esc(row.power_name)+'" autocomplete="off"></label>'+
        '<label>Abilities<textarea id="editAbility'+idx+'">'+esc(row.abilities)+'</textarea></label>'+
        '<label>Category<select id="editCategory'+idx+'">'+options+'</select></label>'+
      '</fieldset>';
    }).join("");
    $("dataEditDialog").showModal();
  }
  $("dataTable").addEventListener("click",ev=>{
    var btn=ev.target.closest("[data-edit-daemon]");
    if(btn)edit(btn.dataset.editDaemon,Number(btn.dataset.editLevel));
  });
  $("dataEditClose").addEventListener("click",()=>$("dataEditDialog").close());
  $("dataEditDialog").addEventListener("click",ev=>{
    if(ev.target===$("dataEditDialog"))$("dataEditDialog").close();
  });

  $("dataEditForm").addEventListener("submit",async e=>{
    e.preventDefault();
    if(!editing)return;
    var s=await authState();
    if(!s.admin){$("dataEditStatus").textContent="Admin access required.";return;}
    var changes=[];
    for(var row of before){
      var i=row.slot;
      var next={slot:i,power_name:$("editPower"+i).value.trim(),
        abilities:$("editAbility"+i).value.trim(),category:$("editCategory"+i).value};
      if(next.power_name!==row.power_name || next.abilities!==row.abilities || next.category!==row.category){
        changes.push(next);
      }
    }
    if(!changes.length){$("dataEditStatus").textContent="No changes to save.";return;}
    var btn=$("dataEditSave");btn.disabled=true;
    $("dataEditStatus").textContent="Saving "+changes.length+" changed slot(s)…";
    try{
      var res=await client.rpc("raising_hell_edit_level",{
        p_daemon:editing.daemon,p_level:editing.level,p_powers:changes
      });
      if(res.error)throw res.error;
      await api.refresh();
      $("dataEditDialog").close();
      $("dataSyncStatus").textContent="Saved "+changes.length+" manual change(s) for "+editing.daemon+" level "+editing.level+
        ". These slots will be preserved during spreadsheet refresh.";
    }catch(err){
      $("dataEditStatus").textContent="Save failed: "+(err.message||String(err));
    }finally{btn.disabled=false;}
  });

  if(client)client.auth.onAuthStateChange(()=>{setTimeout(updateAuth,0);});
  updateAuth();
})();