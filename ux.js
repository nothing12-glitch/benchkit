/* Benchkit — UX enhancements: sounds, particles, celebrations, micro-interactions. */

const UX = (() => {
  let audioCtx = null;
  let soundsEnabled = true;
  let hapticsEnabled = true;
  let reducedMotion = false;

  function init() {
    reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stored = localStorage.getItem("benchkit:v2:ux");
    if (stored) {
      try {
        const cfg = JSON.parse(stored);
        soundsEnabled = cfg.sounds !== false;
        hapticsEnabled = cfg.haptics !== false;
      } catch (_) {}
    }
    document.addEventListener("click", ensureAudioContext, { once: true });
    document.addEventListener("keydown", ensureAudioContext, { once: true });
  }

  function ensureAudioContext() {
    if (!audioCtx && soundsEnabled) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  function toggleSounds(on) {
    soundsEnabled = on;
    if (on) ensureAudioContext();
    savePrefs();
  }

  function toggleHaptics(on) {
    hapticsEnabled = on;
    savePrefs();
  }

  function savePrefs() {
    localStorage.setItem("benchkit:v2:ux", JSON.stringify({ sounds: soundsEnabled, haptics: hapticsEnabled }));
  }

  /* ---------- Звуки (Web Audio API) ---------- */

  function playTone(freq, dur, type = "sine", vol = 0.08, when = 0) {
    if (!soundsEnabled || reducedMotion) return;
    ensureAudioContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime + when;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = vol;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  function playChord(notes, dur = 0.15, vol = 0.06) {
    notes.forEach((freq, i) => playTone(freq, dur, "sine", vol, i * 0.02));
  }

  // Звукові пресети
  const SFX = {
    click: () => playTone(880, 0.06, "square", 0.04),
    success: () => playChord([523.25, 659.25, 783.99, 1046.5], 0.25, 0.05),
    error: () => playTone(220, 0.3, "sawtooth", 0.07),
    warning: () => playTone(440, 0.15, "triangle", 0.06),
    levelUp: () => playChord([523.25, 659.25, 783.99, 1046.5, 1318.51], 0.4, 0.06),
    achievement: () => playChord([659.25, 880, 1046.5, 1318.51, 1567.98], 0.5, 0.05),
    typing: () => playTone(1200, 0.03, "sine", 0.015),
    pop: () => playTone(660, 0.08, "sine", 0.04),
    whoosh: () => {
      if (!soundsEnabled || reducedMotion) return;
      ensureAudioContext();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(200, now + 0.2);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    },
    sparkle: () => playChord([1318.51, 1567.98, 1760, 1975.53], 0.15, 0.03),
  };

  /* ---------- Вібрація (Haptics) ---------- */

  function vibrate(pattern) {
    if (!hapticsEnabled || reducedMotion) return;
    if (navigator.vibrate) navigator.vibrate(pattern);
  }

  const HAPTICS = {
    light: () => vibrate(10),
    medium: () => vibrate(20),
    heavy: () => vibrate([30, 10, 30]),
    success: () => vibrate([15, 10, 15, 10, 30]),
    error: () => vibrate([50, 30, 50]),
  };

  /* ---------- Частинки / конфетті ---------- */

  function createParticle(x, y, color, opts = {}) {
    const el = document.createElement("div");
    el.className = "ux-particle";
    const size = opts.size || 6 + Math.random() * 8;
    const duration = opts.duration || 800 + Math.random() * 400;
    const angle = opts.angle !== undefined ? opts.angle : Math.random() * Math.PI * 2;
    const velocity = opts.velocity || 50 + Math.random() * 100;
    const gravity = opts.gravity || 200;
    const spin = opts.spin || (Math.random() - 0.5) * 720;

    el.style.cssText = `
      position: fixed;
      left: ${x}px;
      top: ${y}px;
      width: ${size}px;
      height: ${size}px;
      background: ${color};
      border-radius: ${opts.round ? "50%" : "4px"};
      pointer-events: none;
      z-index: 9999;
      transform: translate(-50%, -50%) rotate(0deg);
      will-change: transform, opacity;
    `;

    document.body.appendChild(el);

    const start = performance.now();
    function animate(now) {
      const t = (now - start) / duration;
      if (t >= 1) {
        el.remove();
        return;
      }
      const ease = 1 - Math.pow(1 - t, 3);
      const dx = Math.cos(angle) * velocity * ease;
      const dy = Math.sin(angle) * velocity * ease + gravity * ease * ease;
      const rot = spin * ease;
      const op = 1 - t;
      el.style.transform = `translate(${dx - 50}%, ${dy - 50}%) rotate(${rot}deg)`;
      el.style.opacity = op;
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }

  function burst(x, y, colors, count = 18) {
    if (reducedMotion) return;
    for (let i = 0; i < count; i++) {
      setTimeout(() => createParticle(x, y, colors[Math.floor(Math.random() * colors)]), i * 15);
    }
  }

  function confetti(colors = ["#54dbc2", "#b4f46a", "#f2748c", "#77f8dd", "#ffd9e0"]) {
    if (reducedMotion) return;
    const w = window.innerWidth;
    for (let i = 0; i < 30; i++) {
      setTimeout(() => {
        const x = Math.random() * w;
        createParticle(x, -20, colors[Math.floor(Math.random() * colors.length)], {
          size: 8 + Math.random() * 6,
          duration: 2000 + Math.random() * 1000,
          angle: Math.PI / 2 + (Math.random() - 0.5) * 0.5,
          velocity: 100 + Math.random() * 150,
          gravity: 300,
          spin: (Math.random() - 0.5) * 360,
          round: Math.random() > 0.5,
        });
      }, i * 40);
    }
  }

  function celebration(centerX, centerY) {
    SFX.achievement();
    HAPTICS.success();
    confetti();
    burst(centerX, centerY, ["#54dbc2", "#b4f46a", "#f2748c", "#77f8dd"], 24);
    burst(centerX, centerY, ["#ffd9e0", "#d1e4fa", "#efeec3"], 12);
  }

  function miniCelebration(x, y) {
    SFX.success();
    HAPTICS.light();
    burst(x, y, ["#54dbc2", "#b4f46a", "#77f8dd"], 12);
  }

  /* ---------- Toast / Сповіщення з характером ---------- */

  let toastEl = null;
  function ensureToast() {
    if (toastEl) return toastEl;
    toastEl = document.createElement("div");
    toastEl.className = "ux-toast";
    toastEl.style.cssText = `
      position: fixed;
      bottom: 100px;
      left: 50%;
      transform: translateX(-50%) translateY(100px);
      padding: 14px 24px;
      border-radius: 16px;
      background: var(--md-inverse-surface);
      color: var(--md-inverse-on-surface);
      font: 500 14px/1 var(--font-ui);
      box-shadow: var(--elev-3);
      z-index: 10000;
      opacity: 0;
      transition: transform 0.4s cubic-bezier(.2,0,0,1), opacity 0.3s;
      display: flex;
      align-items: center;
      gap: 10px;
      max-width: 90vw;
    `;
    document.body.appendChild(toastEl);
    return toastEl;
  }

  function toast(text, kind = "info", duration = 2800) {
    if (reducedMotion) duration = 1500;
    const el = ensureToast();
    const icons = { info: "ℹ️", success: "✅", error: "❌", warning: "⚠️", celebrate: "🎉" };
    el.innerHTML = `<span>${icons[kind] || icons.info}</span><span>${text}</span>`;
    el.style.background =
      kind === "success" ? "var(--md-primary)" :
      kind === "error" ? "var(--md-error)" :
      kind === "warning" ? "var(--md-tertiary-container)" :
      "var(--md-inverse-surface)";
    el.style.color =
      kind === "success" ? "var(--md-on-primary)" :
      kind === "error" ? "var(--md-on-error)" :
      kind === "warning" ? "var(--md-on-tertiary-container)" :
      "var(--md-inverse-on-surface)";

    requestAnimationFrame(() => {
      el.style.opacity = "1";
      el.style.transform = "translateX(-50%) translateY(0)";
    });

    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateX(-50%) translateY(100px)";
    }, duration);
  }

  /* ---------- Onboarding / Тур ---------- */

  const TOUR_STEPS = [
    { selector: "#runBtn, #runBtnTop", text: { uk: "Тут запускаєш код. Або натисни <kbd>Ctrl</kbd>+<kbd>Enter</kbd>.", en: "Run your code here. Or press <kbd>Ctrl</kbd>+<kbd>Enter</kbd>." } },
    { selector: "#editor", text: { uk: "Monaco Editor — як у VS Code. Підсвітка, автозаповнення, форматинг.", en: "Monaco Editor — like VS Code. Highlighting, autocomplete, formatting." } },
    { selector: ".console", text: { uk: "Консоль показує результат. Помилки — простою мовою з підказками як виправити.", en: "Console shows output. Errors explained in plain words with fix tips." } },
    { selector: "#themeBtn", text: { uk: "Перемикай тему: авто / світла / темна.", en: "Switch theme: auto / light / dark." } },
    { selector: "#langBtn", text: { uk: "Зміни мову інтерфейсу: Українська / English.", en: "Change UI language: Ukrainian / English." } },
    { selector: ".side-nav, .bottom-bar", text: { uk: "Навігація: 🏠 Головна, ⌨️ Пісочниця, 🎓 Школа.", en: "Navigation: 🏠 Home, ⌨️ Playground, 🎓 School." } },
  ];

  let tourActive = false;
  let tourIndex = 0;
  let tourOverlay = null;
  let tourTooltip = null;
  let tourTarget = null;

  function startTour() {
    if (tourActive) return;
    tourActive = true;
    tourIndex = 0;
    buildTourUI();
    showTourStep(0);
  }

  function buildTourUI() {
    tourOverlay = document.createElement("div");
    tourOverlay.className = "ux-tour-overlay";
    tourOverlay.style.cssText = `
      position: fixed; inset: 0; z-index: 10001;
      background: rgba(0,20,16,.5);
      pointer-events: none;
      transition: opacity .3s;
    `;
    document.body.appendChild(tourOverlay);

    tourTooltip = document.createElement("div");
    tourTooltip.className = "ux-tour-tooltip";
    tourTooltip.style.cssText = `
      position: fixed; z-index: 10002; max-width: 320px;
      padding: 16px 20px; border-radius: 16px;
      background: var(--md-surface-high); color: var(--md-on-surface);
      box-shadow: var(--elev-3); font: 14px/1.5 var(--font-ui);
      pointer-events: auto; transition: all .3s cubic-bezier(.2,0,0,1);
      opacity: 0; transform: scale(.95) translateY(10px);
    `;
    tourTooltip.innerHTML = `
      <div class="ux-tour-content"></div>
      <div class="ux-tour-footer" style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding-top:12px;border-top:1px solid var(--md-outline-variant);">
        <span class="ux-tour-progress" style="font-size:12px;color:var(--md-on-surface-variant)"></span>
        <div style="display:flex;gap:8px;">
          <button class="btn text ux-tour-skip" style="min-height:36px;padding:0 16px;">Пропустити</button>
          <button class="btn ux-tour-prev" style="min-height:36px;padding:0 16px;">‹ Назад</button>
          <button class="btn ux-tour-next" style="min-height:36px;padding:0 16px;">Далі ›</button>
        </div>
      </div>
    `;
    document.body.appendChild(tourTooltip);

    tourTooltip.querySelector(".ux-tour-skip").onclick = endTour;
    tourTooltip.querySelector(".ux-tour-prev").onclick = () => showTourStep(tourIndex - 1);
    tourTooltip.querySelector(".ux-tour-next").onclick = () => showTourStep(tourIndex + 1);
  }

  function showTourStep(i) {
    if (i < 0) i = 0;
    if (i >= TOUR_STEPS.length) { endTour(); return; }
    tourIndex = i;
    const step = TOUR_STEPS[i];
    const target = document.querySelector(step.selector);
    if (!target) { showTourStep(i + 1); return; }

    tourTarget = target;
    const rect = target.getBoundingClientRect();
    const pad = 12;

    // Highlight target
    target.style.position = "relative";
    target.style.zIndex = "10003";
    target.style.boxShadow = "0 0 0 4px var(--md-primary), var(--elev-3)";
    target.style.borderRadius = "12px";
    target.style.transition = "box-shadow .3s, border-radius .3s";

    tourOverlay.style.opacity = "1";
    tourOverlay.style.pointerEvents = "auto";

    const content = tourTooltip.querySelector(".ux-tour-content");
    content.innerHTML = step.text[locale] || step.text.uk;
    tourTooltip.querySelector(".ux-tour-progress").textContent = `${i + 1} / ${TOUR_STEPS.length}`;

    const btnPrev = tourTooltip.querySelector(".ux-tour-prev");
    const btnNext = tourTooltip.querySelector(".ux-tour-next");
    btnPrev.style.display = i === 0 ? "none" : "inline-flex";
    btnNext.textContent = i === TOUR_STEPS.length - 1 ? (locale === "uk" ? "Завершити" : "Finish") : "Далі ›";

    // Position tooltip
    const ttRect = { width: 340, height: 180 };
    let left = rect.right + 20;
    let top = rect.top + (rect.height - ttRect.height) / 2;
    if (left + ttRect.width > window.innerWidth - 20) left = rect.left - ttRect.width - 20;
    if (top < 20) top = 20;
    if (top + ttRect.height > window.innerHeight - 20) top = window.innerHeight - ttRect.height - 20;

    tourTooltip.style.left = left + "px";
    tourTooltip.style.top = top + "px";
    tourTooltip.style.opacity = "1";
    tourTooltip.style.transform = "scale(1) translateY(0)";

    SFX.pop();
  }

  function endTour() {
    tourActive = false;
    if (tourTarget) {
      tourTarget.style.boxShadow = "";
      tourTarget.style.zIndex = "";
      tourTarget.style.borderRadius = "";
    }
    if (tourOverlay) tourOverlay.remove();
    if (tourTooltip) tourTooltip.remove();
    tourOverlay = tourTooltip = tourTarget = null;
    localStorage.setItem("benchkit:v2:tourDone", "1");
    SFX.whoosh();
  }

  function maybeStartTour() {
    if (localStorage.getItem("benchkit:v2:tourDone")) return;
    if (location.hash === "#/" || location.hash === "") {
      setTimeout(startTour, 800);
    }
  }

  /* ---------- Клавішні підказки (contextual hints) ---------- */

  function showShortcutHint(action) {
    const hints = {
      run: { uk: "💡 <kbd>Ctrl</kbd>+<kbd>Enter</kbd> — запустити", en: "💡 <kbd>Ctrl</kbd>+<kbd>Enter</kbd> — run" },
      save: { uk: "💡 <kbd>Ctrl</kbd>+<kbd>S</kbd> — завантажити файл", en: "💡 <kbd>Ctrl</kbd>+<kbd>S</kbd> — download file" },
      font: { uk: "💡 Кнопки A− / A+ змінюють розмір шрифту", en: "💡 A− / A+ buttons change font size" },
    };
    const hint = hints[action];
    if (hint) toast(hint[locale] || hint.uk, "info", 3500);
  }

  /* ---------- Анімація прогресу ---------- */

  function animateProgress(el, from, to, duration = 800) {
    if (reducedMotion) { el.style.width = to + "%"; return; }
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      const val = from + (to - from) * ease;
      el.style.width = val + "%";
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function animateCount(el, from, to, duration = 1000, suffix = "") {
    if (reducedMotion) { el.textContent = to + suffix; return; }
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      const val = Math.round(from + (to - from) * ease);
      el.textContent = val + suffix;
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- Стан запуску з фішкою ---------- */

  function setRunState(kind, text) {
    const status = document.getElementById("status");
    if (!status) return;
    status.className = "status " + kind;
    status.textContent = text;
    status.style.animation = "none";
    requestAnimationFrame(() => { status.style.animation = "pulse 1.5s ease-in-out infinite"; });
  }

  /* ---------- Експорт ---------- */

  return {
    init,
    toggleSounds,
    toggleHaptics,
    soundsEnabled: () => soundsEnabled,
    hapticsEnabled: () => hapticsEnabled,
    SFX,
    HAPTICS,
    toast,
    celebration,
    miniCelebration,
    confetti,
    burst,
    startTour,
    maybeStartTour,
    showShortcutHint,
    animateProgress,
    animateCount,
    setRunState,
    reducedMotion: () => reducedMotion,
  };
})();

/* CSS для турів і тостів (інлайново, щоб не залежати від styles.css) */
const uxStyles = document.createElement("style");
uxStyles.textContent = `
@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.6} }
.ux-tour-overlay { opacity: 0; }
.ux-tour-tooltip { opacity: 0; }
.ux-toast { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .ux-particle, .ux-tour-tooltip, .ux-toast { animation: none !important; transition: none !important; }
}
`;
document.head.appendChild(uxStyles);

// Auto-init
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", UX.init);
} else {
  UX.init();
}