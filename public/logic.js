// Kural logic: parsing complaints from Tamil / English / Romanised Tamil speech. No DOM here.
(function (root) {
  const ISSUES = {
    streetlight: { re: /light|vilakku|vilaku|eriyala|எரியல|விளக்கு/i, dept: 'Electrical', ta: 'தெருவிளக்கு', en: 'streetlight' },
    garbage: { re: /kuppai|garbage|trash|waste|குப்பை/i, dept: 'Sanitation', ta: 'குப்பை', en: 'garbage' },
    drainage: { re: /drain|sakkadai|சாக்கடை|கழிவுநீர்/i, dept: 'Sanitation', ta: 'சாக்கடை', en: 'drainage' },
    water: { re: /thanni|water|leak|pipe|kasivu|தண்ணீர்|குழாய்|கசிவு/i, dept: 'Water Supply', ta: 'தண்ணீர் கசிவு', en: 'water leak' },
    road: { re: /pallam|pothole|road|சாலை|ரோடு|பள்ளம்/i, dept: 'Roads', ta: 'சாலை', en: 'road' },
    other: { re: /other|vera|வேறு|மற்றவை/i, dept: 'General', ta: 'மற்றவை', en: 'other' }
  };
  const LOCS = {
    'Temple Road': ['temple road', 'temple', 'கோயில் சாலை', 'கோவில் ரோடு'],
    'Bus Stand Road': ['bus stand road', 'bus stand', 'பேருந்து நிலையம்'],
    'Market Street': ['market street', 'market', 'சந்தை'],
    'Gandhi Nagar': ['gandhi nagar', 'gandhi', 'காந்தி நகர்'],
    'Anna Nagar': ['anna nagar', 'anna', 'அண்ணா நகர்']
  };
  const YES = ['aama', 'ama', 'yes', 'seri', 'sari', 'ok', 'okay', 'pannunga', 'correct', 'ஆமா', 'ஆம்', 'ஆமாம்', 'சரி', 'பண்ணுங்க'];
  const NO = ['illa', 'illai', 'no', 'vendam', 'wrong', 'இல்ல', 'இல்லை', 'வேண்டாம்', 'தவறு'];

  const norm = s => (s || '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

  function lev(a, b) {
    const m = a.length, n = b.length;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  // Fuzzy-match every known location. Returns candidates sorted by score (best first).
  function findLocs(text) {
    const words = norm(text).split(' ').filter(Boolean);
    const out = [];
    for (const [name, aliases] of Object.entries(LOCS)) {
      let best = { name, score: 0, win: '' };
      for (const al of aliases) {
        const n = al.split(' ').length;
        for (let i = 0; i + n <= words.length; i++) {
          const win = words.slice(i, i + n).join(' ');
          const score = 1 - lev(win, al) / Math.max(win.length, al.length);
          if (score > best.score || (score === best.score && win.length > best.win.length)) best = { name, score, win };
        }
      }
      if (best.score >= 0.75) out.push(best);
    }
    return out.sort((a, b) => b.score - a.score);
  }


  // Free-text place: any street/landmark the speaker names (not limited to the sample list).
  const MARK = ['la', 'laa', 'il', 'இல்', 'இல'];
  const PREP = ['in', 'at', 'near', 'opposite', 'beside', 'behind', 'on'];
  const END = ['for', 'since', 'from', 'and', 'is', 'are', 'has', 'have', 'not', 'there', 'because', 'but', 'still', 'was'];
  function freeLoc(raw) {
    const w = norm(raw).split(' ').filter(Boolean);
    const clean = a => a.filter(x => !/^\d+$/.test(x) && !/^(enga|our|my|the|a|oru)$/i.test(x));
    let pick = null;
    const mi = w.findIndex(x => MARK.includes(x));
    if (mi > 0) pick = clean(w.slice(Math.max(0, mi - 3), mi));
    if (!pick || !pick.length) {
      const pi = w.findIndex((x, i) => PREP.includes(x) && i < w.length - 1);
      if (pi >= 0) { const out = []; for (let j = pi + 1; j < w.length && out.length < 4 && !END.includes(w[j]); j++) out.push(w[j]); pick = clean(out); }
    }
    if (!pick || !pick.length) return null;
    const text = pick.join(' ');
    if (Object.entries(ISSUES).some(([k, v]) => k !== 'road' && k !== 'other' && v.re.test(text))) return null;
    return { name: text.replace(/(^|\s)([a-z])/g, (m, a, b) => a + b.toUpperCase()), win: text };
  }

  function findDuration(t) {
    let m;
    if ((m = t.match(/(\d+)\s*(naala|naal|nal|நாள்|நாளா|நாட்கள்|days?)/i))) return m[1] + ' days';
    if ((m = t.match(/(\d+)\s*(vaaram|வாரம்|weeks?)/i))) return m[1] + ' weeks';
    if ((m = t.match(/(\d+)\s*(mani|மணி|hours?)/i))) return m[1] + ' hours';
    return null;
  }

  // parse(): never invents details. Missing fields stay null; close location matches are returned as `ambiguous`.
  function parse(text) {
    let t = norm(text);
    const locs = findLocs(t);
    const res = { issue: null, loc: null, dur: null, ambiguous: null };
    if (locs.length) {
      res.loc = locs[0].name;
      if (locs.length > 1 && locs[0].score - locs[1].score < 0.08) res.ambiguous = [locs[0].name, locs[1].name];
      t = t.replace(locs[0].win, ' ');
    }
    else {
      const f = freeLoc(t);
      if (f) { res.loc = f.name; t = t.replace(f.win, ' '); }
    }
    res.dur = findDuration(t);
    for (const [k, v] of Object.entries(ISSUES)) if (v.re.test(t)) { res.issue = k; break; }
    return res;
  }

  function yesNo(text) {
    const toks = norm(text).split(' ');
    if (toks.some(w => NO.includes(w))) return false;
    if (toks.some(w => YES.includes(w))) return true;
    return null;
  }

  const isStatus = text => /status|enna aachu|என்ன ஆச்சு|நிலை|ஸ்டேட்டஸ்/i.test(text);

  function latinRatio(text) {
    const letters = (text.match(/\p{L}/gu) || []);
    return letters.length ? letters.filter(c => /[a-z]/i.test(c)).length / letters.length : 0;
  }

  function makeId(n, d = new Date()) {
    const p = x => String(x).padStart(2, '0');
    return 'KRL-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + String(n).padStart(4, '0');
  }

  const api = { freeLoc, ISSUES, LOCS, norm, lev, findLocs, parse, yesNo, isStatus, latinRatio, makeId };
  root.KuralLogic = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
