/* Faultless French v2 — Direct Instruction Runtime Engine (Revision 2 · Block 1) */
(function(){
  "use strict";

  const STORAGE_KEY = "ff_v2_state_v1";
  const $ = id => document.getElementById(id);

  // ---------- Persistent State ----------
  function loadState(){
    try{
      const s = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        name: s.name || "Jon",
        completed: s.completed || {},   // { lessonNum: { newFtc, revFtc, errRate, ts } }
        delayed: s.delayed || [],       // [{ id, lesson, task, baseSvg }]
        g15: s.g15 || null,
        manual: Boolean(s.manual),
        showScript: Boolean(s.showScript),
        showGloss: Boolean(s.showGloss),
      };
    }catch(_){
      return { name:"Jon", completed:{}, delayed:[], g15:null, manual:false, showScript:false, showGloss:false };
    }
  }
  const STATE = loadState();
  function saveState(){ try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE)); }catch(_){} }

  // ---------- Session Run Log (5-Step Formative Audit Format) ----------
  const RUN_LOG = {
    app: "faultless-french-v2",
    version: "2026-12-08.v2-rev2",
    learner: STATE.name,
    startedAt: new Date().toISOString(),
    lessons: [],
    events: [], // { ts, lesson, contentLesson, exNum, role, partIdx, taskId, phase, kind, cue, expect, raw, heard, ok, reason, wavB64? }
  };

  let MANIFEST = null;
  let ACTIVE_RUN = null; // { abort: AbortController, skipEx: fn|null, replay: fn|null }
  const VOSK = { model: null, ready: false, failed: false };
  let AUDIO_EL = null;
  let DING_CTX = null;

  const sleep = (ms, sig) => new Promise((res, rej) => {
    if(sig && sig.aborted) return rej(new DOMException("Aborted","AbortError"));
    const t = setTimeout(res, ms);
    if(sig) sig.addEventListener("abort", () => { clearTimeout(t); rej(new DOMException("Aborted","AbortError")); }, { once:true });
  });

  // ---------- Crisp High-Pitched Web Audio 'Ding' ----------
  function playDing(){
    try{
      if(!DING_CTX) DING_CTX = new (window.AudioContext || window.webkitAudioContext)();
      if(DING_CTX.state === "suspended") DING_CTX.resume().catch(()=>{});
      const now = DING_CTX.currentTime;
      const g = DING_CTX.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.22, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      g.connect(DING_CTX.destination);
      const o1 = DING_CTX.createOscillator(), o2 = DING_CTX.createOscillator();
      o1.type = "sine"; o2.type = "triangle";
      o1.frequency.setValueAtTime(1318.5, now); // E6
      o1.frequency.setValueAtTime(1760.0, now + 0.065); // A6
      o2.frequency.setValueAtTime(2637.0, now);
      o1.connect(g); o2.connect(g);
      o1.start(now); o2.start(now);
      o1.stop(now + 0.30); o2.stop(now + 0.30);
    }catch(_){}
  }

  // ---------- MP3 Playback ----------
  function stopAudio(){
    if(AUDIO_EL){ try{ AUDIO_EL.pause(); AUDIO_EL.src = ""; }catch(_){} AUDIO_EL = null; }
  }
  function playClip(url, sig){
    return new Promise((res, rej) => {
      if(!url) return res();
      if(sig && sig.aborted) return rej(new DOMException("Aborted","AbortError"));
      stopAudio();
      const a = new Audio(url);
      AUDIO_EL = a;
      let done = false;
      const finish = () => { if(done) return; done = true; AUDIO_EL = null; res(); };
      a.onended = finish;
      a.onerror = finish;
      if(sig) sig.addEventListener("abort", () => { stopAudio(); if(!done){ done=true; rej(new DOMException("Aborted","AbortError")); } }, { once:true });
      a.play().catch(finish);
    });
  }

  // ---------- Character Avatars (Marie / Pierre / Sylvie) ----------
  function avatarSvg(voice){
    const v = (voice || "marie").toLowerCase();
    const pal = v === "pierre"
      ? { bg:"#dbeafe", shirt:"#3F6FB5", hair:"#5c3d24", hairPath:"M14,24 Q27,8 40,24 Q36,16 27,16 Q18,16 14,24 Z" }
      : v === "sylvie"
      ? { bg:"#fee2e2", shirt:"#C0453B", hair:"#2a1f1a", hairPath:"M11,28 Q12,9 27,9 Q42,9 43,28 L43,40 L37,36 L37,22 Q27,16 17,22 L17,36 L11,40 Z" }
      : { bg:"#e2e8f0", shirt:"#2E4A6B", hair:"#4a3222", hairPath:"M12,26 Q14,9 27,9 Q40,9 42,26 L40,34 L36,24 Q27,17 18,24 L14,34 Z" };
    return `<svg viewBox="0 0 54 54" width="54" height="54" xmlns="http://www.w3.org/2000/svg">
      <rect width="54" height="54" fill="${pal.bg}"/>
      <path d="M9,54 Q11,39 27,39 Q43,39 45,54 Z" fill="${pal.shirt}"/>
      <circle cx="27" cy="25" r="12" fill="#f1c5a2" stroke="#1f2937" stroke-width="1.4"/>
      <path d="${pal.hairPath}" fill="${pal.hair}"/>
      <circle cx="23" cy="24" r="1.5" fill="#1f2937"/><circle cx="31" cy="24" r="1.5" fill="#1f2937"/>
      <path d="M23,30 Q27,33.5 31,30" fill="none" stroke="#1f2937" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`;
  }

  // ---------- Vosk WASM Loader ----------
  function setVoskBadge(text, cls){
    const el = $("voskStatus");
    if(!el) return;
    el.textContent = text;
    el.className = "vosk-pill" + (cls ? " " + cls : "");
  }
  function loadScript(src){
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src; s.onload = res; s.onerror = () => rej(new Error("Script failed: " + src));
      document.head.appendChild(s);
    });
  }
  async function bootVosk(){
    if(VOSK.ready || VOSK.failed) return;
    try{
      setVoskBadge("⏳ Chargement Vosk…", "");
      if(!window.Vosk) await loadScript("../listener/vosk/vosk.js");
      if(!window.Vosk || !window.Vosk.createModel) throw new Error("Vosk API unavailable");
      const url = new URL("../listener/vosk/model-fr.tar.gz", location.href).href;
      VOSK.model = await window.Vosk.createModel(url, -1);
      VOSK.ready = true;
      setVoskBadge("✓ Micro Vosk prêt", "ready");
    }catch(e){
      VOSK.failed = true;
      setVoskBadge("⚠ Vosk indisponible (Mode Manuel)", "warn");
      console.warn("Vosk init:", e);
    }
  }

  // ---------- Strict Anti-False-Accept Spoken French Judge ----------
  const NUM_MAP = {
    "1":"un","2":"deux","3":"trois","4":"quatre","5":"cinq","6":"six","7":"sept","8":"huit","9":"neuf","10":"dix",
    "11":"onze","12":"douze","13":"treize","14":"quatorze","15":"quinze","16":"seize",
    "17":"dix sept","18":"dix huit","19":"dix neuf","20":"vingt",
  };
  const FILLERS = new Set(["euh","hum","hm","uh","ah","ben","bon","[unk]"]);

  // 100% silent orthographic homophones in spoken Hexagonal French (determiners & audible consonants remain STRICTLY distinct!)
  const SILENT_HOMOPHONES = {
    // Silent plural -s / -x on nouns (number is strictly judged on un/une/le/la vs des/les/deux/trois!)
    "livres":"livre","tasses":"tasse","chaussures":"chaussure","garcons":"garcon","stylos":"stylo",
    "chaises":"chaise","filles":"fille","chiens":"chien","chats":"chat","voitures":"voiture",
    "hommes":"homme","femmes":"femme","tables":"table","cafes":"cafe","verres":"verre","sacs":"sac",
    "portes":"porte","velos":"velo","cles":"cle","maisons":"maison","manteaux":"manteau","trains":"train",
    "bateaux":"bateau","vehicules":"vehicule","fenetres":"fenetre","murs":"mur","toits":"toit",
    "parcs":"parc","gares":"gare","rues":"rue","hotels":"hotel","avions":"avion","amis":"ami",
    "enfants":"enfant","numeros":"numero",
    // Audibly identical gender/plural adjectives ONLY (vert/verte, blanc/blanche, grand/grande, petit/petite, chaud/chaude, froid/froide stay STRICTLY distinct!)
    "rouges":"rouge","bleue":"bleu","bleus":"bleu","bleues":"bleu","jaunes":"jaune","noire":"noir","noirs":"noir","noires":"noir",
    "grands":"grand","grandes":"grande","petits":"petit","petites":"petite","chauds":"chaud","chaudes":"chaude",
    "froids":"froid","froides":"froid","verts":"vert","vertes":"verte","blancs":"blanc","blanches":"blanche",
    // Silent -es / -ent on regular 1-stem -er verbs (infinitive -er /e/ stays STRICTLY distinct from present stem!)
    "marches":"marche","marchent":"marche","sautes":"saute","sautent":"saute","manges":"mange","mangent":"mange",
    "parles":"parle","parlent":"parle","touches":"touche","touchent":"touche","regardes":"regarde","regardent":"regarde",
    "travailles":"travaille","travaillent":"travaille","joues":"joue","jouent":"joue","cherches":"cherche","cherchent":"cherche",
    "portes":"porte","portent":"porte","habites":"habite","habitent":"habite","dessines":"dessine","dessinent":"dessine",
    "arrives":"arrive","arrivent":"arrive","roules":"roule","roulent":"roule","montres":"montre","montrent":"montre",
    "aimes":"aime","aiment":"aime","voles":"vole","volent":"vole","entres":"entre","entrent":"entre",
    // Silent modal/aux singular homophones (peuvent / veulent / vont / vais remain STRICTLY distinct!)
    "peux":"peut","veux":"veut","as":"a","vas":"va","es":"est","suis":"suis",
    // Silent plural -s on il/elle when before consonant-initial verb (determiner/aux still enforces ils ont vs il a, ils vont vs il va!)
    "ils":"il","elles":"elle",
  };

  function normFr(str){
    let s = String(str || "").toLowerCase().trim();
    s = s.replace(/‿/g, " ").replace(/œ/g, "oe").replace(/[’‘`]/g, "'");
    // Preserve audible /e/ participle ending (-é/-ée/-és/-ées) distinct from silent -e BEFORE stripping accents!
    // Keeps nouns café/clé/côté untouched while making /e/ homophones (marché <-> marcher) match AND rejecting finite 'marche' (/maʁʃ/)!
    s = s.replace(/(^|[^a-zà-ÿ])(?!(?:caf|cl|côt)é(?=$|[^a-zà-ÿ]))([a-zà-ÿ]{3,})é(?:e?s?)?(?=$|[^a-zà-ÿ])/g, "$1$2er");
    s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    // Keep apostrophe joins clear then normalize punctuation
    s = s.replace(/[-]/g, " ").replace(/[^a-z0-9'\s]/g, " ");
    // Replace numeric digits
    s = s.split(/\s+/).map(w => NUM_MAP[w] || w).join(" ");
    // Clean apostrophes into canonical spoken units (NEVER collapsing le/la or un/une!)
    s = s.replace(/\bc'\s*est\b/g, "cest")
         .replace(/\bc'\s*etait\b/g, "cetait")
         .replace(/\bj'\s*ai\b/g, "jai")
         .replace(/\bj'\s*aime\b/g, "jaime")
         .replace(/\bm'\s*appelle\b/g, "mappelle")
         .replace(/\bd'\s*apres\b/g, "dapres")
         .replace(/\bl'\s*(eau|hotel|avion|ami|enfant)\b/g, "l$1")
         .replace(/\bqu'\s*est\s+ce\s+qui\b/g, "questcequi");
    // Unambiguous Vosk French decoding quirks (strictly guarding gender, negation & pronouns!)
    s = s.replace(/\bce\s+pas\b/g, "cest pas")
         .replace(/\bsait\s+(?=(?:un|une|des|pas|qui|quoi|pierre|sylvie|marie|du|de)\b)/g, "cest ")
         .replace(/\bc\s+est\b/g, "cest")
         .replace(/\bc\s+etait\b/g, "cetait")
         .replace(/\bj\s+ai\b/g, "jai")
         .replace(/\bj\s+aime\b/g, "jaime")
         .replace(/\bm\s+appelle\b/g, "mappelle")
         .replace(/\b(?:il\s+)?y\s+a\b/g, "ilya")
         .replace(/\b(?:il\s+)?y\s+en\s+a\b/g, "ilyena")
         .replace(/\b(?:il\s+)?y\s+avait\b/g, "ilyavait")
         .replace(/\bau\s+revoir\b/g, "aurevoir")
         .replace(/\b(?:dix)\s+(sept|huit|neuf)\b/g, "dix$1")
         .replace(/\b(?:a)\s+cote\s+de\b/g, "acotede")
         .replace(/\b(?:a)\s+cote\s+du\b/g, "acotedu")
         .replace(/'/g, "");
    const toks = s.split(/\s+/).filter(Boolean).map(w => SILENT_HOMOPHONES[w] || w);
    // Strip leading/trailing fillers only (internal [unk] still fails!)
    while(toks.length && FILLERS.has(toks[0])) toks.shift();
    while(toks.length && FILLERS.has(toks[toks.length - 1])) toks.pop();
    return toks.join(" ");
  }

  // Phonology isolated syllable aliases (only for F1 single-syllable drills where Vosk has full words only)
  const PHON_ALIASES = {
    "sure": ["sur","sure","sucre","chaussure"],
    "con": ["son","sont","con","garcon"],
    "cho": ["chaud","cho","chapeau","chaussure"],
    "pain": ["pain","pin","bain"],
    "bon": ["bon","bonjour"],
  };

  // Strictly forbidden grammatical confusions (anti-misrule guard)
  function hasForbiddenMismatch(heardStr, wantStr){
    const h = heardStr.split(" "), w = wantStr.split(" ");
    // Never accept tonic moi/toi in place of subject clitic je/tu before a verb
    if((w[0] === "je" || w[0] === "tu") && (h[0] === "moi" || h[0] === "toi")) return "tonic pronoun instead of subject clitic";
    // Never accept missing 'pas' when target is negative
    if(w.includes("pas") && !h.includes("pas")) return "missing 'pas'";
    // Never accept extra 'pas' when target is affirmative
    if(!w.includes("pas") && h.includes("pas")) return "unexpected 'pas'";
    return null;
  }

  function judgeSpeech(raw, expectStr, alsoOk = [], isName = false){
    const h = normFr(raw);
    if(!h) return { ok:false, reason:"nothing heard" };

    // Self-introduction with learner's own name: "Bonjour ! Je m'appelle [Nom]." / "Je m'appelle [Nom]."
    if(isName){
      if(/(^| )mappelle \w+/.test(h) && /(^| )je mappelle/.test(h)) return { ok:true, reason:"exact (name)" };
      return { ok:false, reason:"expected 'Je m'appelle [Nom]'" };
    }

    const targets = [expectStr, ...(alsoOk || [])].filter(Boolean).map(normFr);
    for(const want of targets){
      const forb = hasForbiddenMismatch(h, want);
      if(forb) continue;
      if(h === want) return { ok:true, reason:"exact" };
      // Isolated F1 syllable alias
      if(PHON_ALIASES[want] && PHON_ALIASES[want].includes(h)) return { ok:true, reason:"phonology match" };
      // Allow single-word Vosk trailing ghost repeat ONLY if exact answer is complete and non-negative (e.g. "oui oui")
      if(h === want + " " + want && want.split(" ").length === 1) return { ok:true, reason:"doubled single word" };
    }
    const primary = targets[0] || "";
    const forb = hasForbiddenMismatch(h, primary);
    if(forb) return { ok:false, reason:forb };
    return { ok:false, reason:`heard "${h}" != "${primary}"` };
  }

  function b64Wav(audioFloat32){
    try{
      if(!window.LISTENER || !LISTENER.wav || !audioFloat32 || !audioFloat32.length) return null;
      const bytes = LISTENER.wav(audioFloat32);
      let bin = "";
      for(let i = 0; i < bytes.length; i += 8192){
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
      }
      return btoa(bin);
    }catch(_){ return null; }
  }

  // ---------- Live Microphone Capture via Vosk + LISTENER ----------
  function buildTaskGrammar(expectStr, alsoOk){
    const base = new Set((MANIFEST && MANIFEST.grammar) || ["oui","non","[unk]"]);
    for(const phrase of [expectStr, ...(alsoOk || [])]){
      if(!phrase) continue;
      for(const w of phrase.toLowerCase().replace(/‿/g, " ").match(/[a-zà-ÿœç'-]+/g) || []){
        base.add(w);
        for(const sub of w.split(/['’-]/)) if(sub) base.add(sub);
      }
    }
    return JSON.stringify(Array.from(base));
  }

  async function captureSpoken(task, sig){
    // Manual Tester Mode or Vosk unavailable
    if(STATE.manual || !VOSK.ready || !window.LISTENER || !LISTENER.audioReady){
      return await captureManual(task, sig);
    }

    setTurnFrame("speak");
    showHeard("🎙 Écoute en cours…", "");
    const gram = buildTaskGrammar(task.s, task.also_ok);
    const rec = new VOSK.model.KaldiRecognizer(16000, gram);
    let finals = [], partial = "", earlyOk = false, stopNow = null, earlyTimer = null, onFinalResolve = null;

    const rawNow = () => (finals.join(" ") + (partial ? " " + partial : "")).trim();
    const checkEarly = () => {
      if(task.is_name) return;
      const cur = rawNow();
      if(cur && judgeSpeech(cur, task.s, task.also_ok, false).ok){
        if(!earlyTimer){
          earlyTimer = setTimeout(() => { earlyOk = true; if(stopNow) stopNow(); }, 340);
        }
      }else if(earlyTimer){
        clearTimeout(earlyTimer); earlyTimer = null;
      }
    };

    rec.on("partialresult", m => {
      partial = (m.result && m.result.partial) || "";
      if(partial) showHeard("🎙 " + partial, "");
      checkEarly();
    });
    rec.on("result", m => {
      const t = (m.result && m.result.text) || "";
      if(t) finals.push(t);
      partial = "";
      if(onFinalResolve){ const fn = onFinalResolve; onFinalResolve = null; fn(); }
      else checkEarly();
    });

    let buf = [], n = 0;
    const feed = c => {
      buf.push(c); n += c.length;
      if(n >= 1600){
        const a = new Float32Array(n); let o = 0;
        for(const x of buf){ a.set(x, o); o += x.length; }
        buf = []; n = 0;
        try{ rec.acceptWaveformFloat(a, 16000); }catch(_){}
      }
    };

    try{ await LISTENER.micOn(); }catch(_){
      try{ rec.remove(); }catch(__){}
      return await captureManual(task, sig);
    }

    const cap = await LISTENER.capture({
      noSpeechMs: 7000,
      endSilenceMs: 550,
      maxMs: Math.max(4500, (task.beats || 2) * 1100),
      ignoreMs: 220,
      signal: sig,
      onAudio: feed,
      onStart: stopFn => { stopNow = stopFn; },
      onSpeechEnd: async () => {
        await new Promise(r => setTimeout(r, 140));
        const cur = rawNow();
        if(!cur) return "reset";
        if(judgeSpeech(cur, task.s, task.also_ok, task.is_name).ok) return false;
        return false;
      },
    });
    if(earlyTimer) clearTimeout(earlyTimer);
    if(n){
      const a = new Float32Array(n); let o = 0;
      for(const x of buf){ a.set(x, o); o += x.length; }
      try{ rec.acceptWaveformFloat(a, 16000); }catch(_){}
    }
    await new Promise(res => {
      const t = setTimeout(() => { onFinalResolve = null; res(); }, 650);
      onFinalResolve = () => { clearTimeout(t); res(); };
      try{ rec.retrieveFinalResult(); }catch(_){ clearTimeout(t); onFinalResolve = null; res(); }
    });
    try{ rec.remove(); }catch(_){}
    setTurnFrame(null);

    const raw = rawNow();
    if(!raw && cap.status === "silence"){
      return { ok:false, silence:true, raw:"", heard:"", reason:"silence", wavB64:null };
    }
    const v = judgeSpeech(raw, task.s, task.also_ok, task.is_name);
    return {
      ok: v.ok,
      silence: false,
      raw,
      heard: normFr(raw),
      reason: v.reason,
      wavB64: v.ok ? null : b64Wav(cap.all),
    };
  }

  function captureManual(task, sig){
    return new Promise((res, rej) => {
      if(sig && sig.aborted) return rej(new DOMException("Aborted","AbortError"));
      setTurnFrame("speak");
      $("manualExpect").innerHTML = `Cible : <em>${escHtml(task.s || "")}</em>` + (STATE.showGloss && task.s_en ? ` <span style="color:var(--ink-3);font-weight:500">(${escHtml(task.s_en)})</span>` : "");
      $("manualBar").classList.remove("hidden");
      const cleanup = () => {
        $("manualBar").classList.add("hidden");
        setTurnFrame(null);
        $("btnManualOk").onclick = null;
        $("btnManualErr").onclick = null;
      };
      if(sig) sig.addEventListener("abort", () => { cleanup(); rej(new DOMException("Aborted","AbortError")); }, { once:true });
      $("btnManualOk").onclick = () => { cleanup(); res({ ok:true, raw:task.s, heard:normFr(task.s), reason:"manual ok", wavB64:null }); };
      $("btnManualErr").onclick = () => { cleanup(); res({ ok:false, raw:"[manual error]", heard:"", reason:"manual error", wavB64:null }); };
    });
  }

  function captureTap(task, sig){
    return new Promise((res, rej) => {
      if(sig && sig.aborted) return rej(new DOMException("Aborted","AbortError"));
      const card = $("sceneCard");
      const targets = Array.from(card.querySelectorAll(".tap-target"));
      // If SVG doesn't have matching tap targets (fallback), show clean Done button
      if(!targets.length){
        return captureTpr(task, sig).then(res, rej);
      }
      setTurnFrame("tap");
      card.classList.add("tap-active");
      const handlers = [];
      const cleanup = () => {
        setTurnFrame(null);
        card.classList.remove("tap-active");
        handlers.forEach(([el, fn]) => el.removeEventListener("click", fn));
      };
      if(sig) sig.addEventListener("abort", () => { cleanup(); rej(new DOMException("Aborted","AbortError")); }, { once:true });

      targets.forEach(el => {
        const fn = () => {
          const got = (el.getAttribute("data-tap") || "").toLowerCase();
          const card = (el.getAttribute("data-card") || "").toLowerCase();
          const want = (task.tap_target || "").toLowerCase();
          const ok = got === want || card === want || got.includes(want) || want.includes(got);
          el.classList.add(ok ? "tap-hit" : "tap-miss");
          cleanup();
          res({ ok, raw: card && want.startsWith("carte_") ? card : got, heard: got, reason: ok ? "tap ok" : `tapped ${got} != ${want}`, wavB64: null });
        };
        handlers.push([el, fn]);
        el.addEventListener("click", fn);
      });
    });
  }

  function captureTpr(task, sig){
    return new Promise((res, rej) => {
      if(sig && sig.aborted) return rej(new DOMException("Aborted","AbortError"));
      setTurnFrame("tap");
      const btn = $("btnTprDone");
      const isTouchScreen = (task.student_action || "").toLowerCase().includes("écran");
      btn.textContent = isTouchScreen ? "👆 Touche ici" : `✓ Fait (${task.student_action || "OK"})`;
      btn.classList.remove("hidden");
      const card = $("sceneCard");
      const done = () => {
        btn.classList.add("hidden");
        btn.onclick = null;
        if(isTouchScreen) card.onclick = null;
        setTurnFrame(null);
        res({ ok:true, raw:"tpr", heard:"tpr", reason:"tpr done", wavB64:null });
      };
      if(sig) sig.addEventListener("abort", () => { btn.classList.add("hidden"); btn.onclick = null; card.onclick = null; setTurnFrame(null); rej(new DOMException("Aborted","AbortError")); }, { once:true });
      btn.onclick = done;
      if(isTouchScreen) card.onclick = done;
    });
  }

  // ---------- UI Helpers ----------
  function escHtml(s){ return String(s || "").replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[c])); }

  function setTurnFrame(mode){
    const f = $("turnFrame"), tab = $("micTab"), txt = $("micTabText");
    f.className = mode === "speak" ? "respond-speak" : (mode === "tap" ? "respond-tap" : "");
    if(mode === "speak"){
      tab.className = "show";
      txt.textContent = STATE.manual ? "Mode Manuel · Choisis" : "Parle maintenant";
    }else if(mode === "tap"){
      tab.className = "show tap-mode";
      txt.textContent = "Touche";
    }else{
      tab.className = "";
    }
  }

  function showHeard(text, cls){
    const b = $("heardBox");
    if(!text){ b.classList.add("hidden"); b.textContent = ""; return; }
    b.className = "heard-box" + (cls ? " " + cls : "");
    b.textContent = text;
  }

  function setScene(svgStr, labelIfEmpty){
    const card = $("sceneCard");
    card.classList.remove("flash-right", "flash-wrong", "tap-active");
    if(svgStr){
      card.innerHTML = svgStr;
    }else{
      card.innerHTML = `<div class="audio-only-card"><div class="sound-waves">🎧</div><div class="audio-only-sub">${escHtml(labelIfEmpty || "Écoute bien")}</div></div>`;
    }
  }

  function setWordBar(wb){
    const el = $("wordBar");
    if(wb){ el.textContent = wb; el.classList.remove("hidden"); }
    else{ el.textContent = ""; el.classList.add("hidden"); }
  }

  function setSpeaker(tier, voice, text, gloss, speaking){
    const av = $(tier === "peer" ? "peerAvatar" : "teacherAvatar");
    const nm = $(tier === "peer" ? "peerName" : "teacherName");
    const tx = $(tier === "peer" ? "peerText" : "teacherText");
    const gl = $(tier === "peer" ? "peerGloss" : "teacherGloss");
    const v = (voice || "marie").toLowerCase();
    av.innerHTML = avatarSvg(v);
    av.classList.toggle("speaking", Boolean(speaking));
    nm.textContent = v === "pierre" ? "Pierre" : (v === "sylvie" ? "Sylvie" : "Marie");
    tx.textContent = text || "";
    tx.classList.toggle("hidden", !(STATE.showScript && text));
    gl.textContent = gloss || "";
    gl.classList.toggle("hidden", !(STATE.showGloss && gloss));
  }

  async function flashCard(kind, sig){
    const card = $("sceneCard");
    card.classList.remove("flash-right", "flash-wrong");
    void card.offsetWidth;
    if(kind === "right"){
      card.classList.add("flash-right");
      playDing();
      await sleep(360, sig);
      card.classList.remove("flash-right");
    }else{
      card.classList.add("flash-wrong");
      await sleep(320, sig);
    }
  }

  async function fadeStage(fn, sig){
    const st = $("stageWrap");
    st.classList.add("fading");
    await sleep(220, sig);
    fn();
    st.classList.remove("fading");
    await sleep(220, sig);
  }

  function showOnly(viewId){
    ["viewHome","viewOrient","stageWrap","viewSummary"].forEach(id => $(id).classList.toggle("hidden", id !== viewId));
  }

  // ---------- 3-Tier Peer-Model Error Correction (Fade, NO zoom/slide!) ----------
  async function runSpokenCorrection(task, sig){
    // 1. Normal screen: red border + Marie "Non." + Marie models target
    await flashCard("wrong", sig);
    setSpeaker("teacher", "marie", "Non.", "No.", true);
    await playClip(MANIFEST.core_audio.non, sig);
    await sleep(240, sig);
    setSpeaker("teacher", "marie", task.s, task.s_en, true);
    await playClip(task.model_audio, sig);
    setSpeaker("teacher", "marie", task.s, task.s_en, false);
    await sleep(280, sig);

    // 2. Smooth opacity fade -> 3-tier peer layout (Card top, Marie middle, Pierre/Sylvie bottom)
    const pVoice = task.peer_voice || "pierre";
    await fadeStage(() => {
      $("sceneCard").classList.remove("flash-wrong");
      $("peerBanner").classList.remove("hidden");
      $("peerTier").classList.remove("hidden");
      setSpeaker("teacher", task.voice || "marie", task.t, task.t_en, false);
      setSpeaker("peer", pVoice, "", "", false);
      showHeard("", "");
    }, sig);

    // Marie asks full prompt -> Pierre/Sylvie models full response in own voice
    setSpeaker("teacher", task.voice || "marie", task.t, task.t_en, true);
    await playClip(task.cue_audio, sig);
    setSpeaker("teacher", task.voice || "marie", task.t, task.t_en, false);
    await sleep(260, sig);

    setSpeaker("peer", pVoice, task.s, task.s_en, true);
    await playClip(task.peer_audio || task.model_audio, sig);
    setSpeaker("peer", pVoice, task.s, task.s_en, false);
    await sleep(420, sig);

    // 3. Smooth opacity fade back to normal screen
    await fadeStage(() => {
      $("peerBanner").classList.add("hidden");
      $("peerTier").classList.add("hidden");
      setSpeaker("teacher", task.voice || "marie", task.t, task.t_en, false);
    }, sig);
  }

  // ---------- Single Task Execution ----------
  async function executeTask(ctx, task, baseSvg, phase, sig){
    const activeSvg = task.svg || baseSvg;
    setScene(activeSvg, ctx.exTitle);
    setWordBar(task.word_bar || null);
    showHeard("", "");

    const replayFn = async () => {
      setSpeaker("teacher", task.voice, task.t, task.t_en, true);
      await playClip(task.cue_audio, sig);
      setSpeaker("teacher", task.voice, task.t, task.t_en, false);
    };
    if(ACTIVE_RUN) ACTIVE_RUN.replay = replayFn;

    // Teacher / peer cue
    await replayFn();

    if(task.kind === "model"){
      await sleep(480, sig);
      return { hadError: false, scored: false, firstOk: true };
    }

    let attempts = 0;
    let firstOk = null;
    const MAX_ATTEMPTS = 4;

    while(attempts < MAX_ATTEMPTS){
      attempts++;
      let res;
      if(task.kind === "tap"){
        res = await captureTap(task, sig);
      }else if(task.kind === "tpr"){
        res = await captureTpr(task, sig);
      }else{
        res = await captureSpoken(task, sig);
        // Gentle single silence re-prompt without scoring an error on the very first silence
        if(res.silence && attempts === 1){
          showHeard("🔇 On n'a rien entendu — essaie encore.", "");
          await sleep(300, sig);
          await replayFn();
          res = await captureSpoken(task, sig);
        }
      }

      const isFirst = firstOk === null;
      if(isFirst) firstOk = res.ok;

      RUN_LOG.events.push({
        ts: new Date().toISOString(),
        lesson: ctx.lessonNum,
        contentLesson: ctx.contentLesson,
        exNum: ctx.exNum,
        role: ctx.isNew ? "new" : "review",
        partIdx: ctx.partIdx,
        taskId: task.id,
        phase: isFirst ? phase : "retest",
        kind: task.kind,
        cue: task.t,
        expect: task.s || task.tap_target || task.student_action,
        raw: res.raw,
        heard: res.heard,
        ok: res.ok,
        reason: res.reason,
        wavB64: res.wavB64 || undefined,
      });

      if(res.ok){
        if(task.kind === "speak") showHeard("✓ " + (task.s || res.raw), "ok");
        await flashCard("right", sig);
        await sleep(220, sig);
        return { hadError: !firstOk, scored: task.kind !== "tpr", firstOk };
      }

      // Wrong answer handling
      if(task.kind === "tap"){
        await flashCard("wrong", sig);
        setSpeaker("teacher", "marie", "Non.", "No.", true);
        await playClip(MANIFEST.core_audio.non, sig);
        // Highlight target card gold
        const hintEl = Array.from($("sceneCard").querySelectorAll(".tap-target")).find(el => {
          const g = (el.getAttribute("data-tap") || "").toLowerCase();
          const c = (el.getAttribute("data-card") || "").toLowerCase();
          const w = (task.tap_target || "").toLowerCase();
          return g === w || c === w || g.includes(w);
        });
        if(hintEl) hintEl.classList.add("tap-hint");
        await sleep(600, sig);
        setScene(activeSvg, ctx.exTitle);
        await replayFn();
      }else{
        showHeard(`✗ ${res.raw || "(silence)"} — cible : ${task.s}`, "err");
        await runSpokenCorrection(task, sig);
        if(attempts < MAX_ATTEMPTS){
          await replayFn();
        }
      }
    }
    // 4-trial fatigue cap: move on calmly
    return { hadError: true, scored: true, firstOk: false };
  }

  // ---------- Run Lesson (L1–L24) ----------
  async function startLesson(lessonNum, skipOrient = false){
    abortActive();
    const ac = new AbortController();
    const sig = ac.signal;
    ACTIVE_RUN = { abort: ac, skipEx: null, replay: null };

    // Ensure mic opened on user click if in Voice mode
    if(!STATE.manual && window.LISTENER && !LISTENER.audioReady){
      try{ await LISTENER.openMic(); }catch(_){}
    }

    const meta = MANIFEST.lessons.find(x => x.lesson === lessonNum);
    if(!meta) return;
    const lesson = await (await fetch(meta.file)).json();

    // Days 1–3 English procedural onboarding (ONLY when orientation_note_en present!)
    if(lesson.orientation_note_en && !skipOrient){
      $("orientTitle").textContent = `Lesson ${lesson.lesson} — Getting Started`;
      $("orientBody").textContent = lesson.orientation_note_en;
      showOnly("viewOrient");
      $("btnOrientStart").onclick = () => startLesson(lessonNum, true);
      return;
    }

    showOnly("stageWrap");
    $("topLabel").textContent = `Leçon ${lesson.lesson} / ${MANIFEST.learner_lessons_count}`;
    $("progFill").style.width = "0%";
    $("peerBanner").classList.add("hidden");
    $("peerTier").classList.add("hidden");
    $("restartBadge").classList.add("hidden");

    let newRight = 0, newTot = 0, revRight = 0, revTot = 0;
    const missedIds = new Set();

    try{
      // 1. Targeted Delayed Test at Lesson Start (exact previously missed tasks only!)
      if(STATE.delayed.length){
        $("exCounter").textContent = `Révision ciblée (${STATE.delayed.length})`;
        $("exBadge").textContent = "Rappel";
        $("exBadge").className = "ex-pill delay";
        const stillDelayed = [];
        for(const d of STATE.delayed){
          const r = await executeTask(
            { lessonNum: lesson.lesson, contentLesson: lesson.content_lesson, exNum: 0, isNew: false, partIdx: 0, exTitle: "Rappel" },
            d.task, d.baseSvg, "delayed", sig
          );
          if(r.scored){ revTot++; if(r.firstOk) revRight++; }
          // Firmness criterion: passed first-time-correct at lesson start -> permanently removed!
          if(!r.firstOk) stillDelayed.push(d);
        }
        STATE.delayed = stillDelayed;
        saveState();
      }

      // 2. Main Lesson Exercises (Exercise -> Part -> Task)
      const exs = lesson.exercises;
      for(let ei = 0; ei < exs.length; ei++){
        const ex = exs[ei];
        $("exCounter").textContent = `Exercice ${ei + 1} / ${exs.length} · ${ex.title}`;
        $("exBadge").textContent = ex.is_new ? "Nouveau" : "Révision";
        $("exBadge").className = "ex-pill " + (ex.is_new ? "new" : "rev");
        $("progFill").style.width = Math.round((ei / exs.length) * 100) + "%";

        let skipThisEx = false;
        const exAc = new AbortController();
        const combined = anySignal([sig, exAc.signal]);
        ACTIVE_RUN.skipEx = () => { skipThisEx = true; exAc.abort(); };

        const exMissed = [];

        try{
          for(let pi = 0; pi < ex.parts.length; pi++){
            const part = ex.parts[pi];
            let partLoops = 0;
            const MAX_PART_LOOPS = 2;

            while(partLoops < MAX_PART_LOOPS){
              partLoops++;
              let partHadError = false;
              const phase = partLoops === 1 ? "initial" : "part_firm";

              for(const tk of part.tasks){
                const r = await executeTask(
                  { lessonNum: lesson.lesson, contentLesson: lesson.content_lesson, exNum: ex.num, isNew: ex.is_new, partIdx: pi, exTitle: ex.title },
                  tk, ex.svg, phase, combined
                );
                if(phase === "initial" && r.scored){
                  if(ex.is_new){ newTot++; if(r.firstOk) newRight++; }
                  else{ revTot++; if(r.firstOk) revRight++; }
                }
                if(r.hadError){
                  partHadError = true;
                  if(!exMissed.some(x => x.id === tk.id)) exMissed.push(tk);
                  if(!missedIds.has(tk.id)){
                    missedIds.add(tk.id);
                    if(!STATE.delayed.some(d => d.id === tk.id)){
                      STATE.delayed.push({ id: tk.id, lesson: lesson.lesson, task: tk, baseSvg: ex.svg });
                      saveState();
                    }
                  }
                }
              }

              // Bracketed Part-Firming Rewind with ↺ badge!
              if(partHadError && part.bracket && partLoops < MAX_PART_LOOPS){
                $("restartBadge").classList.remove("hidden");
                setSpeaker("teacher", "marie", "On recommence.", "Let's start this part again.", true);
                await playClip(MANIFEST.core_audio.on_recommence, combined);
                await sleep(350, combined);
                $("restartBadge").classList.add("hidden");
              }else{
                break;
              }
            }
          }

          // End-of-exercise targeted check (exact missed tasks only!)
          if(exMissed.length){
            for(const tk of exMissed){
              await executeTask(
                { lessonNum: lesson.lesson, contentLesson: lesson.content_lesson, exNum: ex.num, isNew: false, partIdx: -1, exTitle: ex.title },
                tk, ex.svg, "after_ex", combined
              );
            }
          }
        }catch(err){
          if(skipThisEx && !sig.aborted){
            stopAudio(); setTurnFrame(null);
            continue;
          }
          throw err;
        }
      }

      $("progFill").style.width = "100%";

      // 3. Compute New/Review FTC% & Adaptive Repeat Rule (>=50% in C-L1..10, >33% in C-L11+)
      const totScored = newTot + revTot;
      const totRight = newRight + revRight;
      const errRate = totScored ? (totScored - totRight) / totScored : 0;
      const newFtc = newTot ? Math.round((newRight / newTot) * 100) : null;
      const revFtc = revTot ? Math.round((revRight / revTot) * 100) : null;
      const needsRepeat = totScored > 0 && errRate >= lesson.adaptive_repeat_threshold;

      STATE.completed[lesson.lesson] = { newFtc, revFtc, errRate: +errRate.toFixed(3), ts: new Date().toISOString() };
      saveState();

      RUN_LOG.lessons.push({
        lesson: lesson.lesson,
        contentLesson: lesson.content_lesson,
        newRight, newTot, newFtc,
        revRight, revTot, revFtc,
        errRate: +errRate.toFixed(3),
        needsRepeat,
        completedAt: new Date().toISOString(),
      });

      showLessonSummary(lesson, { newFtc, revFtc, newRight, newTot, revRight, revTot, errRate, needsRepeat });
    }catch(err){
      if(err && err.name === "AbortError") return;
      console.error(err);
    }
  }

  function showLessonSummary(lesson, st){
    showOnly("viewSummary");
    $("sumTitle").textContent = `Leçon ${lesson.lesson} terminée !`;
    $("sumSub").textContent = lesson.summary_en || "";

    const nf = $("sumNewFtc"), rf = $("sumRevFtc");
    nf.textContent = st.newFtc === null ? "—" : `${st.newFtc}%`;
    nf.className = "ftc-num " + (st.newFtc === null ? "" : (st.newFtc >= 70 ? "pass" : "warn"));
    rf.textContent = st.revFtc === null ? "—" : `${st.revFtc}%`;
    rf.className = "ftc-num " + (st.revFtc === null ? "" : (st.revFtc >= 90 ? "pass" : "warn"));

    const ra = $("sumRepeatAlert");
    if(st.needsRepeat){
      const pct = Math.round(st.errRate * 100);
      const thr = Math.round(lesson.adaptive_repeat_threshold * 100);
      ra.textContent = `⚠ Adaptive Repeat Triggered: ${pct}% error rate (threshold ${thr}%). Repeat Lesson ${lesson.lesson} before advancing so these patterns are 100% firm.`;
      ra.classList.remove("hidden");
    }else{
      ra.classList.add("hidden");
    }

    $("sumDetails").textContent = `New: ${st.newRight}/${st.newTot} · Review: ${st.revRight}/${st.revTot} · Delayed queue for next lesson: ${STATE.delayed.length} task(s).`;

    const isGateNext = lesson.lesson === MANIFEST.g15_after_learner_lesson;
    const hasNext = lesson.lesson < MANIFEST.learner_lessons_count;
    const btnNext = $("btnNextLesson");
    if(isGateNext){
      btnNext.textContent = "Passer le Test G15 (45 items) →";
      btnNext.onclick = () => startG15();
      btnNext.classList.remove("hidden");
    }else if(hasNext){
      btnNext.textContent = `Leçon ${lesson.lesson + 1} →`;
      btnNext.onclick = () => startLesson(lesson.lesson + 1);
      btnNext.classList.remove("hidden");
    }else{
      btnNext.textContent = "Retour à l'accueil";
      btnNext.onclick = () => showHome();
    }
    $("btnRepeatLesson").onclick = () => startLesson(lesson.lesson, true);
    $("btnSumDownload").onclick = downloadRunLog;
  }

  // ---------- 45-Item G15 Stop-Go Mastery Gate ----------
  async function startG15(){
    abortActive();
    const ac = new AbortController();
    const sig = ac.signal;
    ACTIVE_RUN = { abort: ac, skipEx: null, replay: null };

    if(!STATE.manual && window.LISTENER && !LISTENER.audioReady){
      try{ await LISTENER.openMic(); }catch(_){}
    }

    const g15 = await (await fetch("course/G15.json")).json();
    showOnly("stageWrap");
    $("topLabel").textContent = `Test de Maîtrise G15 · ${g15.total_items} items`;
    $("exBadge").textContent = "STOP-GO GATE";
    $("exBadge").className = "ex-pill gate";
    $("peerBanner").classList.add("hidden");
    $("peerTier").classList.add("hidden");
    $("restartBadge").classList.add("hidden");
    setWordBar(null);

    let right = 0, done = 0;
    const bySkill = {};

    try{
      for(const sec of g15.sections){
        for(const it of sec.items){
          done++;
          $("exCounter").textContent = `G15 · Item ${done} / ${g15.total_items} · ${sec.name}`;
          $("progFill").style.width = Math.round(((done - 1) / g15.total_items) * 100) + "%";
          setScene(sec.svg, sec.name);
          showHeard("", "");

          const fakeTask = {
            id: `G15-${it.num}`,
            kind: "speak",
            voice: "marie",
            t: it.t, t_en: it.t_en,
            s: it.s, s_en: it.s_en,
            also_ok: it.also_ok || [],
            beats: 3,
            cue_audio: it.cue_audio,
          };
          const replayFn = async () => {
            setSpeaker("teacher", "marie", it.t, it.t_en, true);
            await playClip(it.cue_audio, sig);
            setSpeaker("teacher", "marie", it.t, it.t_en, false);
          };
          ACTIVE_RUN.replay = replayFn;
          await replayFn();

          const res = await captureSpoken(fakeTask, sig);
          if(res.ok){ right++; await flashCard("right", sig); }
          else{
            await flashCard("wrong", sig);
            await sleep(220, sig);
            $("sceneCard").classList.remove("flash-wrong");
          }

          const sk = it.skill || "General";
          bySkill[sk] = bySkill[sk] || { ok:0, tot:0 };
          bySkill[sk].tot++;
          if(res.ok) bySkill[sk].ok++;

          RUN_LOG.events.push({
            ts: new Date().toISOString(),
            lesson: "G15", contentLesson: 15, exNum: 0, role: "gate", partIdx: 0,
            taskId: `G15-${it.num}`, phase: "g15", kind: "speak",
            cue: it.t, expect: it.s, raw: res.raw, heard: res.heard, ok: res.ok, reason: res.reason,
            wavB64: res.wavB64 || undefined,
          });
        }
      }

      $("progFill").style.width = "100%";
      const passed = right >= g15.pass_score;
      STATE.g15 = { score: right, total: g15.total_items, passed, ts: new Date().toISOString() };
      saveState();

      showOnly("viewSummary");
      $("sumTitle").textContent = passed ? `✓ G15 Réussi : ${right} / ${g15.total_items}` : `⚠ G15 : ${right} / ${g15.total_items} (Seuil : ${g15.pass_score})`;
      $("sumSub").textContent = passed
        ? "All 8 Phase I French Sentence Patterns passed Stop-Go Mastery! Ready for Lesson 20 (Content L16+)."
        : "Stop-Go Mastery Rule: Remediate the weak skill tracks below before advancing to Lesson 20.";
      $("sumNewFtc").textContent = `${right}/${g15.total_items}`;
      $("sumNewFtc").className = "ftc-num " + (passed ? "pass" : "warn");
      $("sumRevFtc").textContent = `${Math.round(100 * right / g15.total_items)}%`;
      $("sumRevFtc").className = "ftc-num " + (passed ? "pass" : "warn");
      $("sumRepeatAlert").classList.add("hidden");
      $("sumDetails").innerHTML = Object.entries(bySkill)
        .map(([k, v]) => `<div><strong>${escHtml(k)}:</strong> ${v.ok}/${v.tot}</div>`).join("");

      $("btnNextLesson").textContent = passed ? "Continuer · Leçon 20 →" : "Réviser Leçon 19 (C-L15)";
      $("btnNextLesson").onclick = () => startLesson(passed ? 20 : 19);
      $("btnRepeatLesson").textContent = "↺ Repasser G15";
      $("btnRepeatLesson").onclick = () => startG15();
      $("btnSumDownload").onclick = downloadRunLog;
    }catch(err){
      if(err && err.name === "AbortError") return;
      console.error(err);
    }
  }

  // ---------- Helpers: Signal, Abort, Export, Home Grid ----------
  function anySignal(signals){
    const c = new AbortController();
    for(const s of signals){
      if(s.aborted){ c.abort(); return c.signal; }
      s.addEventListener("abort", () => c.abort(), { once:true });
    }
    return c.signal;
  }

  function abortActive(){
    if(ACTIVE_RUN){ ACTIVE_RUN.abort.abort(); ACTIVE_RUN = null; }
    stopAudio();
    try{ window.LISTENER && LISTENER.micOff(); }catch(_){}
    setTurnFrame(null);
  }

  function downloadRunLog(){
    RUN_LOG.learner = STATE.name;
    RUN_LOG.exportedAt = new Date().toISOString();
    const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 16);
    const fname = `faultless-run-v2-${(STATE.name || "Learner").replace(/[^a-z0-9]/gi, "")}-${stamp}.json`;
    const blob = new Blob([JSON.stringify(RUN_LOG, null, 2)], { type:"application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fname;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  function nextUnfinishedLesson(){
    for(const l of MANIFEST.lessons){
      if(!STATE.completed[l.lesson]) return l.lesson;
    }
    return 1;
  }

  function renderHome(){
    const nxt = nextUnfinishedLesson();
    $("btnResume").textContent = `▶ Continuer · Leçon ${nxt}`;
    $("btnResume").onclick = () => startLesson(nxt);

    const grid = $("lessonGrid");
    const jGrid = $("jumpGrid");
    grid.innerHTML = "";
    jGrid.innerHTML = "";

    for(const l of MANIFEST.lessons){
      const done = STATE.completed[l.lesson];
      const card = document.createElement("button");
      card.className = "l-card" + (done ? " done" : "");
      const badge = done
        ? `<span class="l-badge ok">✓ Fait${done.revFtc !== null ? ` · ${done.revFtc}%` : ""}</span>`
        : (l.lesson === nxt ? `<span class="l-badge next">Suivant</span>` : "");
      card.innerHTML = `<div class="l-num">Leçon ${l.lesson}</div><div class="l-meta">${l.ex_count} ex. · ${l.task_count} tâches</div>${badge}`;
      card.onclick = () => startLesson(l.lesson);
      grid.appendChild(card);

      const jb = document.createElement("button");
      jb.className = "jump-btn";
      jb.textContent = `L${l.lesson}`;
      jb.onclick = () => { closeDrawer(); startLesson(l.lesson, true); };
      jGrid.appendChild(jb);

      if(l.lesson === MANIFEST.g15_after_learner_lesson){
        const gc = document.createElement("button");
        gc.className = "l-card gate";
        const gStatus = STATE.g15 ? (STATE.g15.passed ? `✓ ${STATE.g15.score}/45` : `⚠ ${STATE.g15.score}/45`) : "45 items · ≥40/45";
        gc.innerHTML = `<div><div class="l-num">🎯 Stop-Go Mastery Gate (G15)</div><div class="l-meta">Après Leçon ${l.lesson} · 8 structures françaises fondamentales</div></div><span class="l-badge next">${gStatus}</span>`;
        gc.onclick = () => startG15();
        grid.appendChild(gc);

        const jg = document.createElement("button");
        jg.className = "jump-btn gate";
        jg.textContent = "🎯 Test G15 (45 items)";
        jg.onclick = () => { closeDrawer(); startG15(); };
        jGrid.appendChild(jg);
      }
    }
  }

  function showHome(){
    abortActive();
    $("topLabel").textContent = "Bloc 1 · Leçons 1–24";
    $("progFill").style.width = "0%";
    renderHome();
    showOnly("viewHome");
  }

  function syncModeUI(){
    $("btnMode").textContent = STATE.manual ? "👆 Manuel" : "🎙 Micro";
    $("btnMode").classList.toggle("active", STATE.manual);
    $("chkManual").checked = STATE.manual;
    $("chkScript").checked = STATE.showScript;
    $("chkGloss").checked = STATE.showGloss;
    $("inpLearnerName").value = STATE.name;
  }

  function openDrawer(){ $("drawerBackdrop").classList.remove("hidden"); $("drawer").classList.remove("hidden"); }
  function closeDrawer(){ $("drawerBackdrop").classList.add("hidden"); $("drawer").classList.add("hidden"); }

  // ---------- Boot ----------
  async function init(){
    MANIFEST = await (await fetch("course/manifest.json")).json();
    syncModeUI();
    renderHome();

    $("btnHome").onclick = showHome;
    $("btnDownloadRun").onclick = downloadRunLog;
    $("btnDrawerDownload").onclick = downloadRunLog;
    $("btnDrawer").onclick = openDrawer;
    $("btnDrawerClose").onclick = closeDrawer;
    $("drawerBackdrop").onclick = closeDrawer;
    $("btnReplay").onclick = () => { if(ACTIVE_RUN && ACTIVE_RUN.replay) ACTIVE_RUN.replay(); };
    $("btnMode").onclick = () => { STATE.manual = !STATE.manual; saveState(); syncModeUI(); };
    $("chkManual").onchange = e => { STATE.manual = e.target.checked; saveState(); syncModeUI(); };
    $("chkScript").onchange = e => { STATE.showScript = e.target.checked; saveState(); };
    $("chkGloss").onchange = e => { STATE.showGloss = e.target.checked; saveState(); };
    $("inpLearnerName").onchange = e => { STATE.name = e.target.value.trim() || "Jon"; saveState(); };
    $("btnSkipEx").onclick = () => { closeDrawer(); if(ACTIVE_RUN && ACTIVE_RUN.skipEx) ACTIVE_RUN.skipEx(); };
    $("btnResetProgress").onclick = () => {
      if(!confirm("Effacer toute la progression locale v2 ?")) return;
      STATE.completed = {}; STATE.delayed = []; STATE.g15 = null; saveState();
      closeDrawer(); showHome();
    };

    // Register v2 service worker for standalone PWA installation & offline audio caching
    if("serviceWorker" in navigator){
      navigator.serviceWorker.register("sw.js", { scope: "./" }).catch(err => console.warn("SW register:", err));
    }
    let deferredInstall = null;
    window.addEventListener("beforeinstallprompt", e => {
      e.preventDefault();
      deferredInstall = e;
      const bi = $("btnInstall");
      if(bi){
        bi.classList.remove("hidden");
        bi.onclick = async () => {
          if(!deferredInstall) return;
          deferredInstall.prompt();
          await deferredInstall.userChoice.catch(()=>{});
          deferredInstall = null;
          bi.classList.add("hidden");
        };
      }
    });

    // Start loading Vosk French WASM model in background
    bootVosk();
  }

  init().catch(err => {
    console.error("Boot failed:", err);
    $("topLabel").textContent = "Erreur chargement manifest";
  });
})();
