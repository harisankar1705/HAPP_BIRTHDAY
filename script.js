const STORAGE_KEY = "ashwathi_bday_gallery_v1";

const pages = Array.from(document.querySelectorAll(".page"));
const dotBtns = Array.from(document.querySelectorAll(".dot-btn"));
const progressSegs = Array.from(document.querySelectorAll(".top-progress .seg"));
const prevBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");
const nextTriggers = document.querySelectorAll(".next-trigger");

const photoInput = document.getElementById("photo-input");
const clearBtn = document.getElementById("clear-btn");
const confettiLayer = document.getElementById("confetti-layer");

const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCaption = document.getElementById("lightbox-caption");
const lightboxClose = document.getElementById("lightbox-close");

let currentPage = 0;
let activeSlotId = null;

/* ===== Page-by-Page Navigation ===== */
function goToPage(targetIndex) {
  if (targetIndex < 0 || targetIndex >= pages.length || targetIndex === currentPage) {
    return;
  }

  const direction = targetIndex > currentPage ? "left" : "right";
  const outgoing = pages[currentPage];
  const incoming = pages[targetIndex];

  outgoing.classList.remove("active", "exit-left", "exit-right");
  outgoing.classList.add(direction === "left" ? "exit-left" : "exit-right");

  incoming.classList.remove("exit-left", "exit-right");
  incoming.style.transform = direction === "left" ? "translateX(48px) scale(0.95)" : "translateX(-48px) scale(0.95)";
  void incoming.offsetWidth; // Force reflow for smooth directional slide
  incoming.style.transform = "";
  incoming.classList.add("active");

  currentPage = targetIndex;
  updateNavUI();
  celebratePageTurn();
}

function updateNavUI() {
  prevBtn.disabled = currentPage === 0;
  nextBtn.innerHTML = currentPage === pages.length - 1 ? "↺" : "›";
  nextBtn.setAttribute(
    "aria-label",
    currentPage === pages.length - 1 ? "Replay from start" : "Next page"
  );

  dotBtns.forEach((dot, idx) => {
    dot.classList.toggle("active", idx === currentPage);
  });

  progressSegs.forEach((seg, idx) => {
    seg.classList.toggle("active", idx === currentPage);
    seg.classList.toggle("done", idx < currentPage);
  });
}

prevBtn.addEventListener("click", () => goToPage(currentPage - 1));
nextBtn.addEventListener("click", () => {
  if (currentPage === pages.length - 1) {
    goToPage(0);
  } else {
    goToPage(currentPage + 1);
  }
});

nextTriggers.forEach((btn) => {
  btn.addEventListener("click", () => goToPage(currentPage + 1));
});

dotBtns.forEach((btn) => {
  btn.addEventListener("click", () => goToPage(Number(btn.dataset.go)));
});

progressSegs.forEach((seg) => {
  seg.addEventListener("click", () => goToPage(Number(seg.dataset.go)));
});

// Keyboard navigation
document.addEventListener("keydown", (e) => {
  if (!lightbox.hidden) {
    if (e.key === "Escape") closeLightbox();
    return;
  }
  const tag = document.activeElement;
  if (tag && tag.isContentEditable) return;

  if (e.key === "ArrowRight") goToPage(currentPage + 1);
  if (e.key === "ArrowLeft") goToPage(currentPage - 1);
});

// Mobile swipe left/right
let touchStartX = 0;
let touchStartY = 0;

document.addEventListener("touchstart", (e) => {
  if (!lightbox.hidden) return;
  touchStartX = e.changedTouches[0].clientX;
  touchStartY = e.changedTouches[0].clientY;
}, { passive: true });

document.addEventListener("touchend", (e) => {
  if (!lightbox.hidden) return;
  if (document.activeElement && document.activeElement.isContentEditable) return;

  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;

  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    if (dx < 0) goToPage(currentPage + 1);
    else goToPage(currentPage - 1);
  }
}, { passive: true });

/* ===== Save / Restore Photos & Notes ===== */
function loadState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function applyPhoto(frame, dataUrl) {
  const slot = frame.querySelector(".photo-slot");
  const img = slot.querySelector("img");
  const placeholder = slot.querySelector(".placeholder");

  if (dataUrl) {
    img.src = dataUrl;
    img.hidden = false;
    placeholder.hidden = true;
    slot.classList.add("has-photo");
  } else {
    img.removeAttribute("src");
    img.hidden = true;
    placeholder.hidden = false;
    slot.classList.remove("has-photo");
  }
}

function restoreAll() {
  const state = loadState();

  document.querySelectorAll("[data-slot]").forEach((frame) => {
    const id = frame.dataset.slot;
    if (state.photos && state.photos[id]) {
      applyPhoto(frame, state.photos[id]);
    }
    const caption = frame.querySelector(".caption");
    if (caption && state.captions && state.captions[id] !== undefined) {
      caption.textContent = state.captions[id];
    }
  });

  if (state.noteBody !== undefined) {
    const nb = document.querySelector(".note-body");
    if (nb) nb.textContent = state.noteBody;
  }
  if (state.noteSign !== undefined) {
    const ns = document.querySelector(".note-sign");
    if (ns) ns.textContent = state.noteSign;
  }
  if (Array.isArray(state.stickyNotes)) {
    document.querySelectorAll(".sticky-note").forEach((el, idx) => {
      if (state.stickyNotes[idx] !== undefined) {
        const dot = el.querySelector(".dot");
        el.textContent = state.stickyNotes[idx];
        if (dot) el.prepend(dot);
      }
    });
  }
}

document.querySelectorAll("[data-slot]").forEach((frame) => {
  const id = frame.dataset.slot;
  const slot = frame.querySelector(".photo-slot");
  const replaceBtn = frame.querySelector(".replace-btn");
  const caption = frame.querySelector(".caption");

  const openPicker = () => {
    activeSlotId = id;
    photoInput.value = "";
    photoInput.click();
  };

  slot.addEventListener("click", (e) => {
    if (e.target === replaceBtn) return;
    if (slot.classList.contains("has-photo")) {
      const img = slot.querySelector("img");
      lightboxImg.src = img.src;
      lightboxCaption.textContent = caption ? caption.textContent : "";
      lightbox.hidden = false;
    } else {
      openPicker();
    }
  });

  slot.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPicker();
    }
  });

  if (replaceBtn) {
    replaceBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openPicker();
    });
  }

  if (caption) {
    caption.addEventListener("input", () => {
      const state = loadState();
      state.captions = state.captions || {};
      state.captions[id] = caption.textContent;
      saveState(state);
    });
  }
});

photoInput.addEventListener("change", () => {
  const file = photoInput.files && photoInput.files[0];
  if (!file || !activeSlotId) return;

  const reader = new FileReader();
  reader.onload = () => {
    const dataUrl = reader.result;
    const frame = document.querySelector(`[data-slot="${activeSlotId}"]`);
    if (frame) {
      applyPhoto(frame, dataUrl);
      const state = loadState();
      state.photos = state.photos || {};
      state.photos[activeSlotId] = dataUrl;
      saveState(state);
    }
  };
  reader.readAsDataURL(file);
});

const noteBodyEl = document.querySelector(".note-body");
if (noteBodyEl) {
  noteBodyEl.addEventListener("input", (e) => {
    const state = loadState();
    state.noteBody = e.target.textContent;
    saveState(state);
  });
}

const noteSignEl = document.querySelector(".note-sign");
if (noteSignEl) {
  noteSignEl.addEventListener("input", (e) => {
    const state = loadState();
    state.noteSign = e.target.textContent;
    saveState(state);
  });
}

/* ===== Yes / No Romantic Questions ===== */
document.querySelectorAll(".question-card").forEach((card) => {
  const yesBtn = card.querySelector(".yes-btn");
  const noBtn = card.querySelector(".no-btn");
  const replyEl = card.querySelector(".yn-reply");
  let dodgeCount = 0;

  if (yesBtn) {
    yesBtn.addEventListener("click", () => {
      replyEl.textContent = yesBtn.dataset.reply || "Yay! ♡";
      if (noBtn) noBtn.style.transform = "";
      for (let i = 0; i < 12; i++) {
        spawnFlower(flowerSymbols[(flowerIndex + i) % flowerSymbols.length], i * 0.05);
      }
      flowerIndex += 12;

      setTimeout(() => {
        if (currentPage < pages.length - 1) goToPage(currentPage + 1);
      }, 950);
    });
  }

  if (noBtn) {
    noBtn.addEventListener("click", () => {
      dodgeCount++;
      const dx = (Math.random() > 0.5 ? 1 : -1) * (18 + Math.random() * 28);
      const dy = (Math.random() - 0.5) * 20;
      const scale = Math.max(0.75, 1 - dodgeCount * 0.06);
      noBtn.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
      replyEl.textContent = noBtn.dataset.tease || "Try again ♡";
    });
  }
});

document.querySelectorAll(".sticky-note").forEach((el) => {
  el.addEventListener("input", () => {
    const state = loadState();
    state.stickyNotes = Array.from(document.querySelectorAll(".sticky-note")).map(
      (n) => n.textContent.trim()
    );
    saveState(state);
  });
});

/* ===== Lightbox ===== */
function closeLightbox() {
  lightbox.hidden = true;
  lightboxImg.removeAttribute("src");
}

lightboxClose.addEventListener("click", closeLightbox);
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) closeLightbox();
});

/* ===== Continuous Love & Flower Motion ===== */
const flowerSymbols = ["🌸", "🌷", "🌺", "💮", "❀", "✿", "🩷", "💗"];
const heartSymbols = ["♡", "♥", "💕", "💗", "💖", "🩷"];
let flowerIndex = 0;
let heartIndex = 0;

function spawnFlower(symbol, delay = 0) {
  const el = document.createElement("span");
  el.className = "confetti-piece";
  el.textContent = symbol;

  const size = 14 + Math.random() * 14;
  const duration = 5.2 + Math.random() * 4;
  const sway = (Math.random() > 0.5 ? 1 : -1) * (20 + Math.random() * 48);

  el.style.left = `${Math.random() * 100}vw`;
  el.style.fontSize = `${size}px`;
  el.style.setProperty("--sway", `${sway}px`);
  el.style.animationDuration = `${duration}s`;
  el.style.animationDelay = `${delay}s`;

  confettiLayer.appendChild(el);
  el.addEventListener("animationend", () => el.remove());
}

function spawnRisingHeart(symbol, delay = 0) {
  const el = document.createElement("span");
  el.className = "rising-heart";
  el.textContent = symbol;

  const size = 13 + Math.random() * 14;
  const duration = 6 + Math.random() * 4;
  const sway = (Math.random() > 0.5 ? 1 : -1) * (16 + Math.random() * 38);

  el.style.left = `${Math.random() * 100}vw`;
  el.style.fontSize = `${size}px`;
  el.style.setProperty("--sway", `${sway}px`);
  el.style.animationDuration = `${duration}s`;
  el.style.animationDelay = `${delay}s`;

  confettiLayer.appendChild(el);
  el.addEventListener("animationend", () => el.remove());
}

function spawnSparkleHeart(x, y) {
  const el = document.createElement("span");
  el.className = "sparkle-heart";
  el.textContent = heartSymbols[Math.floor(Math.random() * heartSymbols.length)];
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.setProperty("--dx", `${(Math.random() - 0.5) * 44}px`);
  confettiLayer.appendChild(el);
  el.addEventListener("animationend", () => el.remove());
}

function celebratePageTurn() {
  for (let i = 0; i < 4; i++) {
    spawnFlower(flowerSymbols[(flowerIndex + i) % flowerSymbols.length], i * 0.08);
  }
  flowerIndex += 4;
}

function startLoveMotion() {
  for (let i = 0; i < 8; i++) {
    spawnFlower(flowerSymbols[flowerIndex % flowerSymbols.length], i * 0.3);
    flowerIndex++;
  }
  for (let i = 0; i < 6; i++) {
    spawnRisingHeart(heartSymbols[heartIndex % heartSymbols.length], i * 0.45);
    heartIndex++;
  }

  setInterval(() => {
    if (document.hidden) return;
    spawnFlower(flowerSymbols[flowerIndex % flowerSymbols.length]);
    flowerIndex++;
  }, 520);

  setInterval(() => {
    if (document.hidden) return;
    spawnRisingHeart(heartSymbols[heartIndex % heartSymbols.length]);
    heartIndex++;
  }, 850);

  document.addEventListener("pointerdown", (e) => {
    for (let i = 0; i < 5; i++) {
      spawnSparkleHeart(
        e.clientX + (Math.random() - 0.5) * 30,
        e.clientY + (Math.random() - 0.5) * 24
      );
    }
  });
}

clearBtn.addEventListener("click", () => {
  if (!confirm("Reset all uploaded photos and edited notes?")) return;
  localStorage.removeItem(STORAGE_KEY);
  location.reload();
});

restoreAll();
updateNavUI();
startLoveMotion();
