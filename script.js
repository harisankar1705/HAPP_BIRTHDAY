const STORAGE_KEY = "ashwathi_bday_gallery_v1";

const photoInput = document.getElementById("photo-input");
const clearBtn = document.getElementById("clear-btn");
const confettiLayer = document.getElementById("confetti-layer");

const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCaption = document.getElementById("lightbox-caption");
const lightboxClose = document.getElementById("lightbox-close");

let activeSlotId = null;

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
    // Ignore storage quota errors cleanly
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
    document.querySelector(".note-body").textContent = state.noteBody;
  }
  if (state.noteSign !== undefined) {
    document.querySelector(".note-sign").textContent = state.noteSign;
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

// Photo upload & lightbox handlers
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

// Save editable notes
const noteBody = document.querySelector(".note-body");
const noteSign = document.querySelector(".note-sign");

noteBody.addEventListener("input", () => {
  const state = loadState();
  state.noteBody = noteBody.textContent;
  saveState(state);
});

noteSign.addEventListener("input", () => {
  const state = loadState();
  state.noteSign = noteSign.textContent;
  saveState(state);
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

// Lightbox close
function closeLightbox() {
  lightbox.hidden = true;
  lightboxImg.removeAttribute("src");
}

lightboxClose.addEventListener("click", closeLightbox);
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) closeLightbox();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !lightbox.hidden) closeLightbox();
});

// Continuous flower shower + rising love hearts in a timed series
const flowerSymbols = ["🌸", "🌷", "🌺", "💮", "❀", "✿", "🩷", "💗"];
const heartSymbols = ["♡", "♥", "💕", "💗", "💖", "🩷"];
let flowerIndex = 0;
let heartIndex = 0;

function spawnFlower(symbol, delay = 0) {
  const el = document.createElement("span");
  el.className = "confetti-piece";
  el.textContent = symbol;

  const size = 15 + Math.random() * 14;
  const duration = 5.5 + Math.random() * 4;
  const sway = (Math.random() > 0.5 ? 1 : -1) * (24 + Math.random() * 52);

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

  const size = 13 + Math.random() * 15;
  const duration = 6.5 + Math.random() * 4.5;
  const sway = (Math.random() > 0.5 ? 1 : -1) * (18 + Math.random() * 42);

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

function startLoveMotion() {
  // Initial staggered waves so the page feels alive immediately
  for (let i = 0; i < 8; i++) {
    spawnFlower(flowerSymbols[flowerIndex % flowerSymbols.length], i * 0.35);
    flowerIndex++;
  }
  for (let i = 0; i < 6; i++) {
    spawnRisingHeart(heartSymbols[heartIndex % heartSymbols.length], i * 0.55);
    heartIndex++;
  }

  // Continuous falling flowers every 550ms
  setInterval(() => {
    if (document.hidden) return;
    spawnFlower(flowerSymbols[flowerIndex % flowerSymbols.length]);
    flowerIndex++;
  }, 550);

  // Continuous rising love hearts every 900ms
  setInterval(() => {
    if (document.hidden) return;
    spawnRisingHeart(heartSymbols[heartIndex % heartSymbols.length]);
    heartIndex++;
  }, 900);

  // Subtle floating hearts trail when moving cursor / tapping anywhere
  let lastSparkle = 0;
  document.addEventListener("pointermove", (e) => {
    const now = Date.now();
    if (now - lastSparkle < 140) return;
    lastSparkle = now;
    spawnSparkleHeart(e.clientX, e.clientY);
  });

  document.addEventListener("pointerdown", (e) => {
    for (let i = 0; i < 4; i++) {
      spawnSparkleHeart(
        e.clientX + (Math.random() - 0.5) * 28,
        e.clientY + (Math.random() - 0.5) * 20
      );
    }
  });
}

// Reset button
clearBtn.addEventListener("click", () => {
  if (!confirm("Reset all uploaded photos and edited notes?")) return;
  localStorage.removeItem(STORAGE_KEY);
  location.reload();
});

restoreAll();
startLoveMotion();
