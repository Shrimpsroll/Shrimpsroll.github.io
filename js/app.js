document.addEventListener("DOMContentLoaded", () => {
  const feedEl = document.getElementById("feed");
  const filterNavEl = document.getElementById("category-filters");
  const totalPhotosEl = document.getElementById("total-photos");

  document.getElementById("year").textContent = new Date().getFullYear();

  // Lightbox elements
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxTitle = document.getElementById("lightbox-title");
  const lightboxDetails = document.getElementById("lightbox-details");
  const lightboxCounter = document.getElementById("lightbox-counter");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");

  let activeCategory = "All";
  let currentColCount = getColCount();
  let activeTrackSyncs = [];
  let lightboxState = { images: [], index: 0, title: "" };

  // Normalize image entries so posts.js accepts both strings and { src, alt, details }
  function normalizeImages(post) {
    const raw = post.images || [];
    const defaultDetails = post.details || "";

    return raw.map((item, idx) => {
      if (typeof item === "string") {
        return {
          src: item,
          alt: `${post.title || "Photograph"} (${idx + 1} of ${raw.length})`,
          details: defaultDetails
        };
      }
      return {
        src: item.src,
        alt: item.alt || `${post.title || "Photograph"} (${idx + 1} of ${raw.length})`,
        details: item.details ?? defaultDetails
      };
    });
  }

  function getPostTags(post) {
  const raw = post.tags ?? post.category;
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : [raw];
  return [...new Set(list.map((t) => String(t).trim()).filter(Boolean))];
}

  function getColCount() {
    return window.innerWidth <= 900 ? 1 : 2;
  }

  function parseDate(dateString) {
    if (!dateString) return null;
    const parts = String(dateString).trim().split(/[-/]/).map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;

    let year, month, day;
    if (parts[0] > 31) {
      // YYYY-MM-DD
      [year, month, day] = parts;
    } else {
      // DD-MM-YYYY, DD/MM/YYYY, or DD/MM/YY
      [day, month, year] = parts;
      if (year < 100) year += 2000;
    }

    return new Date(year, month - 1, day);
  }

  function formatDate(dateString) {
    const date = parseDate(dateString);
    if (!date) return dateString || "";
    return date.toLocaleDateString("en-AU", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  function injectStructuredData() {
    const images = POSTS.flatMap((post) =>
      normalizeImages(post).map((img) => ({
        "@type": "ImageObject",
        name: post.title || "Photograph",
        description: img.alt || post.description || "",
        contentUrl: new URL(img.src, window.location.href).href,
        datePublished: post.date || undefined
      }))
    );

    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "ImageGallery",
      name: document.title,
      url: window.location.href,
      associatedMedia: images
    });
    document.head.appendChild(script);
  }

  // Count individual PHOTOS per collection so counts match the footer total
  function renderFilters() {
    const photoCounts = { All: 0 };

    POSTS.forEach((post) => {
  const count = (post.images || []).length;
  photoCounts.All += count;
  getPostTags(post).forEach((tag) => {
    photoCounts[tag] = (photoCounts[tag] || 0) + count;
  });
});

    totalPhotosEl.textContent = `${photoCounts.All} ${photoCounts.All === 1 ? "photo" : "photos"}`;

    const categories = Object.keys(photoCounts);
    filterNavEl.innerHTML = "";

    categories.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `filter-btn${cat === activeCategory ? " active" : ""}`;

      const nameEl = document.createElement("span");
      nameEl.textContent = cat;

      const countEl = document.createElement("span");
      countEl.className = "filter-count";
      countEl.textContent = photoCounts[cat];

      btn.append(nameEl, countEl);
      btn.addEventListener("click", () => {
        activeCategory = cat;
        renderFilters();
        renderFeed();
      });

      filterNavEl.appendChild(btn);
    });
  }

  // Clean post card: photo -> title + date -> caption (no borders, dots, or grid EXIF)
  function createPostCard(post) {
    const images = normalizeImages(post);
    const total = images.length;
    let currentIndex = 0;

    const article = document.createElement("article");
    article.className = "post-card";

    // Carousel
    const carousel = document.createElement("div");
    carousel.className = "carousel";

    const track = document.createElement("div");
    track.className = "carousel-track";
    const slideImgs = [];

    images.forEach((imgData, idx) => {
      const slide = document.createElement("div");
      slide.className = "carousel-slide";

      const img = document.createElement("img");
      img.src = imgData.src;
      img.alt = imgData.alt;
      img.loading = "lazy";
      slideImgs.push(img);

      slide.addEventListener("click", () =>
        openLightbox(images, idx, post.title || "Untitled")
      );
      slide.appendChild(img);
      track.appendChild(slide);
    });

    carousel.appendChild(track);

    if (total > 1) {
      const counterEl = document.createElement("div");
      counterEl.className = "carousel-counter";
      counterEl.textContent = `1 / ${total}`;

      const prevBtn = document.createElement("button");
      prevBtn.type = "button";
      prevBtn.className = "carousel-arrow carousel-prev";
      prevBtn.setAttribute("aria-label", "Previous photo");
      prevBtn.innerHTML = "&#10094;";
      prevBtn.disabled = true;

      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "carousel-arrow carousel-next";
      nextBtn.setAttribute("aria-label", "Next photo");
      nextBtn.innerHTML = "&#10095;";

      carousel.append(counterEl, prevBtn, nextBtn);

      const syncTrackHeight = () => {
        const activeImg = slideImgs[currentIndex];
        if (activeImg && activeImg.offsetHeight > 0) {
          track.style.height = `${activeImg.offsetHeight}px`;
        }
      };

      activeTrackSyncs.push(syncTrackHeight);

      slideImgs.forEach((img, idx) => {
        img.addEventListener("load", () => {
          if (idx === currentIndex) syncTrackHeight();
        });
      });

      // Sync on initial render in case the first image is already cached
      requestAnimationFrame(syncTrackHeight);

      const updateUI = () => {
        counterEl.textContent = `${currentIndex + 1} / ${total}`;
        prevBtn.disabled = currentIndex === 0;
        nextBtn.disabled = currentIndex === total - 1;
        syncTrackHeight();
      };

      const goToSlide = (index) => {
        currentIndex = Math.max(0, Math.min(total - 1, index));
        track.scrollTo({
          left: currentIndex * track.clientWidth,
          behavior: "smooth"
        });
        updateUI();
      };

      prevBtn.addEventListener("click", () => goToSlide(currentIndex - 1));
      nextBtn.addEventListener("click", () => goToSlide(currentIndex + 1));

      let scrollTimer;
      track.addEventListener(
        "scroll",
        () => {
          clearTimeout(scrollTimer);
          scrollTimer = setTimeout(() => {
            if (!track.clientWidth) return;
            const synced = Math.round(track.scrollLeft / track.clientWidth);
            if (synced !== currentIndex) {
              currentIndex = synced;
              updateUI();
            }
          }, 60);
        },
        { passive: true }
      );
    }

    article.appendChild(carousel);

    // Title + Date flush with image edges
    const header = document.createElement("div");
    header.className = "post-header";

    const titleEl = document.createElement("h2");
    titleEl.className = "post-title";
    titleEl.textContent = post.title || "Untitled";

    const dateEl = document.createElement("time");
    dateEl.className = "post-date";
    dateEl.dateTime = post.date || "";
    dateEl.textContent = formatDate(post.date);

    header.append(titleEl, dateEl);
    article.appendChild(header);

    // Short Caption
    if (post.description) {
      const descEl = document.createElement("p");
      descEl.className = "post-description";
      descEl.textContent = post.description;
      article.appendChild(descEl);
    }

    return article;
  }

  // Distribute newest posts across masonry columns left-to-right
  function renderFeed() {
    feedEl.innerHTML = "";
    activeTrackSyncs = [];
    currentColCount = getColCount();

    const filtered = (
  activeCategory === "All"
    ? [...POSTS]
    : POSTS.filter((p) => getPostTags(p).includes(activeCategory))
).sort((a, b) => {
  const timeA = parseDate(a.date)?.getTime() || 0;
  const timeB = parseDate(b.date)?.getTime() || 0;
  return timeB - timeA;
});

    const columns = [];
    for (let i = 0; i < currentColCount; i++) {
      const col = document.createElement("div");
      col.className = "masonry-col";
      columns.push(col);
      feedEl.appendChild(col);
    }

    filtered.forEach((post, idx) => {
      columns[idx % currentColCount].appendChild(createPostCard(post));
    });
  }

  // Re-render masonry across breakpoints, or re-sync carousel heights within the same breakpoint
  window.addEventListener("resize", () => {
    const nextCols = getColCount();
    if (nextCols !== currentColCount) {
      renderFeed();
    } else {
      activeTrackSyncs.forEach((sync) => sync());
    }
  });

  // Lightbox (displays EXIF / camera details here)
  const exifCache = new Map();
  let lightboxRequestId = 0;

  function formatExposureTime(seconds) {
    if (!seconds || seconds <= 0) return "";
    if (seconds >= 0.4) {
      return `${Number(seconds.toFixed(1))}s`;
    }
    return `1/${Math.round(1 / seconds)}s`;
  }

  function formatExif(exif) {
    if (!exif) return "";
    const parts = [];

    if (exif.FocalLength) {
      parts.push(`${Math.round(exif.FocalLength)}mm`);
    }
    if (exif.FNumber) {
      parts.push(`f/${Number(exif.FNumber.toFixed(1))}`);
    }
    if (exif.ExposureTime) {
      parts.push(formatExposureTime(exif.ExposureTime));
    }
    if (exif.ISO) {
      parts.push(`ISO ${exif.ISO}`);
    }

    return parts.join(" · ");
  }

  async function readExifDetails(src) {
    // Skip inline SVG placeholders or if library didn't load
    if (!src || src.startsWith("data:") || typeof window.exifr === "undefined") {
      return "";
    }
    if (exifCache.has(src)) {
      return exifCache.get(src);
    }

    try {
      // Only parse the specific camera tags we need 
      const data = await window.exifr.parse(src, {
        tiff: true,
        xmp: true,
        pick: ["FocalLength", "FNumber", "ExposureTime", "ISO"]
      });
      const formatted = formatExif(data);
      exifCache.set(src, formatted);
      return formatted;
    } catch {
      exifCache.set(src, "");
      return "";
    }
  }

  async function updateLightbox() {
    const { images, index, title } = lightboxState;
    const current = images[index];
    const requestId = ++lightboxRequestId;

    lightboxImg.src = current.src;
    lightboxImg.alt = current.alt;
    lightboxTitle.textContent = title;
    lightboxCounter.textContent = images.length > 1 ? `${index + 1} / ${images.length}` : "";

    const isSingle = images.length <= 1;
    lightboxPrev.classList.toggle("hidden", isSingle);
    lightboxNext.classList.toggle("hidden", isSingle);

    // 1. If manually typed details in posts.js, use those as an override
    if (current.details) {
      lightboxDetails.textContent = current.details;
      lightboxDetails.style.display = "";
      return;
    }

    // 2. Otherwise read EXIF automatically from the photo file
    lightboxDetails.textContent = "";
    lightboxDetails.style.display = "none";

    const exifText = await readExifDetails(current.src);

    // Prevent an older request from overwriting if the user clicked Next quickly
    if (requestId !== lightboxRequestId) return;

    if (exifText) {
      lightboxDetails.textContent = exifText;
      lightboxDetails.style.display = "";
    }
  }

  function openLightbox(images, index, title) {
    lightboxState = { images, index, title };
    updateLightbox();
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function stepLightbox(direction) {
    const total = lightboxState.images.length;
    if (total <= 1) return;
    lightboxState.index = (lightboxState.index + direction + total) % total;
    updateLightbox();
  }

  lightboxClose.addEventListener("click", closeLightbox);
  lightboxPrev.addEventListener("click", () => stepLightbox(-1));
  lightboxNext.addEventListener("click", () => stepLightbox(1));

  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });

  renderFilters();
  renderFeed();
  injectStructuredData();
});