/**
 * ============================================================================
 * SHADOW-TRIAL.JS — Interactive Act of Shadow (Sephira -> Breather -> Qlipha / Springboard)
 * ============================================================================
 * 3-phase predictive allostasis trial mechanics:
 * - Step 0 (Sephira): transparent fluid Yod (י), light passes freely.
 * - Step 1 (Ignorance): accidental touch, Yod flushes crimson — tempting 'Again'.
 * - Step 2 (Error / Breather): adrenaline hunt — outer ring stays rock-solid while
 *   Yod (י) chaotically contracts/thickens and stretches the Lamed (ל) Bezier arcs.
 * - Step 3 (Intent / Lamed Check):
 *     * Autopilot entry -> Qlipha (violet shell lock) -> Grey mirrored layer seizure
 *       (gold shifts along Y-axis; grey Yod + Lameds inherit chaotic reflex twitch).
 *     * Held pause (Springboard) -> accumulated mass fires as a pure golden soliton.
 */
(() => {
  const root        = document.getElementById('shadow-trial');
  const arena       = document.getElementById('shadow-arena');
  const stage       = document.getElementById('shadow-stage');
  const yod         = document.getElementById('shadow-yod');
  const greyYod     = arena?.querySelector('.shadow-trial__grey-yod');
  const wingVideos  = Array.from(root?.querySelectorAll('.shadow-trial__wing-media') || []);
  const statePill   = document.getElementById('shadow-state-pill');
  const stepCounter = document.getElementById('shadow-step-counter');
  const densityVal  = document.getElementById('shadow-density-val');
  const densityBar  = document.getElementById('shadow-density-bar');
  const magVal      = document.getElementById('shadow-mag-val');
  const verdictEl   = document.getElementById('shadow-verdict');
  const whisperEl   = document.getElementById('shadow-whisper');
  const btnTouch    = document.getElementById('shadow-btn-touch');
  const btnSpring   = document.getElementById('shadow-btn-spring');
  const btnReset    = document.getElementById('shadow-btn-reset');
  const phaseCards  = Array.from(document.querySelectorAll('[data-phase-card]'));

  if (!root || !arena || !stage || !yod) return;

  const ARENA_STATES = [
    'shadow-trial__arena_state_sephira',
    'shadow-trial__arena_state_phase1',
    'shadow-trial__arena_state_breather',
    'shadow-trial__arena_state_qlipha',
    'shadow-trial__arena_state_grey',
    'shadow-trial__arena_state_spring'
  ];

  // Sigil geometry constants (viewBox 529.17 x 529.17)
  const CX = 264.58;
  const CY = 264.58;
  const R_OUTER = 167.25;
  const R_YOD_OUTER = 69.213;

  // --- Bezier Lamed Parser & Radial Tunnel Warp (outer ring stays completely static) ---
  function parseCubicPath(pathEl) {
    const originalD = pathEl.getAttribute('d').trim();
    const tokens = originalD.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g);
    const matrix = pathEl.transform.baseVal.consolidate().matrix;
    const invMatrix = matrix.inverse();

    let i = 0, cmd = '', cx = 0, cy = 0;
    const segments = [];
    const toGlobal = (x, y) => ({
      x: matrix.a * x + matrix.c * y + matrix.e,
      y: matrix.b * x + matrix.d * y + matrix.f
    });

    while (i < tokens.length) {
      if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
      if (cmd === 'm' || cmd === 'M') {
        const dx = parseFloat(tokens[i++]);
        const dy = parseFloat(tokens[i++]);
        cx = (cmd === 'm') ? cx + dx : dx;
        cy = (cmd === 'm') ? cy + dy : dy;
        segments.push({ type: 'M', pts: [toGlobal(cx, cy)] });
        cmd = (cmd === 'm') ? 'l' : 'L';
      } else if (cmd === 'c' || cmd === 'C') {
        const p1x = parseFloat(tokens[i++]), p1y = parseFloat(tokens[i++]);
        const p2x = parseFloat(tokens[i++]), p2y = parseFloat(tokens[i++]);
        const x   = parseFloat(tokens[i++]), y   = parseFloat(tokens[i++]);
        const g1p = toGlobal(cmd === 'c' ? cx + p1x : p1x, cmd === 'c' ? cy + p1y : p1y);
        const g2p = toGlobal(cmd === 'c' ? cx + p2x : p2x, cmd === 'c' ? cy + p2y : p2y);
        cx = (cmd === 'c') ? cx + x : x;
        cy = (cmd === 'c') ? cy + y : y;
        segments.push({ type: 'C', pts: [g1p, g2p, toGlobal(cx, cy)] });
      }
    }

    return { el: pathEl, originalD, segments, invMatrix };
  }

  const goldLameds = Array.from(arena.querySelectorAll('.shadow-trial__gold-lamed path')).map(parseCubicPath);
  const greyLameds = Array.from(arena.querySelectorAll('.shadow-trial__grey-lamed path')).map(parseCubicPath);

  function warpLamedsRadial(parsedList, newYodOuter) {
    parsedList.forEach((item) => {
      const m = item.invMatrix;
      let dOut = '';
      item.segments.forEach((seg) => {
        const mapped = seg.pts.map((pt) => {
          const dx = pt.x - CX;
          const dy = pt.y - CY;
          const r  = Math.hypot(dx, dy);
          let newR = r;
          if (r > 1 && r < R_OUTER) {
            const t = Math.max(0, Math.min(1, (r - R_YOD_OUTER) / (R_OUTER - R_YOD_OUTER)));
            newR = newYodOuter + Math.pow(t, 0.85) * (R_OUTER - newYodOuter);
          }
          const ratio = r > 0 ? newR / r : 1;
          const gx = CX + dx * ratio;
          const gy = CY + dy * ratio;
          return `${(m.a * gx + m.c * gy + m.e).toFixed(2)} ${(m.b * gx + m.d * gy + m.f).toFixed(2)}`;
        });
        if (seg.type === 'M') dOut += `M${mapped[0]} `;
        if (seg.type === 'C') dOut += `C${mapped[0]},${mapped[1]},${mapped[2]} `;
      });
      item.el.setAttribute('d', dOut + 'Z');
    });
  }

  function restoreLameds(parsedList) {
    parsedList.forEach((item) => item.el.setAttribute('d', item.originalD));
  }

  // Wrap inner vortex groups so we can scale them with pupil contraction without clashing with CSS spin
  function wrapVortex(selector) {
    const el = arena.querySelector(selector);
    if (!el || !el.parentNode) return null;
    const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    el.parentNode.insertBefore(wrap, el);
    wrap.appendChild(el);
    return wrap;
  }

  const goldVortexWrap = wrapVortex('.shadow-trial__gold-vortex');
  const greyVortexWrap = wrapVortex('.shadow-trial__grey-vortex');

  function setVortexScale(wrap, s) {
    if (!wrap) return;
    if (Math.abs(s - 1) < 0.002) {
      wrap.removeAttribute('transform');
    } else {
      wrap.setAttribute('transform', `translate(${CX} ${CY}) scale(${s.toFixed(4)}) translate(${-CX} ${-CY})`);
    }
  }

  // Current state: 'sephira' | 'phase1' | 'phase2' | 'qlipha' | 'grey' | 'spring'
  let mode = 'sephira';
  let isVisible = false;
  let rafId = null;
  let greyTimer = null;
  let springUnlockTimer = null;

  let curYodW = 7.5;
  let curGreyYodW = 10.666;
  let curGoldZoom = 0;
  let curGreyZoom = 0;
  let goldLamedWarped = false;
  let greyLamedWarped = false;
  let curDensity = 18;
  let curMag = 0;
  let isHoldingStage = false;

  function setArenaClass(stateName) {
    arena.classList.remove(...ARENA_STATES);
    arena.classList.add(`shadow-trial__arena_state_${stateName}`);
  }

  function highlightCard(stepNum, customClass = 'phase-card_state_active') {
    phaseCards.forEach((card) => {
      card.classList.remove('phase-card_state_active', 'phase-card_state_qlipha', 'phase-card_state_grey');
      if (Number(card.dataset.phaseCard) === stepNum) {
        card.classList.add(customClass);
      }
    });
  }

  function setWhisper(text) {
    if (!whisperEl) return;
    if (text) {
      whisperEl.textContent = text;
      whisperEl.classList.add('shadow-trial__whisper_visible_yes');
    } else {
      whisperEl.classList.remove('shadow-trial__whisper_visible_yes');
    }
  }

  // --- Phase Video Controller (Last-Command-Wins, non-blocking) ---
  const FALLBACK_VIDEO = './assets/LU_carbacks.webm';
  const PHASE_VIDEOS = {
    sephira: { src: './assets/aos_idle.webm', loop: true },
    phase1:  { src: './assets/aos_ph1.webm',  loop: false },
    phase2:  { src: './assets/aos_ph2.webm',  loop: true },
    qlipha:  { src: './assets/aos_ph3.webm',  loop: false },
    grey:    { src: './assets/aos_ph3.webm',  loop: false },
    spring:  { src: './assets/aos_idle.webm', loop: true }
  };

  let currentVideoSrc = '';

  function setWingVideo(phaseKey) {
    const cfg = PHASE_VIDEOS[phaseKey] || PHASE_VIDEOS.sephira;
    if (!wingVideos.length || currentVideoSrc === cfg.src) return;
    currentVideoSrc = cfg.src;

    wingVideos.forEach((vid) => {
      vid.onerror = () => {
        if (vid.getAttribute('src') !== FALLBACK_VIDEO) {
          vid.loop = true;
          vid.src = FALLBACK_VIDEO;
          vid.play().catch(() => {});
        }
      };
      vid.loop = cfg.loop;
      vid.src = cfg.src;
      vid.currentTime = 0;
      vid.play().catch(() => {});
    });
  }

  function clearTimers() {
    if (greyTimer) { clearTimeout(greyTimer); greyTimer = null; }
    if (springUnlockTimer) { clearTimeout(springUnlockTimer); springUnlockTimer = null; }
  }

  // --- Phase Transitions ---
  function tr(key, fallback) {
    return window.LILITH_I18N?.t(key, fallback) || fallback;
  }

  function applyShadowLocale() {
    const stepPrefix = tr('act4.stepPrefix', 'STEP');
    if (mode === 'sephira') {
      stepCounter.textContent = `${stepPrefix} 0 / 3`;
      verdictEl.textContent = tr('act4.verdictSephira', 'The Yod (י) pupil is transparent — light passes freely. Touch the sign to begin the trial.');
      btnTouch.textContent = tr('act4.btnTouch', 'Touch the Sign');
    } else if (mode === 'phase1') {
      stepCounter.textContent = `${stepPrefix} 1 / 3`;
      verdictEl.textContent = tr('act4.verdictPhase1', 'Accidental touch. Allostasis stays silent, the Mother lets the beam pass — quietly whispering: “Again.”');
      btnTouch.textContent = tr('act4.btnTouchAgain', 'Touch Again');
    } else if (mode === 'phase2') {
      stepCounter.textContent = `${stepPrefix} 2 / 3`;
      verdictEl.textContent = tr('act4.verdictPhase2', 'Repetition logged. Attention is trapped in a breather — Yod (י) grows heavy. Push on autopilot or hold the pause?');
      btnTouch.textContent = tr('act4.btnTouchHabit', 'Push Through (Habit)');
    } else if (mode === 'qlipha') {
      stepCounter.textContent = `${stepPrefix} 3 / 3`;
      verdictEl.textContent = tr('act4.verdictQlipha', 'Density hardened into a shell. Lilith smiled not kindly at all — dequantization...');
      setWhisper(tr('act4.whisperQlipha', 'QLIPHA // SHELL LOCKED'));
    } else if (mode === 'grey') {
      stepCounter.textContent = `${stepPrefix} 3 / 3`;
      verdictEl.textContent = tr('act4.verdictGrey', 'Gold faded. The grey mirrored contour seized the plane — shift into another dimension.');
    } else if (mode === 'spring') {
      stepCounter.textContent = `${stepPrefix} 3 / 3`;
      verdictEl.textContent = tr('act4.verdictSpring', 'Pause held. The mass accumulated on Yod (י) fired as a springboard — soliton exit with weight preserved.');
    }
  }

  window.addEventListener('lilith:lang', applyShadowLocale);

  function resetCycle() {
    clearTimers();
    mode = 'sephira';
    setArenaClass('sephira');
    highlightCard(0);
    setWhisper('');

    statePill.textContent = 'SEPHIRA // SOLITON';
    setWingVideo('sephira');
    btnTouch.hidden = false;
    btnTouch.disabled = false;
    btnSpring.hidden = true;
    applyShadowLocale();
  }

  function enterPhase1() {
    clearTimers();
    mode = 'phase1';
    setArenaClass('phase1');
    highlightCard(1);
    setWhisper('');

    statePill.textContent = 'PHASE I // IGNORANCE';
    setWingVideo('phase1');
    applyShadowLocale();
    btnSpring.hidden = true;
  }

  function enterPhase2() {
    clearTimers();
    mode = 'phase2';
    setArenaClass('breather');
    highlightCard(2);
    setWhisper('');

    statePill.textContent = 'PHASE II // BREATHER';
    setWingVideo('phase2');
    applyShadowLocale();
    btnSpring.hidden = true;

    // After 1.6s of conscious pause, the springboard window opens (soliton exit)
    springUnlockTimer = setTimeout(() => {
      if (mode === 'phase2') {
        btnSpring.hidden = false;
      }
    }, 1600);
  }

  function triggerQlipha() {
    clearTimers();
    mode = 'qlipha';
    setArenaClass('qlipha');
    highlightCard(3, 'phase-card_state_qlipha');
    statePill.textContent = 'PHASE III // QLIPHA';
    setWingVideo('qlipha');
    applyShadowLocale();
    btnTouch.disabled = true;
    btnSpring.hidden = true;

    // After a brief violet flash and unkind smile, the grey mirrored layer seizes the stage
    greyTimer = setTimeout(() => {
      if (mode !== 'qlipha') return;
      mode = 'grey';
      setArenaClass('grey');
      highlightCard(3, 'phase-card_state_grey');
      setWhisper('');

      statePill.textContent = 'UMBRA // OTHER DIMENSION';
      applyShadowLocale();
      btnTouch.hidden = true;
    }, 1750);
  }

  function triggerSpring() {
    clearTimers();
    mode = 'spring';
    setArenaClass('spring');
    highlightCard(3, 'phase-card_state_active');
    setWhisper('');

    statePill.textContent = 'SOLITON // SPRINGBOARD';
    setWingVideo('spring');
    applyShadowLocale();
    btnTouch.hidden = true;
    btnSpring.hidden = true;
  }

  function handleTouch() {
    if (mode === 'sephira') {
      enterPhase1();
    } else if (mode === 'phase1') {
      enterPhase2();
    } else if (mode === 'phase2') {
      triggerQlipha();
    } else if (mode === 'grey' || mode === 'spring') {
      resetCycle();
    }
  }

  btnTouch.addEventListener('click', handleTouch);
  stage.addEventListener('click', handleTouch);
  stage.addEventListener('pointerdown', () => { isHoldingStage = true; });
  window.addEventListener('pointerup', () => { isHoldingStage = false; });
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleTouch();
    }
  });
  btnSpring.addEventListener('click', triggerSpring);
  btnReset.addEventListener('click', resetCycle);

  // --- Yod Pupil, Lamed Tunnel Warp & Density Meter Animation ---
  function tick(nowMs) {
    if (!isVisible) {
      rafId = null;
      return;
    }

    const t = nowMs * 0.001;
    let targetW = 7.5;
    let targetGreyW = 10.666;
    let targetGoldZoom = 0;
    let targetGreyZoom = 0;
    let targetDensity = 18;

    // Controlled predator hunt: slower, irregular Bifurcation Twitch + Tunnel Optics (~0.8-1.5 beats/sec)
    const rawChaos = Math.sin(t * 1.9) * Math.cos(t * 3.1) + 0.45 * Math.sin(t * 4.7);
    const twitchSpike = rawChaos > 0.38 ? Math.min(1, (rawChaos - 0.38) * 1.65) : 0;
    const microFreeze = Math.sin(t * 1.15) > 0.72 ? 0.75 : 0;
    const huntChaos = Math.max(twitchSpike, microFreeze * (0.55 + 0.45 * Math.sin(t * 3.8)));

    if (mode === 'sephira') {
      targetW = 7.0 + Math.sin(t * 1.4) * 1.0;
      targetDensity = 16 + Math.sin(t * 1.4) * 4;
    } else if (mode === 'phase1') {
      targetW = 10.5 + Math.sin(t * 2.2) * 1.8;
      targetDensity = 38 + Math.sin(t * 2.2) * 6;
    } else if (mode === 'phase2') {
      // Breather: outer ring stays locked; Yod chaotically contracts/thickens and stretches Lameds
      targetW = 13.5 + huntChaos * 17.5;
      targetGoldZoom = huntChaos * 0.88;
      targetDensity = 72 + huntChaos * 22;
    } else if (mode === 'qlipha') {
      // Shell locked inward at maximum density
      targetW = 34.0;
      targetGoldZoom = 0.45;
      targetDensity = 100;
    } else if (mode === 'grey') {
      // Gold rests in Y-axis phase shift; grey Yod + Lameds inherit chaotic predator focus/defocus
      targetW = 10.5;
      targetGreyW = 11.5 + huntChaos * 15.5;
      targetGreyZoom = huntChaos * 0.78;
      targetDensity = 100;
    } else if (mode === 'spring') {
      // Clean transparent conduit after firing energy forward
      targetW = 5.4 + Math.sin(t * 2.0) * 0.6;
      targetDensity = 8;
    }

    const lerpGold = (mode === 'phase2') ? 0.18 : 0.12;
    const lerpGrey = (mode === 'grey') ? 0.16 : 0.12;

    curYodW += (targetW - curYodW) * lerpGold;
    curGreyYodW += (targetGreyW - curGreyYodW) * lerpGrey;
    curGoldZoom += (targetGoldZoom - curGoldZoom) * lerpGold;
    curGreyZoom += (targetGreyZoom - curGreyZoom) * lerpGrey;
    curDensity += (targetDensity - curDensity) * 0.14;

    // 1. Apply Yod contraction + thickness and Lamed radial stretching on GOLD layer
    const goldYodOuter = R_YOD_OUTER - curGoldZoom * 20.0;
    const goldR = Math.max(12, goldYodOuter - curYodW / 2);
    yod.setAttribute('stroke-width', curYodW.toFixed(2));
    yod.setAttribute('r', goldR.toFixed(2));
    setVortexScale(goldVortexWrap, 1.0 - curGoldZoom * 0.28);

    if (curGoldZoom > 0.005) {
      warpLamedsRadial(goldLameds, goldYodOuter);
      goldLamedWarped = true;
    } else if (goldLamedWarped) {
      restoreLameds(goldLameds);
      goldLamedWarped = false;
    }

    // 2. Apply Yod contraction + thickness and Lamed radial stretching on GREY layer
    if (greyYod) {
      const greyYodOuter = R_YOD_OUTER - curGreyZoom * 18.0;
      const greyR = Math.max(12, greyYodOuter - curGreyYodW / 2);
      greyYod.setAttribute('stroke-width', curGreyYodW.toFixed(2));
      greyYod.setAttribute('r', greyR.toFixed(2));
      setVortexScale(greyVortexWrap, 1.0 - curGreyZoom * 0.25);

      if (curGreyZoom > 0.005) {
        warpLamedsRadial(greyLameds, greyYodOuter);
        greyLamedWarped = true;
      } else if (greyLamedWarped) {
        restoreLameds(greyLameds);
        greyLamedWarped = false;
      }
    }

    // Breather Magnitude: rises while holding and during attention-trap phases
    let targetMag = 0.0;
    if (mode === 'phase1')      targetMag = 1.4 + (isHoldingStage ? 1.8 : 0);
    else if (mode === 'phase2') targetMag = 4.6 + huntChaos * 2.2 + (isHoldingStage ? 2.4 : 0);
    else if (mode === 'qlipha') targetMag = 9.4;
    else if (mode === 'grey')   targetMag = 6.8 + huntChaos * 0.9;
    else if (mode === 'spring') targetMag = 0.0;
    else                        targetMag = isHoldingStage ? 1.2 : 0.0;

    curMag += (targetMag - curMag) * 0.12;

    const pct = Math.max(0, Math.min(100, Math.round(curDensity)));
    if (densityVal) densityVal.textContent = `${pct}%`;
    if (densityBar) densityBar.style.width = `${pct}%`;
    if (magVal)     magVal.textContent     = `M ${curMag.toFixed(2)}`;

    rafId = requestAnimationFrame(tick);
  }

  const observer = new IntersectionObserver((entries) => {
    isVisible = entries[0].isIntersecting;
    if (isVisible && !rafId) {
      rafId = requestAnimationFrame(tick);
    }
  }, { threshold: 0.05 });

  setWingVideo('sephira');
  observer.observe(root);
})();
