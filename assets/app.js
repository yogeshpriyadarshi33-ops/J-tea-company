// J Tea Company — progressive enhancement, no framework, no build step.
const PHONE = '916203415506';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const waLink = (text) => `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`;

/* ---------- India time + open / closed ---------- */
function indiaNow() {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
}
function shopState() {
  const now = indiaNow();
  const d = now.getDay();
  const mins = now.getHours() * 60 + now.getMinutes();
  const open = 9 * 60 + 30;
  const close = d === 4 ? 16 * 60 : 21 * 60;
  const isOpen = mins >= open && mins < close;
  let text;
  if (isOpen) {
    const left = close - mins;
    text = left <= 60 ? `Open now · closes in ${left} min` : `Open now · closes ${d === 4 ? '4 PM' : '9 PM'}`;
  } else {
    const tomorrowThu = (d + 1) % 7 === 4;
    text = mins < open ? 'Closed · opens today 9:30 AM' : `Closed · opens tomorrow 9:30 AM${tomorrowThu ? ' (till 4 PM)' : ''}`;
  }
  return { d, isOpen, text, year: now.getFullYear() };
}
function paintHours() {
  const s = shopState();
  for (const el of [$('#status'), $('#nowCard')]) {
    if (!el) continue;
    el.classList.toggle('closed', !s.isOpen);
    $('span', el).textContent = s.text;
  }
  $$('#hours tr').forEach((tr) => tr.classList.toggle('today', +tr.dataset.d === s.d));
  const strip = $('#stripHours');
  if (strip) strip.textContent = s.isOpen ? s.text.replace(' · ', ' — ') : s.text;
  const yr = $('#yr');
  if (yr) yr.textContent = s.year;
}
paintHours();
setInterval(paintHours, 60_000);

/* ---------- Hero video: right clip for the screen, respects data saver & motion ---------- */
const video = $('#heroVideo');
const toggle = $('#videoToggle');
const saveData = navigator.connection?.saveData;
if (video && !reduceMotion && !saveData) {
  const tall = matchMedia('(max-aspect-ratio: 4/5)').matches;
  const src = tall ? video.dataset.tall : video.dataset.wide;
  const canWebm = video.canPlayType('video/webm; codecs="vp9"');
  if (canWebm) {
    video.src = src;
    video.preload = 'auto';
    video.play().catch(() => {});
    // pause when hero is off-screen to save battery & data
    new IntersectionObserver(([e]) => {
      if (toggle.getAttribute('aria-pressed') === 'true') return;
      e.isIntersecting ? video.play().catch(() => {}) : video.pause();
    }, { threshold: 0.05 }).observe(video);
  } else {
    toggle.hidden = true; // poster image stays (e.g. older iPhones)
  }
} else if (toggle) {
  toggle.hidden = true;
}
toggle?.addEventListener('click', () => {
  const paused = toggle.getAttribute('aria-pressed') === 'true';
  if (paused) { video.play(); } else { video.pause(); }
  toggle.setAttribute('aria-pressed', String(!paused));
  toggle.setAttribute('aria-label', paused ? 'Pause background video' : 'Play background video');
});

/* ---------- Header: glass → solid, active section, mobile action bar ---------- */
const header = $('.site-header');
const bar = $('.actionbar');
let ticking = false;
function onScroll() {
  const y = scrollY;
  header.classList.toggle('is-solid', y > 40);
  bar?.classList.toggle('show', y > innerHeight * 0.6);
  // gentle parallax on the Darjeeling band
  const bg = $('.regions-bg');
  if (bg && !reduceMotion) {
    const r = bg.parentElement.getBoundingClientRect();
    if (r.bottom > 0 && r.top < innerHeight) bg.style.transform = `translate3d(0,${(r.top - innerHeight / 2) * -0.12}px,0)`;
  }
  ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
onScroll();

const navLinks = $$('.links a');
const navIO = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) navLinks.forEach((a) => a.classList.toggle('is-active', a.hash === '#' + e.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
$$('section[id]').forEach((s) => navIO.observe(s));

/* ---------- Reveal on scroll (staggered) + counters ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const sibs = $$('.reveal', e.target.parentElement);
    e.target.style.transitionDelay = `${Math.min(sibs.indexOf(e.target), 5) * 70}ms`;
    e.target.classList.add('in');
    io.unobserve(e.target);
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
$$('.reveal').forEach((el) => io.observe(el));

function countUp(el) {
  const end = +el.dataset.count;
  if (reduceMotion) return;
  const t0 = performance.now();
  const dur = 1400;
  const step = (t) => {
    const p = Math.min((t - t0) / dur, 1);
    const v = Math.round(end * (1 - Math.pow(1 - p, 3)));
    el.textContent = v.toLocaleString('en-IN');
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
$$('[data-count]').forEach(countUp);

/* ---------- Photo lightbox ---------- */
const lb = $('#lightbox');
if (lb && lb.showModal) {
  $$('.shot a').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    $('img', lb).src = a.dataset.full;
    $('img', lb).alt = $('img', a).alt;
    $('.lb-cap', lb).textContent = a.parentElement.querySelector('figcaption')?.textContent || '';
    lb.showModal();
  }));
  $('.lb-close', lb).addEventListener('click', () => lb.close());
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
}

/* ---------- Tea filter ---------- */
const chips = $$('.chip');
chips.forEach((chip) => chip.addEventListener('click', () => {
  const f = chip.dataset.filter;
  chips.forEach((c) => { const on = c === chip; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on)); });
  const apply = () => $$('#teaGrid .tea').forEach((t) => { t.hidden = f !== 'all' && !t.dataset.tags.split(' ').includes(f); });
  document.startViewTransition && !reduceMotion ? document.startViewTransition(apply) : apply();
}));

/* ---------- "Ask today's rate" buttons → prefilled WhatsApp ---------- */
$$('.tea-cta').forEach((a) => {
  a.href = waLink(`Hello J Tea Company, please share today's rate for ${a.dataset.tea}.`);
  a.target = '_blank';
  a.rel = 'noopener';
});

/* ---------- Order builder ---------- */
const form = $('#builder');
if (form) {
  const qtyOut = $('#bQty');
  let qty = 1;
  const unit = () => $('#bTea').selectedOptions[0].dataset.unit || 'kg';
  // 500 g is the smallest order; above that the buttons move in whole kilos.
  const nextQty = (d) => (qty === 0.5 ? (d > 0 ? 1 : 0.5) : qty + d);
  const amount = () => (qty === 0.5 ? '500 g' : `${qty} ${unit() === 'packs' && qty === 1 ? 'pack' : unit()}`);
  const setQty = (v) => {
    qty = Math.max(0.5, Math.min(500, v));
    update();
  };
  $$('.qty button').forEach((b) => b.addEventListener('click', () => setQty(nextQty(+b.dataset.step))));
  $$('.presets button').forEach((b) => b.addEventListener('click', () => setQty(+b.dataset.set)));

  function message() {
    const tea = $('#bTea').value;
    const mode = form.mode.value;
    const name = $('#bName').value.trim();
    return [
      'Hello J Tea Company,',
      `I would like ${amount()} of ${tea}.`,
      mode === 'delivery' ? 'Please deliver to my address (order above ₹2,000).' : 'I will pick it up from the shop.',
      $('#bTea').selectedOptions[0].dataset.note || '',
      "Please share today's rate.",
      name ? `— ${name}` : '',
    ].filter(Boolean).join('\n');
  }
  function update() {
    const packs = unit() === 'packs';
    if (packs) qty = Math.max(1, qty);
    qtyOut.textContent = qty === 0.5 ? 500 : qty;
    $('#bUnit').textContent = qty === 0.5 ? 'g' : unit();
    $('#bPreview').textContent = message();
    $$('.presets button').forEach((b) => {
      const half = b.dataset.set === '0.5';
      b.hidden = half && packs;
      b.textContent = half ? '500 g' : `${b.dataset.set} ${packs && b.dataset.set === '1' ? 'pack' : unit()}`;
      b.classList.toggle('is-on', +b.dataset.set === qty);
    });
    $('#deliveryHint').hidden = form.mode.value !== 'delivery';
  }
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    window.open(waLink(message()), '_blank', 'noopener');
  });
  setQty(1);
}
