/* معلومات البرنامج: يطّلع عليها المجيب قبل الإجابة أو أثناءها، دون تنزيل ملفات.
   Info.cards() بطاقات الأقسام، وInfo.open(قسم) يفتحها فوق الصفحة، وInfo.setHidden([...]) ما أخفاه المدير. */
(function (root) {
  'use strict';
  const BASE = root.INFO_BASE || new URL('info/', document.currentScript.src).href, EN = () => root.SurveyApp && root.SurveyApp.lang() === 'en', L = (a, e) => EN() ? e : a, P = x => x[EN() ? 1 : 0];
  const HB = root.HELP_BASE || new URL('help/', document.currentScript.src).href;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const VID = { id: 'tbxDKlitKKI', t: ['البرنامج في 3 دقائق', 'The program in 3 minutes'], d: ['تعريف مختصر بالبرنامج ودرجاته.', 'A short introduction to the program and its degrees (in Arabic).'] };
  const SEC = [
    ['about', ['نظرة عامة وشروط القبول', 'Overview and admission'], ['الرؤية والرسالة، ومن يمكنه التقدم', 'Vision, mission and who can apply']],
    ['goals', ['الأهداف والمهارات والساعات', 'Objectives, skills and hours'], ['أهداف كل درجة ومهاراتها وعدد مقرراتها', 'Objectives, skills and number of courses for each degree']],
    ['video', ['فيديو مختصر', 'Short video'], ['البرنامج في 3 دقائق', 'The program in 3 minutes']]];
  let hidden = [], D = null, dlg = null, cur = '', deg = 1, pushed = false, stop = null; const seen = new Set();
  const on = () => SEC.filter(s => !hidden.includes(s[0]));
  const cards = () => !on().length ? '' : '<section class="inf-c"><h2>' + L('تعرّف على البرنامج أولًا', 'Get to know the program first') + '</h2><p>' + L('للاطلاع فقط، ويمكنك فتحها أيضًا أثناء الإجابة.', 'For information only. You can also open these while answering.') + '</p><div>' + on().filter(s => s[0] !== 'video').map(s => '<button type="button" data-info="' + s[0] + '" class="i-' + s[0] + '"><b>' + esc(P(s[1])) + '</b><span>' + esc(P(s[2])) + '</span></button>').join('') + '</div>' + (hidden.includes('video') ? '' : V.video()) + '</section>';
  // مقاطع قصيرة تشرح طريقة الإجابة، تظهر في الصفحة الأولى
  const HELP = [['r1', 'كيف تبدأ؟', 'How to start', 'arCClcLM4co'], ['r2', 'كيف تجيب؟', 'How to answer', 'LL_zlze79Tk'], ['r3', 'كيف تتعرّف على البرنامج؟', 'How to explore the program', 'WwHpzueyMF4']];
  const help = () => hidden.includes('help') ? '' : '<section class="inf-c hlp"><h2>' + L('شرح الإجابة بالفيديو', 'How to answer: short videos') + '</h2><p>' + L('ثلاثة مقاطع قصيرة، كل منها نحو دقيقة.', 'Three short clips in Arabic, about one minute each.') + '</p><ul tabindex="0" aria-label="' + L('مقاطع الشرح', 'Help videos') + '">' + HELP.map(h => '<li class="vd"><button type="button" data-vid="' + h[3] + '" aria-label="' + L('تشغيل: ' + h[1], 'Play: ' + h[2]) + '"><img src="' + HB + h[0] + '.webp" alt="" loading="lazy"><i>▶</i></button><b>' + L(h[1], h[2]) + '</b></li>').join('') + '</ul></section>';
  const jump = () => hidden.includes('help') ? '' : '<button type="button" class="jmp" data-jump><i>▶</i>' + L('شاهد كيف تجيب: 3 مقاطع قصيرة', 'Watch how to answer: 3 short clips') + '</button>';
  const button = () => on().length ? '<button type="button" class="lng" data-info="">' + L('عن البرنامج', 'About') + '</button>' : '';
  const degs = () => '<div class="seg" role="group" aria-label="' + L('الدرجة', 'Degree') + '">' + D.degrees.map((d, i) => '<button type="button" data-deg="' + i + '" aria-pressed="' + (i === deg) + '">' + esc(P(d.n)) + '</button>').join('') + '</div>';
  const V = {
    about: () => '<p class="big-t">' + esc(P(D.identity)) + '</p><h3>' + L('الرؤية', 'Vision') + '</h3><p>' + esc(P(D.vision)) + '</p><h3>' + L('الرسالة', 'Mission') + '</h3><p>' + esc(P(D.mission)) + '</p><h3>' + L('الدرجات وشروط القبول', 'Degrees and admission') + '</h3><div class="dg">' + D.degrees.map(d => '<div><strong>' + d.h + '</strong><b>' + esc(P(d.n)) + '</b><small>' + L('ساعة معتمدة', 'credit hours') + '</small><p><b>' + L('القبول: ', 'Admission: ') + '</b>' + esc(P(d.adm)) + '</p><p><b>' + L('لمن؟ ', 'For whom? ') + '</b>' + esc(P(d.who)) + '</p></div>').join('') + '</div>',
    goals: () => { const d = D.degrees[deg]; return '<div class="dg">' + D.degrees.map(x => '<div><strong>' + x.h + '</strong><b>' + esc(P(x.n)) + '</b><small>' + L('ساعة معتمدة', 'credit hours') + '</small><p><b>' + L((x.comp + x.pick) + ' مقررات' , (x.comp + x.pick) + ' courses').replace('12 مقررات', '12 مقررًا') + '</b>: ' + L(x.comp + ' إجبارية، و' + x.pick + ' اختيارية من ' + x.pool + ' مقررًا', x.comp + ' compulsory and ' + x.pick + ' elective, chosen from ' + x.pool) + '</p><p><b>' + (x.thesis ? L('رسالة: ', 'Thesis: ') : L('مشروع: ', 'Project: ')) + '</b>' + L(x.end + (x.end > 10 ? ' ساعة' : ' ساعات'), x.end + ' hours') + '</p></div>').join('') + '</div><h3>' + L('أهداف ومهارات كل درجة', 'Objectives and skills of each degree') + '</h3>' + degs() +
      '<p class="hl"><b>' + L('توزيع الساعات المعتمدة: ', 'Credit hours: ') + '</b>' + L(d.h + ' ساعة معتمدة لدرجة ', d.h + ' credit hours for the ') + esc(P(d.n)) + '</p><div class="hrs">' + [[d.comp * 2, L('إجباري', 'Compulsory')], [d.pick * 2, L('اختياري', 'Elective')], [d.end, d.thesis ? L('رسالة', 'Thesis') : L('مشروع', 'Project')]].map(x => '<i style="flex:' + x[0] + '"><b>' + x[0] + ' ' + (x[0] > 10 ? L('ساعة', 'hours') : L('ساعات', 'hours')) + '</b> ' + x[1] + '</i>').join('') + '</div><div class="gs"><section><h3>' + L('الأهداف', 'Objectives') + '</h3><ul>' + d.obj.map(o => '<li>' + esc(P(o)) + '</li>').join('') + '</ul></section><section><h3>' + L('المهارات التي يكتسبها الخريج', 'Skills the graduate gains') + '</h3><ul>' + d.sk.map(o => '<li>' + esc(P(o)) + '</li>').join('') + '</ul></section></div>'; },
    video: () => '<div class="vd"><div><button type="button" data-vid="' + VID.id + '" aria-label="' + L('تشغيل: ', 'Play: ') + esc(P(VID.t)) + '"><img src="' + (root.INFO_POSTER || BASE + 'poster.webp') + '" alt=""><i>▶</i></button><b>' + esc(P(VID.t)) + '</b><p>' + esc(P(VID.d)) + '</p></div></div>' };
  function draw(top) {
    const tabs = on(); if (!tabs.some(s => s[0] === cur)) cur = tabs[0][0]; mark(cur);
    dlg.lang = L('ar', 'en'); dlg.dir = L('rtl', 'ltr');
    dlg.innerHTML = '<header><b>' + esc(L('الإدارة البيئية المستدامة في الزراعة', 'Sustainable Environmental Management in Agriculture')) + '</b><button type="button" class="btn" data-x>' + L('رجوع للاستبيان', 'Back to the survey') + '</button></header><nav>' + tabs.map(s => '<button type="button" data-sec="' + s[0] + '" aria-pressed="' + (s[0] === cur) + '">' + esc(P(s[1])) + '</button>').join('') + '</nav><main tabindex="-1"><h2>' + esc(P(SEC.find(s => s[0] === cur)[1])) + '</h2>' + V[cur]() + '</main>';
    const a = dlg.querySelector('nav [aria-pressed=true]'), n = dlg.querySelector('nav'); n.scrollLeft += a.getBoundingClientRect().left - n.getBoundingClientRect().left - n.clientWidth / 2 + a.clientWidth / 2; dlg.scrollTop = 0; if (top !== false) dlg.querySelector('main').focus({ preventScroll: true });
  }
  const mark = x => { seen.add(x); try { localStorage.setItem('survey-info', JSON.stringify([...seen])); } catch (e) {} };
  function play(b) { if (b.dataset.vid === VID.id) mark('video'); if (stop) stop(); if (!root.INFO_DEMO && b.closest('.hlp')) return reel(b); if (root.INFO_DEMO) { const a = document.createElement('p'); a.className = 'hint'; a.innerHTML = 'في الصفحة المنشورة يعمل الفيديو هنا مباشرة. <a href="https://youtu.be/' + b.dataset.vid + '" target="_blank" rel="noopener">شاهده الآن على يوتيوب</a>'; b.after(a); b.dataset.vid = ''; return; }
      const f = document.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + b.dataset.vid + '?autoplay=1&rel=0&playsinline=1&hl=' + L('ar', 'en'); f.title = b.getAttribute('aria-label'); f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; b.replaceWith(f); stop = () => { if (f.isConnected) f.replaceWith(b); stop = null; }; f.focus(); }
  // المقاطع الطولية: يخفي يوتيوب زر ملء الشاشة في المشغّل الضيق، فنفتحها فوق الصفحة كلها. زر الرجوع يغلقها
  let rd = null;
  function reel(b) {
    if (!rd) { rd = document.createElement('dialog'); rd.className = 'rl'; document.body.append(rd); rd.addEventListener('cancel', e => { e.preventDefault(); shut(); });
      rd.addEventListener('click', e => { if (e.target.closest('[data-shut]')) shut(); else if (e.target.closest('[data-full]')) full(); });
      document.addEventListener('fullscreenchange', () => { rd.classList.toggle('on', !!document.fullscreenElement); if (!document.fullscreenElement && rd.open && touch()) shut(); }); }
    rd.lang = L('ar', 'en'); rd.dir = L('rtl', 'ltr');
    rd.innerHTML = '<div><header><b>' + esc(b.parentNode.querySelector('b').textContent) + '</b>' + (document.fullscreenEnabled ? '<button type="button" data-full>' + L('ملء الشاشة', 'Full screen') + '</button>' : '') + '<button type="button" data-shut>' + L('إغلاق', 'Close') + '</button></header><iframe src="https://www.youtube-nocookie.com/embed/' + b.dataset.vid + '?autoplay=1&rel=0&playsinline=1&hl=' + L('ar', 'en') + '" title="' + esc(b.getAttribute('aria-label')) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
    rd.showModal(); history.pushState({ reel: 1 }, ''); pushed = true; if (touch()) full();
  }
  const touch = () => matchMedia('(pointer:coarse)').matches;
  const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (document.fullscreenEnabled) rd.firstChild.requestFullscreen().catch(() => {}); };
  function shut(back) { if (!rd || !rd.open) return; rd.close(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); rd.innerHTML = ''; if (pushed && !back) { pushed = 'skip'; history.back(); } else pushed = false; }
  function click(e) {
    const b = e.target.closest('button'), t = b && b.dataset; if (!b) return;
    if ('x' in t) return close(); if (t.sec) { cur = t.sec; draw(); } else if (t.deg) { const y = dlg.scrollTop; deg = +t.deg; draw(false); dlg.scrollTop = y; dlg.querySelector('[data-deg="' + deg + '"]').focus({ preventScroll: true }); } else if (t.vid) play(b);
  }
  function close(back) { if (!dlg || !dlg.open) return; dlg.close(); dlg.innerHTML = ''; if (pushed && !back) { pushed = 'skip'; history.back(); } else pushed = false; }
  async function open(sec) {
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'inf'; document.body.append(dlg); dlg.addEventListener('click', click); dlg.addEventListener('cancel', e => { e.preventDefault(); close(); }); }
    cur = sec || cur || 'about'; dlg.innerHTML = '<p class="wait">' + L('جارٍ الفتح…', 'Opening…') + '</p>'; dlg.showModal(); if (!root.INFO_DEMO) { history.pushState({ info: 1 }, ''); pushed = true; }
    try { if (!D && root.INFO_DATA) D = root.INFO_DATA; if (!D) { const r = await fetch(BASE + 'data.json'); if (!r.ok) throw 0; D = await r.json(); } draw(); }
    catch (e) { dlg.innerHTML = '<div class="wait"><p>' + L('تعذر فتح المعلومات. تأكد من الإنترنت ثم حاول مرة أخرى.', 'Could not open the information. Check your internet connection and try again.') + '</p><button type="button" class="btn" data-x>' + L('رجوع', 'Back') + '</button></div>'; }
  }
  // زر الرجوع في الهاتف يغلق المعلومات ويعيد المجيب إلى مكانه. يُسجَّل قبل مستمعات الاستبيان
  addEventListener('popstate', e => { if (pushed === 'skip') { pushed = false; e.stopImmediatePropagation(); } else if (rd && rd.open) { e.stopImmediatePropagation(); shut(true); } else if (dlg && dlg.open) { e.stopImmediatePropagation(); close(true); } });
  document.addEventListener('click', e => { if (e.target.closest('[data-jump]')) return document.querySelector('.hlp').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); const b = e.target.closest('[data-info]'); if (b) return open(b.dataset.info); const v = e.target.closest('.inf-c [data-vid]'); if (v && v.dataset.vid) play(v); });
  try { JSON.parse(localStorage.getItem('survey-info') || '[]').forEach(x => seen.add(x)); } catch (e) {}
  // stop: مقطع واحد يعمل في كل مرة، ويرجع السابق إلى صورته
  root.Info = { help, jump, cards, button, open, seen: () => [...seen], reset: () => seen.clear(), setHidden: h => { hidden = h || []; }, SEC };
})(window);
