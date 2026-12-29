/*
Author: Aidan Puller
Created: 13-12-2026
Updated: 28-12-2026
*/

document.addEventListener("DOMContentLoaded", () => {
  const feedEl = document.getElementById("feed");
  const filterNavEl = document.getElementById("category-filters");
  const totalPhotosEl = document.getElementById("total-photos");
  const backToTopBtn = document.getElementById("back-to-top");
  const toastEl = document.getElementById("toast");
  const copyEmailBtn = document.getElementById("copy-email");

  document.getElementById("year").textContent = new Date().getFullYear();

  copyEmailBtn?.addEventListener("click", () => {
    const email = copyEmailBtn.dataset.email || copyEmailBtn.textContent.trim();
    copyShareLink(email, "Email copied");
  });

  // Lightbox elements
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxTitle = document.getElementById("lightbox-title");
  const lightboxDetails = document.getElementById("lightbox-details");
  const lightboxLocation = document.getElementById("lightbox-location");
  const lightboxDescription = document.getElementById("lightbox-description");
  const lightboxCounter = document.getElementById("lightbox-counter");
  const lightboxShare = document.getElementById("lightbox-share");
  const lightboxDownload = document.getElementById("lightbox-download");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");
  const lightboxThumbs = document.getElementById("lightbox-thumbs");

  lightboxImg.draggable = false;

  const LOCATION_PIN_SVG = `
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
      <circle cx="12" cy="10" r="3"></circle>
    </svg>
  `;

  function setLocationContent(el, locationText) {
    el.innerHTML = LOCATION_PIN_SVG;
    const textSpan = document.createElement("span");
    textSpan.textContent = locationText;
    el.appendChild(textSpan);
  }

  let activeCategory = "All";
  let currentColCount = getColCount();
  let activeTrackSyncs = [];
  let lightboxState = { images: [], index: 0, title: "", postSlug: "" };
  let toastTimer = null;
  const preloadedUrls = new Set();

  // Lightbox zoom & pan state
  const ZOOM_SCALE = 2.5;
  const zoomState = {
    scale: 1,
    x: 0,
    y: 0,
    dragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0
  };
  let ignoreNextClick = false;

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function slugify(text) {
    return (
      String(text || "untitled")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "post"
    );
  }

  function getPostSlug(post) {
    return post.slug ? slugify(post.slug) : slugify(post.title);
  }

  // Convert local full-res image paths to their matching web/ preview path
  function toWebSrc(src) {
    if (!src || src.startsWith("data:") || /^https?:\/\//i.test(src) || src.includes("/web/")) {
      return src;
    }
    const lastSlash = src.lastIndexOf("/");
    const dir = lastSlash === -1 ? "" : `${src.slice(0, lastSlash)}/`;
    const file = (lastSlash === -1 ? src : src.slice(lastSlash + 1)).replace(/\.[^.]+$/, ".jpg");
    return `${dir}web/${file}`;
  }

  // Normalize image entries so posts.js accepts strings and { src, fullSrc, alt, details, description, location }
  function normalizeImages(post) {
    const raw = post.images || [];
    const defaultDetails = post.details || "";
    const defaultLocation = post.location ? String(post.location).trim() : "";

    return raw.map((item, idx) => {
      const isStr = typeof item === "string";
      const rawSrc = isStr ? item : item.src;
      const hasExplicitFull = !isStr && Boolean(item.fullSrc);
      const imageLocation =
        !isStr && item.location !== undefined
          ? String(item.location).trim()
          : defaultLocation;

      return {
        src: hasExplicitFull ? rawSrc : toWebSrc(rawSrc),
        fullSrc: hasExplicitFull ? item.fullSrc : rawSrc,
        alt: (!isStr && item.alt) || `${post.title || "Photograph"} (${idx + 1} of ${raw.length})`,
        details: (!isStr && item.details) ?? defaultDetails,
        description: (!isStr && item.description) || "",
        location: imageLocation
      };
    });
  }

  // Auto capitalize tags for display and filtering
  function getPostTags(post) {
    const raw = post.tags ?? post.category;
    if (!raw) return [];
    const list = Array.isArray(raw) ? raw : [raw];
    return [
      ...new Set(
        list
          .map((t) => String(t).trim())
          .filter(Boolean)
          .map((t) => t.replace(/\b\w/g, (c) => c.toUpperCase()))
      )
    ];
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

  function getDownloadFilename(src) {
    const rawName = (src || "").split("/").pop().split("?")[0] || "photo.jpg";
    try {
      return decodeURIComponent(rawName);
    } catch {
      return rawName;
    }
  }

  // URL builders & toast helper for shareable links
  function buildShareUrl({ tag, post, photo } = {}) {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";

    if (post) {
      url.searchParams.set("post", post);
      if (photo && photo > 0) {
        url.searchParams.set("photo", String(photo));
      }
    } else if (tag && tag !== "All") {
      url.searchParams.set("tag", tag);
    }

    return url.toString();
  }

  function syncUrlState(params) {
    try {
      history.replaceState(null, "", buildShareUrl(params));
    } catch {
      // Ignore if running directly from file://
    }
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("visible");
    }, 2000);
  }

  async function copyShareLink(url, label = "Link copied") {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        const input = document.createElement("textarea");
        input.value = url;
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
      }
      showToast(label);
    } catch {
      showToast("Could not copy link");
    }
  }

  function preloadImage(url) {
    if (!url || preloadedUrls.has(url)) return;
    preloadedUrls.add(url);
    const img = new Image();
    img.src = url;
  }

  function injectStructuredData() {
    const images = POSTS.flatMap((post) =>
      normalizeImages(post).map((img) => ({
        "@type": "ImageObject",
        name: post.title || "Photograph",
        description: img.description || img.alt || post.description || "",
        contentUrl: new URL(img.src, window.location.href).href,
        datePublished: post.date || undefined,
        contentLocation: img.location ? { "@type": "Place", name: img.location } : undefined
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

  // Count individual photos per collection so counts match the footer total
  // Count individual photos per collection so counts match the footer total
  function getCategoryCounts() {
    const photoCounts = { All: 0 };
    let highlightsCount = 0;

    POSTS.forEach((post) => {
      const count = (post.images || []).length;
      photoCounts.All += count;
      if (post.featured) {
        highlightsCount += count;
      }
      getPostTags(post).forEach((tag) => {
        if (tag.toLowerCase() === "highlights") return;
        photoCounts[tag] = (photoCounts[tag] || 0) + count;
      });
    });

    if (highlightsCount > 0) {
      photoCounts.Highlights = highlightsCount;
    }

    return photoCounts;
  }

 function renderFilters() {
    const photoCounts = getCategoryCounts();
    totalPhotosEl.textContent = `${photoCounts.All} ${photoCounts.All === 1 ? "photo" : "photos"}`;

    const hasHighlights = Boolean(photoCounts.Highlights);
    const categories = [
      "All",
      ...(hasHighlights ? ["Highlights"] : []),
      ...Object.keys(photoCounts)
        .filter((cat) => cat !== "All" && cat !== "Highlights")
        .sort((a, b) => photoCounts[b] - photoCounts[a] || a.localeCompare(b))
    ];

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
        syncUrlState({ tag: activeCategory });
        renderFilters();
        renderFeed();
      });

      filterNavEl.appendChild(btn);
    });
  }

  // Clean post card: photo -> title + date + share -> location -> overall caption (per-image captions live in lightbox only)
  function createPostCard(post, isPriorityPost = false) {
    const images = normalizeImages(post);
    const total = images.length;
    const postSlug = getPostSlug(post);
    const postLocation = post.location ? String(post.location).trim() : "";
    let currentIndex = 0;

    const article = document.createElement("article");
    article.className = "post-card";
    article.dataset.postSlug = postSlug;
    if (post.featured && activeCategory === "All") {
      article.classList.add("post-card--featured");
    }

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

      img.addEventListener("error", () => {
        if (img.dataset.fallbackApplied || imgData.src === imgData.fullSrc) return;
        img.dataset.fallbackApplied = "true";
        imgData.src = imgData.fullSrc;
        img.src = imgData.fullSrc;
      });

      // Skip lazy loading on the visible cover photo of the first two posts
      if (isPriorityPost && idx === 0) {
        img.loading = "eager";
        img.fetchPriority = "high";
      } else {
        img.loading = "lazy";
      }

      slideImgs.push(img);

      slide.addEventListener("click", () =>
        openLightbox(images, idx, post.title || "Untitled", postSlug)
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
        if (activeImg && activeImg.complete && activeImg.naturalHeight > 0) {
          track.style.height = `${activeImg.getBoundingClientRect().height}px`;
        } else {
          track.style.height = "";
        }
      };

      activeTrackSyncs.push(syncTrackHeight);

      slideImgs.forEach((img, idx) => {
        img.addEventListener("load", () => {
          if (idx === currentIndex) syncTrackHeight();
        });
      });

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

    // Title + Date + Share Button flush with image edges
    const header = document.createElement("div");
    header.className = "post-header";

    const titleEl = document.createElement("h2");
    titleEl.className = "post-title";
    titleEl.textContent = post.title || "Untitled";

    const headerRight = document.createElement("div");
    headerRight.className = "post-header-right";

    const dateEl = document.createElement("time");
    dateEl.className = "post-date";
    dateEl.dateTime = post.date || "";
    dateEl.textContent = formatDate(post.date);

    const shareBtn = document.createElement("button");
    shareBtn.type = "button";
    shareBtn.className = "post-share-btn";
    shareBtn.setAttribute("aria-label", `Copy link to ${post.title || "post"}`);
    shareBtn.title = "Copy link to post";
    shareBtn.innerHTML = `
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
      </svg>
    `;
    shareBtn.addEventListener("click", () => {
      const shareUrl = buildShareUrl({ post: postSlug });
      copyShareLink(shareUrl, "Post link copied");
    });

    headerRight.append(dateEl, shareBtn);
    header.append(titleEl, headerRight);
    article.appendChild(header);

    // Location (shown right above description)
    if (postLocation) {
      const locationEl = document.createElement("p");
      locationEl.className = "post-location";
      setLocationContent(locationEl, postLocation);
      article.appendChild(locationEl);
    }

    // Overall Post Caption
    if (post.description) {
      const descEl = document.createElement("p");
      descEl.className = "post-description";
      descEl.textContent = post.description;
      article.appendChild(descEl);
    }

    return article;
  }

  // Distribute newest posts across masonry columns, breaking for full-width featured posts
  function renderFeed() {
    feedEl.innerHTML = "";
    activeTrackSyncs = [];
    currentColCount = getColCount();

   const filtered = (
      activeCategory === "All"
        ? [...POSTS]
        : activeCategory === "Highlights"
          ? POSTS.filter((p) => Boolean(p.featured))
          : POSTS.filter((p) => getPostTags(p).includes(activeCategory))
    ).sort((a, b) => {
      const timeA = parseDate(a.date)?.getTime() || 0;
      const timeB = parseDate(b.date)?.getTime() || 0;
      return timeB - timeA;
    });

    let currentGroupCols = null;
    let groupIdx = 0;

    const ensureMasonryGroup = () => {
      if (currentGroupCols) return;
      const group = document.createElement("div");
      group.className = "masonry-group";
      currentGroupCols = [];

      for (let i = 0; i < currentColCount; i++) {
        const col = document.createElement("div");
        col.className = "masonry-col";
        currentGroupCols.push(col);
        group.appendChild(col);
      }

      feedEl.appendChild(group);
      groupIdx = 0;
    };

    filtered.forEach((post, idx) => {
      const isPriorityPost = idx < 2;
      const card = createPostCard(post, isPriorityPost);

     if (post.featured && activeCategory === "All" && currentColCount > 1) {
        currentGroupCols = null; // Close current 2-col group
        feedEl.appendChild(card); // Render full-width
      } else {
        ensureMasonryGroup();
        currentGroupCols[groupIdx % currentColCount].appendChild(card);
        groupIdx++;
      }
    });
  }

  // Re-render masonry across breakpoints, or re-sync carousel heights within the same breakpoint
  window.addEventListener("resize", () => {
    if (zoomState.scale > 1) resetZoom();

    const nextCols = getColCount();
    if (nextCols !== currentColCount) {
      renderFeed();
    } else {
      activeTrackSyncs.forEach((sync) => sync());
    }
  });

  // Back to top button visibility & scroll behavior
  const updateBackToTop = () => {
    if (!backToTopBtn) return;
    backToTopBtn.classList.toggle("visible", window.scrollY > 400);
  };

  window.addEventListener("scroll", updateBackToTop, { passive: true });
  backToTopBtn?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Lightbox (EXIF, location, per-image description, download, share, thumbnails, zoom/pan, preloading & touch swipes)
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

    if (exif.FocalLength) parts.push(`${Math.round(exif.FocalLength)}mm`);
    if (exif.FNumber) parts.push(`f/${Number(exif.FNumber.toFixed(1))}`);
    if (exif.ExposureTime) parts.push(formatExposureTime(exif.ExposureTime));
    if (exif.ISO) parts.push(`ISO ${exif.ISO}`);

    return parts.join(" · ");
  }

  async function readExifDetails(src) {
    if (!src || src.startsWith("data:") || typeof window.exifr === "undefined") {
      return "";
    }
    if (exifCache.has(src)) {
      return exifCache.get(src);
    }

    try {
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

  function getZoomBounds(scale) {
    const rect = lightboxImg.getBoundingClientRect();
    const baseW = lightboxImg.offsetWidth;
    const baseH = lightboxImg.offsetHeight;
    const cx = rect.left + rect.width / 2 - zoomState.x;
    const cy = rect.top + rect.height / 2 - zoomState.y;
    const scaledW = baseW * scale;
    const scaledH = baseH * scale;

    let minX, maxX, minY, maxY;
    if (scaledW <= window.innerWidth) {
      minX = maxX = window.innerWidth / 2 - cx;
    } else {
      minX = window.innerWidth - cx - scaledW / 2;
      maxX = scaledW / 2 - cx;
    }

    if (scaledH <= window.innerHeight) {
      minY = maxY = window.innerHeight / 2 - cy;
    } else {
      minY = window.innerHeight - cy - scaledH / 2;
      maxY = scaledH / 2 - cy;
    }

    return { cx, cy, minX, maxX, minY, maxY };
  }

  function applyZoomTransform() {
    if (zoomState.scale <= 1) {
      lightboxImg.style.transform = "";
      lightbox.classList.remove("zoomed");
    } else {
      lightboxImg.style.transform = `translate3d(${zoomState.x}px, ${zoomState.y}px, 0) scale(${zoomState.scale})`;
      lightbox.classList.add("zoomed");
    }
  }

  function resetZoom() {
    zoomState.scale = 1;
    zoomState.x = 0;
    zoomState.y = 0;
    zoomState.dragging = false;
    zoomState.moved = false;
    lightboxImg.classList.remove("dragging");
    applyZoomTransform();
  }

  function zoomInAt(clientX, clientY) {
    if (!lightboxImg.offsetWidth || !lightboxImg.offsetHeight) return;
    const { cx, cy, minX, maxX, minY, maxY } = getZoomBounds(ZOOM_SCALE);
    const rawX = (clientX - cx) * (1 - ZOOM_SCALE);
    const rawY = (clientY - cy) * (1 - ZOOM_SCALE);

    zoomState.scale = ZOOM_SCALE;
    zoomState.x = clamp(rawX, minX, maxX);
    zoomState.y = clamp(rawY, minY, maxY);
    applyZoomTransform();

    // Quietly upgrade to full-res while zoomed if currently showing the web/ preview
    const current = lightboxState.images[lightboxState.index];
    const activeRequestId = lightboxRequestId;
    if (current && current.fullSrc && current.src !== current.fullSrc) {
      const hiRes = new Image();
      hiRes.onload = () => {
        if (
          activeRequestId === lightboxRequestId &&
          lightbox.classList.contains("open") &&
          lightboxState.images[lightboxState.index] === current
        ) {
          current.src = current.fullSrc;
          lightboxImg.src = current.fullSrc;
        }
      };
      hiRes.src = current.fullSrc;
    }
  }

  function renderLightboxThumbs() {
    if (!lightboxThumbs) return;
    const { images } = lightboxState;
    lightboxThumbs.innerHTML = "";

    const hasMultiple = images.length > 1;
    lightbox.classList.toggle("has-thumbs", hasMultiple);
    lightboxThumbs.style.display = hasMultiple ? "flex" : "none";
    if (!hasMultiple) return;

    images.forEach((imgData, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lightbox-thumb";
      btn.setAttribute("aria-label", `View photo ${idx + 1} of ${images.length}`);

      const thumbImg = document.createElement("img");
      thumbImg.src = imgData.src;
      thumbImg.alt = "";
      thumbImg.loading = "lazy";
      thumbImg.addEventListener("error", () => {
        if (thumbImg.dataset.fallbackApplied || imgData.src === imgData.fullSrc) return;
        thumbImg.dataset.fallbackApplied = "true";
        thumbImg.src = imgData.fullSrc;
      });

      btn.appendChild(thumbImg);
      btn.addEventListener("click", () => {
        lightboxState.index = idx;
        updateLightbox();
      });

      lightboxThumbs.appendChild(btn);
    });
  }

  function syncActiveThumb() {
    if (!lightboxThumbs) return;
    const buttons = lightboxThumbs.querySelectorAll(".lightbox-thumb");
    buttons.forEach((btn, idx) => {
      const isActive = idx === lightboxState.index;
      btn.classList.toggle("active", isActive);
      if (isActive) {
        btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }
    });
  }

  async function updateLightbox() {
    resetZoom();

    const { images, index, title, postSlug } = lightboxState;
    const current = images[index];
    const requestId = ++lightboxRequestId;

    lightboxImg.src = current.src;
    lightboxImg.alt = current.alt;
    lightboxTitle.textContent = title;
    lightboxCounter.textContent = images.length > 1 ? `${index + 1} / ${images.length}` : "";

    // Sync browser URL to this exact photo
    if (postSlug) {
      syncUrlState({ post: postSlug, photo: index + 1 });
    }

    // Update download link (uses fullSrc when provided, otherwise src)
    const downloadUrl = current.fullSrc || current.src;
    lightboxDownload.href = downloadUrl;
    lightboxDownload.setAttribute("download", getDownloadFilename(downloadUrl));

    // Update location (uses image.location if set, otherwise inherits post.location)
    if (lightboxLocation) {
      if (current.location) {
        setLocationContent(lightboxLocation, current.location);
        lightboxLocation.style.display = "";
      } else {
        lightboxLocation.innerHTML = "";
        lightboxLocation.style.display = "none";
      }
    }

    // Update per-image description (visible only in lightbox)
    if (current.description) {
      lightboxDescription.textContent = current.description;
      lightboxDescription.style.display = "";
    } else {
      lightboxDescription.textContent = "";
      lightboxDescription.style.display = "none";
    }

    const isSingle = images.length <= 1;
    lightboxPrev.classList.toggle("hidden", isSingle);
    lightboxNext.classList.toggle("hidden", isSingle);
    syncActiveThumb();

    // Preload adjacent photos in the background
    if (images.length > 1) {
      const nextIdx = (index + 1) % images.length;
      const prevIdx = (index - 1 + images.length) % images.length;
      preloadImage(images[nextIdx].src);
      preloadImage(images[prevIdx].src);
    }

    // 1. Manual details override
    if (current.details) {
      lightboxDetails.textContent = current.details;
      lightboxDetails.style.display = "";
      return;
    }

    // 2. Auto-read EXIF from web preview, falling back to full-res if needed
    lightboxDetails.textContent = "";
    lightboxDetails.style.display = "none";

    let exifText = await readExifDetails(current.src);
    if (!exifText && current.fullSrc && current.fullSrc !== current.src) {
      exifText = await readExifDetails(current.fullSrc);
    }
    if (requestId !== lightboxRequestId) return;

    if (exifText) {
      lightboxDetails.textContent = exifText;
      lightboxDetails.style.display = "";
    }
  }

  function openLightbox(images, index, title, postSlug = "") {
    lightboxState = { images, index, title, postSlug };
    renderLightboxThumbs();
    updateLightbox();
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    resetZoom();
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    syncUrlState({ tag: activeCategory });
  }

  function stepLightbox(direction) {
    const total = lightboxState.images.length;
    if (total <= 1) return;
    lightboxState.index = (lightboxState.index + direction + total) % total;
    updateLightbox();
  }

  lightboxImg.addEventListener("error", () => {
    const current = lightboxState.images[lightboxState.index];
    if (!current || current.src === current.fullSrc) return;
    current.src = current.fullSrc;
    lightboxImg.src = current.fullSrc;
  });

  // Zoom click & drag-to-pan listeners
  lightboxImg.addEventListener("pointerdown", (e) => {
    if (zoomState.scale <= 1 || !e.isPrimary) return;
    if (e.pointerType === "mouse") {
      if (e.button !== 0) return;
      e.preventDefault();
    }

    zoomState.dragging = true;
    zoomState.moved = false;
    zoomState.startX = e.clientX;
    zoomState.startY = e.clientY;
    zoomState.originX = zoomState.x;
    zoomState.originY = zoomState.y;
    lightboxImg.classList.add("dragging");

    try {
      lightboxImg.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture isn't supported
    }
  });

  lightboxImg.addEventListener("pointermove", (e) => {
    if (!zoomState.dragging || !e.isPrimary) return;
    const dx = e.clientX - zoomState.startX;
    const dy = e.clientY - zoomState.startY;
    if (Math.hypot(dx, dy) > 5) {
      zoomState.moved = true;
    }

    const { minX, maxX, minY, maxY } = getZoomBounds(zoomState.scale);
    zoomState.x = clamp(zoomState.originX + dx, minX, maxX);
    zoomState.y = clamp(zoomState.originY + dy, minY, maxY);
    applyZoomTransform();
  });

  function endZoomDrag(e) {
    if (!zoomState.dragging) return;
    zoomState.dragging = false;
    lightboxImg.classList.remove("dragging");

    if (zoomState.moved) {
      ignoreNextClick = true;
      setTimeout(() => {
        ignoreNextClick = false;
      }, 50);
    }

    if (e && lightboxImg.hasPointerCapture?.(e.pointerId)) {
      try {
        lightboxImg.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  }

  lightboxImg.addEventListener("pointerup", endZoomDrag);
  lightboxImg.addEventListener("pointercancel", endZoomDrag);

  lightboxImg.addEventListener("click", (e) => {
    e.stopPropagation();
    if (ignoreNextClick) {
      ignoreNextClick = false;
      return;
    }
    if (zoomState.scale > 1) {
      resetZoom();
    } else {
      zoomInAt(e.clientX, e.clientY);
    }
  });

  lightboxClose.addEventListener("click", closeLightbox);
  lightboxPrev.addEventListener("click", () => stepLightbox(-1));
  lightboxNext.addEventListener("click", () => stepLightbox(1));

  lightboxShare.addEventListener("click", () => {
    const { postSlug, index } = lightboxState;
    const shareUrl = buildShareUrl({ post: postSlug, photo: index + 1 });
    copyShareLink(shareUrl, "Photo link copied");
  });

  lightbox.addEventListener("click", (e) => {
    if (ignoreNextClick) return;
    if (e.target === lightbox) {
      if (zoomState.scale > 1) {
        resetZoom();
      } else {
        closeLightbox();
      }
    }
  });

  // Keyboard navigation
  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("open")) return;
    if (e.key === "Escape") {
      if (zoomState.scale > 1) resetZoom();
      else closeLightbox();
    }
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });

  // Touch swipe gestures in lightbox (left/right = prev/next, down = close; disabled while zoomed)
  let touchStartX = 0;
  let touchStartY = 0;
  let trackingSwipe = false;

  lightbox.addEventListener(
    "touchstart",
    (e) => {
      if (
        !lightbox.classList.contains("open") ||
        zoomState.scale > 1 ||
        e.touches.length !== 1 ||
        e.target.closest("#lightbox-thumbs")
      ) {
        trackingSwipe = false;
        return;
      }
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      trackingSwipe = true;
    },
    { passive: true }
  );

  lightbox.addEventListener(
    "touchend",
    (e) => {
      if (!trackingSwipe || e.changedTouches.length !== 1) return;
      trackingSwipe = false;

      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (absX > 50 && absX > absY * 1.2) {
        stepLightbox(dx < 0 ? 1 : -1);
      } else if (dy > 80 && absY > absX * 1.4) {
        closeLightbox();
      }
    },
    { passive: true }
  );

  // Handle shared deep links on initial page load (?tag=..., ?post=..., &photo=...)
  function scrollToDeepLinkedCard(cardEl) {
    const col = cardEl.closest(".masonry-col");
    const pendingImgs = [];

    // Eager-load cover photos in the same column above (and including) the target card
    if (col) {
      for (const child of col.children) {
        const firstImg = child.querySelector(".carousel-slide img");
        if (firstImg) {
          firstImg.loading = "eager";
          if (!firstImg.complete) {
            pendingImgs.push(firstImg);
          }
        }
        if (child === cardEl) break;
      }
    }

    const scrollToCard = (behavior = "auto") => {
      cardEl.scrollIntoView({ behavior, block: "start" });
    };

    // Initial jump
    requestAnimationFrame(() => scrollToCard("auto"));

    if (pendingImgs.length === 0) return;

    let done = false;
    let remaining = pendingImgs.length;

    const cleanup = () => {
      if (done) return;
      done = true;
      observer?.disconnect();
      clearTimeout(safetyTimer);
      window.removeEventListener("wheel", cleanup);
      window.removeEventListener("touchstart", cleanup);
      window.removeEventListener("keydown", onUserKey);
    };

    const onUserKey = (e) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Space", "Home", "End"].includes(e.code)) {
        cleanup();
      }
    };

    // Stop adjusting if the user starts scrolling manually
    window.addEventListener("wheel", cleanup, { passive: true });
    window.addEventListener("touchstart", cleanup, { passive: true });
    window.addEventListener("keydown", onUserKey);

    // Re-align whenever the column grows as images/carousels settle
    const observer =
      typeof ResizeObserver !== "undefined" && col
        ? new ResizeObserver(() => {
            if (!done) scrollToCard("auto");
          })
        : null;
    observer?.observe(col);

    const onImgSettled = () => {
      if (done) return;
      requestAnimationFrame(() => {
        if (!done) scrollToCard("auto");
        remaining -= 1;
        if (remaining <= 0) {
          // One extra frame for syncTrackHeight(), then stop watching
          requestAnimationFrame(cleanup);
        }
      });
    };

    pendingImgs.forEach((img) => {
      img.addEventListener("load", onImgSettled, { once: true });
      img.addEventListener("error", onImgSettled, { once: true });
    });

    // Safety cutoff so it never hijacks scroll if an image stalls
    const safetyTimer = setTimeout(cleanup, 4000);
  }

  function applyInitialDeepLink() {
    const params = new URLSearchParams(window.location.search);
    const tagParam = params.get("tag");
    const postParam = params.get("post");
    const photoParam = parseInt(params.get("photo"), 10);

    if (tagParam) {
      const categories = Object.keys(getCategoryCounts());
      const matched = categories.find(
        (c) => c.toLowerCase() === tagParam.trim().toLowerCase()
      );
      if (matched) activeCategory = matched;
    }

    renderFilters();
    renderFeed();

    if (postParam) {
      const targetSlug = slugify(postParam);
      const targetPost = POSTS.find((p) => getPostSlug(p) === targetSlug);

      if (targetPost) {
        let cardEl = feedEl.querySelector(`[data-post-slug="${targetSlug}"]`);

        // If filtered out by a tag, switch back to All so the linked post is visible
        if (!cardEl && activeCategory !== "All") {
          activeCategory = "All";
          renderFilters();
          renderFeed();
          cardEl = feedEl.querySelector(`[data-post-slug="${targetSlug}"]`);
        }

        if (cardEl) {
          scrollToDeepLinkedCard(cardEl);
        }

        if (!Number.isNaN(photoParam) && photoParam >= 1) {
          const images = normalizeImages(targetPost);
          const photoIdx = Math.min(images.length - 1, Math.max(0, photoParam - 1));
          openLightbox(images, photoIdx, targetPost.title || "Untitled", targetSlug);
        }
      }
    }
  }

  applyInitialDeepLink();
  updateBackToTop();
  injectStructuredData();
});