/* Veblixa floating actions — shared, dependency-free UI helpers. */
(() => {
  "use strict";

  const nav = document.getElementById("navLinks");
  const menuButton = document.getElementById("menuToggle");

  // Close the mobile menu when the user taps outside it or presses Escape.
  if (nav && menuButton) {
    const closeMenu = () => {
      nav.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
    };
    document.addEventListener("click", (event) => {
      if (!nav.classList.contains("open")) return;
      if (!nav.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });
  }

  // One unobtrusive back-to-top action for long pages.
  let backToTop = document.getElementById("backToTop");
  if (!backToTop) {
    backToTop = document.createElement("button");
    backToTop.id = "backToTop";
    backToTop.type = "button";
    backToTop.className = "floating-action floating-action-top";
    backToTop.setAttribute("aria-label", "بازگشت به بالا");
    backToTop.title = "بازگشت به بالا";
    backToTop.textContent = "↑";
    document.body.appendChild(backToTop);
  }

  const updateBackToTop = () => {
    backToTop.classList.toggle("is-visible", window.scrollY > 420);
  };
  window.addEventListener("scroll", updateBackToTop, { passive: true });
  updateBackToTop();
  backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
})();
