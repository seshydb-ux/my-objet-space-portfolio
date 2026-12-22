(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function setupGallery() {
    for (const list of document.querySelectorAll("[data-demo-tabs]")) {
      const tabs = Array.from(list.querySelectorAll('[role="tab"]'))
        .map(button => ({
          button,
          panel: document.getElementById(button.getAttribute("aria-controls")),
        }))
        .filter(({ panel }) => panel?.getAttribute("role") === "tabpanel");

      function show(index, focus = false) {
        tabs.forEach(({ button, panel }, current) => {
          const selected = current === index;
          button.setAttribute("aria-selected", String(selected));
          button.tabIndex = selected ? 0 : -1;
          panel.hidden = !selected;
        });
        if (focus) tabs[index].button.focus();
      }

      tabs.forEach(({ button }, index) => {
        button.addEventListener("click", () => show(index));
        button.addEventListener("keydown", event => {
          const next = {
            ArrowLeft: (index - 1 + tabs.length) % tabs.length,
            ArrowRight: (index + 1) % tabs.length,
            Home: 0,
            End: tabs.length - 1,
          }[event.key];

          if (typeof next !== "number") return;
          event.preventDefault();
          show(next, true);
        });
      });

      if (tabs.length) {
        const initial = tabs.findIndex(({ button }) => button.getAttribute("aria-selected") === "true");
        show(Math.max(0, initial));
      }
    }
  }

  function setupFunnel() {
    const stages = Array.from(document.querySelectorAll("[data-funnel-stage]"));
    const title = document.querySelector("[data-funnel-detail-title]");
    const copy = document.querySelector("[data-funnel-detail-copy]");
    if (!stages.length || !title || !copy) return;

    function show(stage) {
      for (const button of stages) {
        button.setAttribute("aria-pressed", String(button === stage));
      }
      title.textContent = stage.dataset.title ?? title.textContent;
      copy.textContent = stage.dataset.copy ?? copy.textContent;
    }

    for (const stage of stages) stage.addEventListener("click", () => show(stage));
    show(stages.find(stage => stage.getAttribute("aria-pressed") === "true") ?? stages[0]);
  }

  function setupReveals() {
    if (reducedMotion.matches || typeof IntersectionObserver !== "function") return;

    const targets = Array.from(document.querySelectorAll("[data-reveal]"));
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) reveal(entry.target);
      }
    }, { rootMargin: "0px 0px 6% 0px" });

    function reveal(target) {
      target.classList.add("is-visible");
      observer.unobserve(target);
    }

    for (const target of targets) {
      if (target.getBoundingClientRect().top < window.innerHeight) {
        reveal(target);
      } else {
        observer.observe(target);
        target.classList.add("reveal-ready");
        target.addEventListener("focusin", () => reveal(target), { once: true });
      }
    }

    const showAll = () => {
      targets.forEach(reveal);
      observer.disconnect();
    };
    reducedMotion.addEventListener("change", event => {
      if (event.matches) showAll();
    });
    window.addEventListener("beforeprint", showAll);
  }

  function setupPageFeedback() {
    const progress = document.querySelector(".site-progress");
    const hero = document.querySelector("[data-hero-motion]");
    const heroArea = hero?.closest("section") ?? hero?.parentElement;
    const desktopPointer = window.matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)");
    const sectionLinks = Array.from(document.querySelectorAll('a[data-section-link][href^="#"]'))
      .map(link => ({
        link,
        section: document.getElementById(link.getAttribute("href").slice(1)),
      }))
      .filter(({ section }) => section);

    let scheduled = false;
    let pointer = null;
    let activeSection = null;

    function draw() {
      scheduled = false;
      const viewport = window.innerHeight;
      const scrollable = document.documentElement.scrollHeight - viewport;
      const scroll = window.scrollY;
      const fraction = scrollable > 0 ? Math.min(1, Math.max(0, scroll / scrollable)) : 0;
      progress?.style.setProperty("--reading-progress", String(fraction));

      let current = null;
      let closest = -Infinity;
      for (const { section } of sectionLinks) {
        const top = section.getBoundingClientRect().top;
        if (top <= Math.min(220, viewport * 0.42) && top > closest) {
          closest = top;
          current = section;
        }
      }
      if (fraction >= 0.998 && sectionLinks.length) {
        current = sectionLinks[sectionLinks.length - 1].section;
      }
      if (current !== activeSection) {
        activeSection = current;
        for (const { link, section } of sectionLinks) {
          link.classList.toggle("is-active", section === current);
          if (section === current) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        }
      }

      if (!hero || !heroArea) return;
      let x = 0;
      let y = 0;
      if (desktopPointer.matches && !reducedMotion.matches) {
        const area = heroArea.getBoundingClientRect();
        y = Math.min(16, Math.max(0, -area.top * 0.04));
        if (pointer && area.width && area.height) {
          x = (Math.min(1, Math.max(0, (pointer.x - area.left) / area.width)) - 0.5) * 18;
          y += (Math.min(1, Math.max(0, (pointer.y - area.top) / area.height)) - 0.5) * 10;
        }
      }
      hero.style.setProperty("--motion-x", x.toFixed(2) + "px");
      hero.style.setProperty("--motion-y", y.toFixed(2) + "px");
    }

    function requestDraw() {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(draw);
    }

    heroArea?.addEventListener("pointermove", event => {
      if (!desktopPointer.matches || reducedMotion.matches || event.pointerType === "touch") return;
      pointer = { x: event.clientX, y: event.clientY };
      requestDraw();
    }, { passive: true });
    heroArea?.addEventListener("pointerleave", () => {
      pointer = null;
      requestDraw();
    });
    desktopPointer.addEventListener("change", requestDraw);
    reducedMotion.addEventListener("change", requestDraw);
    window.addEventListener("scroll", requestDraw, { passive: true });
    for (const event of ["resize", "hashchange", "load"]) {
      window.addEventListener(event, requestDraw);
    }
    requestDraw();
  }

  setupGallery();
  setupFunnel();
  setupReveals();
  setupPageFeedback();
})();

