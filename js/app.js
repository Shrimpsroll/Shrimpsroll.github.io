document.addEventListener("DOMContentLoaded", () => {
  const feedEl = document.getElementById("feed");
  const filterListEl = document.getElementById("category-filters");
  const activeFilterLabelEl = document.getElementById("active-filter-label");
  const visibleCountEl = document.getElementById("visible-count");
  const archiveStatsEl = document.getElementById("archive-stats");
  const sortToggleBtn = document.getElementById("sort-toggle");
  const densityBtns = document.querySelectorAll(".density-btn");
  const copyEmailBtn = document.getElementById("copy-email-btn");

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
  let newestFirst = true;
  let lightboxState = { images: [], index: 0, title: "", details: "" };

  // Copy email to clipboard with visual feedback
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener("click", async () => {
      const email = copyEmailBtn.dataset.email;
      if (!email) return;

      try {
        await navigator.clipboard.writeText(email);
      } catch {
        const temp = document.createElement("input");
        temp.value = email;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        temp.remove();
      }

      const original = copyEmailBtn.textContent;
      copyEmailBtn.textContent = "Copied!";
      copyEmailBtn.classList.add("copied");
      setTimeout(() => {
        copyEmailBtn.textContent = original;
        copyEmailBtn.classList.remove("copied");
      }, 1800);
    });
  }

  // Archive totals in sidebar footer
  const totalPhotos = POSTS.reduce((sum, p) => sum + (p.images ? p.images.length : 0), 0);
  archiveStatsEl.textContent = `${POSTS.length} POSTS // ${totalPhotos} FRAMES`;

  // Format YYYY-MM-DD cleanly without timezone shifting
  function formatDate(dateString) {
    if (!dateString) return "";
    const parts = dateString.split("-");
    if (parts.length !== 3) return dateString;
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return date
      .toLocaleDateString("en-AU", { day: "2-digit", month: "short", year: "numeric" })
      .toUpperCase();
  }

  // Render sidebar category filters with live counts
  function renderFilters() {
    const counts = { All: POSTS.length };
    POSTS.forEach((post) => {
      if (post.category) {
        counts[post.category] = (counts[post.category] || 0) + 1;
      }
    });

    const categories = Object.keys(counts);
    filterListEl.innerHTML = "";

    categories.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `filter-btn${cat === activeCategory ? " active" : ""}`;

      const nameSpan = document.createElement("span");
      nameSpan.textContent = cat;

      const countSpan = document.createElement("span");
      countSpan.className = "filter-count";
      countSpan.textContent = String(counts[cat]).padStart(2, "0");

      btn.append(nameSpan, countSpan);
      btn.addEventListener("click", () => {
        activeCategory = cat;
        renderFilters();
        renderFeed();
      });

      filterListEl.appendChild(btn);
    });
  }

  // Create a single editorial post card with swipeable carousel
  function createPostCard(post, displayNumber) {
    const images = post.images || [];
    const total = images.length;
    let currentIndex = 0;

    const article = document.createElement("article");
    article.className = "post-card";

    // Header
    const header = document.createElement("div");
    header.className = "post-header";

    const titleWrap = document.createElement("div");
    titleWrap.className = "post-title-wrap";

    const indexEl = document.createElement("span");
    indexEl.className = "post-index";
    indexEl.textContent = `#${String(displayNumber).padStart(2, "0")}`;

    const titleEl = document.createElement("h2");
    titleEl.className = "post-title";
    titleEl.textContent = post.title || "Untitled";

    titleWrap.append(indexEl, titleEl);

    const dateEl = document.createElement("time");
    dateEl.className = "post-date";
    dateEl.dateTime = post.date || "";
    dateEl.textContent = formatDate(post.date);

    header.append(titleWrap, dateEl);
    article.appendChild(header);

    // Carousel
    const carousel = document.createElement("div");
    carousel.className = "carousel";

    const track = document.createElement("div");
    track.className = "carousel-track";

    images.forEach((src, idx) => {
      const slide = document.createElement("div");
      slide.className = "carousel-slide";

      const img = document.createElement("img");
      img.src = src;
      img.alt = `${post.title || "Photograph"} — frame ${idx + 1} of ${total}`;
      img.loading = "lazy";

      slide.addEventListener("click", () =>
        openLightbox(images, idx, post.title || "Untitled", post.details || "")
      );
      slide.appendChild(img);
      track.appendChild(slide);
    });

    carousel.appendChild(track);

    let dotsContainer;
    if (total > 1) {
      const counterEl = document.createElement("div");
      counterEl.className = "carousel-counter";
      counterEl.textContent = `01 / ${String(total).padStart(2, "0")}`;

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

      dotsContainer = document.createElement("div");
      dotsContainer.className = "carousel-dots";

      const dotButtons = [];
      for (let i = 0; i < total; i++) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = `carousel-dot${i === 0 ? " active" : ""}`;
        dot.setAttribute("aria-label", `Go to frame ${i + 1}`);
        dot.addEventListener("click", () => goToSlide(i));
        dotButtons.push(dot);
        dotsContainer.appendChild(dot);
      }

      const updateUI = () => {
        counterEl.textContent = `${String(currentIndex + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
        prevBtn.disabled = currentIndex === 0;
        nextBtn.disabled = currentIndex === total - 1;
        dotButtons.forEach((d, i) => d.classList.toggle("active", i === currentIndex));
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
    if (dotsContainer) article.appendChild(dotsContainer);

    // Body
    const body = document.createElement("div");
    body.className = "post-body";

    if (post.description) {
      const descEl = document.createElement("p");
      descEl.className = "post-description";
      descEl.textContent = post.description;
      body.appendChild(descEl);
    }

    if (post.details || post.category) {
      const metaRow = document.createElement("div");
      metaRow.className = "post-footer-meta";

      const detailsEl = document.createElement("span");
      detailsEl.className = "post-details";
      detailsEl.textContent = post.details || "";
      metaRow.appendChild(detailsEl);

      if (post.category) {
        const tagEl = document.createElement("span");
        tagEl.className = "post-tag";
        tagEl.textContent = post.category;
        metaRow.appendChild(tagEl);
      }

      body.appendChild(metaRow);
    }

    article.appendChild(body);
    return article;
  }

  function renderFeed() {
    feedEl.innerHTML = "";

    let postsToRender =
      activeCategory === "All"
        ? [...POSTS]
        : POSTS.filter((p) => p.category === activeCategory);

    postsToRender.sort((a, b) => {
      const dateA = a.date || "";
      const dateB = b.date || "";
      return newestFirst ? dateB.localeCompare(dateA) : dateA.localeCompare(dateB);
    });

    activeFilterLabelEl.textContent =
      activeCategory === "All" ? "All Posts" : activeCategory;
    visibleCountEl.textContent = `${postsToRender.length} ${postsToRender.length === 1 ? "ENTRY" : "ENTRIES"}`;

    postsToRender.forEach((post, idx) => {
      const displayNumber = newestFirst ? postsToRender.length - idx : idx + 1;
      feedEl.appendChild(createPostCard(post, displayNumber));
    });
  }

  // Sort toggle
  sortToggleBtn.addEventListener("click", () => {
    newestFirst = !newestFirst;
    sortToggleBtn.textContent = newestFirst ? "Newest First" : "Oldest First";
    renderFeed();
  });

  // 2-Column / 3-Column density toggle
  densityBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      densityBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const cols = btn.dataset.cols;
      feedEl.classList.toggle("cols-2", cols === "2");
      feedEl.classList.toggle("cols-3", cols === "3");
    });
  });

  // Lightbox logic
  function updateLightbox() {
    const { images, index, title, details } = lightboxState;
    lightboxImg.src = images[index];
    lightboxImg.alt = `${title} (${index + 1} of ${images.length})`;
    lightboxTitle.textContent = title;
    lightboxDetails.textContent = details;
    lightboxCounter.textContent =
      images.length > 1
        ? `${String(index + 1).padStart(2, "0")} / ${String(images.length).padStart(2, "0")}`
        : "";

    const isSingle = images.length <= 1;
    lightboxPrev.classList.toggle("hidden", isSingle);
    lightboxNext.classList.toggle("hidden", isSingle);
  }

  function openLightbox(images, index, title, details) {
    lightboxState = { images, index, title, details };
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
});