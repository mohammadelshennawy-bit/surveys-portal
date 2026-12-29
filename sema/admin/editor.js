/* محرر الأسئلة في صفحة المدير: SurveyEditor.mount(عنصر، {program, draft, saved, original, count, edited, onSave, onReset, onDirty})
   يعدّل المسودة draft في مكانها. لا يحذف ما سبق حفظه، بل يخفيه، حتى تبقى الإجابات القديمة مفهومة. */
(function (root) {
  'use strict';
  const S = root.SURVEY, esc = root.SurveyApp.esc;
  const TYPE = { one: 'اختيار واحد', many: 'اختيار متعدد', select: 'قائمة منسدلة', text1: 'سطر كتابة', text: 'فقرة كتابة', scale: 'مقياس من 1 إلى 5', grid: 'جدول', skills: 'تقييم المهارات' };
  const KEYQ = { sector: 1, need: 1, avail: 1, int: 1, deg: 1, when: 1, sk: 1, top: 1, aid: 1, fee: 1, role: 1, qual: 1, coop: 1 };
  const nid = () => 'c' + Math.random().toString(36).slice(2, 9);
  const parts = d => ({ desc: d.desc, card: d.card, skills: d.skills, forms: d.forms, en: d.en || {}, info: d.info });
  const copy = d => JSON.parse(JSON.stringify(parts(d)));
  function problems(d) {
    const bad = [], on = a => (a || []).filter(x => !x[3]), F = { emp: 'استبانة أصحاب العمل', stu: 'استبانة الطلاب' };
    if (!on(d.skills).length) bad.push('أبقِ مهارة واحدة ظاهرة على الأقل.');
    if (on(d.skills).some(x => !x[1].trim())) bad.push('توجد مهارة بلا نص.');
    Object.keys(F).forEach(f => { const Q = d.forms[f].steps.flatMap(s => s.q).filter(q => !q.off); if (!Q.length) bad.push(F[f] + ': أبقِ سؤالًا واحدًا ظاهرًا على الأقل.');
      if (!d.forms[f].title.trim()) bad.push(F[f] + ': اكتب العنوان.');
      Q.forEach(q => { const n = F[f] + '، «' + (q.q || q.short || 'سؤال جديد').slice(0, 40) + '»: '; if (q.type !== 'skills' && !String(q.q || '').trim()) bad.push(F[f] + ': يوجد سؤال بلا نص.');
        if (q.o && !q.amt && q.src !== 'skills' && on(q.o).length + (q.other ? 1 : 0) < 2) bad.push(n + 'يحتاج إجابتين على الأقل.');
        if (on(q.o).concat(on(q.rows)).some(x => !String(x[1]).trim())) bad.push(n + 'توجد إجابة بلا نص.'); }); });
    return bad;
  }
  function mount(el, opt) {
    const d = opt.draft, st = opt.state, P = S.programs[opt.program];
    const known = new Set(); [opt.original, opt.saved].forEach(x => { x.skills.forEach(k => known.add('sk/' + k[0])); Object.keys(x.forms).forEach(f => x.forms[f].steps.forEach(s => s.q.forEach(q => { known.add(f + '/' + q.id); (q.o || []).concat(q.rows || []).forEach(o => known.add(f + '/' + q.id + '/' + o[0])); }))); });
    const dirty = () => JSON.stringify(parts(d)) !== JSON.stringify(parts(opt.saved));
    const $ = s => el.querySelector(s);
    const texts = f => { const X = d.forms[f], o = [X.title, X.intro, X.thanks, d.desc]; d.skills.filter(k => !k[3]).forEach(k => o.push(k[1])); X.steps.forEach(s => { o.push(s.t, s.note); s.q.filter(q => !q.off).forEach(q => { o.push(q.q, q.hint, q.a, q.b); [].concat(q.l || [], q.al || [], q.bl || []).forEach(x => o.push(x)); (q.o || []).concat(q.rows || []).filter(x => !x[3]).forEach(x => o.push(x[1])); }); }); return [...new Set(o.filter(x => /[\u0621-\u064a]/.test(x || '')))].filter(x => !tr(x)); };
    const F = () => d.forms[st.f];
    // في وضع الإنجليزية يظهر النص العربي وتحته خانة ترجمته، وتُحفظ الترجمة بمفتاح النص العربي
    const tr = v => (d.en || {})[v] || (root.SURVEY_EN || {})[v] || '', enBox = (v, label) => !String(v || '').trim() ? '' : '<label class="ed-l ed-en"><span>' + esc(v) + '</span><textarea rows="1" dir="ltr" lang="en" data-en="' + esc(v) + '" maxlength="1500" aria-label="ترجمة ' + esc(label) + '"' + (tr(v) ? '' : ' class="nil" placeholder="لا توجد ترجمة"') + '>' + esc(tr(v)) + '</textarea></label>';
    const area = (path, v, label, rows) => st.en ? enBox(v, label) : '<label class="ed-l">' + label + '<textarea rows="' + (rows || 1) + '" data-p="' + path + '" maxlength="1500">' + esc(v) + '</textarea></label>';
    const line = (path, v, label) => st.en ? enBox(v, label) : '<input data-p="' + path + '" maxlength="300" aria-label="' + esc(label) + '" value="' + esc(v) + '">';
    const items = (a, path, base, noun) => '<div class="ed-o">' + a.map((x, i) => '<div' + (x[3] ? ' class="off"' : '') + '>' + line(path + '.' + i + '.1', x[1], noun + ' ' + (i + 1)) + (st.en ? '' : '<button type="button" class="btn alt sm" data-act="' + (known.has(base + '/' + x[0]) ? 'ohide' : 'odel') + '" data-at="' + path + '.' + i + '">' + (known.has(base + '/' + x[0]) ? (x[3] ? 'إظهار' : 'إخفاء') : 'حذف') + '</button>') + '</div>').join('') + (st.en ? '' : '<button type="button" class="btn alt sm" data-act="oadd" data-at="' + path + '">+ إضافة ' + noun + '</button>') + '</div>';
    function body(q, p) {
      let h = q.type === 'skills' ? '' : area(p + '.q', q.q, 'نص السؤال', 2);
      if (q.type === 'skills') h += '<div class="ed-2">' + area(p + '.a', q.a, 'السؤال تحت كل مهارة') + (q.b ? area(p + '.b', q.b, 'السؤال الثاني تحت كل مهارة') : '') + '</div><label class="ed-c"><input type="checkbox" data-c="b" data-at="' + p + '"' + (q.b ? ' checked' : '') + '> ' + (st.f === 'emp' ? 'إضافة سؤال عن توافر كل مهارة (لحساب فجوة المهارات)' : 'إضافة سؤال عن مستوى الطالب الحالي في كل مهارة') + '</label><p class="sub">قائمة المهارات واحدة لاستبانتي أصحاب العمل والطلاب حتى تصح المقارنة بينهما.</p>' + items(d.skills, 'skills', 'sk', 'مهارة');
      else {
        h += area(p + '.hint', q.hint || '', 'توضيح صغير تحت السؤال (اختياري)');
        if (q.src === 'skills') h += '<p class="sub">الإجابات هي قائمة المهارات نفسها.</p>';
        else if (q.type === 'select') h += '<p class="sub">الإجابات: قائمة المحافظات.</p>';
        else if (q.type === 'grid') h += '<b>الصفوف</b>' + items(q.rows, p + '.rows', st.f + '/' + q.id, 'صف');
        else if (q.type === 'scale') h += '<div class="ed-2">' + area(p + '.l.0', q.l[0], 'معنى 1') + area(p + '.l.1', q.l[1], 'معنى 5') + '</div>';
        else if (q.o) h += '<b>الإجابات</b>' + items(q.o, p + '.o', st.f + '/' + q.id, 'إجابة') + '<label class="ed-c"><input type="checkbox" data-c="other" data-at="' + p + '"' + (q.other ? ' checked' : '') + '> إجابة «أخرى» مع خانة كتابة</label>';
        h += '<label class="ed-c"><input type="checkbox" data-c="opt" data-at="' + p + '"' + (q.opt ? ' checked' : '') + '> الإجابة اختيارية</label>';
      }
      return '<div class="ed-b">' + h + '</div>';
    }
    function draw() {
      let n = 0; const f = F();
      el.innerHTML = '<div class="ed"><h2>تعديل أسئلة ' + esc(P.short) + '</h2><p class="sub">' + (opt.edited ? 'المعروض الآن نص معدّل منك.' : 'المعروض الآن هو النص الأصلي.') + ' لا يصل أي تعديل للناس قبل «حفظ».</p>' +
        (opt.count ? '<p class="ed-w"><b>وصلت ' + opt.count + ' إجابة عن هذا البرنامج.</b> تصحيح الصياغة آمن. تغيير معنى السؤال يخلط إجابات قديمة بجديدة، فالأفضل إخفاء السؤال وإضافة سؤال جديد.</p>' : '') +
        '<div class="seg" role="group" aria-label="الاستبانة">' + [['emp', 'استبانة أصحاب العمل والمسؤولين'], ['stu', 'استبانة الطلاب والخريجين']].map(x => '<button type="button" data-f="' + x[0] + '" aria-pressed="' + (x[0] === st.f) + '">' + x[1] + '</button>').join('') + '</div><div class="seg" role="group" aria-label="لغة التعديل"><button type="button" data-act="ar" aria-pressed="' + !st.en + '">النص العربي</button><button type="button" data-act="en" aria-pressed="' + !!st.en + '">الترجمة الإنجليزية' + (texts(st.f).length ? ' (ينقصها ' + texts(st.f).length + ')' : '') + '</button></div>' + (texts(st.f).length ? '<p class="ed-w">في هذه الاستبانة نصوص بلا ترجمة: ' + texts(st.f).slice(0, 3).map(x => '«' + esc(x.slice(0, 50)) + '»').join('، ') + (texts(st.f).length > 3 ? '، وغيرها' : '') + '. من يختار الإنجليزية يراها بالعربية حتى تُترجم.</p>' : '') +
        '<details' + (st.gen ? ' open' : '') + ' class="ed-g"><summary>العنوان والمقدمة</summary><div class="ed-b">' + area('forms.' + st.f + '.title', f.title, 'عنوان الاستبانة') + area('forms.' + st.f + '.intro', f.intro, 'المقدمة', 5) + area('forms.' + st.f + '.thanks', f.thanks || '', 'رسالة الشكر بعد الإرسال') + area('desc', d.desc, 'وصف البرنامج في صفحة الاختيار (للاستبانتين)', 3) + '</div></details>' +
        f.steps.map((s, si) => { const sp = 'forms.' + st.f + '.steps.' + si; return '<section class="ed-s"><div class="ed-h"><small>صفحة ' + (si + 1) + '</small>' + line(sp + '.t', s.t, 'عنوان الصفحة') + '</div>' + (s.note != null ? area(sp + '.note', s.note, 'تعليمات الصفحة', 3) : '') +
          s.q.map((q, qi) => { const p = sp + '.q.' + qi, open = st.open === st.f + q.id, id = known.has(st.f + '/' + q.id); if (!q.off) n++;
            return '<div class="ed-q' + (q.off ? ' off' : '') + '" data-id="' + q.id + '"><div class="ed-t"><button type="button" class="ed-x" data-act="open" data-at="' + q.id + '" aria-expanded="' + open + '"><b>' + (q.off ? '–' : n) + '</b><span>' + esc(q.q || (q.type === 'skills' ? 'تقييم المهارات (' + d.skills.filter(k => !k[3]).length + ' مهارة)' : 'سؤال جديد')) + '<small>' + TYPE[q.type] + (q.opt ? '، اختياري' : '') + (q.off ? '، مخفي' : '') + (KEYQ[q.id] ? '، يدخل في المؤشرات' : '') + '</small></span></button><div><button type="button" class="btn sm" data-act="open" data-at="' + q.id + '">' + (open ? 'إغلاق' : 'تعديل') + '</button>' +
              '<button type="button" class="btn alt sm" data-act="up" data-at="' + p + '" aria-label="نقل السؤال لأعلى"' + (qi ? '' : ' disabled') + '>▲</button><button type="button" class="btn alt sm" data-act="down" data-at="' + p + '" aria-label="نقل السؤال لأسفل"' + (qi < s.q.length - 1 ? '' : ' disabled') + '>▼</button><button type="button" class="btn alt sm" data-act="' + (id ? 'qhide' : 'qdel') + '" data-at="' + p + '">' + (id ? (q.off ? 'إظهار' : 'إخفاء') : 'حذف') + '</button></div></div>' + (open ? body(q, p) : '') + '</div>'; }).join('') +
          (st.en ? '' : '<div class="fl ed-a"><label>سؤال جديد في هذه الصفحة<select>' + ['one', 'many', 'scale', 'text1', 'text'].map(t => '<option value="' + t + '">' + TYPE[t] + '</option>').join('') + '</select></label><button type="button" class="btn alt sm" data-act="qadd" data-at="' + sp + '">+ إضافة سؤال</button></div>') + '</section>'; }).join('') +
        '<div class="ed-bar"><span role="status"></span><button type="button" class="btn alt sm" data-act="orig"' + (opt.edited ? '' : ' hidden') + '>استعادة النص الأصلي</button><button type="button" class="btn alt sm" data-act="undo">تراجع</button><button type="button" class="btn alt sm" data-act="view">معاينة</button><button type="button" class="btn sm" data-act="save">حفظ</button></div></div><dialog class="ed-v"></dialog>';
      bar();
    }
    function bar(t) { const x = dirty(); $('.ed-bar span').textContent = t || (x ? 'تغييرات لم تُحفظ' : 'كل شيء محفوظ'); $('[data-act=undo]').disabled = $('[data-act=save]').disabled = !x; }
    const at = p => { const k = p.split('.'), l = k.pop(); return [k.reduce((o, x) => o[x], d), l]; };
    el.oninput = e => { if (e.target.dataset.en != null) { d.en = d.en || {}; const k = e.target.dataset.en, v = e.target.value; if (!v.trim() || v === (root.SURVEY_EN || {})[k]) delete d.en[k]; else d.en[k] = v; bar(); return; } const p = e.target.dataset.p; if (!p) return; const [o, k] = at(p); o[k] = e.target.value; if (/^skills\.\d+\.1$/.test(p)) o[2] = e.target.value; bar(); };
    el.onchange = e => { const t = e.target; if (!t.dataset.c) return; const [o, k] = at(t.dataset.at), q = o[k]; if (t.dataset.c === 'b') { const m = S.programs.sema.forms[st.f].steps.flatMap(s => s.q).find(x => x.id === 'sk'); if (t.checked) { q.b = m.b; q.bl = m.bl.slice(); } else { delete q.b; delete q.bl; } const y = scrollY; draw(); scrollTo(0, y); $('[data-c=b]').focus({ preventScroll: true }); return; }
      if (t.checked) q[t.dataset.c] = 1; else delete q[t.dataset.c]; bar(); };
    el.onclick = e => {
      const f = e.target.closest('[data-f]'); if (f) { st.f = f.dataset.f; st.open = null; draw(); $('[data-f=' + st.f + ']').focus(); return; }
      if (e.target.closest('summary')) { st.gen = !e.target.closest('details').open; return; }
      const b = e.target.closest('[data-act]'); if (!b) return; const A = b.dataset.act, [o, k] = b.dataset.at && b.dataset.at.includes('.') ? at(b.dataset.at) : [d, b.dataset.at]; let foc;
      if (A === 'ar' || A === 'en') { st.en = A === 'en'; foc = '[data-act=' + A + ']'; }
      else if (A === 'open') { st.open = st.open === st.f + k ? null : st.f + k; foc = '[data-id="' + k + '"] .ed-x'; }
      else if (A === 'up' || A === 'down') { const j = +k + (A === 'up' ? -1 : 1), q = o[k]; o[k] = o[j]; o[j] = q; foc = '[data-id="' + q.id + '"] [data-act=' + A + ']'; }
      else if (A === 'qhide') { if (o[k].off) delete o[k].off; else o[k].off = 1; foc = '[data-id="' + o[k].id + '"] [data-act=qhide]'; }
      else if (A === 'qdel' || A === 'odel') o.splice(+k, 1);
      else if (A === 'ohide') { const x = o[k]; if (x[3]) x.length = opt.original.skills.length && b.dataset.at.startsWith('skills') ? 3 : 2; else { if (x[2] === undefined) x[2] = null; x[3] = 1; } foc = '[data-act=ohide][data-at="' + b.dataset.at + '"]'; }
      else if (A === 'oadd') { const a = o[k]; a.push([nid(), '']); foc = '[data-p="' + b.dataset.at + '.' + (a.length - 1) + '.1"]'; }
      else if (A === 'qadd') { const t = b.parentNode.querySelector('select').value, q = { id: nid(), type: t, short: '', q: '' }; if (t === 'one' || t === 'many') q.o = [[nid(), ''], [nid(), '']]; if (t === 'scale') q.l = ['', '']; o[k].q.push(q); st.open = st.f + q.id; foc = '[data-id="' + q.id + '"] textarea'; }
      else if (A === 'undo') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'تأكيد التراجع'; return; } opt.onUndo(); return; }
      else if (A === 'orig') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'تأكيد: مسح كل تعديلاتي'; return; } opt.onSave(null); return; }
      else if (A === 'view') { const v = $('.ed-v'); v.innerHTML = '<div class="ed-vh"><b>معاينة المسودة. لا تُحفظ الإجابات.</b><button type="button" class="btn sm">إغلاق</button></div><div></div>'; v.querySelector('button').onclick = () => v.close();
        root.SurveyApp.open(v.lastChild, { preview: true, embedded: true, program: opt.program, form: st.f, src: 'x', nav: () => {}, api: { status: async () => ({ programs: [{ program: opt.program, emp: true, stu: true, content: copy(d), contact: opt.contact }] }) } }); v.showModal(); return; }
      else if (A === 'save') { const bad = problems(d); if (bad.length) { bar(bad[0]); $('.ed-bar span').classList.add('bad'); return; }
        // العنوان المختصر الذي يظهر في النتائج
        Object.values(d.forms).forEach(x => x.steps.forEach(s => s.q.forEach(q => { if (!q.short || q.auto) { q.auto = 1; q.short = q.q.length > 45 ? q.q.slice(0, 44) + '…' : q.q; } })));
        opt.onSave(copy(d)); return; }
      else return;
      const y = scrollY; draw(); scrollTo(0, y); const x = foc && $(foc); if (x) x.focus({ preventScroll: A !== 'qadd' && A !== 'oadd' });
    };
    draw();
  }
  root.SurveyEditor = { mount, copy, parts };
})(window);
