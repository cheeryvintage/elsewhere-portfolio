(() => {
  "use strict";

  const dataNode = document.getElementById("page-data");
  if (!dataNode) return;

  let data;
  try {
    data = JSON.parse(dataNode.textContent);
  } catch (error) {
    return;
  }

  const pad = (value) => String(value).padStart(2, "0");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------
     Running head: current series / section
     ------------------------------------------------------------ */

  const sections = [...document.querySelectorAll("[data-series-section]")];
  const currentSeries = document.getElementById("currentSeries");
  const coverLabel = "Selected Works";
  let activeSeries = 0;
  let activeState = -1;
  let ticking = false;

  const updateActiveSeries = () => {
    ticking = false;
    if (!sections.length) return;

    const header = document.querySelector(".site-header");
    const headerH = header ? header.offsetHeight : 56;
    const probe = window.scrollY + headerH + 24;
    let nextActive = -1;

    sections.forEach((section, index) => {
      const top = section.getBoundingClientRect().top + window.scrollY;
      if (top <= probe) nextActive = index;
    });

    if (nextActive === activeState) return;
    activeState = nextActive;

    if (nextActive < 0) {
      activeSeries = 0;
      if (currentSeries) currentSeries.textContent = coverLabel;
      return;
    }

    activeSeries = nextActive;
    const section = sections[activeSeries];
    if (currentSeries) {
      currentSeries.textContent = `${section.dataset.number} — ${section.dataset.title}`;
    }
  };

  const requestActiveUpdate = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateActiveSeries);
  };

  window.addEventListener("scroll", requestActiveUpdate, { passive: true });
  window.addEventListener("resize", requestActiveUpdate);
  window.addEventListener("load", updateActiveSeries);
  updateActiveSeries();

  /* ------------------------------------------------------------
     Index dialog
     ------------------------------------------------------------ */

  const indexDialog = document.getElementById("indexDialog");
  const indexButton = document.getElementById("indexButton");
  const indexClose = document.getElementById("indexClose");
  const indexRows = [...document.querySelectorAll("[data-index-row]")];
  const indexPreview = document.getElementById("indexPreview");
  const indexPreviewNo = document.getElementById("indexPreviewNo");
  const indexPreviewTitle = document.getElementById("indexPreviewTitle");
  const indexPreviewEn = document.getElementById("indexPreviewEn");

  if (indexDialog && indexButton) {
    const setIndexPreview = (seriesIndex) => {
      const series = data.series[seriesIndex];
      if (!series || !indexPreview) return;

      indexPreview.srcset = `${series.coverSmall} ${series.coverSmallWidth}w, ${series.coverFull} ${series.coverWidth}w`;
      indexPreview.sizes = "(max-width: 900px) 1px, 34vw";
      indexPreview.src = series.coverSmall;
      indexPreview.alt = series.coverAlt;
      indexPreview.width = series.coverWidth;
      indexPreview.height = series.coverHeight;
      if (indexPreviewNo) indexPreviewNo.textContent = series.number;
      if (indexPreviewTitle) indexPreviewTitle.textContent = series.title;
      if (indexPreviewEn) indexPreviewEn.textContent = series.en;
    };

    const openIndex = () => {
      setIndexPreview(activeSeries);
      indexDialog.showModal();
      document.documentElement.classList.add("is-locked");
      if (indexClose) indexClose.focus({ preventScroll: true });
    };

    const closeIndex = () => indexDialog.close();

    indexButton.addEventListener("click", openIndex);
    if (indexClose) indexClose.addEventListener("click", closeIndex);

    indexDialog.addEventListener("close", () => {
      document.documentElement.classList.remove("is-locked");
    });

    indexDialog.addEventListener("click", (event) => {
      if (event.target === indexDialog) closeIndex();
    });

    indexRows.forEach((row, seriesIndex) => {
      row.addEventListener("mouseenter", () => setIndexPreview(seriesIndex));
      row.addEventListener("focus", () => setIndexPreview(seriesIndex));
      row.addEventListener("click", (event) => {
        event.preventDefault();
        const href = row.getAttribute("href");
        const target = href ? document.querySelector(href) : null;

        closeIndex();
        if (!target) return;

        window.setTimeout(() => {
          target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
          if (href) window.history.replaceState(null, "", href);
        }, 50);
      });
    });

    const preload = () => {
      data.series.forEach((series) => {
        const image = new Image();
        image.src = series.coverSmall;
      });
    };

    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(preload, { timeout: 2200 });
    } else {
      window.setTimeout(preload, 700);
    }
  }

  /* ------------------------------------------------------------
     Lightbox
     ------------------------------------------------------------ */

  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lbImg");
  const lbSeries = document.getElementById("lbSeries");
  const lbCount = document.getElementById("lbCount");
  const lbClose = document.getElementById("lbClose");
  const lbPrev = document.getElementById("lbPrev");
  const lbNext = document.getElementById("lbNext");
  const lbStage = document.getElementById("lbStage");

  if (lightbox && lbImg) {
    const images = data.images;
    let current = 0;

    const render = (index) => {
      current = ((index % images.length) + images.length) % images.length;
      const image = images[current];
      const series = data.series[image.series];

      lbImg.srcset = `${image.small} ${image.smallWidth}w, ${image.full} ${image.width}w`;
      lbImg.sizes = "min(92vw, 1600px)";
      lbImg.src = image.full;
      lbImg.alt = image.alt;
      lbImg.width = image.width;
      lbImg.height = image.height;
      if (lbSeries && series) lbSeries.textContent = `${series.number} — ${series.title}`;
      if (lbCount) lbCount.textContent = `${pad(current + 1)} / ${pad(images.length)}`;
    };

    const preload = (index) => {
      const image = images[((index % images.length) + images.length) % images.length];
      if (!image) return;
      const img = new Image();
      img.src = image.full;
    };

    const open = (index) => {
      render(index);
      if (!lightbox.open) {
        lightbox.showModal();
        document.documentElement.classList.add("is-locked");
      }
    };

    document.addEventListener("click", (event) => {
      const trigger = event.target.closest("[data-lightbox]");
      if (!trigger) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(Number(trigger.dataset.lightbox));
    });

    if (lbClose) lbClose.addEventListener("click", () => lightbox.close());
    if (lbPrev) lbPrev.addEventListener("click", () => render(current - 1));
    if (lbNext) lbNext.addEventListener("click", () => render(current + 1));

    lightbox.addEventListener("close", () => {
      document.documentElement.classList.remove("is-locked");
    });

    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) lightbox.close();
    });

    document.addEventListener("keydown", (event) => {
      if (!lightbox.open) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        render(current - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        render(current + 1);
      }
    });

    let startX = null;
    let startY = null;

    if (lbStage) {
      lbStage.addEventListener(
        "touchstart",
        (event) => {
          if (event.touches.length !== 1) return;
          startX = event.touches[0].clientX;
          startY = event.touches[0].clientY;
        },
        { passive: true }
      );

      lbStage.addEventListener(
        "touchend",
        (event) => {
          if (startX === null || !event.changedTouches.length) return;
          const touch = event.changedTouches[0];
          const dx = touch.clientX - startX;
          const dy = touch.clientY - startY;
          startX = null;
          startY = null;

          if (Math.abs(dx) < 48 || Math.abs(dx) <= Math.abs(dy)) return;
          render(current + (dx < 0 ? 1 : -1));
        },
        { passive: true }
      );
    }

    preload(0);
  }
})();
