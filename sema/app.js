/* صفحة المجيب.
   SurveyApp.open(عنصر، {api, src, code, program, form, nav}) تعرض ما سمح به المدير ثم تفتح الاستبانة. */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const S = root.SURVEY;
  const SRC = document.currentScript && document.currentScript.src, IMG = root.SURVEY_IMG || { usc: new URL('img/usc.webp', SRC).href, esri: new URL('img/esri.webp?v=2', SRC).href };
  // اللغة: العربية هي الأصل، والمجيب يبدّلها من الزر أعلى الصفحة
  let lang = 'ar'; const EN = () => lang === 'en', L = (ar, en) => EN() ? en : ar;
  try { lang = new URLSearchParams(location.search).get('l') || localStorage.getItem('survey-lang') || 'ar'; if (lang !== 'en') lang = 'ar'; } catch (e) {}
  const head = (ar, sw) => (sw ? '<div class="lb">' + LB() + '</div>' : '') + '<header class="lg"><img src="' + IMG.usc + '" alt="' + (ar ? 'شعار جامعة مدينة السادات' : 'University of Sadat City logo') + '" width="84" height="80"><p><b>' + (ar ? 'معهد الدراسات والبحوث البيئية' : 'Environmental Studies and Research Institute') + '</b>' + (ar ? 'جامعة مدينة السادات' : 'University of Sadat City') + '</p><img src="' + IMG.esri + '" alt="' + (ar ? 'شعار معهد الدراسات والبحوث البيئية' : 'ESRI logo') + '" width="80" height="80"></header>';
  const LB = () => '<button type="button" class="lng" data-lang lang="' + L('en', 'ar') + '">' + L('English', 'العربية') + '</button>', HEAD = () => head(!EN(), true);
  const dress = (el, opt) => { el.lang = lang; el.dir = L('rtl', 'ltr'); if (!opt.demo && !opt.preview) { document.documentElement.lang = lang; document.documentElement.dir = el.dir; document.title = L('استبيان الإدارة البيئية المستدامة في الزراعة', 'Survey: Sustainable Environmental Management in Agriculture'); } };
  const ORG = () => L(S.ORG, 'Environmental Studies and Research Institute, University of Sadat City');
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const keep = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  // بيانات التواصل يسجلها مدير الصفحة لكل برنامج
  const contact = c => { c = c || {}; const X = [(EN() && c.name_en || c.name) && esc(EN() && c.name_en || c.name), c.email && '<a href="mailto:' + esc(c.email) + '"><bdi dir="ltr">' + esc(c.email) + '</bdi></a>', c.phone && '<a href="tel:' + esc(c.phone.replace(/[^\d+]/g, '')) + '"><bdi dir="ltr">' + esc(c.phone) + '</bdi></a>'].filter(Boolean); return X.length ? '<br>' + L('للاستفسار: ', 'Enquiries: ') + X.join(' · ') : ''; };
  let turn = 0; // رقم الشاشة المفتوحة: يوقف مستمع الشاشة السابقة
  function mount(el, opt) {
    const mine = turn;
    const get = opt.preview ? () => null : load, put = opt.preview ? () => {} : keep, P = opt.def, F = Object.assign({}, P.forms[opt.form]), KEY = 'survey-' + P.key + '-' + F.key + (opt.demo ? '-demo' : ''), PH = opt.phase ? '-' + opt.phase : '', PILOT = opt.phase === 'pilot', DONE = KEY + '-done' + PH;
    const st = get(KEY) || { a: {}, step: -1, cid: uuid(), t0: 0 };
    // القناة معروفة من الرابط، فلا داعي للسؤال عنها
    if (opt.src) F.steps = F.steps.map(s => Object.assign({}, s, { q: s.q.filter(q => q.id !== 'src') }));
    const a = st.a; let busy = false, alive = true;
    el.className = 'sv ' + P.key;
    const steps = () => F.steps.filter(s => S.shown(s, a) || a[s.when[0]] == null);
    const save = () => put(KEY, st);
    const foot = '<p class="ft">' + esc(ORG()) + contact(opt.contact) + '</p>';
    const top = () => { if (opt.embedded) el.scrollIntoView({ block: 'start' }); else scrollTo(0, 0); };
    const msg = (t, d, x) => { el.innerHTML = HEAD() + '<div class="msg"><h2 tabindex="-1">' + esc(t) + '</h2><p>' + esc(d) + '</p>' + (x || '') + '</div>' + foot; top(); el.querySelector('h2').focus({ preventScroll: true }); };

    function start() {

      el.innerHTML = HEAD() + '<div class="band"><small>' + esc(P.name) + '</small><h1>' + esc(F.title) + '</h1>' + (F.plain ? '' : '<small>' + esc(F.who) + '</small>') + '</div>' +
        trial(opt) + (opt.preview ? '' : root.Info.jump()) + '<p class="lead">' + esc(F.intro) + '</p>' + (P.card.length ? '<dl>' + P.card.map(c => '<div><dt>' + esc(c[0]) + '</dt><dd>' + esc(c[1]) + '</dd></div>').join('') + '</dl>' : '') +
        '<p class="fine">' + (F.plain ? '' : L('المشاركة طوعية، ويمكنك التوقف في أي وقت. ' + (opt.people ? 'إجاباتك دون اسم. بعد الإرسال يمكنك ترك بيانات تواصل إن أردت، وتُحفظ منفصلة عن إجاباتك.' : 'لا نطلب اسمك ولا رقمك.') + ' تُعرض النتائج مجمعة لأغراض دراسة الجدوى. ', 'Participation is voluntary and you can stop at any time. ' + (opt.people ? 'Your answers are anonymous. After sending them you may leave contact details if you wish; they are stored separately from your answers.' : 'We do not ask for your name or number.') + ' Results are presented in aggregate for the feasibility study. ')) + L('الاستبانة ' + F.steps.length + ' صفحات، وتُحفظ إجاباتك على جهازك حتى ترسلها.', 'The survey has ' + F.steps.length + ' pages, and your answers are kept on your device until you send them.') + '</p>' +
        '<button class="btn" id="svGo">' + (Object.keys(a).length ? L('أكمل من حيث توقفت', 'Continue where you left off') : L('موافق، ابدأ', 'I agree, start')) + '</button> ' + (!root.Info.cards() ? '' : root.Info.landed ? '<button type="button" class="btn alt" data-info="">' + L('تفاصيل أكثر عن البرنامج', 'More about the program') + '</button>' : root.Info.cards()) + (opt.preview ? '' : root.Info.help()) + foot;
      el.querySelector('#svGo').onclick = () => { if (!st.t0) st.t0 = Date.now(); go(Math.max(0, Math.min(st.last || 0, steps().length - 1))); };
    }
    function go(n, fromPop) {
      st.step = n; el.dataset.step = n; if (n >= 0) st.last = n; save();
      if (opt.history && !fromPop) history.pushState({ sv: n }, '');
      n < 0 ? start() : draw(); top();
    }
    const nm = q => 'q_' + q.id;
    const scale = (name, cur, extra) => '<div class="sc">' + [1, 2, 3, 4, 5].map(n => '<label><input type="radio" name="' + name + '" value="' + n + '"' + (String(cur) === String(n) ? ' checked' : '') + ' aria-label="' + n + L(' من 5', ' of 5') + '"><span>' + n + '</span></label>').join('') +
      (extra ? '<label class="w"><input type="radio" name="' + name + '" value="x"' + (cur === 'x' ? ' checked' : '') + '><span>' + extra + '</span></label>' : '') + '</div>';
    const ends = l => '<div class="ends"><span>1 = ' + esc(l[0]) + '</span><span>5 = ' + esc(l[1]) + '</span></div>';
    function field(q) {
      const v = a[q.id], leg = q.q ? '<legend>' + esc(q.q) + (q.opt ? ' <small>' + L('اختياري', 'Optional') + '</small>' : '') + (q.type === 'many' && !q.amt ? '<small>' + (q.max ? L('اختر حتى ', 'Choose up to ') + q.max : L('يمكنك اختيار أكثر من إجابة', 'You can choose more than one answer')) + '</small>' : '') + (q.hint ? '<small>' + esc(q.hint) + '</small>' : '') + '</legend>' : '';
      let b = '';
      if (q.type === 'one' || q.type === 'many') {
        const os = S.opts(q, P), cur = q.type === 'many' ? v || [] : [v];
        b = '<div class="ops' + (os.length > 6 ? ' wide' : '') + '">' + os.map(o => '<label class="op"><input type="' + (q.type === 'one' ? 'radio' : 'checkbox') + '" name="' + nm(q) + '" value="' + esc(o[0]) + '"' + (cur.includes(o[0]) ? ' checked' : '') + '><span>' + esc(o[0] === 'other' && o[1] === 'أخرى' ? L('أخرى', 'Other') : o[1]) + '</span></label>').join('') + '</div>' +
          (q.other ? '<input class="fld" data-other="' + q.id + '" maxlength="120" placeholder="' + L('اكتبها هنا', 'Write it here') + '" aria-label="' + L('أخرى', 'Other') + '" value="' + esc(a[q.id + '_t']) + '"' + (cur.includes('other') ? '' : ' hidden') + '>' : '');
        if (q.amt) b = '<input class="fld" data-amt inputmode="numeric" maxlength="9" placeholder="' + esc(q.amt) + '" aria-label="' + esc(q.amt) + '" value="' + esc(a[q.id + '_n']) + '" style="margin-bottom:8px">' + b;
      } else if (q.type === 'select') b = '<select class="fld" data-v="' + q.id + '" aria-label="' + esc(q.q) + '"><option value="">' + L('اختر', 'Choose') + '</option>' + q.o.map(o => '<option value="' + esc(o[0]) + '"' + (v === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
      else if (q.type === 'text1') b = '<input class="fld" data-v="' + q.id + '" maxlength="120" aria-label="' + esc(q.q) + '" value="' + esc(v) + '">';
      else if (q.type === 'text') b = '<textarea class="fld" data-v="' + q.id + '" maxlength="1500" aria-label="' + esc(q.q) + '">' + esc(v) + '</textarea>';
      else if (q.type === 'scale') b = scale(nm(q), v) + ends(q.l);
      else if (q.type === 'grid') b = q.rows.map(r => '<div class="gr" data-row="' + r[0] + '"><b>' + esc(r[1]) + '</b><div class="sc">' + q.o.map(o => '<label' + (o[1].length > 3 ? ' class="w"' : '') + '><input type="radio" name="' + nm(q) + '_' + r[0] + '" value="' + o[0] + '"' + ((v || {})[r[0]] === o[0] ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>').join('') + '</div></div>').join('');
      else if (q.type === 'skills') b = P.skills.map(s => { const c = (v || {})[s[0]] || []; return '<div class="sk" data-sk="' + s[0] + '" role="group" aria-label="' + esc(s[1]) + '"><h3>' + esc(s[1]) + '</h3><p>' + esc(q.a) + '</p>' + scale('a_' + s[0], c[0], L('لا ينطبق', 'Not applicable')) + ends(q.al) + (!q.b ? '</div>' :
          '<div data-b' + (+c[0] >= 3 ? '' : ' hidden') + '><p>' + esc(q.b) + '</p>' + scale('b_' + s[0], c[1], F.key === 'emp' ? L('لا أعلم', "I don't know") : '') + ends(q.bl) + '</div></div>'); }).join('');
      return '<fieldset data-q="' + q.id + '">' + leg + b + '</fieldset>';
    }
    const vis = s => s.q.filter(q => S.shown(q, a));
    function draw() {
      const SL = steps(), s = SL[st.step]; if (!s) return go(SL.length - 1);
      el.innerHTML = '<div class="prog"><div><span>' + esc(s.t) + '</span><span>' + L('صفحة ' + (st.step + 1) + ' من ' + SL.length, 'Page ' + (st.step + 1) + ' of ' + SL.length) + '</span>' + root.Info.button() + LB() + '</div><div class="seg5" aria-hidden="true">' + SL.map((x, i) => '<i class="' + (i < st.step ? 'done' : i === st.step ? 'cur' : '') + '"><b></b></i>').join('') + '</div><small class="cnt" aria-live="polite"></small></div>' +
        (s.note ? '<p class="note">' + esc(s.note) + '</p>' : '') + '<form novalidate>' + s.q.map(field).join('') + '<p class="err" role="alert" hidden></p><div class="nav"><button type="button" class="btn alt" id="svB">' + L('السابق', 'Back') + '</button><button class="btn" id="svN">' + (st.step === SL.length - 1 ? L('إرسال الإجابات', 'Send answers') : L('التالي', 'Next')) + '</button></div></form>' + foot;
      const f = el.querySelector('form'); sync(s);
      f.addEventListener('change', e => { read(e.target, s); sync(s); save(); recheck(s); });
      f.addEventListener('input', e => { const t = e.target; if (t.dataset.v || t.dataset.other || t.dataset.amt != null) { read(t, s); sync(s); save(); recheck(s); } });
      f.onsubmit = e => { e.preventDefault(); next(s); };
      el.querySelector('#svB').onclick = () => { if (opt.history) history.back(); else go(st.step - 1); };
    }
    function read(t, s) {
      const fs = t.closest('fieldset'); if (!fs) return; const q = s.q.find(x => x.id === fs.dataset.q);
      if (t.dataset.other) { a[q.id + '_t'] = t.value.trim(); }
      else if (t.dataset.amt != null) { const n = t.value.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, ''); a[q.id + '_n'] = n; if (n !== t.value) t.value = n; }
      else if (t.dataset.v) { a[q.id] = t.value.trim(); }
      else if (q.type === 'one') a[q.id] = t.value;
      else if (q.type === 'scale') a[q.id] = +t.value;
      else if (q.type === 'many') {
        let c = [...fs.querySelectorAll('input[type=checkbox]:checked')].map(x => x.value);
        if (q.excl && t.checked) c = q.excl.includes(t.value) ? [t.value] : c.filter(x => !q.excl.includes(x));
        if (q.max && c.length > q.max) c = c.filter(x => x !== t.value);
        fs.querySelectorAll('input[type=checkbox]').forEach(x => { x.checked = c.includes(x.value); }); a[q.id] = c;
      } else if (q.type === 'grid') { a[q.id] = a[q.id] || {}; a[q.id][t.closest('[data-row]').dataset.row] = t.value; }
      else if (q.type === 'skills') { const r = t.closest('[data-sk]'), o = a.sk = a.sk || {}, c = o[r.dataset.sk] = o[r.dataset.sk] || [null, null], val = t.value === 'x' ? 'x' : +t.value;
        if (t.name[0] === 'a') { c[0] = val; if (q.b) { const on = val >= 3; r.querySelector('[data-b]').hidden = !on; if (!on) { c[1] = null; r.querySelectorAll('[data-b] input').forEach(x => { x.checked = false; }); } } } else c[1] = val; r.classList.remove('miss'); }
      fs.classList.remove('miss');
    }
    function sync(s) {
      s.q.forEach(q => { const fs = el.querySelector('[data-q="' + q.id + '"]'); fs.hidden = !S.shown(q, a);
        const cur = [].concat(a[q.id] || []);
        if (q.other) { const o = fs.querySelector('[data-other]'); o.hidden = !cur.includes('other'); }
        const nw = !fs.hidden && !!q.when && s.q.some(x => x.id === q.when[0]); fs.classList.toggle('new', nw && !done(q));
        if (q.type === 'skills') P.skills.forEach(k => { const c = (a.sk || {})[k[0]] || [], b = fs.querySelector('[data-sk="' + k[0] + '"] [data-b]'); if (b) b.classList.toggle('new', !b.hidden && c[1] == null); });
        if (q.type === 'many' && q.max) fs.querySelectorAll('input[type=checkbox]').forEach(x => { x.disabled = !x.checked && cur.length >= q.max && !(q.excl || []).includes(x.value); }); });
      // ✓ أخضر لما أُجيب، وشريط الصفحة يمتلئ مع كل إجابة
      let n = 0, all = 0; units(s).forEach(u => { u.el.classList.toggle('ok', u.done); if (!u.opt) { all++; if (u.done) n++; } });
      const p = el.querySelector('.prog'); if (!p) return; p.classList.toggle('full', n === all);
      p.querySelector('.cur b').style.width = (all ? n / all * 100 : 100) + '%';
      p.querySelector('.cnt').textContent = !all ? L('أسئلة هذه الصفحة اختيارية', 'The questions on this page are optional') : n === all ? L('✓ اكتملت هذه الصفحة', '✓ This page is complete') : L('أجبت عن ' + n + ' من ' + all + ' في هذه الصفحة', n + ' of ' + all + ' answered on this page');
    }
    const has = v => !(v == null || v === '' || (Array.isArray(v) && !v.length));
    const done = q => q.type === 'grid' ? q.rows.every(r => (a[q.id] || {})[r[0]]) : has(a[q.id]) || !!(q.amt && a[q.id + '_n']);
    function units(s) {
      return vis(s).flatMap(q => { const fs = el.querySelector('[data-q="' + q.id + '"]');
        if (q.type === 'skills') return P.skills.map(k => { const c = (a.sk || {})[k[0]] || []; return { el: fs.querySelector('[data-sk="' + k[0] + '"]'), done: c[0] != null && !(q.b && c[0] >= 3 && c[1] == null), opt: q.opt }; });
        if (q.type === 'grid') return q.rows.map(r => ({ el: fs.querySelector('[data-row="' + r[0] + '"]'), done: !!(a[q.id] || {})[r[0]], opt: q.opt }));
        return [{ el: fs, done: done(q), opt: q.opt }]; });
    }
    function missing(s) {
      const bad = [];
      vis(s).forEach(q => { const v = a[q.id], fs = el.querySelector('[data-q="' + q.id + '"]'); if (q.opt) return;
        if (q.type === 'skills') P.skills.forEach(k => { const c = (v || {})[k[0]] || []; if (c[0] == null || (q.b && c[0] >= 3 && c[1] == null)) bad.push(fs.querySelector('[data-sk="' + k[0] + '"]')); });
        else if (q.type === 'grid') q.rows.forEach(r => { if (!(v || {})[r[0]]) bad.push(fs.querySelector('[data-row="' + r[0] + '"]')); });
        else if (v == null || v === '' || (Array.isArray(v) && !v.length)) bad.push(fs); });
      return bad;
    }
    // تُرسل إجابات الأسئلة الظاهرة فقط
    function clean() {
      const o = {}; steps().forEach(s => vis(s).forEach(q => { if (a[q.id] != null && a[q.id] !== '') o[q.id] = a[q.id]; if (q.other && [].concat(a[q.id] || []).includes('other') && a[q.id + '_t']) o[q.id + '_t'] = a[q.id + '_t']; if (q.amt && a[q.id + '_n']) o[q.id + '_n'] = a[q.id + '_n']; })); return o;
    }
    // ما يراه المجيب مختارًا هو المرجع، حتى لو فات المتصفح إبلاغنا به
    function harvest(s) {
      el.querySelectorAll('input[type=radio]:checked').forEach(t => { if (!t.closest('fieldset').hidden) read(t, s); });
      s.q.filter(q => q.type === 'many').forEach(q => { const c = [...el.querySelectorAll('[data-q="' + q.id + '"] input[type=checkbox]:checked')].map(x => x.value); if (c.length) a[q.id] = c; });
      el.querySelectorAll('[data-v],[data-other],[data-amt]').forEach(t => read(t, s)); sync(s); save();
    }
    function flag(s) {
      el.querySelectorAll('.miss').forEach(x => x.classList.remove('miss'));
      const bad = missing(s), er = el.querySelector('.err'), n = bad.length;
      bad.forEach(x => { x.classList.add('miss'); if (x.dataset.sk) x.dataset.need = ((a.sk || {})[x.dataset.sk] || [])[0] == null ? '' : 'b'; });
      er.hidden = !n; er.textContent = n === 1 ? L('بقيت إجابة واحدة في هذه الصفحة، وهي معلّمة بالأحمر.', 'One answer is missing on this page. It is marked in red.') : EN() ? n + ' answers are missing on this page. They are marked in red.' : n === 2 ? 'بقيت إجابتان في هذه الصفحة، وهما معلّمتان بالأحمر.' : 'بقي في هذه الصفحة إجابات ناقصة عددها ' + n + '، وهي معلّمة بالأحمر.';
      return bad;
    }
    // بعد ظهور التنبيه تتحدث الرسالة مع كل إجابة، ولا تبقى رسالة قديمة
    const recheck = s => { if (el.querySelector('.miss')) flag(s); else { const er = el.querySelector('.err'); if (er) er.hidden = true; } };
    async function next(s) {
      harvest(s); const bad = flag(s), er = el.querySelector('.err');
      if (bad.length) { bad[0].scrollIntoView({ block: 'center' }); const i = bad[0].querySelector((bad[0].dataset.need === 'b' ? '[data-b] ' : '') + 'input,' + (bad[0].dataset.need === 'b' ? '[data-b] ' : '') + 'select,textarea'); if (i) i.focus({ preventScroll: true }); return; }
      if (st.step < steps().length - 1) return go(st.step + 1);
      if (busy) return; busy = true; const b = el.querySelector('#svN'); b.disabled = true; b.textContent = L('جارٍ الإرسال…', 'Sending…'); er.hidden = true;
      try {
        const r = await opt.api.submit({ program: P.key, form: F.key, cid: st.cid, answers: Object.assign(clean(), EN() ? { _lang: 'en' } : {}, root.Info.seen().length ? { _info: root.Info.seen() } : {}), src: opt.src || a.src || null, code: opt.code || null, secs: Math.min(86400, Math.round((Date.now() - (st.t0 || Date.now())) / 1000)), version: opt.rev || 0 });
        if (!r.ok) { const w = { closed: L('الاستبانة مغلقة الآن.', 'The survey is closed now.'), used: L('سبق استخدام رابط الدعوة هذا.', 'This invitation link has already been used.'), busy: L('الضغط كبير الآن. انتظر دقيقة ثم أرسل مرة أخرى.', 'The survey is busy now. Wait a minute, then send again.') }[r.reason] || L('لم تُقبل الإجابات. حاول مرة أخرى.', 'The answers were not accepted. Try again.'); throw Object.assign(new Error(w), { known: 1 }); }
        put(KEY, null); put(DONE, 1); if (opt.history) history.replaceState({ sv: 'done' }, ''); alive = false; thanks();
      } catch (e) { er.hidden = false; er.textContent = (e.known ? e.message : L('تعذر الإرسال. تأكد من الإنترنت ثم اضغط مرة أخرى.', 'Could not send. Check your internet connection, then press again.')) + L(' إجاباتك محفوظة على جهازك.', ' Your answers are kept on your device.'); b.disabled = false; b.textContent = L('إرسال الإجابات', 'Send answers'); }
      busy = false;
    }
    function thanks() {
      if (opt.preview) return msg(L('انتهت المعاينة', 'End of preview'), L('لم تُحفظ أي إجابة.', 'No answers were saved.'));
      const o = (opt.others || []).filter(k => !get('survey-' + k + '-' + F.key + (opt.demo ? '-demo' : '') + '-done'))[0];
      const nmO = o && (EN() ? S.english(S.programs[o]) : S.programs[o]).name;
      msg(L('وصلت إجابتك، شكرًا لك', 'Your answers were received. Thank you.'), F.thanks || L('ستُعرض النتائج مجمعة في دراسة جدوى البرنامج.', 'Results will be presented in aggregate in the feasibility study.'), o ? '<p>' + L('هل يهمك أيضًا برنامج «' + esc(nmO) + '»؟ الإجابة عنه اختيارية.', 'Are you also interested in “' + esc(nmO) + '”? Answering about it is optional.') + '</p><button class="btn alt" id="svO">' + L('أجب عن البرنامج الآخر', 'Answer about the other program') + '</button>' : '');
      person();
      // في التجربة يمكن الإجابة أكثر من مرة من الجهاز نفسه
      if (PILOT) { const m = el.querySelector('.msg'); m.insertAdjacentHTML('beforeend', trial(opt) + '<button class="btn alt" id="svA">' + L('أجب مرة أخرى للتجربة', 'Answer again as a test') + '</button>'); m.querySelector('#svA').onclick = () => { put(DONE, null); put('survey-person-' + P.key + '-' + F.key + (opt.demo ? '-demo' : '') + PH, null); opt.nav({ program: P.key, form: F.key }); }; }
      const b = el.querySelector('#svO'); if (b) b.onclick = () => opt.nav({ program: o, form: F.key }); if (opt.onDone) opt.onDone();
    }
    // بيانات تواصل اختيارية بعد الإرسال. تُرسل وحدها، ولا تحمل أي معرّف يربطها بالإجابات
    function person() {
      const PK = 'survey-person-' + P.key + '-' + F.key + (opt.demo ? '-demo' : '') + PH, emp = F.key === 'emp', box = document.createElement('section'); if (!opt.people) return; box.className = 'prs'; el.querySelector('.msg').after(box);
      const ok = () => { box.innerHTML = '<h3 tabindex="-1">' + L('وصلت بيانات التواصل', 'Your contact details were received') + '</h3><p>' + L('سنستخدمها للغرض الذي اخترته فقط.', 'We will use them only for the purpose you chose.') + '</p>'; };
      if (get(PK)) return ok();
      const W = (emp ? [['coop', L('بحث التعاون مع المعهد', 'Discuss cooperation with the institute')]] : []).concat([['open', L('إبلاغي عند فتح البرنامج', 'Tell me when the program opens')], ['meet', L('حضور لقاء تعريفي بالبرنامج', 'Attend an introductory meeting')], ['results', L('إرسال ملخص النتائج', 'Send me a summary of the results')]]);
      const f = (n, t, x) => '<label>' + t + '<input class="fld" name="' + n + '" ' + x + '></label>';
      box.innerHTML = '<h3>' + L('هل تحب أن نتواصل معك؟', 'Would you like us to contact you?') + ' <small>' + L('اختياري', 'Optional') + '</small></h3><p>' + L('بياناتك تُحفظ منفصلة عن إجاباتك، ولا تظهر معها.', 'Your details are stored separately from your answers and never shown with them.') + '</p><form novalidate>' +
        f('name', L('الاسم', 'Name'), 'maxlength="80" autocomplete="name"') + (emp ? f('org', L('الجهة (اختياري)', 'Organization (optional)'), 'maxlength="160" autocomplete="organization"') : '') + '<div class="two">' + f('phone', L('الهاتف أو واتساب', 'Phone or WhatsApp'), 'type="tel" dir="ltr" maxlength="25" autocomplete="tel"') + f('email', L('البريد الإلكتروني', 'Email'), 'type="email" dir="ltr" maxlength="120" autocomplete="email"') + '</div><small class="hnt">' + L('يكفي الهاتف أو البريد.', 'Phone or email is enough.') + '</small>' +
        '<fieldset><legend>' + L('سبب التواصل', 'Reason for contact') + '</legend><div class="ops">' + W.map(w => '<label class="op"><input type="checkbox" name="w" value="' + w[0] + '"><span>' + w[1] + '</span></label>').join('') + '</div></fieldset>' +
        '<p class="err" role="alert" hidden></p><button class="btn">' + L('إرسال بيانات التواصل', 'Send contact details') + '</button><p class="hnt">' + L('نستخدمها للغرض الذي تختاره فقط، ويمكنك طلب حذفها في أي وقت.', 'Used only for the purpose you choose. You can ask us to delete them at any time.') + '</p></form>';
      box.querySelector('form').onsubmit = async e => {
        e.preventDefault(); const t = e.target, er = t.querySelector('.err'), b = t.querySelector('.btn'), g = n => t[n] ? t[n].value.trim() : '', bad = (n, m) => { er.hidden = false; er.textContent = m; t.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid')); if (n) { t[n].setAttribute('aria-invalid', 'true'); t[n].focus(); } };
        const ph = g('phone').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^0-9+]/g, ''), wants = [...t.querySelectorAll('[name=w]:checked')].map(x => x.value);
        if (g('name').length < 2) return bad('name', L('اكتب اسمك.', 'Write your name.')); if (!g('phone') && !g('email')) return bad('phone', L('اكتب رقم الهاتف أو البريد.', 'Write a phone number or an email.'));
        if (g('phone') && ph.length < 8) return bad('phone', L('رقم الهاتف غير مكتمل.', 'The phone number is incomplete.')); if (g('email') && !/^\S+@\S+\.\S{2,}$/.test(g('email'))) return bad('email', L('راجع كتابة البريد.', 'Check the email address.'));
        if (!wants.length) return bad(null, L('اختر سببًا واحدًا على الأقل.', 'Choose at least one reason.'));
        er.hidden = true; b.disabled = true;
        try { const r = await opt.api.person({ program: P.key, form: F.key, data: { name: g('name'), org: g('org'), phone: ph, email: g('email'), wants, lang: EN() ? 'en' : 'ar' } }); if (!r.ok) throw 0; put(PK, 1); ok(); box.querySelector('h3').focus(); }
        catch (x) { b.disabled = false; bad(null, L('تعذر إرسال بيانات التواصل. حاول مرة أخرى. إجاباتك عن الاستبيان وصلت.', 'Could not send your contact details. Try again. Your survey answers were received.')); }
      };
    }
    if (get(DONE)) { thanks(); el.querySelector('h2').textContent = L('سبق أن أرسلت إجابتك عن هذا البرنامج من هذا الجهاز', 'You have already answered about this program from this device'); return; }
    const back = opt.resume != null && opt.resume >= 0;
    if (opt.history) { if (!back) history.replaceState({ sv: -1 }, ''); root.addEventListener('popstate', e => { if (!alive || mine !== turn) return; const n = (e.state || {}).sv; if (typeof n === 'number') go(n, true); }); }
    if (back) return go(opt.resume, true);
    st.step = -1; start();
  }

  // تنبيه المرحلة التجريبية، حتى يعرف المجيب أن إجابته للتجربة
  function trial(p) {
    if (p.phase !== 'pilot') return '';
    const d = p.pilot_until ? new Date(new Date(p.pilot_until) - 1000).toLocaleDateString(L('ar-EG-u-nu-latn', 'en-GB'), { timeZone: 'Africa/Cairo', day: 'numeric', month: 'long', year: 'numeric' }) : '';
    return '<p class="trl"><b>' + L('مرحلة تجريبية', 'Trial phase') + (d ? L(' حتى نهاية يوم ' + d, ' until the end of ' + d) : '') + '.</b> ' + L('الإجابات الآن للتجربة، ولن تُحتسب في النتائج.', 'Answers sent now are for testing and will not be counted in the results.') + '</p>';
  }

  /* المدخل: يسأل القاعدة عمّا هو معروض، ثم يعرض الاختيار أو يفتح الاستبانة مباشرة */
  async function open(el, opt) {
    const say = (t, d, b) => { el.className = 'sv'; el.innerHTML = HEAD() + '<div class="msg"><h2>' + esc(t) + '</h2><p>' + esc(d) + '</p>' + (b ? '<button class="btn">' + b + '</button>' : '') + '</div>'; };
    turn++; const mine = turn; let r = opt.status; dress(el, opt);
    el.onclick = e => { if (!e.target.closest('[data-lang]')) return; lang = L('en', 'ar'); try { localStorage.setItem('survey-lang', lang); } catch (x) {}
      const s = el.querySelector('.prog') ? el.dataset.step : null; open(el, Object.assign({}, opt, { status: r, resume: s == null ? null : +s })); };
    if (!r) { el.className = 'sv'; el.innerHTML = HEAD() + '<div class="msg"><p>' + L('جارٍ الفتح…', 'Opening…') + '</p></div>'; }
    try { if (!r) r = await opt.api.status(opt.code); if (mine !== turn) return; if (opt.onStatus) opt.onStatus(r); } catch (e) { say(L('تعذر فتح الاستبيان', 'Could not open the survey'), L('تأكد من الإنترنت ثم أعد المحاولة.', 'Check your internet connection, then try again.'), L('إعادة المحاولة', 'Try again')); el.querySelector('.btn').onclick = () => open(el, opt); return; }
    r = Object.assign({}, r, { programs: r.programs.filter(p => p.program === root.SURVEY_ONLY) }); const LP = {}; r.programs.forEach(p => { const X = S.live(S.def(p.program, p.content)); LP[p.program] = EN() ? S.english(X) : X; root.Info.setHidden(((p.content || {}).info || {}).hide); document.documentElement.classList.toggle('pilot', p.phase === 'pilot'); });
    const form = ['emp', 'stu'].includes(opt.form) ? opt.form : null, used = r.used || [];
    const on = r.programs.filter(p => S.programs[p.program] && (form ? p[form] : p.emp || p.stu)).filter(p => !(form === 'emp' && used.includes(p.program)));
    if (!on.length) return used.length ? say(L('سبق استخدام رابط الدعوة هذا', 'This invitation link has already been used'), L('شكرًا لمشاركة جهتكم.', 'Thank you for your organization\'s participation.')) : say(L('الاستبيان غير متاح الآن', 'The survey is not available now'), L('لم يبدأ استقبال الإجابات بعد، أو انتهت مدته.', 'It has not started receiving answers yet, or its period has ended.'));
    const cur = on.find(p => p.program === opt.program) || (on.length === 1 ? on[0] : null);
    if (cur && form) return mount(el, Object.assign({}, opt, { program: cur.program, form, def: LP[cur.program], rev: cur.rev, contact: cur.contact, phase: cur.phase, pilot_until: cur.pilot_until, people: !!r.contacts && !(((cur.content || {}).info || {}).hide || []).includes('contact'), others: on.filter(p => p !== cur).map(p => p.program) }));
    // ترتيب عشوائي حتى لا يستفيد برنامج من ظهوره أولًا
    if (opt.flip == null) opt.flip = Math.random() < .5; if (on.length > 1 && opt.flip) on.reverse();
    const door = opt.admin ? '<p class="ft"><a href="' + esc(opt.admin) + '">' + L('دخول الإدارة', 'Admin sign-in') + '</a></p>' : '';
    const band = (t, x) => HEAD() + '<div class="band"><small>' + L('بوابة الاستبيانات', 'Survey Portal') + '</small><h1>' + esc(t) + '</h1><small>' + esc(x) + '</small></div>', card = (cls, d, t, x) => '<button class="' + cls + '" ' + d + '><b>' + esc(t) + '</b><span>' + esc(x) + '</span></button>';
    if (!cur) { el.className = 'sv any'; el.innerHTML = band(L('استبيان برامج الدراسات العليا المقترحة', 'Survey on Proposed Postgraduate Programs'), L('رأيك يساعد المعهد في اختيار البرنامج وتطويره', 'Your opinion helps the institute choose and develop the program')) + '<p class="lead">' + L('أي البرنامجين أقرب إلى ' + (form === 'emp' ? 'عمل جهتكم' : 'اهتمامك') + '؟', 'Which of the two programs is closer to ' + (form === 'emp' ? 'your organization\'s work' : 'your interests') + '?') + '</p><nav class="pick">' + on.map(p => { const P = LP[p.program]; return card(P.key, 'data-p="' + P.key + '"', P.name, P.desc) }).join('') + '</nav><p class="fine">' + L('لو يهمك الاثنان، يمكنك الإجابة عن الثاني بعد إرسال الأول.', 'If both interest you, you can answer about the second after sending the first.') + '</p>' + door; }
    else { const P = LP[cur.program]; root.Info.landed = true; el.className = 'sv ' + P.key; el.innerHTML = band(P.name, L('برنامج مقترح', 'Proposed program') + (P.tag ? ': ' + P.tag : '')) + trial(cur) + root.Info.jump() + '<p class="lead">' + esc(P.desc) + '</p><p class="lead"><b>' + L('ابدأ الاستبيان: من أنت؟', 'Start the survey: who are you?') + '</b></p><nav class="pick">' + ['emp', 'stu'].filter(f => cur[f]).map(f => card(P.key, 'data-f="' + f + '"', f === 'emp' ? L('صاحب عمل أو مسؤول', 'Employer or manager') : L('طالب أو خريج', 'Student or graduate'), P.forms[f].who)).join('') + '</nav>' + root.Info.cards() + root.Info.help() + (on.length > 1 ? '<p style="margin-top:22px"><button class="btn alt" data-back>' + L('اختيار برنامج آخر', 'Choose another program') + '</button></p>' : '') + door; }
    el.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => opt.nav({ program: b.dataset.p, form }); });
    el.querySelectorAll('[data-f]').forEach(b => { b.onclick = () => opt.nav({ program: cur.program, form: b.dataset.f }); });
    const bk = el.querySelector('[data-back]'); if (bk) bk.onclick = () => opt.nav({ program: null, form });
  }
  root.SurveyApp = { open, esc, contact, HEAD: head(true), lang: () => lang };
})(window);
