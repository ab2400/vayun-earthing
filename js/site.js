(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var info = window.VAYUN || {}, three = window.Vayun3D;

  // Header and mobile menu
  var top = $('.top'), menu = $('.menu');
  function onScroll() { top.classList.toggle('solid', scrollY > 40); }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function setMenu(open) { top.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; }
  menu.addEventListener('click', function () { setMenu(!top.classList.contains('open')); });
  $$('.nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && top.classList.contains('open')) { setMenu(false); menu.focus(); } });

  // Business details from js/config.js
  $$('[data-info]').forEach(function (el) {
    var key = el.dataset.info, v = info[key];
    if (!v) { el.innerHTML = '<span class="todo"></span>'; el.firstChild.textContent = el.dataset.empty || 'To be added'; return; }
    if (key === 'phone' || key === 'email') {
      var a = document.createElement('a');
      a.href = key === 'phone' ? 'tel:' + v.replace(/[^+0-9]/g, '') : 'mailto:' + v;
      a.textContent = v; el.replaceChildren(a);
    } else el.textContent = v;
  });

  // Customer feedback from js/config.js, shown as tags on the earth wire
  var tags = $('[data-reviews]');
  if (tags) {
    var list = info.testimonials || [], blank = !list.length;
    if (blank) list = [0, 1, 2].map(function () { return { text: 'Customer feedback to be added', name: 'Customer name', role: 'Business, city' }; });
    list.forEach(function (r) {
      var li = document.createElement('li'), q = document.createElement('blockquote'), who = document.createElement('p'), b = document.createElement('b'), s = document.createElement('span');
      li.className = blank ? 'tag is-blank' : 'tag';
      q.textContent = r.text; b.textContent = r.name || ''; s.textContent = r.role || '';
      who.append(b, s); li.append(q, who); tags.append(li);
    });
  }

  // Looping background videos play only while they are on screen
  var wantsCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var calm = wantsCalm && !document.documentElement.classList.contains('motion-on');
  // The device has animations turned off: respect it, and offer a button to play them here
  if (calm && $('.hero .btns')) {
    var play = document.createElement('button');
    play.type = 'button'; play.className = 'btn ghost'; play.textContent = 'Turn on animations';
    play.addEventListener('click', function () { try { localStorage.setItem('vayun-motion', 'on'); } catch (e) {} location.reload(); });
    $('.hero .btns').append(play);
  }
  function playable(v) { var s = v.closest('.svc'); return !s || s.classList.contains('is-on') || innerWidth <= 960; }
  function sync(v) { if (!calm && v.onScreen && playable(v)) v.play().catch(function () {}); else v.pause(); }
  var loops = $$('video[data-loop]');
  var watch = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.onScreen = e.isIntersecting; sync(e.target); }); });
  loops.forEach(function (v) { watch.observe(v); });
  // Some phones only allow videos after the first touch
  addEventListener('touchend', function () { loops.forEach(function (v) { if (v.paused) sync(v); }); }, { passive: true });

  // Services: the panel you point at, tap or tab into opens
  var svcs = $$('.svc');
  svcs.forEach(function (s) {
    function on() { if (s.classList.contains('is-on')) return; svcs.forEach(function (o) { o.classList.toggle('is-on', o === s); }); loops.forEach(sync); }
    s.addEventListener('pointerenter', on); s.addEventListener('click', on); s.addEventListener('focusin', on);
  });

  // Count up once when the figure comes into view
  if (!calm) $$('[data-count]').forEach(function (el) {
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      var to = +el.dataset.count, t0 = performance.now();
      requestAnimationFrame(function step(t) { var p = Math.min(1, Math.max(0, (t - t0) / 1300)); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); });
    }, { threshold: 0.7 });
    io.observe(el);
  });

  // The strike scene
  var journeyEl = $('.journey'), journey = journeyEl && three ? three.initJourney(journeyEl) : null;
  var strikeBtn = $('[data-strike]');
  if (strikeBtn) {
    if (journey) strikeBtn.addEventListener('click', journey.strike); else strikeBtn.hidden = true;
  }

  // Earth resistance estimate. Single vertical electrode: R = p / (2 pi L) x (ln(8L / d) - 1).
  // Electrodes in a line: Rn = R x (1 + k a) / n, with a = p / (2 pi R s).
  var calc = $('.calc');
  if (calc) {
    var K = [0, 0, 1, 1.66, 2.15], D = 0.05;
    var update = function () {
      var p = +calc.elements.soil.value, L = +calc.elements.rod.value, n = +calc.elements.pits.value;
      var R = p / (2 * Math.PI * L) * (Math.log(8 * L / D) - 1), s = 2 * L, a = p / (2 * Math.PI * R * s);
      var Rn = R * (1 + K[n] * a) / n;
      $('[name=lengthOut]', calc).value = L.toFixed(1) + ' m';
      $('[name=pitsOut]', calc).value = n;
      $('[name=ohms]', calc).value = Rn < 10 ? Rn.toFixed(1) : Math.round(Rn);
      if (journey) journey.setEarth(L, n);
    };
    calc.addEventListener('input', update); calc.addEventListener('submit', function (e) { e.preventDefault(); }); update();
  }

  // Product viewers
  function wireViewer(box) {
    var el = $('.viewer', box), api = three && three.initViewer(el), open = $('[data-open]', box);
    if (!api) { $('.viewer-bar', box).hidden = true; return null; }
    function set(v) { api.setOpen(v); open.textContent = v ? 'Put it together' : 'Take it apart'; }
    open.addEventListener('click', function () { set(!api.isOpen); });
    return { show: function (id) { el.dataset.model = id; box.dataset.tone = id; api.show(id); set(false); } };
  }
  $$('.viewer-box').forEach(function (box) {
    if (box.closest('dialog')) return;
    var v = wireViewer(box), shop = box.closest('.shop-area');
    if (!shop) return;
    var tabs = $$('[role=tab]', shop);
    function pick(tab, focus) {
      shop.dataset.tone = tab.dataset.model;
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (v) v.show(tab.dataset.model); else $('img', box).src = 'assets/renders/' + tab.dataset.model + '.webp';
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(t); });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
    pick(tabs[0]);
  });

  // Dialogs: the film and the large product view
  var dialogViewer = null;
  $$('[data-dialog]').forEach(function (b) {
    b.addEventListener('click', function () {
      var d = document.getElementById(b.dataset.dialog), video = $('video', d);
      if (b.dataset.model) $('h2', d).textContent = b.dataset.title;
      d.showModal(); document.documentElement.style.overflow = 'hidden';
      if (b.dataset.model) { if (!dialogViewer) dialogViewer = wireViewer($('.viewer-box', d)); if (dialogViewer) dialogViewer.show(b.dataset.model); else $('.viewer img', d).src = 'assets/renders/' + b.dataset.model + '.webp'; }
      if (video) { video.currentTime = 0; video.play().catch(function () {}); }
    });
  });
  $$('dialog').forEach(function (d) {
    $('[data-close]', d).addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () { document.documentElement.style.overflow = ''; var v = $('video', d); if (v) v.pause(); });
  });

  // Enquiry form: opens WhatsApp or the visitor's email app with the message written out
  var form = $('.form');
  if (form) {
    var want = new URLSearchParams(location.search).get('subject'), sel = form.elements.subject;
    if (want) $$('option', sel).forEach(function (o) { if (o.value === want) sel.value = want; });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements, note = $('.form-note');
      var text = ['Name: ' + f.name.value, 'Phone: ' + f.phone.value, 'Email: ' + (f.email.value || 'not given'), 'Building: ' + f.building.value, 'Needs: ' + f.subject.value, '', f.message.value].join('\n');
      if (info.whatsapp) {
        open('https://wa.me/' + info.whatsapp + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
        note.textContent = 'WhatsApp is opening with your enquiry written out. Press send there to reach us.';
      } else if (info.email) {
        location.href = 'mailto:' + info.email + '?subject=' + encodeURIComponent('Enquiry: ' + f.subject.value) + '&body=' + encodeURIComponent(text);
        note.textContent = 'Your email app is opening with the enquiry written out. Press send there to reach us. If nothing opens, write to ' + info.email + '.';
      } else note.textContent = 'This form is not connected yet. Add a WhatsApp number or an email address in js/config.js.';
    });
  }
})();
