(() => {
  "use strict";

  const DATA = window.CATALOG_DATA;
  if (!DATA) {
    console.error("CATALOG_DATA missing.");
    return;
  }

  const WHATSAPP_NUMBER = "919460406628";

  function encodeRelPath(rel) {
    return rel
      .split("/")
      .map((seg) => (seg === ".." || seg === "." ? seg : encodeURIComponent(seg)))
      .join("/");
  }

  function encodeBasePath(base) {
    return (
      base
        .split("/")
        .filter(Boolean)
        .map((seg) => (seg === ".." || seg === "." ? seg : encodeURIComponent(seg)))
        .join("/") + "/"
    );
  }

  const PRIMARY_BASE = encodeBasePath(DATA.basePath || "./media/");
  const FALLBACK_BASE = PRIMARY_BASE.includes("media/")
    ? encodeBasePath("../imperial art main/imperial art main/")
    : encodeBasePath("./media/");

  function assetUrl(relPath, base = PRIMARY_BASE) {
    return base + encodeRelPath(relPath);
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const itemById = new Map(DATA.items.map((it) => [it.id, it]));
  const itemsByFile = new Map(DATA.items.map((it) => [`${it.folder}/${it.file}`, it]));
  const filmById = new Map(DATA.films.map((f) => [f.id, f]));

  function findItem(relPath) {
    return itemsByFile.get(relPath) || DATA.items[0];
  }

  // DOM References
  const pagesRoot = document.getElementById("magazinePages");
  const mobileLookbook = document.getElementById("mobileLookbook");
  const spreadStatus = document.getElementById("spreadStatus");
  const categoryPills = document.getElementById("categoryPills");
  const catalogCount = document.getElementById("catalogCount");
  const catalogSearch = document.getElementById("catalogSearch");
  const searchClearBtn = document.getElementById("searchClearBtn");
  const catalogSections = document.getElementById("catalogSections");
  const backToTopBtn = document.getElementById("backToTopBtn");

  // Specimen Lightbox DOM
  const specimenDialog = document.getElementById("specimenDialog");
  const specimenMediaPane = document.getElementById("specimenMediaPane");
  const specimenTilt = document.getElementById("specimenTilt");
  const specimenImg = document.getElementById("specimenImg");
  const specimenVideo = document.getElementById("specimenVideo");

  // State
  let activeSpread = 0;
  let activeCategory = "all";
  let searchQuery = "";
  let currentVisibleItems = [...DATA.items];
  let activeSpecimenId = null;

  // =========================================================================
  // ROBUST IMAGE LOADING (BOTH ../imperial art main AND ./media)
  // =========================================================================
  function bindMediaEvents(rootEl) {
    rootEl.querySelectorAll("img[data-rel-path]").forEach((img) => {
      const box = img.closest(".plate-figure, .spread-figure");
      const markLoaded = () => {
        if (box) box.classList.add("is-loaded");
      };

      if (img.complete && img.naturalWidth > 0) {
        markLoaded();
      } else {
        img.addEventListener("load", markLoaded, { once: true });
      }

      img.addEventListener("error", () => {
        if (!img.dataset.fallbackTried) {
          img.dataset.fallbackTried = "1";
          img.src = assetUrl(img.dataset.relPath, FALLBACK_BASE);
          return;
        }
        if (box) box.classList.add("is-loaded");
      });
    });
  }

  function imgTagHTML(item, eager = false) {
    const w = item.width ? `width="${item.width}"` : "";
    const h = item.height ? `height="${item.height}"` : "";
    const loading = eager ? "eager" : "lazy";
    return `<img src="${assetUrl(item.relPath)}" data-rel-path="${esc(item.relPath)}" alt="${esc(item.title)} — ${esc(item.stone)}" ${w} ${h} loading="${loading}" decoding="async">`;
  }

  // =========================================================================
  // ACT I: 3D EDITORIAL LOOKBOOK SPREADS (CLEAN UNCROPPED PHOTOGRAPHY)
  // =========================================================================
  const SPREADS = [
    {
      title: "01 · Couverture & Atelier",
      left: findItem("cnc work/c5.png"),
      right: findItem("marble mandirs/WhatsApp Image 2026-12-26 at 11.12.03 PM.jpeg"),
      kickerLeft: "Imperial Marble Arts · Est. 2001",
      titleLeft: "Haute Architecture in Stone",
      copyLeft: "25 years of Makrana marble carving, 5-axis CNC jali, monoliths, and gemstone inlay."
    },
    {
      title: "02 · Marble Mandirs",
      left: findItem("marble mandirs/WhatsApp Image 2026-12-25 at 4.14.01 PM (3).jpeg"),
      right: findItem("marble mandirs/mandir1.jpeg"),
      kickerLeft: "Chapter I · Sanctuaires Sacrés",
      titleLeft: "Sacred Stone Sanctuaries",
      copyLeft: "Triple-dome Makrana marble mandirs with backlit mandalas and hand-carved plinths."
    },
    {
      title: "03 · CNC & Jali Architecture",
      left: findItem("cnc work/w3.png"),
      right: findItem("cnc work/c2.png"),
      kickerLeft: "Chapter II · Architecture",
      titleLeft: "Pierced Jali & Sandstone",
      copyLeft: "Architectural lattice screens, peacock toranas, and sandstone facade panels."
    },
    {
      title: "04 · Basins & Pedestals",
      left: findItem("Countertop Marble & Granite Basins/WhatsApp Image 2026-12-25 at 4.13.32 PM (3).jpeg"),
      right: findItem("Countertop Marble & Granite Basins/IMG-20261210-WA0055.jpg (2).jpeg"),
      kickerLeft: "Chapter III · Vasques",
      titleLeft: "Monolithic Stone Basins",
      copyLeft: "Turned Nero Marquina pedestals, Baswada purple bowls, and translucent onyx basins."
    },
    {
      title: "05 · Monolith Bath Tubs",
      left: findItem("Marble and Granite Bath Tubs/Midnight Stone Bathtub in Sunlit Spa.png"),
      right: findItem("Marble and Granite Bath Tubs/White Marble Tub in Sunlit Spa.png"),
      kickerLeft: "Chapter IV · Bains Sculptés",
      titleLeft: "Carved From One Block",
      copyLeft: "Single-block stone soaking vessels honed inside and out so water traces every vein."
    },
    {
      title: "06 · Garden & Wall Fountains",
      left: findItem("marble fountain and wall fountain/wall fountain.png"),
      right: findItem("marble fountain and wall fountain/fountain.png"),
      kickerLeft: "Chapter V · Fontaines",
      titleLeft: "Cascades & Courtyard Water",
      copyLeft: "Tiered lotus marble fountains and illuminated natural stone cascade walls."
    },
    {
      title: "07 · Inlay & Wall Cladding",
      left: findItem("marble inlay flooring and wall cladding/wall 1.png"),
      right: findItem("marble inlay flooring and wall cladding/floor inlay.png"),
      kickerLeft: "Chapter VI · Marqueterie",
      titleLeft: "Botanical Pietra Dura",
      copyLeft: "Mother-of-pearl, lapis, malachite, and brass inlaid flush into marble floors and walls."
    },
    {
      title: "08 · Handicrafts & Furniture",
      left: findItem("handicrafts/h11.jpeg"),
      right: findItem("handicrafts/h16.jpeg"),
      kickerLeft: "Chapter VII · Objets d'Art",
      titleLeft: "Bespoke Tables & Collectibles",
      copyLeft: "Verde sphere coffee tables, travertine dining tables, and pietra dura chess sets."
    },
    {
      title: "09 · Modern Stone Art",
      left: findItem("marble and granite modern art/h3.jpeg"),
      right: findItem("marble and granite modern art/IMG-20261225-WA0021.jpg (1).jpeg"),
      kickerLeft: "Chapter VIII · Sculptures",
      titleLeft: "Contemporary Stone Forms",
      copyLeft: "Gallery-scale twisting monoliths and balanced Italian marble sculptural pedestals."
    },
    {
      title: "10 · Private Concierge",
      left: findItem("cnc work/c1.png"),
      right: findItem("marble inlay flooring and wall cladding/wall.png"),
      kickerLeft: "Imperial Marble Arts · Makrana",
      titleLeft: "Bespoke Commissions",
      copyLeft: "Custom dimensions crafted to architectural drawings with worldwide crated delivery."
    }
  ];

  function spreadFaceHTML(item, kicker, heading, copy, isLight, ctrlHTML) {
    return `
      <div class="spread-page ${isLight ? "tone-ivory" : ""}">
        <div class="spread-head">
          <span>${esc(kicker)}</span>
          <span>${esc(item.plate)}</span>
        </div>
        <div class="spread-figure" data-item-id="${esc(item.id)}" role="button" tabindex="0" aria-label="Inspect ${esc(item.title)}">
          ${imgTagHTML(item, true)}
        </div>
        <div class="spread-foot">
          <div>
            <h2>${esc(heading)}</h2>
            <p>${esc(copy)}</p>
          </div>
          <button class="spread-inspect" type="button" data-item-id="${esc(item.id)}">Inspect ↗</button>
        </div>
        ${ctrlHTML}
      </div>
    `;
  }

  function renderLookbook() {
    const sheetsCount = SPREADS.length - 1;
    const first = SPREADS[0];
    const last = SPREADS[SPREADS.length - 1];

    let html = `
      <div class="pages_base_left">
        ${spreadFaceHTML(first.left, first.kickerLeft, first.titleLeft, first.copyLeft, false, "")}
      </div>
    `;

    for (let i = 0; i < sheetsCount; i++) {
      const curr = SPREADS[i];
      const next = SPREADS[i + 1];
      const frontCtrl = `<button class="control next" type="button" data-turn="next" aria-label="Next spread">›</button>`;
      const backCtrl = `<button class="control" type="button" data-turn="prev" aria-label="Previous spread">‹</button>`;

      html += `
        <div class="mag-sheet" data-sheet="${i}">
          <div class="mag-face mag-face-front">
            ${spreadFaceHTML(curr.right, curr.right.stone, curr.right.title, curr.right.description, true, frontCtrl)}
          </div>
          <div class="mag-face mag-face-back">
            ${spreadFaceHTML(next.left, next.kickerLeft, next.titleLeft, next.copyLeft, false, backCtrl)}
          </div>
        </div>
      `;
    }

    const lastBackCtrl = `<button class="control" type="button" data-turn="prev" aria-label="Previous spread">‹</button>`;
    html += `
      <div class="pages_base_right">
        ${spreadFaceHTML(last.right, last.right.stone, last.right.title, last.right.description, true, lastBackCtrl)}
      </div>
    `;

    pagesRoot.innerHTML = html;
    bindMediaEvents(pagesRoot);
    syncSpreadState(0);
  }

  function syncSpreadState(target) {
    activeSpread = Math.max(0, Math.min(SPREADS.length - 1, target));
    const sheets = Array.from(pagesRoot.querySelectorAll(".mag-sheet"));
    const total = sheets.length;

    sheets.forEach((sheet, i) => {
      sheet.classList.toggle("turned", i < activeSpread);
      sheet.classList.toggle("is-front-active", i === activeSpread);
      const backFace = sheet.querySelector(".mag-face-back");
      backFace.classList.toggle("is-back-active", i === activeSpread - 1);
      sheet.style.zIndex = String(i < activeSpread ? i + 2 : total - i + 2);
    });

    const baseLeft = pagesRoot.querySelector(".pages_base_left");
    const baseRight = pagesRoot.querySelector(".pages_base_right");
    if (baseLeft) baseLeft.style.pointerEvents = activeSpread === 0 ? "all" : "none";
    if (baseRight) baseRight.style.pointerEvents = activeSpread === SPREADS.length - 1 ? "all" : "none";

    const sp = SPREADS[activeSpread];
    spreadStatus.textContent = `${sp.title} (${activeSpread + 1}/${SPREADS.length})`;

    // Sync mobile single-spread editorial card
    if (mobileLookbook) {
      mobileLookbook.innerHTML = spreadFaceHTML(
        sp.left,
        sp.kickerLeft,
        sp.titleLeft,
        sp.copyLeft,
        false,
        ""
      );
      bindMediaEvents(mobileLookbook);
    }
  }

  // =========================================================================
  // ACT II: SCROLLABLE NATURAL-ASPECT MASONRY ARCHIVE
  // =========================================================================
  function renderCategoryTabs() {
    const shortLabels = {
      mandirs: "Mandirs",
      cnc: "CNC & Jali",
      basins: "Basins",
      bathtubs: "Bath Tubs",
      fountains: "Fountains",
      inlay: "Inlay & Walls",
      handicrafts: "Handicrafts",
      modern: "Modern Art"
    };

    const tabs = [
      `<button class="cat-tab ${activeCategory === "all" ? "active" : ""}" type="button" data-cat="all" role="tab">All <small>(${DATA.items.length})</small></button>`,
      ...DATA.categories.map((c) => {
        const cnt = DATA.items.filter((x) => x.category === c.id).length;
        return `<button class="cat-tab ${activeCategory === c.id ? "active" : ""}" type="button" data-cat="${esc(c.id)}" role="tab">${esc(shortLabels[c.id] || c.name)} <small>(${cnt})</small></button>`;
      }),
      `<button class="cat-tab ${activeCategory === "films" ? "active" : ""}" type="button" data-cat="films" role="tab">Films <small>(${DATA.films.length})</small></button>`
    ];

    categoryPills.innerHTML = tabs.join("");
  }

  function matchesQuery(obj, q) {
    if (!q) return true;
    const hay = `${obj.title} ${obj.french} ${obj.stone} ${obj.categoryName} ${obj.description} ${obj.plate}`.toLowerCase();
    return hay.includes(q);
  }

  function renderPlateItem(it, idx) {
    const ratio = it.width && it.height ? `${it.width} / ${it.height}` : "4 / 5";
    return `
      <article class="plate-item" data-item-id="${esc(it.id)}" tabindex="0" role="button" aria-label="Inspect ${esc(it.plate)} — ${esc(it.title)}">
        <div class="plate-figure" style="aspect-ratio:${ratio}">
          ${imgTagHTML(it, idx < 6)}
        </div>
        <div class="plate-caption">
          <span>${esc(it.plate)} · ${esc(it.stone)}</span>
          <h3>${esc(it.title)}</h3>
        </div>
      </article>
    `;
  }

  function renderFilmsSection(films) {
    if (!films.length) return "";
    return `
      <section class="chapter-section" id="chapter-films">
        <div class="chapter-header">
          <div>
            <span class="chapter-kicker">Atelier Cinema · Motion Archive</span>
            <h2>Studio &amp; Craftsmanship Films</h2>
            <p class="chapter-french">Films de l'Atelier</p>
          </div>
          <p class="chapter-note">Walk-around footage inside our Makrana workshop showing hand-honed monolith bathtubs and carved marble wall reliefs.</p>
        </div>
        <div class="films-grid">
          ${films
            .map(
              (f) => `
              <article class="film-item" data-film-id="${esc(f.id)}" tabindex="0" role="button" aria-label="Watch ${esc(f.title)}">
                <div class="film-media">
                  <video src="${assetUrl(f.relPath)}#t=0.5" muted preload="metadata" playsinline></video>
                  <span class="film-play">▶ Play Film</span>
                </div>
                <div class="film-caption">
                  <span>${esc(f.plate)} · ${esc(f.stone)}</span>
                  <h3>${esc(f.title)}</h3>
                  <p>${esc(f.description)}</p>
                </div>
              </article>
            `
            )
            .join("")}
        </div>
      </section>
    `;
  }

  function renderCatalog() {
    const q = searchQuery.trim().toLowerCase();
    searchClearBtn.hidden = !searchQuery;

    if (activeCategory === "films") {
      const matchedFilms = DATA.films.filter((f) => matchesQuery(f, q));
      currentVisibleItems = [];
      catalogCount.textContent = `${matchedFilms.length} Atelier Films`;
      catalogSections.innerHTML = matchedFilms.length
        ? renderFilmsSection(matchedFilms)
        : renderEmptyState();
      return;
    }

    const catsToRender =
      activeCategory === "all"
        ? DATA.categories
        : DATA.categories.filter((c) => c.id === activeCategory);

    const visibleItems = [];
    const htmlParts = [];

    for (const cat of catsToRender) {
      const items = DATA.items.filter((it) => it.category === cat.id && matchesQuery(it, q));
      if (!items.length) continue;

      const startIdx = visibleItems.length;
      visibleItems.push(...items);

      const layoutClass = items.length <= 4 ? "plates-grid-even" : "plates-masonry";

      htmlParts.push(`
        <section class="chapter-section" id="chapter-${esc(cat.id)}">
          <div class="chapter-header">
            <div>
              <span class="chapter-kicker">Chapter ${esc(cat.numeral)} · ${esc(cat.stoneSummary)} · ${items.length} Works</span>
              <h2>${esc(cat.name)}</h2>
              <p class="chapter-french">${esc(cat.french)}</p>
            </div>
            <p class="chapter-note">${esc(cat.tagline)}</p>
          </div>
          <div class="${layoutClass}">
            ${items.map((it, i) => renderPlateItem(it, startIdx + i)).join("")}
          </div>
        </section>
      `);
    }

    const matchedFilms = activeCategory === "all" ? DATA.films.filter((f) => matchesQuery(f, q)) : [];
    if (matchedFilms.length) {
      htmlParts.push(renderFilmsSection(matchedFilms));
    }

    currentVisibleItems = visibleItems;
    const filmLabel = matchedFilms.length ? ` · ${matchedFilms.length} Films` : "";
    catalogCount.textContent = `${visibleItems.length} Works${filmLabel}`;

    catalogSections.innerHTML = htmlParts.length ? htmlParts.join("") : renderEmptyState();
    bindMediaEvents(catalogSections);
  }

  function renderEmptyState() {
    return `
      <div class="empty-state">
        <h3>No Stone Works Matched</h3>
        <p>No plates matched "${esc(searchQuery)}". Try Makrana, Mandir, Onyx, Fountain, or reset filters.</p>
        <button class="concierge-link" type="button" id="resetFiltersBtn">Show All ${DATA.items.length} Works</button>
      </div>
    `;
  }

  // =========================================================================
  // SPECIMEN LIGHTBOX MODAL
  // =========================================================================
  function openSpecimen(id, isFilm = false) {
    const obj = isFilm ? filmById.get(id) : itemById.get(id);
    if (!obj) return;
    activeSpecimenId = isFilm ? null : id;

    specimenVideo.pause();
    if (isFilm) {
      specimenImg.hidden = true;
      specimenVideo.hidden = false;
      specimenVideo.src = assetUrl(obj.relPath);
      specimenVideo.play().catch(() => {});
    } else {
      specimenVideo.hidden = true;
      specimenImg.hidden = false;
      specimenImg.dataset.fallbackTried = "";
      specimenImg.onerror = () => {
        if (!specimenImg.dataset.fallbackTried) {
          specimenImg.dataset.fallbackTried = "1";
          specimenImg.src = assetUrl(obj.relPath, FALLBACK_BASE);
        }
      };
      specimenImg.src = assetUrl(obj.relPath);
      specimenImg.alt = `${obj.title} — ${obj.stone}`;
    }

    document.getElementById("specimenPlate").textContent = obj.plate;
    document.getElementById("specimenTitle").textContent = obj.title;
    document.getElementById("specimenFrench").textContent = obj.french;
    document.getElementById("specimenDesc").textContent = obj.description;
    document.getElementById("specimenStone").textContent = obj.stone;
    document.getElementById("specimenCategory").textContent = obj.categoryName;

    const msg = encodeURIComponent(
      `Hello Imperial Marble Arts, please share details for ${obj.plate} — ${obj.title} (${obj.stone}).`
    );
    document.getElementById("specimenEnquireBtn").href = `https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`;

    const navList = currentVisibleItems.length ? currentVisibleItems : DATA.items;
    const showNav = !isFilm && navList.length > 1;
    document.getElementById("specimenPrevBtn").style.visibility = showNav ? "visible" : "hidden";
    document.getElementById("specimenNextBtn").style.visibility = showNav ? "visible" : "hidden";

    if (!specimenDialog.open) specimenDialog.showModal();
  }

  function stepSpecimen(delta) {
    if (!activeSpecimenId) return;
    const list = currentVisibleItems.length ? currentVisibleItems : DATA.items;
    const idx = list.findIndex((i) => i.id === activeSpecimenId);
    const baseIdx = idx === -1 ? 0 : idx;
    const nextItem = list[(baseIdx + delta + list.length) % list.length];
    if (nextItem) openSpecimen(nextItem.id, false);
  }

  specimenMediaPane.addEventListener("mousemove", (e) => {
    const r = specimenMediaPane.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    specimenTilt.style.transform = `rotateX(${ny * -6}deg) rotateY(${nx * 8}deg)`;
  });
  specimenMediaPane.addEventListener("mouseleave", () => {
    specimenTilt.style.transform = "rotateX(0deg) rotateY(0deg)";
  });

  document.getElementById("specimenPrevBtn").addEventListener("click", () => stepSpecimen(-1));
  document.getElementById("specimenNextBtn").addEventListener("click", () => stepSpecimen(1));
  document.getElementById("specimenCloseBtn").addEventListener("click", () => {
    specimenVideo.pause();
    specimenDialog.close();
  });
  specimenDialog.addEventListener("click", (e) => {
    if (e.target === specimenDialog) {
      specimenVideo.pause();
      specimenDialog.close();
    }
  });

  // =========================================================================
  // INTERACTIONS, SEARCH & KEYBOARD
  // =========================================================================
  document.getElementById("spreadPrevBtn").addEventListener("click", () => syncSpreadState(activeSpread - 1));
  document.getElementById("spreadNextBtn").addEventListener("click", () => syncSpreadState(activeSpread + 1));

  catalogSearch.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderCatalog();
  });

  searchClearBtn.addEventListener("click", () => {
    searchQuery = "";
    catalogSearch.value = "";
    renderCatalog();
    catalogSearch.focus();
  });

  document.addEventListener("click", (e) => {
    const turnEl = e.target.closest("[data-turn]");
    if (turnEl) {
      syncSpreadState(turnEl.dataset.turn === "next" ? activeSpread + 1 : activeSpread - 1);
      return;
    }

    const catBtn = e.target.closest("[data-cat]");
    if (catBtn) {
      activeCategory = catBtn.dataset.cat;
      renderCategoryTabs();
      renderCatalog();
      const target = document.getElementById("catalogStart");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    const resetBtn = e.target.closest("#resetFiltersBtn");
    if (resetBtn) {
      activeCategory = "all";
      searchQuery = "";
      catalogSearch.value = "";
      renderCategoryTabs();
      renderCatalog();
      return;
    }

    const filmEl = e.target.closest("[data-film-id]");
    if (filmEl) {
      openSpecimen(filmEl.dataset.filmId, true);
      return;
    }

    const itemEl = e.target.closest("[data-item-id]");
    if (itemEl) {
      openSpecimen(itemEl.dataset.itemId, false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches(".plate-item, .film-item, .spread-figure")) {
      e.preventDefault();
      e.target.click();
      return;
    }
    if (e.target.tagName === "INPUT") return;

    if (specimenDialog.open) {
      if (e.key === "ArrowLeft") stepSpecimen(-1);
      if (e.key === "ArrowRight") stepSpecimen(1);
      return;
    }
    if (e.key === "ArrowLeft") syncSpreadState(activeSpread - 1);
    if (e.key === "ArrowRight") syncSpreadState(activeSpread + 1);
  });

  window.addEventListener(
    "scroll",
    () => {
      backToTopBtn.hidden = window.scrollY < 520;
    },
    { passive: true }
  );

  backToTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Keep sticky discipline bar flush below header across all viewports
  const siteHeader = document.getElementById("top");
  function syncHeaderHeight() {
    if (siteHeader) {
      document.documentElement.style.setProperty("--header-h", `${siteHeader.offsetHeight}px`);
    }
  }
  syncHeaderHeight();
  window.addEventListener("resize", syncHeaderHeight, { passive: true });

  // Initial Render
  document.getElementById("headerTotalCount").textContent = String(DATA.items.length);
  document.getElementById("cueWorksCount").textContent = String(DATA.items.length);
  renderLookbook();
  renderCategoryTabs();
  renderCatalog();
})();
