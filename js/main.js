/* =========================================================
   Ascend Real Estate — interactions & scroll choreography
   Uses GSAP + ScrollTrigger + Lenis (loaded from CDN).
   Everything degrades gracefully: if the libraries fail to
   load or the user prefers reduced motion, content stays
   fully visible and usable.
   ========================================================= */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  const animate = hasGsap && !reduceMotion;

  const header = document.getElementById("header");
  const burger = document.getElementById("burger");
  const menu = document.getElementById("menu");
  let lenis = null;

  /* ---------- Split statement text into words ---------- */
  document.querySelectorAll(".reveal-words").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    words.forEach((word, i) => {
      const span = document.createElement("span");
      span.className = "w";
      span.textContent = word;
      el.appendChild(span);
      if (i < words.length - 1) el.appendChild(document.createTextNode(" "));
    });
    if (!animate) el.querySelectorAll(".w").forEach((w) => (w.style.opacity = 1));
  });

  /* ---------- Mobile menu ---------- */
  const setMenu = (open) => {
    document.body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.setAttribute("aria-hidden", String(!open));
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  burger.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMenu(false);
  });

  /* ---------- Navbar: highlight pill glides to the hovered link ---------- */
  const navEl = document.querySelector(".nav");
  const glider = document.querySelector(".nav__glider");
  if (navEl && glider) {
    navEl.querySelectorAll("a").forEach((a) => {
      const moveTo = () => {
        glider.style.width = a.offsetWidth + "px";
        glider.style.transform = `translateX(${a.offsetLeft}px)`;
        glider.style.opacity = "1";
      };
      a.addEventListener("mouseenter", moveTo);
      a.addEventListener("focus", moveTo);
    });
    navEl.addEventListener("mouseleave", () => (glider.style.opacity = "0"));
  }

  /* ---------- Reviews slider ---------- */
  const slider = document.getElementById("reviews");
  if (slider) {
    const slides = [...slider.querySelectorAll(".review")];
    const indexEl = document.getElementById("reviewIndex");
    let current = 0;
    let timer;
    const show = (i) => {
      current = (i + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle("is-active", k === current));
      indexEl.textContent = String(current + 1).padStart(2, "0");
    };
    const autoplay = () => {
      clearInterval(timer);
      if (!reduceMotion) timer = setInterval(() => show(current + 1), 7000);
    };
    slider.querySelectorAll("[data-dir]").forEach((btn) =>
      btn.addEventListener("click", () => {
        show(current + Number(btn.dataset.dir));
        autoplay();
      })
    );
    autoplay();
  }

  /* ---------- Header: scrolled state + hide on scroll down ---------- */
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 40);
    const goingDown = y > lastY;
    if (!document.body.classList.contains("menu-open")) {
      header.classList.toggle("is-hidden", goingDown && y > 400);
    }
    lastY = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Smooth in-page links ---------- */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id === "#") {
        e.preventDefault();
        return;
      }
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      setMenu(false);
      if (lenis) lenis.scrollTo(target, { duration: 1.6 });
      else target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    });
  });

  /* ---------- Contact panels: open one after another every 3 s;
     hovering / focusing a panel takes over and pauses the rotation ---------- */
  const cpanels = [...document.querySelectorAll(".cpanel")];
  if (cpanels.length) {
    const panelsWrap = cpanels[0].parentElement;
    let current = Math.max(0, cpanels.findIndex((p) => p.classList.contains("is-open")));
    let timer = null;
    let inView = false;
    let held = false;
    const openAt = (i) => {
      current = (i + cpanels.length) % cpanels.length;
      cpanels.forEach((p, k) => p.classList.toggle("is-open", k === current));
    };
    const stop = () => { clearInterval(timer); timer = null; };
    const start = () => {
      stop();
      if (inView && !held && !document.hidden) timer = setInterval(() => openAt(current + 1), 3000);
    };
    // touch: first tap opens a closed panel, a tap on the open one follows its link;
    // the rotation picks up again a few seconds after the last tap
    let lastTouch = 0;
    let wasOpen = true;
    let resumeT = null;
    cpanels.forEach((panel, i) => {
      panel.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse") return;
        lastTouch = Date.now();
        wasOpen = panel.classList.contains("is-open");
        held = true;
        stop();
        clearTimeout(resumeT);
        resumeT = setTimeout(() => { held = false; start(); }, 6000);
      });
      panel.addEventListener("click", (e) => {
        if (Date.now() - lastTouch < 1000 && !wasOpen) { e.preventDefault(); openAt(i); }
      });
      panel.addEventListener("mouseenter", () => {
        if (Date.now() - lastTouch < 1000) return; // emulated mouse event after a tap
        held = true; stop(); openAt(i);
      });
      panel.addEventListener("focus", () => {
        if (Date.now() - lastTouch < 1000) return;
        held = true; stop(); openAt(i);
      });
    });
    panelsWrap.addEventListener("mouseleave", () => { held = false; start(); });
    panelsWrap.addEventListener("focusout", (e) => {
      if (!panelsWrap.contains(e.relatedTarget)) { held = false; start(); }
    });
    // only rotate while the section is on screen and the tab is visible
    new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; start(); }, { threshold: 0.35 }).observe(panelsWrap);
    document.addEventListener("visibilitychange", start);
  }

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (!animate) {
    document.documentElement.classList.add("no-motion");
    return;
  }

  /* ---------- Split headings into masked words (for line-by-line reveals) ---------- */
  const splitTargets =
    ".wwb__head h2";
  const splitWords = (el) => {
    [...el.childNodes].forEach((node) => {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(" "));
            return;
          }
          const wm = document.createElement("span");
          const wi = document.createElement("span");
          wm.className = "wm";
          wi.className = "wi";
          wi.textContent = part;
          wm.appendChild(wi);
          frag.appendChild(wm);
        });
        node.replaceWith(frag);
      } else if (node.nodeType === 1 && node.tagName !== "BR") {
        splitWords(node);
      }
    });
  };
  const splitEls = gsap.utils.toArray(splitTargets);
  splitEls.forEach(splitWords);

  /* =========================================================
     GSAP from here on
     ========================================================= */
  gsap.registerPlugin(ScrollTrigger);

  if (typeof window.Lenis !== "undefined") {
    // Same silky glide everywhere: wheel/trackpad on desktop, and on phones the finger
    // drag is followed 1:1 then released into a soft, iPhone-style momentum coast.
    // Running touch through Lenis also keeps the pinned scenes perfectly in sync.
    lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.9,
      syncTouch: true,
      syncTouchLerp: 0.07,
      touchInertiaMultiplier: 30,
      touchMultiplier: 1,
    });
    // phones: the address bar showing/hiding must not re-measure and jump the pinned sections
    ScrollTrigger.config({ ignoreMobileResize: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- Hero: intro on load ---------- */
  const building = document.querySelector(".hero__building");
  gsap.set(building, { xPercent: -50, x: 0 });

  const intro = gsap.timeline({ defaults: { ease: "expo.out" } });
  intro
    .from(".hero__sky", { scale: 1.12, duration: 2.4, ease: "power3.out" }, 0)
    .from(".hero__wisps", { opacity: 0, y: 30, duration: 2.4, ease: "power3.out" }, 0.2)
    .from(".hero__title .line > span", { yPercent: 115, duration: 1.5, stagger: 0.1 }, 0.15)
    .from(".hero__sub, .hero__cta", { y: 24, opacity: 0, duration: 1.3, stagger: 0.1 }, 0.5)
    .from(".hero__building img", { yPercent: 14, opacity: 0, duration: 2, ease: "power3.out" }, 0.2)
    .from(".header > *", { y: -24, opacity: 0, duration: 1.2, stagger: 0.08, clearProps: "transform,opacity" }, 0.6);

  /* ---------- Hero: scroll journey ----------
     Headline drifts away → building rises into the clouds →
     photo-filled wordmark emerges → clouds swallow the scene → white */
  const heroTl = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: ".hero",
      start: "top top",
      end: "+=230%",
      scrub: 1,
      pin: true,
      anticipatePin: 1,
    },
  });
  heroTl
    .to(".hero__content", { yPercent: -60, opacity: 0, filter: "blur(10px)", duration: 3 }, 0)
    .to(".hero__sky", { scale: 1.18, yPercent: -4, duration: 10 }, 0)
    .to(".hero__wisps", { yPercent: -14, opacity: 0.4, duration: 8 }, 0)
    .to(building, { scale: 1.4, yPercent: -14, duration: 6 }, 0)
    // Cloud bank grows from its (off-screen) bottom edge, so it rises without ever exposing a gap
    .to(".hero__clouds--front", { scaleY: 1.5, duration: 6 }, 0)
    .fromTo(".hero__brand", { opacity: 0, scale: 0.78, yPercent: 8 }, { opacity: 1, scale: 1, yPercent: 0, duration: 3, ease: "power2.out" }, 3)
    .to(building, { opacity: 0, duration: 2.5 }, 4)
    .to(".hero__brand", { yPercent: -10, scale: 1.04, duration: 3 }, 7)
    .to(".hero__clouds--front", { scaleY: 3.2, duration: 3.5 }, 6.5)
    .to(".hero__veil", { opacity: 1, duration: 2 }, 8);

  /* =========================================================
     BUILD STORY — plan → foundations → structure → finish → living
     ========================================================= */
  const build = document.querySelector(".build");
  if (build) {
    const scenes = gsap.utils.toArray(".build__scene");
    const chaps = gsap.utils.toArray(".bchap");
    const n = scenes.length;
    gsap.set(scenes.slice(1), { autoAlpha: 0 });
    gsap.set(chaps.slice(1), { autoAlpha: 0, y: 40 });

    // first chapter rises in as the section arrives
    gsap.from(chaps[0].children, {
      y: 40,
      opacity: 0,
      stagger: 0.08,
      duration: 1.2,
      ease: "expo.out",
      scrollTrigger: { trigger: build, start: "top 60%" },
    });

    const buildTl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: build,
        start: "top top",
        end: "+=" + n * 100 + "%",
        scrub: 1,
        pin: true,
        anticipatePin: 1,
      },
    });
    scenes.forEach((scene, i) => {
      // each stage settles slowly while it is on screen
      buildTl.fromTo(scene.querySelector("img"), { scale: 1.14 }, { scale: 1, duration: 1 }, i);
      if (i > 0) {
        buildTl
          .to(scenes[i], { autoAlpha: 1, duration: 0.3, ease: "power1.inOut" }, i - 0.15)
          .to(chaps[i - 1], { autoAlpha: 0, y: -40, duration: 0.2, ease: "power2.in" }, i - 0.25)
          .to(chaps[i], { autoAlpha: 1, y: 0, duration: 0.25, ease: "power2.out" }, i - 0.02);
      }
    });
  }

  /* =========================================================
     HOME — the photo shows only through the word, then opens up
     ========================================================= */
  if (document.querySelector(".homeword")) {
    gsap
      .timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: ".homeword", start: "top top", end: "+=160%", scrub: 1, pin: true, anticipatePin: 1 },
      })
      .fromTo(".homeword__mask span", { scale: 0.75, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, ease: "power2.out" }, 0)
      .fromTo(".homeword__img", { scale: 1.3 }, { scale: 1, duration: 1 }, 0)
      .to(".homeword__mask", { scale: 3.2, opacity: 0, duration: 0.45, ease: "power2.in" }, 0.35)
      .to(".homeword__shade", { opacity: 1, duration: 0.3 }, 0.6)
      .fromTo(".homeword__copy > *", { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.25, ease: "power2.out" }, 0.7)
      .to({}, { duration: 0.15 });
  }

  /* =========================================================
     ABOUT — the blueprint plots itself, the real home fills in,
     then annotated stats attach to the house
     ========================================================= */
  const about = document.querySelector(".about");
  if (about) {
    const chapters = gsap.utils.toArray(".chapter");
    const steps = gsap.utils.toArray(".about__steps span");
    const counters = gsap.utils.toArray(".callout__box b[data-count]");
    const fmt = (el, v) => {
      const d = +el.dataset.decimals || 0;
      el.textContent = (el.dataset.prefix || "") + v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d }) + (el.dataset.suffix || "");
    };
    counters.forEach((el) => fmt(el, 0));

    // Arrival: grid and first chapter rise in as the section scrolls up
    gsap
      .timeline({ scrollTrigger: { trigger: about, start: "top 85%", end: "top top", scrub: true } })
      .from(".about__grid", { opacity: 0, scale: 1.08, ease: "none" }, 0)
      .from(".about__label, .chapter:first-child > *", { y: 50, opacity: 0, stagger: 0.08, ease: "power2.out" }, 0.2);

    const total = 4.2;
    const aboutTl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: about,
        start: "top top",
        end: "+=360%",
        scrub: 1,
        pin: true,
        anticipatePin: 1,
        onUpdate: (self) => {
          const t = self.progress * total;
          const idx = t < 1.4 ? 0 : t < 2.75 ? 1 : 2;
          steps.forEach((s, i) => s.classList.toggle("is-active", i === idx));
        },
      },
    });

    // 1 · the sheet frame and dimension lines draw, then the plotter traces the house
    aboutTl
      .to(".about__frame rect", { strokeDashoffset: 0, duration: 0.8, ease: "power1.inOut" }, 0)
      .from(".dim--h", { scaleX: 0, duration: 0.6, ease: "power2.out" }, 0.15)
      .from(".dim--v", { scaleY: 0, duration: 0.6, ease: "power2.out" }, 0.25)
      .from(".dim em", { opacity: 0, duration: 0.3 }, 0.6)
      .to(".about__scan", { opacity: 1, duration: 0.05 }, 0.1)
      .fromTo(".about__scan", { left: "0%" }, { left: "100%", duration: 1.1 }, 0.1)
      .fromTo(".about__lines", { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1 }, 0.1)
      .to(".about__scan", { opacity: 0, duration: 0.1 }, 1.15);

    // 2 · chapter two; the real photograph fills the drawing from the ground up
    aboutTl
      .to(chapters[0], { autoAlpha: 0, y: -40, duration: 0.3, ease: "power2.in" }, 1.3)
      .fromTo(chapters[1], { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" }, 1.5)
      .fromTo(".about__photo", { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1, ease: "power2.inOut" }, 1.5)
      .to(".about__lines", { opacity: 0.22, duration: 1 }, 1.5);

    // 3 · chapter three; callouts pin themselves to the house and count up
    aboutTl
      .to(chapters[1], { autoAlpha: 0, y: -40, duration: 0.3, ease: "power2.in" }, 2.65)
      .fromTo(chapters[2], { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" }, 2.85)
      .to(".about__lines", { opacity: 0.08, duration: 0.6 }, 2.8);

    gsap.utils.toArray(".callout").forEach((c, i) => {
      const at = 2.85 + i * 0.22;
      const num = c.querySelector("b[data-count]");
      aboutTl
        .fromTo(c.querySelector("i"), { scale: 0 }, { scale: 1, duration: 0.15, ease: "back.out(3)" }, at)
        .fromTo(c.querySelector(".callout__line"), { scaleX: 0 }, { scaleX: 1, duration: 0.15, ease: "power2.out" }, at + 0.08)
        .fromTo(c.querySelector(".callout__box"), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.2, ease: "power2.out" }, at + 0.16);
      if (num) {
        const o = { v: 0 };
        aboutTl.to(o, { v: +num.dataset.count, duration: 0.45, ease: "power1.out", onUpdate: () => fmt(num, o.v) }, at + 0.16);
      }
    });
    aboutTl.to({}, { duration: total - aboutTl.duration() > 0 ? total - aboutTl.duration() : 0.1 });
  }

  /* ---------- Word-by-word statement reveals ---------- */
  document.querySelectorAll(".reveal-words").forEach((el) => {
    gsap.to(el.querySelectorAll(".w"), {
      opacity: 1,
      ease: "none",
      stagger: 0.1,
      scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 50%", scrub: true },
    });
  });

  /* =========================================================
     WHAT WE BUILD — 3D coverflow driven by scroll
     ========================================================= */
  const wwb = document.querySelector(".wwb");
  if (wwb) {
    const wcards = gsap.utils.toArray(".wcard");
    const backs = gsap.utils.toArray(".wwb__backdrop img");
    const segs = gsap.utils.toArray(".wwb__progress i");
    const cur = wwb.querySelector(".wwb__cur");
    const total = wcards.length;
    const flow = { a: 0 };
    gsap.set(wcards, { xPercent: -50, yPercent: -50 });
    const placeFlow = () => {
      const W = window.innerWidth;
      const gap = W <= 760 ? W * 0.5 : Math.min(W * 0.24, 380);
      wcards.forEach((c, i) => {
        const d = i - flow.a;
        const ad = Math.abs(d);
        gsap.set(c, {
          x: d * gap,
          z: -ad * 180,
          rotationY: gsap.utils.clamp(-62, 62, -d * 52),
          scale: 1 - Math.min(ad, 2) * 0.08,
          autoAlpha: ad > 2.4 ? 0 : 1 - Math.min(ad, 2) * 0.3,
          zIndex: 50 - Math.round(ad * 10),
          filter: `brightness(${1 - Math.min(ad, 1.5) * 0.35})`,
        });
      });
      backs.forEach((b, i) => gsap.set(b, { opacity: Math.max(0, 1 - Math.abs(i - flow.a)) }));
      segs.forEach((s, i) => s.style.setProperty("--p", gsap.utils.clamp(0, 1, flow.a - i + 1)));
      if (cur) cur.textContent = String(Math.round(flow.a) + 1).padStart(2, "0");
    };
    gsap
      .timeline({
        onUpdate: placeFlow,
        scrollTrigger: { trigger: wwb, start: "top top", end: "+=" + total * 70 + "%", scrub: 1, pin: true, anticipatePin: 1 },
      })
      .fromTo(flow, { a: 0 }, { a: total - 1, ease: "none", duration: 1 });
    placeFlow();
    window.addEventListener("resize", placeFlow);
    gsap.from(".wwb__head > *", {
      y: 30,
      opacity: 0,
      stagger: 0.08,
      duration: 1.1,
      ease: "expo.out",
      scrollTrigger: { trigger: wwb, start: "top 60%" },
    });
  }

  /* =========================================================
     CONTACT + FOOTER
     ========================================================= */
  if (document.querySelector(".cta5")) {
    gsap.from(".cta5__head > *", {
      y: 40,
      opacity: 0,
      stagger: 0.1,
      duration: 1.2,
      ease: "expo.out",
      scrollTrigger: { trigger: ".cta5", start: "top 70%" },
    });
    gsap.from(".cpanel", {
      y: 90,
      opacity: 0,
      stagger: 0.12,
      duration: 1.4,
      ease: "expo.out",
      scrollTrigger: { trigger: ".cta5__panels", start: "top 85%" },
    });
  }
  if (document.querySelector(".foot3")) {
    /* statement: lines rise from behind their masks, slightly tilted, then settle */
    gsap.from(".foot3__statement .ln__in", {
      yPercent: 115,
      rotate: 4,
      duration: 1.5,
      stagger: 0.14,
      ease: "expo.out",
      scrollTrigger: { trigger: ".foot3__statement", start: "top 85%" },
    });
    gsap.from(".foot3__cols > *", {
      y: 36,
      opacity: 0,
      stagger: 0.08,
      duration: 1.2,
      ease: "expo.out",
      scrollTrigger: { trigger: ".foot3", start: "top 75%" },
    });
    /* wordmark: letters rise out of a blur one after another, tied to the scroll */
    gsap.fromTo(
      ".foot3__mark span",
      { yPercent: 70, scaleY: 1.25, opacity: 0, filter: "blur(18px)" },
      {
        yPercent: 0,
        scaleY: 1,
        opacity: 1,
        filter: "blur(0px)",
        ease: "power3.out",
        stagger: 0.12,
        scrollTrigger: { trigger: ".foot3__mark", start: "top bottom", end: "bottom bottom", scrub: 1 },
      }
    );
  }

  /* ---------- Generic fade-ups ---------- */
  const fadeUps = [
    ".rewired__intro .btn",
    ".rewired__steps > .label",
    ".careers__head .label",
    ".careers__copy",
    ".reviews__slider",
    ".help__head .label",
    ".help__row",
    ".support__intro",
    ".blog__intro",
    ".post__meta",
    ".post p",
    ".post__more",
    ".footer__top > *",
    ".footer__info > div",
  ];
  gsap.utils.toArray(fadeUps.join(",")).forEach((el) => {
    gsap.from(el, {
      y: 50,
      opacity: 0,
      duration: 1.3,
      ease: "expo.out",
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
    });
  });

  /* ---------- Headings rise word by word out of masks ---------- */
  splitEls.forEach((el) => {
    gsap.from(el.querySelectorAll(".wi"), {
      yPercent: 115,
      duration: 1.25,
      ease: "expo.out",
      stagger: 0.045,
      scrollTrigger: { trigger: el, start: "top 88%", once: true },
    });
  });

  /* ---------- Images wipe in from the bottom ---------- */
  gsap.utils.toArray(".reviews__img, .post__img, .card, .careers__img").forEach((el) => {
    const img = el.querySelector("img");
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 88%", once: true } });
    tl.fromTo(
      el,
      { clipPath: "inset(100% 0% 0% 0%)" },
      { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "expo.inOut", clearProps: "clipPath" }
    );
    // careers images already have a scroll parallax on their transform, so skip the zoom there
    if (img && !el.classList.contains("careers__img")) {
      tl.from(img, { scale: 1.3, duration: 1.8, ease: "expo.out", clearProps: "transform" }, 0.1);
    }
  });

  /* ---------- Footer wordmark: letters rise in sequence ---------- */
  const footerWord = document.querySelector(".footer__mark");
  if (footerWord) {
    footerWord.innerHTML = [...footerWord.textContent.trim()]
      .map((ch) => `<span style="display:inline-block">${ch}</span>`)
      .join("");
    gsap.from(footerWord.children, {
      yPercent: 100,
      opacity: 0,
      duration: 1.4,
      ease: "expo.out",
      stagger: 0.07,
      scrollTrigger: { trigger: ".footer__mark", start: "top 95%", once: true },
    });
  }

  /* ---------- Header colour over dark sections (created after pins so positions include pin spacing) ---------- */
  const darkSections = gsap.utils.toArray('[data-theme="dark"]');
  const headerTriggers = darkSections.map((sec) =>
    ScrollTrigger.create({
      trigger: sec,
      start: "top 36px",
      end: "bottom 36px",
      onToggle: () => header.classList.toggle("is-dark", headerTriggers.some((t) => t.isActive)),
    })
  );

  /* ---------- Film grain over the cinematic sections ---------- */
  ScrollTrigger.create({
    trigger: ".build",
    start: "top 60%",
    onEnter: () => document.body.classList.add("is-cinematic"),
    onLeaveBack: () => document.body.classList.remove("is-cinematic"),
  });

  /* ---------- Recalculate once images have loaded ---------- */
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
