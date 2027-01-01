(() => {
  const CANONICAL_ORDER = [
    "Preamble",
    "Part I", "Part II", "Part III", "Part IV", "Part IVA",
    "Part V", "Part VI", "Part VII", "Part VIII",
    "Part IX", "Part IXA", "Part IXB", "Part X", "Part XI",
    "Part XII", "Part XIII", "Part XIV", "Part XIVA", "Part XV",
    "Part XVI", "Part XVII", "Part XVIII", "Part XIX", "Part XX",
    "Part XXI", "Part XXII"
  ];

  const rawParts = (Array.isArray(window.CONSTITUTION_PARTS) ? window.CONSTITUTION_PARTS : []).map(item => {
    if (item.part) {
      return {
        partNumber: item.part.number,
        partTitle: item.part.title,
        articlesRange: item.part.articlesRange,
        articles: item.articles || []
      };
    }
    return {
      partNumber: item.partNumber,
      partTitle: item.partTitle,
      articlesRange: item.articlesRange,
      articles: item.articles || []
    };
  });

  // Merge Part III (from part3-fundamental-rights.js) if present
  if (window.CONSTITUTION_DATA && !rawParts.some(p => p.partNumber === "Part III")) {
    rawParts.push({
      partNumber: window.CONSTITUTION_DATA.part.number,
      partTitle: window.CONSTITUTION_DATA.part.title,
      articlesRange: window.CONSTITUTION_DATA.part.articlesRange,
      articles: window.CONSTITUTION_DATA.articles
    });
  }

  rawParts.sort((a, b) => {
    const ia = CANONICAL_ORDER.indexOf(a.partNumber);
    const ib = CANONICAL_ORDER.indexOf(b.partNumber);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });

  // Flatten all articles with their parent part metadata
  const allEntries = [];
  rawParts.forEach(part => {
    part.articles.forEach(art => {
      allEntries.push({
        ...art,
        partNumber: part.partNumber,
        partTitle: part.partTitle,
        articlesRange: part.articlesRange
      });
    });
  });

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
  const partFilter = document.getElementById("partFilter");
  const articleList = document.getElementById("articleList");

  let currentSlideIndex = 0;
  let activePartFilter = "All";
  let slides = [];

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
    const section = document.createElement("section");
    section.className = "page-slide cover-slide";
    section.id = "cover";
    section.dataset.slideIndex = "0";
    section.dataset.partNumber = "Cover";

    section.innerHTML = `
      <span class="cover-kicker">The Constitution of India • ${rawParts.length - 1} Parts &amp; Preamble • ${allEntries.length} Entries</span>
      <h1 class="cover-title">Constitution of India</h1>
      <p class="cover-subtitle">Slide down to move Article by Article—complete with official constitutional text, plain-English explanations, amendment timelines, and landmark Supreme Court case studies.</p>
      <div class="cover-groups">
        ${rawParts.map(p => {
          const first = p.articles[0];
          const targetId = slideIdFor(first);
          return `
            <button class="group-chip" data-jump="${escapeHtml(targetId)}">
              <span class="group-chip-kicker">${escapeHtml(p.partNumber)} • ${escapeHtml(p.articlesRange)}</span>
              <span>${escapeHtml(p.partTitle)}</span>
            </button>
          `;
        }).join("")}
      </div>
      <button class="start-btn" id="startReadingBtn">
        Start Reading — Preamble
        <span aria-hidden="true">↓</span>
      </button>
    `;
    return section;
  }

  function renderArticleSlide(entry, index) {
    const slideIdx = index + 1;
    const nextEntry = allEntries[index + 1];
    const section = document.createElement("section");
    section.className = "page-slide";
    section.id = slideIdFor(entry);
    section.dataset.slideIndex = String(slideIdx);
    section.dataset.partNumber = entry.partNumber;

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

    const categoryLabel = entry.category
      ? `${entry.partNumber}: ${entry.partTitle} • ${entry.category}`
      : `${entry.partNumber}: ${entry.partTitle}`;

    const footerRight = nextEntry
      ? `<button class="next-cue" data-jump="${escapeHtml(slideIdFor(nextEntry))}">Slide down for ${escapeHtml(nextEntry.number)} ↓</button>`
      : `<span>End of Constitution of India</span>`;

    const cs = entry.caseStudy || {};

    section.innerHTML = `
      <div class="article-header">
        <div class="article-meta">
          <span class="badge badge-article">${escapeHtml(entry.number)}</span>
          <span class="badge badge-category">${escapeHtml(categoryLabel)}</span>
          ${statusBadge}
        </div>
        <h2 class="article-title">${escapeHtml(entry.title)}</h2>
      </div>

      <div class="article-grid">
        <div class="col-stack">
          <div class="card">
            <div class="card-label"><span>Official Constitutional Text</span></div>
            <p class="official-text">${escapeHtml(entry.officialText)}</p>
          </div>
          <div class="card">
            <div class="card-label"><span>Simple Explanation</span></div>
            <p class="explanation-text">${escapeHtml(entry.explanation)}</p>
          </div>
        </div>

        <div class="col-stack">
          <div class="card">
            <div class="card-label">
              <span>Amendments History</span>
              <span>${amendments.length} ${amendments.length === 1 ? "change" : "changes"}</span>
            </div>
            ${amendmentsHtml}
          </div>
          <div class="card">
            <div class="card-label"><span>Famous Landmark Case Study</span></div>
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
        <span>${escapeHtml(entry.partNumber)} • Entry ${index + 1} of ${allEntries.length}</span>
        ${footerRight}
      </div>
    `;

    return section;
  }

  function renderDeck() {
    const frag = document.createDocumentFragment();
    frag.appendChild(renderCoverSlide());
    allEntries.forEach((entry, idx) => {
      frag.appendChild(renderArticleSlide(entry, idx));
    });
    deck.innerHTML = "";
    deck.appendChild(frag);

    slides = Array.from(deck.querySelectorAll(".page-slide"));

    // Right-side dot rail: 1 dot per Part so it stays clean for 27 sections
    dotRail.innerHTML = "";
    rawParts.forEach(part => {
      const firstId = slideIdFor(part.articles[0]);
      const dot = document.createElement("button");
      dot.className = "dot-btn";
      dot.dataset.partNumber = part.partNumber;
      dot.dataset.label = `${part.partNumber}: ${part.partTitle}`;
      dot.setAttribute("aria-label", `Jump to ${part.partNumber}`);
      dot.addEventListener("click", () => jumpToId(firstId));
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
      currentIndicator.textContent = `Complete Edition • ${allEntries.length} Entries`;
      document.title = "Constitution of India — Complete Interactive Edition";
    } else {
      const entry = allEntries[index - 1];
      currentIndicator.textContent = `${entry.partNumber} • ${entry.number} (${index}/${allEntries.length})`;
      document.title = `${entry.number}: ${entry.title} — Constitution of India`;
    }

    prevBtn.disabled = index === 0;
    nextBtn.disabled = index === slides.length - 1;

    const activePart = activeSlide.dataset.partNumber;
    Array.from(dotRail.children).forEach(dot => {
      dot.classList.toggle("active", dot.dataset.partNumber === activePart);
    });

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

  function renderPartSelect() {
    partFilter.innerHTML = [
      `<option value="All">All Parts (${allEntries.length} Articles)</option>`,
      ...rawParts.map(p => `<option value="${escapeHtml(p.partNumber)}">${escapeHtml(p.partNumber)} — ${escapeHtml(p.partTitle)} (${p.articlesRange})</option>`)
    ].join("");

    partFilter.value = activePartFilter;
    partFilter.addEventListener("change", () => {
      activePartFilter = partFilter.value;
      renderDrawerList();
    });
  }

  function renderDrawerList() {
    const query = searchInput.value.trim().toLowerCase();
    const filtered = allEntries.filter(entry => {
      if (activePartFilter !== "All" && entry.partNumber !== activePartFilter) return false;
      if (!query) return true;
      const amText = (entry.amendments || []).map(a => `${a.number} ${a.change}`).join(" ");
      const hay = `${entry.partNumber} ${entry.partTitle} ${entry.number} ${entry.title} ${entry.explanation} ${entry.caseStudy?.name || ""} ${amText}`.toLowerCase();
      return hay.includes(query);
    });

    // Cap rendered list at 150 items when unfiltered to keep drawer snappy, or show all if filtered
    const displayList = (!query && activePartFilter === "All") ? filtered.slice(0, 120) : filtered;
    const truncatedNotice = (!query && activePartFilter === "All" && filtered.length > 120)
      ? `<li class="article-list-item" style="cursor:default;opacity:0.75"><div class="item-title">Showing first 120 of ${filtered.length} entries — use Search or select a Part above to jump anywhere.</div></li>`
      : "";

    articleList.innerHTML = displayList.map(entry => {
      const id = slideIdFor(entry);
      return `
        <li class="article-list-item ${slides[currentSlideIndex]?.id === id ? "active" : ""}" data-id="${escapeHtml(id)}">
          <div class="item-top">
            <span>${escapeHtml(entry.number)}</span>
            <span>${escapeHtml(entry.partNumber)}</span>
          </div>
          <div class="item-title">${escapeHtml(entry.title)}</div>
        </li>
      `;
    }).join("") + truncatedNotice;

    articleList.querySelectorAll(".article-list-item[data-id]").forEach(li => {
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
    if (open) {
      searchInput.focus();
    }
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
      if (document.activeElement === searchInput || document.activeElement === partFilter) {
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

  // Init
  const savedTheme = localStorage.getItem("coi-theme");
  if (savedTheme) {
    document.documentElement.setAttribute("data-theme", savedTheme);
  }

  renderDeck();
  renderPartSelect();
  renderDrawerList();
  setupObserver();
  setupEvents();

  if (location.hash) {
    const targetId = location.hash.slice(1);
    jumpToId(targetId, false);
  } else {
    updateActiveState(0);
  }
})();
