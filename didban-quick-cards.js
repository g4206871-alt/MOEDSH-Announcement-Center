/* Didban Stage 1 — quick-card entrance and visible-card layout */
(() => {
  "use strict";
  const root = document.documentElement;
  const grid = document.getElementById("quickGrid");
  if (!grid) return;

  const cards = Array.from(grid.querySelectorAll(":scope > .quick-card"));
  const adminCard = document.getElementById("adminOpenCard");
  const isVisible = card =>
    !card.hidden &&
    !card.hasAttribute("hidden") &&
    !card.classList.contains("hidden") &&
    getComputedStyle(card).display !== "none";

  const syncVisibleLayout = () => {
    const visible = cards.filter(isVisible);
    cards.forEach(card => card.classList.remove("is-last-visible"));
    if (window.innerWidth > 600 && visible.length > 1 && visible.length % 2 === 1) {
      visible[visible.length - 1].classList.add("is-last-visible");
    }
    visible.forEach((card, index) => {
      card.style.setProperty("--quick-stagger", (index * 60) + "ms");
    });
    cards.filter(card => !isVisible(card)).forEach(card => {
      card.classList.remove("is-last-visible");
      card.style.removeProperty("--quick-stagger");
    });
    return visible;
  };

  const reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion || !("IntersectionObserver" in window)) {
    syncVisibleLayout();
    return;
  }

  let observer;
  try {
    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    const observeVisible = () => {
      const visible = syncVisibleLayout();
      visible.forEach(card => {
        card.classList.add("reveal");
        if (!card.classList.contains("in")) observer.observe(card);
      });
    };

    observeVisible();
    root.classList.add("js");

    if ("MutationObserver" in window) {
      const mutations = new MutationObserver(() => observeVisible());
      cards.forEach(card => mutations.observe(card, {
        attributes: true,
        attributeFilter: ["class", "hidden"]
      }));
    }

    window.addEventListener("resize", syncVisibleLayout, { passive: true });
  } catch (error) {
    root.classList.remove("js");
    cards.forEach(card => {
      card.classList.remove("reveal", "in", "is-last-visible");
      card.style.removeProperty("--quick-stagger");
    });
    console.warn("Didban quick-card animation fallback:", error);
  }
})();
