(() => {
  const manifest = Array.isArray(window.CONSTITUTION_MANIFEST) ? window.CONSTITUTION_MANIFEST : [];
  const partsGrid = document.getElementById("partsGrid");
  const homeSummaryPill = document.getElementById("homeSummaryPill");
  const globalSearch = document.getElementById("globalSearch");
  const globalSearchResults = document.getElementById("globalSearchResults");
  const themeToggle = document.getElementById("themeToggle");

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const totalEntries = manifest.reduce((sum, p) => sum + p.count, 0);
  homeSummaryPill.textContent = `${manifest.length} Sections • ${totalEntries} Entries`;

  partsGrid.innerHTML = manifest.map(p => `
    <a class="part-card" href="${escapeHtml(p.href)}">
      <div class="part-card-top">
        <span class="part-card-num">${escapeHtml(p.partNumber)}</span>
        <span class="part-card-range">${escapeHtml(p.articlesRange)}</span>
      </div>
      <h2 class="part-card-title">${escapeHtml(p.partTitle)}</h2>
      ${p.subtitle ? `<p class="part-card-sub">${escapeHtml(p.subtitle)}</p>` : ""}
      <div class="part-card-foot">
        <span>${p.count} ${p.count === 1 ? "entry" : "articles"}</span>
        <span class="part-card-go">Open Part →</span>
      </div>
    </a>
  `).join("");

  function renderSearchResults() {
    const q = globalSearch.value.trim().toLowerCase();
    if (!q) {
      globalSearchResults.classList.add("hidden");
      globalSearchResults.innerHTML = "";
      return;
    }

    const matches = [];
    for (const p of manifest) {
      if (`${p.partNumber} ${p.partTitle}`.toLowerCase().includes(q)) {
        matches.push({
          title: `${p.partNumber}: ${p.partTitle}`,
          sub: `${p.articlesRange} (${p.count} entries)`,
          href: p.href
        });
      }
      for (const a of p.articles) {
        if (`${a.number} ${a.title}`.toLowerCase().includes(q)) {
          const hash = a.id === "preamble" ? "#preamble" : `#article-${a.id}`;
          matches.push({
            title: `${a.number} — ${a.title}`,
            sub: `${p.partNumber}: ${p.partTitle}`,
            href: `${p.href}${hash}`
          });
        }
        if (matches.length >= 25) break;
      }
      if (matches.length >= 25) break;
    }

    if (!matches.length) {
      globalSearchResults.innerHTML = `<div class="search-empty">No matching articles or parts found.</div>`;
    } else {
      globalSearchResults.innerHTML = matches.map(m => `
        <a class="search-result-item" href="${escapeHtml(m.href)}">
          <span class="sr-title">${escapeHtml(m.title)}</span>
          <span class="sr-sub">${escapeHtml(m.sub)}</span>
        </a>
      `).join("");
    }
    globalSearchResults.classList.remove("hidden");
  }

  globalSearch.addEventListener("input", renderSearchResults);
  document.addEventListener("click", e => {
    if (!e.target.closest(".home-search-wrap")) {
      globalSearchResults.classList.add("hidden");
    }
  });

  const savedTheme = localStorage.getItem("coi-theme");
  if (savedTheme) {
    document.documentElement.setAttribute("data-theme", savedTheme);
  }

  // Saved Articles (Bookmarks)
  const SAVED_KEY = "coi_saved_articles";
  const savedSection = document.getElementById("savedSection");

  function renderSavedSection() {
    let saved = [];
    try {
      const parsed = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
      if (Array.isArray(parsed)) saved = parsed;
    } catch {
      saved = [];
    }

    if (!saved.length) {
      savedSection.classList.add("hidden");
      savedSection.innerHTML = "";
      return;
    }

    savedSection.classList.remove("hidden");
    savedSection.innerHTML = `
      <div class="saved-header">
        <span class="saved-title">★ Saved Articles (${saved.length})</span>
        <button id="clearSavedBtn" class="saved-clear-btn">Clear all</button>
      </div>
      <div class="saved-grid">
        ${saved.map(item => `
          <div class="saved-chip">
            <a class="saved-chip-link" href="${escapeHtml(item.href)}">
              <span class="saved-chip-num">${escapeHtml(item.number)}</span>
              <span>${escapeHtml(item.title)}</span>
            </a>
            <button class="saved-remove-btn" data-remove-key="${escapeHtml(item.key)}" title="Remove bookmark" aria-label="Remove ${escapeHtml(item.number)}">×</button>
          </div>
        `).join("")}
      </div>
    `;

    savedSection.querySelectorAll(".saved-remove-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const next = saved.filter(s => s.key !== btn.dataset.removeKey);
        localStorage.setItem(SAVED_KEY, JSON.stringify(next));
        renderSavedSection();
      });
    });

    const clearBtn = document.getElementById("clearSavedBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        localStorage.removeItem(SAVED_KEY);
        renderSavedSection();
      });
    }
  }

  renderSavedSection();
  window.addEventListener("focus", renderSavedSection);
  window.addEventListener("storage", renderSavedSection);

  // PWA Service Worker & Install Prompt
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  let deferredInstallPrompt = null;
  const topbarRight = document.querySelector(".topbar-right");
  const installBtn = document.createElement("button");
  installBtn.className = "icon-btn";
  installBtn.textContent = "Install App";
  installBtn.title = "Install Constitution of India for offline reading";
  installBtn.style.display = "none";
  if (topbarRight) {
    topbarRight.insertBefore(installBtn, themeToggle);
  }

  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    deferredInstallPrompt = e;
    installBtn.style.display = "inline-flex";
  });

  installBtn.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    installBtn.style.display = "none";
  });
  themeToggle.addEventListener("click", () => {
    const root = document.documentElement;
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem("coi-theme", next);
  });

  // Footer & Visit Counter
  const footer = document.createElement("footer");
  footer.className = "site-footer";
  footer.innerHTML = `
    <span class="footer-credit">Site designed by <a href="https://its-sandy-war.github.io/sandeep-portfolio/" target="_blank" rel="noopener noreferrer">Sandeep Ahirwar</a></span>
    <span class="visit-counter" title="Total site visits">👁 Visits: <strong id="visitCountValue">----</strong></span>
  `;
  document.querySelector(".home-main").appendChild(footer);

  const countEl = document.getElementById("visitCountValue");
  const SESSION_FLAG = "coi_site_visited";
  const LOCAL_FALLBACK_KEY = "coi_local_visits";
  const alreadyCounted = sessionStorage.getItem(SESSION_FLAG) === "1";
  const endpoint = alreadyCounted
    ? "https://abacus.jasoncameron.dev/get/its-sandy-war-constitution-of-india/visits"
    : "https://abacus.jasoncameron.dev/hit/its-sandy-war-constitution-of-india/visits";

  fetch(endpoint)
    .then(res => (res.ok ? res.json() : null))
    .then(data => {
      if (data && typeof data.value === "number") {
        countEl.textContent = String(data.value).padStart(4, "0");
        if (!alreadyCounted) sessionStorage.setItem(SESSION_FLAG, "1");
      } else {
        throw new Error("No count");
      }
    })
    .catch(() => {
      let localCount = Number(localStorage.getItem(LOCAL_FALLBACK_KEY) || "0");
      if (!alreadyCounted) {
        localCount += 1;
        localStorage.setItem(LOCAL_FALLBACK_KEY, String(localCount));
        sessionStorage.setItem(SESSION_FLAG, "1");
      }
      countEl.textContent = String(Math.max(1, localCount)).padStart(4, "0");
    });
})();
