/* BlackBoxGrow — Phase 1
   Plain JavaScript, no dependencies. Data is stored on this device (localStorage).
   Sections: utils · store · sound · background · router · views · modals · network · hub · io */
(function(){
"use strict";

/* ============================ UTILS ============================ */
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
const uid = (p="id") => p + "_" + Math.random().toString(36).slice(2,9) + Date.now().toString(36).slice(-4);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const num = v => (v === "" || v === null || v === undefined || isNaN(+v)) ? null : +v;
const todayISO = () => new Date().toISOString().slice(0,10);
const DAY = 864e5;
const daysBetween = (a,b) => Math.floor((startOfDay(b) - startOfDay(a)) / DAY);
const startOfDay = d => { const x = new Date(d); x.setHours(0,0,0,0); return x; };
const fmtDate = d => d ? new Date(d).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}) : "—";
const norm = s => String(s||"").toLowerCase().replace(/[^a-z0-9#]+/g,"");
function el(html){ const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }
function get(o, path){ return path.split(".").reduce((a,k)=> a==null?undefined:a[k], o); }
function set(o, path, v){ const ks = path.split("."); let c = o; ks.slice(0,-1).forEach(k=>{ if(c[k]==null||typeof c[k]!=="object") c[k]={}; c=c[k]; }); c[ks[ks.length-1]] = v; }
function download(name, text, type="application/json"){
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text],{type})); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();}, 500);
}
function pickFile(accept){ return new Promise(res=>{ const i=document.createElement("input"); i.type="file"; i.accept=accept; i.onchange=()=>res(i.files[0]); i.click(); }); }

/* ============================ STORE ============================ */
const KEY = "blackboxgreens.v1";
const THEMES = [
  {id:"ember", name:"Ember", color:"#ff4b3e"},
  {id:"amber", name:"Amber Resin", color:"#ff9a2e"},
  {id:"limonene", name:"Limonene", color:"#ffe14a"},
  {id:"cryo", name:"Cryo", color:"#3ec5ff"},
  {id:"chlorophyll", name:"Chlorophyll", color:"#3dff8f"},
  {id:"anthocyanin", name:"Anthocyanin", color:"#b06bff"},
  {id:"trichome", name:"Trichome", color:"#e6f3ff"}
];
const STAGES = ["seedling","veg","flower","dry","cure","done"];
const ACTIONS = ["watered","fed","flushed","topped","trained","defoliated","transplanted","ipm spray","pH checked","burped jars"];

function defaultState(){
  return {
    version:1,
    settings:{theme:"chlorophyll", mode:"dark", hud:"balanced", lowPower:false, sound:true, volume:.5, units:"metric", notify:false},
    strains: (window.BBG_SAMPLE_STRAINS||[]).map(s => ({...s, id: uid("st"), source:"library", updated: Date.now()})),
    projects: [],
    vault: [],
    libraryVersion: window.BBG_LIBRARY_VERSION||1,
    route: {view:"home"}
  };
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || defaultState(); } catch(e){ S = defaultState(); }
S.settings = Object.assign(defaultState().settings, S.settings||{});
// library upgrade: replace old library strains with the new library, keeping your tags / potential-crossing / notes (strains you researched with the template are kept as they are)
if((S.libraryVersion||1) < (window.BBG_LIBRARY_VERSION||1)){
  const oldLib = new Map(S.strains.filter(s=>s.source==="library").map(s=>[norm(get(s,"identity.name")), s]));
  S.strains = S.strains.filter(s=>s.source!=="library");
  (window.BBG_SAMPLE_STRAINS||[]).forEach(s => { const o = oldLib.get(norm(s.identity.name)); if(o && o._researched){ S.strains.push(o); return; } /* keep strains you researched yourself */ const ns = {...JSON.parse(JSON.stringify(s)), id: o?o.id:uid("st"), source:"library", updated: Date.now()};
    if(o && o.user_fields) ns.user_fields = Object.assign(ns.user_fields, o.user_fields, {tags:[...new Set([...(ns.user_fields.tags||[]),...((o.user_fields.tags||[]).filter(t=>t!=="starter-sample"))])]});
    S.strains.push(ns); });
  S.libraryVersion = window.BBG_LIBRARY_VERSION; setTimeout(()=>toast("Strain library updated to v"+S.libraryVersion), 800);
}
// v0.5.0: Watered / Fed become "days until" countdowns that roll forward each time you log them
if(!S.mig050){ (S.projects||[]).forEach(p => (p.timers||[]).forEach(t => {
  if(t.kind==="since" && t.every && (t.action==="watered"||t.action==="fed")){ t.kind="until"; t.created=t.date; t.date=new Date(new Date(t.date).getTime()+t.every*DAY).toISOString(); } }));
  S.mig050 = true; setTimeout(() => save(), 0); }
let saveT;
function flush(){ clearTimeout(saveT); saveT = null; try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){ toast("Storage full — export a backup"); } }
function save(){ clearTimeout(saveT); saveT = setTimeout(flush, 120); }
addEventListener("pagehide", flush); document.addEventListener("visibilitychange", () => { if(document.hidden) flush(); });
const project = id => S.projects.find(p => p.id === id);
const strainById = id => S.strains.find(s => s.id === id);
const sName = s => get(s,"identity.name") || "Unnamed";
function findStrainByName(name){ if(!name) return null; const n = norm(name);
  return S.strains.find(s => norm(sName(s))===n || (get(s,"identity.aliases")||[]).some(a=>norm(a)===n)); }

/* ============================ UNITS ============================ */
const imperial = () => S.settings.units === "imperial";
const cmTo = v => v==null?null:(imperial()? +(v/2.54).toFixed(1) : +v);
const toCm = v => v==null?null:(imperial()? +(v*2.54).toFixed(1) : +v);
const cTo = v => v==null?null:(imperial()? +(v*9/5+32).toFixed(1) : +v);
const toC = v => v==null?null:(imperial()? +((v-32)*5/9).toFixed(1) : +v);
const uLen = () => imperial()?"in":"cm";
const uTemp = () => imperial()?"°F":"°C";

/* ============================ SOUND ============================ */
let AC;
function tone(freq=660, dur=.07, type="sine", vol=1, slide=0){
  if(!S.settings.sound) return;
  try{
    AC = AC || new (window.AudioContext||window.webkitAudioContext)();
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
    f.type="lowpass"; f.frequency.value = 2400;
    o.type=type; o.frequency.setValueAtTime(freq,t); if(slide) o.frequency.exponentialRampToValueAtTime(freq*slide, t+dur);
    const v = .05 * S.settings.volume * vol;
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+.008); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(f); f.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+dur+.02);
  }catch(e){}
}
const sfx = {
  tap:()=>tone(880,.05,"sine",.7),
  toggle:on=>tone(on?990:620,.07,"triangle",.8),
  open:()=>{tone(420,.12,"sine",.7,1.8);},
  close:()=>{tone(700,.1,"sine",.6,.55);},
  ok:()=>{tone(660,.08,"sine",.8); setTimeout(()=>tone(990,.12,"sine",.8),70);},
  warn:()=>tone(240,.16,"square",.4),
  settle:()=>tone(1320,.25,"sine",.35,.5),
  hover:()=>tone(1600,.02,"sine",.25)
};
document.addEventListener("click", e => { const b = e.target.closest("button,.chip,.choice,.sw,.tab"); if(b && !b.dataset.silent) sfx.tap(); }, true);

/* ============================ BACKGROUND ============================ */
const bg = $("#bg"), bctx = bg.getContext("2d"); let parts = [];
function sizeBg(){ bg.width = innerWidth*devicePixelRatio; bg.height = innerHeight*devicePixelRatio;
  const n = S.settings.hud==="full"?90:S.settings.hud==="clean"?0:45;
  parts = Array.from({length:n},()=>({x:Math.random()*bg.width,y:Math.random()*bg.height,r:Math.random()*1.6+.3,v:Math.random()*.25+.05,a:Math.random()*.5+.15})); }
const SURF = () => getComputedStyle(document.body).getPropertyValue("--surface").trim() || "#0a1014";
const INK = () => getComputedStyle(document.body).getPropertyValue("--text").trim() || "#dfe9ef";
function accentRGB(){ return getComputedStyle(document.body).getPropertyValue("--accent-rgb").trim() || "61,255,143"; }
let bgRGB = "61,255,143";
function bgLoop(){
  if(!S.settings.lowPower && parts.length){
    bctx.clearRect(0,0,bg.width,bg.height);
    for(const p of parts){ p.y -= p.v*devicePixelRatio; if(p.y<-5){p.y=bg.height+5;p.x=Math.random()*bg.width;}
      bctx.fillStyle=`rgba(${bgRGB},${p.a})`; bctx.beginPath(); bctx.arc(p.x,p.y,p.r*devicePixelRatio,0,7); bctx.fill(); }
  } else bctx.clearRect(0,0,bg.width,bg.height);
  requestAnimationFrame(bgLoop);
}
addEventListener("resize", sizeBg);

function applySettings(){
  const b = document.body;
  b.className = b.className.replace(/\b(theme|hud|mode)-\S+/g,"").replace(/\blow-power\b/,"").trim();
  const light = S.settings.mode==="light" || (S.settings.mode==="auto" && window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches);
  b.classList.add("theme-"+S.settings.theme, "hud-"+S.settings.hud, light?"mode-light":"mode-dark");
  if(S.settings.lowPower) b.classList.add("low-power");
  bgRGB = accentRGB(); sizeBg();
  const meta = $('meta[name="theme-color"]'); if(meta) meta.content = light ? "#eef2f4" : "#05080a";
}

/* ============================ TOAST ============================ */
function toast(msg){ const t = el(`<div class="toast glass bracket">${esc(msg)}</div>`); $("#toast-root").appendChild(t); setTimeout(()=>t.remove(), 2600); }

/* ============================ ROUTER ============================ */
function go(route){ S.route = route; save(); render(); }
function render(){
  if(typeof stopGraphs==="function") stopGraphs();
  const r = S.route || {view:"home"};
  const v = $("#view"); v.innerHTML = "";
  if(r.view === "project" && project(r.id)) renderProject(v, project(r.id), r.tab);
  else { S.route = {view:"home"}; renderHome(v); }
  $("#view").scrollTop = 0;
}
$("#btn-home").onclick = () => { sfx.close(); go({view:"home"}); };
$("#btn-settings").onclick = () => openSettings();

/* ============================ HOME ============================ */
function renderHome(v){
  $("#crumb").textContent = "// HOME · " + S.projects.length + " PROJECTS · " + S.strains.length + " STRAINS";
  const pg = el(`<div class="page">
    <div class="spread" style="margin:6px 0 16px">
      <div><div class="h-label">Command Center</div><h1 style="font-size:26px;margin-top:4px">Your Projects</h1></div>
      <div class="row">
        <button class="btn" id="h-import">⇪ Import file</button>
        <button class="btn primary" id="h-new">＋ New project</button>
      </div>
    </div>
    <div class="grid cards" id="h-list"></div>
    <hr class="sep">
    <div class="grid cards">
      <div class="glass bracket card"><div class="h-label">Strain catalog</div><div class="stat" style="margin:6px 0">${S.strains.length}</div>
        <div class="small muted">${S.strains.filter(s=>s.source==="user").length} yours · ${S.strains.filter(s=>s.source==="library").length} library</div>
        <div class="row" style="margin-top:10px"><button class="btn sm" id="h-cat">Open catalog</button></div></div>
      <div class="glass bracket card"><div class="h-label">Genetics vault</div><div class="stat" style="margin:6px 0">${(S.vault||[]).length}</div><div class="small muted">Pollen, seeds, mothers &amp; clones</div><div class="row" style="margin-top:10px"><button class="btn sm" id="h-vault">Open vault</button></div></div>
      <div class="glass bracket card"><div class="h-label">Grow reference</div><div style="font-size:20px;margin:8px 0" class="accent">${(window.BBG_REFERENCE||[]).length} problems</div><div class="small muted">Pests, diseases &amp; grow problems — symptoms, causes, prevention</div><div class="row" style="margin-top:10px"><button class="btn sm" id="h-ref">Open reference</button></div></div>
      <div class="glass bracket card"><div class="h-label">Theme</div><div style="font-size:20px;margin:8px 0" class="accent">${esc(THEMES.find(t=>t.id===S.settings.theme).name)}</div>
        <div class="small muted">7 themes · HUD intensity · sounds — in Settings</div></div>
    </div>
  </div>`);
  const list = $("#h-list", pg);
  if(!S.projects.length) list.appendChild(el(`<div class="glass card empty" style="grid-column:1/-1">No projects yet.<br><br><button class="btn primary" id="h-new2">＋ Start your first project</button></div>`));
  S.projects.forEach(p => {
    const day = daysBetween(p.started, new Date());
    const linked = p.linkedId && project(p.linkedId);
    const c = el(`<div class="glass bracket proj">
      <div class="spread"><span class="tag a">${p.mode==="breed"?"Breeding":"Growing"}</span><span class="tag">${p.env}</span></div>
      <h2 style="font-size:19px">${esc(p.name)}</h2>
      <div class="row small muted"><span>Day <b class="accent">${Math.max(0,day)}</b></span><span>·</span><span>${esc(p.stage||"—").toUpperCase()}</span>
      ${p.mode==="grow"?`<span>·</span><span>${(p.entries||[]).length} entries</span>`:`<span>·</span><span>${(p.crosses||[]).length} crosses</span>`}</div>
      ${linked?`<div class="tiny mono muted">⇄ LINKED: ${esc(linked.name)}</div>`:""}
    </div>`);
    c.onclick = () => { sfx.open(); go({view:"project", id:p.id, tab: p.mode==="grow"?"hub":"network"}); };
    list.appendChild(c);
  });
  v.appendChild(pg);
  const nb = () => openNewProject();
  $("#h-new",pg).onclick = nb; const n2 = $("#h-new2",pg); if(n2) n2.onclick = nb;
  $("#h-import",pg).onclick = importFlow;
  $("#h-cat",pg).onclick = () => openCatalogModal();
  $("#h-ref",pg).onclick = openReferenceList;
  $("#h-vault",pg).onclick = openVaultModal;
}

/* ============================ PROJECT ============================ */
function tabsFor(p){
  const t = [["hub","Hub"],["graphs","Graphs"],["network","Network"],["strains","Strains"],["predict","Potential ×"]];
  if(p.mode==="grow") t.push(["diary","Diary"],["cure","Dry/Cure"],["pheno","Pheno"],["vault","Vault"]); else t.push(["crosses","Crosses"],["pheno","Pheno"],["vault","Vault"],["diary","Log"]);
  t.push(["settings","Project"]); return t;
}
function renderProject(v, p, tab){
  tab = tab || (p.mode==="grow"?"hub":"network");
  $("#crumb").textContent = `// ${p.mode==="breed"?"BREED":"GROW"} · ${p.name} · ${tab}`;
  const pg = el(`<div class="page"><div class="spread" style="margin:4px 0 10px">
      <div><div class="h-label">${p.mode==="breed"?"Breeding project":"Grow project"} · ${esc(p.env)}</div><h1 style="font-size:22px;margin-top:3px">${esc(p.name)}</h1></div>
      <div class="row small mono muted">DAY <span class="stat" style="font-size:22px">${Math.max(0,daysBetween(p.started,new Date()))}</span></div>
    </div>
    <div class="tabs glass">${tabsFor(p).map(([k,l])=>`<button class="tab ${k===tab?"on":""}" data-t="${k}">${l}</button>`).join("")}</div>
    <div id="tabbody"></div></div>`);
  $$(".tab",pg).forEach(b => b.onclick = () => { stopNet(); go({view:"project", id:p.id, tab:b.dataset.t}); });
  v.appendChild(pg);
  const body = $("#tabbody", pg);
  stopNet();
  ({hub:renderHub, graphs:renderGraphs, network:renderNetwork, strains:renderStrains, diary:renderDiary, crosses:renderCrosses, cure:renderCure, pheno:renderPheno, vault:renderVault, predict:renderPredict, settings:renderProjectSettings}[tab]||renderHub)(body, p);
}

/* ---------- New project wizard ---------- */
function openNewProject(){
  const st = {mode:null, env:"indoor", lib:true, name:""};
  const m = modal(`<h2>New project</h2><div class="muted small">Breeding or growing? This changes the layout and tools.</div>
    <div class="choice-grid">
      <button class="choice" data-mode="breed"><b>🧬 Breeding</b><span class="small muted">Crosses, generations (F1–F6, BX, S1), lineage web, pollen &amp; seed records. Opens on the network web.</span></button>
      <button class="choice" data-mode="grow"><b>🌱 Growing</b><span class="small muted">Diary, countdowns, days-since timers, stage tracking and comparisons. Opens on the ring hub.</span></button>
    </div>
    <div class="form-grid">
      <label class="f">Project name<input type="text" id="np-name" placeholder="e.g. Winter Tent 2026"></label>
      <label class="f">Environment<select id="np-env"><option value="indoor">Indoor</option><option value="outdoor">Outdoor</option><option value="greenhouse">Greenhouse</option></select></label>
      <label class="f">Start date<input type="date" id="np-start" value="${todayISO()}"></label>
      <label class="f">Growing medium<select id="np-med"><option value="soil">Soil</option><option value="coco">Coco</option><option value="hydro">Hydro</option></select></label>
    </div>
    <div class="tiny muted" id="np-medhint" style="margin-top:6px"></div>
    <div class="row" style="margin-top:14px"><label class="switch"><input type="checkbox" id="np-lib" checked><span></span></label>
      <div><div>Include known strain library</div><div class="tiny muted">Shows the ~500-strain library in this project's network web (you can hide it later with filters).</div></div></div>
    <div class="modal-actions"><button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="np-go" disabled>Create</button></div>`);
  const medHint = () => { const mp = MEDIUM_PLAN[$("#np-med",m).value]; $("#np-medhint",m).textContent = `Grow projects start with ${mp.water?`Watered every ${mp.water}d and `:""}${mp.water?"Fed":"Reservoir / fed"} every ${mp.feed}d countdowns. ${mp.note} You can change them any time.`; };
  $("#np-med",m).onchange = medHint; medHint();
  $$(".choice", m).forEach(c => c.onclick = () => { $$(".choice",m).forEach(x=>x.classList.remove("on")); c.classList.add("on"); st.mode = c.dataset.mode; $("#np-go",m).disabled = false; });
  $("#np-go",m).onclick = () => {
    const p = {id:uid("pr"), name: $("#np-name",m).value.trim() || (st.mode==="breed"?"Breeding Project":"Grow Project"),
      mode: st.mode, env: $("#np-env",m).value, medium: $("#np-med",m).value, includeLibrary: $("#np-lib",m).checked,
      started: new Date($("#np-start",m).value || todayISO()).toISOString(), stage: st.mode==="grow"?"seedling":"planning",
      stageDates:{}, entries:[], timers:[], crosses:[], plants:[], linkedId:null, created: Date.now(), updated: Date.now()};
    if(p.mode==="grow"){
      p.stageDates.seedling = p.started;
      p.timers.push(...defaultGrowTimers(p));
    }
    S.projects.push(p); save(); closeModal(); sfx.ok(); toast("Project created");
    go({view:"project", id:p.id, tab: p.mode==="grow"?"hub":"network"});
  };
}

/* ============================ HUB (ring hub) ============================ */
function timerState(t){
  const now = new Date();
  if(t.kind === "since"){
    const d = Math.max(0, daysBetween(t.date, now));
    const frac = t.every ? d / t.every : Math.min(1, d/14);
    return {value:d, unit:"days since", frac, over: t.every && d >= t.every, text: t.every?`target every ${t.every}d`:"" };
  } else {
    const d = daysBetween(now, t.date);
    const total = Math.max(1, daysBetween(t.created || t.date, t.date));
    const frac = 1 - clamp(d/total, 0, 1);
    return {value: d, unit: d>=0?"days until":"days overdue", frac, over: d < 0, text: fmtDate(t.date)};
  }
}
function renderHubOld(body, p){
  const timers = p.timers || [];
  const wrap = el(`<div class="hub">
    <div class="glass bracket hub-ring" id="ring"></div>
    <div class="grid" style="align-content:start">
      <div class="glass card"><div class="spread"><div class="h-label">Stage</div><span class="tiny mono muted">tap to advance</span></div>
        <div class="stage-track" style="margin-top:10px">${(p.mode==="breed"?["planning","pollinating","seeding","harvested","stored"]:STAGES).map(s=>`<button data-s="${s}">${s}</button>`).join("")}</div></div>
      <div class="glass card"><div class="spread"><div class="h-label">Timers</div><button class="btn sm primary" id="t-add">＋ Timer</button></div>
        <div class="list" id="t-list" style="margin-top:10px"></div></div>
      <div class="glass card"><div class="spread"><div class="h-label">Quick log</div><span class="tiny muted mono">resets matching timers</span></div>
        <div class="chips" id="q-acts" style="margin-top:10px">${ACTIONS.map(a=>`<span class="chip" data-a="${a}">${a}</span>`).join("")}</div>
        <div class="row" style="margin-top:10px"><button class="btn sm" id="q-log">Log selected now</button><button class="btn sm ghost" id="q-full">Full entry…</button></div></div>
    </div></div>`);
  body.appendChild(wrap);
  // stage track
  const stages = p.mode==="breed"?["planning","pollinating","seeding","harvested","stored"]:STAGES;
  const si = stages.indexOf(p.stage);
  $$(".stage-track button", wrap).forEach((b,i) => { if(i<si) b.classList.add("done"); if(i===si) b.classList.add("on");
    b.onclick = () => { p.stage = b.dataset.s; p.stageDates = p.stageDates||{}; p.stageDates[p.stage] = p.stageDates[p.stage] || new Date().toISOString(); p.updated=Date.now(); save(); sfx.ok(); render(); }; });
  // timers list
  const tl = $("#t-list", wrap);
  if(!timers.length) tl.appendChild(el(`<div class="muted small">No timers. Add "days since" counters (watered, fed…) or "days until" countdowns (flip, harvest…).</div>`));
  timers.forEach(t => {
    const s = timerState(t);
    const row = el(`<div class="timer"><div class="n ${s.over?"":"accent"}" style="${s.over?"color:var(--warn)":""}">${Math.abs(s.value)}</div>
      <div style="flex:1;min-width:0"><div class="t" style="font-weight:600">${esc(t.label)}</div><div class="tiny muted mono">${s.unit.toUpperCase()} ${s.text?"· "+esc(s.text):""}</div></div>
      ${t.kind==="since"?`<button class="btn sm" data-done>✓ Done</button>`:`<button class="btn sm" data-ics title="Add to calendar">📅</button>`}
      <button class="btn sm ghost" data-edit>✎</button></div>`);
    const d = $("[data-done]",row); if(d) d.onclick = () => { logActions(p,[t.action||t.label.toLowerCase()], "", t); };
    const ic = $("[data-ics]",row); if(ic) ic.onclick = () => exportICS(p,t);
    $("[data-edit]",row).onclick = () => openTimer(p,t);
    tl.appendChild(row);
  });
  $("#t-add",wrap).onclick = () => openTimer(p,null);
  // quick log
  const sel = new Set();
  $$("#q-acts .chip",wrap).forEach(c => c.onclick = () => { c.classList.toggle("on"); sfx.toggle(c.classList.contains("on")); c.classList.contains("on")?sel.add(c.dataset.a):sel.delete(c.dataset.a); });
  $("#q-log",wrap).onclick = () => { if(!sel.size) return toast("Pick at least one action"); logActions(p,[...sel],""); };
  $("#q-full",wrap).onclick = () => openEntry(p,null);
  drawRing($("#ring",wrap), p);
}
const stemAct = w => { w = String(w||"").toLowerCase().replace(/[^a-z ]/g,"").trim(); if(/^fe(d|ed)/.test(w)) return "feed"; return w.replace(/(ing|ed|s)$/,""); };
function timerMatches(t, actions){
  if(t.action) return actions.includes(t.action);
  const L = stemAct(t.label); return !!L && actions.some(a => stemAct(a) === L || L.split(" ").includes(stemAct(a)));
}
function applyActionsToTimers(p, actions, whenISO, timer){
  const when = new Date(whenISO);
  (p.timers||[]).forEach(t => {
    if(!(t===timer || timerMatches(t, actions))) return;
    if(t.kind==="since"){ if(t===timer || when > new Date(t.date)) t.date = when.toISOString(); }
    else { // countdown linked to this action: roll it forward
      const span = t.every || Math.max(1, daysBetween(t.created || t.date, t.date));
      if(t.every || span > 0){ t.created = when.toISOString(); t.date = new Date(when.getTime() + span*DAY).toISOString(); }
    }
  });
}
function logActions(p, actions, note, timer){
  const e = {id:uid("en"), date:new Date().toISOString(), stage:p.stage, actions, note: note||"", plant:null, created:Date.now()};
  p.entries = p.entries||[]; p.entries.push(e);
  applyActionsToTimers(p, actions, e.date, timer);
  p.updated = Date.now(); save(); sfx.ok(); toast("Logged: " + actions.join(", ")); render();
}
function drawRing(host, p){
  const timers = (p.timers||[]).slice(0,6);
  const W = 520, C = W/2;
  const stages = p.mode==="breed"?["planning","pollinating","seeding","harvested","stored"]:STAGES;
  const si = Math.max(0, stages.indexOf(p.stage));
  const day = Math.max(0, daysBetween(p.started, new Date()));
  const stageDay = p.stageDates && p.stageDates[p.stage] ? Math.max(0,daysBetween(p.stageDates[p.stage], new Date())) : null;
  let svg = `<svg viewBox="0 0 ${W} ${W}" xmlns="http://www.w3.org/2000/svg">
    <defs><filter id="glow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
  // outer dial ticks
  for(let i=0;i<120;i++){ const a = i/120*Math.PI*2 - Math.PI/2, r1 = 248, r2 = i%10===0?236:242;
    svg += `<line x1="${C+r1*Math.cos(a)}" y1="${C+r1*Math.sin(a)}" x2="${C+r2*Math.cos(a)}" y2="${C+r2*Math.sin(a)}" stroke="var(--accent)" stroke-opacity="${i%10===0?.6:.2}" stroke-width="1.2"/>`; }
  // stage arcs
  const n = stages.length, gap = .03;
  stages.forEach((s,i) => { const a0 = i/n*Math.PI*2 - Math.PI/2 + gap, a1 = (i+1)/n*Math.PI*2 - Math.PI/2 - gap, r = 226;
    const on = i<=si; svg += arc(C,C,r,a0,a1,on?"var(--accent)":"rgba(255,255,255,.12)", on?5:3, on && i===si);
    const am = (a0+a1)/2, tr = 211, bottom = Math.sin(am) > 0.2;
    const pa0 = bottom ? a1 : a0, pa1 = bottom ? a0 : a1;
    svg += `<path id="sp${i}" d="M${C+tr*Math.cos(pa0)} ${C+tr*Math.sin(pa0)} A${tr} ${tr} 0 0 ${bottom?0:1} ${C+tr*Math.cos(pa1)} ${C+tr*Math.sin(pa1)}" fill="none"/>`;
    svg += `<text fill="${i===si?"var(--accent2)":"var(--dim)"}" font-size="10" font-family="var(--mono)" letter-spacing="1.5" dominant-baseline="middle"><textPath href="#sp${i}" startOffset="50%" text-anchor="middle">${s.toUpperCase()}</textPath></text>`; });
  // timer rings
  timers.forEach((t,i) => { const r = 176 - i*22, s = timerState(t), f = clamp(s.frac,0,1);
    svg += `<circle cx="${C}" cy="${C}" r="${r}" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="9"/>`;
    if(f>0) svg += arc(C,C,r,-Math.PI/2,-Math.PI/2+Math.max(.02,f)*Math.PI*2*0.999, s.over?"var(--warn)":"var(--accent)",9,true,true);
    svg += `<text x="${C-8}" y="${C-r}" text-anchor="end" fill="var(--dim)" font-size="9" font-family="var(--mono)" dominant-baseline="middle" letter-spacing="1">${esc(t.label.toUpperCase())} · ${Math.abs(s.value)}D</text>`; });
  // center
  svg += `<circle cx="${C}" cy="${C}" r="${Math.max(48, 176-timers.length*22-14)}" fill="rgba(0,0,0,.35)" stroke="var(--accent)" stroke-opacity=".3"/>
    <text x="${C}" y="${C-18}" text-anchor="middle" fill="var(--dim)" font-size="10" font-family="var(--mono)" letter-spacing="3">DAY</text>
    <text x="${C}" y="${C+16}" text-anchor="middle" fill="var(--accent)" font-size="44" font-family="var(--mono)" filter="url(#glow)">${day}</text>
    <text x="${C}" y="${C+40}" text-anchor="middle" fill="var(--dim)" font-size="9.5" font-family="var(--mono)" letter-spacing="2">${(p.stage||"").toUpperCase()}${stageDay!=null?" · D"+stageDay:""}</text></svg>`;
  host.innerHTML = svg;
}
function arc(cx,cy,r,a0,a1,color,w,glow,round){
  const x0=cx+r*Math.cos(a0), y0=cy+r*Math.sin(a0), x1=cx+r*Math.cos(a1), y1=cy+r*Math.sin(a1), large = (a1-a0)%(Math.PI*2) > Math.PI ? 1:0;
  return `<path d="M${x0} ${y0} A${r} ${r} 0 ${large} 1 ${x1} ${y1}" fill="none" stroke="${color}" stroke-width="${w}" ${round?'stroke-linecap="round"':""} ${glow?'filter="url(#glow)"':""}/>`;
}
function openTimer(p, t){
  const isNew = !t; t = t || {id:uid("tm"), label:"", kind:"since", action:"", date:new Date().toISOString(), every:null, created:new Date().toISOString()};
  const m = modal(`<h2>${isNew?"New":"Edit"} timer</h2>
    <div class="form-grid" style="margin-top:12px">
      <label class="f">Label<input type="text" id="t-label" value="${esc(t.label)}" placeholder="Watered / Flip to flower / Harvest"></label>
      <label class="f">Type<select id="t-kind"><option value="since" ${t.kind==="since"?"selected":""}>Days since (count up)</option><option value="until" ${t.kind==="until"?"selected":""}>Days until (countdown)</option></select></label>
      <label class="f">${t.kind==="since"?"Last done":"Target date"}<input type="date" id="t-date" value="${(t.date||"").slice(0,10)}"></label>
      <label class="f">Target every (days)<input type="number" id="t-every" min="0" value="${t.every??""}" placeholder="optional"></label>
      <label class="f">Linked action<select id="t-act"><option value="">— none —</option>${ACTIONS.map(a=>`<option ${t.action===a?"selected":""}>${a}</option>`).join("")}</select></label>
    </div>
    <div class="tiny muted" style="margin-top:8px">Logging the linked action resets a "Days since" timer, and rolls a "Days until" timer forward by its "every" days. Countdowns can be added to your phone/PC calendar (📅).</div>
    <div class="tiny muted" style="margin-top:6px">${esc(medPlan(p).note)} ${esc(LIFT_TIP)}</div>
    <div class="modal-actions">${isNew?"":`<button class="btn danger" id="t-del">Delete</button>`}<button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="t-save">Save</button></div>`);
  $("#t-save",m).onclick = () => {
    t.label = $("#t-label",m).value.trim() || "Timer"; t.kind = $("#t-kind",m).value; t.every = num($("#t-every",m).value);
    t.action = $("#t-act",m).value; const d = $("#t-date",m).value; t.date = d ? new Date(d+"T12:00:00").toISOString() : new Date().toISOString();
    if(isNew){ t.created = new Date().toISOString(); p.timers.push(t); }
    p.updated = Date.now(); save(); closeModal(); sfx.ok(); render(); };
  const del = $("#t-del",m); if(del) del.onclick = () => { p.timers = p.timers.filter(x=>x!==t); save(); closeModal(); sfx.close(); render(); };
}

function offerMediumTimers(p){
  const mp = medPlan(p), ts = p.timers||[], wt = ts.find(t=>t.action==="watered"), ft = ts.find(t=>t.action==="fed");
  const m = modal(`<h2>Update watering &amp; feeding?</h2><div class="small" style="margin-top:8px">${esc(mp.note)}</div>
    <div class="small" style="margin-top:10px">Suggested for ${esc(mp.label)}: ${mp.water?`<b>water every ${mp.water}d</b>, `:"<b>no watering timer</b>, "}<b>${mp.water?"feed":"reservoir / feed"} every ${mp.feed}d</b>.</div>
    <div class="tiny muted" style="margin-top:6px">Now: ${wt?`Watered every ${wt.every??"—"}d`:"no Watered timer"} · ${ft?`Fed every ${ft.every??"—"}d`:"no Fed timer"}. Nothing changes unless you tap Update.</div>
    <div class="modal-actions"><button class="btn ghost" data-close>Keep mine</button><button class="btn primary" id="mt-go">Update</button></div>`);
  $("#mt-go",m).onclick = () => {
    const now = new Date();
    const setT = (t, every, label, action) => { if(!every){ if(t) p.timers = p.timers.filter(x=>x!==t); return; }
      if(!t){ t = {id:uid("tm"), label, kind:"until", action, created:now.toISOString(), date:new Date(now.getTime()+every*DAY).toISOString(), every}; p.timers.push(t); return; }
      const last = t.kind==="until" ? new Date(t.created||now) : new Date(t.date); t.kind="until"; t.every=every; t.created=last.toISOString(); t.date=new Date(last.getTime()+every*DAY).toISOString(); };
    setT(wt, mp.water, "Watered", "watered"); setT(ft, mp.feed, p.medium==="hydro"?"Reservoir / fed":"Fed", "fed");
    p.updated=Date.now(); save(); closeModal(); sfx.ok(); toast("Watering & feeding updated"); render(); };
}

/* ============================ DIARY ============================ */
const ENTRY_FIELDS = [
  ["height","Height",()=>uLen(),"len"],["ph","pH","","n"],["ec","EC","mS/cm","n"],["temp","Temp",()=>uTemp(),"temp"],
  ["rh","Humidity","%","n"],["light","Light hours","h","n"],["water","Water","L","n"]
];
function drawSpark(host, entries){
  const keys = [["height","Height",uLen()],["ph","pH",""],["ec","EC",""],["temp","Temp",uTemp()],["rh","RH","%"]];
  const have = keys.filter(([k]) => entries.filter(e=>e[k]!=null).length >= 2);
  if(!have.length){ host.innerHTML = `<div class="h-label">Trends</div><div class="small muted" style="margin-top:6px">Log at least two entries with numbers to see trend lines here.</div>`; return; }
  host.innerHTML = `<div class="h-label">Trends</div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr));margin-top:8px">${have.map(([k,l,u]) => {
    const pts = entries.filter(e=>e[k]!=null).map(e=>({t:new Date(e.date).getTime(), v: k==="height"?cmTo(e[k]):k==="temp"?cTo(e[k]):e[k]}));
    pts.forEach((p,i)=>p.i=i); const vs = pts.map(p=>p.v), lo = Math.min(...vs), hi = Math.max(...vs);
    const X = i => 4 + i/Math.max(1,pts.length-1)*192, Y = v => 50 - (hi===lo?.5:(v-lo)/(hi-lo))*42;
    const d = pts.map((p,i)=>(i?"L":"M")+X(p.i).toFixed(1)+" "+Y(p.v).toFixed(1)).join(" ");
    return `<div><div class="spread tiny mono muted"><span>${l.toUpperCase()}</span><span class="accent">${vs[vs.length-1]}${u}</span></div>
      <svg viewBox="0 0 200 56" style="width:100%;height:56px"><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="1.8" style="filter:drop-shadow(0 0 4px var(--accent))"/>
      ${pts.map(p=>`<circle cx="${X(p.i)}" cy="${Y(p.v)}" r="2.2" fill="var(--accent2)"/>`).join("")}</svg></div>`; }).join("")}</div>`;
}
/* ---------- photos (IndexedDB) ---------- */
const PDB = {
  _db:null,
  open(){ if(this._db) return Promise.resolve(this._db); return new Promise((res,rej)=>{ const r = indexedDB.open("blackboxgreens-photos",1);
    r.onupgradeneeded = () => r.result.createObjectStore("photos"); r.onsuccess = () => { this._db = r.result; res(this._db); }; r.onerror = () => rej(r.error); }); },
  async put(id, data){ const db = await this.open(); return new Promise((res,rej)=>{ const t = db.transaction("photos","readwrite"); t.objectStore("photos").put(data,id); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); },
  async get(id){ const db = await this.open(); return new Promise(res=>{ const r = db.transaction("photos").objectStore("photos").get(id); r.onsuccess = () => res(r.result||null); r.onerror = () => res(null); }); },
  async del(id){ const db = await this.open(); return new Promise(res=>{ const t = db.transaction("photos","readwrite"); t.objectStore("photos").delete(id); t.oncomplete = () => res(); }); }
};
function compressImage(file, max=1400, q=.82){ return new Promise((res,rej)=>{ const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => { const k = Math.min(1, max/Math.max(img.width,img.height)); const c = document.createElement("canvas"); c.width = Math.round(img.width*k); c.height = Math.round(img.height*k);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg",q)); };
  img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Could not read image")); }; img.src = url; }); }
function loadThumbs(root){ $$("img[data-pid]",root).forEach(async im => { const d = await PDB.get(im.dataset.pid); if(d) im.src = d; else im.closest(".thumb") && im.closest(".thumb").classList.add("missing"); }); }
function projectPhotos(p){ return (p.entries||[]).filter(e=>(e.photos||[]).length).sort((a,b)=>new Date(a.date)-new Date(b.date)).flatMap(e=>e.photos.map(pid=>({pid, e}))); }
async function openPhoto(p, pid, comparePid){
  const all = projectPhotos(p); let i = Math.max(0, all.findIndex(x=>x.pid===pid));
  const cap = x => `<div class="tiny mono muted" style="margin-top:6px">${fmtDate(x.e.date)} · DAY ${Math.max(0,daysBetween(p.started,x.e.date))} · ${esc((x.e.stage||"").toUpperCase())}${x.e.plant?" · "+esc(((p.plants||[]).find(pl=>pl.id===x.e.plant)||{}).name||""):""}</div>`;
  const m = modal(`<div class="spread"><div class="h-label">Photo ${comparePid?"comparison":""}</div><div class="row"><span class="tiny muted mono" id="ph-n"></span></div></div>
    <div id="ph-body" class="ph-body"></div>
    <div class="modal-actions"><button class="btn ghost" id="ph-prev">◀</button><button class="btn ghost" id="ph-next">▶</button><button class="btn" id="ph-cmp">⇆ Compare…</button><button class="btn primary" data-close>Close</button></div>`);
  const body = $("#ph-body",m);
  async function draw(){
    const a = all[i]; $("#ph-n",m).textContent = `${i+1} / ${all.length}`;
    if(comparePid){ const b = all.find(x=>x.pid===comparePid); const [da,db] = await Promise.all([PDB.get(a.pid), PDB.get(b.pid)]);
      const dd = daysBetween(b.e.date, a.e.date);
      body.innerHTML = `<div class="ph-cmp"><div><img src="${db||""}">${cap(b)}</div><div><img src="${da||""}">${cap(a)}</div></div><div class="small accent mono" style="text-align:center;margin-top:6px">${Math.abs(dd)} DAYS APART</div>`;
    } else { const d = await PDB.get(a.pid); body.innerHTML = `<img src="${d||""}" class="ph-one">${cap(a)}${a.e.note?`<div class="small" style="margin-top:4px">${esc(a.e.note)}</div>`:""}`; }
  }
  $("#ph-prev",m).onclick = () => { i = (i-1+all.length)%all.length; draw(); };
  $("#ph-next",m).onclick = () => { i = (i+1)%all.length; draw(); };
  $("#ph-cmp",m).onclick = () => { if(all.length<2) return toast("Add at least two photos to compare");
    body.innerHTML = `<div class="small muted" style="margin:6px 0">Pick a photo to compare with:</div><div class="thumbs big">${all.filter(x=>x.pid!==all[i].pid).map(x=>`<button class="thumb" data-c="${x.pid}"><img data-pid="${x.pid}"><span>D${Math.max(0,daysBetween(p.started,x.e.date))}</span></button>`).join("")}</div>`;
    loadThumbs(body); $$("[data-c]",body).forEach(b => b.onclick = () => { comparePid = b.dataset.c; draw(); }); };
  draw();
}

/* ---------- target ranges ---------- */
function targetFor(p, key, stage){
  const T = window.BBG_TARGETS || {stage:{},ph:{}};
  if(key==="ph") return T.ph[p.medium||"soil"] || null;
  const st = T.stage[stage] || null; return st && st[key] || null;
}
function rangeText(key, r){ if(!r) return ""; const c = v => key==="temp" ? cTo(v) : v; return `${c(r[0])}–${c(r[1])}`; }
function outOfRange(p, e, key){ const r = targetFor(p, key, e.stage); const v = e[key]; if(!r || v==null) return false; return v < r[0] || v > r[1]; }

/* ---------- DIARY ---------- */
function renderDiary(body, p){
  const entries = (p.entries||[]).slice().sort((a,b)=> (new Date(b.date)-new Date(a.date)) || ((b.created||0)-(a.created||0)));
  const plants = p.plants||[];
  const nPhotos = projectPhotos(p).length;
  const w = el(`<div>
    <div class="spread" style="margin-bottom:10px"><div class="row">
      <select id="d-plant" style="width:auto"><option value="">All (batch + plants)</option><option value="__batch">Batch only</option>${plants.map(pl=>`<option value="${pl.id}">${esc(pl.name)}</option>`).join("")}</select>
      <button class="btn sm" id="d-plants">🪴 Plants (${plants.length})</button>
      ${nPhotos?`<button class="btn sm" id="d-gallery">🖼 Photos (${nPhotos})</button>`:""}</div>
      <button class="btn primary" id="d-add">＋ Entry</button></div>
    <div class="glass card" style="margin-bottom:12px" id="d-chart"></div>
    <div class="list" id="d-list"></div></div>`);
  body.appendChild(w);
  const REF = window.BBG_REFERENCE || [];
  const draw = () => {
    const f = $("#d-plant",w).value;
    const list = $("#d-list",w); list.innerHTML = "";
    const shown = entries.filter(e => !f || (f==="__batch" ? !e.plant : e.plant===f));
    if(!shown.length) list.appendChild(el(`<div class="glass card empty">No entries yet. Log height, pH, EC, climate, actions, photos and notes — each entry is compared with the one before it and checked against target ranges.</div>`));
    shown.forEach((e,i) => {
      const prev = shown.slice(i+1).find(x => (x.plant||null)===(e.plant||null));
      const metrics = ENTRY_FIELDS.filter(([k])=>e[k]!=null).map(([k,l,u,t]) => {
        const val = t==="len"?cmTo(e[k]):t==="temp"?cTo(e[k]):e[k];
        let d = ""; if(prev && prev[k]!=null){ const pv = t==="len"?cmTo(prev[k]):t==="temp"?cTo(prev[k]):prev[k]; const diff = +(val-pv).toFixed(2);
          if(diff) d = ` <span class="delta ${diff>0?"up":"down"} tiny mono">${diff>0?"▲":"▼"}${Math.abs(diff)}</span>`; }
        const bad = outOfRange(p,e,k), r = targetFor(p,k,e.stage);
        return `<span class="tag ${bad?"warnt":""}" ${r?`title="Target ${rangeText(k,r)}"`:""}>${bad?"⚠ ":""}${l}: <b style="color:var(--text)">${val}</b>${typeof u==="function"?u():u}${d}${bad?` <span class="tiny">(target ${rangeText(k,r)})</span>`:""}</span>`; }).join(" ");
      const pl = plants.find(x=>x.id===e.plant);
      const probs = (e.problems||[]).map(id=>REF.find(r=>r.id===id)).filter(Boolean);
      const row = el(`<div class="li glass" style="align-items:flex-start;flex-direction:column;gap:6px">
        <div class="spread" style="width:100%"><div class="row"><b>${fmtDate(e.date)}</b><span class="tag a">${esc(e.stage||"")}</span>${pl?`<span class="tag">🪴 ${esc(pl.name)}</span>`:""}
        ${prev?`<span class="tiny muted mono">+${daysBetween(prev.date,e.date)}d since last</span>`:""}</div><button class="btn sm ghost" data-ed>✎</button></div>
        ${(e.actions||[]).length?`<div class="chips">${e.actions.map(a=>`<span class="chip on" style="cursor:default;${actionColor(p,a)?`border-color:${actionColor(p,a)};color:${actionColor(p,a)}`:""}">${esc(a)}</span>`).join("")}</div>`:""}
        ${metrics?`<div class="row">${metrics}</div>`:""}
        ${probs.length?`<div class="chips">${probs.map(r=>`<span class="chip probchip" data-ref="${r.id}">⚠ ${esc(r.name)}</span>`).join("")}</div>`:""}
        ${(e.photos||[]).length?`<div class="thumbs">${e.photos.map(pid=>`<button class="thumb" data-ph="${pid}"><img data-pid="${pid}" alt=""></button>`).join("")}</div>`:""}
        ${e.note?`<div class="small" style="white-space:pre-wrap">${esc(e.note)}</div>`:""}</div>`);
      $("[data-ed]",row).onclick = () => openEntry(p,e);
      $$("[data-ph]",row).forEach(b => b.onclick = () => openPhoto(p, b.dataset.ph));
      $$("[data-ref]",row).forEach(b => b.onclick = () => openReference(b.dataset.ref));
      list.appendChild(row);
    });
    loadThumbs(list);
    drawSpark($("#d-chart",w), shown.slice().reverse());
  };
  $("#d-plant",w).onchange = draw;
  $("#d-add",w).onclick = () => openEntry(p,null);
  $("#d-plants",w).onclick = () => openPlants(p);
  const g = $("#d-gallery",w); if(g) g.onclick = () => openPhoto(p, projectPhotos(p).slice(-1)[0].pid);
  draw();
}
function openEntry(p, e, prefill){
  const isNew = !e; e = e || Object.assign({id:uid("en"), date:new Date().toISOString(), stage:p.stage, actions:[], note:"", plant:null, photos:[], problems:[], created:Date.now()}, prefill||{});
  e.photos = e.photos || []; e.problems = e.problems || [];
  const photos = e.photos.slice(), probs = new Set(e.problems);
  const plants = p.plants||[];
  const REF = window.BBG_REFERENCE || [];
  const stages = p.mode==="breed"?["planning","pollinating","seeding","harvested","stored"]:STAGES;
  const m = modal(`<h2>${isNew?"New":"Edit"} ${p.mode==="breed"?"log":"diary"} entry</h2>
    <div class="form-grid" style="margin-top:12px">
      <label class="f">Date &amp; time<input type="datetime-local" id="e-date" value="${new Date(new Date(e.date).getTime()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16)}"></label>
      <label class="f">Stage<select id="e-stage">${stages.map(s=>`<option ${s===e.stage?"selected":""}>${s}</option>`).join("")}</select></label>
      <label class="f">Plant<select id="e-plant"><option value="">Whole batch</option>${plants.map(pl=>`<option value="${pl.id}" ${pl.id===e.plant?"selected":""}>${esc(pl.name)}</option>`).join("")}</select></label>
      ${ENTRY_FIELDS.map(([k,l,u,t]) => { const val = e[k]==null?"":(t==="len"?cmTo(e[k]):t==="temp"?cTo(e[k]):e[k]);
        return `<label class="f">${l} ${(typeof u==="function"?u():u)?"("+(typeof u==="function"?u():u)+")":""}<input type="number" step="any" data-k="${k}" data-t="${t}" value="${val}"><span class="tiny tgt" data-tg="${k}"></span></label>`; }).join("")}
    </div>
    <div class="tiny muted" style="margin-top:6px">Targets are general guidelines for the selected stage${p.medium?` and ${esc(p.medium)} medium`:""} (set the medium in the Project tab).</div>
    <div class="h-label" style="margin:14px 0 6px">Actions</div>
    <div class="chips" id="e-acts">${ACTIONS.map(a=>`<span class="chip ${e.actions.includes(a)?"on":""}" data-a="${a}" ${chipStyle(actionColor(p,a))}>${actionColor(p,a)?"● ":""}${a}</span>`).join("")}</div>
    <div class="h-label" style="margin:14px 0 6px">Photos</div>
    <div class="thumbs" id="e-photos"></div>
    <div class="row" style="margin-top:6px"><button class="btn sm" id="e-addph">📷 Add photo</button><span class="tiny muted">Stored on this device, resized to save space.</span></div>
    <details style="margin-top:12px"><summary class="h-label" style="cursor:pointer">Problems spotted ${probs.size?`(${probs.size})`:""}</summary>
      <div class="chips" id="e-probs" style="margin-top:8px">${REF.map(r=>`<span class="chip ${probs.has(r.id)?"on":""}" data-pr="${r.id}">${esc(r.name)}</span>`).join("")}</div>
      <div class="tiny muted" style="margin-top:4px">Tagging a problem links this entry to the grow reference (symptoms, causes, prevention).</div></details>
    <label class="f" style="margin-top:12px">Notes<textarea id="e-note" placeholder="Observations, training, problems, smells…">${esc(e.note)}</textarea></label>
    <div class="modal-actions">${isNew?"":`<button class="btn danger" id="e-del">Delete</button>`}<button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="e-save">Save</button></div>`);
  const updT = () => { const stg = $("#e-stage",m).value;
    $$("[data-k]",m).forEach(i => { const k = i.dataset.k, r = targetFor(p,k,stg), lab = $(`[data-tg="${k}"]`,m); if(!lab) return;
      if(!r){ lab.textContent = ""; i.classList.remove("bad"); return; }
      const v0 = num(i.value), v = v0==null?null:(i.dataset.t==="temp"?toC(v0):v0);
      const bad = v!=null && (v<r[0]||v>r[1]); i.classList.toggle("bad", bad); lab.textContent = (bad?"⚠ outside ":"target ") + rangeText(k,r); lab.style.color = bad?"var(--bad)":"var(--dim)"; }); };
  $$("[data-k]",m).forEach(i => i.oninput = updT); $("#e-stage",m).onchange = updT; updT();
  const drawPh = () => { const h = $("#e-photos",m); h.innerHTML = photos.length ? photos.map(pid=>`<div class="thumb"><img data-pid="${pid}"><button class="thumb-x" data-rm="${pid}">✕</button></div>`).join("") : `<span class="tiny muted">No photos.</span>`;
    loadThumbs(h); $$("[data-rm]",h).forEach(b => b.onclick = () => { photos.splice(photos.indexOf(b.dataset.rm),1); drawPh(); }); };
  drawPh();
  $("#e-addph",m).onclick = () => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.multiple = true;
    inp.onchange = async () => { for(const f of inp.files){ try{ const d = await compressImage(f); const id = uid("ph"); await PDB.put(id,d); photos.push(id); }catch(err){ toast("Couldn't add a photo"); } } drawPh(); sfx.ok(); };
    inp.click(); };
  $$("#e-acts .chip",m).forEach(c => c.onclick = () => { c.classList.toggle("on"); sfx.toggle(c.classList.contains("on")); });
  $$("#e-probs .chip",m).forEach(c => c.onclick = () => { c.classList.toggle("on"); const id = c.dataset.pr; c.classList.contains("on")?probs.add(id):probs.delete(id); sfx.toggle(c.classList.contains("on")); });
  $("#e-save",m).onclick = () => {
    e.date = new Date($("#e-date",m).value).toISOString(); e.stage = $("#e-stage",m).value; e.plant = $("#e-plant",m).value || null;
    $$("[data-k]",m).forEach(i => { const v = num(i.value); e[i.dataset.k] = v==null?null:(i.dataset.t==="len"?toCm(v):i.dataset.t==="temp"?toC(v):v); });
    e.actions = $$("#e-acts .chip.on",m).map(c=>c.dataset.a); e.note = $("#e-note",m).value; e.photos = photos.slice(); e.problems = [...probs];
    if(isNew){ p.entries.push(e); if(new Date(e.date) <= new Date()) applyActionsToTimers(p, e.actions, e.date); }
    p.updated = Date.now(); save(); closeModal(); sfx.ok(); render(); };
  const del = $("#e-del",m); if(del) del.onclick = () => { if(!confirm("Delete this entry?")) return; (e.photos||[]).forEach(pid=>PDB.del(pid)); p.entries = p.entries.filter(x=>x!==e); save(); closeModal(); sfx.close(); render(); };
}

/* ---------- grow reference ---------- */
function openReference(id){
  const REF = window.BBG_REFERENCE || [], SRC = window.BBG_REF_SOURCES || {};
  const r = REF.find(x=>x.id===id); if(!r) return;
  const li = arr => `<ul class="ref-ul">${arr.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`;
  modal(`<div class="h-label">${r.kind==="pest"?"Pest":r.kind==="disease"?"Disease":"Grow problem"} · general guidance, not a diagnosis</div><h2 style="margin:4px 0">${esc(r.name)}</h2><div class="tiny muted mono">${esc(r.cause)}</div>
    <div class="h-label" style="margin:14px 0 4px;color:var(--accent)">What you see</div>${li(r.symptoms)}
    <div class="h-label" style="margin:12px 0 4px;color:var(--accent)">What favors it</div>${li(r.favored)}
    <div class="h-label" style="margin:12px 0 4px;color:var(--accent)">When to watch</div><div class="small">${esc(r.when)}</div>
    <div class="h-label" style="margin:12px 0 4px;color:var(--accent)">Prevent &amp; respond</div>${li(r.prevent)}
    ${r.sources.length?`<div class="tiny muted" style="margin-top:12px">Sources: ${r.sources.map(s=>SRC[s]?(SRC[s].url?`<a href="${esc(SRC[s].url)}" target="_blank" style="color:var(--accent2)">${esc(SRC[s].title)}</a>`:esc(SRC[s].title)):"").join(" · ")}</div>`:""}
    <div class="modal-actions"><button class="btn ghost" id="rf-all">All problems</button><button class="btn primary" data-close>Close</button></div>`);
  $("#rf-all").onclick = openReferenceList;
}
function openReferenceList(){
  const REF = window.BBG_REFERENCE || [];
  const m = modal(`<h2>Grow reference</h2><div class="small muted">Pests, diseases and common problems — symptoms, causes and prevention. General guidance, not a diagnosis.</div>
    <div class="row" style="margin:12px 0"><input type="search" id="rl-q" placeholder="Search symptoms or names…" style="flex:1"><div class="chips">${[["all","All"],["disease","Diseases"],["pest","Pests"],["abiotic","Problems"]].map(([k,l],i)=>`<span class="chip ${i?"":"on"}" data-k="${k}">${l}</span>`).join("")}</div></div>
    <div class="list" id="rl-list"></div><div class="modal-actions"><button class="btn primary" data-close>Close</button></div>`);
  let kind = "all";
  const draw = () => { const q = $("#rl-q",m).value.toLowerCase(); const l = $("#rl-list",m); l.innerHTML = "";
    REF.filter(r => (kind==="all"||r.kind===kind) && (!q || JSON.stringify(r).toLowerCase().includes(q))).forEach(r => {
      const row = el(`<div class="li" style="cursor:pointer"><span class="tag ${r.kind==="pest"?"":"a"}">${r.kind}</span><div class="grow"><div class="t">${esc(r.name)}</div><div class="tiny muted">${esc(r.symptoms[0])}</div></div><span class="muted">›</span></div>`);
      row.onclick = () => openReference(r.id); l.appendChild(row); }); };
  $("#rl-q",m).oninput = draw; $$("[data-k]",m).forEach(c => c.onclick = () => { $$("[data-k]",m).forEach(x=>x.classList.remove("on")); c.classList.add("on"); kind = c.dataset.k; draw(); });
  draw();
}

function openPlants(p){
  p.plants = p.plants||[];
  const m = modal(`<h2>Plants</h2><div class="small muted">Track the batch as one, or split it into individual plants (pheno hunts). Entries can target the batch or one plant.</div>
    <div class="list" id="pl-list" style="margin:12px 0"></div>
    <div class="row"><input type="text" id="pl-name" placeholder="Plant name, e.g. #1 or Pheno A" style="flex:1"><select id="pl-strain" style="flex:1"><option value="">Strain (optional)</option>${S.strains.map(s=>`<option value="${s.id}">${esc(sName(s))}</option>`).join("")}</select><button class="btn" id="pl-add">Add</button></div>
    <div class="row" style="margin-top:8px"><button class="btn sm" id="pl-split">Quick split: add #1–#N</button><input type="number" id="pl-n" value="6" min="1" max="200" style="width:80px"></div>
    <div class="modal-actions"><button class="btn primary" data-close>Done</button></div>`, render);
  const draw = () => { const l = $("#pl-list",m); l.innerHTML = p.plants.length?"":`<div class="muted small">No individual plants — tracking as one batch.</div>`;
    p.plants.forEach(pl => { const r = el(`<div class="li"><span class="dot" style="color:var(--accent);background:var(--accent)"></span><div class="grow"><div class="t">${esc(pl.name)}</div><div class="tiny muted">${esc(pl.strainId&&strainById(pl.strainId)?sName(strainById(pl.strainId)):"")}</div></div><button class="btn sm danger">✕</button></div>`);
      $("button",r).onclick = () => { p.plants = p.plants.filter(x=>x!==pl); save(); draw(); }; l.appendChild(r); }); };
  $("#pl-add",m).onclick = () => { const n = $("#pl-name",m).value.trim(); if(!n) return; p.plants.push({id:uid("pl"), name:n, strainId:$("#pl-strain",m).value||null}); $("#pl-name",m).value=""; save(); draw(); };
  $("#pl-split",m).onclick = () => { const n = clamp(+$("#pl-n",m).value||0,1,200); const st = $("#pl-strain",m).value||null; const base = p.plants.length;
    for(let i=1;i<=n;i++) p.plants.push({id:uid("pl"), name:"#"+(base+i), strainId:st}); save(); draw(); sfx.ok(); };
  draw();
}

/* ============================ CROSSES (breeding) ============================ */
const GENS = ["F1","F2","F3","F4","F5","F6+","BX1","BX2","BX3","S1","S2","IBL","polyhybrid","unknown"];
function renderCrosses(body, p){
  const w = el(`<div><div class="spread" style="margin-bottom:10px"><div class="small muted">Record each pollination. Save the result as a new strain and it joins the network web with its parents.</div>
    <button class="btn primary" id="c-add">＋ Cross</button></div><div class="list" id="c-list"></div>
    <div class="glass card small muted" style="margin-top:12px">🧪 Planning a cross? <b class="accent">Potential ×</b> predicts what the seeds will likely grow into — <button class="btn sm" id="c-px">Open Potential ×</button></div></div>`);
  body.appendChild(w);
  const l = $("#c-list",w); { const b = $("#c-px",w); if(b) b.onclick = () => go({view:"project", id:p.id, tab:"predict"}); }
  if(!(p.crosses||[]).length) l.appendChild(el(`<div class="glass card empty">No crosses yet.</div>`));
  (p.crosses||[]).slice().reverse().forEach(c => {
    const r = el(`<div class="li glass"><div class="grow"><div class="t">${esc(c.mother)} <span class="accent">×</span> ${esc(c.father)}</div>
      <div class="tiny muted mono">${esc(c.generation)} · ${fmtDate(c.date)} · seeds ${c.seeds??"—"} · germinated ${c.germinated??"—"}${c.seeds&&c.germinated!=null?` (${Math.round(c.germinated/c.seeds*100)}%)`:""}</div>
      ${c.note?`<div class="small" style="margin-top:4px">${esc(c.note)}</div>`:""}</div>
      ${c.offspringId&&strainById(c.offspringId)?`<span class="tag a">⇢ ${esc(sName(strainById(c.offspringId)))}</span>`:`<button class="btn sm" data-off>Save as strain</button>`}
      <button class="btn sm ghost" data-e>✎</button></div>`);
    $("[data-e]",r).onclick = () => openCross(p,c);
    const o = $("[data-off]",r); if(o) o.onclick = () => { const s = blankStrain(); s.identity.name = c.name || `${c.mother} x ${c.father} ${c.generation}`; s.identity.generation = c.generation;
      s.lineage.status="known"; s.lineage.mother.name=c.mother; s.lineage.father.name=c.father; s.lineage.confidence="high"; s.user_fields.tags=["my-cross"];
      const ma = findStrainByName(c.mother), fa = findStrainByName(c.father);
      if(ma && fa){ ["indica","sativa","ruderalis"].forEach(k => { const a=get(ma,"street_profile.species_mix."+k), b=get(fa,"street_profile.species_mix."+k); if(a!=null&&b!=null) s.street_profile.species_mix[k]=Math.round((a+b)/2); }); }
      s.projectId = p.id; S.strains.push(s); c.offspringId = s.id; save(); sfx.ok(); toast("Saved to catalog"); openStrain(s); };
    l.appendChild(r);
  });
  $("#c-add",w).onclick = () => openCross(p,null);
}
function openCross(p, c){
  const isNew = !c; c = c || {id:uid("cx"), mother:"", father:"", generation:"F1", date:new Date().toISOString(), seeds:null, germinated:null, note:"", name:""};
  const opts = S.strains.slice().sort((a,b)=>sName(a).localeCompare(sName(b))).map(s=>`<option value="${esc(sName(s))}">`).join("");
  const m = modal(`<h2>${isNew?"New":"Edit"} cross</h2><datalist id="snames">${opts}</datalist>
    <div class="form-grid" style="margin-top:12px">
      <label class="f">Mother (♀ seed parent)<input type="text" list="snames" id="c-m" value="${esc(c.mother)}"></label>
      <label class="f">Father (♂ pollen donor)<input type="text" list="snames" id="c-f" value="${esc(c.father)}"></label>
      <label class="f">Generation<select id="c-g">${GENS.map(g=>`<option ${g===c.generation?"selected":""}>${g}</option>`).join("")}</select></label>
      <label class="f">Date<input type="date" id="c-d" value="${c.date.slice(0,10)}"></label>
      <label class="f">Seeds collected<input type="number" id="c-s" value="${c.seeds??""}"></label>
      <label class="f">Germinated<input type="number" id="c-gm" value="${c.germinated??""}"></label>
      <label class="f">Offspring name (optional)<input type="text" id="c-n" value="${esc(c.name||"")}"></label>
    </div><label class="f" style="margin-top:10px">Notes<textarea id="c-note">${esc(c.note)}</textarea></label>
    <div class="modal-actions">${isNew?"":`<button class="btn danger" id="c-del">Delete</button>`}<button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="c-save">Save</button></div>`);
  $("#c-save",m).onclick = () => { c.mother=$("#c-m",m).value.trim(); c.father=$("#c-f",m).value.trim(); if(!c.mother||!c.father) return toast("Enter both parents");
    c.generation=$("#c-g",m).value; c.date=new Date($("#c-d",m).value+"T12:00:00").toISOString(); c.seeds=num($("#c-s",m).value); c.germinated=num($("#c-gm",m).value); c.note=$("#c-note",m).value; c.name=$("#c-n",m).value.trim();
    if(isNew) p.crosses.push(c); p.updated=Date.now(); save(); closeModal(); sfx.ok(); render(); };
  const d = $("#c-del",m); if(d) d.onclick = () => { p.crosses = p.crosses.filter(x=>x!==c); save(); closeModal(); render(); };
}

/* ============================ STRAINS ============================ */
function blankStrain(){
  const tpl = JSON.parse(JSON.stringify(TEMPLATE)); stripGuides(tpl);
  tpl.id = uid("st"); tpl.source = "user"; tpl.updated = Date.now(); return tpl;
}
function stripGuides(o){ if(o && typeof o==="object"){ for(const k of Object.keys(o)){ if(k.startsWith("_field_guide")) delete o[k]; else stripGuides(o[k]); } } return o; }
function strainMeta(s){
  const mix = get(s,"street_profile.species_mix")||{}; const thc = get(s,"chemotype.thc_pct")||{};
  const parts = [];
  const dom = dominance(s); if(dom) parts.push(dom);
  if(get(s,"chemotype.type")) parts.push("Type "+get(s,"chemotype.type"));
  if(thc.avg!=null||thc.min!=null) parts.push(`THC ${thc.min!=null&&thc.max!=null?thc.min+"–"+thc.max:(thc.avg??thc.min)}%`);
  if(get(s,"growth.flowering_trigger")==="autoflower") parts.push("auto");
  return parts.join(" · ");
}
function dominance(s){ const m = get(s,"street_profile.species_mix")||{}; const i=m.indica, sa=m.sativa, r=m.ruderalis;
  if(i==null && sa==null && r==null) return null;
  // ruderalis isn't a street type (autos are under Flowering): judge by the indica / sativa share of what's left
  if((i||0)+(sa||0) > 0 && (r||0) > 0){ const t = (i||0)+(sa||0); if((i||0)/t >= .6) return "indica-dom"; if((sa||0)/t >= .6) return "sativa-dom"; return "hybrid"; }
  if((r||0) >= 50) return "hybrid"; if((i||0) >= 60) return "indica-dom"; if((sa||0) >= 60) return "sativa-dom"; return "hybrid"; }
// how complete an entry is, for the individual strain (0–100)
const DATA_FIELDS = [
  s=>!/^unknown$/i.test(get(s,"identity.breeder")||"unknown"), s=>!/^unknown$/i.test(get(s,"identity.generation")||"unknown"),
  s=>get(s,"lineage.mother.name")||get(s,"lineage.status")==="landrace", s=>get(s,"lineage.father.name")||get(s,"lineage.status")==="landrace",
  s=>get(s,"lineage.kannapedia_id"), s=>get(s,"chemotype.type"), s=>get(s,"chemotype.bt_bd_genotype"),
  s=>get(s,"chemotype.thc_pct.avg")!=null||get(s,"chemotype.thc_pct.min")!=null, s=>get(s,"chemotype.cbd_pct.avg")!=null||get(s,"chemotype.cbd_pct.min")!=null,
  s=>(get(s,"terpenes.dominant")||[]).length, s=>(get(s,"terpenes.dominant")||[]).some(t=>t&&t.pct_min!=null),
  s=>(get(s,"terpenes.aroma")||[]).length, s=>(get(s,"terpenes.flavor")||[]).length, s=>(get(s,"street_profile.reported_effects")||[]).length,
  s=>{const m=get(s,"street_profile.species_mix")||{}; return (m.indica||0)+(m.sativa||0)+(m.ruderalis||0)>0;},
  s=>get(s,"growth.flowering_weeks.min")!=null, s=>get(s,"growth.flowering_trigger"), s=>get(s,"growth.stretch"), s=>get(s,"growth.difficulty_1to5"),
  s=>get(s,"growth.height_indoor_cm.min")!=null, s=>get(s,"growth.yield_indoor_g_per_m2.min")!=null, s=>get(s,"growth.yield_outdoor_g_per_plant.min")!=null,
  s=>get(s,"resistance.mold_bud_rot_1to5"), s=>get(s,"resistance.powdery_mildew_1to5"), s=>get(s,"resistance.pests_1to5"), s=>get(s,"resistance.hermaphrodite_risk"),
  s=>get(s,"origin.geographic_region"), s=>get(s,"origin.map_point.lat")!=null, s=>get(s,"breeding_profile.stability_1to5"),
  s=>(s._sources||[]).some(x=>x&&x.id!=="AI"&&x.type!=="model_knowledge")
];
function dataScore(s){ let n=0; DATA_FIELDS.forEach(f=>{ try{ const v=f(s); if(v!==null&&v!==undefined&&v!==""&&v!==false&&v!==0) n++; }catch(e){} }); return Math.round(n/DATA_FIELDS.length*100); }
const CONF_RANK = {high:3, medium:2, low:1, disputed:1, unknown:0};
const STRAIN_SORTS = {
  name:["Name A–Z",(a,b)=>sName(a).localeCompare(sName(b))],
  data:["Most data",(a,b)=>dataScore(b)-dataScore(a)||sName(a).localeCompare(sName(b))],
  conf:["Best confidence",(a,b)=>(CONF_RANK[get(b,"chemotype.thc_pct.confidence")]||0)+(CONF_RANK[get(b,"lineage.confidence")]||0)-(CONF_RANK[get(a,"chemotype.thc_pct.confidence")]||0)-(CONF_RANK[get(a,"lineage.confidence")]||0)||dataScore(b)-dataScore(a)],
  thc:["THC high → low",(a,b)=>(get(b,"chemotype.thc_pct.avg")??-1)-(get(a,"chemotype.thc_pct.avg")??-1)],
  cbd:["CBD high → low",(a,b)=>(get(b,"chemotype.cbd_pct.avg")??-1)-(get(a,"chemotype.cbd_pct.avg")??-1)],
  flower:["Fastest flowering",(a,b)=>(get(a,"growth.flowering_weeks.min")??99)-(get(b,"growth.flowering_weeks.min")??99)],
  recent:["Recently updated",(a,b)=>(b.updated||0)-(a.updated||0)]
};
function renderStrains(body, p){ strainCatalog(body, p); }
function openCatalogModal(){ const m = modal(`<h2>Strain catalog</h2><div id="cat-host" style="margin-top:10px"></div><div class="modal-actions"><button class="btn primary" data-close>Close</button></div>`, render); strainCatalog($("#cat-host",m), null, true); }
function strainCatalog(host, p, inModal){
  const st = {q:"", src:"all", sort:(S.settings&&S.settings.strainSort)||"name", selecting:false, sel:new Set()};
  const w = el(`<div>
    <div class="spread" style="margin-bottom:10px">
      <div class="row" style="flex:1"><input type="search" id="sc-q" placeholder="Search name, breeder, tag…" style="max-width:280px">
        <select id="sc-sort" title="Sort strains" style="width:auto">${Object.entries(STRAIN_SORTS).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join("")}</select>
        <div class="chips"><span class="chip on" data-src="all">ALL</span><span class="chip" data-src="user">MINE</span><span class="chip" data-src="library">LIBRARY</span><span class="chip" data-src="pc">POTENTIAL ×</span></div></div>
      <div class="row"><button class="btn sm" id="sc-sel">☑ Select</button><button class="btn sm" id="sc-imp">⇪ Import .json</button><button class="btn sm primary" id="sc-add">＋ Add strain</button></div>
    </div>
    <div class="glass card row" id="sc-bulk" style="display:none;margin-bottom:10px;padding:10px">
      <b class="accent mono small" id="sc-count">0 SELECTED</b>
      <button class="btn sm" data-b="all">Select all shown</button><button class="btn sm" data-b="tag">＋ Tag</button><button class="btn sm" data-b="untag">− Tag</button>
      <button class="btn sm" data-b="pc">Set potential ×</button><button class="btn sm" data-b="unpc">Clear potential ×</button>
      <button class="btn sm" data-b="field">Set field…</button><button class="btn sm" data-b="export">Export</button><button class="btn sm danger" data-b="del">Delete</button>
    </div>
    <div class="list" id="sc-list"></div></div>`);
  host.appendChild(w);
  const draw = () => {
    const q = st.q.toLowerCase();
    const shown = S.strains.filter(s => (st.src==="all" || (st.src==="pc"? get(s,"user_fields.potential_crossing") : s.source===st.src)) &&
      (!q || [sName(s), get(s,"identity.breeder"), ...(get(s,"user_fields.tags")||[]), ...(get(s,"identity.aliases")||[])].join(" ").toLowerCase().includes(q)))
      .sort((STRAIN_SORTS[st.sort]||STRAIN_SORTS.name)[1]);
    const l = $("#sc-list",w); l.innerHTML = "";
    if(!shown.length) l.appendChild(el(`<div class="glass card empty">No strains match. Add one, or import a .json filled in by your AI.</div>`));
    shown.forEach(s => {
      const col = speciesColor(s);
      const thcC = get(s,"chemotype.thc_pct.confidence");
      const r = el(`<div class="li ${st.sel.has(s.id)?"sel":""}">${st.selecting?`<input type="checkbox" ${st.sel.has(s.id)?"checked":""}>`:""}
        <span class="dot" style="color:${col};background:${col}"></span>
        <div class="grow"><div class="t">${esc(sName(s))} ${get(s,"user_fields.potential_crossing")?'<span class="tag a">POTENTIAL ×</span>':""}</div>
        <div class="tiny muted">${esc(get(s,"identity.breeder")||"")} ${strainMeta(s)?"· "+esc(strainMeta(s)):""}</div></div>
        ${(()=>{const d=dataScore(s); return `<span class="data-meter" title="Data filled in: ${d}%"><i style="width:${d}%"></i><b>${d}%</b></span>`;})()}
        ${thcC&&thcC!=="unknown"?`<span class="conf ${thcC}">${thcC.toUpperCase()}</span>`:""}
        <span class="tag">${s.source==="library"?"LIB":"MINE"}</span></div>`);
      r.onclick = ev => { if(st.selecting){ st.sel.has(s.id)?st.sel.delete(s.id):st.sel.add(s.id); sfx.toggle(st.sel.has(s.id)); draw(); } else openStrain(s); };
      l.appendChild(r);
    });
    $("#sc-count",w).textContent = st.sel.size + " SELECTED"; st.shown = shown;
  };
  $("#sc-q",w).oninput = e => { st.q = e.target.value; draw(); };
  const ss = $("#sc-sort",w); ss.value = st.sort; ss.onchange = e => { st.sort = e.target.value; S.settings.strainSort = st.sort; save(); sfx.tap(); draw(); };
  $$("[data-src]",w).forEach(c => c.onclick = () => { $$("[data-src]",w).forEach(x=>x.classList.remove("on")); c.classList.add("on"); st.src = c.dataset.src; draw(); });
  $("#sc-sel",w).onclick = () => { st.selecting = !st.selecting; st.sel.clear(); $("#sc-bulk",w).style.display = st.selecting?"flex":"none"; draw(); };
  $("#sc-add",w).onclick = () => { const s = blankStrain(); if(p) s.projectId = p.id; openStrain(s, true); };
  $("#sc-imp",w).onclick = importFlow;
  $$("[data-b]",w).forEach(b => b.onclick = () => {
    const ids = [...st.sel], list = ids.map(strainById).filter(Boolean), act = b.dataset.b;
    if(act==="all"){ st.shown.forEach(s=>st.sel.add(s.id)); return draw(); }
    if(!list.length) return toast("Select strains first");
    if(act==="tag"||act==="untag"){ const t = prompt(act==="tag"?"Tag to add:":"Tag to remove:"); if(!t) return;
      list.forEach(s => { const tags = new Set(get(s,"user_fields.tags")||[]); act==="tag"?tags.add(t.trim()):tags.delete(t.trim()); set(s,"user_fields.tags",[...tags]); s.updated=Date.now(); }); }
    if(act==="pc"||act==="unpc") list.forEach(s => { set(s,"user_fields.potential_crossing", act==="pc"); s.updated=Date.now(); });
    if(act==="field") return openMassField(list, draw);
    if(act==="export") return download(`blackboxgrow-strains-${todayISO()}.json`, JSON.stringify(exportStrainsFile(list),null,2));
    if(act==="del"){ if(!confirm(`Delete ${list.length} strain(s)?`)) return; S.strains = S.strains.filter(s=>!st.sel.has(s.id)); st.sel.clear(); }
    save(); sfx.ok(); toast(`Applied to ${list.length} strain(s)`); draw();
  });
  draw();
}
const MASS_FIELDS = [
  ["chemotype.type","Chemotype type",["I","II","III","IV"]],
  ["growth.flowering_trigger","Flowering trigger",["photoperiod","autoflower","fast_version"]],
  ["identity.generation","Generation",["landrace","IBL","F1","F2","F3","F4","F5","F6+","BX1","BX2","BX3","S1","S2","polyhybrid","unknown"]],
  ["identity.breeder","Breeder",null],["origin.geographic_region","Origin region",null],
  ["resistance.mold_bud_rot_1to5","Mold resistance (1–5)",["1","2","3","4","5"]],
  ["breeding_profile.stability_1to5","Stability (1–5)",["1","2","3","4","5"]],
  ["user_fields.personal_notes","Personal notes",null]
];
function openMassField(list, after){
  const m = modal(`<h2>Set a field on ${list.length} strains</h2>
    <div class="form-grid" style="margin-top:12px"><label class="f">Field<select id="mf-f">${MASS_FIELDS.map(([k,l])=>`<option value="${k}">${l}</option>`).join("")}</select></label>
    <label class="f">Value<span id="mf-vh"></span></label></div>
    <div class="modal-actions"><button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="mf-go">Apply to all</button></div>`, after);
  const sync = () => { const f = MASS_FIELDS.find(x=>x[0]===$("#mf-f",m).value); $("#mf-vh",m).innerHTML = f[2]?`<select id="mf-v">${f[2].map(o=>`<option>${o}</option>`).join("")}</select>`:`<input type="text" id="mf-v">`; };
  $("#mf-f",m).onchange = sync; sync();
  $("#mf-go",m).onclick = () => { const k = $("#mf-f",m).value; let v = $("#mf-v",m).value; if(/_1to5$/.test(k)) v = +v;
    list.forEach(s => { set(s,k,v); s.updated = Date.now(); }); save(); closeModal(); sfx.ok(); toast(`Updated ${list.length} strains`); after && after(); };
}

/* ---------- Strain editor ---------- */
function rangeInputs(s, path, label, unit, conf=true){
  const o = get(s,path)||{};
  return `<div><div class="h-label" style="margin-bottom:5px">${label}${unit?" ("+unit+")":""}</div><div class="row" style="flex-wrap:nowrap">
    <input type="number" step="any" placeholder="min" data-p="${path}.min" value="${o.min??""}">
    <input type="number" step="any" placeholder="max" data-p="${path}.max" value="${o.max??""}">
    ${"avg" in o || path.includes("_pct")?`<input type="number" step="any" placeholder="avg" data-p="${path}.avg" value="${o.avg??""}">`:""}
    ${conf?`<select data-p="${path}.confidence" style="width:auto">${["unknown","low","medium","high","disputed"].map(c=>`<option ${o.confidence===c?"selected":""}>${c}</option>`).join("")}</select>`:""}</div></div>`;
}
function openStrain(s, isNew){
  const sel = (path, opts) => `<select data-p="${path}"><option value="">—</option>${opts.map(o=>`<option ${String(get(s,path))===String(o)?"selected":""}>${o}</option>`).join("")}</select>`;
  const txt = (path, ph="") => `<input type="text" data-p="${path}" value="${esc(get(s,path)??"")}" placeholder="${ph}">`;
  const list = (path, ph="") => `<input type="text" data-l="${path}" value="${esc((get(s,path)||[]).join(", "))}" placeholder="${ph}">`;
  const n15 = path => sel(path,[1,2,3,4,5]);
  const mix = get(s,"street_profile.species_mix")||{};
  const m = modal(`<div class="spread"><div><div class="h-label">${s.source==="library"?"Library strain":"Your strain"}</div><h2>${isNew?"Add strain":esc(sName(s))}</h2></div>
      <div class="row"><button class="btn sm" id="s-json">{ } Raw JSON</button></div></div>
    <div id="s-form" style="margin-top:12px">
    <fieldset><legend>Identity</legend><div class="form-grid">
      <label class="f">Name${txt("identity.name")}</label><label class="f">Breeder${txt("identity.breeder")}</label>
      <label class="f">Cut / pheno${txt("identity.selection_or_cut","#33, Triangle…")}</label>
      <label class="f">Generation${sel("identity.generation",["landrace","IBL","F1","F2","F3","F4","F5","F6+","BX1","BX2","BX3","S1","S2","polyhybrid","unknown"])}</label>
      <label class="f">Aliases${list("identity.aliases","comma separated")}</label></div></fieldset>
    <fieldset><legend>Lineage</legend><div class="form-grid">
      <label class="f">Mother${txt("lineage.mother.name")}</label><label class="f">Father${txt("lineage.father.name")}</label>
      <label class="f">Other parents${list("lineage.extra_parents","for 3-way crosses")}</label>
      <label class="f">Status${sel("lineage.status",["known","disputed","secret","unknown","landrace"])}</label>
      <label class="f">Confidence${sel("lineage.confidence",["unknown","low","medium","high","disputed"])}</label>
      <label class="f">Kannapedia ID${txt("lineage.kannapedia_id","RSP10070")}</label></div>
      ${(get(s,"lineage.kannapedia_id"))?`<div class="tiny" style="margin-top:6px"><a href="https://www.kannapedia.net/strains/${esc(String(get(s,"lineage.kannapedia_id")).toLowerCase())}" target="_blank" style="color:var(--accent2)">Open DNA report on Kannapedia ↗</a></div>`:""}
      ${(get(s,"lineage.alternate_lineages")||[]).length?`<div class="tiny muted" style="margin-top:8px">Other claimed lineages:</div>${get(s,"lineage.alternate_lineages").map(a=>`<div class="small">• ${esc(typeof a==="string"?a:(a&&a.text)||"")}</div>`).join("")}`:""}
      <label class="f" style="margin-top:8px">Lineage notes<textarea data-p="lineage.notes">${esc(get(s,"lineage.notes")||"")}</textarea></label></fieldset>
    <fieldset><legend>Chemotype (science)</legend><div class="form-grid" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">
      <label class="f">Type${sel("chemotype.type",["I","II","III","IV"])}</label><label class="f">BT/BD${sel("chemotype.bt_bd_genotype",["BT/BT","BT/BD","BD/BD","B0/B0"])}</label></div>
      <div class="grid" style="margin-top:10px">${rangeInputs(s,"chemotype.thc_pct","THC","%")}${rangeInputs(s,"chemotype.cbd_pct","CBD","%")}${rangeInputs(s,"chemotype.cbg_pct","CBG","%")}</div>
      <div class="form-grid" style="margin-top:10px"><label class="f">Dominant terpenes<input type="text" id="s-terps" value="${esc((get(s,"terpenes.dominant")||[]).map(t=>t&&t.name).filter(Boolean).join(", "))}" placeholder="myrcene, limonene…"></label>
      <label class="f">Aroma${list("terpenes.aroma","gas, citrus, earthy")}</label></div></fieldset>
    <fieldset><legend>Street profile</legend>
      <div class="form-grid" style="grid-template-columns:repeat(3,1fr)">
        <label class="f">Indica %<input type="number" min="0" max="100" data-p="street_profile.species_mix.indica" value="${mix.indica??""}"></label>
        <label class="f">Sativa %<input type="number" min="0" max="100" data-p="street_profile.species_mix.sativa" value="${mix.sativa??""}"></label>
        <label class="f">Ruderalis %<input type="number" min="0" max="100" data-p="street_profile.species_mix.ruderalis" value="${mix.ruderalis??""}"></label></div>
      <div class="tiny muted" style="margin-top:6px">A morphology/street label (shape, leaf, flowering time) — not chemistry. Should total 100.</div>
      <label class="f" style="margin-top:8px">Reported effects${list("street_profile.reported_effects","relaxing, uplifting…")}</label></fieldset>
    <fieldset><legend>Growth</legend><div class="form-grid">
      <label class="f">Flowering trigger${sel("growth.flowering_trigger",["photoperiod","autoflower","fast_version"])}</label>
      <label class="f">Auto genetics${sel("growth.autoflower_genetics",["auto/auto","carrier","photo/photo"])}</label>
      <label class="f">Stretch${sel("growth.stretch",["low","medium","high"])}</label><label class="f">Difficulty 1–5${n15("growth.difficulty_1to5")}</label></div>
      <div class="grid" style="margin-top:10px">${rangeInputs(s,"growth.flowering_weeks","Flowering","weeks")}${rangeInputs(s,"growth.height_indoor_cm","Height indoor","cm")}${rangeInputs(s,"growth.yield_indoor_g_per_m2","Yield indoor","g/m²")}${rangeInputs(s,"growth.yield_outdoor_g_per_plant","Yield outdoor","g/plant")}</div></fieldset>
    <fieldset><legend>Resistance (1 = poor · 5 = excellent)</legend><div class="form-grid" style="grid-template-columns:repeat(auto-fill,minmax(120px,1fr))">
      <label class="f">Mold / bud rot${n15("resistance.mold_bud_rot_1to5")}</label><label class="f">Powdery mildew${n15("resistance.powdery_mildew_1to5")}</label>
      <label class="f">Pests${n15("resistance.pests_1to5")}</label><label class="f">Cold${n15("resistance.cold_1to5")}</label><label class="f">Heat${n15("resistance.heat_1to5")}</label>
      <label class="f">Drought${n15("resistance.drought_1to5")}</label><label class="f">Herm risk${sel("resistance.hermaphrodite_risk",["low","medium","high"])}</label></div></fieldset>
    <fieldset><legend>Origin &amp; breeding</legend><div class="form-grid">
      <label class="f">Region${txt("origin.geographic_region","Hindu Kush, California…")}</label>
      <label class="f">Lat<input type="number" step="any" data-p="origin.map_point.lat" value="${get(s,"origin.map_point.lat")??""}"></label>
      <label class="f">Lon<input type="number" step="any" data-p="origin.map_point.lon" value="${get(s,"origin.map_point.lon")??""}"></label>
      <label class="f">Stability 1–5${n15("breeding_profile.stability_1to5")}</label></div></fieldset>
    <fieldset><legend>Your fields</legend><div class="form-grid">
      <label class="f">Tags${list("user_fields.tags","keeper, outdoor…")}</label>
      <label class="f" style="flex-direction:row;align-items:center;gap:10px;margin-top:16px"><label class="switch"><input type="checkbox" id="s-pc" ${get(s,"user_fields.potential_crossing")?"checked":""}><span></span></label>Potential crossing</label></div>
      <label class="f" style="margin-top:8px">Notes<textarea data-p="user_fields.personal_notes">${esc(get(s,"user_fields.personal_notes")||"")}</textarea></label></fieldset>
    ${(s._grade||(s._research&&(s._research.extras||[]).length))?`<fieldset><legend>Data grade &amp; research extras</legend>${s._grade?`<div class="small"><b class="accent">Grade ${esc(s._grade.letter||"?")}</b>${s._grade.completeness_pct!=null?` · ${esc(String(s._grade.completeness_pct))}% complete`:""}${s._grade.source_strength?` · sources ${esc(s._grade.source_strength)}`:""}${s._grade.identity_confidence?` · identity ${esc(s._grade.identity_confidence)}`:""}</div>${s._grade.reason?`<div class="tiny muted" style="margin-top:4px">${esc(s._grade.reason)}</div>`:""}`:""}${((s._research&&s._research.extras)||[]).map(x=>`<div class="small" style="margin-top:6px">• ${esc(x)}</div>`).join("")}</fieldset>`:""}
    ${(s._sources||[]).length?`<fieldset><legend>Sources</legend>${s._sources.map(x=>`<div class="small">${esc(x.id||"")} · ${x.url?`<a href="${esc(x.url)}" target="_blank" style="color:var(--accent2)">${esc(x.title||x.url)}</a>`:esc(x.title||"")} <span class="tag">${esc(x.type||"")}</span></div>`).join("")}</fieldset>`:""}
    </div>
    <div id="s-raw" style="display:none;margin-top:12px"><textarea id="s-rawt" style="min-height:420px;font-family:var(--mono);font-size:12px"></textarea></div>
    <div class="modal-actions">${isNew?"":`<button class="btn danger" id="s-del">Delete</button>`}<button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="s-save">Save</button></div>`);
  let raw = false;
  $("#s-json",m).onclick = () => { raw = !raw; if(raw){ collect(); $("#s-rawt",m).value = JSON.stringify(s,null,2); }
    $("#s-form",m).style.display = raw?"none":""; $("#s-raw",m).style.display = raw?"":"none"; };
  function collect(){
    $$("[data-p]",m).forEach(i => { let v = i.value; if(i.type==="number") v = num(v); else if(v==="") v = null;
      if(/_1to5$/.test(i.dataset.p) && v!=null) v = +v; set(s, i.dataset.p, v); });
    $$("[data-l]",m).forEach(i => set(s, i.dataset.l, i.value.split(",").map(x=>x.trim()).filter(Boolean)));
    const terps = $("#s-terps",m).value.split(",").map(x=>x.trim()).filter(Boolean);
    const old = get(s,"terpenes.dominant")||[];
    set(s,"terpenes.dominant", terps.map((n,i)=> Object.assign({name:n, rank:i+1, pct_min:null, pct_max:null, confidence:"unknown", sources:[]}, old.find(o=>o&&o.name===n)||{}, {rank:i+1})));
    set(s,"user_fields.potential_crossing", $("#s-pc",m).checked);
  }
  $("#s-save",m).onclick = () => {
    if(raw){ try{ const o = JSON.parse($("#s-rawt",m).value); Object.keys(s).forEach(k=>delete s[k]); Object.assign(s,o); }catch(e){ sfx.warn(); return toast("Invalid JSON: "+e.message); } }
    else collect();
    if(!get(s,"identity.name")) { sfx.warn(); return toast("Name is required"); }
    s.updated = Date.now(); if(isNew) S.strains.push(s); save(); closeModal(); sfx.ok(); toast("Saved"); render(); };
  const d = $("#s-del",m); if(d) d.onclick = () => { if(!confirm("Delete this strain?")) return; S.strains = S.strains.filter(x=>x!==s); save(); closeModal(); render(); };
}

/* ============================ NETWORK WEB ============================ */
const COLORS = {indica:[150,105,255], sativa:[80,255,150], ruderalis:[255,180,70]};
const CHEMO = {I:"#ff6b6b", II:"#ffd24a", III:"#4dc3ff", IV:"#c47bff"};
function mixRGB(m){ const i=m.indica||0, s=m.sativa||0, r=m.ruderalis||0, t=i+s+r; if(!t) return null;
  return [0,1,2].map(k => Math.round((COLORS.indica[k]*i + COLORS.sativa[k]*s + COLORS.ruderalis[k]*r)/t)); }
function speciesColor(s){ const c = mixRGB(get(s,"street_profile.species_mix")||{}); return c?`rgb(${c})`:"#5c6b75"; }
function heat(t){ // 0..1 cool->hot
  const stops = [[60,140,255],[60,255,190],[255,230,80],[255,90,70]]; const x = clamp(t,0,1)*(stops.length-1), i = Math.min(stops.length-2, Math.floor(x)), f = x-i;
  return `rgb(${stops[i].map((v,k)=>Math.round(v+(stops[i+1][k]-v)*f))})`; }
function hashHue(str){ let h=0; for(const c of String(str)) h = (h*31 + c.charCodeAt(0))>>>0; return h%360; }
const ZONES = [["North America","#4dc3ff"],["Mexico / Central Am. / Caribbean","#ffb347"],["South America","#ffe14a"],["Europe","#b8c4ff"],["Africa","#5dffb0"],["Middle East","#ff7ad9"],["Central & South Asia","#c47bff"],["East & Southeast Asia","#ff6b6b"],["Oceania","#7ee0d0"]];
function originZone(s){ const lat = get(s,"origin.map_point.lat"), lon = get(s,"origin.map_point.lon"); if(lat==null || lon==null) return null;
  if(lat < -10 && lon > 110) return "Oceania";
  if(lon < -30){ if(lat >= 25 || (lat >= 15 && lon < -115)) return "North America"; if(lat >= 7 && lon < -77) return "Mexico / Central Am. / Caribbean"; return "South America"; }
  if(lat >= 12 && lat <= 42 && lon >= 34 && lon <= 60) return "Middle East";
  if(lat > 35 && lon >= -25 && lon < 45) return "Europe";
  if(lat <= 37 && lon >= -20 && lon < 52) return "Africa";
  if(lon >= 45 && lon < 92) return "Central & South Asia";
  if(lon >= 92) return "East & Southeast Asia";
  return null; }
const TRAITS = {
  species:{label:"Species", color:s=>speciesColor(s), legend:()=>[["Indica","rgb(150,105,255)"],["Sativa","rgb(80,255,150)"],["Ruderalis","rgb(255,180,70)"],["Blends mix by %",null]]},
  chemotype:{label:"Chemotype", color:s=>CHEMO[get(s,"chemotype.type")]||"#5c6b75", legend:()=>[["Type I · THC",CHEMO.I],["Type II · balanced",CHEMO.II],["Type III · CBD",CHEMO.III],["Type IV · CBG",CHEMO.IV],["Unknown","#5c6b75"]]},
  thc:{label:"THC", color:s=>{ const t = get(s,"chemotype.thc_pct")||{}; const v = t.avg??(t.min!=null&&t.max!=null?(t.min+t.max)/2:null); return v==null?"#5c6b75":heat(v/30); }, legend:()=>[["0%",heat(0)],["10%",heat(.33)],["20%",heat(.66)],["30%+",heat(1)],["No data","#5c6b75"]]},
  origin:{label:"Origin", color:s=>{ const z = originZone(s); return z ? ZONES.find(x=>x[0]===z)[1] : "#5c6b75"; }, legend:()=>ZONES.map(z=>[z[0],z[1]]).concat([["Unknown","#5c6b75"]])},
  flowering:{label:"Flowering", color:s=>({photoperiod:"#4dc3ff",autoflower:"#ffb347",fast_version:"#4dc3ff"}[get(s,"growth.flowering_trigger")]||"#5c6b75"), legend:()=>[["Photoperiod (incl. fast versions)","#4dc3ff"],["Autoflower","#ffb347"],["Unknown","#5c6b75"]]},
  mold:{label:"Mold resist.", color:s=>{ const v = get(s,"resistance.mold_bud_rot_1to5"); return v==null?"#5c6b75":heat(1-(v-1)/4); }, legend:()=>[["5 · strong",heat(0)],["3",heat(.5)],["1 · weak",heat(1)],["No data","#5c6b75"]]},
  generation:{label:"Generation", color:s=>{ const g = get(s,"identity.generation")||"unknown"; return g==="landrace"?"#c8a96a":g==="IBL"?"#5dffb0":g==="unknown"?"#5c6b75":`hsl(${hashHue(g)},80%,62%)`; }, legend:()=>[["Landrace","#c8a96a"],["IBL","#5dffb0"],["Others by hue",null]]}
};
let NET = null;
function stopNet(){ if(NET){ cancelAnimationFrame(NET.raf); NET.ro && NET.ro.disconnect(); NET = null; } }
function renderNetwork(body, p){
  const f = netDefaults(p);
  p.netFilters = f;
  const w = el(`<div class="net-wrap">
    <div class="glass net-side">
      <div><div class="h-label">Color by</div><div class="chips" style="margin-top:6px" id="nf-trait">${Object.entries(TRAITS).map(([k,t])=>`<span class="chip ${f.trait===k?"on":""}" data-v="${k}">${t.label}</span>`).join("")}</div></div>
      <div><div class="h-label">Size by</div><div class="chips" style="margin-top:6px" id="nf-size">${[["offspring","Offspring"],["weeks","Flowering weeks"],["stability","Stability"],["uniform","Uniform"]].map(([k,l])=>`<span class="chip ${f.size===k?"on":""}" data-v="${k}">${l}</span>`).join("")}</div></div>
      <div><div class="h-label">Show</div><div class="chips" style="margin-top:6px" id="nf-src">${[["all","All"],["user","Mine"],["library","Library"]].map(([k,l])=>`<span class="chip ${f.src===k?"on":""}" data-v="${k}">${l}</span>`).join("")}</div></div>
      <div><div class="h-label">Street type</div><div class="chips" style="margin-top:6px" id="nf-dom">${[["indica-dom","Indica"],["sativa-dom","Sativa"],["hybrid","Hybrid"],["none","No data"]].map(([k,l])=>`<span class="chip ${f.dom[k]?"on":""}" data-v="${k}">${l}</span>`).join("")}</div></div>
      <div><div class="h-label">Chemotype</div><div class="chips" style="margin-top:6px" id="nf-chemo">${["I","II","III","IV","none"].map(k=>`<span class="chip ${f.chemo[k]?"on":""}" data-v="${k}">${k==="none"?"Unknown":"Type "+k}</span>`).join("")}</div></div>
      <div><div class="h-label">Flowering</div><div class="chips" style="margin-top:6px" id="nf-trig">${[["photoperiod","Photo"],["autoflower","Auto"],["none","Unknown"]].map(([k,l])=>`<span class="chip ${f.trig[k]?"on":""}" data-v="${k}">${l}</span>`).join("")}</div></div>
      <div><div class="spread"><div class="h-label">Min THC</div><span class="mono small accent" id="nf-thcv">${f.thcMin}%</span></div><input type="range" min="0" max="35" value="${f.thcMin}" id="nf-thc"><div class="tiny muted">Strains without THC data stay visible unless this is above 0.</div></div>
      <div class="list">
        <label class="row small"><label class="switch"><input type="checkbox" id="nf-pc" ${f.pcOnly?"checked":""}><span></span></label>Potential crossing only</label>
        <label class="row small"><label class="switch"><input type="checkbox" id="nf-gh" ${f.ghosts?"checked":""}><span></span></label>Parents not in catalog</label>
        <label class="row small"><label class="switch"><input type="checkbox" id="nf-lb" ${f.labels?"checked":""}><span></span></label>Labels</label>
      </div>
      <button class="btn sm" id="nf-reset">⟲ Re-settle web</button>
    </div>
    <div class="glass bracket net-stage"><canvas id="net"></canvas>
      <input type="search" class="net-search" id="nf-q" placeholder="Find strain…">
      <div class="glass net-legend" id="nf-legend"></div>
      <div class="net-hud mono" id="nf-hud"></div>
      <div class="glass net-tools">
        <div class="chips" id="nf-mode"><span class="chip on" data-m="web">🕸 Web</span><span class="chip" data-m="tree">🌳 Tree</span></div>
        <button class="icon-btn" id="nf-back" title="Back to previous strain" disabled>◀</button><button class="icon-btn" id="nf-zout" title="Zoom out">−</button><button class="icon-btn" id="nf-zin" title="Zoom in">＋</button>
        <button class="icon-btn" id="nf-fit" title="Fit everything">⤢</button><button class="icon-btn" id="nf-help" title="How to use">?</button>
      </div>
      <div class="glass bracket net-hint" id="nf-hint" style="display:none">
        <div class="h-label">How to use the web</div>
        <div class="small" style="line-height:1.7;margin-top:8px">
          <b class="accent">Dots</b> are strains · <b class="accent">arrows</b> point from parent → child · bigger dot = more offspring<br>
          <b>Tap a dot</b> — its family lights up: <span class="accent">ancestors</span> and <span style="color:#ffb347">descendants</span><br>
          <b>🌳 Tree</b> — shows the selected strain as a neat family tree (parents above, offspring below)<br>
          <b>Tap a name</b> in the details panel to jump to that parent or child<br>
          <b>Drag</b> empty space to pan · <b>scroll / pinch</b> or <b>＋ −</b> to zoom · <b>⤢</b> fits everything<br>
          <b>◀</b> goes back to the strain you looked at before · <b>Find strain</b> + Enter to jump<br><b>Drag a dot</b> to pin it · double-click to unpin
        </div>
        <div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn sm primary" id="nf-hint-ok">Got it</button></div>
      </div>
    </div></div>`);
  body.appendChild(w);
  const chipSet = (id, key, multi) => $$("#"+id+" .chip", w).forEach(c => c.onclick = () => {
    if(multi){ f[key][c.dataset.v] = f[key][c.dataset.v]?0:1; c.classList.toggle("on"); sfx.toggle(!!f[key][c.dataset.v]); }
    else { $$("#"+id+" .chip",w).forEach(x=>x.classList.remove("on")); c.classList.add("on"); f[key] = c.dataset.v; }
    save(); rebuild(); });
  chipSet("nf-trait","trait"); chipSet("nf-size","size"); chipSet("nf-src","src"); chipSet("nf-dom","dom",1); chipSet("nf-chemo","chemo",1); chipSet("nf-trig","trig",1);
  $("#nf-thc",w).oninput = e => { f.thcMin = +e.target.value; $("#nf-thcv",w).textContent = f.thcMin+"%"; save(); rebuild(); };
  $("#nf-pc",w).onchange = e => { f.pcOnly = e.target.checked; save(); rebuild(); };
  $("#nf-gh",w).onchange = e => { f.ghosts = e.target.checked; save(); rebuild(); };
  $("#nf-lb",w).onchange = e => { f.labels = e.target.checked; save(); };
  $("#nf-reset",w).onclick = () => { NET && NET.nodes.forEach(n=>{n.fx=null;n.fy=null;}); reheat(1); };
  $("#nf-q",w).onkeydown = e => { if(e.key!=="Enter") return; const n = norm(e.target.value); const hit = NET.nodes.find(x=>norm(x.name)===n) || NET.nodes.find(x=>norm(x.name).includes(n)); if(hit){ focusKey(hit.key); } else { sfx.warn(); toast("Not found"); } };

  const cv = $("#net",w), ctx = cv.getContext("2d");
  if(p.netPosV !== 2){ p.netPos = {}; p.netPosV = 2; }
  NET = {nodes:[], links:[], cam:{x:0,y:0,k:1}, alpha:1, sel:null, hover:null, t:0, pos: p.netPos || {}};
  const stage = $(".net-stage",w);
  function resize(){ const r = stage.getBoundingClientRect(); cv.width = r.width*devicePixelRatio; cv.height = r.height*devicePixelRatio; cv.style.width=r.width+"px"; cv.style.height=r.height+"px"; }
  NET.ro = new ResizeObserver(resize); NET.ro.observe(stage); resize();

  const visible = s => strainVisible(s,f);
  function rebuild(){
    const old = new Map(NET.nodes.map(n=>[n.key,n]));
    const nodes = [], byKey = new Map();
    const add = (key, name, s, ghost) => { if(byKey.has(key)) return byKey.get(key);
      const o = old.get(key), sp = NET.pos[key];
      const n = o || {key, name, x: sp?sp[0]:(Math.random()-.5)*400, y: sp?sp[1]:(Math.random()-.5)*400, vx:0, vy:0};
      n.name = name; n.s = s; n.ghost = ghost; n.kids = 0; nodes.push(n); byKey.set(key,n); return n; };
    S.strains.filter(visible).forEach(s => add(norm(sName(s)), sName(s), s, false));
    const links = [];
    S.strains.filter(visible).forEach(s => {
      const child = byKey.get(norm(sName(s)));
      const parents = [get(s,"lineage.mother.name"), get(s,"lineage.father.name"), ...(get(s,"lineage.extra_parents")||[])].filter(Boolean);
      parents.forEach(pn => { const ps = findStrainByName(pn); let pnode = byKey.get(norm(ps?sName(ps):pn));
        if(!pnode){ if(ps && visible(ps)) pnode = add(norm(sName(ps)), sName(ps), ps, false); else if(f.ghosts) pnode = add(norm(pn), pn, ps||null, true); }
        if(pnode && pnode!==child){ links.push({a:pnode, b:child}); pnode.kids++; } });
    });
    nodes.forEach(n => { const st = n.s && get(n.s,"breeding_profile.stability_1to5");
      const fw = n.s && midR(get(n.s,"growth.flowering_weeks"));
      n.r = f.size==="uniform" ? 7
        : f.size==="stability" ? (st ? 3 + st*st*1.3 : 4)
        : f.size==="weeks" ? (fw ? clamp(3 + Math.pow(Math.max(0, fw-6), 1.5)*2.1, 3, 40) : 3)
        : Math.min(48, 4 + Math.pow(n.kids, .62)*4.2);
      if(n.ghost) n.r = Math.min(n.r,5); });
    NET.nodes = nodes; NET.links = links; NET.byKey = byKey;
    if(NET.sel && !byKey.has(NET.sel.key)) select(null); else if(NET.sel) select(byKey.get(NET.sel.key), true);
    drawLegend(); reheat(.6);
  }
  function drawLegend(){ const t = TRAITS[f.trait]; $("#nf-legend",w).innerHTML = `<div class="h-label" style="margin-bottom:2px">${t.label}</div>` + t.legend().map(([l,c])=>`<div class="lg">${c?`<span class="dot" style="color:${c};background:${c}"></span>`:""}<span>${l}</span></div>`).join(""); }
  function reheat(a){ NET.alpha = Math.max(NET.alpha, a); NET.settled = false; }

  function lineageSets(n){
    const up = new Set(), down = new Set();
    const walkUp = x => NET.links.forEach(l => { if(l.b===x && !up.has(l.a)){ up.add(l.a); walkUp(l.a); } });
    const walkDn = x => NET.links.forEach(l => { if(l.a===x && !down.has(l.b)){ down.add(l.b); walkDn(l.b); } });
    walkUp(n); walkDn(n); return {up, down};
  }
  // ---- display position (web = physics position, tree = animated layout position)
  const P = n => NET.mode==="tree" ? [n.ax, n.ay] : [n.x, n.y];
  function parentsOf(n){ return NET.links.filter(l=>l.b===n).map(l=>l.a); }
  function childrenOf(n){ return NET.links.filter(l=>l.a===n).map(l=>l.b); }
  function select(n, quiet, fromBack){
    if(n && NET.sel && n!==NET.sel && !fromBack){ NET.hist = NET.hist||[]; NET.hist.push(NET.sel.key); if(NET.hist.length>50) NET.hist.shift(); }
    NET.sel = n; NET.sets = n ? lineageSets(n) : null;
    const bb = $("#nf-back",w); if(bb) bb.disabled = !(NET.hist&&NET.hist.length);
    if(n && !quiet && NET.mode==="web") center(n);
    const old = $(".net-info", w); old && old.remove();
    if(NET.mode==="tree") layoutTree();
    if(!n) return; if(!quiet) sfx.open();
    const s = n.s;
    const pars = parentsOf(n), kids = childrenOf(n);
    const thc = s && get(s,"chemotype.thc_pct"); const mix = s && get(s,"street_profile.species_mix");
    const link = x => `<button class="chip" data-go="${esc(x.key)}" style="margin:2px">${esc(x.name)}</button>`;
    const info = el(`<div class="glass bracket net-info ${innerWidth<820?"collapsed":""}">
      <div class="spread"><div class="h-label"><button class="btn sm ghost net-collapse" data-col style="padding:2px 6px;margin-right:6px">▾</button>${n.ghost?(s?"Hidden by filters":"Not in catalog"):(s.source==="library"?"Library":"Yours")}</div><button class="icon-btn" style="width:28px;height:28px;font-size:13px" data-x>✕</button></div>
      <h3 style="margin:4px 0 2px;font-size:18px">${esc(n.name)}</h3>
      ${s?`<div class="tiny muted">${esc(get(s,"identity.breeder")||"")} ${get(s,"identity.generation")?"· "+esc(get(s,"identity.generation")):""}</div>`:""}
      <div style="margin-top:10px"><div class="h-label" style="color:var(--accent2)">▲ Parents ${s&&get(s,"lineage.status")&&!["known","landrace"].includes(get(s,"lineage.status"))?`<span class="conf ${get(s,"lineage.status")==="disputed"?"disputed":"low"}">${esc(get(s,"lineage.status")).toUpperCase()}</span>`:""}</div>
        <div style="margin-top:4px">${pars.length?pars.map(link).join(""):`<span class="tiny muted">${s&&get(s,"lineage.status")==="landrace"?"Landrace — no parents":"None recorded"}</span>`}</div></div>
      <div style="margin-top:8px"><div class="h-label" style="color:#ffb347">▼ Offspring</div>
        <div style="margin-top:4px">${kids.length?kids.map(link).join(""):`<span class="tiny muted">None in this view</span>`}</div></div>
      ${mix&&(mix.indica!=null||mix.sativa!=null)?`<div style="margin-top:10px">${["indica","sativa","ruderalis"].map(k=>`<div class="spread tiny mono"><span>${k.toUpperCase()}</span><span>${mix[k]??0}%</span></div><div class="bar" style="margin-bottom:5px"><i style="width:${mix[k]||0}%;background:rgb(${COLORS[k]})"></i></div>`).join("")}</div>`:""}
      ${s?`<div class="row small" style="margin-top:8px">${get(s,"chemotype.type")?`<span class="tag a">Type ${get(s,"chemotype.type")}</span>`:""}
        ${thc&&(thc.min!=null||thc.avg!=null)?`<span class="tag">THC ${thc.min??"?"}–${thc.max??"?"}% ${thc.avg!=null?"· avg "+thc.avg:""}</span><span class="conf ${thc.confidence}">${(thc.confidence||"").toUpperCase()}</span>`:""}
        ${get(s,"growth.flowering_trigger")?`<span class="tag">${esc(get(s,"growth.flowering_trigger"))}</span>`:""}</div>`:""}
      <div class="tiny mono muted" style="margin-top:10px">${NET.sets.up.size} total ancestors · ${NET.sets.down.size} total descendants</div>
      <div class="row net-actions" style="margin-top:10px">${NET.mode==="web"?`<button class="btn sm primary" data-tree>🌳 Family tree</button>`:""}${s?`<button class="btn sm" data-o>Open details</button>`:`<button class="btn sm" data-c>＋ Add to catalog</button>`}${NET.mode==="web"&&n.fx!=null?`<button class="btn sm ghost" data-u>Unpin</button>`:""}</div></div>`);
    $("[data-x]",info).onclick = () => select(null);
    $("[data-col]",info).onclick = () => { info.classList.toggle("collapsed"); };
    $$("[data-go]",info).forEach(b => b.onclick = () => focusKey(b.dataset.go));
    const tr = $("[data-tree]",info); if(tr) tr.onclick = () => setMode("tree");
    const o = $("[data-o]",info); if(o) o.onclick = () => openStrain(s);
    const c = $("[data-c]",info); if(c) c.onclick = () => { const ns = blankStrain(); ns.identity.name = n.name; openStrain(ns,true); };
    const u = $("[data-u]",info); if(u) u.onclick = () => { n.fx = n.fy = null; reheat(.3); select(n,true); };
    stage.appendChild(info);
  }
  function center(n){ const [x,y] = P(n); NET.camT = {x:-x*NET.cam.k, y:-y*NET.cam.k}; }
  function focusKey(key){ const n = NET.byKey.get(key); if(!n) return; select(n); if(NET.mode==="web") center(n); }

  // ---- family tree layout
  function layoutTree(){
    const sel = NET.sel; NET.treeSet = new Set();
    if(!sel){ return; }
    const depth = new Map([[sel,0]]);
    let frontier = [sel];
    for(let d=1; d<=5 && frontier.length; d++){ const next=[]; frontier.forEach(x => parentsOf(x).forEach(pn => { if(!depth.has(pn)){ depth.set(pn,-d); next.push(pn); } })); frontier = next; }
    frontier = [sel];
    for(let d=1; d<=4 && frontier.length; d++){ const next=[]; frontier.forEach(x => childrenOf(x).forEach(c => { if(!depth.has(c)){ depth.set(c,d); next.push(c); } })); frontier = next; }
    const rows = new Map(); depth.forEach((d,n) => { if(!rows.has(d)) rows.set(d,[]); rows.get(d).push(n); });
    const GX = 150, GY = 120;
    rows.forEach((list,d) => { list.sort((a,b)=>a.name.localeCompare(b.name)); list.forEach((n,i) => { n.tx = (i-(list.length-1)/2)*GX; n.ty = d*GY; n.depth = d; NET.treeSet.add(n); }); });
    NET.treeSet.forEach(n => { if(n.ax==null || NET.lastMode!=="tree"){ n.ax = n.x; n.ay = n.y; } });
    NET.lastMode = "tree";
    const ts=[...NET.treeSet], xs=ts.map(n=>n.tx), ys=ts.map(n=>n.ty);
    const minX=Math.min(...xs)-70, maxX=Math.max(...xs)+70, minY=Math.min(...ys)-50, maxY=Math.max(...ys)+50;
    const wide = innerWidth>=820, W = cv.width/devicePixelRatio - (wide?330:20), H = cv.height/devicePixelRatio - (wide?90:150);
    const k = clamp(Math.min(W/(maxX-minX), H/(maxY-minY)), .3, 1.3);
    NET.kT = k; NET.camT = {x: -(minX+maxX)/2*k - (wide?160:0), y: -(minY+maxY)/2*k + (wide?0:40)};
  }
  function setMode(m){
    if(m==="tree" && !NET.sel){ toast("Tap a strain first, then choose Family tree"); sfx.warn(); return; }
    NET.mode = m; if(m==="web"){ NET.lastMode = "web"; NET.kT = null; if(NET.sel) center(NET.sel); }
    $$("#nf-mode .chip",w).forEach(c => c.classList.toggle("on", c.dataset.m===m));
    select(NET.sel, true); sfx.open();
  }
  function fit(){
    const list = NET.mode==="tree" ? [...(NET.treeSet||[])] : NET.nodes; if(!list.length) return;
    const xs = list.map(n=>NET.mode==="tree"?n.tx:n.x), ys = list.map(n=>NET.mode==="tree"?n.ty:n.y);
    const minX=Math.min(...xs), maxX=Math.max(...xs), minY=Math.min(...ys), maxY=Math.max(...ys);
    const W = cv.width/devicePixelRatio, H = cv.height/devicePixelRatio;
    const k = clamp(Math.min((W-80)/Math.max(1,maxX-minX), (H-80)/Math.max(1,maxY-minY)), .15, 2);
    NET.kT = k; NET.camT = {x: -(minX+maxX)/2*k, y: -(minY+maxY)/2*k};
  }

  // physics
  function step(){
    const N = NET.nodes, a = NET.alpha;
    for(let i=0;i<N.length;i++){ const n = N[i];
      for(let j=i+1;j<N.length;j++){ const m = N[j]; let dx = n.x-m.x, dy = n.y-m.y, d2 = dx*dx+dy*dy+.01; if(d2>640000) continue;
        const d = Math.sqrt(d2), gap = n.r+m.r+10; let F = (4200 + (n.r+m.r)*90)/d2 * a; if(d < gap) F += (gap-d)*.12*Math.max(a,.2); F = Math.min(F, 12); dx/=d; dy/=d; n.vx+=dx*F; n.vy+=dy*F; m.vx-=dx*F; m.vy-=dy*F; } }
    for(const l of NET.links){ const dx = l.b.x-l.a.x, dy = l.b.y-l.a.y, d = Math.sqrt(dx*dx+dy*dy)||1, k = (d-(120+l.a.r+l.b.r))*.016*a;
      const fx = dx/d*k, fy = dy/d*k; l.a.vx+=fx; l.a.vy+=fy; l.b.vx-=fx; l.b.vy-=fy; }
    for(const n of N){ n.vx -= n.x*.0014*a; n.vy -= n.y*.0014*a; n.vx = clamp(n.vx*.82, -40, 40); n.vy = clamp(n.vy*.82, -40, 40);
      if(n.fx!=null){ n.x=n.fx; n.y=n.fy; n.vx=n.vy=0; } else { n.x+=n.vx; n.y+=n.vy; } }
    NET.alpha *= .985; if(NET.alpha < .02 && !NET.settled){ NET.settled = true; NET.alpha = 0; sfx.settle(); savePos(); }
  }
  /* Spotlight labels: names fade in as you zoom, and are clearest inside a soft circle at the screen center (feathered edge).
     Bigger strains show earlier; where two names overlap, the bigger strain's name wins. */
  function drawLabels(L, k, tree, sel){
    const dpr = devicePixelRatio, cx = cv.width/2, cy = cv.height/2, half = Math.min(cv.width, cv.height)/2;
    const R0 = half*(.42 + .12*clamp(k-1, 0, 2)), feather = half*.5;
    const smooth = (a,b,v) => { const t = clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); };
    ctx.font = `${(tree?12:11)*dpr}px ui-monospace,Menlo,Consolas,monospace`; ctx.textAlign = "center";
    L.forEach(o => { const n = o.n;
      if(tree || n===sel || n===NET.hover){ o.a = 1; o.pri = 1e9; return; }
      const big = Math.min(1, n.kids/12), kOn = .95 - .55*big;                 // big strains appear at lower zoom
      const zA = smooth(kOn - .3, kOn + .35, k);
      const d = Math.hypot(o.x-cx, o.y-cy), sA = 1 - smooth(R0, R0+feather, d); // feathered circular mask
      o.a = zA * sA; o.pri = n.kids*10 + o.r; });
    L.filter(o => o.a > .03).sort((a,b) => b.pri-a.pri).reduce((placed, o) => {
      const w = ctx.measureText(o.n.name).width + 6*dpr, h = 13*dpr, bx = o.x - w/2, by = o.y + o.r + 3*dpr;
      const hit = placed.some(q => bx < q[0]+q[2] && bx+w > q[0] && by < q[1]+q[3] && by+h > q[1]);
      const a = hit ? (o.pri >= 1e9 ? o.a : 0) : o.a;
      if(a > .03){ ctx.globalAlpha = .94*a; ctx.fillStyle = INK(); ctx.fillText(o.n.name, o.x, o.y + o.r + 14*dpr); if(!hit) placed.push([bx,by,w,h]); }
      return placed; }, []);
    ctx.globalAlpha = 1;
  }
  function savePos(){ const pos = {}; NET.nodes.forEach(n => pos[n.key] = [Math.round(n.x),Math.round(n.y)]); p.netPos = pos; save(); }
  const W2S = (x,y) => [cv.width/2 + (x*NET.cam.k + NET.cam.x)*devicePixelRatio, cv.height/2 + (y*NET.cam.k + NET.cam.y)*devicePixelRatio];
  const S2W = (sx,sy) => [((sx*devicePixelRatio - cv.width/2)/devicePixelRatio - NET.cam.x)/NET.cam.k, ((sy*devicePixelRatio - cv.height/2)/devicePixelRatio - NET.cam.y)/NET.cam.k];
  function arrow(x1,y1,x2,y2,rTo,size,color){
    const dx = x2-x1, dy = y2-y1, d = Math.hypot(dx,dy); if(d < rTo+size*2) return;
    const ux = dx/d, uy = dy/d, tx = x2-ux*(rTo+2*devicePixelRatio), ty = y2-uy*(rTo+2*devicePixelRatio);
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(tx,ty);
    ctx.lineTo(tx-ux*size*1.6-uy*size, ty-uy*size*1.6+ux*size); ctx.lineTo(tx-ux*size*1.6+uy*size, ty-uy*size*1.6-ux*size); ctx.closePath(); ctx.fill();
  }
  function draw(){
    NET.t += 1; ctx.clearRect(0,0,cv.width,cv.height);
    // smooth camera moves
    if(NET.camT){ NET.cam.x += (NET.camT.x-NET.cam.x)*.15; NET.cam.y += (NET.camT.y-NET.cam.y)*.15; if(Math.abs(NET.camT.x-NET.cam.x)<.5 && Math.abs(NET.camT.y-NET.cam.y)<.5) NET.camT = null; }
    if(NET.kT){ NET.cam.k += (NET.kT-NET.cam.k)*.15; if(Math.abs(NET.kT-NET.cam.k)<.002) NET.kT = null; }
    const tree = NET.mode==="tree";
    if(tree) (NET.treeSet||new Set()).forEach(n => { n.ax += (n.tx-n.ax)*.14; n.ay += (n.ty-n.ay)*.14; });
    const dpr = devicePixelRatio, k = NET.cam.k, rgb = accentRGB(), sel = NET.sel, sets = NET.sets, low = S.settings.lowPower;
    const shown = n => !tree || (NET.treeSet && NET.treeSet.has(n));
    const inLine = n => tree || !sel || n===sel || sets.up.has(n) || sets.down.has(n);
    const rad = n => n.r*Math.sqrt(k)*dpr;
    // tree generation labels
    if(tree && NET.treeSet){ const ds = new Set([...NET.treeSet].map(n=>n.depth)); ctx.font = `${10*dpr}px ui-monospace,Menlo,Consolas,monospace`; ctx.textAlign="left";
      ds.forEach(d => { const [,y] = W2S(0, d*120); const lab = d===0?"SELECTED":d<0?(d===-1?"PARENTS":d===-2?"GRANDPARENTS":`${-d-2}× GREAT-GRANDPARENTS`):(d===1?"OFFSPRING":d===2?"GRAND-OFFSPRING":`GEN +${d}`);
        ctx.fillStyle = `rgba(${rgb},.08)`; ctx.fillRect(0, y-40*k*dpr, cv.width, 80*k*dpr); ctx.fillStyle = d<0?`rgba(${rgb},.7)`:d>0?"rgba(255,179,71,.7)":"rgba(255,255,255,.7)"; ctx.fillText(lab, 12*dpr, y-28*k*dpr); }); }
    // links
    for(const l of NET.links){ if(!shown(l.a)||!shown(l.b)) continue;
      if(tree && l.b.depth - l.a.depth !== 1) continue;
      const [ax,ay] = P(l.a), [bx,by] = P(l.b); const [x1,y1] = W2S(ax,ay), [x2,y2] = W2S(bx,by);
      const down = sel && (sets.down.has(l.b)) && (l.a===sel || sets.down.has(l.a));
      const upL = sel && (sets.up.has(l.a)) && (l.b===sel || sets.up.has(l.b));
      const hot = tree || down || upL;
      const col = hot ? (down || (tree && l.a.depth>=0) ? "rgba(255,179,71,.85)" : `rgba(${rgb},.85)`) : `rgba(${rgb},${sel?.06:.3})`;
      ctx.strokeStyle = col; ctx.lineWidth = (hot?2.4:1.6)*dpr; ctx.beginPath();
      if(tree){ const my = (y1+y2)/2; ctx.moveTo(x1,y1); ctx.bezierCurveTo(x1,my,x2,my,x2,y2); } else { ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); }
      ctx.stroke();
      if(tree) arrow(x2, y2-30*dpr, x2, y2, rad(l.b), 4.5*dpr*Math.min(1.2,Math.sqrt(k)), col);
      else arrow(x1,y1,x2,y2, rad(l.b), (hot?4.5:3.5)*dpr*Math.min(1.2,Math.sqrt(k)), col);
      if(hot && !low && !tree){ const t = ((NET.t*0.012) + (ax*.001)) % 1; ctx.fillStyle = INK(); ctx.beginPath(); ctx.arc(x1+(x2-x1)*t, y1+(y2-y1)*t, 2.2*dpr, 0, 7); ctx.fill(); }
    }
    // nodes
    const trait = TRAITS[f.trait]; const LBL = [];
    for(const n of NET.nodes){ if(!shown(n)) continue; const [px,py] = P(n); const [x,y] = W2S(px,py), r = rad(n) * (tree?1.25:1); if(x<-80||y<-80||x>cv.width+80||y>cv.height+80) continue;
      const c = n.s ? trait.color(n.s) : "#5c6b75"; const dim = !inLine(n);
      ctx.globalAlpha = dim ? .12 : (n.ghost?.55:1);
      if(!low && !dim){ ctx.shadowColor = c; ctx.shadowBlur = (n===sel?24:10)*dpr; }
      ctx.fillStyle = n.ghost ? SURF() : c; ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill();
      ctx.shadowBlur = 0;
      if(n.ghost){ ctx.strokeStyle = c; ctx.setLineDash([3*dpr,3*dpr]); ctx.lineWidth = 1.2*dpr; ctx.stroke(); ctx.setLineDash([]); }
      if(n.s && n.s.source==="user"){ ctx.strokeStyle = `rgba(${rgb},.95)`; ctx.lineWidth = 2*dpr; ctx.beginPath(); ctx.arc(x,y,r+3*dpr,0,7); ctx.stroke(); }
      if(n.s && get(n.s,"user_fields.potential_crossing")){ ctx.strokeStyle = INK(); ctx.lineWidth = 1*dpr; ctx.beginPath(); ctx.arc(x,y,r+6*dpr,0,7); ctx.stroke(); }
      if(n===sel){ ctx.strokeStyle = INK(); ctx.lineWidth = 1.5*dpr; const pr = r + (8 + Math.sin(NET.t*.08)*3)*dpr; ctx.beginPath(); ctx.arc(x,y,pr,0,7); ctx.stroke(); }
      if((f.labels || tree || n===sel || n===NET.hover) && !dim) LBL.push({n, x, y, r});
      ctx.globalAlpha = 1;
    }
    drawLabels(LBL, k, tree, sel);
    $("#nf-hud",w).textContent = tree ? `FAMILY TREE · ${NET.treeSet?NET.treeSet.size:0} STRAINS · ZOOM ${k.toFixed(2)}×` : `NODES ${NET.nodes.length} · LINKS ${NET.links.length} · ZOOM ${k.toFixed(2)}× · ${NET.alpha>0?"SETTLING":"STABLE"}`;
  }
  function loop(){ if(!NET) return; if(NET.alpha>0 && NET.mode==="web") step(); draw(); NET.raf = requestAnimationFrame(loop); }

  // interaction
  const ptrs = new Map(); let drag = null, pan = null, pinch = null, moved = 0;
  const hit = (sx,sy) => { const [wx,wy] = S2W(sx,sy); let best=null, bd=1e9;
    for(const n of NET.nodes){ if(NET.mode==="tree" && !(NET.treeSet&&NET.treeSet.has(n))) continue; const [px,py] = P(n); const d = Math.hypot(px-wx,py-wy); if(d < n.r*1.3+10/NET.cam.k && d<bd){bd=d;best=n;} } return best; };
  const local = e => { const r = cv.getBoundingClientRect(); return [e.clientX-r.left, e.clientY-r.top]; };
  cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); const [x,y] = local(e); ptrs.set(e.pointerId,[x,y]); moved = 0; NET.camT = null; NET.kT = null; hideHint();
    if(ptrs.size===2){ const [a,b] = [...ptrs.values()]; pinch = {d:Math.hypot(a[0]-b[0],a[1]-b[1]), k:NET.cam.k}; drag = pan = null; return; }
    const n = hit(x,y); if(n){ drag = n; cv.style.cursor="grabbing"; } else pan = {x, y, cx:NET.cam.x, cy:NET.cam.y}; });
  cv.addEventListener("pointermove", e => { const [x,y] = local(e);
    if(ptrs.has(e.pointerId)) ptrs.set(e.pointerId,[x,y]);
    if(pinch && ptrs.size===2){ const [a,b] = [...ptrs.values()]; NET.cam.k = clamp(pinch.k * Math.hypot(a[0]-b[0],a[1]-b[1]) / pinch.d, .15, 5); return; }
    if(drag){ moved++; if(NET.mode==="web" && moved>2){ const [wx,wy] = S2W(x,y); drag.fx = wx; drag.fy = wy; reheat(.25); } return; }
    if(pan){ moved++; NET.cam.x = pan.cx + (x-pan.x); NET.cam.y = pan.cy + (y-pan.y); return; }
    const h = hit(x,y); if(h!==NET.hover){ NET.hover = h; if(h) sfx.hover(); cv.style.cursor = h?"pointer":"grab"; } });
  const up = e => { ptrs.delete(e.pointerId); if(ptrs.size<2) pinch = null;
    if(drag){ if(moved<3){ select(drag); } else if(NET.mode==="web"){ savePos(); select(drag,true); } drag = null; }
    else if(pan){ if(moved<3 && NET.mode==="web") select(null); pan = null; }
    cv.style.cursor = "grab"; };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", e => { e.preventDefault(); NET.kT = null; NET.camT = null; hideHint(); const [x,y] = local(e); const [wx,wy] = S2W(x,y);
    NET.cam.k = clamp(NET.cam.k * (e.deltaY<0?1.12:1/1.12), .15, 5);
    const [nx,ny] = S2W(x,y); NET.cam.x += (nx-wx)*NET.cam.k; NET.cam.y += (ny-wy)*NET.cam.k; }, {passive:false});
  cv.addEventListener("dblclick", e => { const n = hit(...local(e)); if(n && NET.mode==="web"){ n.fx = n.fy = null; reheat(.3); toast("Unpinned"); } });

  // toolbar + hint
  const zoomBy = m => { NET.kT = clamp((NET.kT||NET.cam.k)*m, .15, 5); NET.camT = {x:NET.cam.x*(NET.kT/NET.cam.k), y:NET.cam.y*(NET.kT/NET.cam.k)}; };
  $("#nf-zin",w).onclick = () => zoomBy(1.3);
  $("#nf-zout",w).onclick = () => zoomBy(1/1.3);
  $("#nf-fit",w).onclick = fit;
  $("#nf-back",w).onclick = () => { const h = NET.hist||[]; while(h.length){ const n = NET.byKey.get(h.pop()); if(n){ select(n,false,true); if(NET.mode==="web") center(n); break; } } $("#nf-back",w).disabled = !h.length; };
  $("#nf-help",w).onclick = () => showHint(true);
  $$("#nf-mode .chip",w).forEach(c => c.onclick = () => setMode(c.dataset.m));
  function showHint(force){ if(!force && S.settings.netHintSeen) return; const h = $("#nf-hint",w); h.style.display = "block"; }
  function hideHint(){ const h = $("#nf-hint",w); if(h && h.style.display!=="none" && h.dataset.sticky!=="1"){ /* keep until dismissed */ } }
  $("#nf-hint-ok",w).onclick = () => { $("#nf-hint",w).style.display = "none"; S.settings.netHintSeen = true; save(); sfx.ok(); };

  // mobile: start zoomed on your strains
  NET.mode = "web";
  if(innerWidth < 820) NET.cam.k = .8;
  rebuild(); loop(); showHint(false);
  setTimeout(() => { if(NET && !p.netPos) fit(); }, 2200);
}

/* ============================ PROJECT SETTINGS ============================ */
function renderProjectSettings(body, p){
  const others = S.projects.filter(x => x.id!==p.id && x.mode!==p.mode);
  const w = el(`<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">
    <div class="glass card"><div class="h-label">Details</div><div class="grid" style="margin-top:10px">
      <label class="f">Name<input type="text" id="ps-name" value="${esc(p.name)}"></label>
      <label class="f">Environment<select id="ps-env">${["indoor","outdoor","greenhouse"].map(e=>`<option ${p.env===e?"selected":""}>${e}</option>`).join("")}</select></label>
      <label class="f">Start date<input type="date" id="ps-start" value="${p.started.slice(0,10)}"></label>
      <label class="f">Growing medium (for pH targets)<select id="ps-med">${["soil","coco","hydro"].map(x=>`<option ${(p.medium||"soil")===x?"selected":""}>${x}</option>`).join("")}</select></label>
      <label class="row small"><label class="switch"><input type="checkbox" id="ps-lib" ${p.includeLibrary?"checked":""}><span></span></label>Include strain library in network</label>
      <button class="btn" id="ps-plan">📅 Grow plan (stage lengths)</button><button class="btn primary" id="ps-save">Save</button></div></div>
    <div class="glass card"><div class="h-label">Link breed ⇄ grow</div><div class="small muted" style="margin:8px 0">Link this ${p.mode} project with a ${p.mode==="grow"?"breeding":"grow"} project for the same batch.</div>
      <select id="ps-link"><option value="">— not linked —</option>${others.map(o=>`<option value="${o.id}" ${p.linkedId===o.id?"selected":""}>${esc(o.name)}</option>`).join("")}</select>
      ${p.linkedId&&project(p.linkedId)?`<button class="btn sm" style="margin-top:10px" id="ps-golink">Open linked project →</button>`:""}</div>
    <div class="glass card"><div class="h-label">Share / backup</div><div class="small muted" style="margin:8px 0">Export this project as one file. Send it by AirDrop, text or email — the other device imports it. Importing a file you already have <b>merges</b> new entries instead of overwriting.</div>
      <div class="row"><button class="btn" id="ps-exp">⇩ Export project</button></div></div>
    <div class="glass card"><div class="h-label">Danger zone</div><div class="row" style="margin-top:10px"><button class="btn danger" id="ps-del">Delete project</button></div></div></div>`);
  body.appendChild(w);
  $("#ps-save",w).onclick = () => { const oldMed = p.medium||"soil"; p.name = $("#ps-name",w).value.trim()||p.name; p.env = $("#ps-env",w).value; p.medium = $("#ps-med",w).value; p.started = new Date($("#ps-start",w).value+"T12:00:00").toISOString(); p.includeLibrary = $("#ps-lib",w).checked;
    if(p.netFilters) p.netFilters.src = p.includeLibrary?"all":"user"; p.updated = Date.now(); save(); sfx.ok(); toast("Saved"); render();
    if(p.mode==="grow" && (p.medium||"soil")!==oldMed) offerMediumTimers(p); };
  $("#ps-link",w).onchange = e => { const old = p.linkedId && project(p.linkedId); if(old) old.linkedId = null;
    p.linkedId = e.target.value || null; const n = p.linkedId && project(p.linkedId); if(n){ if(n.linkedId && project(n.linkedId)) project(n.linkedId).linkedId = null; n.linkedId = p.id; }
    save(); sfx.ok(); render(); };
  const gl = $("#ps-golink",w); if(gl) gl.onclick = () => go({view:"project", id:p.linkedId});
  $("#ps-exp",w).onclick = () => exportProjects([p]);
  $("#ps-plan",w).onclick = () => openPlan(p);
  $("#ps-del",w).onclick = () => { if(!confirm(`Delete "${p.name}"? Export a backup first if unsure.`)) return; S.projects = S.projects.filter(x=>x!==p); S.projects.forEach(x=>{ if(x.linkedId===p.id) x.linkedId=null; }); save(); go({view:"home"}); };
}

/* ============================ SETTINGS ============================ */
function openSettings(){
  const st = S.settings;
  const m = modal(`<h2>Settings</h2>
    <div class="h-label" style="margin:14px 0 8px">Theme</div>
    <div class="theme-swatches">${THEMES.map(t=>`<button class="sw ${st.theme===t.id?"on":""}" data-t="${t.id}"><i style="background:${t.color};box-shadow:0 0 12px ${t.color}"></i><span class="small">${t.name}</span></button>`).join("")}</div>
    <div class="form-grid" style="margin-top:16px">
      <label class="f">Mode<select id="st-mode"><option value="dark" ${(st.mode||"dark")==="dark"?"selected":""}>Dark</option><option value="light" ${st.mode==="light"?"selected":""}>Light</option><option value="auto" ${st.mode==="auto"?"selected":""}>Auto (match device)</option></select></label>
      <label class="f">HUD intensity<select id="st-hud">${["clean","balanced","full"].map(h=>`<option ${st.hud===h?"selected":""}>${h}</option>`).join("")}</select></label>
      <label class="f">Units<select id="st-units"><option value="metric" ${st.units==="metric"?"selected":""}>Metric (cm, °C)</option><option value="imperial" ${st.units==="imperial"?"selected":""}>Imperial (in, °F)</option></select></label>
      <label class="f">Sound volume<input type="range" min="0" max="1" step=".05" id="st-vol" value="${st.volume}"></label>
    </div>
    <div class="list" style="margin-top:12px">
      <label class="row"><label class="switch"><input type="checkbox" id="st-snd" ${st.sound?"checked":""}><span></span></label>Sound effects</label>
      <label class="row"><label class="switch"><input type="checkbox" id="st-low" ${st.lowPower?"checked":""}><span></span></label>Low-power mode <span class="tiny muted">(no particles, glow or blur — saves battery)</span></label>
      <label class="row"><label class="switch"><input type="checkbox" id="st-not" ${st.notify?"checked":""}><span></span></label>Notifications for countdowns <span class="tiny muted">(while the app is open/installed)</span></label>
    </div>
    <hr class="sep">
    <div class="h-label" style="margin-bottom:8px">Data</div>
    <div class="row"><button class="btn" id="st-exp">⇩ Export everything</button><button class="btn" id="st-imp">⇪ Import file</button><button class="btn" id="st-tpl">⇩ Research template (JSON)</button><button class="btn" id="st-siri">🎙 Siri / voice setup</button></div>
    <div class="tiny muted" style="margin-top:8px">All data stays on this device. Back up regularly with Export.</div>
    <hr class="sep"><div class="row"><button class="btn danger" id="st-reset">Erase all data</button><span class="tiny muted mono">BlackBoxGrow · v0.6.0</span></div>
    <div class="modal-actions"><button class="btn primary" data-close>Done</button></div>`, render);
  $$(".sw",m).forEach(b => b.onclick = () => { st.theme = b.dataset.t; $$(".sw",m).forEach(x=>x.classList.remove("on")); b.classList.add("on"); applySettings(); save(); sfx.ok(); });
  $("#st-hud",m).onchange = e => { st.hud = e.target.value; applySettings(); save(); };
  $("#st-mode",m).onchange = e => { st.mode = e.target.value; applySettings(); save(); sfx.ok(); };
  $("#st-units",m).onchange = e => { st.units = e.target.value; save(); };
  $("#st-vol",m).oninput = e => { st.volume = +e.target.value; save(); sfx.tap(); };
  $("#st-snd",m).onchange = e => { st.sound = e.target.checked; save(); sfx.toggle(true); };
  $("#st-low",m).onchange = e => { st.lowPower = e.target.checked; applySettings(); save(); };
  $("#st-not",m).onchange = async e => { if(e.target.checked && "Notification" in window){ const r = await Notification.requestPermission(); st.notify = r==="granted"; if(!st.notify){ e.target.checked=false; toast("Notifications were blocked"); } } else st.notify = false; save(); };
  $("#st-exp",m).onclick = () => exportProjects(S.projects, true);
  $("#st-imp",m).onclick = importFlow;
  $("#st-tpl",m).onclick = () => { const t = window.BBG_RESEARCH_TEMPLATE || TEMPLATE_FILE; download("blackboxgrow-research-template.json", JSON.stringify(t,null,1)); toast("Research template saved — give it to your AI and say: Run this template"); };
  $("#st-siri",m).onclick = openSiriHelp;
  $("#st-reset",m).onclick = () => { if(!confirm("Erase ALL projects and strains on this device? This cannot be undone.")) return; localStorage.removeItem(KEY); location.reload(); };
}
function openSiriHelp(){
  const base = location.href.split("?")[0].split("#")[0];
  modal(`<h2>Voice logging (Siri / Google Assistant)</h2>
    <div class="small" style="line-height:1.6;margin-top:8px">BlackBoxGrow opens a special link that adds a diary entry and resets matching timers:
    <pre class="mono tiny glass" style="padding:10px;white-space:pre-wrap;word-break:break-all">${esc(base)}?action=log&amp;project=PROJECT%20NAME&amp;do=watered&amp;note=YOUR%20NOTE</pre>
    <b class="accent">iPhone (Shortcuts app):</b><br>
    1. New Shortcut → add <i>Ask for Input</i> (prompt: "What did you do?").<br>
    2. Add <i>URL</i>: the link above, replacing <code>watered</code> with the <i>Provided Input</i> variable (and your project name).<br>
    3. Add <i>Open URLs</i>. Name the shortcut "Log grow". Say <i>"Hey Siri, log grow"</i>.<br><br>
    <b class="accent">Android:</b> make a Google Assistant routine or a home-screen shortcut that opens the same link.<br><br>
    <span class="muted">Actions that reset timers: ${ACTIONS.join(", ")}. Anything else is saved as a note. Note: the desktop apps don't receive voice links — use your phone.</span></div>
    <div class="modal-actions"><button class="btn primary" data-close>Got it</button></div>`);
}

/* ============================ IMPORT / EXPORT ============================ */
function exportStrainsFile(list){ return {bbg_export:1, kind:"strains", app:"BlackBoxGrow", exported:new Date().toISOString(), strains:list}; }
async function exportProjects(list, everything){
  const strainIds = new Set();
  const data = {bbg_export:1, kind: everything?"all":"project", app:"BlackBoxGrow", exported:new Date().toISOString(),
    projects: list, strains: everything ? S.strains.filter(s=>s.source==="user") : S.strains.filter(s => s.source==="user" && (s.projectId && list.some(p=>p.id===s.projectId)))};
  if(everything){ data.settings = S.settings; data.vault = S.vault||[]; }
  const pids = list.flatMap(p => (p.entries||[]).flatMap(e => e.photos||[]));
  if(pids.length && confirm(`Include ${pids.length} photo(s)? This makes the file much bigger. OK = include, Cancel = data only.`)){
    data.photos = {}; for(const id of pids){ const d = await PDB.get(id); if(d) data.photos[id] = d; } }
  const name = everything ? `blackboxgrow-backup-${todayISO()}.json` : `blackboxgrow-${list[0].name.replace(/[^a-z0-9]+/gi,"-").toLowerCase()}-${todayISO()}.json`;
  download(name, JSON.stringify(data,null,2)); sfx.ok(); toast("Exported " + name);
}
async function importFlow(){
  const f = await pickFile(".json,application/json"); if(!f) return;
  let o; try{ o = JSON.parse(await f.text()); }catch(e){ sfx.warn(); return toast("That file isn't valid JSON"); }
  const r = importData(o); if(!r) { sfx.warn(); return toast("Unrecognized file"); }
  save(); sfx.ok(); toast(r); render();
}
function importData(o){
  // 0) v3 research results (from the downloadable research template)
  if(o && (o.bbg_research_results || o.bbg_research_template || (Array.isArray(o.results)&&o.results.length&&o.results[0]&&o.results[0].fields))) return importV3(o);
  if(Array.isArray(o)&&o[0]&&o[0].fields&&o[0].grade!==undefined) return importV3({results:o});
  // 1) AI strain research template (filled)
  if(o._blackbox_greens && Array.isArray(o.strains)){
    if(!o.strains.length) return "No strains in that file yet — fill it with your AI first";
    let n = 0; o.strains.forEach(s => { stripGuides(s); const existing = findStrainByName(get(s,"identity.name"));
      const sources = (o.sources||[]).filter(src => JSON.stringify(s).includes(`"${src.id}"`));
      const rec = Object.assign(s, {id: existing?existing.id:uid("st"), source:"user", updated:Date.now(), _sources:sources, _meta:o.meta||null, _researched:true});
      rec.user_fields = Object.assign({tags:[],potential_crossing:false,personal_notes:null}, existing?existing.user_fields:{}, (s.user_fields&&s.user_fields.tags&&s.user_fields.tags.length)?s.user_fields:{});
      if(existing){ Object.keys(existing).forEach(k=>delete existing[k]); Object.assign(existing, rec); } else S.strains.push(rec); n++; });
    return `Imported ${n} strain(s)`;
  }
  // 2) single strain object or array
  if(o.identity && o.identity.name){ return importData({_blackbox_greens:{}, strains:[o]}); }
  if(Array.isArray(o) && o[0] && o[0].identity){ return importData({_blackbox_greens:{}, strains:o}); }
  // 3) BlackBoxGrow / BlackBoxGreens export (merge)
  if(o.bbg_export){
    if(o.photos) Object.entries(o.photos).forEach(([id,d]) => PDB.put(id,d));
    if(Array.isArray(o.vault)){ S.vault = S.vault||[]; o.vault.forEach(v => { if(!S.vault.some(x=>x.id===v.id)) S.vault.push(v); }); }
    let np=0, ne=0, ns=0;
    (o.strains||[]).forEach(s => { const ex = strainById(s.id); if(!ex){ S.strains.push(JSON.parse(JSON.stringify(s))); ns++; } else if((s.updated||0) > (ex.updated||0)){ Object.assign(ex,s); ns++; } });
    (o.projects||[]).forEach(p => { const ex = project(p.id);
      if(!ex){ S.projects.push(JSON.parse(JSON.stringify(p))); np++; return; }
      ["entries","timers","crosses","plants"].forEach(k => { const have = new Map((ex[k]||[]).map(x=>[x.id,x])); (p[k]||[]).forEach(x => { if(!have.has(x.id)){ (ex[k]=ex[k]||[]).push(JSON.parse(JSON.stringify(x))); ne++; } }); });
      if((p.updated||0) > (ex.updated||0)){ ["name","env","medium","stage","stageDates","started","cure","pheno"].forEach(k => { if(p[k]!==undefined) ex[k] = p[k]; }); }
      ex.updated = Math.max(ex.updated||0, p.updated||0); });
    return `Merged: ${np} new project(s), ${ne} new item(s), ${ns} strain(s)`;
  }
  return null;
}
/* ===== v3 AI research results (Settings > Research template) -> strain records ===== */
const V3_SRC = {LF:["Leafly","B"],AB:["AllBud","C"],SF:["SeedFinder","B"],KP:["Kannapedia (DNA)","A"],BR:["Breeder website","A"],WM:["Weedmaps","C"],CL:["CannaLib","C"],OT:["Other","C"],AI:["AI general knowledge","D"]};
function v3Empty(v){ if(v==null) return true; if(Array.isArray(v)) return !v.filter(x=>!v3Empty(x)).length;
  if(typeof v==="object") return false; const t=String(v).trim(); return !t || /^unknown\b/i.test(t) || /^(n\/?a|none|not (found|listed|stated)|-)$/i.test(t); }
function v3Field(rec, key){ const f=rec.fields||{}; for(const g of Object.keys(f)){ const grp=f[g]||{}; for(const k of Object.keys(grp)){ if(k===key||k.replace(/^\d+_/,"")===key) return grp[k]||{}; } } return {}; }
function v3Val(rec,key){ const v=v3Field(rec,key).value; return v3Empty(v)?null:v; }
function v3Src(rec,key){ const s=v3Field(rec,key).source; return Array.isArray(s)?s.filter(Boolean).map(x=>String(x).toUpperCase()):(s?[String(s).toUpperCase()]:[]); }
function v3Nums(v){ if(v==null) return []; return (String(Array.isArray(v)?v.join(" "):v).replace(/,/g,".").match(/\d+(\.\d+)?/g)||[]).map(Number); }
function v3Range(v, conf, src, k){ const n=v3Nums(v); if(!n.length) return null; let lo=Math.min(...n.slice(0,2)), hi=Math.max(...n.slice(0,2)); if(k) { lo=+(lo*k).toFixed(1); hi=+(hi*k).toFixed(1); }
  return {min:lo, max:hi, avg:+((lo+hi)/2).toFixed(1), confidence:conf, sources:src}; }
function v3Strip(a){ return (Array.isArray(a)?a:String(a).split(/[,;]/)).map(x=>String(x).replace(/\s*\d+(\.\d+)?\s*%.*$/,"").trim().toLowerCase()).filter(x=>x&&!v3Empty(x)); }
function v3List(a){ return (Array.isArray(a)?a:String(a).split(/[,;]/)).map(x=>typeof x==="string"?x.trim():JSON.stringify(x)).filter(x=>x&&!v3Empty(x)); }
function v3Rate(v){ const n=v3Nums(v)[0]; if(n>=1&&n<=5) return Math.round(n); const t=String(v||"").toLowerCase();
  return /very (high|strong|good)|excellent/.test(t)?5:/high|strong|good|resistant/.test(t)?4:/medium|moderate|average/.test(t)?3:/very (low|weak|poor)/.test(t)?1:/low|weak|poor|suscept/.test(t)?2:null; }
function v3Parent(v){ if(v3Empty(v)) return null; const t=String(v).replace(/\(.*?\)/g,"").trim(); return t&&!v3Empty(t)?t:null; }
function v3ToStrain(rec){
  const s = blankStrain(); delete s.id; const conf = /^exact/i.test(rec.identity_match||"")?"medium":"low";
  const name = v3Val(rec,"strain_name") || rec.strain; if(!name) return null;
  s.identity.name = String(name).trim();
  const al=v3Val(rec,"also_known_as"); if(al) s.identity.aliases=v3List(al);
  const br=v3Val(rec,"breeder"); if(br) s.identity.breeder=String(br);
  const gen=v3Val(rec,"generation"); if(gen){ const g=String(gen).toLowerCase(); const opts=["landrace","IBL","F1","F2","F3","F4","F5","F6+","BX1","BX2","BX3","S1","S2","polyhybrid"];
    s.identity.generation = opts.find(o=>g.includes(o.toLowerCase())) || "unknown"; s.identity.is_landrace=/landrace/.test(g); s.identity.is_clone_only=/clone/.test(g); }
  // lineage
  const mo=v3Parent(v3Val(rec,"mother")), fa=v3Parent(v3Val(rec,"father")), alts=v3List(v3Val(rec,"other_or_alternate_lineages")||[]);
  const lsrc=[...new Set([...v3Src(rec,"mother"),...v3Src(rec,"father"),...v3Src(rec,"other_or_alternate_lineages")])];
  if(mo) s.lineage.mother.name=mo; if(fa) s.lineage.father.name=fa;
  let first=alts.slice();
  if(!mo&&!fa&&first.length){ const parts=first[0].replace(/\(.*?\)/g,"").split(/\s+[x×]\s+/i).map(x=>x.trim()).filter(Boolean);
    if(parts.length>=2){ s.lineage.mother.name=parts[0]; s.lineage.father.name=parts[1]; s.lineage.extra_parents=parts.slice(2); first=first.slice(1); s.lineage.notes="Parent order not stated by the source."; } }
  s.lineage.alternate_lineages=first;
  if(s.lineage.mother.name||s.lineage.father.name){ s.lineage.status=first.length?"disputed":"known"; s.lineage.confidence=conf; s.lineage.sources=lsrc; }
  const kp=v3Val(rec,"kannapedia_dna_id"); if(kp){ const m=String(kp).match(/RSP\d+/i); if(m) s.lineage.kannapedia_id=m[0].toUpperCase(); }
  // chemistry
  const ct=v3Val(rec,"chemotype"); if(ct){ const m=String(ct).match(/\b(IV|III|II|I)\b/); if(m) s.chemotype.type=m[1]; }
  const bt=v3Val(rec,"bt_bd_genotype"); if(bt){ const m=String(bt).toUpperCase().match(/B[TD0]\/B[TD0]/); if(m) s.chemotype.bt_bd_genotype=m[0]; }
  const thc=v3Range(v3Val(rec,"thc_pct"),conf,v3Src(rec,"thc_pct")); if(thc) s.chemotype.thc_pct=thc;
  const cbd=v3Range(v3Val(rec,"cbd_pct"),conf,v3Src(rec,"cbd_pct")); if(cbd) s.chemotype.cbd_pct=cbd;
  const minor=v3Val(rec,"cbg_or_minor_cannabinoids"); if(minor) s.chemotype.notes="Minor cannabinoids: "+v3List(minor).join(", ");
  const terps=v3Strip(v3Val(rec,"dominant_terpenes_ordered")||[]); if(terps.length) s.terpenes.dominant=terps.slice(0,5).map((n,i)=>({name:n,rank:i+1,pct_min:null,pct_max:null,confidence:conf,sources:v3Src(rec,"dominant_terpenes_ordered")}));
  const tl=v3Val(rec,"terpene_percentages_lab_only"); if(tl) s.terpenes.notes="Lab terpene %: "+v3List(tl).join(", ");
  const ar=v3Val(rec,"aroma"); if(ar) s.terpenes.aroma=v3Strip(ar);
  const fl=v3Val(rec,"flavor_reviewer_pct"); if(fl) s.terpenes.flavor=v3Strip(fl);
  // street profile
  const ef=v3Val(rec,"top_effects_reviewer_pct"); if(ef){ s.street_profile.reported_effects=v3Strip(ef); s.street_profile.sources=v3Src(rec,"top_effects_reviewer_pct"); s.street_profile.confidence="low"; }
  const mx=v3Val(rec,"indica_sativa_ruderalis_mix_pct"); if(mx){ const t=String(mx).toLowerCase(), n=v3Nums(mx); let i=null,sa=null,r=0;
    const w=k=>{ const m=t.match(new RegExp("(\\d+)\\s*%?\\s*"+k)); return m?+m[1]:null; };
    if(/indica|sativa/.test(t)){ i=w("indica"); sa=w("sativa"); r=w("ruderalis")||0; if(i==null&&sa!=null) i=100-sa-r; if(sa==null&&i!=null) sa=100-i-r; }
    else if(n.length>=2){ i=n[0]; sa=n[1]; r=n[2]||0; }
    if(i!=null&&sa!=null) s.street_profile.species_mix={indica:i,sativa:sa,ruderalis:r}; }
  const lbl=v3Val(rec,"type_label"); if(lbl) s.street_profile.label=String(lbl);
  // growth
  const fw=v3Val(rec,"flowering_time"); if(fw){ const k=/day/i.test(String(fw))?1/7:1; const r=v3Range(fw,conf,v3Src(rec,"flowering_time"),k); if(r){ delete r.avg; s.growth.flowering_weeks=r; } }
  const tr=v3Val(rec,"flowering_trigger"); if(tr){ const t=String(tr).toLowerCase(); s.growth.flowering_trigger=/auto/.test(t)?"autoflower":/fast/.test(t)?"fast_version":"photoperiod"; }
  const st=v3Val(rec,"stretch"); if(st){ const m=String(st).toLowerCase().match(/low|medium|high/); if(m) s.growth.stretch=m[0]; }
  const df=v3Val(rec,"difficulty"); if(df){ const t=String(df).toLowerCase(); const n=v3Nums(df)[0]; s.growth.difficulty_1to5=(n>=1&&n<=5)?Math.round(n):/easy|beginner/.test(t)?2:/moderate|medium|intermediate/.test(t)?3:/hard|difficult|expert|advanced/.test(t)?4:null; }
  const hi=v3Range(v3Val(rec,"indoor_height_cm"),conf,v3Src(rec,"indoor_height_cm")); if(hi){ delete hi.avg; s.growth.height_indoor_cm=hi; }
  const yi=v3Range(v3Val(rec,"indoor_yield_g_m2"),conf,v3Src(rec,"indoor_yield_g_m2")); if(yi){ delete yi.avg; s.growth.yield_indoor_g_per_m2=yi; }
  const yo=v3Range(v3Val(rec,"outdoor_yield_g_plant"),conf,v3Src(rec,"outdoor_yield_g_plant")); if(yo){ delete yo.avg; s.growth.yield_outdoor_g_per_plant=yo; }
  const gn=v3Val(rec,"grow_notes"); if(gn) s.growth.structure_notes=v3List(gn).join(" · ");
  // resistance, origin, breeding
  [["bud_rot_mold","mold_bud_rot_1to5"],["powdery_mildew","powdery_mildew_1to5"],["pests","pests_1to5"]].forEach(([k,p])=>{ const v=v3Val(rec,k); if(v){ const n=v3Rate(v); if(n) s.resistance[p]=n; } });
  const hr=v3Val(rec,"herm_risk"); if(hr){ const m=String(hr).toLowerCase().match(/low|medium|high/); if(m) s.resistance.hermaphrodite_risk=m[0]; }
  const rg=v3Val(rec,"geographic_region"); if(rg){ s.origin.geographic_region=String(rg); s.origin.sources=v3Src(rec,"geographic_region"); s.origin.confidence=conf; }
  const mp=v3Val(rec,"map_point"); if(mp){ const n=String(mp).match(/-?\d+(\.\d+)?/g); if(n&&n.length>=2){ s.origin.map_point={lat:+n[0],lon:+n[1]}; } }
  const sb=v3Val(rec,"stability"); if(sb){ const n=v3Rate(sb); if(n) s.breeding_profile.stability_1to5=n; }
  const kids=v3Val(rec,"known_children"); if(kids) s.breeding_profile.notes="Known children: "+v3List(kids).join(", ");
  // sources (with grades) — field 41
  const urls=(v3Field(rec,"source_urls_and_dates").value)||[]; const used=new Set();
  JSON.stringify(rec.fields||{}).replace(/"source":\[(.*?)\]/g,(m,a)=>{ (a.match(/"([^"]+)"/g)||[]).forEach(x=>used.add(x.replace(/"/g,"").toUpperCase())); return m; });
  const srcs=[]; (Array.isArray(urls)?urls:[]).forEach(u=>{ if(!u||(!u.url&&!u.source)) return; const id=String(u.source||"OT").toUpperCase(); const d=V3_SRC[id]||[u.source||"Other","C"];
    srcs.push({id:V3_SRC[id]?id:"OT", title:d[0]+(u.checked?` (checked ${u.checked})`:""), url:u.url||null, type:"web", grade:d[1]}); used.delete(id); });
  used.forEach(id=>{ const d=V3_SRC[id]; if(d) srcs.push({id, title:d[0], url:null, type:"web", grade:d[1]}); });
  s._sources=srcs;
  // everything without its own field: shown under "Research extras"
  const extra=[]; const add=(k,label)=>{ const v=v3Val(rec,k); if(v) extra.push(label+": "+v3List(v).join(", ")); };
  add("negative_effects_reviewer_pct","Negative effects (% of reviewers)"); add("helps_with_reviewer_pct","Helps with (% of reviewers)");
  add("calming_energizing","Calming / energizing"); add("rating_and_count","Rating"); add("top_effects_reviewer_pct","Effects (% of reviewers)"); add("flavor_reviewer_pct","Flavors (% of reviewers)");
  const st42=v3Field(rec,"research_status").value; if(st42&&String(st42).trim()) extra.push("Research status: "+st42);
  if(rec.identity_match) extra.push("Identity match: "+rec.identity_match);
  const od=rec.other_data||{}; Object.keys(od).forEach(k=>{ if(k==="instructions") return; const v=od[k]; if(v3Empty(v)) return;
    const items=(Array.isArray(v)?v:[v]).filter(x=>!v3Empty(x)&&!(x&&typeof x==="object"&&Object.values(x).every(y=>v3Empty(y))));
    if(!items.length) return;
    if(k==="versions"){ items.forEach(x=>{ if(x&&x.name) s.identity.other_versions.push(`${x.name}${x.breeder?" ("+x.breeder+")":""}${x.lineage?": "+x.lineage:""}`); }); return; }
    extra.push(k.replace(/_/g," ")+": "+items.map(x=>typeof x==="string"?x:JSON.stringify(x)).join(" | ")); });
  const gr=rec.grade||{}; const letter=String(gr.letter_grade||gr.letter||"").trim().toUpperCase().slice(0,1);
  if(letter) s._grade={letter, completeness_pct:gr.completeness_pct??null, source_strength:gr.source_strength||null, identity_confidence:gr.identity_confidence||null, reason:gr.grade_reason||gr.reason||"", by:"AI research (template v3)"};
  s._research={template:3, imported:new Date().toISOString(), extras:extra};
  return s;
}
function v3Merge(base, add){ // fill/replace with researched values, keep what the research didn't cover
  const isBlank=v=>v==null||v===""||(Array.isArray(v)&&!v.length)||(v&&typeof v==="object"&&!Array.isArray(v)&&("min" in v)&&v.min==null&&v.max==null);
  Object.keys(add).forEach(k=>{ const a=add[k], b=base[k];
    if(a&&typeof a==="object"&&!Array.isArray(a)&&!("min" in a)&&b&&typeof b==="object"&&!Array.isArray(b)) v3Merge(b,a);
    else if(Array.isArray(a)&&Array.isArray(b)&&a.every(x=>typeof x==="string")&&b.every(x=>typeof x==="string")){ a.forEach(x=>{ if(!b.some(y=>norm(y)===norm(x))) b.push(x); }); }
    else if(!isBlank(a)) base[k]=JSON.parse(JSON.stringify(a)); });
  return base;
}
function importV3(o){
  const recs=(o.results||[]).filter(r=>r&&(r.fields||r.strain)); if(!recs.length) return "No strain results in that file yet — run it with your AI first";
  let added=0, updated=0, skipped=0;
  recs.forEach(r=>{ const st=/not found|blocked/i.test(String(v3Field(r,"research_status").value||""))&&!v3Val(r,"mother")&&!v3Val(r,"thc_pct"); const s=st?null:v3ToStrain(r); if(!s){ skipped++; return; }
    const ex=findStrainByName(s.identity.name);
    if(ex){ const oldPair=[get(ex,"lineage.mother.name"),get(ex,"lineage.father.name")].filter(Boolean).join(" x ");
      const newPair=[s.lineage.mother.name,s.lineage.father.name].filter(Boolean).join(" x ");
      const keepAlt = oldPair && newPair && norm(oldPair)!==norm(newPair);
      const oldSrc=ex._sources||[]; const tags=ex.user_fields;
      v3Merge(ex, s); ex.user_fields=tags; ex._sources=[...oldSrc.filter(o=>!s._sources.some(n=>n.id===o.id&&n.url&&n.url===o.url)), ...s._sources.filter(n=>n.url||!oldSrc.some(o=>o.id===n.id))];
      if(keepAlt){ ex.lineage.alternate_lineages=(ex.lineage.alternate_lineages||[]); if(!ex.lineage.alternate_lineages.includes("Previous: "+oldPair)) ex.lineage.alternate_lineages.push("Previous: "+oldPair); ex.lineage.status="disputed"; }
      ex.updated=Date.now(); ex._researched=true; updated++; }
    else { s.id=uid("st"); s.source="user"; s.updated=Date.now(); s._researched=true; s.user_fields.tags=["researched"]; S.strains.push(s); added++; } });
  return `Research imported: ${added} new, ${updated} updated${skipped?`, ${skipped} not found`:""}`;
}
function exportICS(p, t){
  const d = new Date(t.date), ds = d.toISOString().slice(0,10).replace(/-/g,""), nx = new Date(d.getTime()+DAY).toISOString().slice(0,10).replace(/-/g,"");
  const ics = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//BlackBoxGrow//EN","BEGIN:VEVENT",`UID:${t.id}@blackboxgrow`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,"").slice(0,15)}Z`,
    `DTSTART;VALUE=DATE:${ds}`,`DTEND;VALUE=DATE:${nx}`,`SUMMARY:${t.label} — ${p.name}`,"DESCRIPTION:BlackBoxGrow countdown",
    "BEGIN:VALARM","TRIGGER:-PT15H","ACTION:DISPLAY","DESCRIPTION:Reminder","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
  download(`${t.label.replace(/\W+/g,"-")}.ics`, ics, "text/calendar"); toast("Open the .ics to add it to your calendar");
}

/* ============================ MODAL ============================ */
let modalAfter = null;
function modal(html, after){
  closeModal(true); modalAfter = after || null;
  const back = el(`<div class="modal-back"><div class="modal glass bracket">${html}</div></div>`);
  back.addEventListener("pointerdown", e => { if(e.target===back) back._down = true; });
  back.addEventListener("click", e => { if(e.target===back && back._down) closeModal(); back._down = false; });
  $$("[data-close]",back).forEach(b => b.onclick = () => closeModal());
  $("#modal-root").appendChild(back); sfx.open(); return back.firstElementChild;
}
function closeModal(silent){ const r = $("#modal-root"); if(!r.children.length) return; r.innerHTML = ""; if(!silent){ sfx.close(); if(modalAfter){ const a = modalAfter; modalAfter = null; a(); } } }
addEventListener("keydown", e => { if(e.key==="Escape") closeModal(); });

/* ============================ URL ACTIONS (voice) ============================ */
function handleURL(){
  const q = new URLSearchParams(location.search); if(q.get("action")!=="log") return;
  const pn = norm(q.get("project")||""); const p = S.projects.find(x => norm(x.name)===pn) || S.projects.find(x=>x.mode==="grow") || S.projects[0];
  history.replaceState(null,"",location.pathname);
  if(!p) return toast("Create a project first");
  const said = (q.get("do")||"").toLowerCase();
  const acts = ACTIONS.filter(a => said.includes(a.split(" ")[0]));
  const note = [q.get("note")||"", acts.length?"":said].filter(Boolean).join(" — ");
  S.route = {view:"project", id:p.id, tab: p.mode==="grow"?"hub":"diary"};
  logActions(p, acts.length?acts:["note"], note);
}

/* ============================ NOTIFICATIONS ============================ */
function checkDue(){
  if(!S.settings.notify || !("Notification" in window) || Notification.permission!=="granted") return;
  S.projects.forEach(p => (p.timers||[]).forEach(t => {
    const s = timerState(t); const key = todayISO();
    const due = (t.kind==="until" && s.value<=0) || (t.kind==="since" && t.every && s.value>=t.every);
    if(due && t.notified!==key){ t.notified = key; save();
      try{ new Notification("BlackBoxGrow", {body: `${p.name}: ${t.label} — ${t.kind==="until"?(s.value===0?"today":Math.abs(s.value)+" days overdue"):s.value+" days since"}`, icon:"icons/icon-192.png"}); }catch(e){} }
  }));
}

/* ============================ TEMPLATE (AI file) ============================ */
const TEMPLATE_FILE = window.BBG_TEMPLATE_FILE || null;
const TEMPLATE = (TEMPLATE_FILE && TEMPLATE_FILE.strain_template) || {
  identity:{name:null,aliases:[],breeder:null,selection_or_cut:null,other_versions:[],seed_types_available:[],generation:null,is_landrace:false,is_clone_only:false,release_year:null},
  lineage:{status:null,mother:{name:null,breeder:null},father:{name:null,breeder:null},alternate_lineages:[],extra_parents:[],landrace_ancestors:[],kannapedia_id:null,confidence:"unknown",sources:[],notes:null},
  chemotype:{type:null,bt_bd_genotype:null,thc_pct:{min:null,max:null,avg:null,confidence:"unknown",sources:[]},cbd_pct:{min:null,max:null,avg:null,confidence:"unknown",sources:[]},cbg_pct:{min:null,max:null,avg:null,confidence:"unknown",sources:[]},thcv_pct:{min:null,max:null,avg:null,confidence:"unknown",sources:[]},thc_cbd_ratio:null,notes:null},
  terpenes:{dominant:[],total_terpenes_pct:{min:null,max:null,confidence:"unknown",sources:[]},aroma:[],flavor:[],notes:null},
  street_profile:{species_mix:{indica:null,sativa:null,ruderalis:null},label:null,leaf_type:null,reported_effects:[],confidence:"unknown",sources:[]},
  growth:{flowering_trigger:null,autoflower_genetics:null,flowering_weeks:{min:null,max:null,confidence:"unknown",sources:[]},seed_to_harvest_days:{min:null,max:null,confidence:"unknown",sources:[]},outdoor_harvest_window:null,height_indoor_cm:{min:null,max:null,confidence:"unknown",sources:[]},height_outdoor_cm:{min:null,max:null,confidence:"unknown",sources:[]},stretch:null,yield_indoor_g_per_m2:{min:null,max:null,confidence:"unknown",sources:[]},yield_outdoor_g_per_plant:{min:null,max:null,confidence:"unknown",sources:[]},difficulty_1to5:null,best_environments:[],climate_notes:null,feeding_notes:null,structure_notes:null},
  resistance:{mold_bud_rot_1to5:null,powdery_mildew_1to5:null,pests_1to5:null,cold_1to5:null,heat_1to5:null,drought_1to5:null,hermaphrodite_risk:null,confidence:"unknown",sources:[],notes:null},
  origin:{geographic_region:null,countries:[],map_point:{lat:null,lon:null},confidence:"unknown",sources:[],notes:null},
  breeding_profile:{stability_1to5:null,known_phenotypes:[],notable_dominant_traits:[],good_parent_for:[],notes:null},
  user_fields:{tags:[],potential_crossing:false,personal_notes:null}
};

/* ============================ HUB v2 (interactive holographic rings) ============================ */
/* watering / feeding suggestions by growing medium (starting points — check the plants) */
const MEDIUM_PLAN = {
  soil: {water:3, feed:6, label:"Soil", note:"Soil: water about every 2–4 days, feed about every 2nd watering."},
  coco: {water:1, feed:1, label:"Coco", note:"Coco: water daily to every 2 days, feed every watering (coco holds little water)."},
  hydro:{water:null, feed:7, label:"Hydro", note:"Hydro / DWC: no watering timer — change the reservoir about every 7–10 days."}
};
const medPlan = p => MEDIUM_PLAN[(p&&p.medium)||"soil"] || MEDIUM_PLAN.soil;
const LIFT_TIP = "Tip: the calendar is a starting point. Water when the pot feels about half its wet weight (lift test) or the top 1–2 in (3–5 cm) of soil is dry.";
function waterHint(p, t){ // late-flower suggestion (never changes the timer by itself)
  if(!t || t.action!=="watered" || !t.every || p.stage!=="flower") return "";
  const sd = p.stageDates && p.stageDates.flower ? daysBetween(p.stageDates.flower, new Date()) : 0;
  if(sd < 28) return ""; const sug = Math.max(1, t.every-1);
  return sug < t.every ? `Late flower: plants drink more now — consider every ${sug} day${sug>1?"s":""} (✎ Edit to change).` : "";
}
function defaultGrowTimers(p){
  const mp = medPlan(p), start = new Date(p.started).getTime(), out = [];
  if(mp.water) out.push({id:uid("tm"), label:"Watered", kind:"until", action:"watered", created:p.started, date:new Date(start+mp.water*DAY).toISOString(), every:mp.water});
  out.push({id:uid("tm"), label:p.medium==="hydro"?"Reservoir / fed":"Fed", kind:"until", action:"fed", created:p.started, date:new Date(start+mp.feed*DAY).toISOString(), every:mp.feed});
  return out;
}
const WATER_COL = "#3aa8e0", FEED_COL = "#c98420", OTHER_COLS = ["#26b07a","#a964e8","#e8557a"];
function timerColor(t, i, list){ // steady colors: watered always blue, fed always orange
  const a = (t.action||t.label||"").toLowerCase();
  if(a==="watered" || (!t.action && /water/.test(a))) return WATER_COL;
  if(a==="fed" || (!t.action && /\bfe[de]/.test(a))) return FEED_COL;
  const others = (list||[]).filter(x => { const b=(x.action||x.label||"").toLowerCase(); return !(b==="watered"||b==="fed"||(!x.action&&(/water/.test(b)||/\bfe[de]/.test(b)))); });
  const k = Math.max(0, others.indexOf(t)); return OTHER_COLS[k % OTHER_COLS.length];
}
const SERIES = ["#3aa8e0","#c98420","#26b07a","#a964e8","#e8557a"]; // validated categorical order (dark surface)
function actionColor(p, action){ const ts = (p && p.timers) || []; const i = ts.findIndex(t => t.action===action || (!t.action && (t.label||"").toLowerCase()===action)); return i<0 ? null : timerColor(ts[i], i, ts); }
const chipStyle = c => c ? `style="border-color:${c};color:${c};box-shadow:0 0 8px ${c}40"` : "";
function stagesFor(p){ return p.mode==="breed"?["planning","pollinating","seeding","harvested","stored"]:STAGES; }
function renderHub(body, p){
  const timers = p.timers || [];
  const stages = stagesFor(p);
  const w = el(`<div class="hub2">
    <div class="hub-col">
      <div class="glass card"><div class="spread"><div class="h-label">Timers</div><button class="btn sm primary" id="t-add">＋ Timer</button></div>
        <div class="list" id="t-list" style="margin-top:10px"></div></div>
      <div class="glass card" id="hub-next"></div>
    </div>
    <div class="glass bracket hub-core" id="hub-core">
      <div class="hub-core-top"><span class="h-label">${p.mode==="breed"?"Breeding":"Grow"} core</span><button class="icon-btn" id="hub-help" title="How the Hub works">?</button></div>
      <div class="hub-svg-wrap" id="hub-svgwrap"></div>
      <div class="hub-meters" id="hub-meters"></div>
      <div class="hub-legend" id="hub-legend"></div>
    </div>
    <div class="hub-col" id="hub-right"></div>
  </div>`);
  body.appendChild(w);

  // ----- left: timers list
  const tl = $("#t-list", w);
  if(!timers.length) tl.appendChild(el(`<div class="muted small">No timers yet. Add "days since" counters (watered, fed…) or "days until" countdowns (flip, harvest…).</div>`));
  timers.forEach((t,i) => {
    const s = timerState(t), col = s.over ? "var(--bad)" : timerColor(t, i, timers);
    const row = el(`<div class="timer" style="cursor:pointer"><span class="dot" style="color:${col};background:${col}"></span><div class="n" style="color:${col}">${Math.abs(s.value)}</div>
      <div style="flex:1;min-width:0"><div style="font-weight:600">${esc(t.label)}</div><div class="tiny muted mono">${s.unit.toUpperCase()}${s.text?" · "+esc(s.text):""}</div></div>
      ${t.kind==="since"||t.action?`<button class="btn sm" data-done>✓</button>`:`<button class="btn sm" data-ics title="Add to calendar">📅</button>`}</div>`);
    row.onclick = ev => { if(ev.target.closest("button")) return; openTimerPop(t, i); };
    const d = $("[data-done]",row); if(d) d.onclick = () => logActions(p,[t.action||t.label.toLowerCase()],"",t);
    const ic = $("[data-ics]",row); if(ic) ic.onclick = () => exportICS(p,t);
    tl.appendChild(row);
  });
  $("#t-add",w).onclick = () => openTimer(p,null);

  // ----- left: next up
  const next = timers.map((t,i)=>({t,i,s:timerState(t)})).sort((a,b)=> {
    const ra = a.t.kind==="until" ? a.s.value : (a.t.every ? a.t.every - a.s.value : 99), rb = b.t.kind==="until" ? b.s.value : (b.t.every ? b.t.every - b.s.value : 99); return ra-rb; })[0];
  $("#hub-next",w).innerHTML = `<div class="h-label">Next up</div>` + (next ? `<div style="margin-top:8px;font-size:18px;font-weight:600">${esc(next.t.label)}</div>
    <div class="mono small" style="color:${next.s.over?"var(--bad)":"var(--accent)"};margin-top:2px">${next.t.kind==="until" ? (next.s.value>0?`in ${next.s.value} days`:next.s.value===0?"TODAY":`${-next.s.value} days overdue`) : (next.t.every ? (next.s.value>next.t.every?`overdue by ${next.s.value-next.t.every} day(s)`:next.s.value===next.t.every?"due TODAY":`due in ${next.t.every-next.s.value} day(s)`) : `${next.s.value} days since`)}</div>` : `<div class="small muted" style="margin-top:6px">Nothing scheduled.</div>`);

  // ----- right: mini HUD charts from diary
  const right = $("#hub-right", w);
  const ents = (p.entries||[]).slice().sort((a,b)=>new Date(a.date)-new Date(b.date));
  const mini = (key, label, unit, conv) => {
    const byDay = new Map(); ents.filter(e=>e[key]!=null).forEach(e => { const d = daysBetween(p.started,e.date); const v = +(conv?conv(e[key]):e[key]); const o = byDay.get(d)||{s:0,n:0}; o.s+=v; o.n++; byDay.set(d,o); });
    const pts = [...byDay.entries()].sort((a,b)=>a[0]-b[0]).map(([d,o])=>({x:d, y:+(o.s/o.n).toFixed(2)}));
    const c = el(`<div class="glass card mini"><div class="spread"><div class="h-label">${label}</div><span class="mono small accent">${pts.length?pts[pts.length-1].y+unit:"—"}</span></div><div class="mini-plot"></div></div>`);
    const host = $(".mini-plot",c);
    if(pts.length<2) host.innerHTML = `<div class="tiny muted" style="padding:14px 0">Log ${2-pts.length} more ${label.toLowerCase()} reading${pts.length?"":"s"} in the Diary to see a trend.</div>`;
    else { const xs=pts.map(p=>p.x), ys=pts.map(p=>p.y), x0=Math.min(...xs), x1=Math.max(...xs)||1, y0=Math.min(...ys), y1=Math.max(...ys);
      const X = x => 4 + (x1===x0?0.5:(x-x0)/(x1-x0))*232, Y = y => 50 - (y1===y0?.5:(y-y0)/(y1-y0))*42;
      const d = pts.map((q,i)=>(i?"L":"M")+X(q.x).toFixed(1)+" "+Y(q.y).toFixed(1)).join(" ");
      host.innerHTML = `<svg viewBox="0 0 240 56" preserveAspectRatio="none" style="width:100%;height:56px"><path d="${d} L${X(pts[pts.length-1].x)} 56 L${X(pts[0].x)} 56Z" fill="rgba(var(--accent-rgb),.12)"/><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
        <div class="spread tiny mono muted"><span>D${x0}</span><span>min ${y0} · max ${y1}</span><span>D${x1}</span></div>`; }
    right.appendChild(c);
  };
  mini("height","Height"," "+uLen(), cmTo); mini("ph","pH",""); mini("ec","EC",""); mini("temp","Temperature",uTemp(), cTo); mini("rh","Humidity","%");
  const last = ents[ents.length-1];
  right.appendChild(el(`<div class="glass card"><div class="h-label">Last entry</div>${last?`<div class="small" style="margin-top:6px">${fmtDate(last.date)} · <span class="accent">${esc(last.stage||"")}</span></div><div class="tiny muted" style="margin-top:4px">${esc((last.actions||[]).join(", ")||"no actions")}${last.note?" — "+esc(last.note.slice(0,80)):""}</div>`:`<div class="small muted" style="margin-top:6px">No entries yet.</div>`}</div>`));

  // ----- core rings
  const wrap = $("#hub-svgwrap", w), core = $("#hub-core", w);
  const W = 600, C = 300, day = Math.max(0, daysBetween(p.started, new Date()));
  const si = Math.max(0, stages.indexOf(p.stage));
  const stageDay = p.stageDates && p.stageDates[p.stage] ? Math.max(0, daysBetween(p.stageDates[p.stage], new Date())) : null;
  const shown = timers.slice(0,5);
  let svg = `<svg viewBox="0 0 ${W} ${W}" class="hub-svg" xmlns="http://www.w3.org/2000/svg">
   <defs><filter id="hglow"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
   <radialGradient id="hcore" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="rgba(var(--accent-rgb),.28)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></radialGradient></defs>
   <g class="holo">
     <ellipse cx="${C}" cy="${C}" rx="292" ry="292" class="holo-orbit" />
   </g>`;
  svg += yearDialSVG(C, timers);
  // stage ring (interactive)
  const n = stages.length, gap = .025, SR = 255;
  stages.forEach((s,i) => { const a0 = i/n*Math.PI*2 - Math.PI/2 + gap, a1 = (i+1)/n*Math.PI*2 - Math.PI/2 - gap, on = i<=si;
    svg += `<g class="hseg ${i===si?"cur":""}" data-stage="${s}">
      <path d="${arcD(C,C,SR,a0,a1)}" fill="none" stroke="transparent" stroke-width="34"/>
      <path d="${arcD(C,C,SR,a0,a1)}" fill="none" stroke="${on?"var(--accent)":"var(--line)"}" stroke-width="${i===si?8:on?5:4}" stroke-linecap="round" ${on?'filter="url(#hglow)"':""} class="hseg-arc"/>`;
    const am = (a0+a1)/2, tr = 275, bottom = Math.sin(am) > 0.2, pa0 = bottom?a1:a0, pa1 = bottom?a0:a1;
    svg += `<path id="hsp${i}" d="M${C+tr*Math.cos(pa0)} ${C+tr*Math.sin(pa0)} A${tr} ${tr} 0 0 ${bottom?0:1} ${C+tr*Math.cos(pa1)} ${C+tr*Math.sin(pa1)}" fill="none"/>
      <text fill="${i===si?"var(--accent2)":"var(--dim)"}" font-size="11" font-family="var(--mono)" letter-spacing="2" dominant-baseline="middle" style="pointer-events:none"><textPath href="#hsp${i}" startOffset="50%" text-anchor="middle">${s.toUpperCase()}</textPath></text></g>`; });
  // timer rings (interactive)
  shown.forEach((t,i) => { const r = 200 - i*27, s = timerState(t), f = clamp(s.frac,0,1), col = s.over?"var(--bad)":timerColor(t, i, timers);
    svg += `<g class="htimer ${s.over?"over":""}" data-t="${i}">
      <circle cx="${C}" cy="${C}" r="${r}" fill="none" stroke="transparent" stroke-width="24"/>
      <circle cx="${C}" cy="${C}" r="${r}" fill="none" stroke="${col}" stroke-opacity=".22" stroke-width="12"/>
      <circle cx="${C}" cy="${C-r}" r="4" fill="${col}"/>
      ${f>0?`<path d="${arcD(C,C,r,-Math.PI/2,-Math.PI/2+Math.max(.02,f)*Math.PI*2*.9999)}" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round" filter="url(#hglow)" class="htimer-arc"/>`:""}
      <text x="${C-10}" y="${C-r}" text-anchor="end" dominant-baseline="middle" fill="var(--text)" font-size="10.5" font-family="var(--mono)" letter-spacing="1" style="pointer-events:none;paint-order:stroke" stroke="var(--surface)" stroke-width="3">${esc(t.label.toUpperCase())} · ${Math.abs(s.value)}D</text></g>`; });
  const cr = Math.max(56, 200 - shown.length*27 - 12);
  const WI = warpInfo(p);
  svg += `<g class="hcore-btn" id="hcore-btn"><circle cx="${C}" cy="${C}" r="${cr}" fill="url(#hcore)" stroke="var(--accent)" stroke-opacity=".45"/>
     <circle cx="${C}" cy="${C}" r="${cr-8}" fill="var(--surface)" fill-opacity=".5" stroke="var(--accent)" stroke-opacity=".15" stroke-dasharray="2 6"/>
     ${heptaSVG(C, cr-16, WI.weekday)}
     <text x="${C}" y="${C-cr*0.42}" text-anchor="middle" fill="var(--dim)" font-size="11" font-family="var(--mono)" letter-spacing="3">DAY</text>
     <text x="${C}" y="${C+cr*0.18}" text-anchor="middle" fill="var(--accent)" font-size="${Math.min(56,cr*0.75)}" font-family="var(--mono)" filter="url(#hglow)">${day}</text>
     <text x="${C}" y="${C+cr*0.5}" text-anchor="middle" fill="var(--dim)" font-size="10" font-family="var(--mono)" letter-spacing="2">${(p.stage||"").toUpperCase()}${stageDay!=null?" · D"+stageDay:""}</text>
     <text x="${C}" y="${C+cr*0.72}" text-anchor="middle" fill="var(--accent2)" font-size="9" font-family="var(--mono)" letter-spacing="2" opacity=".8">TAP TO LOG</text></g>
     </svg>`;
  wrap.innerHTML = svg;
  $("#hub-meters",w).innerHTML = metersHTML(p, WI);
  $("#hub-legend",w).innerHTML = shown.length ? shown.map((t,i)=>{ const s = timerState(t), col = s.over?"var(--bad)":timerColor(t, i, timers); return `<span class="lg"><span class="dot" style="color:${col};background:${col}"></span>${esc(t.label)}</span>`; }).join("") + (timers.length>5?`<span class="tiny muted">+${timers.length-5} more in list</span>`:"") : `<span class="tiny muted">Add a timer to see rings</span>`;

  // ----- interactions
  const pop = (html, cls) => { const old = $(".hub-pop", core); old && old.remove(); const d = el(`<div class="glass bracket hub-pop ${cls||""}">${html}</div>`); core.appendChild(d); sfx.open(); return d; };
  function openTimerPop(t, i){
    const s = timerState(t), col = s.over?"var(--bad)":timerColor(t, i, timers);
    const d = pop(`<div class="spread"><div class="h-label" style="color:${col}">● ${t.kind==="since"?"Days since":"Countdown"}</div><button class="icon-btn" data-x style="width:28px;height:28px;font-size:12px">✕</button></div>
      <div style="font-size:20px;font-weight:600;margin-top:4px">${esc(t.label)}</div>
      <div class="mono" style="font-size:34px;color:${col};line-height:1.2">${Math.abs(s.value)}<span class="small muted"> ${s.unit}</span></div>
      <div class="tiny muted">${t.kind==="since" ? (t.every?`Target: every ${t.every} days`:"No target set") : esc(fmtDate(t.date))}</div>
      ${s.over?`<div class="tiny" style="color:var(--bad);margin-top:4px">${t.kind==="since"?`Overdue — no “${esc(t.action||t.label)}” logged in ${s.value} days (target ${t.every}).`:`${Math.abs(s.value)} days past the target date.${t.action||t.every?" Logging “"+esc(t.action||t.label)+"” rolls it forward.":""}`}</div>`:""}
      ${waterHint(p,t)?`<div class="tiny" style="color:var(--warn);margin-top:4px">${esc(waterHint(p,t))}</div>`:""}
      ${t.action==="watered"?`<div class="tiny muted" style="margin-top:4px">${esc(LIFT_TIP)}</div>`:""}
      ${!t.action?`<div class="tiny muted" style="margin-top:4px">Not linked to an action — ✎ Edit and pick one so logging resets it.</div>`:""}
      <div class="row" style="margin-top:12px">${t.kind==="since"||t.action||t.every?`<button class="btn primary" data-done>✓ Done now</button>`:""}${t.kind==="until"?`<button class="btn" data-ics>📅 Add to calendar</button>`:""}<button class="btn ghost" data-edit>✎ Edit</button></div>`);
    $("[data-x]",d).onclick = () => d.remove();
    const dn = $("[data-done]",d); if(dn) dn.onclick = () => logActions(p,[t.action||t.label.toLowerCase()],"",t);
    const ic = $("[data-ics]",d); if(ic) ic.onclick = () => exportICS(p,t);
    $("[data-edit]",d).onclick = () => openTimer(p,t);
  }
  $$(".htimer", wrap).forEach(g => {
    g.onclick = e => { e.stopPropagation(); openTimerPop(shown[+g.dataset.t], +g.dataset.t); };
    g.onmouseenter = () => { g.classList.add("hover"); sfx.hover(); }; g.onmouseleave = () => g.classList.remove("hover");
  });
  $$(".hseg", wrap).forEach(g => {
    g.onmouseenter = () => { g.classList.add("hover"); sfx.hover(); }; g.onmouseleave = () => g.classList.remove("hover");
    g.onclick = e => { e.stopPropagation(); const s = g.dataset.stage; if(s===p.stage) return toast("Already in " + s);
      const d = pop(`<div class="h-label">Change stage</div><div style="font-size:18px;margin:6px 0">Move to <b class="accent">${s.toUpperCase()}</b>?</div>
        <div class="tiny muted">Day ${day} of the project. The stage's start date is recorded for comparisons.</div>
        <div class="row" style="margin-top:12px"><button class="btn primary" data-y>Move</button><button class="btn ghost" data-n>Cancel</button></div>`);
      $("[data-n]",d).onclick = () => d.remove();
      $("[data-y]",d).onclick = () => { p.stage = s; p.stageDates = p.stageDates||{}; p.stageDates[s] = p.stageDates[s] || new Date().toISOString(); p.updated = Date.now(); save(); sfx.ok(); toast("Stage → "+s); render(); }; };
  });
  // radial quick log
  $("#hcore-btn", wrap).onclick = e => { e.stopPropagation();
    const old = $(".hub-radial", core); if(old){ old.remove(); return; }
    const sel = new Set();
    const R = el(`<div class="hub-radial"></div>`);
    const N = ACTIONS.length;
    ACTIONS.forEach((a,i) => { const ang = i/N*Math.PI*2 - Math.PI/2, rx = 50 + Math.cos(ang)*34, ry = 50 + Math.sin(ang)*34;
      const ac = actionColor(p,a); const b = el(`<button class="chip rad-chip" style="left:${rx}%;top:${ry}%;${ac?`border-color:${ac};color:${ac}`:""}">${ac?"● ":""}${a}</button>`);
      b.onclick = ev => { ev.stopPropagation(); b.classList.toggle("on"); sfx.toggle(b.classList.contains("on")); b.classList.contains("on")?sel.add(a):sel.delete(a); go.textContent = sel.size?`LOG ${sel.size}`:"LOG"; };
      R.appendChild(b); });
    const go = el(`<button class="rad-go">LOG</button>`);
    go.onclick = ev => { ev.stopPropagation(); if(!sel.size){ sfx.warn(); return toast("Tap the actions you did"); } logActions(p,[...sel],""); };
    const full = el(`<button class="btn sm rad-full">Full entry…</button>`); full.onclick = ev => { ev.stopPropagation(); openEntry(p,null); };
    const x = el(`<button class="icon-btn rad-x">✕</button>`); x.onclick = ev => { ev.stopPropagation(); R.remove(); sfx.close(); };
    R.append(go, full, x); $(".hub-svg-wrap", core).appendChild(R); sfx.open();
  };
  // meters (week of grow, stage)
  $$("[data-meter]", w).forEach(g => { g.onclick = e => { e.stopPropagation(); const k = g.dataset.meter, wi = WI[k];
      const names = {weeks:"Grow weeks", stage:"Stage progress"}, desc = {weeks:"Fills slowly through the whole planned grow, one tick per week. The marker at the end is the planned harvest.", stage:"Each block is a stage, sized by its planned length. Finished stages are solid; the current one fills day by day and resets when you change stage."};
      const pct = Math.round(clamp(wi.frac,0,1)*100);
      const d = pop(`<div class="h-label">${names[k]}</div><div style="font-size:17px;font-weight:600;margin-top:6px">${esc(wi.label)}</div>
        <div class="bar" style="margin:10px 0"><i style="width:${pct}%"></i></div><div class="tiny muted">${desc[k]}<br>Plan from: ${esc(WI.plan.src)} — seedling ${WI.plan.seedW} wk · veg ${WI.plan.vegW} wk · flower ${WI.plan.flowerW} wk.</div>
        <div class="row" style="margin-top:12px"><button class="btn sm" data-plan>⚙ Edit plan</button><button class="btn sm ghost" data-x>Close</button></div>`);
      $("[data-x]",d).onclick = () => d.remove(); $("[data-plan]",d).onclick = () => openPlan(p); }; });
  // pillars card (left column)
  $("#hub-next",w).after(pillarCard(p, x => { const d = pop(`<div class="h-label">${esc(x.label)} pillar</div><div class="stat" style="margin:6px 0">${x.pct==null?"—":x.pct+"%"}</div><div class="tiny muted">${esc(x.hint)}${x.n?` · based on ${x.n} ${x.label==="Care"?"timers":"readings"}`:""}</div>
      ${x.bad.length?`<div class="h-label" style="margin-top:10px;color:var(--bad)">Off target</div><ul class="ref-ul">${x.bad.slice(0,8).map(b=>`<li>${esc(b)}</li>`).join("")}</ul>`:x.pct==null?`<div class="small" style="margin-top:8px">${x.label==="Care"?"Add a \"days since\" timer with a target (e.g. water every 2 days).":"Log readings in the Diary to score this."}</div>`:`<div class="small" style="margin-top:8px;color:var(--good)">All on target 👍</div>`}
      <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn sm ghost" data-x>Close</button></div>`); $("[data-x]",d).onclick = () => d.remove(); }));
  // help
  const help = () => { const d = pop(`<div class="h-label">How the Hub works</div>
    <div class="small" style="line-height:1.7;margin-top:8px">
    <b class="accent">Center</b> — day of the project + current stage. <b>Tap it</b> to quick-log what you did (watered, fed…).<br>
    <b class="accent">Outer ring</b> — stages. <b>Tap a stage</b> to move the project to it.<br>
    <b class="accent">Colored rings</b> — your timers, filling as days pass. <b>Tap a ring</b> for details and <b>✓ Done</b>. <span style="color:var(--bad)">Red pulsing</span> = overdue.<br>
    <b>Days since</b> timers count up and reset when you log their action. <b>Countdowns</b> count down to a date (📅 adds it to your calendar). Watered and Fed are countdowns: logging them sets the next one "every" days ahead. Watered is always blue, Fed always orange.<br>
    <b class="accent">Week shape</b> — the 7-sided shape behind the day number. Sunday is the top piece (12 o'clock), going clockwise; each day lights one more piece and today glows brightest.<br>
    <b class="accent">Year dial</b> — the outer ring of ticks. The 12 long ticks are months (January at the top); the current month pulses and past months stay lit. The short ticks after each month are ≈3 days each and fill in as the month goes on.
    Your next <span style="color:#3aa8e0">watering</span> / <span style="color:#c98420">feeding</span> glows on its tick, the one after that glows dimmer; <span style="color:var(--bad)">red pulsing</span> = overdue.<br>
    <b class="accent">Meters</b> (under the hub) — <b>Grow weeks</b> fills slowly across the whole planned grow; <b>Stage</b> shows each stage as a block, filling day by day. Tap either for details.<br>
    <b class="accent">Pillars</b> — Climate, Feeding and Care scores from your diary and timers.<br>
    <b class="accent">Side panels</b> — your timers list, what's next, and live mini-charts from your diary.</div>
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn sm primary" data-ok>Got it</button></div>`, "wide");
    $("[data-ok]",d).onclick = () => { d.remove(); S.settings.hubHintSeen = true; save(); sfx.ok(); }; };
  $("#hub-help",w).onclick = help;
  if(!S.settings.hubHintSeen) setTimeout(help, 300);
}
function openPlan(p){
  const pl = growPlan(p);
  const m = modal(`<h2>Grow plan</h2><div class="small muted">Sets how long each stage should take. Used by the warps on the Hub. A countdown named "Harvest" overrides the total length.</div>
    <div class="form-grid" style="margin-top:12px">
      <label class="f">Seedling (weeks)<input type="number" min="0" id="pl-s" value="${pl.seedW}"></label>
      <label class="f">Veg (weeks)<input type="number" min="0" id="pl-v" value="${pl.vegW}"></label>
      <label class="f">Flower (weeks)<input type="number" min="1" id="pl-f" value="${(p.plan&&p.plan.flowerWeeks)||""}" placeholder="${pl.flowerW} (${esc(pl.src)})"></label></div>
    <div class="modal-actions"><button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="pl-ok">Save</button></div>`);
  $("#pl-ok",m).onclick = () => { p.plan = {seedlingWeeks:num($("#pl-s",m).value)??2, vegWeeks:num($("#pl-v",m).value)??4, flowerWeeks:num($("#pl-f",m).value)}; save(); closeModal(); sfx.ok(); render(); };
}
function arcD(cx,cy,r,a0,a1){ const x0=cx+r*Math.cos(a0), y0=cy+r*Math.sin(a0), x1=cx+r*Math.cos(a1), y1=cy+r*Math.sin(a1), large = (a1-a0) > Math.PI ? 1:0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; }

/* ============================ SHARED STRAIN FILTERS ============================ */
function netDefaults(p){ return Object.assign({trait:"species", size:"offspring", dom:{"indica-dom":1,"sativa-dom":1,hybrid:1,ruderalis:1,none:1}, chemo:{I:1,II:1,III:1,IV:1,none:1}, trig:{photoperiod:1,autoflower:1,fast_version:1,none:1}, thcMin:0, src:p.includeLibrary?"all":"user", pcOnly:false, ghosts:true, labels:true}, p.netFilters||{}); }
function strainVisible(s, f){
  if(f.src!=="all" && s.source!==f.src) return false;
  if(f.pcOnly && !get(s,"user_fields.potential_crossing")) return false;
  if(!f.dom[dominance(s)||"none"]) return false;
  if(!f.chemo[get(s,"chemotype.type")||"none"]) return false;
  const trg = get(s,"growth.flowering_trigger"); if(!f.trig[trg==="fast_version"?"photoperiod":(trg||"none")]) return false; // fast versions are quick photoperiods
  if(f.thcMin>0){ const t = get(s,"chemotype.thc_pct")||{}; const v = t.avg??t.max??t.min; if(v==null || v < f.thcMin) return false; }
  return true;
}
const midR = o => !o ? null : (o.avg!=null ? o.avg : (o.min!=null && o.max!=null ? (o.min+o.max)/2 : (o.min ?? o.max ?? null)));
function offspringCounts(){ const m = new Map(); S.strains.forEach(s => [get(s,"lineage.mother.name"),get(s,"lineage.father.name"),...(get(s,"lineage.extra_parents")||[])].filter(Boolean).forEach(pn => { const k = norm(pn); m.set(k,(m.get(k)||0)+1); })); return m; }
let _kids = null;
const NUMF = [
  ["thc","THC %", s=>midR(get(s,"chemotype.thc_pct")), 30],
  ["cbd","CBD %", s=>midR(get(s,"chemotype.cbd_pct")), 20],
  ["flower","Flowering (weeks)", s=>midR(get(s,"growth.flowering_weeks")), 16],
  ["height","Height indoor (cm)", s=>midR(get(s,"growth.height_indoor_cm")), 250],
  ["yield","Yield indoor (g/m²)", s=>midR(get(s,"growth.yield_indoor_g_per_m2")), 700],
  ["yieldo","Yield outdoor (g/plant)", s=>midR(get(s,"growth.yield_outdoor_g_per_plant")), 1500],
  ["mold","Mold resistance (1–5)", s=>get(s,"resistance.mold_bud_rot_1to5"), 5],
  ["stab","Stability (1–5)", s=>get(s,"breeding_profile.stability_1to5"), 5],
  ["indica","Indica %", s=>get(s,"street_profile.species_mix.indica"), 100],
  ["sativa","Sativa %", s=>get(s,"street_profile.species_mix.sativa"), 100],
  ["kids","Offspring (count)", s=>(_kids||(_kids=offspringCounts())).get(norm(sName(s)))||0, 10]
];
const nf = k => NUMF.find(x=>x[0]===k);

/* ============================ GRAPH HELPERS ============================ */
function gTip(host){ let t = $(".gtip", host); if(!t){ t = el(`<div class="gtip glass"></div>`); host.appendChild(t); } return t; }
function showTip(host, html, x, y){ const t = gTip(host); t.innerHTML = html; t.style.display = "block"; const r = host.getBoundingClientRect();
  t.style.left = clamp(x+14, 4, r.width - t.offsetWidth - 4) + "px"; t.style.top = clamp(y-10, 4, r.height - t.offsetHeight - 4) + "px"; }
function hideTip(host){ const t = $(".gtip", host); if(t) t.style.display = "none"; }
function legendHTML(items){ return `<div class="g-legend">${items.map(([n,c])=>`<span class="lg"><span class="dot" style="color:${c};background:${c}"></span>${esc(n)}</span>`).join("")}</div>`; }
function niceTicks(lo, hi, n=5){ if(lo===hi){ lo-=1; hi+=1; } const span = hi-lo, step0 = span/n, mag = Math.pow(10,Math.floor(Math.log10(step0))), r = step0/mag;
  const step = (r<1.5?1:r<3?2:r<7?5:10)*mag, a = Math.floor(lo/step)*step, b = Math.ceil(hi/step)*step, out=[]; for(let v=a; v<=b+step/2; v+=step) out.push(+v.toFixed(6)); return out; }
/* line chart with crosshair tooltip. series: [{name,color,pts:[{x,y}], bars?:bool}] */
function lineChart(host, {series, xLabel, yLabel, xFmt=v=>v, yFmt=v=>v, height=300, area=false}){
  const W = 800, H = height, m = {l:56, r:16, t:14, b:38};
  const all = series.flatMap(s=>s.pts); if(!all.length){ host.innerHTML = `<div class="empty small">No data yet.</div>`; return; }
  const xs = all.map(p=>p.x), ys = all.map(p=>p.y);
  const hasBars = series.some(s=>s.bars); const xt = niceTicks(Math.min(...xs), Math.max(...xs)), yt = niceTicks(hasBars?0:Math.min(...ys), Math.max(...ys));
  const yLo = yt[0];
  const X = v => m.l + (v-xt[0])/((xt[xt.length-1]-xt[0])||1)*(W-m.l-m.r), Y = v => H-m.b - (v-yLo)/((yt[yt.length-1]-yLo)||1)*(H-m.t-m.b);
  let g = `<svg viewBox="0 0 ${W} ${H}" class="g-svg">`;
  yt.forEach(v => g += `<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" class="g-grid"/><text x="${m.l-8}" y="${Y(v)}" class="g-ax" text-anchor="end" dominant-baseline="middle">${yFmt(v)}</text>`);
  xt.forEach(v => g += `<text x="${X(v)}" y="${H-m.b+18}" class="g-ax" text-anchor="middle">${xFmt(v)}</text>`);
  g += `<text x="${(W+m.l)/2}" y="${H-4}" class="g-axl" text-anchor="middle">${esc(xLabel||"")}</text><text x="12" y="${(H-m.b+m.t)/2}" class="g-axl" text-anchor="middle" transform="rotate(-90 12 ${(H-m.b+m.t)/2})">${esc(yLabel||"")}</text>`;
  series.forEach(s => { const pts = s.pts.slice().sort((a,b)=>a.x-b.x);
    if(s.bars){ const bw = Math.max(4, Math.min(26, (W-m.l-m.r)/Math.max(8,pts.length*1.6))); pts.forEach(p => { const y0 = Y(0), y1 = Y(p.y); g += `<path d="M${X(p.x)-bw/2} ${y0} V${y1+4} q0 -4 4 -4 h${bw-8} q4 0 4 4 V${y0}Z" fill="${s.color}" opacity=".85"/>`; }); return; }
    const d = pts.map((p,i)=>(i?"L":"M")+X(p.x).toFixed(1)+" "+Y(p.y).toFixed(1)).join(" ");
    if(area && pts.length>1) g += `<path d="${d} L${X(pts[pts.length-1].x)} ${H-m.b} L${X(pts[0].x)} ${H-m.b}Z" fill="${s.color}" opacity=".12"/>`;
    g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" style="filter:drop-shadow(0 0 4px ${s.color})"/>`;
    pts.forEach(p => g += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="4" fill="${s.color}" stroke="var(--surface)" stroke-width="2"/>`); });
  g += `<line class="g-cross" x1="0" x2="0" y1="${m.t}" y2="${H-m.b}" style="display:none"/><rect x="${m.l}" y="${m.t}" width="${W-m.l-m.r}" height="${H-m.t-m.b}" fill="transparent" class="g-hit"/></svg>`;
  host.innerHTML = (series.length>1?legendHTML(series.map(s=>[s.name,s.color])):"") + `<div class="g-plot">${g}</div>`;
  const plot = $(".g-plot",host), svgEl = $("svg",plot), cross = $(".g-cross",plot);
  const onMove = e => { const r = svgEl.getBoundingClientRect(), sx = (e.clientX-r.left)/r.width*W;
    const xv = xt[0] + (sx-m.l)/(W-m.l-m.r)*(xt[xt.length-1]-xt[0]);
    let best = null; series.forEach(s => s.pts.forEach(p => { const d = Math.abs(p.x-xv); if(!best || d<best.d) best = {d, x:p.x}; }));
    if(!best) return; cross.style.display = ""; cross.setAttribute("x1",X(best.x)); cross.setAttribute("x2",X(best.x));
    const rows = series.map(s => { const p = s.pts.find(q=>q.x===best.x); return p?`<div><span class="dot" style="display:inline-block;color:${s.color};background:${s.color};width:8px;height:8px"></span> ${esc(s.name)}: <b>${yFmt(p.y)}</b></div>`:""; }).join("");
    showTip(plot, `<div class="tiny mono muted">${esc(xLabel||"")} ${xFmt(best.x)}</div>${rows}`, e.clientX-plot.getBoundingClientRect().left, e.clientY-plot.getBoundingClientRect().top); };
  const hit = $(".g-hit",plot); hit.addEventListener("pointermove", onMove); hit.addEventListener("pointerdown", onMove);
  hit.addEventListener("pointerleave", e => { if(e.pointerType==="mouse"){ cross.style.display = "none"; hideTip(plot); } });
}

/* ============================ GRAPHS TAB ============================ */
const GRAPHS = [
  ["radar","Trait radar","strain"],["triangle","Triangle","strain"],["scatter","Scatter","strain"],["map","Origin map","strain"],["terps","Terpene wheel","strain"],["aroma","Aroma wheel","strain"],["effects","Effects wheel","strain"],["difficulty","Difficulty","strain"],["terrain","Particle terrain","strain"],
  ["growth","Growth curve","grow"],["feed","Feed & water","grow"],["climate","Climate","grow"],["timeline","Timeline","grow"],["compare","Grow vs grow","grow"]
];
let GRAPH_RAF = null;
function stopGraphs(){ if(GRAPH_RAF){ cancelAnimationFrame(GRAPH_RAF); GRAPH_RAF = null; } }
function renderGraphs(body, p){
  stopGraphs(); _kids = null;
  const cur = p.graphSel || (p.mode==="grow" && (p.entries||[]).length ? "growth" : "radar");
  const w = el(`<div>
    <div class="glass card g-picker">
      <div class="row"><span class="h-label" style="min-width:64px">Strains</span><div class="chips">${GRAPHS.filter(g=>g[2]==="strain").map(([k,l])=>`<span class="chip ${k===cur?"on":""}" data-g="${k}">${l}</span>`).join("")}</div></div>
      <div class="row" style="margin-top:8px"><span class="h-label" style="min-width:64px">Grow</span><div class="chips">${GRAPHS.filter(g=>g[2]==="grow").map(([k,l])=>`<span class="chip ${k===cur?"on":""}" data-g="${k}">${l}</span>`).join("")}</div></div>
    </div>
    <div class="glass bracket card g-stage" id="g-stage"></div></div>`);
  body.appendChild(w);
  $$("[data-g]",w).forEach(c => c.onclick = () => { p.graphSel = c.dataset.g; save(); $$("[data-g]",w).forEach(x=>x.classList.toggle("on", x===c)); draw(); });
  const stage = $("#g-stage",w);
  function draw(){ stopGraphs(); stage.innerHTML = ""; const k = p.graphSel || cur; const f = netDefaults(p);
    const strains = S.strains.filter(s => strainVisible(s,f));
    const head = (title, sub) => stage.appendChild(el(`<div class="spread" style="margin-bottom:10px"><div><div class="h-label">${GRAPHS.find(g=>g[0]===k)[2]==="strain"?"Strain graph":"Grow graph"}</div><h3 style="margin-top:3px">${title}</h3>${sub?`<div class="tiny muted" style="margin-top:3px">${sub}</div>`:""}</div>
      ${GRAPHS.find(g=>g[0]===k)[2]==="strain"?`<div class="tiny muted mono" style="text-align:right">${strains.length} STRAINS SHOWN<br>filters from the Network tab apply</div>`:""}</div>`));
    ({radar:gRadar, triangle:gTriangle, scatter:gScatter, map:gMap, terps:gTerps, aroma:gAroma, effects:gEffects, difficulty:gDifficulty, terrain:gTerrain, growth:gGrowth, feed:gFeed, climate:gClimate, timeline:gTimeline, compare:gCompare}[k])(stage, p, strains, head);
  }
  draw();
}
const noData = (host, msg) => host.appendChild(el(`<div class="empty small" style="padding:30px 10px">${msg}</div>`));
const LIB_NOTE = "Most starter-library strains don't have numbers yet — the researched library (Phase 2) fills these in. Strains you add or import with your AI show up right away.";

/* ---------- 1. Trait radar ---------- */
function gRadar(host, p, strains, head){
  head("Trait radar", "Compare up to 4 strains. Each axis is scaled 0 → typical max. Missing values sit at the center and are marked “no data”.");
  const axes = ["thc","cbd","yield","flower","height","mold","stab"].map(nf);
  p.radarSel = (p.radarSel||[]).filter(id => strainById(id));
  if(!p.radarSel.length) p.radarSel = strains.slice().sort((a,b)=>axes.filter(x=>x[2](b)!=null).length - axes.filter(x=>x[2](a)!=null).length).slice(0,3).map(s=>s.id);
  const opts = strains.slice().sort((a,b)=>sName(a).localeCompare(sName(b)));
  const ctl = el(`<div class="row" style="margin-bottom:10px">${[0,1,2,3].map(i=>`<select data-i="${i}" style="width:auto;max-width:200px"><option value="">— strain ${i+1} —</option>${opts.map(s=>`<option value="${s.id}" ${p.radarSel[i]===s.id?"selected":""}>${esc(sName(s))}</option>`).join("")}</select>`).join("")}</div>`);
  host.appendChild(ctl);
  $$("select",ctl).forEach(sel => sel.onchange = () => { p.radarSel[+sel.dataset.i] = sel.value || null; p.radarSel = p.radarSel.filter(Boolean); save(); host.innerHTML=""; gRadar(host,p,strains,head); });
  const chosen = p.radarSel.map(strainById).filter(Boolean);
  if(!chosen.length) return noData(host, "Pick strains above.");
  const W = 560, C = W/2, R = 200, n = axes.length;
  const pt = (i, f) => { const a = i/n*Math.PI*2 - Math.PI/2; return [C + Math.cos(a)*R*f, C + Math.sin(a)*R*f]; };
  let g = `<svg viewBox="0 0 ${W} ${W}" class="g-svg" style="max-width:560px;margin:0 auto;display:block">`;
  [.25,.5,.75,1].forEach(f => g += `<polygon points="${axes.map((_,i)=>pt(i,f).join(",")).join(" ")}" class="g-grid" fill="none"/>`);
  axes.forEach((a,i) => { const [x,y] = pt(i,1), [lx,ly] = pt(i,1.16); g += `<line x1="${C}" y1="${C}" x2="${x}" y2="${y}" class="g-grid"/><text x="${lx}" y="${ly}" class="g-ax" text-anchor="middle" dominant-baseline="middle">${a[1].replace(/ \(.*\)/,"")}</text>`; });
  chosen.forEach((s,si) => { const col = SERIES[si];
    const vals = axes.map(a => { const v = a[2](s); return v==null?null:clamp(v/a[3],0,1); });
    g += `<polygon points="${vals.map((v,i)=>pt(i,v??0).join(",")).join(" ")}" fill="${col}" fill-opacity=".16" stroke="${col}" stroke-width="2" style="filter:drop-shadow(0 0 5px ${col})"/>`;
    vals.forEach((v,i) => { const [x,y] = pt(i,v??0); g += v==null ? "" : `<circle cx="${x}" cy="${y}" r="5" fill="${col}" stroke="var(--surface)" stroke-width="2" class="g-dot" data-tip="${esc(sName(s))} · ${axes[i][1]}: ${axes[i][2](s)}"/>`; });
  });
  g += `</svg>`;
  const plot = el(`<div class="g-plot">${legendHTML(chosen.map((s,i)=>[sName(s),SERIES[i]]))}${g}</div>`); host.appendChild(plot);
  const missing = chosen.map(s=>[s, axes.filter(a=>a[2](s)==null).map(a=>a[1].replace(/ \(.*\)/,""))]).filter(x=>x[1].length);
  if(missing.length) host.appendChild(el(`<div class="tiny muted" style="margin-top:8px">${missing.map(([s,m])=>`<b>${esc(sName(s))}</b> — no data: ${m.join(", ")}`).join("<br>")}<br>${LIB_NOTE}</div>`));
  dotTips(plot);
}
function dotTips(plot, onClick){
  let active = null;
  const show = (d, e, touch) => { const r = plot.getBoundingClientRect(); $$(".g-dot.hot",plot).forEach(x=>x.classList.remove("hot")); d.classList.add("hot");
    showTip(plot, esc(d.dataset.tip) + (touch && onClick && d.dataset.id ? `<br><span class="tiny accent">Tap again to open</span>` : ""), e.clientX-r.left, e.clientY-r.top); };
  $$(".g-dot", plot).forEach(d => {
    d.addEventListener("pointerenter", e => { if(e.pointerType==="mouse") show(d, e, false); });
    d.addEventListener("pointerleave", e => { if(e.pointerType==="mouse"){ hideTip(plot); d.classList.remove("hot"); } });
    d.addEventListener("click", e => { e.stopPropagation(); const touch = !window.matchMedia("(hover:hover)").matches;
      if(touch && active !== d){ active = d; show(d, e, true); sfx.tap(); return; }
      active = null; if(onClick && d.dataset.id) onClick(d.dataset.id); }); });
  plot.addEventListener("click", e => { if(!e.target.closest(".g-dot")){ active = null; hideTip(plot); $$(".g-dot.hot",plot).forEach(x=>x.classList.remove("hot")); } });
}

/* ---------- 2. Triangle (ternary) ---------- */
function gTriangle(host, p, strains, head){
  const mode = p.triMode || "street";
  head("Triangle chart", mode==="street" ? "Where each strain sits between indica, sativa and ruderalis (street / plant-shape label). Bubble size = offspring." : "Chemotype: share of THC vs CBD vs CBG from lab-style numbers. Bubble size = offspring.");
  const ctl = el(`<div class="chips" style="margin-bottom:10px"><span class="chip ${mode==="street"?"on":""}" data-m="street">Street · Indica / Sativa / Ruderalis</span><span class="chip ${mode==="chemo"?"on":""}" data-m="chemo">Chemotype · THC / CBD / CBG</span></div>`);
  host.appendChild(ctl); $$("[data-m]",ctl).forEach(c => c.onclick = () => { p.triMode = c.dataset.m; save(); host.innerHTML=""; gTriangle(host,p,strains,head); });
  const kids = offspringCounts();
  const corners = mode==="street" ? ["Indica","Sativa","Ruderalis"] : ["THC","CBD","CBG"];
  const vals = s => mode==="street" ? [get(s,"street_profile.species_mix.indica"),get(s,"street_profile.species_mix.sativa"),get(s,"street_profile.species_mix.ruderalis")]
    : [midR(get(s,"chemotype.thc_pct")), midR(get(s,"chemotype.cbd_pct")), midR(get(s,"chemotype.cbg_pct"))];
  const data = strains.map(s => ({s, v: vals(s).map(x=>x||0)})).filter(d => d.v.reduce((a,b)=>a+b,0) > 0);
  if(!data.length) return noData(host, mode==="street" ? "No strains with an indica/sativa/ruderalis mix yet." : "No strains with THC/CBD/CBG numbers yet. " + LIB_NOTE);
  const W = 640, H = 580, A = [70,80], B = [570,80], Cc = [320,520];
  const P = v => { const t = v[0]+v[1]+v[2]; return [ (v[0]*A[0]+v[1]*B[0]+v[2]*Cc[0])/t, (v[0]*A[1]+v[1]*B[1]+v[2]*Cc[1])/t ]; };
  let g = `<svg viewBox="0 0 ${W} ${H}" class="g-svg" style="max-width:640px;margin:0 auto;display:block"><polygon points="${[A,B,Cc].map(q=>q.join(",")).join(" ")}" fill="rgba(var(--accent-rgb),.05)" stroke="rgba(var(--accent-rgb),.5)"/>`;
  [.25,.5,.75].forEach(f => { const L = (u,v,t) => [u[0]+(v[0]-u[0])*t, u[1]+(v[1]-u[1])*t];
    [[A,B,Cc],[B,Cc,A],[Cc,A,B]].forEach(([u,v,w2]) => { const p1 = L(u,v,f), p2 = L(u,w2,f); g += `<line x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}" class="g-grid"/>`; }); });
  g += `<text x="${A[0]-14}" y="${A[1]-30}" class="g-axl" text-anchor="start">▲ ${corners[0].toUpperCase()}</text><text x="${B[0]+14}" y="${B[1]-30}" class="g-axl" text-anchor="end">${corners[1].toUpperCase()} ▲</text><text x="${Cc[0]}" y="${Cc[1]+30}" class="g-axl" text-anchor="middle">▼ ${corners[2].toUpperCase()}</text>`;
  data.sort((a,b)=>(kids.get(norm(sName(b)))||0)-(kids.get(norm(sName(a)))||0)).forEach(d => {
    let [x,y] = P(d.v); const h = hashHue(sName(d.s)); x += Math.cos(h)*6; y += Math.sin(h)*6;
    const r = 6 + Math.sqrt(kids.get(norm(sName(d.s)))||0)*4, col = mode==="street" ? speciesColor(d.s) : (CHEMO[get(d.s,"chemotype.type")]||"#8aa");
    const t = d.v.reduce((a,b)=>a+b,0);
    g += `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" fill-opacity=".85" stroke="var(--surface)" stroke-width="2" class="g-dot" data-id="${d.s.id}" data-tip="${esc(sName(d.s))} — ${corners.map((c,i)=>c+" "+Math.round(d.v[i]/t*100)+"%").join(" · ")}" style="cursor:pointer"/>`;
  });
  g += `</svg>`;
  const plot = el(`<div class="g-plot">${g}</div>`); host.appendChild(plot);
  dotTips(plot, id => openStrain(strainById(id)));
  host.appendChild(el(`<div class="tiny muted" style="margin-top:6px">Tap a bubble to open the strain. ${mode==="street"?"Corners = 100% of that type; the center = an even three-way mix.":""}</div>`));
}

/* ---------- 3. Scatter ---------- */
function gScatter(host, p, strains, head){
  head("Scatter plot", "Pick any two traits. Each dot is a strain (color = species mix). Tap a dot to open it.");
  const sx = p.scX || "thc", sy = p.scY || "flower";
  const ctl = el(`<div class="row" style="margin-bottom:10px"><label class="f">X axis<select id="sc-x">${NUMF.map(f=>`<option value="${f[0]}" ${f[0]===sx?"selected":""}>${f[1]}</option>`).join("")}</select></label>
    <label class="f">Y axis<select id="sc-y">${NUMF.map(f=>`<option value="${f[0]}" ${f[0]===sy?"selected":""}>${f[1]}</option>`).join("")}</select></label></div>`);
  host.appendChild(ctl);
  const redo = () => { p.scX = $("#sc-x",ctl).value; p.scY = $("#sc-y",ctl).value; save(); host.innerHTML=""; gScatter(host,p,strains,head); };
  $("#sc-x",ctl).onchange = redo; $("#sc-y",ctl).onchange = redo;
  const fx = nf(sx), fy = nf(sy);
  const pts = strains.map(s => ({s, x: fx[2](s), y: fy[2](s)})).filter(d => d.x!=null && d.y!=null);
  if(!pts.length) return noData(host, `No strains have both <b>${fx[1]}</b> and <b>${fy[1]}</b> yet. ${LIB_NOTE}<br><br>Tip: try X = Indica %, Y = Offspring — those work with the starter library.`);
  const W = 800, H = 420, m = {l:56,r:20,t:14,b:44};
  const xt = niceTicks(Math.min(...pts.map(d=>d.x)), Math.max(...pts.map(d=>d.x))), yt = niceTicks(Math.min(...pts.map(d=>d.y)), Math.max(...pts.map(d=>d.y)));
  const X = v => m.l + (v-xt[0])/((xt[xt.length-1]-xt[0])||1)*(W-m.l-m.r), Y = v => H-m.b - (v-yt[0])/((yt[yt.length-1]-yt[0])||1)*(H-m.t-m.b);
  let g = `<svg viewBox="0 0 ${W} ${H}" class="g-svg">`;
  yt.forEach(v => g += `<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" class="g-grid"/><text x="${m.l-8}" y="${Y(v)}" class="g-ax" text-anchor="end" dominant-baseline="middle">${v}</text>`);
  xt.forEach(v => g += `<line y1="${m.t}" y2="${H-m.b}" x1="${X(v)}" x2="${X(v)}" class="g-grid"/><text x="${X(v)}" y="${H-m.b+18}" class="g-ax" text-anchor="middle">${v}</text>`);
  g += `<text x="${(W+m.l)/2}" y="${H-6}" class="g-axl" text-anchor="middle">${fx[1]}</text><text x="12" y="${(H-m.b+m.t)/2}" class="g-axl" text-anchor="middle" transform="rotate(-90 12 ${(H-m.b+m.t)/2})">${fy[1]}</text>`;
  pts.forEach(d => { const h = hashHue(sName(d.s)); const jx = Math.cos(h)*3, jy = Math.sin(h)*3; const col = speciesColor(d.s);
    g += `<circle cx="${X(d.x)+jx}" cy="${Y(d.y)+jy}" r="6" fill="${col}" stroke="var(--surface)" stroke-width="2" class="g-dot" data-id="${d.s.id}" data-tip="${esc(sName(d.s))} — ${fx[1]}: ${d.x} · ${fy[1]}: ${d.y}" style="cursor:pointer;filter:drop-shadow(0 0 4px ${col})"/>`; });
  g += `</svg>`;
  const plot = el(`<div class="g-plot">${g}</div>`); host.appendChild(plot); dotTips(plot, id => openStrain(strainById(id)));
  host.appendChild(el(`<div class="tiny muted" style="margin-top:6px">${pts.length} of ${strains.length} strains have both values.</div>`));
}

/* ---------- 4. Origin map ---------- */
function gMap(host, p, strains, head){
  head("Origin map", "Where strains and their landrace ancestors come from. Lines show parent → child moves (toggle below). Tap a point to open the strain.");
  const showLines = p.mapLines !== false;
  const ctl = el(`<label class="row small" style="margin-bottom:10px"><label class="switch"><input type="checkbox" id="mp-l" ${showLines?"checked":""}><span></span></label>Show lineage lines</label>`);
  host.appendChild(ctl); $("#mp-l",ctl).onchange = e => { p.mapLines = e.target.checked; save(); host.innerHTML=""; gMap(host,p,strains,head); };
  const W = 960, H = 470, X = lon => (lon+180)/360*W, Y = lat => (82-lat)/142*H;
  const pts = strains.filter(s => get(s,"origin.map_point.lat")!=null && get(s,"origin.map_point.lon")!=null);
  let g = `<svg viewBox="0 0 ${W} ${H}" class="g-svg">`;
  (window.BBG_WORLD_DOTS||[]).forEach(([lo,la]) => g += `<circle cx="${X(lo).toFixed(1)}" cy="${Y(la).toFixed(1)}" r="1.9" fill="rgba(var(--accent-rgb),.22)"/>`);
  if(showLines){ const byName = new Map(pts.map(s=>[norm(sName(s)),s]));
    pts.forEach(s => [get(s,"lineage.mother.name"),get(s,"lineage.father.name"),...(get(s,"lineage.extra_parents")||[])].filter(Boolean).forEach(pn => { const ps = byName.get(norm(pn)); if(!ps) return;
      const x1 = X(get(ps,"origin.map_point.lon")), y1 = Y(get(ps,"origin.map_point.lat")), x2 = X(get(s,"origin.map_point.lon")), y2 = Y(get(s,"origin.map_point.lat"));
      if(Math.hypot(x2-x1,y2-y1)<4) return; const mx = (x1+x2)/2, my = (y1+y2)/2 - Math.hypot(x2-x1,y2-y1)*.25;
      g += `<path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}" fill="none" stroke="rgba(var(--accent-rgb),.35)" stroke-width="1.2" class="map-arc"/>`; })); }
  const groups = new Map(); pts.forEach(s => { const k = Math.round(get(s,"origin.map_point.lat")*2)/2+","+Math.round(get(s,"origin.map_point.lon")*2)/2; if(!groups.has(k)) groups.set(k,[]); groups.get(k).push(s); });
  groups.forEach(list => { const s0 = list[0], x = X(get(s0,"origin.map_point.lon")), y = Y(get(s0,"origin.map_point.lat")), r = 4 + Math.sqrt(list.length)*2.6;
    g += `<circle cx="${x}" cy="${y}" r="${r+6}" fill="var(--accent)" opacity=".15" class="map-pulse"/><circle cx="${x}" cy="${y}" r="${r}" fill="var(--accent)" stroke="var(--surface)" stroke-width="2" class="g-dot" data-id="${s0.id}" style="cursor:pointer;filter:drop-shadow(0 0 6px var(--accent))" data-tip="${esc(get(s0,"origin.geographic_region")||"")}: ${esc(list.map(sName).join(", "))}"/>`; });
  g += `</svg>`;
  const plot = el(`<div class="g-plot">${g}</div>`); host.appendChild(plot); dotTips(plot, id => openStrain(strainById(id)));
  if(!pts.length) noData(host, "No strains have an origin location yet.");
  else host.appendChild(el(`<div class="tiny muted" style="margin-top:6px">${pts.length} of ${strains.length} strains have an origin point. Bigger points = more strains from that spot.</div>`));
}

/* ---------- 5. Terpene wheel ---------- */
function gTerps(host, p, strains, head){
  head("Terpene wheel", "Which terpenes dominate. All strains: weighted by rank (1st = 3, 2nd = 2, others = 1). One strain: its lab % when available.");
  const withT = strains.filter(s => (get(s,"terpenes.dominant")||[]).some(t=>t&&t.name));
  const ctl = el(`<div class="row" style="margin-bottom:10px"><select id="tp-s" style="width:auto"><option value="">All shown strains (${withT.length})</option>${withT.map(s=>`<option value="${s.id}" ${p.terpSel===s.id?"selected":""}>${esc(sName(s))}</option>`).join("")}</select></div>`);
  host.appendChild(ctl); $("#tp-s",ctl).onchange = e => { p.terpSel = e.target.value||null; save(); host.innerHTML=""; gTerps(host,p,strains,head); };
  if(!withT.length) return noData(host, "No strains have terpene data yet. Add terpenes in a strain's editor, or import strains researched by your AI. " + LIB_NOTE);
  const tally = new Map();
  const one = p.terpSel && strainById(p.terpSel);
  (one ? [one] : withT).forEach(s => (get(s,"terpenes.dominant")||[]).filter(t=>t&&t.name).forEach((t,i) => { const k = t.name.toLowerCase();
    const w = one && (t.pct_min!=null||t.pct_max!=null) ? midR({min:t.pct_min,max:t.pct_max}) : (i===0?3:i===1?2:1); tally.set(k,(tally.get(k)||0)+w); }));
  let items = [...tally.entries()].sort((a,b)=>b[1]-a[1]);
  if(items.length>5){ const other = items.slice(4).reduce((a,b)=>a+b[1],0); items = items.slice(0,4).concat([["other",other]]); }
  const total = items.reduce((a,b)=>a+b[1],0), W = 460, C = W/2, R1 = 190, R0 = 110;
  let a = -Math.PI/2, g = `<svg viewBox="0 0 ${W} ${W}" class="g-svg" style="max-width:460px;margin:0 auto;display:block">`;
  items.forEach(([name,v],i) => { const da = v/total*Math.PI*2, a0 = a + .012, a1 = a + da - .012; a += da; const col = name==="other" ? "#5c6b75" : SERIES[i];
    const L = a1-a0 > Math.PI ? 1 : 0, p0 = [C+R1*Math.cos(a0),C+R1*Math.sin(a0)], p1 = [C+R1*Math.cos(a1),C+R1*Math.sin(a1)], q1 = [C+R0*Math.cos(a1),C+R0*Math.sin(a1)], q0 = [C+R0*Math.cos(a0),C+R0*Math.sin(a0)];
    g += `<path d="M${p0} A${R1} ${R1} 0 ${L} 1 ${p1} L${q1} A${R0} ${R0} 0 ${L} 0 ${q0}Z" fill="${col}" fill-opacity=".85" class="g-dot" data-tip="${esc(name)} — ${Math.round(v/total*100)}%" style="filter:drop-shadow(0 0 6px ${col})"/>`; });
  g += `<text x="${C}" y="${C-6}" text-anchor="middle" class="g-axl" style="font-size:13px">${one?esc(sName(one)):withT.length+" STRAINS"}</text><text x="${C}" y="${C+16}" text-anchor="middle" class="g-ax">TERPENE MIX</text></svg>`;
  const plot = el(`<div class="g-plot">${legendHTML(items.map(([n],i)=>[n.charAt(0).toUpperCase()+n.slice(1)+" "+Math.round(items[i][1]/total*100)+"%", n==="other"?"#5c6b75":SERIES[i]]))}${g}</div>`);
  host.appendChild(plot); dotTips(plot);
}

/* ---------- 5b. Aroma / effects wheels (same look as the terpene wheel) ---------- */
function listWheel(host, p, strains, head, o){
  head(o.title, o.sub);
  const listOf = s => (o.get(s)||[]).map(x => String(x||"").trim().toLowerCase()).filter(Boolean);
  const withT = strains.filter(s => listOf(s).length);
  const ctl = el(`<div class="row" style="margin-bottom:10px"><select style="width:auto"><option value="">All shown strains (${withT.length})</option>${withT.map(s=>`<option value="${s.id}" ${p[o.selKey]===s.id?"selected":""}>${esc(sName(s))}</option>`).join("")}</select></div>`);
  host.appendChild(ctl); $("select",ctl).onchange = e => { p[o.selKey] = e.target.value||null; save(); host.innerHTML=""; listWheel(host,p,strains,head,o); };
  if(!withT.length) return noData(host, o.empty);
  const one = p[o.selKey] && strainById(p[o.selKey]);
  const tally = new Map(), count = new Map();
  (one ? [one] : withT).forEach(s => listOf(s).forEach((k,i) => { tally.set(k,(tally.get(k)||0) + (i===0?3:i===1?2:1)); count.set(k,(count.get(k)||0)+1); }));
  const all = [...tally.entries()].sort((a,b)=>b[1]-a[1]);
  let items = all.slice();
  if(items.length>6){ const other = items.slice(5).reduce((a,b)=>a+b[1],0); items = items.slice(0,5).concat([["other",other]]); }
  const total = items.reduce((a,b)=>a+b[1],0), W = 460, C = W/2, R1 = 190, R0 = 110, cap = t => t.charAt(0).toUpperCase()+t.slice(1);
  const colOf = (n,i) => n==="other" ? "#5c6b75" : SERIES[i % SERIES.length];
  let a = -Math.PI/2, g = `<svg viewBox="0 0 ${W} ${W}" class="g-svg" style="max-width:460px;margin:0 auto;display:block">`;
  items.forEach(([name,v],i) => { const da = v/total*Math.PI*2, a0 = a + .012, a1 = a + Math.max(.02, da - .012); a += da; const col = colOf(name,i);
    const L = a1-a0 > Math.PI ? 1 : 0, p0 = [C+R1*Math.cos(a0),C+R1*Math.sin(a0)], p1 = [C+R1*Math.cos(a1),C+R1*Math.sin(a1)], q1 = [C+R0*Math.cos(a1),C+R0*Math.sin(a1)], q0 = [C+R0*Math.cos(a0),C+R0*Math.sin(a0)];
    const tip = one ? `${cap(name)} — #${all.findIndex(x=>x[0]===name)+1} for this strain` : name==="other" ? `Other — ${Math.round(v/total*100)}%` : `${cap(name)} — ${Math.round(v/total*100)}% · listed by ${count.get(name)} strains`;
    g += `<path d="M${p0} A${R1} ${R1} 0 ${L} 1 ${p1} L${q1} A${R0} ${R0} 0 ${L} 0 ${q0}Z" fill="${col}" fill-opacity=".85" class="g-dot" data-tip="${esc(tip)}" style="filter:drop-shadow(0 0 6px ${col})"/>`; });
  g += `<text x="${C}" y="${C-6}" text-anchor="middle" class="g-axl" style="font-size:13px">${one?esc(sName(one)):withT.length+" STRAINS"}</text><text x="${C}" y="${C+16}" text-anchor="middle" class="g-ax">${o.center}</text></svg>`;
  // ranked list underneath (top 10)
  const top = all.slice(0,10), mx = top.length ? top[0][1] : 1;
  const bars = `<div class="list" style="margin-top:14px;gap:6px">${top.map(([n,v],i)=>`<div class="spread tiny mono"><span>${i+1}. ${esc(cap(n))}</span><span class="muted">${one?"":count.get(n)+" strains"}</span></div><div class="bar" style="height:6px"><i style="width:${(v/mx*100).toFixed(1)}%;background:${i<5?colOf(n,i):"var(--accent)"};box-shadow:none"></i></div>`).join("")}</div>`;
  const plot = el(`<div class="g-plot">${legendHTML(items.map(([n,v],i)=>[cap(n)+" "+Math.round(v/total*100)+"%", colOf(n,i)]))}${g}${bars}</div>`);
  host.appendChild(plot); dotTips(plot);
  host.appendChild(el(`<div class="tiny muted" style="margin-top:8px">${one?"One strain: its list in order — the first one listed is the strongest.":"All strains: weighted by order in each strain's list (1st = 3, 2nd = 2, others = 1)."} ${o.note||""}</div>`));
}
function gAroma(host, p, strains, head){
  listWheel(host, p, strains, head, {title:"Aroma wheel", sub:"Which smells dominate — from each strain's aroma (or flavor, when no aroma is listed).", selKey:"aromaSel", center:"AROMA MIX",
    get: s => (get(s,"terpenes.aroma")||[]).length ? get(s,"terpenes.aroma") : get(s,"terpenes.flavor"),
    empty:"No strains have aroma or flavor data yet. Add it in a strain's editor, or import strains researched by your AI."});
}
function gEffects(host, p, strains, head){
  listWheel(host, p, strains, head, {title:"Effects wheel", sub:"Reported effects (street profile — what people say they feel, not lab data).", selKey:"effSel", center:"EFFECTS MIX",
    get: s => get(s,"street_profile.reported_effects"),
    empty:"No strains have reported effects yet. Add them in a strain's editor, or import strains researched by your AI.",
    note:"Effects are user-reported and vary person to person."});
}
/* ---------- 5c. Difficulty ---------- */
function gDifficulty(host, p, strains, head){
  head("Difficulty", "How hard each strain is to grow (1 = easy, 5 = expert). Tap a bar to see the strains.");
  const lab = ["","Easy","Fairly easy","Moderate","Hard","Expert"], cols = ["","#26b07a","#7cc96a","#e0b83a","#e8862f","#e8557a"];
  const by = [1,2,3,4,5].map(v => strains.filter(s => Math.round(get(s,"growth.difficulty_1to5")||0)===v));
  const rated = by.reduce((a,b)=>a+b.length,0), none = strains.length - rated;
  if(!rated){ noData(host, `None of the ${strains.length} shown strains has a difficulty rating yet. Set "Difficulty 1–5" in a strain's editor, or research strains with the AI template (difficulty is one of its fields) — the chart fills in as ratings come in.`); return; }
  const W = 620, H = 300, mx = Math.max(...by.map(b=>b.length)), bw = 84, gap = (W-60-5*bw)/4;
  let g = `<svg viewBox="0 0 ${W} ${H+40}" class="g-svg" style="max-width:640px;margin:0 auto;display:block">`;
  by.forEach((list,i) => { const v = i+1, h = list.length/mx*(H-40), x = 30 + i*(bw+gap), y = H - h;
    g += `<rect x="${x}" y="${y}" width="${bw}" height="${Math.max(2,h)}" rx="4" fill="${cols[v]}" fill-opacity=".85" class="g-dot" data-d="${v}" data-tip="${esc(lab[v])} — ${list.length} strain${list.length===1?"":"s"}" style="filter:drop-shadow(0 0 6px ${cols[v]});cursor:pointer"/>
      <text x="${x+bw/2}" y="${y-8}" text-anchor="middle" class="g-axl">${list.length}</text>
      <text x="${x+bw/2}" y="${H+18}" text-anchor="middle" class="g-ax">${v} · ${lab[v].toUpperCase()}</text>`; });
  g += `<line x1="20" x2="${W-20}" y1="${H}" y2="${H}" stroke="var(--gridline)"/></svg>`;
  const plot = el(`<div class="g-plot">${g}<div class="list" id="gd-list" style="margin-top:10px"></div></div>`);
  host.appendChild(plot); dotTips(plot);
  $$("[data-d]",plot).forEach(r => r.onclick = () => { const list = by[+r.dataset.d-1];
    $("#gd-list",plot).innerHTML = `<div class="h-label">${esc(lab[+r.dataset.d])} · ${list.length}</div>` + list.slice(0,60).map(s=>`<div class="tiny mono">${esc(sName(s))}</div>`).join("") + (list.length>60?`<div class="tiny muted">+${list.length-60} more</div>`:""); });
  host.appendChild(el(`<div class="tiny muted" style="margin-top:8px">${rated} of ${strains.length} shown strains rated${none?` · ${none} without a rating`:""}.</div>`));
}

/* ---------- 6. Particle terrain ---------- */
function gTerrain(host, p, strains, head){
  head("Particle terrain", "A 3D landscape of where your strains cluster. Peaks = many strains with similar values. Drag to rotate.");
  const pairs = [["thc","flower"],["indica","kids"],["indica","stab"],["sativa","kids"]];
  let tx = p.trX, ty = p.trY;
  if(!tx){ const ok = pairs.find(([a,b]) => strains.filter(s=>nf(a)[2](s)!=null && nf(b)[2](s)!=null).length >= 3) || pairs[1]; [tx,ty] = ok; }
  const ctl = el(`<div class="row" style="margin-bottom:10px"><label class="f">Across<select id="tr-x">${NUMF.map(f=>`<option value="${f[0]}" ${f[0]===tx?"selected":""}>${f[1]}</option>`).join("")}</select></label>
    <label class="f">Depth<select id="tr-y">${NUMF.map(f=>`<option value="${f[0]}" ${f[0]===ty?"selected":""}>${f[1]}</option>`).join("")}</select></label></div>`);
  host.appendChild(ctl); const redo = () => { p.trX = $("#tr-x",ctl).value; p.trY = $("#tr-y",ctl).value; save(); host.innerHTML=""; gTerrain(host,p,strains,head); };
  $("#tr-x",ctl).onchange = redo; $("#tr-y",ctl).onchange = redo;
  const fx = nf(tx), fy = nf(ty);
  const pts = strains.map(s=>({s, x:fx[2](s), y:fy[2](s)})).filter(d=>d.x!=null&&d.y!=null);
  if(pts.length < 2) return noData(host, `Need at least 2 strains with both <b>${fx[1]}</b> and <b>${fy[1]}</b>. ${LIB_NOTE}`);
  const xs = pts.map(d=>d.x), ys = pts.map(d=>d.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const nx = d => (x1===x0?.5:(d-x0)/(x1-x0)), ny = d => (y1===y0?.5:(d-y0)/(y1-y0));
  const G = 46, grid = []; let zmax = 0; const BW = Math.max(0.012, 0.06/Math.sqrt(pts.length));
  for(let i=0;i<G;i++) for(let j=0;j<G;j++){ const u = i/(G-1), v = j/(G-1); let z = 0; pts.forEach(d => { const du = u-nx(d.x), dv = v-ny(d.y); z += Math.exp(-(du*du+dv*dv)/BW); }); grid.push([u,v,z]); zmax = Math.max(zmax,z); }
  const wrapC = el(`<div class="g-plot terrain"><canvas></canvas></div>`); host.appendChild(wrapC);
  const cv = $("canvas",wrapC), ctx = cv.getContext("2d"); let rot = -0.7, tilt = 0.95, dragging = null, hover = null;
  const resize = () => { const r = wrapC.getBoundingClientRect(); cv.width = r.width*devicePixelRatio; cv.height = Math.min(480, Math.max(320, r.width*0.55))*devicePixelRatio; cv.style.height = cv.height/devicePixelRatio+"px"; cv.style.width = "100%"; }; resize();
  const proj = (u,v,z) => { const X = (u-.5), Y = (v-.5), Z = z/zmax*.45; const cr = Math.cos(rot), sr = Math.sin(rot); const xr = X*cr - Y*sr, yr = X*sr + Y*cr;
    const sc = Math.min(cv.width, cv.height*1.6)*0.72; return [cv.width/2 + xr*sc, cv.height*0.58 + yr*sc*Math.cos(tilt)*0.55 - Z*sc*Math.sin(tilt)*0.9, yr]; };
  const rgb = accentRGB();
  const frame = () => { if(!dragging) rot += S.settings.lowPower?0:0.0025; ctx.clearRect(0,0,cv.width,cv.height); const dpr = devicePixelRatio;
    // floor frame
    ctx.strokeStyle = `rgba(${rgb},.25)`; ctx.lineWidth = 1*dpr; ctx.beginPath(); [[0,0],[1,0],[1,1],[0,1],[0,0]].forEach(([u,v],i)=>{ const [x,y] = proj(u,v,0); i?ctx.lineTo(x,y):ctx.moveTo(x,y); }); ctx.stroke();
    const P2 = grid.map(([u,v,z]) => [...proj(u,v,z), z]).sort((a,b)=>a[2]-b[2]);
    P2.forEach(([x,y,d,z]) => { const t = z/zmax; ctx.fillStyle = `rgba(${rgb},${.15+t*.85})`; ctx.beginPath(); ctx.arc(x,y,(0.8+t*2.2)*dpr,0,7); ctx.fill(); });
    // strain markers
    hover = null;
    pts.forEach(d => { const u = nx(d.x), v = ny(d.y); let z = 0; pts.forEach(e => { const du = u-nx(e.x), dv = v-ny(e.y); z += Math.exp(-(du*du+dv*dv)/BW); });
      const [x,y] = proj(u,v,z), [, yb] = proj(u,v,0); ctx.strokeStyle = INK(); ctx.globalAlpha = .3; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x,yb); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = speciesColor(d.s); ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10*dpr; ctx.beginPath(); ctx.arc(x,y,4.5*dpr,0,7); ctx.fill(); ctx.shadowBlur = 0; d._sx = x/dpr; d._sy = y/dpr; });
    // axis labels
    ctx.fillStyle = INK(); ctx.font = `${11*dpr}px ui-monospace,Menlo,monospace`; ctx.textAlign = "center";
    const cx = x => clamp(x, 70*dpr, cv.width-70*dpr); let [ax,ay] = proj(.5,-0.08,0); ctx.fillText(fx[1]+" →", cx(ax), ay); [ax,ay] = proj(-0.08,.5,0); ctx.fillText(fy[1]+" →", cx(ax), ay);
    GRAPH_RAF = requestAnimationFrame(frame); };
  const nearest = (mx, my, rad) => { let best = null, bd = rad; pts.forEach(d => { const dd = Math.hypot(d._sx-mx, d._sy-my); if(dd < bd){ bd = dd; best = d; } }); return best; };
  const tipFor = (h, mx, my, touch) => { showTip(wrapC, `<b>${esc(sName(h.s))}</b><br><span class="tiny muted">${fx[1]}: ${h.x} · ${fy[1]}: ${h.y}</span>${touch?`<br><span class="tiny accent">Tap again to open</span>`:""}`, mx, my); };
  let tipped = null;
  cv.addEventListener("pointerdown", e => { dragging = {x:e.clientX, rot, tilt, y:e.clientY, moved:0}; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => { if(dragging){ const dx = e.clientX-dragging.x, dy = e.clientY-dragging.y; dragging.moved = Math.max(dragging.moved, Math.hypot(dx,dy)); if(dragging.moved > 6){ rot = dragging.rot + dx*0.01; tilt = clamp(dragging.tilt + dy*0.006, 0.35, 1.4); hideTip(wrapC); tipped = null; } return; }
    if(e.pointerType !== "mouse") return;
    const r = cv.getBoundingClientRect(), mx = e.clientX-r.left, my = e.clientY-r.top; const h = nearest(mx, my, 12);
    if(h) tipFor(h, mx, my, false); else hideTip(wrapC); });
  cv.addEventListener("pointerup", e => { const d = dragging; dragging = null; if(!d || d.moved > 6) return;
    const r = cv.getBoundingClientRect(), mx = e.clientX-r.left, my = e.clientY-r.top, touch = e.pointerType !== "mouse";
    const h = nearest(mx, my, touch ? 28 : 12);
    if(!h){ hideTip(wrapC); tipped = null; return; }
    if(tipped === h || !touch){ openStrain(h.s); tipped = null; return; }
    tipped = h; tipFor(h, mx, my, true); sfx.tap(); });
  cv.addEventListener("pointercancel", () => dragging = null);
  frame();
  host.appendChild(el(`<div class="tiny muted" style="margin-top:6px">${pts.length} strains plotted. Tap (or hover) a bright point to see the strain; tap again to open it. Drag to rotate.</div>`));
}

/* ---------- grow data helpers ---------- */
const growSeries = (p, key, conv, byPlant) => {
  const ents = (p.entries||[]).filter(e => e[key]!=null).sort((a,b)=>new Date(a.date)-new Date(b.date));
  const groups = new Map(); ents.forEach(e => { const k = byPlant ? (e.plant||"__batch") : "__all"; if(!groups.has(k)) groups.set(k,[]); groups.get(k).push(e); });
  return [...groups.entries()].map(([k,list],i) => ({ name: k==="__batch"?"Batch":k==="__all"?key:((p.plants||[]).find(x=>x.id===k)||{}).name||"Plant", color: SERIES[i%SERIES.length],
    pts: (() => { const m = new Map(); list.forEach(e => { const x = Math.max(0, daysBetween(p.started, e.date)); const v = +(conv?conv(e[key]):e[key]); const o = m.get(x)||{s:0,n:0}; o.s+=v; o.n++; m.set(x,o); });
      return [...m.entries()].sort((a,b)=>a[0]-b[0]).map(([x,o]) => ({x, y:+(o.s/o.n).toFixed(2)})); })() }));
};
function gGrowth(host, p, _s, head){
  head("Growth curve", `Height (${uLen()}) by day of the grow. One line per plant when you track plants individually.`);
  const series = growSeries(p, "height", cmTo, true).slice(0,5);
  if(!series.length) return noData(host, "No height readings yet. Add height in Diary entries to see the curve.");
  const plot = el(`<div></div>`); host.appendChild(plot);
  lineChart(plot, {series, xLabel:"Day", yLabel:`Height (${uLen()})`, xFmt:v=>"D"+v, yFmt:v=>v, area:series.length===1});
  if(((p.plants||[]).length) > 5) host.appendChild(el(`<div class="tiny muted">Showing the first 5 plants.</div>`));
}
function gFeed(host, p, _s, head){
  head("Feed & water", "pH, EC and water by day — shown as separate charts so each keeps its own honest scale.");
  const any = ["ph","ec","water"].some(k => (p.entries||[]).some(e=>e[k]!=null));
  if(!any) return noData(host, "No pH, EC or water readings yet. Add them in Diary entries.");
  [["ph","pH","",SERIES[0]],["ec","EC (mS/cm)","",SERIES[1]],["water","Water (L)","",SERIES[2]]].forEach(([k,l,u,col]) => {
    const s = growSeries(p,k,null,false)[0]; const box = el(`<div style="margin-bottom:14px"><div class="h-label" style="margin-bottom:4px">${l}</div><div></div></div>`); host.appendChild(box);
    if(!s) { $("div:last-child",box).innerHTML = `<div class="tiny muted">No ${l} readings yet.</div>`; return; }
    s.name = l; s.color = col; if(k==="water") s.bars = true;
    lineChart($("div:last-child",box), {series:[s], xLabel:"Day", yLabel:l, xFmt:v=>"D"+v, height:200});
  });
}
function gClimate(host, p, _s, head){
  head("Climate waveform", `Temperature (${uTemp()}) and humidity (%) by day, stacked so each has its own scale.`);
  const any = ["temp","rh"].some(k => (p.entries||[]).some(e=>e[k]!=null));
  if(!any) return noData(host, "No temperature or humidity readings yet. Add them in Diary entries.");
  [["temp",`Temperature (${uTemp()})`,cTo,SERIES[1]],["rh","Humidity (%)",null,SERIES[0]]].forEach(([k,l,conv,col]) => {
    const s = growSeries(p,k,conv,false)[0]; const box = el(`<div style="margin-bottom:14px"><div class="h-label" style="margin-bottom:4px">${l}</div><div></div></div>`); host.appendChild(box);
    if(!s){ $("div:last-child",box).innerHTML = `<div class="tiny muted">No readings yet.</div>`; return; }
    s.name = l; s.color = col; lineChart($("div:last-child",box), {series:[s], xLabel:"Day", yLabel:l, xFmt:v=>"D"+v, height:210, area:true});
  });
}
function gTimeline(host, p, _s, head){
  head("Grow timeline", "Stages and everything you logged, on one track. Hover a marker for details.");
  const start = new Date(p.started), now = new Date(), ents = (p.entries||[]).slice().sort((a,b)=>new Date(a.date)-new Date(b.date));
  const end = new Date(Math.max(now, ...ents.map(e=>new Date(e.date)), ...(p.timers||[]).filter(t=>t.kind==="until").map(t=>new Date(t.date))));
  const span = Math.max(DAY*7, end - start);
  const stages = stagesFor(p).filter(s => p.stageDates && p.stageDates[s]).map(s => [s, new Date(p.stageDates[s])]).sort((a,b)=>a[1]-b[1]);
  const acts = [...new Set(ents.flatMap(e=>e.actions||[]))].slice(0,8);
  const W = 900, rowH = 26, H = 90 + acts.length*rowH + 30, m = {l:110, r:20};
  const X = d => m.l + (new Date(d)-start)/span*(W-m.l-m.r);
  let g = `<svg viewBox="0 0 ${W} ${H}" class="g-svg">`;
  stages.forEach(([s,d],i) => { const x0 = X(d), x1 = i<stages.length-1 ? X(stages[i+1][1]) : X(now); const col = SERIES[i%SERIES.length];
    g += `<rect x="${x0}" y="20" width="${Math.max(3,x1-x0-2)}" height="26" rx="4" fill="${col}" fill-opacity=".75" class="g-dot" data-tip="${s} — from ${fmtDate(d)}"/><text x="${x0+6}" y="37" class="g-ax" style="fill:#fff">${s.toUpperCase()}</text>`; });
  g += `<text x="10" y="37" class="g-axl">STAGES</text>`;
  acts.forEach((a,ri) => { const y = 80 + ri*rowH; g += `<line x1="${m.l}" x2="${W-m.r}" y1="${y}" y2="${y}" class="g-grid"/><text x="10" y="${y}" class="g-ax" dominant-baseline="middle">${esc(a)}</text>`;
    ents.filter(e=>(e.actions||[]).includes(a)).forEach(e => g += `<circle cx="${X(e.date)}" cy="${y}" r="5.5" fill="${actionColor(p,a)||"var(--accent)"}" stroke="var(--surface)" stroke-width="2" class="g-dot" data-tip="${esc(a)} — ${fmtDate(e.date)}${e.note?": "+esc(e.note.slice(0,60)):""}"/>`); });
  (p.timers||[]).filter(t=>t.kind==="until").forEach(t => { const x = X(t.date); g += `<line x1="${x}" x2="${x}" y1="14" y2="${H-24}" stroke="var(--warn)" stroke-dasharray="4 4"/><text x="${x+4}" y="${H-12}" class="g-ax" style="fill:var(--warn)">${esc(t.label)}</text>`; });
  const xn = X(now); g += `<line x1="${xn}" x2="${xn}" y1="10" y2="${H-24}" stroke="var(--text)" stroke-width="1.5"/><text x="${xn}" y="${H-12}" class="g-ax" text-anchor="middle" style="fill:var(--text)">TODAY</text>`;
  g += `<text x="${m.l}" y="${H-12}" class="g-ax">${fmtDate(start)}</text></svg>`;
  const plot = el(`<div class="g-plot">${g}</div>`); host.appendChild(plot); dotTips(plot);
  if(!ents.length) host.appendChild(el(`<div class="tiny muted">Log actions (Hub center or Diary) and they'll appear as markers here.</div>`));
}
function gCompare(host, p, _s, head){
  head("Grow vs grow", "Overlay this grow against other grows, lined up by day number.");
  const key = p.cmpKey || "height";
  const others = S.projects.filter(x => x.id!==p.id && (x.entries||[]).length);
  p.cmpWith = (p.cmpWith||[]).filter(id => others.some(o=>o.id===id));
  const K = [["height",`Height (${uLen()})`,cmTo],["ph","pH",null],["ec","EC",null],["temp",`Temperature (${uTemp()})`,cTo],["rh","Humidity (%)",null],["water","Water (L)",null]];
  const ctl = el(`<div class="row" style="margin-bottom:10px;align-items:flex-end"><label class="f">Measure<select id="cm-k" style="width:auto">${K.map(k=>`<option value="${k[0]}" ${k[0]===key?"selected":""}>${k[1]}</option>`).join("")}</select></label>
    <div class="chips">${others.length?others.slice(0,4).map(o=>`<span class="chip ${p.cmpWith.includes(o.id)?"on":""}" data-o="${o.id}">${esc(o.name)}</span>`).join(""):`<span class="tiny muted">No other projects with diary entries yet.</span>`}</div></div>`);
  host.appendChild(ctl);
  $("#cm-k",ctl).onchange = e => { p.cmpKey = e.target.value; save(); host.innerHTML=""; gCompare(host,p,_s,head); };
  $$("[data-o]",ctl).forEach(c => c.onclick = () => { const id = c.dataset.o; p.cmpWith = p.cmpWith.includes(id) ? p.cmpWith.filter(x=>x!==id) : p.cmpWith.concat(id).slice(0,4); save(); host.innerHTML=""; gCompare(host,p,_s,head); });
  const kk = K.find(k=>k[0]===key);
  const series = [p, ...p.cmpWith.map(project)].filter(Boolean).map((pr,i) => { const s = growSeries(pr, key, kk[2], false)[0]; return s ? {name:pr.name, color:SERIES[i], pts:s.pts} : null; }).filter(Boolean);
  if(!series.length) return noData(host, `No ${kk[1]} readings in this grow yet.`);
  const plot = el(`<div></div>`); host.appendChild(plot);
  lineChart(plot, {series, xLabel:"Day of grow", yLabel:kk[1], xFmt:v=>"D"+v});
}

/* ============================ DRY / CURE TRACKER ============================ */
function renderCure(body, p){
  p.cure = p.cure || {start:null, jarDate:null, wetWeight:null, readings:[]};
  const c = p.cure, R = (c.readings||[]).slice().sort((a,b)=>new Date(a.date)-new Date(b.date));
  const T = (window.BBG_TARGETS||{stage:{}}).stage;
  const dryDays = c.start ? Math.max(0, daysBetween(c.start, c.jarDate || new Date())) : null;
  const cureDays = c.jarDate ? Math.max(0, daysBetween(c.jarDate, new Date())) : null;
  const lastW = [...R].reverse().find(r=>r.weight!=null), loss = (c.wetWeight && lastW) ? Math.round((1 - lastW.weight/c.wetWeight)*100) : null;
  const last = R[R.length-1];
  const phase = c.jarDate ? "cure" : c.start ? "dry" : "none";
  const tgt = phase==="cure" ? T.cure : T.dry;
  const chk = (v, r, conv) => v==null||!r ? "" : (v<r[0]||v>r[1]) ? `<span class="tiny" style="color:var(--bad)">⚠ target ${conv?cTo(r[0]):r[0]}–${conv?cTo(r[1]):r[1]}</span>` : `<span class="tiny" style="color:var(--good)">✓ in range</span>`;
  const w = el(`<div>
    <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr));margin-bottom:12px">
      <div class="glass bracket card"><div class="h-label">Phase</div><div class="stat" style="font-size:22px;margin-top:6px">${phase==="none"?"NOT STARTED":phase.toUpperCase()}</div><div class="tiny muted">${phase==="dry"?"hanging / drying":phase==="cure"?"in jars":"start when you harvest"}</div></div>
      <div class="glass card"><div class="h-label">Days drying</div><div class="stat" style="margin-top:6px">${dryDays??"—"}</div><div class="tiny muted">typical 7–14 days</div></div>
      <div class="glass card"><div class="h-label">Days curing</div><div class="stat" style="margin-top:6px">${cureDays??"—"}</div><div class="tiny muted">2+ weeks; many go 4–8</div></div>
      <div class="glass card"><div class="h-label">Weight loss</div><div class="stat" style="margin-top:6px">${loss!=null?loss+"%":"—"}</div><div class="tiny muted">${c.wetWeight?`wet ${c.wetWeight} g${lastW?` → ${lastW.weight} g`:""}`:"enter wet weight"} · dry is often ~20–25% of wet</div></div>
      <div class="glass card"><div class="h-label">Latest climate</div><div style="margin-top:6px" class="mono">${last&&last.temp!=null?cTo(last.temp)+uTemp():"—"} · ${last&&last.rh!=null?last.rh+"%":"—"} ${last&&last.jarRh!=null?`· jar ${last.jarRh}%`:""}</div>
        <div>${last?chk(last.temp,tgt&&tgt.temp,true):""} ${last?chk(phase==="cure"&&last.jarRh!=null?last.jarRh:last.rh,tgt&&tgt.rh):""}</div></div>
    </div>
    <div class="glass card" style="margin-bottom:12px"><div class="row">
      ${phase==="none"?`<button class="btn primary" id="cu-start">✂ Start drying (harvest today)</button>`:""}
      ${phase==="dry"?`<button class="btn primary" id="cu-jar">🫙 Move to jars (start cure)</button>`:""}
      <button class="btn" id="cu-read">＋ Reading</button>
      ${phase==="cure"?`<button class="btn" id="cu-burp">💨 Burped jars</button>`:""}
      <button class="btn ghost" id="cu-set">⚙ Dates &amp; wet weight</button>
      ${phase!=="none" && !(p.timers||[]).some(t=>t.action==="burped jars")?`<button class="btn ghost" id="cu-timer">⏱ Add burp timer</button>`:""}
    </div>
    <div class="tiny muted" style="margin-top:8px">General targets — drying: ${rangeTxtT(T.dry)}; curing jars: ${rangeTxtT(T.cure)}. Dry until small stems snap rather than bend; burp jars daily for the first 1–2 weeks, then less often. Watch for ammonia smell or mold (see Grow reference → Bud rot).</div></div>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))"><div class="glass card" id="cu-w"></div><div class="glass card" id="cu-rh"></div></div>
    <div class="glass card" style="margin-top:12px"><div class="h-label">Readings</div><div class="list" id="cu-list" style="margin-top:8px"></div></div></div>`);
  body.appendChild(w);
  const start = c.start || (R[0]&&R[0].date);
  const day = d => Math.max(0, daysBetween(start, d));
  const wS = R.filter(r=>r.weight!=null).map(r=>({x:day(r.date), y:r.weight}));
  if(c.wetWeight && start) wS.unshift({x:0, y:c.wetWeight});
  const hW = $("#cu-w",w); hW.innerHTML = `<div class="h-label" style="margin-bottom:6px">Weight (g)</div><div></div>`;
  if(wS.length>=2) lineChart($("div:last-child",hW), {series:[{name:"Weight",color:SERIES[2],pts:wS}], xLabel:"Day", yLabel:"g", xFmt:v=>"D"+v, height:220, area:true}); else $("div:last-child",hW).innerHTML = `<div class="tiny muted">Log the wet weight and a couple of weigh-ins to see the curve.</div>`;
  const rS = R.filter(r=>r.rh!=null||r.jarRh!=null).map(r=>({x:day(r.date), y:r.jarRh!=null?r.jarRh:r.rh}));
  const hR = $("#cu-rh",w); hR.innerHTML = `<div class="h-label" style="margin-bottom:6px">Humidity (%) — room while drying, jar while curing</div><div></div>`;
  if(rS.length>=2) lineChart($("div:last-child",hR), {series:[{name:"Humidity",color:SERIES[0],pts:rS}], xLabel:"Day", yLabel:"%", xFmt:v=>"D"+v, height:220}); else $("div:last-child",hR).innerHTML = `<div class="tiny muted">Log humidity readings to see the trend.</div>`;
  const l = $("#cu-list",w);
  if(!R.length) l.innerHTML = `<div class="tiny muted">No readings yet.</div>`;
  [...R].reverse().forEach(r => { const row = el(`<div class="li"><div class="grow"><div class="t">${fmtDate(r.date)} ${r.burped?'<span class="tag a">burped</span>':""}</div>
    <div class="tiny muted mono">${[r.temp!=null?"temp "+cTo(r.temp)+uTemp():"", r.rh!=null?"room "+r.rh+"%":"", r.jarRh!=null?"jar "+r.jarRh+"%":"", r.weight!=null?r.weight+" g":""].filter(Boolean).join(" · ")}${r.note?" — "+esc(r.note):""}</div></div><button class="btn sm ghost">✕</button></div>`);
    $("button",row).onclick = () => { c.readings = c.readings.filter(x=>x!==r); save(); render(); }; l.appendChild(row); });
  const setStage = s => { p.stage = s; p.stageDates = p.stageDates||{}; p.stageDates[s] = p.stageDates[s] || new Date().toISOString(); };
  const b1 = $("#cu-start",w); if(b1) b1.onclick = () => { const wet = num(prompt("Wet weight in grams (optional):","")); c.start = new Date().toISOString(); if(wet!=null) c.wetWeight = wet; setStage("dry"); save(); sfx.ok(); render(); };
  const b2 = $("#cu-jar",w); if(b2) b2.onclick = () => { c.jarDate = new Date().toISOString(); setStage("cure"); save(); sfx.ok(); toast("Curing started — burp jars daily at first"); render(); };
  const b3 = $("#cu-burp",w); if(b3) b3.onclick = () => { c.readings.push({id:uid("cr"), date:new Date().toISOString(), burped:true}); (p.timers||[]).forEach(t=>{ if(t.action==="burped jars") t.date = new Date().toISOString(); }); save(); sfx.ok(); render(); };
  const b4 = $("#cu-timer",w); if(b4) b4.onclick = () => { p.timers.push({id:uid("tm"), label:"Burp jars", kind:"since", action:"burped jars", date:new Date().toISOString(), every:1}); save(); sfx.ok(); toast("Burp timer added to the Hub"); render(); };
  $("#cu-read",w).onclick = () => { const m = modal(`<h2>Dry/cure reading</h2><div class="form-grid" style="margin-top:12px">
      <label class="f">Temp (${uTemp()})<input type="number" step="any" id="cr-t"></label><label class="f">Room RH (%)<input type="number" step="any" id="cr-rh"></label>
      <label class="f">Jar RH (%)<input type="number" step="any" id="cr-j"></label><label class="f">Weight (g)<input type="number" step="any" id="cr-w"></label></div>
      <label class="row small" style="margin-top:10px"><input type="checkbox" id="cr-b"> Burped jars</label>
      <label class="f" style="margin-top:10px">Note<input type="text" id="cr-n" placeholder="smell, stem snap, mold check…"></label>
      <div class="modal-actions"><button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="cr-s">Save</button></div>`);
    $("#cr-s",m).onclick = () => { const t = num($("#cr-t",m).value); c.readings.push({id:uid("cr"), date:new Date().toISOString(), temp:t==null?null:toC(t), rh:num($("#cr-rh",m).value), jarRh:num($("#cr-j",m).value), weight:num($("#cr-w",m).value), burped:$("#cr-b",m).checked, note:$("#cr-n",m).value});
      if($("#cr-b",m).checked) (p.timers||[]).forEach(t2=>{ if(t2.action==="burped jars") t2.date = new Date().toISOString(); });
      if(!c.start) c.start = new Date().toISOString(); save(); closeModal(); sfx.ok(); render(); }; };
  $("#cu-set",w).onclick = () => { const m = modal(`<h2>Dry/cure settings</h2><div class="form-grid" style="margin-top:12px">
      <label class="f">Drying started<input type="date" id="cs-s" value="${c.start?c.start.slice(0,10):""}"></label><label class="f">Moved to jars<input type="date" id="cs-j" value="${c.jarDate?c.jarDate.slice(0,10):""}"></label>
      <label class="f">Wet weight (g)<input type="number" step="any" id="cs-w" value="${c.wetWeight??""}"></label></div>
      <div class="modal-actions"><button class="btn danger" id="cs-r">Reset tracker</button><button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="cs-ok">Save</button></div>`);
    $("#cs-ok",m).onclick = () => { const s = $("#cs-s",m).value, j = $("#cs-j",m).value; c.start = s?new Date(s+"T12:00:00").toISOString():null; c.jarDate = j?new Date(j+"T12:00:00").toISOString():null; c.wetWeight = num($("#cs-w",m).value); save(); closeModal(); render(); };
    $("#cs-r",m).onclick = () => { if(confirm("Clear all dry/cure data for this project?")){ p.cure = null; save(); closeModal(); render(); } }; };
}
function rangeTxtT(t){ if(!t) return "—"; return [t.temp?`${cTo(t.temp[0])}–${cTo(t.temp[1])}${uTemp()}`:"", t.rh?`${t.rh[0]}–${t.rh[1]}% RH`:""].filter(Boolean).join(", "); }

/* ============================ VAULT (pollen, seeds, mothers, clones) ============================ */
const VAULT_TYPES = [["pollen","Pollen","🌼"],["seeds","Seeds","🌰"],["mother","Mothers / keepers","🌿"],["clone","Clones","✂"]];
function renderVault(body, p){ vaultUI(body, p); }
function openVaultModal(){ const m = modal(`<h2>Genetics vault</h2><div id="vh" style="margin-top:10px"></div><div class="modal-actions"><button class="btn primary" data-close>Close</button></div>`, render); vaultUI($("#vh",m), null); }
function vaultUI(host, p){
  S.vault = S.vault || [];
  let filt = "all";
  const w = el(`<div><div class="spread" style="margin-bottom:10px"><div class="chips" id="vf"><span class="chip on" data-v="all">ALL</span>${VAULT_TYPES.map(([k,l,i])=>`<span class="chip" data-v="${k}">${i} ${l}</span>`).join("")}</div>
    <button class="btn primary" id="v-add">＋ Add</button></div><div class="small muted" style="margin-bottom:10px">Shared across all projects. Track pollen and seed stock (with germination tests), the mother plants you keep, and where every clone came from.</div><div class="list" id="vl"></div></div>`);
  host.appendChild(w);
  const draw = () => { const l = $("#vl",w); l.innerHTML = "";
    const items = S.vault.filter(v => filt==="all" || v.type===filt).sort((a,b)=>new Date(b.date)-new Date(a.date));
    if(!items.length) l.appendChild(el(`<div class="glass card empty">Nothing here yet.</div>`));
    items.forEach(v => { const T = VAULT_TYPES.find(t=>t[0]===v.type);
      const tests = v.tests||[], tried = tests.reduce((a,t)=>a+(t.tried||0),0), sprouted = tests.reduce((a,t)=>a+(t.sprouted||0),0);
      const mom = v.motherId && S.vault.find(x=>x.id===v.motherId);
      const kids = S.vault.filter(x=>x.motherId===v.id);
      const row = el(`<div class="li glass" style="cursor:pointer"><span style="font-size:20px">${T?T[2]:"•"}</span><div class="grow">
        <div class="t">${esc(v.name||"Unnamed")} ${v.status&&v.status!=="active"?`<span class="tag">${esc(v.status)}</span>`:""} ${v.hlvd?`<span class="tag ${v.hlvd==="negative"?"a":""}">HLVd ${esc(v.hlvd)}</span>`:""}</div>
        <div class="tiny muted mono">${T?T[1].toUpperCase():""} · ${fmtDate(v.date)}${v.qty!=null?` · ${v.qty} ${esc(v.unit||"")}`:""}${v.storage?` · ${esc(v.storage)}`:""}${tried?` · germ ${Math.round(sprouted/tried*100)}% (${sprouted}/${tried})`:""}${mom?` · from ${esc(mom.name)}`:""}${kids.length?` · ${kids.length} clone batch(es)`:""}${v.type==="clone"&&v.rooted!=null&&v.qty?` · rooted ${v.rooted}/${v.qty}`:""}</div></div><span class="muted">›</span></div>`);
      row.onclick = () => openVaultItem(v, p, draw); l.appendChild(row); });
  };
  $$("#vf .chip",w).forEach(c => c.onclick = () => { $$("#vf .chip",w).forEach(x=>x.classList.remove("on")); c.classList.add("on"); filt = c.dataset.v; draw(); });
  $("#v-add",w).onclick = () => openVaultItem(null, p, draw, filt==="all"?"seeds":filt);
  draw();
}
function openVaultItem(v, p, after, type){
  const isNew = !v; v = v || {id:uid("vt"), type:type||"seeds", name:"", date:new Date().toISOString(), qty:null, unit:"", storage:"", notes:"", tests:[], status:"active", projectId:p?p.id:null};
  const opts = S.strains.slice().sort((a,b)=>sName(a).localeCompare(sName(b))).map(s=>`<option value="${esc(sName(s))}">`).join("");
  const moms = S.vault.filter(x=>x.type==="mother" && x.id!==v.id);
  const m = modal(`<h2>${isNew?"Add to vault":esc(v.name)}</h2><datalist id="vnames">${opts}</datalist>
    <div class="form-grid" style="margin-top:12px">
      <label class="f">Type<select id="vi-t">${VAULT_TYPES.map(([k,l])=>`<option value="${k}" ${v.type===k?"selected":""}>${l}</option>`).join("")}</select></label>
      <label class="f">Strain / cross / name<input type="text" list="vnames" id="vi-n" value="${esc(v.name)}" placeholder="e.g. Gas Mints F2, Pheno #3"></label>
      <label class="f">Date<input type="date" id="vi-d" value="${(v.date||"").slice(0,10)}"></label>
      <label class="f">Quantity<input type="number" step="any" id="vi-q" value="${v.qty??""}"></label>
      <label class="f">Unit<input type="text" id="vi-u" value="${esc(v.unit||"")}" placeholder="seeds, g, vials, plants"></label>
      <label class="f">Storage / location<input type="text" id="vi-s" value="${esc(v.storage||"")}" placeholder="freezer, fridge, tent 2…"></label>
      <label class="f">Status<select id="vi-st">${["active","used up","dead","gifted"].map(s=>`<option ${v.status===s?"selected":""}>${s}</option>`).join("")}</select></label>
      <label class="f">HLVd test<select id="vi-h"><option value="">not tested</option>${["negative","positive"].map(s=>`<option ${v.hlvd===s?"selected":""}>${s}</option>`).join("")}</select></label>
      <label class="f vi-clone">Taken from mother<select id="vi-m"><option value="">—</option>${moms.map(x=>`<option value="${x.id}" ${v.motherId===x.id?"selected":""}>${esc(x.name)}</option>`).join("")}</select></label>
      <label class="f vi-clone">Rooted (of quantity)<input type="number" id="vi-r" value="${v.rooted??""}"></label>
    </div>
    <div id="vi-germ" style="margin-top:12px"><div class="h-label">Germination tests</div><div class="list" id="vi-tests" style="margin:6px 0"></div>
      <div class="row"><input type="number" id="vi-tt" placeholder="tried" style="width:90px"><input type="number" id="vi-ts" placeholder="sprouted" style="width:100px"><button class="btn sm" id="vi-ta">Add test</button></div></div>
    <label class="f" style="margin-top:10px">Notes<textarea id="vi-no">${esc(v.notes||"")}</textarea></label>
    <div class="modal-actions">${isNew?"":`<button class="btn danger" id="vi-del">Delete</button>`}<button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="vi-ok">Save</button></div>`, after);
  const sync = () => { const t = $("#vi-t",m).value; $$(".vi-clone",m).forEach(x=>x.style.display = t==="clone"?"":"none"); $("#vi-germ",m).style.display = (t==="seeds"||t==="pollen")?"":"none"; };
  $("#vi-t",m).onchange = sync; sync();
  const tests = (v.tests||[]).slice();
  const drawT = () => { $("#vi-tests",m).innerHTML = tests.length ? tests.map((t,i)=>`<div class="li"><div class="grow tiny mono">${fmtDate(t.date)} · ${t.sprouted}/${t.tried} sprouted (${t.tried?Math.round(t.sprouted/t.tried*100):0}%)</div><button class="btn sm ghost" data-ti="${i}">✕</button></div>`).join("") : `<div class="tiny muted">No tests yet. Pollen: note seed set from a test pollination.</div>`;
    $$("[data-ti]",m).forEach(b => b.onclick = () => { tests.splice(+b.dataset.ti,1); drawT(); }); };
  drawT();
  $("#vi-ta",m).onclick = () => { const tr = num($("#vi-tt",m).value), sp = num($("#vi-ts",m).value); if(!tr) return toast("Enter how many you tried"); tests.push({date:new Date().toISOString(), tried:tr, sprouted:sp||0}); $("#vi-tt",m).value = $("#vi-ts",m).value = ""; drawT(); };
  $("#vi-ok",m).onclick = () => { Object.assign(v, {type:$("#vi-t",m).value, name:$("#vi-n",m).value.trim(), date:new Date(($("#vi-d",m).value||todayISO())+"T12:00:00").toISOString(), qty:num($("#vi-q",m).value), unit:$("#vi-u",m).value,
      storage:$("#vi-s",m).value, status:$("#vi-st",m).value, hlvd:$("#vi-h",m).value||null, motherId:$("#vi-m",m).value||null, rooted:num($("#vi-r",m).value), notes:$("#vi-no",m).value, tests});
    if(!v.name) return toast("Give it a name"); if(isNew) S.vault.push(v); save(); closeModal(); sfx.ok(); };
  const d = $("#vi-del",m); if(d) d.onclick = () => { if(!confirm("Delete this vault item?")) return; S.vault = S.vault.filter(x=>x!==v); save(); closeModal(); };
}

/* ============================ PHENO HUNT SCORECARDS ============================ */
const DEFAULT_TRAITS = [["vigor","Vigor",1],["structure","Structure",1],["aroma","Aroma intensity",1],["terps","Terpene profile",1.5],["resin","Resin / frost",1],["yield","Yield",1],["resist","Mold & pest resistance",1],["speed","Flowering speed",1],["effect","Potency / effect",1.5]];
function phenoTotals(p){ const ph = p.pheno; const W = ph.traits.reduce((a,t)=>a+t.w,0) || 1;
  return (p.plants||[]).map(pl => { const sc = ph.scores[pl.id]||{}; const done = ph.traits.filter(t=>sc[t.k]!=null);
    const tot = done.length ? done.reduce((a,t)=>a+sc[t.k]*t.w,0)/done.reduce((a,t)=>a+t.w,0)*10 : null; return {pl, tot: tot==null?null:Math.round(tot), done:done.length}; })
    .sort((a,b)=>(b.tot??-1)-(a.tot??-1)); }
function predictedPhenosCard(p){
  const gs = p.goals||[]; if(!gs.length) return null;
  const c = el(`<div class="glass card" style="margin-bottom:12px"><div class="spread"><div class="h-label">Predicted phenotypes</div><button class="btn sm" data-px>Potential × ›</button></div>
    <div class="tiny muted" style="margin-top:4px">Saved from Potential × — these are predictions, not real plants. Grow the cross and score real plants below to see how close they came.</div>
    <div class="px-pred-list">${gs.slice().reverse().map(g=>`<div class="px-pred"><span class="px-flair">🔮 PREDICTED</span>
      <div class="t" style="margin-top:6px"><b>${esc(g.pheno.name)}</b> · ${esc(g.a)} × ${esc(g.b)} <span class="tiny muted">${esc(g.type)}</span> ${gradeChip(g.grade)}</div>
      <div class="tiny muted">${esc(g.pheno.label)}</div>
      <div class="tiny mono" style="margin-top:4px">${Math.round(g.pheno.share*100)}% OF SEEDS · ${g.pheno.auto?"AUTO":`${g.pheno.flower[0]}–${g.pheno.flower[2]} WK`} · THC ${g.pheno.thc[0]}–${g.pheno.thc[2]}%${g.pheno.cbd&&g.pheno.cbd[2]>=1.5?` · CBD ${g.pheno.cbd[0]}–${g.pheno.cbd[2]}%`:""}</div>
      <button class="btn sm ghost" data-gdel="${g.id}" style="margin-top:6px">Remove</button></div>`).join("")}</div></div>`);
  $("[data-px]",c).onclick = () => go({view:"project", id:p.id, tab:"predict"});
  $$("[data-gdel]",c).forEach(b => b.onclick = () => { p.goals = p.goals.filter(x=>x.id!==b.dataset.gdel); save(); render(); });
  return c;
}
function renderPheno(body, p){
  p.pheno = p.pheno || {traits: DEFAULT_TRAITS.map(([k,l,w])=>({k,l,w})), scores:{}, keepers:[]};
  const ph = p.pheno, plants = p.plants||[];
  { const pc = predictedPhenosCard(p); if(pc) body.appendChild(pc); }
  if(!plants.length){ const w = el(`<div class="glass card empty">Pheno scorecards rate individual plants. Split this project into plants first.<br><br><button class="btn primary">🪴 Add plants</button></div>`); body.appendChild(w); $("button",w).onclick = () => openPlants(p); return; }
  const totals = phenoTotals(p);
  const w = el(`<div>
    <div class="spread" style="margin-bottom:10px"><div class="small muted">Score each plant 1–10 per trait. Weights let the traits you care about count more. Total = weighted average × 10 (0–100).</div>
      <div class="row"><button class="btn sm" id="pt-tr">⚖ Traits &amp; weights</button><button class="btn sm" id="pt-pl">🪴 Plants</button></div></div>
    <div class="glass card" style="margin-bottom:12px"><div class="h-label">Ranking</div><div class="list" id="pt-rank" style="margin-top:8px"></div></div>
    <div class="glass card" style="overflow:auto"><table class="score"><thead><tr><th>Plant</th>${ph.traits.map(t=>`<th title="weight ${t.w}">${esc(t.l)}${t.w!==1?` <span class="tiny accent">×${t.w}</span>`:""}</th>`).join("")}<th>Total</th></tr></thead>
      <tbody>${plants.map(pl => { const sc = ph.scores[pl.id]||{}; const tt = totals.find(x=>x.pl===pl);
        return `<tr><td><b>${esc(pl.name)}</b>${ph.keepers.includes(pl.id)?' <span class="accent">★</span>':""}</td>${ph.traits.map(t=>`<td><input type="number" min="1" max="10" data-pl="${pl.id}" data-t="${t.k}" value="${sc[t.k]??""}"></td>`).join("")}<td class="mono accent">${tt.tot??"—"}</td></tr>`; }).join("")}</tbody></table></div>
  </div>`);
  body.appendChild(w);
  const rank = $("#pt-rank",w);
  totals.forEach((x,i) => { const keeper = ph.keepers.includes(x.pl.id); const st = x.pl.strainId && strainById(x.pl.strainId);
    const row = el(`<div class="li"><div class="mono" style="width:28px;color:${i===0&&x.tot!=null?"var(--accent)":"var(--dim)"}">#${i+1}</div><div class="grow"><div class="t">${esc(x.pl.name)} ${st?`<span class="tiny muted">${esc(sName(st))}</span>`:""}</div>
      <div class="bar" style="margin-top:5px"><i style="width:${x.tot||0}%"></i></div><div class="tiny muted mono" style="margin-top:3px">${x.tot!=null?x.tot+" / 100":"not scored"} · ${x.done}/${ph.traits.length} traits</div></div>
      <button class="btn sm ${keeper?"primary":""}">${keeper?"★ Keeper":"☆ Keeper"}</button></div>`);
    $("button",row).onclick = () => { if(keeper){ ph.keepers = ph.keepers.filter(id=>id!==x.pl.id); save(); render(); return; }
      ph.keepers.push(x.pl.id);
      if(confirm(`Mark ${x.pl.name} as a keeper and add it to the Vault as a mother plant?`)){ S.vault = S.vault||[];
        S.vault.push({id:uid("vt"), type:"mother", name:`${st?sName(st)+" ":""}${x.pl.name}`, date:new Date().toISOString(), qty:1, unit:"plant", storage:"", status:"active", notes:`Keeper from ${p.name} — pheno score ${x.tot??"n/a"}`, tests:[], projectId:p.id, strainId:x.pl.strainId||null}); toast("Added to Vault"); }
      save(); sfx.ok(); render(); };
    rank.appendChild(row); });
  $$("input[data-pl]",w).forEach(i => i.onchange = () => { const v = num(i.value); const s = ph.scores[i.dataset.pl] = ph.scores[i.dataset.pl]||{}; s[i.dataset.t] = v==null?null:clamp(Math.round(v),1,10); save(); render(); });
  $("#pt-pl",w).onclick = () => openPlants(p);
  $("#pt-tr",w).onclick = () => { const tr = ph.traits.map(t=>({...t}));
    const m = modal(`<h2>Traits &amp; weights</h2><div class="small muted">Weight 1 = normal. 2 = counts double. 0 = ignored.</div><div class="list" id="tw" style="margin:12px 0"></div>
      <div class="row"><input type="text" id="tw-n" placeholder="New trait (e.g. Bag appeal)" style="flex:1"><button class="btn" id="tw-a">Add</button></div>
      <div class="modal-actions"><button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="tw-ok">Save</button></div>`);
    const drawW = () => { $("#tw",m).innerHTML = tr.map((t,i)=>`<div class="li"><div class="grow">${esc(t.l)}</div><input type="number" step=".5" min="0" max="5" value="${t.w}" data-wi="${i}" style="width:80px"><button class="btn sm ghost" data-wd="${i}">✕</button></div>`).join("");
      $$("[data-wi]",m).forEach(x => x.oninput = () => tr[+x.dataset.wi].w = num(x.value)??0); $$("[data-wd]",m).forEach(x => x.onclick = () => { tr.splice(+x.dataset.wd,1); drawW(); }); };
    drawW();
    $("#tw-a",m).onclick = () => { const n = $("#tw-n",m).value.trim(); if(!n) return; tr.push({k:"t_"+norm(n)+Date.now().toString(36).slice(-3), l:n, w:1}); $("#tw-n",m).value = ""; drawW(); };
    $("#tw-ok",m).onclick = () => { ph.traits = tr; save(); closeModal(); render(); }; };
}

/* ============================ WARPS (grow progress) + PILLARS ============================ */
function growPlan(p){
  const pl = p.plan || {};
  let flowerW = pl.flowerWeeks, src = pl.flowerWeeks ? "your plan" : null;
  if(!flowerW){ const st = (p.plants||[]).map(x=>x.strainId&&strainById(x.strainId)).find(Boolean);
    const fw = st && get(st,"growth.flowering_weeks"); if(fw && (fw.max||fw.min)){ flowerW = Math.round(fw.max||fw.min); src = "strain flowering time ("+sName(st)+")"; } }
  if(!flowerW){ flowerW = 9; src = "default"; }
  const seedW = pl.seedlingWeeks ?? 2, vegW = pl.vegWeeks ?? 4;
  const stageDays = p.mode==="breed" ? {planning:30, pollinating:14, seeding:56, harvested:14, stored:30}
    : {seedling:seedW*7, veg:vegW*7, flower:flowerW*7, dry:10, cure:28, done:7};
  let totalWeeks = seedW + vegW + flowerW;
  const harvest = (p.timers||[]).find(t => t.kind==="until" && /harvest|chop/i.test(t.label));
  if(harvest && p.mode!=="breed"){ totalWeeks = Math.max(1, Math.ceil(daysBetween(p.started, harvest.date)/7)); src = "your Harvest countdown"; }
  if(p.mode==="breed") totalWeeks = pl.totalWeeks || 20;
  return {seedW, vegW, flowerW, stageDays, totalWeeks, src};
}
function warpInfo(p){
  const now = new Date(), d = Math.max(0, daysBetween(p.started, now)), plan = growPlan(p);
  const stageDay = p.stageDates && p.stageDates[p.stage] ? Math.max(0, daysBetween(p.stageDates[p.stage], now)) : d;
  const sd = plan.stageDays[p.stage] || 30;
  const week = Math.floor(d/7) + 1, wd = now.getDay() + 1; // Sunday = 1
  const DN = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const totalD = plan.totalWeeks*7;
  return {
    weekday:{cur:wd, label:`${DN[wd-1]} · day ${wd} of 7 this week`},
    weeks:{n:plan.totalWeeks, cur:week, frac:(d+1)/totalD, over: d+1 > totalD, label:`Week ${week} of ${plan.totalWeeks} · ${Math.min(100,Math.round((d+1)/totalD*100))}%${d+1>totalD?" — past the planned harvest":""}`},
    stage:{n:sd, cur:stageDay, frac:Math.max(stageDay,0.5)/sd, over: stageDay > sd, label:`${(p.stage||"").toUpperCase()} · D${stageDay} of ~${sd}${stageDay<sd?` · ~${sd-stageDay} left`:" · past plan"}`},
    plan, stageDay
  };
}
/* Outer year dial: 12 long ticks = months (January at 12 o'clock), 9 short ticks after each month ≈ 3 days each.
   The next watering / feeding glows on its tick (blue / orange), the one after that glows dimmer; overdue = red pulse. */
function dialTick(d){ d = new Date(d); const m = d.getMonth(), dim = new Date(d.getFullYear(), m+1, 0).getDate();
  return m*10 + clamp(1 + Math.floor((d.getDate()-1)*9/dim), 1, 9); }
function yearDialSVG(C, timers){
  const now = new Date(), curM = now.getMonth(), today = dialTick(now), r1 = 299;
  const ang = i => i/120*Math.PI*2 - Math.PI/2;
  const line = (i, rIn, rOut, attrs, off) => { const a = ang(i), ox = off ? -Math.sin(a)*off : 0, oy = off ? Math.cos(a)*off : 0;
    return `<line x1="${(C+rOut*Math.cos(a)+ox).toFixed(1)}" y1="${(C+rOut*Math.sin(a)+oy).toFixed(1)}" x2="${(C+rIn*Math.cos(a)+ox).toFixed(1)}" y2="${(C+rIn*Math.sin(a)+oy).toFixed(1)}" ${attrs}/>`; };
  // schedule glows
  const marks = new Map(); // tick -> [{col, level, over}]
  (timers||[]).forEach(t => { if(t.kind!=="until" || !(t.action==="watered"||t.action==="fed")) return;
    const col = t.action==="watered" ? WATER_COL : FEED_COL, due = new Date(t.date), over = due < new Date(now.toDateString());
    const nextT = dialTick(due), after = t.every ? dialTick(new Date(due.getTime() + t.every*DAY)) : null;
    const add = (k, level) => { const arr = marks.get(k) || []; const same = arr.find(x=>x.col===col); if(same){ same.level = Math.min(same.level, level); same.over = same.over||(level===1&&over); } else arr.push({col, level, over: level===1 && over}); marks.set(k, arr); };
    add(nextT, 1); if(after!=null && after!==nextT) add(after, 2); });
  let g = `<g class="ydial" style="pointer-events:none">`;
  for(let i=0;i<120;i++){
    const mon = i%10===0, m = Math.floor(i/10);
    if(mon){ const cls = m===curM ? "yt-mon cur" : m<curM ? "yt-mon past" : "yt-mon";
      g += line(i, 287, r1, `class="${cls}" stroke-width="${m===curM?3:1.8}" stroke-linecap="round"${m===curM?' filter="url(#hglow)"':""}`); continue; }
    const lit = m===curM && i<=today;
    g += line(i, 293, r1, `class="yt ${lit?"lit":""} ${i===today?"now":""}" stroke-width="1.3"`);
  }
  marks.forEach((arr, k) => { const two = arr.length > 1;
    arr.forEach((x, j) => { const off = two ? (j?2.2:-2.2) : 0, col = x.over ? "var(--bad)" : x.col;
      g += line(k, 284, r1+3, `class="yglow ${x.level===1?"next":"after"} ${x.over?"over":""}" stroke="${col}" stroke-width="${two?3:4}" stroke-linecap="round"${x.level===1?' filter="url(#hglow)"':""}`, off); }); });
  return g + `</g>`;
}
function heptaSVG(C, R, w){
  // 7 wedges from the center to the vertices; Sunday's wedge is centered at the top (12 o'clock), going clockwise
  const V = i => { const a = -Math.PI/2 - Math.PI/7 + i*2*Math.PI/7; return [C + R*Math.cos(a), C + R*Math.sin(a)]; };
  let s = `<g class="hepta" style="pointer-events:none">`;
  for(let i=0;i<7;i++){ const [x0,y0] = V(i), [x1,y1] = V(i+1), lit = i < w.cur, today = i === w.cur-1;
    s += `<path d="M${C} ${C} L${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)} Z" class="hw ${today?"today":lit?"lit":""}"/>`; }
  const pts = Array.from({length:7},(_,i)=>V(i).map(n=>n.toFixed(1)).join(",")).join(" ");
  return s + `<polygon points="${pts}" class="hw-edge"/></g>`;
}
function metersHTML(p, WI){
  const wk = WI.weeks, st = WI.stage, plan = WI.plan;
  const ticks = Array.from({length:Math.max(0,wk.n-1)},(_,i)=>`<i class="m-tick" style="left:${((i+1)/wk.n*100).toFixed(2)}%"></i>`).join("");
  const stages = Object.keys(plan.stageDays), si = stages.indexOf(p.stage), tot = stages.reduce((a,k)=>a+plan.stageDays[k],0);
  const segs = stages.map((k,i) => { const f = i<si ? 1 : i===si ? clamp(st.frac,0,1) : 0;
    return `<div class="m-seg ${i<si?"done":i===si?"cur":""} ${i===si&&st.over?"over":""}" style="flex:${plan.stageDays[k]}"><b style="width:${(f*100).toFixed(1)}%"></b>${i===si?`<span>${esc(k)}</span>`:""}</div>`; }).join("");
  return `<button class="meter" data-meter="weeks"><div class="m-head"><span class="h-label">Grow weeks</span><span class="mono tiny ${wk.over?"bad":""}">WK ${wk.cur} / ${wk.n}</span></div>
      <div class="m-track"><b style="width:${(clamp(wk.frac,0,1)*100).toFixed(2)}%" class="${wk.over?"over":""}"></b>${ticks}<i class="m-harvest"></i></div></button>
    <button class="meter" data-meter="stage"><div class="m-head"><span class="h-label">Stage</span><span class="mono tiny ${st.over?"bad":""}">${esc(st.label)}</span></div>
      <div class="m-stages">${segs}</div></button>`;
}
function pillarScores(p){
  const since = Date.now() - 14*DAY, ents = (p.entries||[]).filter(e => new Date(e.date).getTime() >= since);
  const score = keys => { let n=0, ok=0; const bad = []; ents.forEach(e => keys.forEach(k => { const r = targetFor(p,k,e.stage); if(r && e[k]!=null){ n++; if(e[k]>=r[0] && e[k]<=r[1]) ok++; else bad.push(`${fmtDate(e.date)}: ${k==="temp"?"temp "+cTo(e[k])+uTemp():k==="rh"?"RH "+e[k]+"%":k.toUpperCase()+" "+e[k]} (target ${rangeText(k,r)})`); } })); return {pct: n?Math.round(ok/n*100):null, n, bad}; };
  const ts = (p.timers||[]).filter(t => t.every && (t.kind==="since" || t.action));
  const late = ts.filter(t => timerState(t).over);
  return {
    climate: Object.assign(score(["temp","rh"]), {label:"Climate", hint:"Temperature & humidity readings inside the stage targets (last 14 days)"}),
    feeding: Object.assign(score(["ph","ec"]), {label:"Feeding", hint:"pH & EC readings inside the targets for your medium and stage (last 14 days)"}),
    care: {label:"Care", hint:"\"Days since\" timers that are on schedule right now", pct: ts.length?Math.round((ts.length-late.length)/ts.length*100):null, n:ts.length, bad: late.map(t=>`${t.label}: ${timerState(t).value} days (target every ${t.every})`)}
  };
}
function pillarCard(p, onOpen){
  const P = pillarScores(p);
  const g = (x) => { const v = x.pct, col = v==null?"var(--faint)":v>=80?"var(--good)":v>=50?"var(--warn)":"var(--bad)", R = 26, L = 2*Math.PI*R, f = v==null?0:v/100;
    return `<button class="pillar" data-pil="${x.label}"><svg viewBox="0 0 70 70" width="70" height="70"><circle cx="35" cy="35" r="${R}" fill="none" stroke="var(--gridline)" stroke-width="7"/>
      <circle cx="35" cy="35" r="${R}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(L*f).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 35 35)" style="filter:drop-shadow(0 0 4px ${col})"/>
      <text x="35" y="39" text-anchor="middle" font-family="var(--mono)" font-size="14" fill="var(--text)">${v==null?"—":v+"%"}</text></svg><span class="tiny mono">${x.label.toUpperCase()}</span></button>`; };
  const c = el(`<div class="glass card"><div class="spread"><div class="h-label">Pillars</div><span class="tiny muted mono">tap for details</span></div><div class="pillars">${g(P.climate)}${g(P.feeding)}${g(P.care)}</div></div>`);
  $$("[data-pil]",c).forEach(b => b.onclick = () => { const x = [P.climate,P.feeding,P.care].find(q=>q.label===b.dataset.pil); onOpen(x); });
  return c;
}

/* ============================ POTENTIAL × (cross predictor) ============================ */
const GRADE_COL = {A:"#4aa8ff", B:"#3fd07a", C:"#3fd07a", D:"#ff5a6a", F:"#ff5a6a"}; // blue = A · green = B/C · red = D/F
const PX_COL = {A:"#b06bff", B:"#ffd23f"}; // parent dot colours in the Punnett square
const PHENO_COLS = ["#4aa8ff","#ff9a3c","#3fd07a","#c77dff","#ff5a8a","#e8d44d"];
let PX_TIMER = null;
const allPlants = () => S.projects.flatMap(pr => (pr.plants||[]).map(pl => ({pr, pl})));
function pxResolve(ref){
  if(!ref) return null;
  if(ref.kind==="plant"){ const pr = project(ref.projectId); const pl = pr && (pr.plants||[]).find(x=>x.id===ref.plantId); if(!pl) return null;
    const st = pl.strainId && strainById(pl.strainId);
    const s = st || (() => { const b = blankStrain(); b.identity.name = pl.name; return b; })();
    return {ref, strain:s, plant:pl, project:pr, label:`${pl.name}${st?" · "+sName(st):""}`, measured: pl.measured||null}; }
  const s = strainById(ref.id); if(!s) return null;
  return {ref, strain:s, label: sName(s) + (ref.ver ? ` (${ref.ver.split(/[:(]/)[0].trim()} version)` : ""), measured:null};
}
function pxProfile(r){
  const P = window.BBG_PREDICT.profile(r.strain, {findByName: findStrainByName, measured: r.measured, label: r.label, plant: !!r.plant});
  if(r.ref.ver){ P.grade = {letter:"D", pct: Math.min(P.grade.pct, 45)}; P.weak = true; P.flower.sd *= 1.5; P.total.sd *= 1.5; }
  return P;
}
function pxGradeOf(s, measured){ return window.BBG_PREDICT.predictorGrade(s, measured); }
const gradeChip = (g, big) => `<span class="px-grade ${big?"big":""}" style="--gc:${GRADE_COL[g]}">${g}</span>`;

function renderPredict(body, p){
  if(PX_TIMER){ clearInterval(PX_TIMER); PX_TIMER = null; }
  const st = p.predict = Object.assign({a:null, b:null, type:"F1", bxTo:"A", chart:"radar", fem:null, goal:null, filter:"all", q:"", sq:"chem", seeds:10}, p.predict||{});
  p.goals = p.goals || [];
  const w = el(`<div class="px">
    <div class="glass card px-list">
      <div class="h-label">Strains</div>
      <input type="search" id="px-q" placeholder="Search strains or plants…" value="${esc(st.q)}" style="margin-top:8px">
      <div class="chips" id="px-f" style="margin-top:8px">${[["all","All"],["user","Mine"],["library","Library"],["pc","Potential ×"],["plants","My plants"]].map(([k,l])=>`<span class="chip ${st.filter===k?"on":""}" data-v="${k}">${l}</span>`).join("")}</div>
      <div class="tiny muted" style="margin:8px 0 4px">Drag onto (A) or (B) — or tap to fill the next empty square. The letter is each strain's data grade.</div>
      <div class="px-items" id="px-items"></div>
    </div>
    <div class="px-main">
      <div class="glass bracket card">
        <div class="px-slots">
          <div class="px-slot" data-slot="a" id="px-a"></div>
          <div class="px-x">×</div>
          <div class="px-slot" data-slot="b" id="px-b"></div>
          <div class="px-square" id="px-sq"></div>
        </div>
        <div class="row" style="margin-top:14px;flex-wrap:wrap;gap:10px">
          <span class="h-label">Cross</span>
          <div class="chips" id="px-type">${[["F1","F1 · A × B"],["F2","F2 · F1 × F1"],["BX","BX · back to a parent"],["S1","S1 · self A"]].map(([k,l])=>`<span class="chip ${st.type===k?"on":""}" data-v="${k}">${l}</span>`).join("")}</div>
          <div class="chips" id="px-bx" style="${st.type==="BX"?"":"display:none"}"><span class="chip ${st.bxTo==="A"?"on":""}" data-v="A">back to (A)</span><span class="chip ${st.bxTo==="B"?"on":""}" data-v="B">back to (B)</span></div>
        </div>
      </div>
      <div id="px-out"></div>
    </div>
  </div>`);
  body.appendChild(w);

  // ---------- list ----------
  const items = $("#px-items", w);
  function listData(){
    const q = norm(st.q);
    if(st.filter==="plants") return allPlants().filter(({pr,pl}) => !q || norm(pl.name+" "+(pl.strainId&&strainById(pl.strainId)?sName(strainById(pl.strainId)):"")+" "+pr.name).includes(q))
      .map(({pr,pl}) => { const s = pl.strainId && strainById(pl.strainId); return {key:`p:${pr.id}:${pl.id}`, name: pl.name, sub: `${s?sName(s)+" · ":""}${pr.name}`, g: pxGradeOf(s||blankStrain(), pl.measured).letter, plant:true}; });
    return S.strains.filter(s => (st.filter==="all" || (st.filter==="pc" ? get(s,"user_fields.potential_crossing") : s.source===st.filter)) &&
        (!q || norm(sName(s)).includes(q) || (get(s,"identity.aliases")||[]).some(a=>norm(a).includes(q))))
      .sort((a,b) => (get(b,"user_fields.potential_crossing")?1:0) - (get(a,"user_fields.potential_crossing")?1:0) || sName(a).localeCompare(sName(b)))
      .map(s => ({key:`s:${s.id}`, name: sName(s), sub: [get(s,"identity.breeder"), s.source==="user"?"mine":null, get(s,"user_fields.potential_crossing")?"potential ×":null].filter(Boolean).join(" · "), g: pxGradeOf(s).letter}));
  }
  function drawList(){
    const d = listData();
    items.innerHTML = d.length ? d.slice(0, 400).map(x => `<div class="px-item" data-k="${esc(x.key)}">${gradeChip(x.g)}<div class="grow"><div class="t">${esc(x.name)}</div>${x.sub?`<div class="tiny muted">${esc(x.sub)}</div>`:""}</div>${x.plant?'<span class="tag a">plant</span>':""}</div>`).join("") + (d.length>400?`<div class="tiny muted" style="padding:8px">+${d.length-400} more — search to narrow</div>`:"")
      : `<div class="tiny muted" style="padding:10px">${st.filter==="plants" ? "No plants yet. Split a project into plants (Pheno tab → Plants) to use a specific plant as a parent." : "Nothing matches."}</div>`;
  }
  $("#px-q", w).oninput = e => { st.q = e.target.value; drawList(); };
  $$("#px-f .chip", w).forEach(c => c.onclick = () => { st.filter = c.dataset.v; $$("#px-f .chip", w).forEach(x=>x.classList.toggle("on", x===c)); drawList(); save(); });
  drawList();

  const keyToRef = k => { const a = k.split(":"); return a[0]==="p" ? {kind:"plant", projectId:a[1], plantId:a[2]} : {kind:"strain", id:a[1]}; };
  function assign(slot, ref){
    if(ref.kind==="strain"){ const s = strainById(ref.id);
      const dupes = S.strains.filter(x => x!==s && (norm(sName(x))===norm(sName(s)) || (get(x,"identity.aliases")||[]).some(a=>norm(a)===norm(sName(s)))));
      const vers = get(s,"identity.other_versions")||[];
      if(dupes.length || vers.length) return askVersion(slot, s, dupes, vers);
    }
    setSlot(slot, ref);
  }
  function setSlot(slot, ref){ st[slot] = ref; if(slot==="a" && st.type==="S1"){} save(); sfx.tap && sfx.tap(); update(); }
  function askVersion(slot, s, dupes, vers){
    const opts = [s, ...dupes];
    const m = modal(`<h2>Which “${esc(sName(s))}”?</h2><div class="small muted">This name covers more than one plant. Pick the one you mean so the prediction uses the right data.</div>
      <div class="list" style="margin-top:12px">${opts.map((x,i)=>{ const g = pxGradeOf(x).letter; return `<button class="li glass" data-o="${i}" style="text-align:left;cursor:pointer">${gradeChip(g)}<div class="grow"><div class="t">${esc(sName(x))} <span class="tiny muted">${x.source==="user"?"· mine":"· library"}</span></div>
        <div class="tiny muted">${esc([get(x,"identity.breeder"), [get(x,"lineage.mother.name"), get(x,"lineage.father.name")].filter(Boolean).join(" × ")].filter(Boolean).join(" · ")||"no lineage")}</div></div></button>`; }).join("")}
      ${vers.map((v,i)=>`<button class="li glass" data-v="${i}" style="text-align:left;cursor:pointer">${gradeChip("D")}<div class="grow"><div class="t">${esc(v)}</div><div class="tiny muted">Other version — the library has no numbers for it, so predictions use the main entry's data with wider ranges (grade D).</div></div></button>`).join("")}</div>
      <div class="modal-actions"><button class="btn ghost" data-close>Cancel</button></div>`);
    $$("[data-o]", m).forEach(b => b.onclick = () => { closeModal(true); setSlot(slot, {kind:"strain", id: opts[+b.dataset.o].id}); });
    $$("[data-v]", m).forEach(b => b.onclick = () => { closeModal(true); setSlot(slot, {kind:"strain", id: s.id, ver: vers[+b.dataset.v]}); });
  }
  function nextSlot(){ return !st.a ? "a" : (st.type!=="S1" && !st.b) ? "b" : (st.type==="S1" ? "a" : "b"); }

  // drag (mouse / pen) + tap
  let drag = null;
  if(pxMove) removeEventListener("pointermove", pxMove); if(pxUp) removeEventListener("pointerup", pxUp);
  items.addEventListener("pointerdown", e => { const it = e.target.closest(".px-item"); if(!it) return;
    drag = {k: it.dataset.k, x: e.clientX, y: e.clientY, it, moved:false, ghost:null, type:e.pointerType}; });
  addEventListener("pointermove", pxMove = e => { if(!drag) return; if(drag.type==="touch") return;
    if(!drag.moved && Math.hypot(e.clientX-drag.x, e.clientY-drag.y) > 6){ drag.moved = true; drag.ghost = el(`<div class="px-ghost glass">${drag.it.innerHTML}</div>`); document.body.appendChild(drag.ghost); }
    if(drag.moved){ drag.ghost.style.left = (e.clientX+12)+"px"; drag.ghost.style.top = (e.clientY+8)+"px";
      $$(".px-slot", w).forEach(sl => { const r = sl.getBoundingClientRect(); sl.classList.toggle("hot", e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom && !sl.classList.contains("off")); }); } });
  addEventListener("pointerup", pxUp = e => { if(!drag) return; const d = drag; drag = null;
    $$(".px-slot", w).forEach(sl => sl.classList.remove("hot"));
    if(d.ghost) d.ghost.remove();
    if(d.moved){ const t = document.elementFromPoint(e.clientX, e.clientY); const sl = t && t.closest && t.closest(".px-slot"); if(sl && !sl.classList.contains("off")) assign(sl.dataset.slot, keyToRef(d.k)); }
    else if(Math.hypot(e.clientX-d.x, e.clientY-d.y) < 8) assign(nextSlot(), keyToRef(d.k)); });

  // ---------- slots ----------
  $$(".px-slot", w).forEach(sl => sl.onclick = ev => { if(sl.classList.contains("off")) return;
    if(ev.target.closest("[data-clear]")){ st[sl.dataset.slot] = null; save(); update(); return; }
    if(ev.target.closest("[data-meas]")) return openMeasured(st[sl.dataset.slot]);
    openPicker(sl.dataset.slot); });
  function openPicker(slot){
    const m = modal(`<h2>Pick parent (${slot.toUpperCase()})</h2><input type="search" id="pp-q" placeholder="Search strains or plants…" style="margin-top:10px"><div class="list px-pick" id="pp-l" style="margin-top:10px;max-height:52vh;overflow:auto"></div><div class="modal-actions"><button class="btn ghost" data-close>Cancel</button></div>`);
    const draw = () => { const q = norm($("#pp-q",m).value);
      const rows = [...allPlants().filter(({pr,pl}) => !q || norm(pl.name+" "+pr.name).includes(q)).map(({pr,pl}) => ({k:`p:${pr.id}:${pl.id}`, n: pl.name, sub: "plant · "+pr.name, g: pxGradeOf((pl.strainId&&strainById(pl.strainId))||blankStrain(), pl.measured).letter})),
        ...S.strains.filter(s => !q || norm(sName(s)).includes(q)).sort((a,b)=>sName(a).localeCompare(sName(b))).map(s => ({k:`s:${s.id}`, n: sName(s), sub: get(s,"identity.breeder")||"", g: pxGradeOf(s).letter}))].slice(0, 250);
      $("#pp-l",m).innerHTML = rows.map(r => `<button class="li glass" data-k="${esc(r.k)}" style="text-align:left;cursor:pointer">${gradeChip(r.g)}<div class="grow"><div class="t">${esc(r.n)}</div><div class="tiny muted">${esc(r.sub)}</div></div></button>`).join("");
      $$("[data-k]",m).forEach(b => b.onclick = () => { closeModal(true); assign(slot, keyToRef(b.dataset.k)); }); };
    $("#pp-q",m).oninput = draw; draw(); setTimeout(()=>{ const i = $("#pp-q",m); i && i.focus(); }, 50);
  }
  function openMeasured(ref){
    const r = pxResolve(ref); if(!r || !r.plant) return; const me = r.plant.measured || {};
    const m = modal(`<h2>Measured traits · ${esc(r.plant.name)}</h2><div class="small muted">What this exact plant showed. The predictor uses these instead of the strain's averages. Leave blank what you don't know.</div>
      <div class="form-grid" style="margin-top:12px">
        <label class="f">THC / CBD type<select id="me-t"><option value="">unknown</option>${["I","II","III","IV"].map(t=>`<option ${me.type===t?"selected":""} value="${t}">Type ${t}</option>`).join("")}</select></label>
        <label class="f">THC % (lab)<input type="number" step=".1" id="me-thc" value="${me.thc??""}"></label>
        <label class="f">CBD % (lab)<input type="number" step=".1" id="me-cbd" value="${me.cbd??""}"></label>
        <label class="f">Flowering (weeks)<input type="number" step=".5" id="me-fl" value="${me.flower??""}"></label>
        <label class="f">Flowering trigger<select id="me-au"><option value="">from strain</option><option value="0" ${me.auto===false?"selected":""}>photoperiod</option><option value="1" ${me.auto===true?"selected":""}>autoflower</option></select></label>
      </div><div class="modal-actions"><button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="me-ok">Save</button></div>`);
    $("#me-ok",m).onclick = () => { const au = $("#me-au",m).value;
      r.plant.measured = {type: $("#me-t",m).value||null, thc: num($("#me-thc",m).value), cbd: num($("#me-cbd",m).value), flower: num($("#me-fl",m).value), auto: au===""?null:au==="1"};
      save(); closeModal(true); sfx.ok(); update(); };
  }

  // cross type
  $$("#px-type .chip", w).forEach(c => c.onclick = () => { st.type = c.dataset.v; $$("#px-type .chip", w).forEach(x=>x.classList.toggle("on", x===c)); $("#px-bx",w).style.display = st.type==="BX"?"":"none"; save(); update(); });
  $$("#px-bx .chip", w).forEach(c => c.onclick = () => { st.bxTo = c.dataset.v; $$("#px-bx .chip", w).forEach(x=>x.classList.toggle("on", x===c)); save(); update(); });

  // ---------- Punnett square ----------
  const sqHost = $("#px-sq", w);
  function alleles(P, gene){ if(!P) return null;
    if(gene==="chem") return ({I:["BT","BT"], II:["BT","BD"], III:["BD","BD"], IV:["B0","B0"]})[P.type];
    return P.auto ? ["a","a"] : P.pAa>=1 ? ["A","a"] : P.pAa>0 ? ["A","a?"] : ["A","A"]; }
  function drawSquare(PA, PB){
    const gene = st.sq, aa = alleles(PA, gene), bb = st.type==="S1" ? aa : alleles(PB, gene);
    const cell = (i,j) => { if(!aa || !bb) return ""; const g = [aa[i], bb[j]];
      if(gene==="chem"){ const t = {"BTBT":"I","BTBD":"II","BDBT":"II","BDBD":"III","B0B0":"IV"}[g.join("")] || (g.includes("BT")?"I":g.includes("BD")?"III":"IV"); return `<b>${g.join("/")}</b><span>Type ${t}</span>`; }
      const auto = g.every(x=>x.startsWith("a")); return `<b>${g.join("/").replace("?","")}</b><span>${auto?"auto":"photo"}</span>`; };
    const cls = (i,j) => { if(!aa||!bb) return ""; const g = [aa[i], bb[j]]; return gene==="chem" ? ("t-"+(g.includes("BT")&&g.includes("BD")?"II":g.every(x=>x==="BT")?"I":g.every(x=>x==="BD")?"III":g.includes("BT")?"I":"III")) : (g.every(x=>x.startsWith("a"))?"t-auto":""); };
    sqHost.innerHTML = `<div class="spread" style="margin-bottom:6px"><span class="h-label">Punnett square</span><div class="chips"><span class="chip sm ${gene==="chem"?"on":""}" data-g="chem">THC / CBD gene</span><span class="chip sm ${gene==="auto"?"on":""}" data-g="auto">Auto gene</span></div></div>
      <div class="pq">
        <div class="pq-c"></div><div class="pq-h" style="color:${PX_COL.B}">${bb?esc(bb[0]):"?"}</div><div class="pq-h" style="color:${PX_COL.B}">${bb?esc(bb[1]):"?"}</div>
        <div class="pq-h" style="color:${PX_COL.A}">${aa?esc(aa[0]):"?"}</div><div class="pq-cell ${cls(0,0)}">${cell(0,0)}</div><div class="pq-cell ${cls(0,1)}">${cell(0,1)}</div>
        <div class="pq-h" style="color:${PX_COL.A}">${aa?esc(aa[1]):"?"}</div><div class="pq-cell ${cls(1,0)}">${cell(1,0)}</div><div class="pq-cell ${cls(1,1)}">${cell(1,1)}</div>
        ${PA?`<i class="pq-dot" id="pq-da" style="background:${PX_COL.A};box-shadow:0 0 10px ${PX_COL.A}"></i>`:""}${PB||st.type==="S1"&&PA?`<i class="pq-dot" id="pq-db" style="background:${PX_COL.B};box-shadow:0 0 10px ${PX_COL.B}"></i>`:""}
      </div>
      <div class="tiny muted" style="margin-top:6px">${!PA&&!PB?"Pick a strain to start.":gene==="chem"?"BT = THC, BD = CBD, B0 = CBG. Each seed gets one from each side.":"Auto is recessive: only a/a seeds autoflower. a? = may carry it."}${st.type==="F2"||st.type==="BX"?" Shown for the first cross (A × B).":""}</div>`;
    $$("[data-g]", sqHost).forEach(c => c.onclick = () => { st.sq = c.dataset.g; save(); drawSquare(PA, PB); });
    const cells = $$(".pq-cell", sqHost), grid = $(".pq", sqHost);
    const move = () => { if(!grid.isConnected){ clearInterval(PX_TIMER); PX_TIMER = null; return; }
      const gr = grid.getBoundingClientRect(); const used = new Set();
      ["#pq-da","#pq-db"].forEach(id => { const d = $(id, sqHost); if(!d) return; let k; do { k = Math.floor(Math.random()*4); } while(used.has(k) && used.size < 4); used.add(k);
        const r = cells[k].getBoundingClientRect(), A = id==="#pq-da";
        const x = A ? r.left-gr.left + 6 : r.right-gr.left - 20, y = A ? r.top-gr.top + 6 : r.bottom-gr.top - 20;
        d.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; }); };
    if(PX_TIMER) clearInterval(PX_TIMER);
    requestAnimationFrame(move); if(!document.body.classList.contains("low-power")) PX_TIMER = setInterval(move, 1100);
  }

  // ---------- main update ----------
  function slotHTML(slot, r, P){
    const off = slot==="b" && st.type==="S1";
    const sl = $("#px-"+slot, w); sl.classList.toggle("off", off); sl.classList.toggle("set", !!r);
    sl.style.setProperty("--gc", r ? GRADE_COL[P.grade.letter] : "var(--line)");
    if(off){ sl.innerHTML = `<div class="tiny muted">S1 = (A) pollinates itself</div>`; return; }
    if(!r){ sl.innerHTML = `<div class="px-plus">＋</div><div class="tiny muted">(${slot.toUpperCase()}) drop or tap to pick</div>`; return; }
    sl.innerHTML = `<button class="px-clear" data-clear title="Remove">✕</button><div class="px-dot" style="background:${PX_COL[slot.toUpperCase()]}"></div>
      ${gradeChip(P.grade.letter, true)}<div class="px-name">${esc(r.label)}</div>
      <div class="tiny muted">${esc(window.BBG_PREDICT.TYPE_LABEL[P.type])}${P.assumed?" (assumed)":""} · ${P.auto?"auto":"photo"} · ${P.flower.known?P.flower.mu.toFixed(1)+" wk":"flowering ?"}</div>
      <div class="tiny" style="color:${GRADE_COL[P.grade.letter]};margin-top:2px">data ${P.grade.pct}%${P.weak?" · low data, wider ranges":""}</div>
      ${r.plant?`<button class="btn sm" data-meas style="margin-top:6px">✎ Measured traits${r.measured&&Object.values(r.measured).some(v=>v!=null&&v!=="")?" ✓":""}</button>`:""}`;
  }
  function update(){
    const ra = pxResolve(st.a), rb = pxResolve(st.b);
    if(st.a && !ra) st.a = null; if(st.b && !rb) st.b = null;
    const PA = ra && pxProfile(ra), PB = rb && pxProfile(rb);
    slotHTML("a", ra, PA); slotHTML("b", rb, PB);
    drawSquare(PA, PB);
    const out = $("#px-out", w);
    const ready = PA && (st.type==="S1" || PB);
    if(!ready){ out.innerHTML = `<div class="glass card muted small" style="margin-top:12px">${PA||PB?"Add the other parent to see the prediction.":"Pick two strains (or your own plants) to see what their seeds will likely grow into."}</div>` + notesHTML(); return; }
    const R = window.BBG_PREDICT.predict(PA, st.type==="S1"?PA:PB, {type: st.type, bxTo: st.bxTo, n: 1000, seed: 20261209});
    st.last = {grade: R.grade};
    const ov = R.overall, typeLine = Object.entries(ov.types).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${Math.round(v*100)}% Type ${k}`).join(" · ");
    const goal = st.goal && R.phenos.find(g => g.key===st.goal);
    const fem = st.fem ?? (st.type==="S1");
    out.innerHTML = `
      <div class="glass card" style="margin-top:12px"><div class="spread"><div><div class="h-label">Prediction · ${st.type}${st.type==="BX"?` back to (${st.bxTo})`:""} · 1,000 simulated seeds</div>
        <div class="small" style="margin-top:6px">${esc(typeLine)} · ${ov.autoPct>.005?Math.round(ov.autoPct*100)+"% autos":"no autos"}${ov.flower?` · flowering ${ov.flower[0]}–${ov.flower[2]} wk`:""} · THC ${ov.thc[0]}–${ov.thc[2]}%</div></div>
        <div style="text-align:center">${gradeChip(R.grade, true)}<div class="tiny muted">prediction grade</div></div></div>
        ${(PA.weak||(PB&&PB.weak&&st.type!=="S1"))?`<div class="tiny" style="color:${GRADE_COL.D};margin-top:8px">⚠ A parent has a low data grade, so the ranges are wider. Research it (Settings → Research template) for a sharper prediction.</div>`:""}</div>
      <div class="px-res">
        <div class="glass card"><div class="spread"><div class="h-label">Top ${R.phenos.length} phenotypes</div><div class="chips"><span class="chip sm ${st.chart==="radar"?"on":""}" data-c="radar">Radar</span><span class="chip sm ${st.chart==="tri"?"on":""}" data-c="tri">Triangle</span></div></div>
          <div id="px-chart" style="margin-top:8px"></div>
          ${R.otherShare>.005?`<div class="tiny muted">Other mixes: ${Math.round(R.otherShare*100)}% of seeds.</div>`:""}</div>
        <div class="px-cards">${R.phenos.map((g,i)=>`<div class="glass card px-card ${st.goal===g.key?"goal":""}" data-k="${esc(g.key)}" style="--pc:${PHENO_COLS[i]}">
          <div class="spread"><b style="color:${PHENO_COLS[i]}">● ${g.name}</b><span class="px-share">${Math.round(g.share*100)}%</span></div>
          <div class="tiny muted">of seeds</div>
          <div class="small" style="margin:6px 0">${esc(g.label)}</div>
          <div class="tiny mono">${g.auto?"AUTOFLOWER":`FLOWER ${g.flower[0]}–${g.flower[2]} WK`}<br>THC ${g.thc[0]}–${g.thc[2]}%${g.cbd[2]>=1.5?` · CBD ${g.cbd[0]}–${g.cbd[2]}%`:""}</div>
          <button class="btn sm ${st.goal===g.key?"primary":""}" data-goal style="margin-top:8px">${st.goal===g.key?"★ Goal":"☆ Set as goal"}</button></div>`).join("")}</div>
      </div>
      ${goal ? seedsHTML(goal, fem) : `<div class="glass card tiny muted" style="margin-top:12px">Tap ☆ on a phenotype to set it as your goal — you'll see how many seeds to pop to find it.</div>`}
      <div class="glass card" style="margin-top:12px"><div class="h-label">Why</div><ul class="px-why">${R.why.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>
      ${goalsHTML()}${notesHTML()}`;
    drawChart(R);
    $$("[data-c]", out).forEach(c => c.onclick = () => { st.chart = c.dataset.c; save(); update(); });
    $$(".px-card [data-goal]", out).forEach(b => b.onclick = () => { const k = b.closest(".px-card").dataset.k; st.goal = st.goal===k ? null : k; save(); update(); });
    const sv = $("#px-save", out); if(sv) sv.onclick = () => { const g = goal; p.goals.push({id:uid("gl"), created:new Date().toISOString(), a: ra.label, b: st.type==="S1"?ra.label:rb.label, type: st.type, bxTo: st.bxTo, pheno: {name:g.name, label:g.label, share:g.share, flower:g.flower, thc:g.thc, cbd:g.cbd, auto:g.auto}, grade: R.grade});
      p.updated = Date.now(); save(); sfx.ok(); toast("Saved — it's in the Pheno tab as a prediction"); update(); };
    $$("[data-fem]", out).forEach(c => c.onclick = () => { st.fem = c.dataset.fem==="1"; save(); update(); });
    const ns = $("#px-n", out); if(ns) ns.oninput = () => { st.seeds = +ns.value; const s = window.BBG_PREDICT.seedsFor(goal.share, fem); $("#px-nv",out).textContent = `${st.seeds} seeds → ${Math.round(s.chance(st.seeds)*100)}% chance of at least one ${goal.name}`; };
    $$("[data-gdel]", out).forEach(b => b.onclick = () => { p.goals = p.goals.filter(x=>x.id!==b.dataset.gdel); save(); update(); });
  }
  function seedsHTML(g, fem){
    const s = window.BBG_PREDICT.seedsFor(g.share, fem), n90 = s.need(.9), n95 = s.need(.95);
    return `<div class="glass bracket card" style="margin-top:12px"><div class="spread"><div class="h-label">How many seeds should I pop? · ${esc(g.name)}</div>
      <div class="chips"><span class="chip sm ${!fem?"on":""}" data-fem="0">Regular</span><span class="chip sm ${fem?"on":""}" data-fem="1">Feminized</span></div></div>
      <div style="font-size:20px;margin-top:8px">Pop <b class="accent">${isFinite(n90)?n90:"—"}</b> seeds for a 90% chance of at least one ${esc(g.name)} <span class="small muted">(${isFinite(n95)?n95:"—"} for 95%)</span></div>
      <div class="row" style="margin-top:10px"><input type="range" min="1" max="${Math.max(30, Math.min(200, (isFinite(n95)?n95:60)+10))}" value="${st.seeds}" id="px-n" style="flex:1"><span class="mono small" id="px-nv">${st.seeds} seeds → ${Math.round(s.chance(st.seeds)*100)}% chance of at least one ${esc(g.name)}</span></div>
      <div class="tiny muted" style="margin-top:6px">${Math.round(g.share*100)}% of seeds are ${esc(g.name)}${fem?"":", about half of regular seeds are male"}, and ~90% germinate.</div>
      <button class="btn primary sm" id="px-save" style="margin-top:10px">★ Save to Pheno tab (as a prediction)</button></div>`;
  }
  function goalsHTML(){ if(!p.goals.length) return "";
    return `<div class="glass card" style="margin-top:12px"><div class="spread"><div class="h-label">Saved predictions</div><span class="tiny muted">also shown in the Pheno tab</span></div><div class="list" style="margin-top:8px">${p.goals.slice().reverse().map(g=>`<div class="li"><div class="grow"><div class="t">${esc(g.a)} × ${esc(g.b)} <span class="tiny muted">${esc(g.type)}</span> → ${esc(g.pheno.name)} ${gradeChip(g.grade)}</div>
      <div class="tiny muted">${esc(g.pheno.label)} · ${Math.round(g.pheno.share*100)}% of seeds · ${g.pheno.auto?"auto":`${g.pheno.flower[0]}–${g.pheno.flower[2]} wk`} · THC ${g.pheno.thc[0]}–${g.pheno.thc[2]}% · ${fmtDate(g.created)}</div></div><button class="btn sm ghost" data-gdel="${g.id}">✕</button></div>`).join("")}</div></div>`; }
  function notesHTML(){ const B = window.BBG_BACKTEST;
    return `<div class="glass card tiny muted px-notes" style="margin-top:12px">
      <div><b>Typical indoor conditions.</b> THC and flowering time shift with light, feeding and climate — the ranges assume a normal indoor grow.</div>
      <div style="margin-top:6px"><b>Not predicted:</b> mold, pest and herm resistance, and yield. These are rarely recorded reliably for strains, so any number would be a guess. They'll be added as research and your Pheno-tab results fill them in.</div>
      ${B?`<div style="margin-top:6px"><b>How accurate is it?</b> Tested on ${B.tested} known crosses in the library (hide the child, predict it from its parents): THC landed inside the predicted range ${B.thc.inside80pctRange} of the time and flowering ${B.flowering.inside80pctRange} (both aim for 80%). THC / CBD type ${B.chemotype.mostLikelyRight} and auto ${B.autoflower.right} — those are high partly because most strains are THC photoperiods.</div>`:""}
    </div>`; }

  // ---------- charts ----------
  function drawChart(R){
    const host = $("#px-chart", w); if(!host) return; const ph = R.phenos;
    if(st.chart==="tri"){
      const W = 420, H = 380, P0 = [W/2, 24], P1 = [24, H-34], P2 = [W-24, H-34];
      const pt = (a,b,c) => { const t = a+b+c || 1; a/=t; b/=t; c/=t; return [a*P0[0]+b*P1[0]+c*P2[0], a*P0[1]+b*P1[1]+c*P2[1]]; };
      let g = `<svg viewBox="0 0 ${W} ${H}" class="g-svg" style="max-width:440px;display:block;margin:0 auto"><polygon points="${[P0,P1,P2].map(p=>p.join(",")).join(" ")}" fill="rgba(var(--accent-rgb),.04)" stroke="var(--line)"/>`;
      for(let k=1;k<4;k++){ const f = k/4; g += `<polyline points="${[pt(f,1-f,0),pt(f,0,1-f)].map(p=>p.join(",")).join(" ")}" stroke="var(--gridline)" fill="none"/>`; }
      g += `<text x="${P0[0]}" y="${P0[1]-8}" text-anchor="middle" class="g-ax">THC</text><text x="${P1[0]}" y="${P1[1]+20}" text-anchor="start" class="g-ax">CBD</text><text x="${P2[0]}" y="${P2[1]+20}" text-anchor="end" class="g-ax">CBG</text>`;
      ph.forEach((q,i) => { const [x,y] = pt(q.thc[1], q.cbd[1], q.cbg||0); const r = 6 + Math.sqrt(q.share)*26;
        g += `<circle cx="${x+(i%3-1)*4}" cy="${y+(Math.floor(i/3)-.5)*4}" r="${r.toFixed(1)}" fill="${PHENO_COLS[i]}" fill-opacity=".55" stroke="${PHENO_COLS[i]}" stroke-width="2" class="g-dot" data-tip="${esc(q.name)} — ${Math.round(q.share*100)}% · THC ${q.thc[1]}% · CBD ${q.cbd[1]}%"/>`; });
      host.innerHTML = `<div class="g-plot">${g}</svg></div><div class="tiny muted">Where each phenotype's cannabinoids sit. Bubble size = share of seeds.</div>`;
    } else {
      const axes = [["THC %", q=>q.thc[1]/30], ["CBD %", q=>q.cbd[1]/20], ["Fast flowering", q=>q.auto?.8:clamp((14-q.flower[1])/7,0,1)], ["Share of seeds", q=>Math.min(1,q.share/.5)], ["Uniform", q=>clamp(1-((q.thc[2]-q.thc[0])/14),0,1)]];
      const W = 420, C = W/2, Rr = 150, n = axes.length, A = i => -Math.PI/2 + i*2*Math.PI/n;
      let g = `<svg viewBox="0 0 ${W} ${W-20}" class="g-svg" style="max-width:440px;display:block;margin:0 auto"><g transform="translate(0,-6)">`;
      [.25,.5,.75,1].forEach(f => g += `<polygon points="${axes.map((_,i)=>[C+Rr*f*Math.cos(A(i)), C+Rr*f*Math.sin(A(i))].join(",")).join(" ")}" fill="none" stroke="var(--gridline)"/>`);
      axes.forEach((a,i) => { const x = C+(Rr+22)*Math.cos(A(i)), y = C+(Rr+22)*Math.sin(A(i)); g += `<line x1="${C}" y1="${C}" x2="${C+Rr*Math.cos(A(i))}" y2="${C+Rr*Math.sin(A(i))}" stroke="var(--gridline)"/><text x="${x}" y="${y+4}" text-anchor="middle" class="g-ax">${a[0]}</text>`; });
      ph.slice().reverse().forEach((q,ri) => { const i = ph.length-1-ri; const pts = axes.map((a,k)=>{ const v = clamp(a[1](q),0,1)*Rr; return [C+v*Math.cos(A(k)), C+v*Math.sin(A(k))].map(n=>n.toFixed(1)).join(","); }).join(" ");
        g += `<polygon points="${pts}" fill="${PHENO_COLS[i]}" fill-opacity=".12" stroke="${PHENO_COLS[i]}" stroke-width="2" class="g-dot" data-tip="${esc(q.name)} — ${esc(q.label)}"/>`; });
      host.innerHTML = `<div class="g-plot">${g}</g></svg></div><div class="tiny muted">Each phenotype's shape. Uniform = how tight its THC range is.</div>`;
    }
    dotTips($(".g-plot", host));
  }
  update();
}
let pxMove = null, pxUp = null;

/* ============================ BOOT ============================ */
applySettings(); bgLoop(); handleURL(); render();
if(window.matchMedia) matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => { if(S.settings.mode==="auto") applySettings(); });
setInterval(checkDue, 60000); setTimeout(checkDue, 3000);
if("serviceWorker" in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(()=>{});
window.BBG = {S, save:flush, render, importData};
})();
