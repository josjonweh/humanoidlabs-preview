// Humanoid Labs: language switch and interaction effects.
{
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Language switch (DE/EN). The initial language is set in <head> before paint.
  const setLang = l => {
    root.classList.remove('de', 'en');
    root.classList.add(l);
    root.lang = l;
    try { localStorage.setItem('hl-lang', l); } catch (e) {}
    document.querySelectorAll('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === l));
  };
  document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.l)));
  setLang(root.classList.contains('de') ? 'de' : 'en');

  // Navigation: glass pill slides under the hovered link.
  document.querySelectorAll('nav ul.n1').forEach(ul => {
    const ind = ul.querySelector('.ind');
    const go = a => { ind.style.left = a.offsetLeft + 'px'; ind.style.width = a.offsetWidth + 'px'; ul.classList.add('hov'); };
    ul.querySelectorAll('a').forEach(a => { a.addEventListener('pointerenter', () => go(a)); a.addEventListener('focus', () => go(a)); });
    ul.addEventListener('pointerleave', () => ul.classList.remove('hov'));
    ul.addEventListener('focusout', e => { if (!ul.contains(e.relatedTarget)) ul.classList.remove('hov'); });
  });

  // Mobile menu.
  const burger = document.querySelector('.burger'), menu = document.getElementById('menu');
  if (burger && menu) {
    const toggle = open => { menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); };
    burger.addEventListener('click', () => toggle(!menu.classList.contains('open')));
    menu.addEventListener('click', e => { if (e.target.closest('a')) toggle(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { toggle(false); burger.focus(); } });
  }

  const local = (el, e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--x', (e.clientX - r.left) + 'px');
    el.style.setProperty('--y', (e.clientY - r.top) + 'px');
    return r;
  };

  // Buttons: follow the pointer a little (magnetic).
  document.querySelectorAll('.pill').forEach(b => {
    b.addEventListener('pointermove', e => {
      if (calm || !finePointer) return;
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .22}px,${(e.clientY - r.top - r.height / 2) * .32}px)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });

  // Glass cards: green spotlight follows the pointer, card tilts towards it.
  document.querySelectorAll('.fx').forEach(c => {
    c.addEventListener('pointermove', e => {
      const r = local(c, e);
      if (calm || !finePointer) return;
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`;
    });
    c.addEventListener('pointerleave', () => { c.style.transform = ''; });
  });

  // Sections rise gently when they come into view. Without script or with reduced motion everything is simply there.
  if (!calm && 'IntersectionObserver' in window) {
    const riseObserver = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in-view'); riseObserver.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('section.band h2, section.band .lead, .split > *, .tiles > *, .grid3 > *, .kpis > *, .princ > *, .versus > *, .steps > div, .faq').forEach(el => {
      if (el.closest('.story, .fx .fx') || el.getBoundingClientRect().top < innerHeight) return;
      const i = [...el.parentElement.children].indexOf(el);
      if (el.matches('.kpi, .fx, .tile, .steps > div')) el.style.setProperty('--d', Math.min(i, 5) * .09 + 's');
      el.classList.add('rise'); riseObserver.observe(el);
      el.addEventListener('transitionend', e => { if (e.target === el && el.classList.contains('in-view')) el.classList.remove('rise', 'in-view'); });
    });
  }

  // Model and photo slider: follows drag and arrow keys, sweeps once when it first comes into view.
  document.querySelectorAll('.twin').forEach(el => {
    const input = el.querySelector('input'), set = v => { el.style.setProperty('--x', v + '%'); }; let touched = false;
    const put = v => { touched = true; input.value = Math.min(100, Math.max(0, v)); set(input.value); };
    const at = e => { const r = el.getBoundingClientRect(); put((e.clientX - r.left) / r.width * 100); };
    let held = false;
    el.addEventListener('pointerdown', e => { held = true; try { el.setPointerCapture(e.pointerId); } catch (x) {} at(e); });
    el.addEventListener('pointermove', e => { if (held) at(e); });
    ['pointerup', 'pointercancel'].forEach(n => el.addEventListener(n, () => { held = false; }));
    input.addEventListener('input', () => put(+input.value));
    input.addEventListener('keydown', e => { const d = { ArrowLeft: -4, ArrowDown: -4, ArrowRight: 4, ArrowUp: 4 }[e.key]; if (d) { e.preventDefault(); put(+input.value + d); } });
    if (calm || !('IntersectionObserver' in window)) return;
    const seen = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return; seen.disconnect(); let t0 = 0;
      const step = t => { if (touched) return; t0 = t0 || t; const k = Math.min(1, (t - t0) / 2600), v = 50 + 44 * Math.cos(k * Math.PI * 1.5) * (1 - k); input.value = v; set(v); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }, { threshold: .45 });
    seen.observe(el);
  });

  // Turntable: a 9 x 4 sheet with 36 views. Drag, swipe or use the arrow keys.
  document.querySelectorAll('.turn').forEach(el => {
    const img = el.querySelector('img'); let f = 0, drag = null, auto = 0;
    const show = n => {
      f = ((n % 36) + 36) % 36; const i = Math.floor(f);
      img.style.transform = `translate(${-(i % 9) / 9 * 100}%,${-Math.floor(i / 9) / 4 * 100}%)`;
      el.setAttribute('aria-valuenow', i * 10); el.setAttribute('aria-valuetext', i * 10 + '°');
    };
    const stop = () => cancelAnimationFrame(auto);
    el.addEventListener('pointerdown', e => { stop(); drag = { x: e.clientX, f }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (drag) show(drag.f - (e.clientX - drag.x) / 12); });
    ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, () => { drag = null; }));
    el.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); stop(); show(Math.floor(f) + d); } });
    show(0);
    if (!calm && 'IntersectionObserver' in window) {
      const turnObserver = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; turnObserver.disconnect();
        const t0 = performance.now(), step = t => { const k = Math.min(1, (t - t0) / 4800); show(36 * (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2)); if (k < 1) auto = requestAnimationFrame(step); };
        auto = requestAnimationFrame(step); }, { threshold: .5 });
      turnObserver.observe(el);
    }
  });

  // Numbers count up when they come into view. The final value is already in the HTML.
  const fmt = (el, v) => {
    const d = el.dataset, pre = d.pre || '', suf = d.suf || '';
    if (d.dec) { const [i, f] = v.toFixed(+d.dec).split('.'); el.innerHTML = `${pre}${i}.<span>${f}</span>${suf}`; }
    else el.innerHTML = `${pre}${Math.round(v)}${suf ? `<span>${suf}</span>` : ''}`;
  };
  const run = el => {
    const to = +el.dataset.to, t0 = performance.now(), dur = 1500;
    const step = t => { const k = Math.min(1, (t - t0) / dur); fmt(el, to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  if (!calm && 'IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { run(e.target); counterObserver.unobserve(e.target); }
    }), { threshold: .6 });
    document.querySelectorAll('[data-to]').forEach(el => counterObserver.observe(el));
  }
}
