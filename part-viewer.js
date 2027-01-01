(() => {
  const cfg = window.PART_PAGE_CONFIG || {};
  const targetPartNum = cfg.partNumber;

  let activePart = null;

  if (window.CONSTITUTION_DATA && window.CONSTITUTION_DATA.part.number === targetPartNum) {
    activePart = {
      partNumber: window.CONSTITUTION_DATA.part.number,
      partTitle: window.CONSTITUTION_DATA.part.title,
      articlesRange: window.CONSTITUTION_DATA.part.articlesRange,
      subtitle: window.CONSTITUTION_DATA.part.subtitle || "",
      articles: window.CONSTITUTION_DATA.articles || []
    };
  } else if (Array.isArray(window.CONSTITUTION_PARTS)) {
    for (const item of window.CONSTITUTION_PARTS) {
      const p = item.part || item;
      const num = p.partNumber || p.number;
      if (num === targetPartNum) {
        activePart = {
          partNumber: num,
          partTitle: p.partTitle || p.title,
          articlesRange: p.articlesRange,
          subtitle: p.subtitle || "",
          articles: item.articles || []
        };
        break;
      }
    }
  }

  if (!activePart) return;

  const articles = activePart.articles;
  const deck = document.getElementById("deck");
  const dotRail = document.getElementById("dotRail");
  const currentIndicator = document.getElementById("currentIndicator");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const themeToggle = document.getElementById("themeToggle");

  const openIndexBtn = document.getElementById("openIndexBtn");
  const closeIndexBtn = document.getElementById("closeIndexBtn");
  const indexDrawer = document.getElementById("indexDrawer");
  const drawerBackdrop = document.getElementById("drawerBackdrop");
  const searchInput = document.getElementById("searchInput");
  const articleList = document.getElementById("articleList");

  let currentSlideIndex = 0;
  let slides = [];

  const SAVED_KEY = "coi_saved_articles";

  function loadSaved() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  function writeSaved(list) {
    localStorage.setItem(SAVED_KEY, JSON.stringify(list));
  }

  function relativeHrefFor(entry) {
    const hash = `#${slideIdFor(entry)}`;
    if (cfg.homeHref === "index.html") {
      return `schedules.html${hash}`;
    }
    const pageName = location.pathname.split("/").pop() || "index.html";
    return `parts/${pageName}${hash}`;
  }

  function isSavedEntry(entry) {
    const key = `${activePart.partNumber}:${entry.id}`;
    return loadSaved().some(item => item.key === key);
  }

  function toggleSaveEntry(entry) {
    const key = `${activePart.partNumber}:${entry.id}`;
    const list = loadSaved();
    const idx = list.findIndex(item => item.key === key);
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      list.unshift({
        key,
        id: entry.id,
        number: entry.number,
        title: entry.title,
        partNumber: activePart.partNumber,
        href: relativeHrefFor(entry)
      });
    }
    writeSaved(list);
    return idx < 0;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function slideIdFor(entry) {
    return entry.id === "preamble" ? "preamble" : `article-${entry.id}`;
  }

  function renderCoverSlide() {
    const first = articles[0];
    const section = document.createElement("section");
    section.className = "page-slide cover-slide";
    section.id = "cover";
    section.dataset.slideIndex = "0";
    section.dataset.label = "Cover";

    const quickChips = articles.slice(0, 18).map(a => `
      <button class="group-chip" data-jump="${escapeHtml(slideIdFor(a))}">
        <span class="group-chip-kicker">${escapeHtml(a.number)}</span>
        <span>${escapeHtml(a.title)}</span>
      </button>
    `).join("");

    section.innerHTML = `
      <span class="cover-kicker">Constitution of India • ${escapeHtml(activePart.partNumber)} (${escapeHtml(activePart.articlesRange)})</span>
      <h1 class="cover-title">${escapeHtml(activePart.partTitle)}</h1>
      ${activePart.subtitle ? `<p class="cover-subtitle">${escapeHtml(activePart.subtitle)}</p>` : ""}
      <div class="cover-groups">${quickChips}</div>
      <div class="cover-actions">
        <button class="start-btn" id="startReadingBtn">
          Start Reading — ${escapeHtml(first ? first.number : activePart.partNumber)}
          <span aria-hidden="true">↓</span>
        </button>
        ${cfg.prevPart ? `<a class="icon-btn" href="${escapeHtml(cfg.prevPart.href)}">← ${escapeHtml(cfg.prevPart.partNumber)}</a>` : ""}
        ${cfg.nextPart ? `<a class="icon-btn" href="${escapeHtml(cfg.nextPart.href)}">${escapeHtml(cfg.nextPart.partNumber)} →</a>` : ""}
      </div>
    `;
    return section;
  }

  function renderArticleSlide(entry, index) {
    const slideIdx = index + 1;
    const nextEntry = articles[index + 1];
    const section = document.createElement("section");
    section.className = "page-slide";
    section.id = slideIdFor(entry);
    section.dataset.slideIndex = String(slideIdx);
    section.dataset.label = entry.number;

    const amendments = Array.isArray(entry.amendments) ? entry.amendments : [];
    const amendmentsHtml = amendments.length
      ? `<div class="amendment-list">
          ${amendments.map(am => `
            <div class="amendment-item">
              <div class="amendment-head">
                <span class="amendment-num">${escapeHtml(am.number)}</span>
                <span class="amendment-date">${escapeHtml(am.date)}</span>
              </div>
              <p class="amendment-desc">${escapeHtml(am.change)}</p>
            </div>
          `).join("")}
        </div>`
      : `<div class="unamended-pill">✓ Unamended since 1950 — Original text intact</div>`;

    const statusBadge = entry.status === "repealed"
      ? `<span class="badge badge-repealed">Repealed / Omitted</span>`
      : "";

    const categoryText = entry.category
      ? `${activePart.partNumber} • ${entry.category}`
      : `${activePart.partNumber}: ${activePart.partTitle}`;

    let footerRight = "";
    if (nextEntry) {
      footerRight = `<button class="next-cue" data-jump="${escapeHtml(slideIdFor(nextEntry))}">Slide down for ${escapeHtml(nextEntry.number)} ↓</button>`;
    } else if (cfg.nextPart) {
      footerRight = `<a class="next-cue" href="${escapeHtml(cfg.nextPart.href)}">Continue to ${escapeHtml(cfg.nextPart.partNumber)}: ${escapeHtml(cfg.nextPart.partTitle)} →</a>`;
    } else {
      footerRight = `<a class="next-cue" href="${escapeHtml(cfg.homeHref || "../index.html")}">Back to All Parts ↗</a>`;
    }

    const cs = entry.caseStudy || {};

    const savedNow = isSavedEntry(entry);

    section.innerHTML = `
      <div class="article-header">
        <div class="article-meta">
          <span class="badge badge-article">${escapeHtml(entry.number)}</span>
          <span class="badge badge-category">${escapeHtml(categoryText)}</span>
          ${statusBadge}
          <button class="save-btn ${savedNow ? "saved" : ""}" data-save-id="${escapeHtml(entry.id)}" aria-pressed="${savedNow}" title="Bookmark this Article">
            ${savedNow ? "★ Saved" : "☆ Save"}
          </button>
        </div>
        <h2 class="article-title">${escapeHtml(entry.title)}</h2>
      </div>

      <div class="article-grid">
        <div class="col-stack">
          <div class="card">
            <div class="card-label">
              <span>Official Constitutional Text</span>
              <button class="expand-btn" data-expand-title="${escapeHtml(entry.number)} — Official Text" title="Expand Full View" aria-label="Expand Official Text">⤢</button>
            </div>
            <p class="official-text">${escapeHtml(entry.officialText)}</p>
          </div>
          <div class="card">
            <div class="card-label">
              <span>Simple Explanation</span>
              <button class="expand-btn" data-expand-title="${escapeHtml(entry.number)} — Simple Explanation" title="Expand Full View" aria-label="Expand Simple Explanation">⤢</button>
            </div>
            <p class="explanation-text">${escapeHtml(entry.explanation)}</p>
          </div>
        </div>

        <div class="col-stack">
          <div class="card">
            <div class="card-label">
              <span>Amendments History</span>
              <span class="card-label-right">
                <span>${amendments.length} ${amendments.length === 1 ? "change" : "changes"}</span>
                <button class="expand-btn" data-expand-title="${escapeHtml(entry.number)} — Amendments History" title="Expand Full View" aria-label="Expand Amendments History">⤢</button>
              </span>
            </div>
            ${amendmentsHtml}
          </div>
          <div class="card">
            <div class="card-label">
              <span>Famous Landmark Case Study</span>
              <button class="expand-btn" data-expand-title="${escapeHtml(entry.number)} — Landmark Case Study" title="Expand Full View" aria-label="Expand Landmark Case Study">⤢</button>
            </div>
            <div class="case-title">${escapeHtml(cs.name || "Constitutional Context")}</div>
            <div class="case-meta">${escapeHtml(cs.court || "Supreme Court of India")} • ${escapeHtml(cs.year || "")}</div>
            <div class="case-points">
              <p><strong>Issue:</strong> ${escapeHtml(cs.issue || "")}</p>
              <p><strong>Ruling:</strong> ${escapeHtml(cs.ruling || "")}</p>
              <p><strong>Impact:</strong> ${escapeHtml(cs.impact || "")}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="slide-footer">
        <span>${escapeHtml(activePart.partNumber)} • ${index + 1} of ${articles.length}</span>
        ${footerRight}
      </div>
    `;

    return section;
  }

  function renderDeck() {
    const frag = document.createDocumentFragment();
    frag.appendChild(renderCoverSlide());
    articles.forEach((entry, idx) => {
      frag.appendChild(renderArticleSlide(entry, idx));
    });
    deck.innerHTML = "";
    deck.appendChild(frag);

    slides = Array.from(deck.querySelectorAll(".page-slide"));

    // Keep dot rail clean (if > 36 slides, sample evenly so dots fit vertically)
    dotRail.innerHTML = "";
    const step = slides.length > 36 ? Math.ceil(slides.length / 32) : 1;
    slides.forEach((slide, idx) => {
      if (idx !== 0 && idx !== slides.length - 1 && idx % step !== 0) return;
      const dot = document.createElement("button");
      dot.className = "dot-btn";
      dot.dataset.slideIndex = String(idx);
      dot.dataset.label = slide.dataset.label;
      dot.setAttribute("aria-label", `Jump to ${slide.dataset.label}`);
      dot.addEventListener("click", () => goToSlide(idx));
      dotRail.appendChild(dot);
    });

    deck.querySelectorAll("[data-jump]").forEach(btn => {
      btn.addEventListener("click", () => jumpToId(btn.dataset.jump));
    });

    const startBtn = document.getElementById("startReadingBtn");
    if (startBtn) {
      startBtn.addEventListener("click", () => goToSlide(1));
    }
  }

  function goToSlide(index, smooth = true) {
    const clamped = Math.max(0, Math.min(index, slides.length - 1));
    slides[clamped].scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
  }

  function jumpToId(id, smooth = true) {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
    }
  }

  function updateActiveState(index) {
    currentSlideIndex = index;
    const activeSlide = slides[index];
    if (!activeSlide) return;

    const hashId = activeSlide.id;
    if (location.hash !== `#${hashId}`) {
      history.replaceState(null, "", `#${hashId}`);
    }

    if (index === 0) {
      currentIndicator.textContent = `${activePart.partNumber} • ${activePart.partTitle}`;
      document.title = `${activePart.partNumber}: ${activePart.partTitle} — Constitution of India`;
    } else {
      const entry = articles[index - 1];
      currentIndicator.textContent = `${activePart.partNumber} • ${entry.number} (${index}/${articles.length})`;
      document.title = `${entry.number}: ${entry.title} — Constitution of India`;
    }

    prevBtn.disabled = index === 0;
    nextBtn.disabled = index === slides.length - 1;

    // Highlight closest dot
    let closestDot = null;
    let bestDist = Infinity;
    Array.from(dotRail.children).forEach(dot => {
      const d = Math.abs(Number(dot.dataset.slideIndex) - index);
      if (d < bestDist) {
        bestDist = d;
        closestDot = dot;
      }
      dot.classList.remove("active");
    });
    if (closestDot) closestDot.classList.add("active");

    Array.from(articleList.children).forEach(li => {
      li.classList.toggle("active", li.dataset.id === hashId);
    });
  }

  function setupObserver() {
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            const idx = Number(entry.target.dataset.slideIndex);
            updateActiveState(idx);
          }
        });
      },
      { root: deck, threshold: 0.55 }
    );
    slides.forEach(slide => observer.observe(slide));
  }

  function renderDrawerList() {
    const query = searchInput.value.trim().toLowerCase();
    const filtered = articles.filter(entry => {
      if (!query) return true;
      const amText = (entry.amendments || []).map(a => `${a.number} ${a.change}`).join(" ");
      const hay = `${entry.number} ${entry.title} ${entry.explanation} ${entry.caseStudy?.name || ""} ${amText}`.toLowerCase();
      return hay.includes(query);
    });

    articleList.innerHTML = filtered.map(entry => {
      const id = slideIdFor(entry);
      const savedMark = isSavedEntry(entry) ? "★ " : "";
      return `
        <li class="article-list-item ${slides[currentSlideIndex]?.id === id ? "active" : ""}" data-id="${escapeHtml(id)}">
          <div class="item-top">
            <span>${savedMark}${escapeHtml(entry.number)}</span>
            <span>${escapeHtml(entry.status === "repealed" ? "Repealed" : "")}</span>
          </div>
          <div class="item-title">${escapeHtml(entry.title)}</div>
        </li>
      `;
    }).join("");

    articleList.querySelectorAll(".article-list-item").forEach(li => {
      li.addEventListener("click", () => {
        jumpToId(li.dataset.id);
        toggleDrawer(false);
      });
    });
  }

  function toggleDrawer(open) {
    indexDrawer.classList.toggle("open", open);
    drawerBackdrop.classList.toggle("hidden", !open);
    indexDrawer.setAttribute("aria-hidden", String(!open));
    if (open) searchInput.focus();
  }

  function setupEvents() {
    prevBtn.addEventListener("click", () => goToSlide(currentSlideIndex - 1));
    nextBtn.addEventListener("click", () => goToSlide(currentSlideIndex + 1));
    openIndexBtn.addEventListener("click", () => toggleDrawer(true));
    closeIndexBtn.addEventListener("click", () => toggleDrawer(false));
    drawerBackdrop.addEventListener("click", () => toggleDrawer(false));
    searchInput.addEventListener("input", renderDrawerList);

    themeToggle.addEventListener("click", () => {
      const root = document.documentElement;
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem("coi-theme", next);
    });

    document.addEventListener("keydown", e => {
      if (modalBackdrop && !modalBackdrop.classList.contains("hidden")) {
        if (e.key === "Escape") closeCardModal();
        return;
      }
      if (document.activeElement === searchInput) {
        if (e.key === "Escape") toggleDrawer(false);
        return;
      }
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === "j") {
        e.preventDefault();
        goToSlide(currentSlideIndex + 1);
      } else if (e.key === "ArrowUp" || e.key === "PageUp" || e.key === "k") {
        e.preventDefault();
        goToSlide(currentSlideIndex - 1);
      } else if (e.key === "/" || e.key === "m") {
        e.preventDefault();
        toggleDrawer(true);
      } else if (e.key === "Escape") {
        toggleDrawer(false);
      }
    });
  }

  // Expandable Card Modal
  const modalBackdrop = document.createElement("div");
  modalBackdrop.className = "card-modal-backdrop hidden";
  modalBackdrop.innerHTML = `
    <div class="card-modal" role="dialog" aria-modal="true" aria-labelledby="cardModalTitle">
      <div class="card-modal-head">
        <div>
          <div class="card-modal-kicker" id="cardModalKicker"></div>
          <h3 class="card-modal-title" id="cardModalTitle"></h3>
        </div>
        <button id="closeCardModalBtn" class="icon-btn" aria-label="Close Expanded View">✕</button>
      </div>
      <div class="card-modal-body" id="cardModalBody"></div>
    </div>
  `;
  document.body.appendChild(modalBackdrop);

  const cardModalKicker = document.getElementById("cardModalKicker");
  const cardModalTitle = document.getElementById("cardModalTitle");
  const cardModalBody = document.getElementById("cardModalBody");
  const closeCardModalBtn = document.getElementById("closeCardModalBtn");

  function openCardModal(cardEl, titleText) {
    const clone = cardEl.cloneNode(true);
    const labelEl = clone.querySelector(".card-label");
    if (labelEl) labelEl.remove();

    cardModalKicker.textContent = activePart.partNumber;
    cardModalTitle.textContent = titleText;
    cardModalBody.innerHTML = clone.innerHTML;
    modalBackdrop.classList.remove("hidden");
    closeCardModalBtn.focus();
  }

  function closeCardModal() {
    modalBackdrop.classList.add("hidden");
  }

  closeCardModalBtn.addEventListener("click", closeCardModal);
  modalBackdrop.addEventListener("click", e => {
    if (e.target === modalBackdrop) closeCardModal();
  });

  deck.addEventListener("click", e => {
    const saveBtn = e.target.closest(".save-btn");
    if (saveBtn) {
      const entry = articles.find(a => a.id === saveBtn.dataset.saveId);
      if (entry) {
        const nowSaved = toggleSaveEntry(entry);
        saveBtn.classList.toggle("saved", nowSaved);
        saveBtn.setAttribute("aria-pressed", String(nowSaved));
        saveBtn.textContent = nowSaved ? "★ Saved" : "☆ Save";
        renderDrawerList();
      }
      return;
    }
    const btn = e.target.closest(".expand-btn");
    if (!btn) return;
    const card = btn.closest(".card");
    if (card) openCardModal(card, btn.dataset.expandTitle || "Details");
  });

  const savedTheme = localStorage.getItem("coi-theme");
  if (savedTheme) {
    document.documentElement.setAttribute("data-theme", savedTheme);
  }

  renderDeck();
  renderDrawerList();
  setupEvents();

  if (location.hash) {
    const targetId = location.hash.slice(1);
    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      deck.style.scrollBehavior = "auto";
      deck.scrollTop = targetEl.offsetTop;
      updateActiveState(Number(targetEl.dataset.slideIndex));
      requestAnimationFrame(() => {
        deck.style.scrollBehavior = "";
        setupObserver();
      });
    } else {
      updateActiveState(0);
      requestAnimationFrame(() => setupObserver());
    }
  } else {
    updateActiveState(0);
    requestAnimationFrame(() => setupObserver());
  }

  // Footer Bar & Visit Counter
  const footerBar = document.createElement("footer");
  footerBar.className = "site-footer-bar";
  footerBar.innerHTML = `
    <span class="footer-credit">Site designed by <a href="https://its-sandy-war.github.io/sandeep-portfolio/" target="_blank" rel="noopener noreferrer">Sandeep Ahirwar</a></span>
    <span class="visit-counter" title="Total site visits">👁 Visits: <strong id="visitCountValue">----</strong></span>
  `;
  document.body.appendChild(footerBar);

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
    const swPath = cfg.homeHref === "index.html" ? "./sw.js" : "../sw.js";
    navigator.serviceWorker.register(swPath).catch(() => {});
  }
})();
