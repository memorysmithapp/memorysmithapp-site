/* The page's behavior. Every motion here either explains the product (the
   story of a note, the words read as you scroll) or answers the reader (a
   press, a toggle, the pointer). Content never depends on it: the hidden
   start states hang off `.js`, and less motion turns the stories into
   plain state changes. */
(function () {
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(mq && mq.matches); }
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* The page opens at its top unless the address names a section. */
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
  if (!location.hash) window.scrollTo(0, 0);

  /* ---------- a real spring, as a CSS easing ----------
     Apple's two parameters, duration and bounce, sampled from a damped
     oscillator into `linear()`: it runs on the compositor like any easing,
     and overshoots like a spring. */
  function spring(duration, bounce) {
    var z = 1 - bounce, w = (2 * Math.PI) / duration, wd = w * Math.sqrt(1 - z * z), pts = [];
    for (var i = 0; i <= 40; i++) {
      var t = (i / 40) * duration * 1.5;
      pts.push(+(1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t))).toFixed(4));
    }
    pts[pts.length - 1] = 1;
    return 'linear(' + pts.join(', ') + ')';
  }
  if (window.CSS && CSS.supports && CSS.supports('transition-timing-function', 'linear(0, 1)')) {
    document.documentElement.style.setProperty('--spring', spring(0.6, 0.22));
  }

  function onView(el, fn, ratio) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { el.classList.add('in'); if (fn) fn(); return; }
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect(); el.classList.add('in'); if (fn) fn();
    }, { threshold: ratio || 0.3 });
    io.observe(el);
  }

  /* ---------- the header takes a surface once the page moves ---------- */
  var nav = $('.nav');
  function navState() { nav.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', navState, { passive: true });
  navState();

  /* ---------- the problem: words light up at the pace you read ---------- */
  (function () {
    var p = $('#reveal');
    if (!p) return;
    /* Split into words, keeping the <strong> around its own. */
    function split(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) split(n);
      });
    }
    split(p);
    var words = $$('.w', p), lit = -1, queued = false;
    if (reduced()) { words.forEach(function (w) { w.classList.add('on'); }); return; }
    function frame() {
      queued = false;
      var r = p.getBoundingClientRect(), vh = window.innerHeight;
      // It starts as the paragraph enters and is whole by the time it reaches
      // the middle of the screen, where the eye already is: never behind the reader.
      var prog = (vh * 0.92 - r.top) / (r.height * 0.5 + vh * 0.32);
      var f = Math.min(1, Math.max(0, prog)) * (words.length + 3);
      if (Math.abs(f - lit) < 0.01) return;
      lit = f;
      // A soft front a few words wide, instead of one word switching at a time.
      words.forEach(function (w, i) {
        var o = Math.min(1, Math.max(0, (f - i) / 3));
        w.style.setProperty('--o', (0.16 + 0.84 * o).toFixed(3));
        w.classList.toggle('on', o > 0.6);
      });
    }
    window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(frame); } }, { passive: true });
    frame();
  })();

  /* ---------- how it works: the app follows the step you are reading ---------- */
  (function () {
    var mock = $('#mock');
    if (!mock) return;
    var steps = $$('.step'), states = $$('.state', mock), folders = $$('.f', mock);
    var count = $('#dec-count'), chat = $('.chat', mock), timers = [], cur = -1;
    var folderOf = ['ori', 'dec', 'dec', 'tri'];
    function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
    function stopAll() { timers.forEach(clearTimeout); timers = []; }

    /* The digits that change roll, the others keep their place. */
    function roll(from, to) {
      var a = String(from), b = String(to);
      if (reduced() || a.length !== b.length) { count.textContent = b; return; }
      count.innerHTML = b.split('').map(function (d, k) {
        return d === a[k] ? '<span class="dg">' + d + '</span>' : '<span class="roll"><span>' + a[k] + '</span><span>' + d + '</span></span>';
      }).join('');
    }
    /* A card with the note's title lifts off the answer and lands on its
       folder: up and over, shrinking as it goes, like a sheet filed away. */
    function fly(from, to, label, done) {
      if (!from || !to || !mock.animate || reduced() || getComputedStyle(to).display === 'none' || !to.offsetParent) { done(); return; }
      var m = mock.getBoundingClientRect(), a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
      var card = document.createElement('div');
      card.className = 'fly'; card.setAttribute('aria-hidden', 'true');
      card.innerHTML = '<i></i>' + label;
      mock.appendChild(card);
      var w = card.offsetWidth, h = card.offsetHeight;
      var x0 = a.left - m.left + 16, y0 = a.top - m.top + a.height / 2 - h / 2;
      var x1 = b.left - m.left + 10, y1 = b.top - m.top + b.height / 2 - h / 2;
      var mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 70;
      card.animate([
        { transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.9)', opacity: 0 },
        { transform: 'translate(' + x0 + 'px,' + (y0 - 16) + 'px) scale(1.04)', opacity: 1, offset: 0.2 },
        { transform: 'translate(' + mx + 'px,' + my + 'px) scale(.9) rotate(-5deg)', opacity: 1, offset: 0.58 },
        { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.5)', opacity: 0 }
      ], { duration: 900, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' }).onfinish = function () { card.remove(); done(); };
      void w;
    }

    function enter(i) {
      if (i === cur) return;
      cur = i; stopAll();
      steps.forEach(function (s, k) { s.classList.toggle('on', k === i); });
      folders.forEach(function (f) { f.classList.toggle('on', f.dataset.f === folderOf[i]); });
      states.forEach(function (s, k) { s.classList.toggle('on', k === i); if (k !== i) s.classList.remove('play', 'fill'); });
      var st = states[i];
      count.textContent = i >= 2 ? '14' : '13';
      // Each state plays its moment shortly after it has crossed in.
      if (i === 1) {
        chat.dataset.s = '0';
        if (reduced()) { chat.dataset.s = '3'; roll(13, 14); return; }
        later(250, function () { chat.dataset.s = '1'; });
        later(800, function () { chat.dataset.s = '2'; });
        later(1900, function () { chat.dataset.s = '3'; });
        later(2150, function () {
          fly($('.msg.ai', chat), $('[data-f="dec"]', mock), 'Decisão 14', function () {
            var f = $('[data-f="dec"]', mock);
            f.classList.remove('hit'); void f.offsetWidth; f.classList.add('hit');
            roll(13, 14);
          });
        });
      } else if (i === 2) {
        st.classList.add('play');
        later(reduced() ? 0 : 750, function () { st.classList.add('fill'); });
      } else {
        later(reduced() ? 0 : 150, function () { st.classList.add('play'); });
      }
    }
    var phoneLayout = window.matchMedia('(max-width: 979px)');
    if (phoneLayout.matches) {
      /* A phone: each step gets its own card, a copy of its moment in the
         app, played once when it comes into view. Nothing is pinned. */
      var bar = $('.mock-bar', mock);
      steps.forEach(function (step, i) {
        var card = document.createElement('div');
        card.className = 'mcard'; card.setAttribute('aria-hidden', 'true');
        card.appendChild(bar.cloneNode(true));
        var st = states[i].cloneNode(true);
        st.classList.add('on'); st.classList.remove('play', 'fill');
        var body = document.createElement('div'); body.className = 'mcard-body';
        body.appendChild(st); card.appendChild(body); step.appendChild(card);
        var chatC = $('.chat', st);
        if (chatC) chatC.dataset.s = reduced() ? '3' : '0';
        onView(card, function () {
          var t = reduced() ? 0 : 1;
          if (i === 1) {
            if (!t) return;
            setTimeout(function () { chatC.dataset.s = '1'; }, 150);
            setTimeout(function () { chatC.dataset.s = '2'; }, 650);
            setTimeout(function () { chatC.dataset.s = '3'; }, 1600);
          } else if (i === 2) {
            st.classList.add('play');
            setTimeout(function () { st.classList.add('fill'); }, 700 * t);
          } else {
            setTimeout(function () { st.classList.add('play'); }, 150 * t);
          }
        }, 0.45);
      });
      return;
    }
    if ('IntersectionObserver' in window) {
      /* A wide screen: the step crossing the middle of the screen is the one read. */
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) enter(+e.target.dataset.step); });
      }, { rootMargin: '-45% 0px -45% 0px' });
      steps.forEach(function (s) { io.observe(s); });
    }
    enter(0);
  })();

  /* ---------- bento: built once, lit by the pointer ---------- */
  (function () {
    var bento = $('#bento');
    if (!bento) return;
    onView(bento, null, 0.2);
    if (!fine) return;
    var tiles = $$('.tile', bento), queued = false, ev = null;
    function paint() {
      queued = false;
      tiles.forEach(function (t) {
        var r = t.getBoundingClientRect();
        t.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
        t.style.setProperty('--my', (ev.clientY - r.top) + 'px');
      });
    }
    bento.addEventListener('pointermove', function (e) { ev = e; if (!queued) { queued = true; requestAnimationFrame(paint); } });
    bento.addEventListener('pointerleave', function () { tiles.forEach(function (t) { t.style.setProperty('--mx', '-999px'); t.style.setProperty('--my', '-999px'); }); });
  })();

  /* ---------- for whom: a soft light follows the pointer, flat and readable ---------- */
  (function () {
    if (!fine) return;
    $$('.use').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--px', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        card.style.setProperty('--py', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
        card.classList.add('lit');
      });
      card.addEventListener('pointerleave', function () { card.classList.remove('lit'); });
    });
  })();

  /* ---------- segmented controls: one pill that slides ---------- */
  function segmented(seg, attr, onPick) {
    var bg = document.createElement('span');
    bg.className = 'pillbg'; bg.setAttribute('aria-hidden', 'true');
    seg.insertBefore(bg, seg.firstChild);
    var btns = $$('button', seg);
    function place(b, instant) {
      if (instant) bg.style.transition = 'none';
      bg.style.width = b.offsetWidth + 'px';
      bg.style.transform = 'translateX(' + b.offsetLeft + 'px)';
      if (instant) { void bg.offsetWidth; bg.style.transition = ''; }
    }
    function pick(b, instant) {
      btns.forEach(function (x) { x.setAttribute(attr, x === b ? 'true' : 'false'); });
      place(b, instant); onPick(b);
    }
    seg.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pick(b); });
    var first = btns.filter(function (b) { return b.getAttribute(attr) === 'true'; })[0] || btns[0];
    pick(first, true);
    function re() { place(btns.filter(function (b) { return b.getAttribute(attr) === 'true'; })[0], true); }
    window.addEventListener('resize', re);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(re);
    return { pick: pick, btns: btns };
  }

  /* ---------- yours: the same note, as you see it and as it is stored ---------- */
  (function () {
    var md = $('#md');
    if (!md) return;
    var touched = false;
    var ctl = segmented($('.seg', md), 'aria-pressed', function (b) { md.dataset.v = b.dataset.v; });
    $('.seg', md).addEventListener('click', function () { touched = true; });
    /* Shown as you see it, then, once, as the file it really is. */
    onView(md, function () { setTimeout(function () { if (!touched) ctl.pick(ctl.btns[1]); }, 1400); }, 0.6);
  })();

  /* ---------- connect ---------- */
  (function () {
    var guides = {
      claude: [['Abra Configurações e depois Conectores', 'No Claude, na web ou no app.'], ['Adicione um conector personalizado', 'Dê o nome MemorySmith e cole o endereço.'], ['Entre com a sua conta MemorySmith', 'Autorize o acesso aos seus cadernos.'], ['Peça: “O que tem nos meus cadernos?”', 'O Claude lê a Orientação e começa.']],
      chatgpt: [['Abra Configurações e depois Conectores', 'Em alguns planos, ative antes o modo de desenvolvedor.'], ['Crie um conector', 'Cole o endereço e escolha a autenticação OAuth.'], ['Entre com a sua conta MemorySmith', 'Autorize o acesso aos seus cadernos.'], ['Ative o conector na conversa', 'E peça o seu primeiro registro.']],
      grok: [['Abra as configurações de conectores do Grok', 'Na web ou no app.'], ['Adicione um servidor MCP remoto', 'Dê o nome MemorySmith e cole o endereço.'], ['Entre com a sua conta MemorySmith', 'Autorize o acesso aos seus cadernos.'], ['Peça o seu primeiro registro', 'O Grok lê a Orientação antes de escrever.']],
      outro: [['Procure a opção de servidor MCP remoto', 'Muitos clientes aceitam um servidor pelo endereço.'], ['Cole o endereço', 'É o mesmo para qualquer cliente.'], ['Entre com a sua conta MemorySmith', 'A mesma conta do Claude, do ChatGPT e do Grok.']]
    };
    var list = $('#c-steps');
    segmented($('.guide .seg'), 'aria-selected', function (b) {
      list.innerHTML = guides[b.dataset.c].map(function (s) { return '<li><div><b>' + esc(s[0]) + '</b><small>' + esc(s[1]) + '</small></div></li>'; }).join('');
    });
    var btn = $('#c-copy'), url = $('#c-url'), t = 0;
    function label(text, ok) {
      btn.classList.toggle('done', !!ok);
      if (btn.animate && !reduced()) btn.animate([{ filter: 'blur(3px)', opacity: 0.5 }, { filter: 'blur(0)', opacity: 1 }], { duration: 220, easing: 'ease' });
      btn.innerHTML = (ok ? '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>' : '') + esc(text);
    }
    btn.addEventListener('click', function () {
      clearTimeout(t);
      var back = function () { t = setTimeout(function () { label('Copiar'); }, 1800); };
      try {
        navigator.clipboard.writeText(url.textContent).then(function () { label('Copiado', true); back(); }, function () { select(); });
      } catch (e) { select(); }
      function select() { var r = document.createRange(); r.selectNodeContents(url); var s = getSelection(); s.removeAllRanges(); s.addRange(r); label('Selecionado'); back(); }
    });
  })();
})();
