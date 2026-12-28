// Copy buttons, gentle opening of abstracts, and the menu's marker. The page works without this file.
(function enhance(doc, fx) {
  const win = doc.defaultView, undo = [];
  const on = (t, e, f, o) => { t.addEventListener(e, f, o); undo.push(() => t.removeEventListener(e, f, o)); };
  const still = () => win.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Copy buttons under "Cite"
  for (const box of doc.querySelectorAll('.cite')) {
    const pre = box.querySelector('pre');
    const add = (label, text) => {
      const b = doc.createElement('button');
      b.type = 'button'; b.className = 'copy'; b.textContent = label;
      b.onclick = async () => {
        try { await win.navigator.clipboard.writeText(text()); b.textContent = fx.words[2]; }
        catch { b.textContent = 'Select the text to copy it'; }
        setTimeout(() => { b.textContent = label; }, 1800);
      };
      pre.before(b);
    };
    add(fx.words[0], () => box.querySelector('.reference').textContent);
    add(fx.words[1], () => pre.textContent);
  }

  // Abstract and Cite unfold gently
  if (fx.open) for (const d of doc.querySelectorAll('.more details, .earlier')) {
    const top = d.querySelector('summary');
    let run = null, closing = false;
    on(top, 'click', (e) => {
      if (still() || !d.animate) return;
      e.preventDefault();
      const from = d.offsetHeight, open = !d.open || closing;
      if (run) run.cancel();
      for (const c of d.children) for (const a of c.getAnimations()) a.cancel();
      closing = !open; d.open = true;
      const to = open ? d.offsetHeight : top.offsetHeight;
      d.style.overflow = 'hidden';
      run = d.animate({ height: [`${from}px`, `${to}px`] }, { duration: 240, easing: 'ease' });
      for (const c of d.children) if (c !== top) c.animate({ opacity: open ? [0, 1] : [1, 0] }, { duration: 240, easing: 'ease', fill: open ? 'none' : 'forwards' });
      const mine = run;
      run.onfinish = () => { if (closing) { d.open = false; for (const c of d.children) for (const a of c.getAnimations()) a.cancel(); } d.style.overflow = ''; closing = false; if (run === mine) run = null; };
    });
  }

  // Folded entries are printed too
  const folded = [...doc.querySelectorAll('.earlier')];
  if (folded.length) {
    let shut = [];
    on(win, 'beforeprint', () => { shut = folded.filter((d) => !d.open); shut.forEach((d) => { d.open = true; }); });
    on(win, 'afterprint', () => shut.forEach((d) => { d.open = false; }));
  }

  // The menu marks the section being read
  const nav = doc.querySelector('nav');
  if (fx.menu && nav) {
    const links = [...nav.querySelectorAll('a')], parts = links.map((a) => doc.getElementById(a.getAttribute('href').slice(1)));
    let was = -2;
    const look = () => {
      const line = win.innerHeight * 0.35, end = win.scrollY > 0 && win.scrollY + win.innerHeight >= doc.documentElement.scrollHeight - 4;
      let now = -1;
      parts.forEach((p, i) => { if (p && p.getBoundingClientRect().top <= line) now = i; });
      if (end && parts.length && parts[parts.length - 1]) now = parts.length - 1;
      if (win.scrollY < 40) now = -1;
      if (now !== was) {
        links.forEach((a, i) => { if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
        if (nav.scrollWidth > nav.clientWidth) { const a = links[Math.max(0, now)]; nav.scrollTo({ left: a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2, behavior: still() ? 'auto' : 'smooth' }); }
        was = now;
      }
      if (nav.classList.contains('follow')) nav.classList.toggle('stuck', win.scrollY > 0 && nav.getBoundingClientRect().top <= 0);
    };
    let wait = 0;
    const soon = () => { if (!wait) wait = win.requestAnimationFrame(() => { wait = 0; look(); }); };
    on(win, 'scroll', soon, { passive: true }); on(win, 'resize', soon); look();
  }
  return () => undo.forEach((f) => f());
})(document, {"open":true,"menu":true,"words":["Copy reference","Copy BibTeX","Copied"]});
