(() => {
  const items = Array.isArray(window.CONSTITUTION_AMENDMENTS) ? [...window.CONSTITUTION_AMENDMENTS] : [];
  const spineTimeline = document.getElementById("spineTimeline");
  const decadeBar = document.getElementById("decadeBar");
  const searchInput = document.getElementById("spineSearch");
  const sortToggle = document.getElementById("spineSortToggle");
  const themeToggle = document.getElementById("themeToggle");

  let newestFirst = false;

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function decadeOf(year) {
    return `${Math.floor(year / 10) * 10}s`;
  }

  function renderDecadeBar(list) {
    const decades = [...new Set(list.map(am => decadeOf(am.year)))];
    decadeBar.innerHTML = decades.map(dec => `
      <button class="decade-chip" data-decade="${escapeHtml(dec)}">${escapeHtml(dec)}</button>
    `).join("");

    decadeBar.querySelectorAll(".decade-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        const target = spineTimeline.querySelector(`[data-decade-anchor="${btn.dataset.decade}"]`);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    });
  }

  function renderSpine() {
    const q = searchInput.value.trim().toLowerCase();
    let filtered = items.filter(am => {
      if (!q) return true;
      const linksText = (am.links || []).map(l => l.label).join(" ");
      return `${am.number} ${am.date} ${am.category} ${am.summary} ${linksText}`.toLowerCase().includes(q);
    });

    if (newestFirst) filtered = [...filtered].reverse();

    renderDecadeBar(filtered);

    if (!filtered.length) {
      spineTimeline.innerHTML = `<div class="search-empty">No matching amendments found.</div>`;
      return;
    }

    const seenDecades = new Set();
    spineTimeline.innerHTML = `<div class="spine-axis" aria-hidden="true"></div>` + filtered.map((am, idx) => {
      const side = idx % 2 === 0 ? "left" : "right";
      const dec = decadeOf(am.year);
      let anchorAttr = "";
      if (!seenDecades.has(dec)) {
        seenDecades.add(dec);
        anchorAttr = `data-decade-anchor="${escapeHtml(dec)}"`;
      }
      return `
        <div class="spine-row ${side}" ${anchorAttr}>
          <div class="spine-node">
            <span class="spine-year">${escapeHtml(am.year)}</span>
          </div>
          <article class="spine-card">
            <div class="timeline-head">
              <div class="timeline-title-wrap">
                <span class="badge badge-article">${escapeHtml(am.number)}</span>
                <span class="badge badge-category">${escapeHtml(am.category)}</span>
              </div>
              <span class="amendment-date">${escapeHtml(am.date)}</span>
            </div>
            <p class="timeline-summary">${escapeHtml(am.summary)}</p>
            <div class="timeline-links">
              ${(am.links || []).map(l => `<a class="timeline-link-pill" href="${escapeHtml(l.href)}">${escapeHtml(l.label)} →</a>`).join("")}
            </div>
          </article>
        </div>
      `;
    }).join("");
  }

  searchInput.addEventListener("input", renderSpine);
  sortToggle.addEventListener("click", () => {
    newestFirst = !newestFirst;
    sortToggle.textContent = newestFirst ? "Order: Newest → Oldest" : "Order: Oldest → Newest";
    renderSpine();
  });

  const savedTheme = localStorage.getItem("coi-theme");
  if (savedTheme) document.documentElement.setAttribute("data-theme", savedTheme);
  themeToggle.addEventListener("click", () => {
    const root = document.documentElement;
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem("coi-theme", next);
  });

  renderSpine();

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

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
})();
