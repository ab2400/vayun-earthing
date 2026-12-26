(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var info = window.VAYUN || {}, three = window.Vayun3D, root = document.documentElement;
  var calm = root.classList.contains('motion-off');

  // Header and mobile menu
  var top = $('.top'), menu = $('.menu');
  function onScroll() { top.classList.toggle('solid', scrollY > 40 || !!$('.is-focus')); }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function setMenu(open) { top.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; }
  menu.addEventListener('click', function () { setMenu(!top.classList.contains('open')); });
  $$('.nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && top.classList.contains('open')) { setMenu(false); menu.focus(); } });

  // Business details from js/config.js
  $$('[data-info]').forEach(function (el) {
    var key = el.dataset.info, v = info[key];
    if (!v) { var s = document.createElement('span'); s.className = 'todo'; s.textContent = el.dataset.empty || 'To be added'; el.replaceChildren(s); return; }
    if (key === 'phone' || key === 'email') {
      var a = document.createElement('a');
      a.href = key === 'phone' ? 'tel:' + v.replace(/[^+0-9]/g, '') : 'mailto:' + v;
      a.textContent = v; el.replaceChildren(a);
    } else el.textContent = v;
  });

  // Customer reviews: from js/config.js, and from the Google Sheet when it is connected
  var voices = $('[data-reviews]'), pics = ['home', 'factory', 'hospital', 'office', 'solar', 'tower'];
  var reviews = (info.testimonials || []).slice(), shown = 6;
  function showReviews() {
    voices.replaceChildren();
    reviews.slice(0, shown).forEach(function (r, i) {
      var li = document.createElement('li'), q = document.createElement('blockquote'), who = document.createElement('div'), img = new Image(), d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'), n = Math.max(0, Math.min(5, Math.round(+r.rating || 0)));
      who.className = 'who'; img.src = 'assets/renders/site-' + (pics.indexOf(r.building) >= 0 ? r.building : pics[i % 6]) + '.webp'; img.alt = ''; img.width = img.height = 120; img.loading = 'lazy';
      q.textContent = r.text; b.textContent = r.name || ''; s.textContent = r.role || '';
      if (n) { var st = document.createElement('p'); st.className = 'rate'; st.setAttribute('role', 'img'); st.setAttribute('aria-label', n + ' out of 5 stars'); st.textContent = '★★★★★'.slice(0, n); q.prepend(st); }
      d.append(b, s);
      if (r.waiting) { var w = document.createElement('span'); w.className = 'waiting'; w.textContent = 'Only you can see this until we approve it'; d.append(w); }
      who.append(img, d); li.append(q, who); voices.append(li);
    });
    voices.hidden = !reviews.length; $('[data-no-reviews]').hidden = !!reviews.length; $('[data-more]').hidden = reviews.length <= shown;
  }
  if (voices) {
    $('[data-more]').addEventListener('click', function () { shown += 6; showReviews(); });
    showReviews();
    if (info.reviewsUrl) fetch(info.reviewsUrl).then(function (r) { return r.json(); }).then(function (d) {
      if (Array.isArray(d.reviews)) { reviews = reviews.filter(function (r) { return r.waiting; }).concat(d.reviews, info.testimonials || []); showReviews(); }
    }).catch(function () {});
  }

  // The town
  var hero = $('.hero');
  if (hero) {
    var town = three ? three.initTown(hero) : null, weather = $('.weather'), info3 = $$('.info', hero), places = $$('.places button'), used = false;
    var setStorm = function (v) {
      hero.classList.toggle('is-storm', v); top.classList.toggle('storm', v); weather.classList.toggle('is-storm', v);
      $$('button', weather).forEach(function (b) { b.setAttribute('aria-pressed', (b.dataset.weather === 'storm') === v); });
      if (town) town.setStorm(v); else hero.style.backgroundColor = v ? '#17404f' : '';
    };
    var pickPlace = function (id) {
      hero.classList.toggle('is-focus', !!id); onScroll();
      info3.forEach(function (p) { p.hidden = p.dataset.place !== id; });
      places.forEach(function (b) { var on = b.dataset.place === id; b.setAttribute('aria-pressed', on); if (on && b.parentNode.scrollWidth > b.parentNode.clientWidth) b.parentNode.scrollTo({ left: b.offsetLeft - (b.parentNode.clientWidth - b.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); });
      if (town) town.focus(id);
    };
    $$('button', weather).forEach(function (b) { b.addEventListener('click', function () { used = true; setStorm(b.dataset.weather === 'storm'); }); });
    places.forEach(function (b) { b.addEventListener('click', function () { pickPlace(b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.place); }); });
    $$('[data-back]').forEach(function (b) { b.addEventListener('click', function () { var id = b.closest('.info').dataset.place; pickPlace(''); $('.places [data-place=' + id + ']').focus({ preventScroll: true }); }); });
    $$('[data-strike]').forEach(function (b) { if (!town || calm) b.hidden = true; else b.addEventListener('click', function () { used = true; setStorm(true); town.strike(); }); });
    $$('[data-quote]').forEach(function (a) { a.addEventListener('click', function () { var r = $('.form [name=building][value="' + a.dataset.quote + '"]'); if (r) r.checked = true; }); });
    // No 3D on this phone: play the storm film in its place
    var showFilm = function () {
      if ($('.hero-film', hero)) return;
      var v = document.createElement('video');
      v.className = 'hero-film'; v.muted = v.loop = v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.poster = 'assets/renders/film.jpg'; v.src = 'assets/renders/film.mp4';
      $('canvas', hero).hidden = true; weather.hidden = true; hero.classList.add('has-film'); hero.prepend(v); town = null; setStorm(true);
      $$('[data-strike]', hero).forEach(function (b) { b.hidden = true; });
      loops.push(v); watch.observe(v);
    };
    if (town) { town.onPick(pickPlace); town.onLost(showFilm); }
    if (!calm) setTimeout(function () { if (!used) setStorm(true); }, 2200);
    // Pause and play button for visitors who do not want movement
    var motion = $('.motion');
    motion.setAttribute('aria-label', calm ? 'Play animations' : 'Pause animations'); motion.title = motion.getAttribute('aria-label');
    motion.classList.toggle('is-paused', calm);
    motion.addEventListener('click', function () { try { localStorage.setItem('vayun-motion', calm ? 'play' : 'off'); } catch (e) {} location.reload(); });
  }

  // Looping videos play only while they are on screen
  // Service panels slide over each other. Only the one filling the screen plays, which keeps scrolling smooth
  function covered(v) { var j = v.closest('.job'), n = j && j.nextElementSibling, line = innerHeight * 0.7; return !!j && (j.getBoundingClientRect().top > line || (!!n && n.getBoundingClientRect().top < line)); }
  function sync(v) { if (!calm && v.onScreen && !covered(v)) v.play().catch(function () {}); else v.pause(); }
  var loops = $$('video[data-loop]');
  var watch = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.onScreen = e.isIntersecting; sync(e.target); }); });
  loops.forEach(function (v) { watch.observe(v); });
  if (hero && !town) showFilm();
  var due = 0;
  if ($('.jobs')) addEventListener('scroll', function () { if (!due) due = setTimeout(function () { due = 0; loops.forEach(function (v) { if (v.paused === (v.onScreen && !covered(v))) sync(v); }); }, 150); }, { passive: true });
  // Some phones only allow videos after the first touch
  addEventListener('touchend', function () { loops.forEach(function (v) { if (v.paused) sync(v); }); }, { passive: true });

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

  // Product viewers with the take-apart slider
  $$('.bench').forEach(function (box) {
    var el = $('.viewer', box), slide = $('[data-apart]', box), shop = box.closest('.shop'), api = null;
    // The 3D model starts when it is nearly on screen, so the page opens faster
    function start() {
      if (api || !three) return;
      api = three.initViewer(el);
      if (!api) { slide.parentNode.hidden = true; $('.hint', box).hidden = true; }
    }
    if (three) { var near = new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) { near.disconnect(); start(); } }, { rootMargin: '600px' }); near.observe(el); }
    else { slide.parentNode.hidden = true; $('.hint', box).hidden = true; }
    slide.addEventListener('input', function () { start(); if (api) api.setOpen(slide.value / 100); });
    if (!shop) return;
    var tabs = $$('[role=tab]', shop);
    function pick(tab, focus) {
      shop.dataset.tone = el.dataset.model = tab.dataset.model;
      tabs.forEach(function (t) { var on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; document.getElementById(t.getAttribute('aria-controls')).hidden = !on; });
      slide.value = 0;
      if (api) { api.show(tab.dataset.model); api.setOpen(0); } else $('img', el).src = 'assets/renders/' + tab.dataset.model + '.webp';
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(t); });
      t.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); } });
    });
    pick(tabs[0]);
  });

  // Earth resistance estimate. Single vertical electrode: R = p / (2 pi L) x (ln(8L / d) - 1).
  // Electrodes in a line: Rn = R x (1 + k a) / n, with a = p / (2 pi R s).
  var calc = $('.calc');
  if (calc) {
    var K = [0, 0, 1, 1.66, 2.15], D = 0.05, art = $('.soil-art svg'), pits = $$('.pit', art), layers = $$('.layer', art);
    var tones = { 30: ['#6b4634', '#7d5440', '#5c3c2e', '#4c3227'], 100: ['#7d4a2f', '#a2643c', '#8a5637', '#5f4639'], 300: ['#b98a55', '#c99c63', '#ab7c4b', '#8c6440'], 1000: ['#c9a878', '#b39470', '#9b8168', '#7d6a5a'] };
    var update = function () {
      var soil = calc.elements.soil.value, p = +soil, L = +calc.elements.rod.value, n = +calc.elements.pits.value;
      var narrow = innerWidth <= 700, x0 = narrow ? 110 : 150, gap = narrow ? 180 : 235, w = narrow ? 80 : 108;
      var R = p / (2 * Math.PI * L) * (Math.log(8 * L / D) - 1), s = 2 * L, a = p / (2 * Math.PI * R * s), Rn = R * (1 + K[n] * a) / n;
      $('[name=lengthOut]', calc).value = L.toFixed(1) + ' m'; $('[name=pitsOut]', calc).value = n;
      $('.ohms').textContent = Rn < 10 ? Rn.toFixed(1) : Math.round(Rn);
      layers.forEach(function (l, i) { l.style.fill = tones[soil][i]; }); calc.closest('.soil').style.setProperty('--ground', tones[soil][3]);
      pits.forEach(function (g, i) { g.style.display = i < n ? '' : 'none'; g.setAttribute('transform', 'translate(' + (x0 + i * gap) + ' 100)'); $('.rod', g).setAttribute('height', L * 62); $('.tip', g).setAttribute('transform', 'translate(0 ' + L * 62 + ')'); $$('.ring', g).forEach(function (r) { var h = L * 62 + w * 0.9; r.setAttribute('d', 'M' + -w + ' 0V' + (h - w) + 'A' + w + ' ' + w + ' 0 0 0 ' + w + ' ' + (h - w) + 'V0'); }); });
      $('.wire', art).setAttribute('d', 'M' + x0 + ' 96H' + (x0 + (n - 1) * gap));
    };
    calc.addEventListener('input', update); calc.addEventListener('submit', function (e) { e.preventDefault(); }); update();
  }

  // The film
  $$('[data-dialog]').forEach(function (b) {
    b.addEventListener('click', function () { var d = document.getElementById(b.dataset.dialog), v = $('video', d); d.showModal(); root.style.overflow = 'hidden'; if (v) { v.currentTime = 0; v.play().catch(function () {}); } });
  });
  $$('dialog').forEach(function (d) {
    $('[data-close]', d).addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () { root.style.overflow = ''; var v = $('video', d); if (v) v.pause(); });
  });

  // Product list: chosen products are kept until the enquiry is written
  function chosen() { try { return JSON.parse(sessionStorage.getItem('vayun-list')) || []; } catch (e) { return []; } }
  function keep(a) { try { sessionStorage.setItem('vayun-list', JSON.stringify(a)); } catch (e) {} }
  var basket = $('.basket');
  if (basket) {
    var picked = chosen(), adds = $$('[data-add]'), cats = $$('[data-cat]');
    var showBasket = function () {
      adds.forEach(function (b) { var on = picked.indexOf(b.dataset.add) >= 0; b.setAttribute('aria-pressed', on); b.textContent = on ? 'Added' : 'Add to list'; });
      basket.hidden = !picked.length;
      $('p', basket).textContent = picked.length === 1 ? '1 product in your list' : picked.length + ' products in your list';
      keep(picked);
    };
    adds.forEach(function (b) { b.addEventListener('click', function () { var i = picked.indexOf(b.dataset.add); if (i < 0) picked.push(b.dataset.add); else picked.splice(i, 1); showBasket(); }); });
    $('[data-clear]').addEventListener('click', function () { picked = []; showBasket(); });
    var showCat = function (id) { cats.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.cat === id); }); $$('.cat').forEach(function (s) { s.hidden = !!id && s.id !== id; }); };
    cats.forEach(function (b) { b.addEventListener('click', function () { showCat(b.dataset.cat); }); });
    showBasket();
  }

  // Opens WhatsApp or the visitor's email app with the message written out
  function send(subject, text, note, what) {
    if (info.whatsapp) {
      open('https://wa.me/' + info.whatsapp + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
      note.textContent = 'WhatsApp is opening with your ' + what + ' written out. Press send there to reach us.';
    } else if (info.email) {
      location.href = 'mailto:' + info.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
      note.textContent = 'Your email app is opening with the ' + what + ' written out. Press send there to reach us. If nothing opens, write to ' + info.email + '.';
    } else note.textContent = 'This form is not connected yet. Add a WhatsApp number or an email address in js/config.js.';
  }
  var review = $('.review');
  if (review) review.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = review.elements, note = $('.form-note', review), button = $('[type=submit]', review);
    var r = { rating: +f.rating.value, text: f.text.value.trim(), name: f.who.value.trim(), role: f.place.value.trim(), site: f.site.value };
    if (!info.reviewsUrl) { send('Customer review', ['Customer review', 'Rating: ' + r.rating + ' out of 5', 'Name: ' + r.name, 'Business and city: ' + r.role, 'May be shown on the website: yes', '', r.text].join('\n'), note, 'review'); return; }
    button.disabled = true; note.textContent = 'Sending your review.';
    // Sent as plain text because Google Apps Script does not accept other types from a web page
    fetch(info.reviewsUrl, { method: 'POST', body: JSON.stringify(r) }).then(function (x) { return x.json(); }).then(function (d) {
      if (!d.ok) throw new Error('not saved');
      r.waiting = !d.live; reviews.unshift(r); showReviews(); review.reset(); note.textContent = '';
      $('#review').close(); voices.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    }).catch(function () { note.textContent = 'Your review was not sent. Check your internet connection and press the button again.'; }).then(function () { button.disabled = false; });
  });
  var form = $('.enquiry');
  if (form) {
    var wanted = new URLSearchParams(location.search).has('list') ? chosen() : [];
    if (wanted.length) { form.elements.subject.value = 'Product price'; form.elements.message.value = 'Please send me a price for:\n' + wanted.map(function (n) { return '- ' + n + ', quantity: '; }).join('\n'); form.elements.message.rows = Math.min(12, wanted.length + 3); }
    var want = new URLSearchParams(location.search).get('subject'), sel = form.elements.subject;
    if (want) $$('option', sel).forEach(function (o) { if (o.value === want) sel.value = want; });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements, note = $('.form-note', form);
      var text = ['Name: ' + f.name.value, 'Phone: ' + f.phone.value, 'Email: ' + (f.email.value || 'not given'), 'Building: ' + f.building.value, 'Needs: ' + f.subject.value, '', f.message.value].join('\n');
      send('Enquiry: ' + f.subject.value, text, note, 'enquiry');
    });
  }
})();
