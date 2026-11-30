// Kural UI and conversation flow. States: idle, asking, confirming, correcting, filed, resolving, status, closed.
(function () {
  const L = window.KuralLogic;
  const $ = id => document.getElementById(id);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const STAGES = ['Filed', 'Assigned', 'In Progress', 'Resolved'];
  let geo = {};   // GPS / address details gathered for the complaint being reported

  // All spoken phrases live here so they are easy to edit.
  const PH = {
    ta: {
      greet: 'வணக்கம்! என்ன பிரச்சனை? உங்கள் வார்த்தைகளில் சொல்லுங்கள்.',
      askIssue: 'என்ன பிரச்சனை? உங்கள் வார்த்தைகளில் சொல்லுங்கள்.',
      askLoc: 'எந்த தெரு அல்லது அருகில் உள்ள அடையாளம் எது?',
      askDistrict: 'எந்த மாவட்டம்?',
      askState: 'எந்த மாநிலம்?',
      which: (a, b) => a + ' ஆ, அல்லது ' + b + ' ஆ?',
      confirm: (c, i, l, d) => l + ' இல் ' + i + ' பிரச்சனை' + (d ? ', ' + d : '') + '. சரியா?',
      verify: x => 'எனக்குப் புரிந்தது: ' + x + '. சரியா?',
      again: 'சரி, மீண்டும் சொல்லுங்கள்.',
      yesno: 'ஆமா அல்லது இல்ல என்று சொல்லுங்கள்.',
      whatChange: 'என்ன மாற்ற வேண்டும்?',
      retry: 'கேட்கவில்லை. மீண்டும் சொல்லுங்கள்.',
      filed: (id, dept) => 'டெமோ புகார் பதிவாகிவிட்டது. எண்: ' + id + '. துறை: ' + dept + '.',
      status: (id, s) => id + ' புகாரின் நிலை: ' + s + '.',
      none: 'இன்னும் புகார் எதுவும் இல்லை.',
      fixedQ: 'பிரச்சனை சரி ஆயிடுச்சா?',
      closed: 'நன்றி. புகார் முடிக்கப்பட்டது.',
      reopened: 'மீண்டும் பதிவு செய்தேன். புகார் மறுபடியும் துறைக்கு ஒதுக்கப்பட்டது.',
      stages: { 'Filed': 'பதிவானது', 'Assigned': 'ஒதுக்கப்பட்டது', 'In Progress': 'நடந்துகொண்டிருக்கிறது', 'Resolved': 'தீர்க்கப்பட்டது', 'Reopened': 'மீண்டும் திறக்கப்பட்டது', 'Closed': 'முடிந்தது' }
    },
    en: {
      greet: 'Hello! What problem do you want to report? Tell me in your own words.',
      askIssue: 'What is the problem? Tell me in your own words.',
      askLoc: 'Which street or nearby landmark?',
      askDistrict: 'Which district?',
      askState: 'Which state?',
      which: (a, b) => a + ' or ' + b + '?',
      confirm: (c, i, l, d) => i + ' problem in ' + l + (d ? ', ' + d : '') + '. Is that correct?',
      verify: x => 'I understood: ' + x + '. Is that right?',
      again: 'OK, please say it again.',
      yesno: 'Please say yes or no.',
      whatChange: 'What should I change?',
      retry: "I could not hear you. Please say it again.",
      filed: (id, dept) => 'Demo complaint registered. Reference: ' + id + '. Department: ' + dept + '.',
      status: (id, s) => 'Complaint ' + id + ' is ' + s + '.',
      none: 'You have no complaints yet.',
      fixedQ: 'Has the problem been fixed?',
      closed: 'Thank you. The complaint is closed.',
      reopened: 'Registered again. The complaint goes back to the department.',
      stages: {}
    }
  };

  let lang = 'ta', recLang = 'ta-IN', state = 'idle', draft = {}, rec = null;
  let lastSpoken = '', pending = null, verifying = false, silences = 0, locAsks = 0, issueAsks = 0;

  const t = (k, ...a) => { const p = PH[lang][k]; return typeof p === 'function' ? p(...a) : p; };
  const issueName = k => L.ISSUES[k][lang];
  const stageName = s => (lang === 'ta' && PH.ta.stages[s]) || s;

  // ---------- storage (localStorage, survives refresh) ----------
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('kural') || '{"n":0,"list":[]}'); } catch (e) { return { n: 0, list: [] }; } },
    set(v) { try { localStorage.setItem('kural', JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
  };
  const latest = () => store.get().list.slice(-1)[0];

  // ---------- small UI helpers ----------
  function setStatus(s) {
    const labels = { idle: 'Ready', listening: 'Listening', thinking: 'Thinking', speaking: 'Speaking' };
    $('status').textContent = labels[s]; $('status').className = 'pill ' + s;
    $('mic').classList.toggle('on', s === 'listening');
  }
  function caption(who, text) {
    const box = $('captions'), h = box.querySelector('.hint'); if (h) h.remove();
    const p = document.createElement('p'); p.className = who; p.textContent = text;
    box.appendChild(p); box.scrollTop = box.scrollHeight;
  }
  const live = s => { $('live').textContent = s; };
  function notice(msg) { $('notice').textContent = msg; $('notice').hidden = !msg; }
  function chips(items) {
    const box = $('chips'); box.innerHTML = '';
    items.forEach(([label, value]) => {
      const b = document.createElement('button'); b.textContent = label;
      b.onclick = () => { box.innerHTML = ''; handleHeard(value, 1); };
      box.appendChild(b);
    });
  }
  const issueChips = () => chips(Object.keys(L.ISSUES).map(k => [issueName(k), L.ISSUES[k].en]));
  const locChips = () => chips(Object.keys(L.LOCS).map(n => [n, n]));

  function render(c) {
    const card = $('card');
    if (!c) { card.hidden = true; return; }
    card.hidden = false;
    card.innerHTML = '<h2>Your latest complaint <span class="tag">Demo: simulated</span></h2>' +
      '<div class="id"></div><dl></dl><div class="sms"></div>';
    card.querySelector('.id').textContent = c.id;
    const rows = [['Category', c.issue === 'other' ? 'Other' : L.ISSUES[c.issue].en], ['Location', c.loc], ...(c.district ? [['District', c.district]] : []), ...(c.state ? [['State', c.state]] : []), ['Since', c.dur || 'not stated'], ...(c.desc ? [['Details', c.desc]] : []), ['Department', c.dept + ' (demo)'], ['Status', c.status]];
    const dl = card.querySelector('dl');
    rows.forEach(([k, v]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; dl.append(dt, dd); });
    card.querySelector('.sms').textContent = 'SMS (simulated): Your complaint ' + c.id + ' is ' + c.status + '.';
    const idx = c.status === 'Closed' ? 3 : c.status === 'Reopened' ? 1 : STAGES.indexOf(c.status);   // progress tracker
    const ol = document.createElement('ol'); ol.className = 'steps';
    STAGES.forEach((st, i) => { const li = document.createElement('li'); li.textContent = st; if (i <= idx) li.className = 'done'; ol.appendChild(li); });
    card.insertBefore(ol, card.querySelector('.sms'));
    const wrap = document.createElement('div'); wrap.className = 'map';
    if (c.lat != null) {
      const f = document.createElement('iframe'); f.title = 'Complaint location map'; f.loading = 'lazy';
      f.src = 'https://www.openstreetmap.org/export/embed.html?bbox=' + [c.lon - 0.004, c.lat - 0.003, c.lon + 0.004, c.lat + 0.003].join('%2C') + '&layer=mapnik&marker=' + c.lat + '%2C' + c.lon;
      wrap.appendChild(f);
    }
    const cap = document.createElement('div'); cap.className = 'mapCap'; cap.textContent = (c.pinNote || 'Map pin not found for this address') + '. ';
    const link = document.createElement('a'); link.target = '_blank'; link.rel = 'noopener';
    link.href = c.lat != null ? 'https://www.google.com/maps?q=' + c.lat + ',' + c.lon : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([c.loc, c.district, c.state].filter(Boolean).join(', '));
    link.textContent = 'Open in Google Maps'; cap.appendChild(link); wrap.appendChild(cap);
    card.insertBefore(wrap, card.querySelector('.steps'));
  }

  // ---------- speech output ----------
  const pickVoice = l => (speechSynthesis.getVoices() || []).find(v => v.lang.toLowerCase().replace('_', '-').startsWith(l));
  function say(text) {
    caption('k', text); lastSpoken = text;
    return new Promise(res => {
      if (!('speechSynthesis' in window)) { notice('This browser cannot speak. Captions are shown instead.'); return res(); }
      if (lang === 'ta' && !pickVoice('ta')) { notice('No Tamil voice on this device, so Kural shows captions only. Try English, or install a Tamil voice.'); return res(); }
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
      const v = pickVoice(lang); if (v) u.voice = v;
      u.onend = u.onerror = () => { setStatus('idle'); res(); };
      setStatus('speaking'); speechSynthesis.speak(u);
    });
  }

  // ---------- speech input ----------
  function stopRec() { if (rec) { rec.onend = rec.onerror = rec.onresult = null; try { rec.abort(); } catch (e) { /* already stopped */ } rec = null; } }
  function listen() {
    $('retry').hidden = true;
    if (!SR) { notice('Speech recognition is not supported here. Use Chrome or Edge, or the demo phrases below.'); setStatus('idle'); $('demo').open = true; return; }
    stopRec();
    const r = rec = new SR(); r.lang = recLang; r.interimResults = true; r.maxAlternatives = 1;
    let got = false;
    const timer = setTimeout(() => r.abort(), 6000);   // 6 s of silence -> retry prompt
    r.onresult = e => {   // live captions while speaking, then the final transcript
      clearTimeout(timer); const res = e.results[e.results.length - 1];
      if (!res.isFinal) { live(res[0].transcript); return; }
      got = true; live(''); handleHeard(res[0].transcript, res[0].confidence);
    };
    r.onerror = e => {   // show the real reason instead of silently retrying
      const why = {
        'not-allowed': 'Microphone is blocked. Click the lock icon in the address bar, allow Microphone, then reload.',
        'service-not-allowed': 'Microphone is blocked. Allow it in the browser settings, then reload.',
        'audio-capture': 'No microphone found. Check Windows Settings > System > Sound > Input.',
        'network': 'Speech recognition needs an internet connection (it uses an online service). Check your internet.',
        'language-not-supported': 'Speech recognition does not support this language here. Switch to English.'
      }[e.error];
      if (why) { got = true; clearTimeout(timer); notice(why + ' [' + e.error + ']'); $('demo').open = true; setStatus('idle'); }
    };
    r.onend = () => { clearTimeout(timer); if (!got) onSilence(); };
    setStatus('listening'); r.start();
  }
  async function onSilence() {
    silences++;
    if (silences <= 2) { await say(t('retry')); listen(); }
    else { silences = 0; setStatus('idle'); $('retry').hidden = false; notice('Still nothing heard. Tap Try again, move somewhere quieter, or switch language.'); }
  }

  // ---------- conversation ----------
  async function handleHeard(text, conf) {
    stopRec(); setStatus('thinking'); caption('u', text);
    if (L.latinRatio(text) > 0.6) recLang = 'en-IN'; else if (/[\u0B80-\u0BFF]/.test(text)) recLang = 'ta-IN';
    if (verifying) {
      const yn = L.yesNo(text);
      if (yn === true) { verifying = false; const x = pending; pending = null; return process(x); }
      if (yn === false) { verifying = false; pending = null; await say(t('again')); return listen(); }
      await say(t('yesno')); return listen();
    }
    if (conf > 0 && conf < 0.6) {   // unclear speech: never guess, read back and confirm
      pending = text; verifying = true; await say(t('verify', text)); return listen();
    }
    return process(text);
  }

  async function process(text) {
    silences = 0; notice('');
    if (L.isStatus(text) && state !== 'confirming') return showStatus();
    if (state === 'resolving') {
      const yn = L.yesNo(text);
      if (yn === null) { await say(t('yesno')); return listen(); }
      return yn ? closeComplaint() : reopenComplaint();
    }
    if (state === 'confirming') {
      const yn = L.yesNo(text);
      if (yn === true) return fileComplaint();
      if (yn === false) { state = 'correcting'; await say(t('whatChange')); return listen(); }
      await say(t('yesno')); return listen();
    }
    if (['filed', 'closed', 'status', 'idle'].includes(state)) { draft = {}; locAsks = issueAsks = 0; }
    if (state === 'asking' && draft.slot) { const k = draft.slot; draft.slot = null; draft[k] = text.trim(); return next(); }
    let ai = null;
    try { ai = await aiExtract(text); } catch (e) { notice('AI is unavailable (' + e.message + '). Using basic understanding.'); }
    if (ai) {   // AI mode: understands any wording, any place
      if (ai.intent === 'status') return showStatus();
      if (ai.intent === 'question' && ai.answer) { await say(ai.answer); return listen(); }
      if (L.ISSUES[ai.issue]) draft.issue = ai.issue;
      if (ai.location) draft.loc = ai.location;
      if (ai.district) draft.district = ai.district;
      if (ai.state) draft.state = ai.state;
      if (ai.duration) draft.dur = ai.duration;
      if (ai.description) draft.desc = ai.description;
      draft.amb = null;
    } else {   // basic mode: keywords + free-text place detection
      const p = L.parse(text);
      if (p.issue) draft.issue = p.issue;
      if (p.loc) draft.loc = p.loc;
      if (p.dur) draft.dur = p.dur;
      draft.amb = p.ambiguous; draft.desc = draft.desc || text;
    }
    return next();
  }

  async function next() {
    fillFromGeo();
    if (draft.amb) { const [a, b] = draft.amb; draft.amb = null; draft.loc = null; state = 'asking'; chips([[a, a], [b, b]]); await say(t('which', a, b)); return listen(); }
    if (!draft.issue) { state = 'asking'; issueAsks++; issueChips(); await say(t('askIssue')); return listen(); }
    for (const [k, ph] of [['loc', 'askLoc'], ['district', 'askDistrict'], ['state', 'askState']]) {   // precise place: area, district, state
      if (!draft[k]) { state = 'asking'; draft.slot = k; $('chips').innerHTML = ''; await say(t(ph)); return listen(); }
    }
    state = 'confirming'; $('chips').innerHTML = '';
    chips([[lang === 'ta' ? 'ஆமா' : 'Yes', 'aama'], [lang === 'ta' ? 'இல்ல' : 'No', 'illa']]);
    await say(t('confirm', null, issueName(draft.issue), place(), draft.dur));
    return listen();
  }

  async function fileComplaint() {
    $('chips').innerHTML = '';
    const s = store.get(); s.n++;
    const c = { id: L.makeId(s.n), issue: draft.issue, loc: draft.loc, district: draft.district, state: draft.state, lat: geo.lat, lon: geo.lon, pinNote: geo.lat != null ? 'Exact GPS location' : null, dur: draft.dur || null, desc: draft.desc || '', dept: L.ISSUES[draft.issue].dept, status: 'Filed', at: Date.now() };
    await pinFromText(c); geo = {};
    s.list.push(c); store.set(s); render(c); state = 'filed';
    await say(t('filed', c.id.replace(/-/g, ' ').split('').join(' '), c.dept));
  }

  async function showStatus() {
    $('chips').innerHTML = '';
    const c = latest(); if (!c) { await say(t('none')); return; }
    render(c); state = 'status';
    await say(t('status', c.id.replace(/-/g, ' ').split('').join(' '), stageName(c.status)));
  }

  async function advance() {   // demo control: moves the latest complaint to the next stage
    const c = latest(); if (!c) { await say(t('none')); return; }
    if (c.status === 'Closed' || c.status === 'Resolved') return;
    c.status = c.status === 'Reopened' ? 'Assigned' : STAGES[STAGES.indexOf(c.status) + 1];
    const s = store.get(); s.list[s.list.length - 1] = c; store.set(s); render(c);
    await say(t('status', c.id.replace(/-/g, ' ').split('').join(' '), stageName(c.status)));
    if (c.status === 'Resolved') { state = 'resolving'; await say(t('fixedQ')); listen(); }
  }
  function setLatest(status) { const s = store.get(); s.list[s.list.length - 1].status = status; store.set(s); render(s.list[s.list.length - 1]); }
  async function closeComplaint() { setLatest('Closed'); state = 'closed'; await say(t('closed')); }
  async function reopenComplaint() { setLatest('Reopened'); state = 'filed'; await say(t('reopened')); }

  // ---------- location: spoken area/district/state, optional GPS, and a map pin ----------
  const place = () => [draft.loc, draft.district, draft.state].filter(Boolean).join(', ');
  function fillFromGeo() { ['loc', 'district', 'state'].forEach(k => { if (!draft[k] && geo[k]) draft[k] = geo[k]; }); }
  async function nominatim(path) {   // free OpenStreetMap lookup, no key needed
    const r = await fetch('https://nominatim.openstreetmap.org/' + path + '&format=jsonv2&accept-language=en'); return r.json();
  }
  function useGps() {
    if (!navigator.geolocation) { notice('This browser cannot share a GPS location. Say the place instead.'); return; }
    notice('Getting your location...'); setStatus('thinking');
    navigator.geolocation.getCurrentPosition(async pos => {
      geo = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      try {
        const a = (await nominatim('reverse?addressdetails=1&zoom=18&lat=' + geo.lat + '&lon=' + geo.lon)).address || {};
        geo.state = a.state; geo.district = a.state_district || a.county || a.city || a.district;
        geo.loc = [a.road, a.neighbourhood || a.suburb, a.village || a.town || a.city_district].filter(Boolean).join(', ') || null;
      } catch (e) { /* offline: coordinates only */ }
      setStatus('idle');
      notice('Location captured' + (geo.district ? ': ' + [geo.loc, geo.district, geo.state].filter(Boolean).join(', ') : ' (coordinates only)') + '.');
      if (state === 'asking') next();
    }, err => { setStatus('idle'); notice('Could not get GPS (' + err.message + '). You can say the place instead.'); }, { enableHighAccuracy: true, timeout: 15000 });
  }
  async function pinFromText(c) {   // no GPS: try to place a pin from the spoken address
    if (c.lat != null) return;
    try {
      let j = await nominatim('search?limit=1&q=' + encodeURIComponent([c.loc, c.district, c.state].filter(Boolean).join(', ')));
      if (j[0]) c.pinNote = 'Matched from the spoken address (approximate)';
      else { j = await nominatim('search?limit=1&q=' + encodeURIComponent([c.district, c.state].filter(Boolean).join(', '))); if (j[0]) c.pinNote = 'District centre only (approximate)'; }
      if (j[0]) { c.lat = +j[0].lat; c.lon = +j[0].lon; }
    } catch (e) { /* offline: no map pin */ }
  }

  // ---------- optional AI understanding (Gemini). The key stays in this browser only, never in the repo. ----------
  const DEFAULT_MODEL = 'gemini-2.5-flash';
  const aiCfg = () => { try { return JSON.parse(localStorage.getItem('kural_ai') || '{}'); } catch (e) { return {}; } };
  function aiShow() {
    const c = aiCfg();
    $('aiState').textContent = c.key ? 'AI understanding is ON (model: ' + (c.model || DEFAULT_MODEL) + ').' : 'AI key not set: Kural uses basic understanding (keywords and place detection).';
  }
  async function aiExtract(text) {
    const c = aiCfg(); if (!c.key) return null;
    const prompt = 'You help residents of Tamil Nadu report civic problems by voice. Speech may be Tamil, English or Romanised Tamil mixed. ' +
      'Draft so far: ' + JSON.stringify({ issue: draft.issue, location: draft.loc, duration: draft.dur }) + '. The user said: "' + text + '". ' +
      'Return ONLY JSON: {"intent":"report|status|question|other","issue":"streetlight|garbage|drainage|water|road|other|null",' +
      '"description":"short English summary of the problem or null","location":"the street/landmark exactly as the user said it, or null","district":"district if said, or null","state":"state if said, or null","duration":"like 5 days, or null",' +
      '"answer":"if intent is question, a short helpful answer in the user\'s language, otherwise null"}. Never invent details. Use null when not stated.';
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + (c.model || DEFAULT_MODEL) + ':generateContent?key=' + encodeURIComponent(c.key);
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0 } }) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json(); const raw = (((j.candidates || [])[0] || {}).content || { parts: [{}] }).parts[0].text || '';
    return JSON.parse(raw.replace(/```json|```/g, '').trim());
  }
  $('aiSave').onclick = () => {
    const key = $('aiKey').value.trim(), model = $('aiModel').value.trim() || DEFAULT_MODEL;
    try { localStorage.setItem('kural_ai', JSON.stringify({ key, model })); } catch (e) { /* storage blocked */ }
    $('aiKey').value = ''; aiShow();
  };

  // ---------- wiring ----------
  function start() {
    if ('speechSynthesis' in window) speechSynthesis.cancel();   // tapping the mic interrupts Kural
    stopRec(); silences = 0; verifying = false; notice('');
    if (state === 'filed' || state === 'closed') { state = 'idle'; }
    (state === 'idle' ? say(t('greet')) : Promise.resolve()).then(listen);
  }
  $('mic').onclick = start;
  $('again').onclick = () => { if (lastSpoken) say(lastSpoken); };
  $('retry').onclick = start;
  $('gps').onclick = useGps;
  function setLang(l) {
    lang = l; recLang = l === 'ta' ? 'ta-IN' : 'en-IN'; notice('');
    $('ta').classList.toggle('on', l === 'ta'); $('en').classList.toggle('on', l === 'en');
    document.documentElement.lang = l === 'ta' ? 'ta' : 'en';
  }
  $('ta').onclick = () => setLang('ta'); $('en').onclick = () => setLang('en');

  // Demo mode: the full flow works without a microphone.
  const DEMOS = [
    ['Streetlight', 'Temple Road la street light 5 naala eriyala'], ['Water leak', 'Gandhi Nagar la thanni pipe leak aaguthu'],
    ['Road', 'Bus Stand Road la pallam irukku'], ['Drain', 'Anna Nagar la sakkadai adaichiruku'], ['Garbage', 'Market Street la kuppai 3 naala'],
    ['Unclear speech', '__noisy__'], ['Yes', 'aama'], ['No', 'illa'], ['Status', 'En complaint status enna?'], ['Advance status', '__advance__']
  ];
  DEMOS.forEach(([label, phrase]) => {
    const b = document.createElement('button'); b.textContent = label;
    b.onclick = () => {
      if (phrase === '__advance__') return advance();
      if (phrase === '__noisy__') return handleHeard('temple road light', 0.4);
      if (state === 'idle' || state === 'filed' || state === 'closed') caption('k', '(demo)');
      handleHeard(phrase, 1);
    };
    $('demoBtns').appendChild(b);
  });

  if (!SR) { notice('This browser has no speech recognition. Use Chrome or Edge for the microphone, or try the demo phrases.'); $('demo').open = true; }
  render(latest()); aiShow();
  if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => {};
})();
