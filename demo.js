/* بيانات افتراضية لتجربة الصفحات (?demo) — لا تتصل بقاعدة البيانات ولا تمثل نتائج حقيقية */
(function (root) {
  'use strict';
  const S = root.SURVEY; let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (os, w) => { const t = w.reduce((x, y) => x + y, 0); let r = R() * t; for (let i = 0; i < os.length; i++) { r -= w[i]; if (r <= 0) return os[i]; } return os[os.length - 1]; };
  const W = { role: [5, 3, 1], sector: [9, 6, 6, 8, 7, 4, 4, 4, 3, 2, 1], size: [3, 4, 3, 2], need: [6, 2, 3], min: [5, 4, 3, 1, 2], qual: [5, 8, 2, 3, 2, 1], fac: [12, 4, 2, 1, 1, 1], grad: [4, 5, 4, 2], grade: [2, 5, 6, 2], work: [5, 3, 4], deg: [4, 6, 2, 1], when: [4, 4, 2, 3, 1], title: [5, 4, 3], mode: [2, 6, 3, 1], time: [2, 4, 5, 2], fee: [4, 5, 3, 1.5, .5, 2], aid: [5, 4] };
  const lvl = m => Math.max(1, Math.min(5, Math.round(m + (R() + R() + R() - 1.5) * 1.7)));
  const EI = [4.1, 3.9, 3.7, 4.3, 3.9, 3.8, 3.4, 3.7, 3.3, 3.6, 3.1, 3.5, 3.9, 4.4], EA = [2.3, 2.1, 2.4, 3.3, 3.2, 2.7, 2.2, 2.8, 1.7, 2.6, 2.2, 2.9, 2.8, 2.4];
  const SI = [3.4, 3.8, 3.4, 3.8, 3.7, 3.4, 3.9, 3.8, 3.9, 3.6, 4.1, 4.1, 3.6, 4.2], SA = [2, 1.9, 2, 3, 3.1, 2.3, 2.2, 2.6, 1.6, 2.4, 1.9, 2.3, 2.2, 1.8];
  const AI = [4.2, 4.4, 3.6, 4.2, 3.6, 3.9, 4.3, 3.8, 3.7, 3.2, 3.4, 3.8, 4.0, 3.5], AS = [3.9, 4.0, 3.5, 3.8, 4.2, 4.0, 3.6, 3.9, 3.5, 3.7, 3.6, 4.2, 3.7, 3.4];
  const WA = { sector: [9, 5, 5, 6, 4, 6, 4, 3, 3, 2, 1], exp: [2, 4, 5, 3], hire: [4, 6, 2, .6, .3, 3], avail: [3, 6, 5, 2, .5, 2], qual: [5, 8, 2, 3, 2, 1, .3], fac: [10, 4, 3, 1.5, 1], work: [4, 5, 3], int: [1, 2, 4, 5, 3], deg: [7, 3, 3, 1], mode: [2, 6, 3, 1], time: [2, 3, 5, 3], train: [4, 1, 6, 1] };
  const TXT = { job: ['مدير إنتاج', 'مهندس زراعي', 'مدير جودة', 'مدير موارد بشرية', 'استشاري'], spec: ['بساتين', 'محاصيل', 'أراضي ومياه', 'وقاية نبات', 'علوم بيئية', 'اقتصاد زراعي'], org: [''], jobs: ['مدير مزرعة، أخصائي جودة، أخصائي ري', 'مهندس استدامة، باحث تطبيقي'] };
  const SUG = { emp: ['تدريب ميداني إلزامي داخل الشركات قبل المناقشة.', 'إضافة جزء عن متطلبات شهادات التصدير الأوروبية.', 'الدبلوم أنسب للعاملين لدينا من الماجستير.'], stu: ['محاضرات مسجلة لمن يعمل.', 'تقسيط الرسوم على فصلين.', 'تدريب على برامج نظم المعلومات الجغرافية.'] };
  function one(pg, form) {
    const P = S.live(S.programs[pg]), a = {}, F = P.forms[form], ag = pg === 'agro', I = ag ? (form === 'emp' ? AI : AS) : form === 'emp' ? EI : SI, A = ag ? AI : form === 'emp' ? EA : SA;
    F.steps.forEach(s => { if (!S.shown(s, a)) return; s.q.forEach(q => { if (!S.shown(q, a)) return; const os = S.opts(q, P).map(x => x[0]);
      if (q.type === 'skills') { a.sk = {}; P.skills.forEach((k, i) => { const x = R() < .04 ? 'x' : lvl(I[i]); a.sk[k[0]] = !q.b ? [x] : [x, x >= 3 ? (form === 'emp' && R() < .06 ? 'x' : lvl(A[i])) : null]; }); }
      else if (q.id === 'top') a.top = P.skills.map((k, i) => [k[0], I[i] - A[i] * .35 + R() * 1.7]).sort((x, y) => y[1] - x[1]).slice(0, 5).map(x => x[0]);
      else if (q.type === 'scale') a[q.id] = pick([1, 2, 3, 4, 5], [1, 2, 4, 5, 3]);
      else if (q.type === 'grid') { a[q.id] = {}; q.rows.forEach(r => { a[q.id][r[0]] = pick(['0', '1', '3', '6', 'x'], r[0] === 'phd' ? [14, 2, .3, .1, 1] : q.id === 'next' ? [4, 6, 2, .5, 2] : [8, 4, 1.4, .5, 1]); }); }
      else if (q.type === 'select') a[q.id] = pick(['المنوفية', 'البحيرة', 'القليوبية', 'الجيزة', 'القاهرة', 'الغربية', 'الشرقية', 'الإسكندرية'], [9, 7, 4, 4, 4, 3, 2, 2]);
      else if (q.type === 'one') a[q.id] = pick(os, (ag && WA[q.id]) || W[q.id] || os.map((_, i) => 1 + (i * 7) % 5));
      else if (q.amt) { const z = R(); if (z < .55) a.fee_n = String(pick([5, 8, 10, 12, 15, 20, 25, 30], [2, 3, 5, 3, 4, 2, 1, .5]) * 1000); a.fee = z > .9 ? ['x'] : R() < .45 ? ['aid'] : []; }
      else if (q.type === 'text1' || q.id === 'jobs') { const v = pick(TXT[q.id] || [''], (TXT[q.id] || ['']).map(() => 1)); if (v && (!q.opt || R() < .3)) a[q.id] = v; }
      else if (q.type === 'many') { const ex = q.excl || []; if (ex.length && R() < .14) a[q.id] = [ex[0]]; else { const n = 1 + Math.floor(R() * Math.min(3, q.max || 3)); const l = os.filter(o => !ex.includes(o) && o !== 'other').map((o, i) => [o, R() + (i < 3 ? .35 : 0)]).sort((x, y) => y[1] - x[1]); a[q.id] = l.slice(0, n).map(x => x[0]); } }
      else if (q.type === 'text' && R() < .12) a[q.id] = pick(SUG[form], [1, 1, 1]); }); });
    return a;
  }
  const data = { programs: [{ program: 'agro', visible: true, emp_open: true, stu_open: true, phase: 'main', emp_target: 70, stu_target: 385, min_cohort: null, content: null, rev: 0 }, { program: 'sema', visible: true, emp_open: true, stu_open: true, phase: 'main', emp_target: 70, stu_target: 385, min_cohort: null, content: null, rev: 0 }], responses: [], invites: [], viewers: [] };
  const now = Date.now(); let k = 0;
  [['agro', 'emp', 38], ['agro', 'stu', 142], ['sema', 'emp', 46], ['sema', 'stu', 214]].forEach(([p, f, n]) => { for (let i = 0; i < n; i++) data.responses.push({ id: 'd' + (++k), program: p, form: f, answers: one(p, f), source: pick(['wa', 'fb', 'mail', 'uni', 'visit'], f === 'emp' ? [3, 0, 5, 1, 4] : [6, 5, 1, 4, .5]), secs: Math.round((f === 'emp' ? 400 : 330) + R() * 500), version: 1, phase: 'main', at: new Date(now - Math.pow(R(), 1.3) * 17 * 864e5).toISOString(), excluded: false }); });
  data.responses.sort((x, y) => x.at < y.at ? 1 : -1);
  ['مزرعة نموذجية (مثال)', 'محطة تعبئة (مثال)', 'شركة أسمدة (مثال)', 'مكتب استشارات (مثال)', 'مصنع أغذية (مثال)'].forEach((o, i) => data.invites.push({ id: 'i' + i, code: 'DEMO000' + i, org: o, created_at: new Date(now - 6 * 864e5).toISOString(), sent_at: i < 4 ? new Date(now - 5 * 864e5).toISOString() : null, answered: [['sema'], ['agro', 'sema']][i] || [] }));
  const listeners = [], ping = () => listeners.forEach(f => f()), ok = f => async (...x) => { f(...x); return true; };
  root.SurveyDemo = {
    data, onChange: f => listeners.push(f),
    api: { status: async () => ({ programs: data.programs.filter(p => p.visible).map(p => ({ program: p.program, emp: p.emp_open, stu: p.stu_open, content: p.content, rev: p.rev, contact: p.contact })), used: [] }), submit: async x => { data.responses.unshift({ id: 'n' + (++k), program: x.program, form: x.form, answers: x.answers, source: x.src || 'wa', secs: x.secs, version: x.version, phase: 'main', at: new Date().toISOString(), excluded: false, mine: true }); ping(); return { ok: true }; } },
    admin: { get: async () => data, show: ok(l => { data.programs.forEach(p => { p.visible = l.includes(p.program); }); ping(); }), set: ok((p, x) => { Object.assign(data.programs.find(s => s.program === p), x); ping(); }), content: ok((p, c) => { const x = data.programs.find(s => s.program === p); x.content = c; x.rev++; ping(); }), viewer: ok((e, on) => { data.viewers = data.viewers.filter(x => x !== e); if (on) data.viewers.push(e); }), exclude: ok((id, v) => { data.responses.find(r => r.id === id).excluded = v; }),
      invite: ok(rows => rows.forEach(r => data.invites.unshift({ id: 'i' + (++k), code: 'DEMO' + k, org: r.org, created_at: new Date().toISOString(), sent_at: null, answered: [] }))), sent: ok(id => { data.invites.find(i => i.id === id).sent_at = new Date().toISOString(); }), uninvite: ok(id => { data.invites.splice(data.invites.findIndex(i => i.id === id), 1); }) } };
})(window);
