/* Mandi Waze — Shared Multi-Page Header, Nav, Disclaimer & Footer (Day 02) */

(function () {
  const NAV_ITEMS = [
    { id: "home", href: "/", label: "Home", icon: "🌾" },
    { id: "calculator", href: "/calculator", label: "Calculator", icon: "🧮" },
    { id: "alerts", href: "/alerts", label: "Alerts", icon: "⚡" },
    { id: "insights", href: "/insights", label: "Why Unique", icon: "✨" },
    { id: "roadmap", href: "/roadmap", label: "Future Scope", icon: "🚀" },
    { id: "account", href: "/account", label: "Account", icon: "👤" },
  ];

  const MOBILE_ITEMS = NAV_ITEMS.slice(0, 5); // Account is reachable from top pill

  const DISCLAIMER_TEXT = {
    en: "<strong>Historical Demo Data (Agmarknet 2008–Jun 2017):</strong> 12 Maharashtra soybean mandis — not live prices &amp; not a profit guarantee.",
    mr: "<strong>ऐतिहासिक डेमो डेटा (अॅगमार्कनेट २००८–जून २०१७):</strong> १२ महाराष्ट्र सोयाबीन मंडई — हे थेट (live) भाव नाहीत व नफ्याची हमी देत नाहीत.",
    hi: "<strong>ऐतिहासिक डेमो डेटा (एगमार्कनेट 2008–जून 2017):</strong> 12 महाराष्ट्र सोयाबीन मंडियां — ये लाइव भाव नहीं हैं और लाभ की गारंटी नहीं देते।",
  };

  function getLang() {
    return localStorage.getItem("mw_lang") || "en";
  }

  function setLang(lang) {
    localStorage.setItem("mw_lang", lang);
    document.querySelectorAll(".mw-lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === lang);
    });
    const el = document.getElementById("mw-disclaimer-text");
    if (el) el.innerHTML = DISCLAIMER_TEXT[lang] || DISCLAIMER_TEXT.en;
    window.dispatchEvent(new CustomEvent("mw:langchange", { detail: { lang } }));
  }

  function renderLayout() {
    const activePage = document.body.dataset.page || "home";
    const lang = getLang();

    const headerMount = document.getElementById("mw-header-mount");
    if (headerMount) {
      const navLinks = NAV_ITEMS.map(
        (item) =>
          `<a href="${item.href}" class="${item.id === activePage ? "active" : ""}">${item.icon} ${item.label}</a>`
      ).join("");

      headerMount.innerHTML = `
        <header class="mw-header">
          <div class="container">
            <div class="mw-header-inner">
              <a class="mw-brand" href="/">
                <div class="mw-logo">MW</div>
                <div>
                  <div class="mw-brand-title">MANDI WAZE</div>
                  <div class="mw-brand-sub">Net Returns with Honest Uncertainty</div>
                </div>
              </a>
              <nav class="mw-nav" aria-label="Main navigation">${navLinks}</nav>
              <div class="mw-header-tools">
                <div class="mw-lang-group" role="group" aria-label="Language">
                  <button class="mw-lang-btn ${lang === "en" ? "active" : ""}" data-lang="en">EN</button>
                  <button class="mw-lang-btn ${lang === "mr" ? "active" : ""}" data-lang="mr">मराठी</button>
                  <button class="mw-lang-btn ${lang === "hi" ? "active" : ""}" data-lang="hi">हिंदी</button>
                </div>
                <a class="mw-session-pill" href="/account" id="mw-session-pill">👤 Guest</a>
              </div>
            </div>
          </div>
          <div class="mw-disclaimer">
            <div class="container mw-disclaimer-inner">
              <span id="mw-disclaimer-text">${DISCLAIMER_TEXT[lang] || DISCLAIMER_TEXT.en}</span>
              <span class="mono" style="opacity:0.8;">PICT TechFiesta'27 · AG-05 · DMAG476_Mellow</span>
            </div>
          </div>
        </header>
      `;

      headerMount.querySelectorAll(".mw-lang-btn").forEach((btn) => {
        btn.addEventListener("click", () => setLang(btn.dataset.lang));
      });
    }

    const footerMount = document.getElementById("mw-footer-mount");
    if (footerMount) {
      const mobileLinks = MOBILE_ITEMS.map(
        (item) =>
          `<a href="${item.href}" class="${item.id === activePage ? "active" : ""}"><span>${item.icon}</span><span>${item.label}</span></a>`
      ).join("");

      footerMount.innerHTML = `
        <footer class="mw-footer">
          <div class="container mw-footer-inner">
            <span><strong>Mandi Waze</strong> · Team DMAG476_Mellow · Problem Statement AG-05</span>
            <span>Historical Demo Data (2008–Jun 2017) · HTML, CSS, JS, FastAPI &amp; Supabase</span>
          </div>
        </footer>
        <nav class="mw-mobile-nav" aria-label="Mobile navigation">${mobileLinks}</nav>
      `;
    }
  }

  async function probeBackendStatus() {
    const statusEl = document.getElementById("mw-backend-status");
    const sbEl = document.getElementById("mw-supabase-status");
    if (!statusEl && !sbEl) return;

    try {
      const res = await fetch("/api/health");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const health = await res.json();
      if (statusEl) {
        statusEl.textContent = `FastAPI OK · v${health.version} (${health.data_mode})`;
        statusEl.className = "badge badge-green";
      }
      if (sbEl) {
        sbEl.textContent = health.supabase.configured
          ? "Supabase connected"
          : "Supabase: local guest fallback";
        sbEl.className = health.supabase.configured ? "badge badge-green" : "badge badge-amber";
      }
    } catch {
      if (statusEl) {
        statusEl.textContent = "Backend unreachable";
        statusEl.className = "badge badge-terra";
      }
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderLayout();
    if (window.loadMandiWazeConfig) window.loadMandiWazeConfig();
    probeBackendStatus();
  });
})();
