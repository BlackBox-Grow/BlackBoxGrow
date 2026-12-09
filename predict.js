/* BlackBoxGrow — cross prediction engine (Potential ×)
   Honest odds, not promises. Works in the browser (window.BBG_PREDICT) and in Node (module.exports) for the backtest.

   Model
   - Chemotype: one main gene (BT = THC, BD = CBD, B0 = CBG/null). Type I = BT/BT, II = BT/BD, III = BD/BD, IV = B0/B0.
     Alleles are passed on like a Punnett square. Total cannabinoids are a many-gene trait; the gene decides the THC:CBD split.
   - Autoflower: recessive (aa = auto). A photoperiod parent with an auto parent is a carrier (Aa); with an auto grandparent, 50% carrier.
   - Flowering weeks and total cannabinoids: many genes. Offspring = parents' average + segregation spread + growing-condition noise.
     Spread depends on how true each parent breeds (stability, else generation: IBL/landrace tight, polyhybrid wide),
     and grows in F2 / BX because the parents' differences start to segregate.
   - Not predicted: mold / pest / herm resistance, yield — rarely recorded reliably, so any number would be a guess.
*/
(function(root){
  const get = (o, p) => p.split(".").reduce((a,k)=> a==null?undefined:a[k], o);
  const midR = o => !o ? null : (o.avg!=null ? o.avg : (o.min!=null && o.max!=null ? (o.min+o.max)/2 : (o.min ?? o.max ?? null)));
  const span = o => (o && o.min!=null && o.max!=null) ? Math.abs(o.max-o.min) : null;
  const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
  const LETTERS = ["F","D","C","B","A"];

  // ---- tunables (set by the backtest) ----
  const T = {
    envFlower: 1.15,     // weeks: growing conditions + how much sources disagree (calibrated by the backtest to ~80%)
    envTotal: 2.2,        // % total cannabinoids of growing-condition noise
    segFloorFlower: 0.25, segFloorTotal: 1.2,
    priorFlower: {mu: 9.2, sd: 1.3}, priorTotal: {mu: 19.5, sd: 4.5},
    weakInflate: 1.5      // D / F parents: spreads × this
  };

  function mulberry32(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gauss(rnd){ let u = 0, v = 0; while(!u) u = rnd(); while(!v) v = rnd(); return Math.sqrt(-2*Math.log(u)) * Math.cos(2*Math.PI*v); }
  const pick = (rnd, arr) => arr[rnd() < .5 ? 0 : 1];

  function typeFromNumbers(thc, cbd){
    if(thc==null && cbd==null) return null;
    const t = thc ?? 0, c = cbd ?? 0;
    if(c >= 3 && t >= 3 && t/c <= 3 && c/t <= 3) return "II";
    if(c >= 3 && t < c/3) return "III";
    if(t > 0) return "I";
    return null;
  }
  const GENO = {I:["T","T"], II:["T","D"], III:["D","D"], IV:["0","0"]};
  function typeOf(g){ const s = g.slice().sort().join(""); // "TT","DT","DD","00","0T","0D"
    return s==="TT"?"I": s==="DT"?"II": s==="DD"?"III": s==="00"?"IV": s==="0T"?"I": "III"; }
  // share of total cannabinoids that shows as THC / CBD / CBG for each gene pair
  const SPLIT = {TT:[.95,.03,.02], DT:[.45,.5,.05], DD:[.05,.9,.05], "00":[.08,.04,.88], "0T":[.9,.03,.07], "0D":[.08,.82,.1]};

  function isAuto(s){ return get(s,"growth.flowering_trigger")==="autoflower"; }
  function autoName(n){ return /\bauto\b|autoflower|ruderalis/i.test(n||""); }

  function uniformity(s){
    const st = get(s,"breeding_profile.stability_1to5");
    if(st) return {u: clamp(.1 + (st-1)/4*.8, .1, .9), why: `stability ${st}/5`};
    const g = (get(s,"identity.generation")||"unknown");
    const map = {landrace:.65, IBL:.8, F1:.3, F2:.35, F3:.45, F4:.55, F5:.62, "F6+":.7, BX1:.45, BX2:.55, BX3:.62, S1:.5, S2:.6, polyhybrid:.3, unknown:.3};
    return {u: map[g] ?? .3, why: g==="unknown" ? "generation unknown (treated as a polyhybrid)" : g};
  }

  function predictorGrade(s, measured){
    let have = 0, tot = 0; const add = (w, ok) => { tot += w; if(ok) have += w; };
    const thc = get(s,"chemotype.thc_pct"), cbd = get(s,"chemotype.cbd_pct");
    add(2, !!get(s,"chemotype.type") || midR(thc)!=null || (measured && (measured.type || measured.thc!=null)));
    add(1.5, midR(thc)!=null || (measured && measured.thc!=null));
    add(.5, midR(cbd)!=null || (measured && measured.cbd!=null));
    add(1.5, midR(get(s,"growth.flowering_weeks"))!=null || (measured && measured.flower!=null));
    add(.5, !!get(s,"growth.flowering_trigger"));
    add(1, !!get(s,"breeding_profile.stability_1to5") || (get(s,"identity.generation")||"unknown")!=="unknown");
    add(1, !!(get(s,"lineage.mother.name") || get(s,"lineage.father.name")) || !!get(s,"identity.is_landrace"));
    const srcs = (s._sources||[]); add(1, srcs.length >= 2 || srcs.some(x=>x.grade==="A"));
    let r = have/tot; if(measured && Object.values(measured).filter(v=>v!=null && v!=="").length >= 2) r = Math.min(1, r + .12);
    const letter = r >= .85 ? "A" : r >= .7 ? "B" : r >= .5 ? "C" : r >= .3 ? "D" : "F";
    return {letter, pct: Math.round(r*100)};
  }

  /* profile(strain, {findByName, measured, label}) -> parent model */
  function profile(s, o){
    o = o || {}; const find = o.findByName || (()=>null); const me = o.measured || null;
    const why = [];
    const grade = predictorGrade(s, me);
    const weak = grade.letter==="D" || grade.letter==="F";
    // chemotype
    let type = (me && me.type) || get(s,"chemotype.type") || null, assumed = false;
    const thcMid = me && me.thc!=null ? me.thc : midR(get(s,"chemotype.thc_pct"));
    const cbdMid = me && me.cbd!=null ? me.cbd : midR(get(s,"chemotype.cbd_pct"));
    if(!type){ type = typeFromNumbers(thcMid, cbdMid); if(!type){ type = "I"; assumed = true; } }
    // auto
    let pAa = 0, autoWhy = "";
    const auto = (me && me.auto!=null) ? !!me.auto : isAuto(s);
    if(!auto){
      const ps = [get(s,"lineage.mother.name"), get(s,"lineage.father.name")].filter(Boolean);
      const pa = ps.map(n => find(n));
      if(ps.some((n,i) => (pa[i] && isAuto(pa[i])) || autoName(n))){ pAa = 1; autoWhy = "has an auto parent, so it carries the auto gene"; }
      else { const gp = []; pa.forEach(x => { if(x) [get(x,"lineage.mother.name"), get(x,"lineage.father.name")].filter(Boolean).forEach(n=>gp.push(n)); });
        if(gp.some(n => { const g = find(n); return (g && isAuto(g)) || autoName(n); })){ pAa = .5; autoWhy = "has an auto grandparent, so it may carry the auto gene (50%)"; } }
    }
    // quantitative
    const U = uniformity(s);
    const fw = get(s,"growth.flowering_weeks");
    let fMu = me && me.flower!=null ? me.flower : midR(fw), fKnown = fMu!=null;
    let fSd = span(fw)!=null ? Math.max(.35, span(fw)/3.3) : .6;
    if(!fKnown){ fMu = T.priorFlower.mu; fSd = T.priorFlower.sd; }
    let cMu = (thcMid!=null || cbdMid!=null) ? (thcMid||0) + (cbdMid||0) : null, cKnown = cMu!=null;
    const ts = span(get(s,"chemotype.thc_pct")); let cSd = ts!=null ? Math.max(1.2, ts/3.3) : 2.2;
    if(!cKnown){ cMu = T.priorTotal.mu; cSd = T.priorTotal.sd; }
    if(weak){ fSd *= T.weakInflate; cSd *= T.weakInflate; }
    const isPlant = !!(me && (me.flower!=null || me.thc!=null || me.type || me.cbd!=null));
    return { name: o.label || get(s,"identity.name") || "?", strain: s, plant: !!o.plant, measured: me, grade, weak,
      type, assumed, auto, pAa, autoWhy, u: U.u, uWhy: U.why,
      flower: {mu: fMu, sd: fSd, known: fKnown, fixed: !!(me && me.flower!=null)},
      total: {mu: cMu, sd: cSd, known: cKnown, fixed: !!(me && (me.thc!=null || me.cbd!=null))},
      isPlant };
  }

  // one parent individual drawn from its profile
  function drawParent(P, rnd){
    const chem = GENO[P.type].slice();
    const autoG = P.auto ? ["a","a"] : (rnd() < P.pAa ? ["A","a"] : ["A","A"]);
    const het = sd => sd * (1 - P.u);
    const draw = (q) => q.fixed ? q.mu : q.mu + gauss(rnd) * q.sd * (1 - .5*P.u);
    return { chem, autoG,
      f: {v: draw(P.flower), h: Math.pow(het(P.flower.sd),2) + T.segFloorFlower*T.segFloorFlower},
      c: {v: draw(P.total),  h: Math.pow(het(P.total.sd),2)  + T.segFloorTotal*T.segFloorTotal} };
  }
  function cross(x, y, rnd){
    const q = k => { const mid = (x[k].v + y[k].v)/2, h = (x[k].h + y[k].h)/2, d = (x[k].v - y[k].v)/2;
      return {v: mid + gauss(rnd)*Math.sqrt(h), h: h + d*d*.5}; };
    return { chem: [pick(rnd,x.chem), pick(rnd,y.chem)], autoG: [pick(rnd,x.autoG), pick(rnd,y.autoG)], f: q("f"), c: q("c") };
  }
  function express(ind, rnd){
    const key = ind.chem.slice().sort().join(""), sp = SPLIT[key] || SPLIT.TT;
    const C = Math.max(.5, ind.c.v + gauss(rnd)*T.envTotal);
    const auto = ind.autoG[0]==="a" && ind.autoG[1]==="a";
    let fl = ind.f.v + gauss(rnd)*T.envFlower; fl = clamp(fl, 6, 16);
    return { type: typeOf(ind.chem), thc: +(C*sp[0]).toFixed(2), cbd: +(C*sp[1]).toFixed(2), cbg: +(C*sp[2]).toFixed(2), auto, flower: +fl.toFixed(2) };
  }

  const pct = (arr, p) => { if(!arr.length) return null; const a = arr.slice().sort((x,y)=>x-y); const i = clamp((a.length-1)*p, 0, a.length-1), lo = Math.floor(i), hi = Math.ceil(i); return a[lo] + (a[hi]-a[lo])*(i-lo); };
  const r1 = v => v==null ? null : Math.round(v*10)/10;
  const TYPE_LABEL = {I:"Type I (THC)", II:"Type II (THC + CBD)", III:"Type III (CBD)", IV:"Type IV (CBG)"};

  function bandFlower(w, auto){ return auto ? "auto" : w < 8.5 ? "fast" : w < 10.5 ? "mid" : "long"; }
  function bandPot(e){ if(e.type==="III") return e.cbd < 10 ? "cbd-low" : "cbd-high"; if(e.type==="IV") return "cbg";
    const t = e.thc; return t < 15 ? "low" : t < 21 ? "mid" : "high"; }
  const POT_LABEL = {low:"lower THC", mid:"mid THC", high:"high THC", "cbd-low":"moderate CBD", "cbd-high":"high CBD", cbg:"CBG-dominant"};
  const FL_LABEL = {fast:"fast flowering", mid:"average flowering", long:"long flowering", auto:"autoflower"};

  /* predict(A, B, {type:'F1'|'F2'|'BX'|'S1', bxTo:'A'|'B', n, seed}) */
  function predict(A, B, opt){
    opt = opt || {}; const n = opt.n || 1000, type = opt.type || "F1", rnd = mulberry32(opt.seed || 1234567);
    if(type==="S1") B = A;
    const kids = [];
    for(let i=0;i<n;i++){
      const pa = drawParent(A, rnd), pb = drawParent(B, rnd);
      let k;
      if(type==="S1") k = cross(pa, pa, rnd);
      else if(type==="F2"){ k = cross(cross(pa,pb,rnd), cross(pa,pb,rnd), rnd); }
      else if(type==="BX"){ const f1 = cross(pa,pb,rnd); const rp = opt.bxTo==="B" ? drawParent(B, rnd) : drawParent(A, rnd); k = cross(f1, rp, rnd); }
      else k = cross(pa, pb, rnd);
      kids.push(express(k, rnd));
    }
    // overall
    const types = {}; kids.forEach(e => types[e.type] = (types[e.type]||0)+1);
    const autoPct = kids.filter(e=>e.auto).length / n;
    const photo = kids.filter(e=>!e.auto);
    const overall = {
      types: Object.fromEntries(Object.entries(types).map(([k,v])=>[k, v/n])),
      autoPct,
      flower: photo.length ? [r1(pct(photo.map(e=>e.flower),.1)), r1(pct(photo.map(e=>e.flower),.5)), r1(pct(photo.map(e=>e.flower),.9))] : null,
      thc: [r1(pct(kids.map(e=>e.thc),.1)), r1(pct(kids.map(e=>e.thc),.5)), r1(pct(kids.map(e=>e.thc),.9))],
      cbd: [r1(pct(kids.map(e=>e.cbd),.1)), r1(pct(kids.map(e=>e.cbd),.5)), r1(pct(kids.map(e=>e.cbd),.9))]
    };
    // phenotype groups
    const groups = new Map();
    kids.forEach(e => { const k = e.type+"|"+bandFlower(e.flower, e.auto)+"|"+bandPot(e); const g = groups.get(k) || []; g.push(e); groups.set(k, g); });
    let list = [...groups.entries()].map(([k, g]) => { const [ty, fb, pb] = k.split("|");
      const fl = g.map(e=>e.flower), th = g.map(e=>e.thc), cb = g.map(e=>e.cbd), cg = g.map(e=>e.cbg);
      return { key: k, share: g.length/n, type: ty, auto: fb==="auto", flowerBand: fb, potBand: pb,
        label: `${TYPE_LABEL[ty]} · ${FL_LABEL[fb]} · ${POT_LABEL[pb]}`,
        flower: [r1(pct(fl,.1)), r1(pct(fl,.5)), r1(pct(fl,.9))], thc: [r1(pct(th,.1)), r1(pct(th,.5)), r1(pct(th,.9))],
        cbd: [r1(pct(cb,.1)), r1(pct(cb,.5)), r1(pct(cb,.9))], cbg: r1(pct(cg,.5)) }; })
      .sort((a,b) => b.share - a.share);
    const top = list.slice(0,6), rest = list.slice(6).reduce((a,g)=>a+g.share,0);
    top.forEach((g,i) => g.name = "Pheno " + "ABCDEF"[i]);
    // grade = the weaker parent's
    const gl = l => LETTERS.indexOf(l);
    const gradeLetter = type==="S1" ? A.grade.letter : LETTERS[Math.min(gl(A.grade.letter), gl(B.grade.letter))];
    return { n, type, bxTo: opt.bxTo||"A", overall, phenos: top, otherShare: rest, grade: gradeLetter, why: explain(A, B, type, opt.bxTo||"A", overall) };
  }

  function pctTxt(v){ return Math.round(v*100) + "%"; }
  function explain(A, B, type, bxTo, ov){
    const W = [];
    const tname = P => `${P.name} is ${TYPE_LABEL[P.type]}${P.assumed?" — assumed, no THC/CBD data":""}`;
    const typeDist = Object.entries(ov.types).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${pctTxt(v)} ${TYPE_LABEL[k]}`).join(", ");
    if(type==="S1") W.push(`Chemotype: ${tname(A)}. Selfing keeps its gene pair → ${typeDist}.`);
    else W.push(`Chemotype: ${tname(A)}; ${tname(B)} → ${typeDist}. One gene decides THC vs CBD, passed on like a Punnett square.`);
    // auto
    const ad = P => P.auto ? `${P.name} is an auto (recessive gene, both copies)` : P.pAa ? `${P.name} ${P.autoWhy}` : `${P.name} shows no auto in its lineage`;
    const autoTxt = ov.autoPct > .005 ? `→ about ${pctTxt(ov.autoPct)} autos` : `→ no autos expected`;
    let carry = "";
    if(type==="F1" && (A.auto||B.auto) && ov.autoPct < .02) carry = " (the seeds carry the gene: an F2 would give ~25% autos)";
    W.push(`Autoflower: ${type==="S1"?ad(A):ad(A)+"; "+ad(B)} ${autoTxt}${carry}.`);
    // flowering
    const fw = P => P.flower.known ? `${r1(P.flower.mu)} wk${P.flower.fixed?" (measured)":""}` : "unknown (typical 9 wk used)";
    if(ov.flower) W.push(`Flowering: ${type==="S1" ? `${A.name} ${fw(A)}` : `${A.name} ${fw(A)}, ${B.name} ${fw(B)}`} → most seeds ${ov.flower[0]}–${ov.flower[2]} wk (middle ${ov.flower[1]}).`);
    // spread
    const sp = P => `${P.name}: ${P.uWhy}`;
    const spreadWord = {F1:"F1 seeds vary as much as the parents are unstable", F2:"F2 is the widest spread — the parents' differences now segregate", BX:`a backcross pulls ~75% toward ${bxTo==="B"?B.name:A.name} and is more uniform each round`, S1:"a selfed plant keeps its traits but hidden recessives can show (~25%)"}[type];
    W.push(`Spread: ${type==="S1"?sp(A):sp(A)+"; "+sp(B)}. ${spreadWord}.`);
    W.push(`THC: most seeds ${ov.thc[0]}–${ov.thc[2]}%${ov.cbd[2]>=2?`, CBD ${ov.cbd[0]}–${ov.cbd[2]}%`:""} under typical indoor conditions.`);
    const weak = [A, B].filter((P,i)=> P.weak && !(type==="S1" && i===1));
    if(weak.length) W.push(`Low data: ${weak.map(P=>`${P.name} (grade ${P.grade.letter})`).join(", ")} — ranges are widened. Research it to sharpen the prediction.`);
    if(A.isPlant || (type!=="S1" && B.isPlant)) W.push(`Measured plant data is used instead of strain averages where you entered it.`);
    return W;
  }

  /* chance to find at least one plant of a pheno */
  function seedsFor(share, feminized, germ){
    const f = feminized ? 1 : .5, g = germ ?? .9, p = share * f * g;
    const chance = N => 1 - Math.pow(1 - p, N);
    const need = target => p <= 0 ? Infinity : Math.ceil(Math.log(1-target)/Math.log(1-p));
    return { p, chance, need };
  }

  const api = { profile, predict, seedsFor, predictorGrade, tunables: T, TYPE_LABEL, _midR: midR };
  if(typeof module !== "undefined" && module.exports) module.exports = api; else root.BBG_PREDICT = api;
})(typeof window !== "undefined" ? window : this);
