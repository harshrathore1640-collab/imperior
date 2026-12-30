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
  const categoryPills = document.getElementById("categoryPills");
  const catalogCount = document.getElementById("catalogCount");
  const catalogSearch = document.getElementById("catalogSearch");
  const searchClearBtn = document.getElementById("searchClearBtn");
  const heroShowcase = document.getElementById("heroShowcase");
  const catalogSections = document.getElementById("catalogSections");
  const backToTopBtn = document.getElementById("backToTopBtn");

  // Specimen Lightbox DOM
  const specimenDialog = document.getElementById("specimenDialog");
  const specimenMediaPane = document.getElementById("specimenMediaPane");
  const specimenTilt = document.getElementById("specimenTilt");
  const specimenImg = document.getElementById("specimenImg");
  const specimenVideo = document.getElementById("specimenVideo");

  // 3D Lookbook Modal DOM
  const lookbookDialog = document.getElementById("lookbookDialog");
  const pagesRoot = document.getElementById("magazinePages");
  const lookbookMobileView = document.getElementById("lookbookMobileView");
  const lookbookSpreadTitle = document.getElementById("lookbookSpreadTitle");
  const lookbookCounter = document.getElementById("lookbookCounter");

  // State
  let activeCategory = "all";
  let searchQuery = "";
  let currentVisibleItems = [...DATA.items];
  let activeSpecimenId = null;
  let activeSpread = 0;

  // =========================================================================
  // ROBUST IMAGE LOADING (SUPPORTS BOTH ../imperial art main AND ./media)
  // =========================================================================
  function bindMediaEvents(rootEl) {
    rootEl.querySelectorAll("img[data-rel-path]").forEach((img) => {
      const box = img.closest(".plate-media, .hero-tile-media, .spread-photo-frame");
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
        if (box) box.classList.add("is-error");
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
  // HERO FEATURED HIGHLIGHTS (4 UNCROPPPED SIGNATURE PIECES)
  // =========================================================================
  function renderHeroShowcase() {
    const featured = [
      findItem("marble mandirs/WhatsApp Image 2026-12-26 at 11.12.03 PM.jpeg"),
      findItem("cnc work/c5.png"),
      findItem("Marble and Granite Bath Tubs/White Marble Tub in Sunlit Spa.png"),
      findItem("handicrafts/h11.jpeg")
    ];

    heroShowcase.innerHTML = featured
      .map(
        (it) => `
        <button class="hero-tile" type="button" data-item-id="${esc(it.id)}" aria-label="Inspect ${esc(it.title)}">
          <div class="hero-tile-media">
            ${imgTagHTML(it, true)}
          </div>
          <div class="hero-tile-meta">
            <strong>${esc(it.title)}</strong>
            <span>${esc(it.plate)}</span>
          </div>
        </button>
      `
      )
      .join("");

    bindMediaEvents(heroShowcase);
  }

  // =========================================================================
  // CATEGORY FILTER PILLS
  // =========================================================================
  function renderCategoryPills() {
    const pills = [
      `<button class="cat-pill ${activeCategory === "all" ? "active" : ""}" type="button" data-cat="all">All Works (${DATA.items.length})</button>`,
      ...DATA.categories.map((c) => {
        const count = DATA.items.filter((it) => it.category === c.id).length;
        return `<button class="cat-pill ${activeCategory === c.id ? "active" : ""}" type="button" data-cat="${esc(c.id)}">${esc(c.numeral)}. ${esc(c.name)} (${count})</button>`;
      }),
      `<button class="cat-pill ${activeCategory === "films" ? "active" : ""}" type="button" data-cat="films">Atelier Films (${DATA.films.length})</button>`
    ];
    categoryPills.innerHTML = pills.join("");
  }

  // =========================================================================
  // MAIN SCROLLABLE CATALOG RENDERER
  // =========================================================================
  function matchesQuery(obj, q) {
    if (!q) return true;
    const hay = `${obj.title} ${obj.french} ${obj.stone} ${obj.categoryName} ${obj.description} ${obj.plate}`.toLowerCase();
    return hay.includes(q);
  }

  function renderPlateCard(it, idx) {
    const eager = idx < 4;
    return `
      <article class="plate-card" data-item-id="${esc(it.id)}" tabindex="0" role="button" aria-label="Inspect ${esc(it.plate)} — ${esc(it.title)}">
        <div class="plate-media">
          <span class="plate-badge">${esc(it.plate)}</span>
          ${imgTagHTML(it, eager)}
          <span class="plate-zoom-hint">Inspect ↗</span>
        </div>
        <div class="plate-body">
          <span class="plate-stone">${esc(it.stone)}</span>
          <h3>${esc(it.title)}</h3>
          <p class="plate-desc">${esc(it.description)}</p>
          <div class="plate-foot">
            <span>${esc(it.categoryName)}</span>
            <strong>Details →</strong>
          </div>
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
          <div class="chapter-desc-block">
            <p>Walk-around footage inside our Makrana workshop showing freshly honed monolith bathtubs and hand-carved relief panels.</p>
            <span class="chapter-meta-badge">${films.length} Atelier Films</span>
          </div>
        </div>
        <div class="films-grid">
          ${films
            .map(
              (f) => `
              <article class="film-card" data-film-id="${esc(f.id)}" tabindex="0" role="button" aria-label="Watch ${esc(f.title)}">
                <div class="film-media">
                  <video src="${assetUrl(f.relPath)}#t=0.5" muted preload="metadata" playsinline></video>
                  <span class="film-play-badge">▶ Watch Film</span>
                </div>
                <div class="film-body">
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

      const startIndex = visibleItems.length;
      visibleItems.push(...items);

      htmlParts.push(`
        <section class="chapter-section" id="chapter-${esc(cat.id)}">
          <div class="chapter-header">
            <div>
              <span class="chapter-kicker">Chapter ${esc(cat.numeral)} · ${esc(cat.stoneSummary)}</span>
              <h2>${esc(cat.name)}</h2>
              <p class="chapter-french">${esc(cat.french)}</p>
            </div>
            <div class="chapter-desc-block">
              <p>${esc(cat.tagline)}</p>
              <span class="chapter-meta-badge">${items.length} ${items.length === 1 ? "Plate" : "Plates"}</span>
            </div>
          </div>
          <div class="plates-grid">
            ${items.map((it, i) => renderPlateCard(it, startIndex + i)).join("")}
          </div>
        </section>
      `);
    }

    // Include Atelier Films at the bottom of "All Works" (or when search matches them)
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
        <p>No plates matched "${esc(searchQuery)}". Try searching for Makrana, Mandirs, Onyx, Fountain, or reset filters.</p>
        <button class="btn-primary" type="button" id="resetFiltersBtn">Show All ${DATA.items.length} Works</button>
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
  // OPTIONAL 3D EDITORIAL LOOKBOOK (CLEAN UNCROPPED SPREADS)
  // =========================================================================
  function buildSpreads() {
    const pairs = [
      {
        title: "01 · Couverture & Atelier",
        leftItem: findItem("cnc work/c5.png"),
        rightItem: findItem("marble mandirs/WhatsApp Image 2026-12-26 at 11.12.03 PM.jpeg"),
        kicker: "Imperial Marble Arts · Est. 2001",
        heading: "L'Art de la Pierre",
        copy: "25 years of Makrana marble craftsmanship across mandirs, CNC architecture, monolith tubs, and pietra dura inlays."
      },
      {
        title: "02 · Marble Mandirs",
        leftItem: findItem("marble mandirs/WhatsApp Image 2026-12-25 at 4.14.01 PM (3).jpeg"),
        rightItem: findItem("marble mandirs/mandir1.jpeg"),
        kicker: "I · Sanctuaires Sacrés",
        heading: "Sacred Stone Sanctuaries",
        copy: "Carved from luminous Makrana blocks with backlit mandala backplates, cusped arches, and concealed pooja cabinetry."
      },
      {
        title: "03 · CNC & Jali Architecture",
        leftItem: findItem("cnc work/w3.png"),
        rightItem: findItem("cnc work/c2.png"),
        kicker: "II · Architecture",
        heading: "Pierced Jali & Sandstone",
        copy: "5-axis stone precision softened by master hand chisels — peacock toranas, jharokhas, and temple pilasters."
      },
      {
        title: "04 · Basins & Pedestals",
        leftItem: findItem("Countertop Marble & Granite Basins/WhatsApp Image 2026-12-25 at 4.13.32 PM (3).jpeg"),
        rightItem: findItem("Countertop Marble & Granite Basins/IMG-20261210-WA0055.jpg (2).jpeg"),
        kicker: "III · Vasques",
        heading: "Monolithic Stone Basins",
        copy: "Nero Marquina fluted pedestals, Baswada purple monoliths, and carved onyx lotus washbasins."
      },
      {
        title: "05 · Monolith Bath Tubs",
        leftItem: findItem("Marble and Granite Bath Tubs/Midnight Stone Bathtub in Sunlit Spa.png"),
        rightItem: findItem("Marble and Granite Bath Tubs/White Marble Tub in Sunlit Spa.png"),
        kicker: "IV · Bains Sculptés",
        heading: "Carved From One Block",
        copy: "Midnight Vein Stone, Carrara, and Verde Guatemala soaking vessels honed inside and out."
      },
      {
        title: "06 · Garden & Wall Fountains",
        leftItem: findItem("marble fountain and wall fountain/wall fountain.png"),
        rightItem: findItem("marble fountain and wall fountain/fountain.png"),
        kicker: "V · Fontaines",
        heading: "Cascades & Courtyard Water",
        copy: "Multi-tiered lotus fountains and illuminated stone waterfall feature walls."
      },
      {
        title: "07 · Inlay & Wall Cladding",
        leftItem: findItem("marble inlay flooring and wall cladding/wall 1.png"),
        rightItem: findItem("marble inlay flooring and wall cladding/floor inlay.png"),
        kicker: "VI · Marqueterie",
        heading: "Botanical Marquetry",
        copy: "Mother-of-pearl, lapis, malachite, and solid brass inlaid seamlessly into marble floors and walls."
      },
      {
        title: "08 · Handicrafts & Furniture",
        leftItem: findItem("handicrafts/h11.jpeg"),
        rightItem: findItem("handicrafts/h16.jpeg"),
        kicker: "VII · Objets d'Art",
        heading: "Bespoke Tables & Collectibles",
        copy: "Verde sphere tables, travertine dining consoles, pink onyx bowls, and collector marble chess sets."
      },
      {
        title: "09 · Modern Stone Art",
        leftItem: findItem("marble and granite modern art/h3.jpeg"),
        rightItem: findItem("marble and granite modern art/IMG-20261225-WA0021.jpg (1).jpeg"),
        kicker: "VIII · Sculptures",
        heading: "Contemporary Stone Forms",
        copy: "Organic gallery monoliths, twisting stone ribbons, and balanced Italian marble totems."
      },
      {
        title: "10 · Private Concierge",
        leftItem: findItem("cnc work/c1.png"),
        rightItem: findItem("marble inlay flooring and wall cladding/wall.png"),
        kicker: "Imperial Marble Arts · Makrana",
        heading: "Bespoke Commissions",
        copy: "Custom architectural dimensions crafted to order with worldwide crated delivery. +91 94604 06628."
      }
    ];

    return pairs.map((sp) => ({
      title: sp.title,
      left: `
        <div class="spread-page">
          <span class="spread-kicker">${esc(sp.kicker)}</span>
          <div class="spread-photo-frame" data-item-id="${esc(sp.leftItem.id)}" role="button" tabindex="0">
            ${imgTagHTML(sp.leftItem, true)}
          </div>
          <div class="spread-caption">
            <h4>${esc(sp.heading)}</h4>
            <p>${esc(sp.copy)}</p>
          </div>
        </div>
      `,
      right: `
        <div class="spread-page light-page">
          <span class="spread-kicker">${esc(sp.rightItem.plate)} · ${esc(sp.rightItem.stone)}</span>
          <div class="spread-photo-frame" data-item-id="${esc(sp.rightItem.id)}" role="button" tabindex="0">
            ${imgTagHTML(sp.rightItem, true)}
          </div>
          <div class="spread-caption">
            <h4>${esc(sp.rightItem.title)}</h4>
            <p>${esc(sp.rightItem.description)}</p>
          </div>
        </div>
      `
    }));
  }

  const SPREADS = buildSpreads();
  let lookbookRendered = false;

  function renderLookbook() {
    if (lookbookRendered) return;
    lookbookRendered = true;
    const sheetsCount = SPREADS.length - 1;
    let html = `<div class="pages_base_left">${SPREADS[0].left}</div>`;
    for (let i = 0; i < sheetsCount; i++) {
      html += `
        <div class="mag-sheet" data-sheet="${i}">
          <div class="mag-face mag-face-front">${SPREADS[i].right}</div>
          <div class="mag-face mag-face-back">${SPREADS[i + 1].left}</div>
        </div>
      `;
    }
    html += `<div class="pages_base_right">${SPREADS[SPREADS.length - 1].right}</div>`;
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

    lookbookSpreadTitle.textContent = SPREADS[activeSpread].title;
    lookbookCounter.textContent = `${activeSpread + 1} / ${SPREADS.length}`;
    if (lookbookMobileView) {
      lookbookMobileView.innerHTML = SPREADS[activeSpread].left + SPREADS[activeSpread].right;
      bindMediaEvents(lookbookMobileView);
    }
  }

  function openLookbook() {
    renderLookbook();
    if (!lookbookDialog.open) lookbookDialog.showModal();
  }

  document.getElementById("openLookbookBtn").addEventListener("click", openLookbook);
  document.getElementById("heroLookbookBtn").addEventListener("click", openLookbook);
  document.getElementById("lookbookPrevBtn").addEventListener("click", () => syncSpreadState(activeSpread - 1));
  document.getElementById("lookbookNextBtn").addEventListener("click", () => syncSpreadState(activeSpread + 1));
  document.getElementById("lookbookCloseBtn").addEventListener("click", () => lookbookDialog.close());
  lookbookDialog.addEventListener("click", (e) => {
    if (e.target === lookbookDialog) lookbookDialog.close();
  });

  // =========================================================================
  // INTERACTIONS, SEARCH, SCROLL TOP & KEYBOARD SUPPORT
  // =========================================================================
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
    const catBtn = e.target.closest("[data-cat]");
    if (catBtn) {
      activeCategory = catBtn.dataset.cat;
      renderCategoryPills();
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
      renderCategoryPills();
      renderCatalog();
      return;
    }

    const filmCard = e.target.closest("[data-film-id]");
    if (filmCard) {
      openSpecimen(filmCard.dataset.filmId, true);
      return;
    }

    const itemCard = e.target.closest("[data-item-id]");
    if (itemCard) {
      openSpecimen(itemCard.dataset.itemId, false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches(".plate-card, .film-card, .spread-photo-frame")) {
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

    if (lookbookDialog.open) {
      if (e.key === "ArrowLeft") syncSpreadState(activeSpread - 1);
      if (e.key === "ArrowRight") syncSpreadState(activeSpread + 1);
    }
  });

  window.addEventListener(
    "scroll",
    () => {
      backToTopBtn.hidden = window.scrollY < 450;
    },
    { passive: true }
  );

  backToTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Initial Render
  document.getElementById("heroWorksCount").textContent = String(DATA.items.length);
  document.getElementById("heroFilmsCount").textContent = String(DATA.films.length);
  renderHeroShowcase();
  renderCategoryPills();
  renderCatalog();
})();
