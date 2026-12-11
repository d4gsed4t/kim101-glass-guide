// V5.2 Zero-Pause Continuous 24fps Cinema Engine (55.75s + Infinite Living UTG Finale Loop)

const BEATS = [
  { startSec: 0.0, endSec: 7.4, label: '01 / 08 · SURFACE FLAW', navIdx: 0 },
  { startSec: 7.4, endSec: 12.4, label: '02 / 08 · MOLTEN KNO₃ BATH', navIdx: 2 },
  { startSec: 12.4, endSec: 17.6, label: '03 / 08 · ION EXCHANGE', navIdx: 2 },
  { startSec: 17.6, endSec: 24.4, label: '04 / 08 · COMPRESSION SKIN', navIdx: 2 },
  { startSec: 24.4, endSec: 30.8, label: '05 / 08 · POLARISCOPE', navIdx: 5 },
  { startSec: 30.8, endSec: 39.8, label: '06 / 08 · CRACK ARREST', navIdx: 5 },
  { startSec: 39.8, endSec: 46.8, label: '07 / 08 · NEXT-GEN GLASS', navIdx: 7 },
  { startSec: 46.8, endSec: 55.75, label: '08 / 08 · UTG FINALE', navIdx: 7 }
];

const FINALE_LOOP_START = 47.792;
const FINALE_LOOP_END = 55.62;

const cinemaEl = document.getElementById('cinema');
const detailsEl = document.getElementById('details');
const video = document.getElementById('film-video');
const btnPrev = document.getElementById('btn-prev');
const btnToggle = document.getElementById('btn-toggle');
const btnNext = document.getElementById('btn-next');
const dockStatusEl = document.getElementById('dock-status');
const mobileChapterEl = document.getElementById('chapter-indicator');
const beatEls = Array.from(document.querySelectorAll('.beat'));
const segFills = Array.from(document.querySelectorAll('.seg-btn .seg-fill'));
const segBtns = Array.from(document.querySelectorAll('.seg-btn'));
const navLinks = Array.from(document.querySelectorAll('.chap-nav .nav-link[data-beat-jump]'));
const refsNavLink = document.querySelector('.chap-nav .nav-refs');

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = {
  currentBeat: 0,
  inFinaleLoop: false,
  userPaused: prefersReducedMotion,
  autoPausedByScroll: false,
  rafId: 0
};

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function isPaused() {
  return state.userPaused || state.autoPausedByScroll;
}

function findBeatIndex(t) {
  if (state.inFinaleLoop) return BEATS.length - 1;
  for (let i = 0; i < BEATS.length; i++) {
    if (t < BEATS[i].endSec || i === BEATS.length - 1) return i;
  }
  return 0;
}

function updateToggleButton() {
  if (state.inFinaleLoop && !state.userPaused) {
    btnToggle.textContent = 'Replay ↺';
    btnToggle.setAttribute('aria-pressed', 'false');
    return;
  }
  if (state.userPaused) {
    btnToggle.textContent = 'Play';
    btnToggle.setAttribute('aria-pressed', 'true');
  } else {
    btnToggle.textContent = 'Pause';
    btnToggle.setAttribute('aria-pressed', 'false');
  }
}

function updateBeatsAndNav() {
  const beat = BEATS[state.currentBeat];
  for (let i = 0; i < beatEls.length; i++) {
    beatEls[i].classList.toggle('is-active', i === state.currentBeat);
  }

  if (dockStatusEl && dockStatusEl.textContent !== beat.label) {
    dockStatusEl.textContent = beat.label;
  }
  if (mobileChapterEl && mobileChapterEl.textContent !== beat.label) {
    mobileChapterEl.textContent = beat.label;
  }

  const detailsTop = detailsEl ? detailsEl.getBoundingClientRect().top : Infinity;
  const inDetails = detailsTop < window.innerHeight * 0.65;

  if (refsNavLink) {
    refsNavLink.classList.toggle('is-active', inDetails);
  }
  for (const link of navLinks) {
    const jumpIdx = Number(link.dataset.beatJump);
    link.classList.toggle('is-active', !inDetails && jumpIdx === beat.navIdx);
  }
}

function updateSegments() {
  if (state.inFinaleLoop) {
    for (let i = 0; i < segFills.length; i++) {
      segFills[i].style.width = '100%';
    }
    return;
  }

  const t = video.currentTime || 0;
  for (let i = 0; i < segFills.length; i++) {
    const b = BEATS[i];
    let pct = 0;
    if (i < state.currentBeat) {
      pct = 100;
    } else if (i === state.currentBeat) {
      const dur = Math.max(0.01, b.endSec - b.startSec);
      pct = clamp01((t - b.startSec) / dur) * 100;
    }
    segFills[i].style.width = `${pct.toFixed(2)}%`;
  }
}

function safePlay() {
  const p = video.play();
  if (p && typeof p.catch === 'function') {
    p.catch(() => {
      state.userPaused = true;
      updateToggleButton();
    });
  }
}

function goToBeat(idx) {
  const clamped = Math.max(0, Math.min(BEATS.length - 1, idx));
  state.inFinaleLoop = false;
  state.currentBeat = clamped;
  video.currentTime = BEATS[clamped].startSec;

  if (!isPaused()) {
    safePlay();
  } else {
    video.pause();
  }

  updateBeatsAndNav();
  updateSegments();
  updateToggleButton();
}

function togglePlayback() {
  if (state.inFinaleLoop && !state.userPaused) {
    goToBeat(0);
    return;
  }

  state.userPaused = !state.userPaused;
  if (state.userPaused) {
    video.pause();
  } else {
    safePlay();
  }
  updateToggleButton();
}

function tick() {
  if (!isPaused()) {
    if (video.paused && video.readyState >= 2 && !video.ended) {
      safePlay();
    }

    if (video.currentTime >= FINALE_LOOP_END || video.ended) {
      state.inFinaleLoop = true;
      video.currentTime = FINALE_LOOP_START;
      safePlay();
      updateToggleButton();
    }
  }

  const nextBeat = findBeatIndex(video.currentTime || 0);
  if (nextBeat !== state.currentBeat) {
    state.currentBeat = nextBeat;
    updateBeatsAndNav();
  }

  updateSegments();
  state.rafId = requestAnimationFrame(tick);
}

function bindEvents() {
  btnToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    togglePlayback();
  });

  btnPrev.addEventListener('click', (e) => {
    e.stopPropagation();
    const target = state.currentBeat > 0 ? state.currentBeat - 1 : 0;
    goToBeat(target);
  });

  btnNext.addEventListener('click', (e) => {
    e.stopPropagation();
    if (state.currentBeat < BEATS.length - 1) {
      goToBeat(state.currentBeat + 1);
    } else {
      state.userPaused = false;
      goToBeat(0);
    }
  });

  segBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = Number(btn.dataset.seg || 0);
      goToBeat(idx);
    });
  });

  document.querySelectorAll('[data-beat-jump]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const idx = Number(el.dataset.beatJump || 0);
      cinemaEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      goToBeat(idx);
    });
  });

  cinemaEl.addEventListener('click', (e) => {
    if (e.target.closest('a, button, .player-dock, .topbar')) return;
    togglePlayback();
  });

  window.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select')) return;
    if (e.code === 'Space') {
      const rect = cinemaEl.getBoundingClientRect();
      if (rect.bottom > window.innerHeight * 0.35) {
        e.preventDefault();
        togglePlayback();
      }
    } else if (e.code === 'ArrowRight') {
      if (state.currentBeat < BEATS.length - 1) {
        goToBeat(state.currentBeat + 1);
      }
    } else if (e.code === 'ArrowLeft') {
      if (state.currentBeat > 0) {
        goToBeat(state.currentBeat - 1);
      }
    }
  });

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visible = entry.isIntersecting && entry.intersectionRatio > 0.35;
        state.autoPausedByScroll = !visible;
        if (state.autoPausedByScroll) {
          video.pause();
        } else if (!state.userPaused) {
          safePlay();
        }
        updateBeatsAndNav();
      },
      { threshold: [0, 0.35, 0.7] }
    );
    obs.observe(cinemaEl);
  }

  window.addEventListener('scroll', updateBeatsAndNav, { passive: true });
}

function init() {
  bindEvents();
  video.playbackRate = 1.0;

  updateBeatsAndNav();
  updateSegments();
  updateToggleButton();

  if (!prefersReducedMotion) {
    if (video.readyState >= 2) {
      safePlay();
    } else {
      video.addEventListener(
        'canplay',
        () => {
          if (!isPaused()) safePlay();
        },
        { once: true }
      );
    }
  }

  state.rafId = requestAnimationFrame(tick);
}

// Lightweight inspection hook for automated verification
window.__v5 = {
  goToBeat(idx) {
    goToBeat(idx);
  },
  seekTo(sec) {
    state.inFinaleLoop = false;
    video.currentTime = Number(sec) || 0;
    state.currentBeat = findBeatIndex(video.currentTime);
    updateBeatsAndNav();
    updateSegments();
    updateToggleButton();
  },
  setPaused(paused) {
    state.userPaused = Boolean(paused);
    if (state.userPaused) {
      video.pause();
    } else {
      safePlay();
    }
    updateToggleButton();
  },
  getState() {
    return {
      currentBeat: state.currentBeat,
      inFinaleLoop: state.inFinaleLoop,
      paused: isPaused(),
      userPaused: state.userPaused,
      videoPaused: video.paused,
      currentTime: Number(video.currentTime.toFixed(3)),
      duration: Number((video.duration || 0).toFixed(3)),
      readyState: video.readyState,
      toggleText: btnToggle.textContent.trim()
    };
  },
  scrollToDetails() {
    detailsEl.scrollIntoView({ behavior: 'instant' });
    updateBeatsAndNav();
  }
};

init();
