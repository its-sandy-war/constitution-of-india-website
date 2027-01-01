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
