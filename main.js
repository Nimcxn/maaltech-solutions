/* =========================================================
   Mohamed Abdi — portfolio motion
   1. Smooth scroll (Lenis) wired to GSAP ScrollTrigger
   2. Cursor + cursor-circle reveals
   3. Scroll-lit words and rows
   4. Hero intro, menu highlight, progress bar
   5. Education slider, featured glow, lazy 3D globe
   ========================================================= */
(() => {
  const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  const finePointer = window.matchMedia(
    '(hover: hover) and (pointer: fine)',
  ).matches;
  const accent =
    getComputedStyle(document.documentElement)
      .getPropertyValue('--accent')
      .trim() || '#a78bfa';
  const lerp = (a, b, t) => a + (b - a) * t;

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- 1. Smooth scroll ---------- */
  let lenis = null;
  if (!reduceMotion && window.Lenis) {
    lenis = new Lenis({ duration: 1.2, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      lenis
        ? lenis.scrollTo(target, { offset: 0 })
        : target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  /* ---------- 2. Cursor + reveal circles ---------- */
  const cursor = document.querySelector('.cursor');
  const cursorLabel = document.querySelector('.cursor__label');
  const pointer = { x: innerWidth / 2, y: innerHeight / 2, seen: false };
  const smooth = { x: pointer.x, y: pointer.y };

  window.addEventListener(
    'pointermove',
    (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!pointer.seen) {
        pointer.seen = true;
        smooth.x = pointer.x;
        smooth.y = pointer.y;
      }
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => {
    pointer.seen = false;
  });

  // Cursor label ("View code", "Say hi") over elements with data-cursor
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest('[data-cursor]');
    if (el) {
      cursorLabel.textContent = el.dataset.cursor;
      cursor.classList.add('is-label');
    }
  });
  document.addEventListener('pointerout', (e) => {
    const el = e.target.closest('[data-cursor]');
    if (el && !el.contains(e.relatedTarget))
      cursor.classList.remove('is-label');
  });

  const masks = [...document.querySelectorAll('[data-mask]')].map((el) => ({
    el,
    r: 0,
    visible: false,
    t: Math.random() * 10,
  }));
  const maskIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      const m = masks.find((m) => m.el === en.target);
      if (m) m.visible = en.isIntersecting;
    });
  });
  masks.forEach((m) => maskIO.observe(m.el));

  const BLEED = 180;
  const radius = () => Math.max(80, Math.min(170, innerWidth * 0.1));

  function tick() {
    smooth.x = lerp(smooth.x, pointer.x, 0.16);
    smooth.y = lerp(smooth.y, pointer.y, 0.16);
    let anyOpen = false;
    const R = radius();

    masks.forEach((m) => {
      if (!m.visible) return;
      const b = m.el.getBoundingClientRect();
      let x, y, target;
      if (finePointer) {
        x = smooth.x - b.left;
        y = smooth.y - b.top;
        const inside =
          pointer.seen &&
          x > -R * 0.3 &&
          x < b.width + R * 0.3 &&
          y > -R * 0.3 &&
          y < b.height + R * 0.3;
        target = inside ? R : 0;
      } else {
        // Touch screens have no cursor: the circle drifts through the text by itself
        m.t += 0.008;
        x = b.width * (0.5 + 0.38 * Math.sin(m.t * 1.3));
        y = b.height * (0.5 + 0.35 * Math.sin(m.t * 2.1 + 1));
        target = R * 0.8;
      }
      if (reduceMotion) target = 0;
      m.r = lerp(m.r, target, 0.12);
      if (m.r > 20 && finePointer) anyOpen = true;
      // the top copy starts BLEED px above/left of the text box (see .mask__top in the CSS)
      m.el.style.setProperty('--x', (x + BLEED).toFixed(1) + 'px');
      m.el.style.setProperty('--y', (y + BLEED).toFixed(1) + 'px');
      m.el.style.setProperty('--r', m.r.toFixed(1) + 'px');
    });

    if (finePointer) {
      cursor.style.transform = `translate3d(${smooth.x}px, ${smooth.y}px, 0)`;
      cursor.classList.toggle(
        'is-hidden',
        !pointer.seen || (anyOpen && !cursor.classList.contains('is-label')),
      );
    }
  }
  gsap.ticker.add(tick);

  /* ---------- 3a. Scroll-lit words ---------- */
  function splitWords(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
          return;
        }
        const s = document.createElement('span');
        s.className = 'w';
        s.textContent = part;
        frag.appendChild(s);
      });
      node.parentNode.replaceChild(frag, node);
    });
    return [...root.querySelectorAll('.w')];
  }
  document.querySelectorAll('[data-scrub-words]').forEach((el) => {
    const words = splitWords(el);
    if (reduceMotion) {
      words.forEach((w) => w.classList.add('is-lit'));
      return;
    }
    ScrollTrigger.create({
      trigger: el,
      start: 'top 80%',
      end: 'bottom 40%',
      scrub: true,
      onUpdate: (self) => {
        const n = Math.round(self.progress * words.length);
        words.forEach((w, i) => w.classList.toggle('is-lit', i < n));
      },
    });
  });

  /* ---------- 3b. Rows fill left→right as they scroll in ---------- */
  document.querySelectorAll('[data-scrub-row]').forEach((row) => {
    if (reduceMotion) {
      row.style.setProperty('--p', '100%');
      return;
    }
    const state = { p: 0 };
    gsap.to(state, {
      p: 100,
      ease: 'none',
      scrollTrigger: {
        trigger: row,
        start: 'top 92%',
        end: 'top 45%',
        scrub: true,
      },
      onUpdate: () => row.style.setProperty('--p', state.p.toFixed(1) + '%'),
    });
  });

  /* ---------- 4. Hero intro, menu, progress ---------- */
  if (!reduceMotion) {
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.from('.hero .headline .line > span', {
      yPercent: 110,
      duration: 1.2,
      stagger: 0.08,
    })
      .from(
        '.hero__eyebrow, .hero__sub',
        { opacity: 0, y: 12, duration: 0.8, stagger: 0.1 },
        '-=.8',
      )
      .from(
        '.hero__photo',
        { opacity: 0, scale: 1.06, duration: 1.6, ease: 'power2.out' },
        0,
      )
      .from('.topbar', { opacity: 0, duration: 0.8 }, '-=.6');

    // Section headlines slide up as they arrive
    gsap.utils.toArray('.connect__big, .featured__title').forEach((el) => {
      gsap.from(el, {
        y: 60,
        opacity: 0,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 85%' },
      });
    });
  }

  const navLinks = document.querySelectorAll('[data-nav]');
  document.querySelectorAll('[data-section]').forEach((sec) => {
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: (self) => {
        if (!self.isActive) return;
        navLinks.forEach((a) =>
          a.classList.toggle(
            'is-active',
            a.dataset.nav === sec.dataset.section,
          ),
        );
      },
    });
  });

  const bar = document.querySelector('.scroll-progress span');
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      bar.style.transform = `scaleX(${self.progress})`;
    },
  });

  /* ---------- 5a. Education slider ---------- */
  const slides = document.querySelectorAll('.edu__slide');
  const dots = document.querySelectorAll('.edu__dots button');
  let current = 0,
    timer;
  const show = (i) => {
    current = i;
    slides.forEach((s, k) => s.classList.toggle('is-active', k === i));
    dots.forEach((d, k) => {
      d.classList.toggle('is-active', k === i);
      d.setAttribute('aria-selected', k === i);
    });
  };
  const autoplay = () => {
    clearInterval(timer);
    if (!reduceMotion)
      timer = setInterval(() => show((current + 1) % slides.length), 6000);
  };
  dots.forEach((d, i) =>
    d.addEventListener('click', () => {
      show(i);
      autoplay();
    }),
  );
  show(0);
  autoplay();

  /* ---------- 5b. Featured panel glow follows the cursor ---------- */
  const panel = document.querySelector('.featured__panel');
  const glow = document.querySelector('.featured__glow');
  if (panel && finePointer && !reduceMotion) {
    const gx = gsap.quickTo(glow, 'x', { duration: 0.8, ease: 'power3' });
    const gy = gsap.quickTo(glow, 'y', { duration: 0.8, ease: 'power3' });
    panel.addEventListener('pointermove', (e) => {
      const b = panel.getBoundingClientRect();
      gx(e.clientX - b.left - b.width / 2);
      gy(e.clientY - b.top - b.height / 2);
    });
    panel.addEventListener('pointerleave', () => {
      gx(0);
      gy(0);
    });
  }

  /* ---------- 5c. 3D globe: load Three.js only when the Work section gets close ---------- */
  const globeCanvas = document.querySelector('.globe');
  if (globeCanvas) {
    const io = new IntersectionObserver(
      ([en]) => {
        if (!en.isIntersecting) return;
        io.disconnect();
        const s = document.createElement('script');
        s.src = 'js/globe.min.js';
        s.onload = () => {
          try {
            window.Globe.initGlobe(globeCanvas, {
              accent,
              still: reduceMotion,
            });
          } catch (err) {
            globeCanvas.remove();
          }
        };
        document.body.appendChild(s);
      },
      { rootMargin: '600px 0px' },
    );
    io.observe(globeCanvas);
  }

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
/* ===== Contact form (Formspree) ===== */
document.querySelectorAll('.cform').forEach(function (form) {
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var btn = form.querySelector('.cform__btn');
    var ok = form.querySelector('.cform__ok');
    var err = form.querySelector('.cform__err');
    ok.hidden = true;
    err.hidden = true;
    btn.disabled = true;
    btn.textContent = 'Sending...';
    try {
      var res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error();
      form.reset();
      ok.hidden = false;
      setTimeout(function () {
        ok.hidden = true;
      }, 5000);
    } catch (_) {
      err.hidden = false;
    }
    btn.disabled = false;
    btn.textContent = 'Send message';
  });
});
