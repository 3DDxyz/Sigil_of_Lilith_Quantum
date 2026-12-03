/**
 * ============================================================================
 * GENESIS-ENGINE.JS — Interactive 00 -> 09 -> [9.99 | LILITH | 0] Sequencer (Act I)
 * ============================================================================
 * - Procedurally renders the 16 golden-ratio logarithmic spirals (phi = 1.618).
 * - Smoothly builds and stresses the final vector sigil across 11 phases (00-09 + 9.99 | LILITH | 0):
 *     00 Void -> 01 Sparks -> 02 Horizon + Opposing Lameds -> 03 Triangulation (Yod birth)
 *     -> 04 Equilibrium Yod -> 05 Drop into Yod -> 06 Golden Tav Soliton (Transmitter)
 *     -> 07 Limit of 7 (Centrifuge: 3x fast golden vortex w/ crimson glow, reddened Yod, stretching golden Lameds)
 *     -> 08 Breather · Automatism (Max Yod, crimson taut Lameds, violet vortex + half-strength silver beat strobe)
 *     -> 09 Rigid Converter (Golden sparks, crimson/silver core w/ violet bifurcation rim)
 *     -> 10 [9.99 | LILITH | 0] (Deep violet dequantization + silver twin & far boundary, 90° orthogonal gap).
 * - Syncs with scroll via IntersectionObserver, manual clicks, and i18n language switches.
 * - Auto-pauses rAF loop when Act I is outside the viewport.
 */
(() => {
  const root      = document.getElementById('genesis-seq');
  const stage     = document.getElementById('genesis-stage');
  const phiGrid   = document.getElementById('genesis-phi-grid');
  const yodEl     = document.getElementById('genesis-yod');
  const pillEl    = document.getElementById('genesis-phase-pill');
  const counterEl = document.getElementById('genesis-step-counter');
  const btnPrev   = document.getElementById('genesis-prev');
  const btnNext   = document.getElementById('genesis-next');
  const dotBtns   = Array.from(document.querySelectorAll('[data-genesis-dot]'));
  const stepCards = Array.from(document.querySelectorAll('[data-genesis-step]'));

  if (!root || !stage || !yodEl) return;

  const SVG_NS      = 'http://www.w3.org/2000/svg';
  const CX          = 264.58;
  const CY          = 264.58;
  const R_OUTER     = 167.25;
  const R_YOD_OUTER = 69.213;
  const PHI         = 1.61803398875;
  const MAX_STEP    = 10;

  // --- 1. Build 16 Golden Ratio Logarithmic Spirals (8 CW + 8 CCW) ---
  if (phiGrid) {
    const b = (2 * Math.log(PHI)) / Math.PI;
    const rStart = 10;
    const rMax = 250;
    const thetaMax = Math.log(rMax / rStart) / b;
    const sampleCount = 54;

    for (let dir of [1, -1]) {
      for (let k = 0; k < 8; k++) {
        const baseAngle = (k * Math.PI) / 4;
        let d = '';
        for (let s = 0; s <= sampleCount; s++) {
          const theta = (s / sampleCount) * thetaMax;
          const r = rStart * Math.exp(b * theta);
          const a = baseAngle + dir * theta;
          const x = CX + r * Math.cos(a);
          const y = CY + r * Math.sin(a);
          d += (s === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1) + ' ';
        }
        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('d', d.trim());
        path.setAttribute('class', 'genesis-seq__phi-spiral');
        phiGrid.appendChild(path);
      }
    }
  }

  // --- 2. Cubic Bezier Parser for Radial Lamed Tension (Steps 05-10) ---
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
        const x = parseFloat(tokens[i++]), y = parseFloat(tokens[i++]);
        const g1p = toGlobal(cmd === 'c' ? cx + p1x : p1x, cmd === 'c' ? cy + p1y : p1y);
        const g2p = toGlobal(cmd === 'c' ? cx + p2x : p2x, cmd === 'c' ? cy + p2y : p2y);
        cx = (cmd === 'c') ? cx + x : x;
        cy = (cmd === 'c') ? cy + y : y;
        segments.push({ type: 'C', pts: [g1p, g2p, toGlobal(cx, cy)] });
      }
    }

    return { el: pathEl, originalD, segments, invMatrix };
  }

  const lamedPaths = Array.from(stage.querySelectorAll('#genesis-lamed path, #genesis-violet-mirror-lamed path')).map(parseCubicPath);

  function warpLameds(newYodOuter, tensionExp) {
    lamedPaths.forEach((item) => {
      const m = item.invMatrix;
      let dOut = '';
      item.segments.forEach((seg) => {
        const mapped = seg.pts.map((pt) => {
          const dx = pt.x - CX;
          const dy = pt.y - CY;
          const r = Math.hypot(dx, dy);
          let newR = r;
          if (r > 1 && r < R_OUTER) {
            const t = Math.max(0, Math.min(1, (r - R_YOD_OUTER) / (R_OUTER - R_YOD_OUTER)));
            newR = newYodOuter + Math.pow(t, tensionExp) * (R_OUTER - newYodOuter);
          }
          const gx = r > 0.001 ? CX + (dx / r) * newR : pt.x;
          const gy = r > 0.001 ? CY + (dy / r) * newR : pt.y;
          return {
            x: m.a * gx + m.c * gy + m.e,
            y: m.b * gx + m.d * gy + m.f
          };
        });
        if (seg.type === 'M') {
          dOut += `M${mapped[0].x.toFixed(2)} ${mapped[0].y.toFixed(2)} `;
        } else {
          dOut += `C${mapped[0].x.toFixed(2)} ${mapped[0].y.toFixed(2)} ${mapped[1].x.toFixed(2)} ${mapped[1].y.toFixed(2)} ${mapped[2].x.toFixed(2)} ${mapped[2].y.toFixed(2)} `;
        }
      });
      item.el.setAttribute('d', dOut.trim());
    });
  }

  // --- 3. Step Targets (00..09 + 10 [9.99 | LILITH | 0]) ---
  const STEP_CONFIG = [
    { yodW: 6.5,  pull: 0.0, exp: 1.00, breathe: 0.0 }, // 00 Void
    { yodW: 6.5,  pull: 0.0, exp: 1.00, breathe: 0.0 }, // 01 Spark (Ace)
    { yodW: 6.5,  pull: 0.0, exp: 1.00, breathe: 0.0 }, // 02 Horizon + Opposing Lameds
    { yodW: 5.2,  pull: 0.0, exp: 1.00, breathe: 0.3 }, // 03 Triangulation (Yod birth)
    { yodW: 6.8,  pull: 0.0, exp: 1.00, breathe: 0.4 }, // 04 Equilibrium (Balanced Yod)
    { yodW: 6.8,  pull: 0.0, exp: 1.00, breathe: 0.5 }, // 05 Drop into Yod (same slender Yod as 04)
    { yodW: 13.0, pull: 0.0, exp: 1.00, breathe: 0.8 }, // 06 Golden Tav Soliton (dense stable Yod)
    { yodW: 16.5, pull: 3.4, exp: 0.82, breathe: 2.2 }, // 07 Limit of 7 (Centrifuge: fast golden vortex w/ red glow, red Yod, stretching golden Lameds)
    { yodW: 25.0, pull: 5.5, exp: 0.72, breathe: 2.6 }, // 08 Breather · Automatism (Max Yod, crimson Lameds, violet + silver beat strobe)
    { yodW: 25.5, pull: 5.8, exp: 0.70, breathe: 3.2 }, // 09 Rigid Converter (Golden sparks, crimson/silver w/ violet bifurcation rim)
    { yodW: 26.0, pull: 5.5, exp: 0.72, breathe: 1.8 }  // 10 [9.99 | LILITH | 0] (Deep violet Qlipha + silver twin & far boundary)
  ];

  const DEFAULT_PILLS = [
  "00 // VOID · φ LATTICE",
  "01 // SPARK · ACE",
  "02 // HORIZON + ARMS",
  "03 // TRIANGULATION · FOCUS",
  "04 // EQUILIBRIUM · FOCUS",
  "05 // CAVITY BREACH",
  "06 // RESONATOR · SOLITON",
  "07 // STRESS LIMIT · PHASE SLIP",
  "08 // BREATHER · AUTOMATISM",
  "09 // RIGID CONVERTER",
  "9.99 | LILITH | 0"
];

  let currentStep = 0;
  let curYodW = 6.5;
  let curPull = 0.0;
  let curExp = 1.0;
  let lastAppliedPull = -1;
  let manualLockUntil = 0;
  let isVisible = false;
  let rafId = null;

  function updateHud() {
    const i18n = window.LILITH_I18N;
    const pills = i18n?.t('act1.pills', DEFAULT_PILLS) || DEFAULT_PILLS;
    const prefix = i18n?.t('act1.stepPrefix', 'PHASE') || 'PHASE';
    if (pillEl) pillEl.textContent = pills[currentStep] || DEFAULT_PILLS[currentStep];
    if (counterEl) {
      counterEl.textContent = currentStep === MAX_STEP
        ? '9.99 | LILITH | 0'
        : `${prefix} 0${currentStep} / 09`;
    }
  }

  function setStep(idx, fromUserClick = false) {
    const clamped = Math.max(0, Math.min(MAX_STEP, Number(idx) || 0));
    currentStep = clamped;

    // Update stage modifier class
    for (let i = 0; i <= MAX_STEP; i++) {
      stage.classList.toggle(`genesis-seq__stage_step_${i}`, i === clamped);
    }

    // Highlight active step card & dot button
    stepCards.forEach((card) => {
      const s = Number(card.dataset.genesisStep);
      card.classList.toggle('genesis-step_state_active', s === clamped);
    });
    dotBtns.forEach((btn) => {
      const s = Number(btn.dataset.genesisDot);
      btn.classList.toggle('genesis-seq__dot_state_active', s === clamped);
      btn.setAttribute('aria-pressed', String(s === clamped));
    });

    if (btnPrev) btnPrev.disabled = clamped === 0;
    if (btnNext) btnNext.disabled = clamped === MAX_STEP;

    updateHud();

    if (fromUserClick) {
      manualLockUntil = performance.now() + 750;
    }
  }

  // Click bindings
  stepCards.forEach((card) => {
    card.addEventListener('click', () => {
      setStep(Number(card.dataset.genesisStep), true);
    });
  });

  dotBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetStep = Number(btn.dataset.genesisDot);
      setStep(targetStep, true);
      const targetCard = stepCards.find((c) => Number(c.dataset.genesisStep) === targetStep);
      if (targetCard) {
        targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  });

  if (btnPrev) {
    btnPrev.addEventListener('click', () => {
      const nextIdx = Math.max(0, currentStep - 1);
      setStep(nextIdx, true);
      const targetCard = stepCards.find((c) => Number(c.dataset.genesisStep) === nextIdx);
      if (targetCard) targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  if (btnNext) {
    btnNext.addEventListener('click', () => {
      const nextIdx = Math.min(MAX_STEP, currentStep + 1);
      setStep(nextIdx, true);
      const targetCard = stepCards.find((c) => Number(c.dataset.genesisStep) === nextIdx);
      if (targetCard) targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  // Scroll-spy for step cards
  if ('IntersectionObserver' in window) {
    const stepObserver = new IntersectionObserver(
      (entries) => {
        if (performance.now() < manualLockUntil) return;
        let best = null;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            if (!best || entry.intersectionRatio > best.intersectionRatio) {
              best = entry;
            }
          }
        });
        if (best) {
          const s = Number(best.target.dataset.genesisStep);
          if (s !== currentStep) setStep(s, false);
        }
      },
      { rootMargin: '-32% 0px -38% 0px', threshold: [0.25, 0.6, 0.9] }
    );
    stepCards.forEach((card) => stepObserver.observe(card));
  }

  // --- 4. Smooth Animation Loop (Yod breathing & Lamed radial tension) ---
  function tick(now) {
    if (!isVisible) {
      rafId = null;
      return;
    }

    const cfg = STEP_CONFIG[currentStep];
    const t = now * 0.001;

    let pulse = 0;
    if (currentStep === 6) {
      // Rhythmic charge -> release transmitter pulse (2.6s cycle synced with Step 06 Golden Tav)
      const ph = (t / 2.6) % 1;
      const wave = ph < 0.68
        ? Math.pow(ph / 0.68, 1.35)
        : Math.max(0, 1 - (ph - 0.68) / 0.22);
      pulse = (wave - 0.35) * 2.2;
    } else if (currentStep === 7) {
      // Overload pumping + phase slip stutter (1.15s cycle synced with arms & core slip)
      const ph = (t / 1.15) % 1;
      const wave = ph < 0.58
        ? Math.pow(ph / 0.58, 1.25)
        : ph < 0.70
          ? 0.52 + 0.38 * Math.sin(((ph - 0.58) / 0.12) * Math.PI)
          : Math.max(0, 1 - (ph - 0.70) / 0.25);
      pulse = (wave - 0.35) * 3.1;
    } else if (currentStep === 8) {
      // Coaxial breather pulse (0.88s cycle)
      const ph = (t / 0.88) % 1;
      const wave = ph < 0.68
        ? Math.pow(ph / 0.68, 1.35)
        : Math.max(0, 1 - (ph - 0.68) / 0.22);
      pulse = (wave - 0.35) * 3.2;
    } else if (currentStep === 9) {
      // Sharp staccato reflex beat on Step 09 Rigid Converter
      const ph = (t * 1.45) % 1;
      const beat = ph < 0.14
        ? Math.sin((ph / 0.14) * Math.PI)
        : (ph > 0.24 && ph < 0.36)
          ? 0.7 * Math.sin(((ph - 0.24) / 0.12) * Math.PI)
          : 0;
      pulse = beat * cfg.breathe;
    } else if (cfg.breathe > 0) {
      pulse = Math.sin(t * (currentStep >= 7 ? 3.8 : 2.1)) * cfg.breathe;
    }

    const targetW = cfg.yodW + pulse;
    const targetPull = cfg.pull + (currentStep >= 7 ? pulse * 0.28 : 0);

    curYodW += (targetW - curYodW) * 0.14;
    curPull += (targetPull - curPull) * 0.14;
    curExp  += (cfg.exp - curExp) * 0.14;

    const yodOuter = R_YOD_OUTER - curPull;
    const yodR = Math.max(36, yodOuter - curYodW / 2);
    yodEl.setAttribute('stroke-width', curYodW.toFixed(2));
    yodEl.setAttribute('r', yodR.toFixed(2));

    if (Math.abs(curPull - lastAppliedPull) > 0.015 || curPull > 0.05) {
      if (curPull < 0.03 && lastAppliedPull >= 0.03) {
        lamedPaths.forEach((item) => item.el.setAttribute('d', item.originalD));
      } else if (curPull >= 0.03) {
        warpLameds(yodOuter, curExp);
      }
      lastAppliedPull = curPull;
    }

    rafId = requestAnimationFrame(tick);
  }

  // Pause animation when Act I is scrolled out of view
  if ('IntersectionObserver' in window) {
    const visObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0].isIntersecting;
        if (isVisible && !rafId) {
          rafId = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.02 }
    );
    visObserver.observe(root);
  } else {
    isVisible = true;
    rafId = requestAnimationFrame(tick);
  }

  // --- 5. Isomorphism Frame Lens & Per-Step Easter-Egg Chips (Multi-Layer Matrix) ---
  const DEFAULT_ISO = [[{"frame": "phys", "tag": "KAM Theorem · Vacuum", "note": "Golden invariant φ = 1.618 (peak KAM stability) and ground field state prior to the first perturbation."}, {"frame": "phys", "tag": "Unperturbed Phase", "note": "Zero curvature and unexcited rest with no gradient: pure potential before the first impulse."}, {"frame": "eng", "tag": "Void State · Tensor", "note": "Uninitialized graph: coordinate geometry is pre-laid, yet not a single node has fired."}, {"frame": "eng", "tag": "Zero Entropy · Symmetry", "note": "Ideal a priori symmetry (S = 0) before the first spontaneous symmetry breaking."}, {"frame": "mind", "tag": "Latent Space · −70 mV", "note": "Hippocampal weight map and neuronal resting potential prior to the first stimulus."}, {"frame": "mind", "tag": "Neutral Priors", "note": "Unindexed experience in computational psychiatry before launching a predictive model."}, {"frame": "trad", "tag": "Shunyata · Ein Sof", "note": "Absence of rigid self-existent ontology; Alcheringa (Dreamtime) before the first beam."}, {"frame": "trad", "tag": "Neutral Drift", "note": "Silent genes (introns) — latent evolutionary reserve prior to selection."}], [{"frame": "phys", "tag": "Stress-Energy Tensor · GR", "note": "Phase alignment gathers local density, curving the flat background into the first Horizon contour."}, {"frame": "phys", "tag": "Chladni Figures · Nucleation", "note": "Like sand on a resonant plate or a seed in supercooled water: a single spark draws the first boundary."}, {"frame": "eng", "tag": "Boundary Trigger · Phase Lock", "note": "Constructive interference (Tesla): external noise as an alien metric outlines the first membrane."}, {"frame": "eng", "tag": "Init Vector (IV) · Seed", "note": "Cryptographic initialization vector: external sparks share the exact geometry of the future axial resonator."}, {"frame": "mind", "tag": "Na⁺ Influx · undefined", "note": "Sub-threshold impulse and uncomputed signal at the periphery of pre-attention (Salience)."}, {"frame": "mind", "tag": "Salience · Intent", "note": "Overvalued trigger where probability, chance, and intent first converge into a focus."}, {"frame": "trad", "tag": "Pleroma Sparks · I Ching", "note": "Pre-semiotic wave phase (line/break) and von Petzinger signs — first state shift before language."}, {"frame": "trad", "tag": "Turing Patterns · Mutation", "note": "Morphogenesis from a uniform medium and point mutation — seed of a new evolutionary boundary."}], [{"frame": "phys", "tag": "Causal Horizon · GR", "note": "Schwarzschild sphere and Minkowski light cone: strict separation between the observable region and the beyond."}, {"frame": "phys", "tag": "Divergence & Curl · Entanglement", "note": "Vector-field polarity (sink / source) and spin correlation across the twin branches of an accretion disk."}, {"frame": "eng", "tag": "Markov Blanket · Boundary", "note": "Statistical boundary separating internal system states from the noise of the external environment."}, {"frame": "eng", "tag": "Two-Phase Winding · Lorentz", "note": "Torque and Lorentz guidance: avalanche diffusion swirling inward along opposing spirals."}, {"frame": "mind", "tag": "Thalamic Gate · Sensory", "note": "Boundary of the perceptible (Weber–Fechner threshold), separating null from undefined via Hebb's rule (&&)."}, {"frame": "mind", "tag": "Ego Bounds · Cathexis", "note": "Reality testing and primary predictive capture of attention by binary polarity."}, {"frame": "trad", "tag": "Tzimtzum · Ouroboros", "note": "Sacred perimeter of Temenos and Lamed (ל) — polar contour establishing the primary inward pull."}, {"frame": "trad", "tag": "Membrane · Natural Selection", "note": "Semi-permeable cell membrane and ecological niche boundary carving a living subject from the field."}], [{"frame": "phys", "tag": "Phase-Space Contraction · Geodesic", "note": "Spiral focus and gravitational slingshot: twin branches converge toward a shared center while conserving angular momentum."}, {"frame": "phys", "tag": "3–6–9 Axis · Rotating Field", "note": "First Tesla nodal point: birth of a rotating magnetic field from phase offset between two windings."}, {"frame": "eng", "tag": "Triangulation · Negentropy", "note": "Locking triangles of support and inductive coupling organizing opposing vectors into a working circuit."}, {"frame": "eng", "tag": "Waddington Canalization", "note": "Epigenetic trajectory landscape guiding incoming flows stably toward the central focus."}, {"frame": "mind", "tag": "Tonic GABA · Theta", "note": "Theta synchronization and soft GABA inhibition shaping an elastic focus wall without lock-in."}, {"frame": "mind", "tag": "Predictive Coding · Weights", "note": "Convergence of attention heads assembling scattered features into a single semantic vector."}, {"frame": "trad", "tag": "Vesica Piscis · Yod (י)", "note": "Intersection of two spheres giving birth to the 'eye' geometry, and Yod (י) — the third load-bearing axis."}, {"frame": "trad", "tag": "Triad · Trypillia", "note": "Neolithic spiral of assembly: crossing from flat duality into three-dimensional volume."}], [{"frame": "phys", "tag": "Stable Orbit · φ", "note": "Laminar flow, gravitational lensing, and golden-ratio quasi-periodicity (1.618)."}, {"frame": "phys", "tag": "Superfluid Condensate · Limit Cycle", "note": "Pure coherence and dispersion-free waveguide: the wave wraps tangentially around the core without sticking."}, {"frame": "eng", "tag": "Dissipative Structure · Waveguide", "note": "Prigogine steady-state flow and superconducting coil with near-zero ohmic resistance."}, {"frame": "eng", "tag": "Zero-Knowledge Proof", "note": "Verifies vector honesty without locking, hoarding, or exposing internal state."}, {"frame": "mind", "tag": "Glutamate / GABA Balance", "note": "Alpha-rhythm flow, insular homeostasis, and zero allostatic debt."}, {"frame": "mind", "tag": "Euthymia · Flexible Allostasis", "note": "Cognitive plasticity and coherent MoE routing without locking into a local attractor."}, {"frame": "trad", "tag": "Sephira · Qutb Axis · Dao", "note": "Open vessel Keli (כלי), Sufi still pole Qutb, and the empty hub of the Dao wheel."}, {"frame": "trad", "tag": "Homeorhesis · Evo-Devo", "note": "Evolutionary plasticity sustaining flow architecture without losing adaptability."}], [{"frame": "phys", "tag": "Spontaneous Symmetry Breaking", "note": "Exit from the local equilibrium minimum once flux density crosses the linear elastic limit."}, {"frame": "phys", "tag": "Quantum Tunneling · Capture", "note": "Wave packet breaching the membrane potential barrier into the central cavity under gravitational capture."}, {"frame": "eng", "tag": "Nonlinear Transient Regime", "note": "Breaking linear stasis: the circuit sheds equilibrium inertia and transitions into active dynamics."}, {"frame": "eng", "tag": "Activation Threshold · Breakdown", "note": "Crossing the energy barrier after which primary rotation ignites inside the inner cavity."}, {"frame": "mind", "tag": "Prediction Error · Shift", "note": "The steady-state model of Four no longer accounts for input density — trajectories must re-route."}, {"frame": "mind", "tag": "MoE Routing Fork", "note": "Routing bifurcation point: redirecting flows along the newly formed curvature gradient."}, {"frame": "trad", "tag": "Five · Gevurah", "note": "Crisis and fracture of static Four — irreversible transition from rest into directed motion."}, {"frame": "trad", "tag": "Adaptive Shift · Threshold", "note": "Leaving niche homeostasis: the contour reconfigures under a higher potential gradient."}], [{"frame": "phys", "tag": "720° Spinor · Soliton", "note": "Traveling soliton (exact balance of nonlinear compression and dispersion) and relativistic jet without packet spreading."}, {"frame": "phys", "tag": "Adiabatic Transfer", "note": "Phase synchronization and conductive wormhole — momentum transfer without dissipative loss."}, {"frame": "eng", "tag": "Tesla Transmitter (3–6–9)", "note": "Longitudinal impulse and electromagnetic accelerator: contactless launch through a clean channel."}, {"frame": "eng", "tag": "Channel Capacity · Railgun", "note": "Undistorted transmission line where rhythmic release of an energy quantum stabilizes the carrier frequency."}, {"frame": "mind", "tag": "Gamma Sync · Insight", "note": "Saltatory impulse and elastic neocortical routing: clean passage of signal across layers."}, {"frame": "mind", "tag": "Charge–Discharge · Sublimation", "note": "Direct conversion of accumulated potential into a directed vector without allostatic residue."}, {"frame": "trad", "tag": "Tiferet · Tav (ת) · Vajra", "note": "Heart of the Tree (6), Tav (ת) cross-axis, Sufi Sema dipole (receive — release), and Knot of Isis (Tyet)."}, {"frame": "trad", "tag": "Aromorphosis", "note": "Breakthrough evolutionary adaptation (wing / eye) lifting flow dynamics onto a higher plane."}], [{"frame": "phys", "tag": "Phase Slip · Rising m_eff", "note": "Soliton saturation (E > pc): excess energy fails to exit as momentum and settles into trapped effective mass."}, {"frame": "phys", "tag": "Curie Point · Fano Resonance", "note": "Loss of linearity, modulational instability, and dissipative heating right before standing-wave lock-in."}, {"frame": "eng", "tag": "Asynchronous Slip (Tesla)", "note": "Outer stator field outruns the rotor: eddy drag, viscous braking, and structural yield limit of the circuit."}, {"frame": "eng", "tag": "Arm Pumping · Vacuum Shear", "note": "Mismatch between forced inflow along the spiral arms and the bogged-down core pulling the metric inward."}, {"frame": "mind", "tag": "Allostasis · Baseline Shift", "note": "Predictive regulation shifts the operating baseline for the first time, locking in repetition anticipation."}, {"frame": "mind", "tag": "Dopamine (VTA) · Affective Load", "note": "Cumulative affective charge and anticipatory reinforcement — final clean window for a conscious phase pause."}, {"frame": "trad", "tag": "Tension / Charge (Reich) · Tanha", "note": "Peak vegetative charge and primary craving for retention just prior to rigid armor formation."}, {"frame": "trad", "tag": "Yield Point · Springboard", "note": "Elastic threshold of the contour: a phase shift can still fire accumulated density forward before breather lock-in."}], [{"frame": "phys", "tag": "Breather · Feigenbaum", "note": "Standing breather at the Edge of Chaos (δ ≈ 4.669) and Chandrasekhar limit — energy locked in place."}, {"frame": "phys", "tag": "Beat Frequency · Strobe", "note": "Metastable resonance and close-frequency interference through which opposite chirality emerges."}, {"frame": "eng", "tag": "Gyroscopic Lock", "note": "The breather spins without wobble, bypassing external checks while spending energy solely to sustain itself."}, {"frame": "eng", "tag": "Hash Collision · Limit", "note": "Computational load piling up right at the cryptographic breaking threshold."}, {"frame": "mind", "tag": "−55 mV · GABA Depletion", "note": "Depolarization threshold, cortisol peak, weakened GABA brakes, and Miller's working-memory ceiling (7 ± 2)."}, {"frame": "mind", "tag": "Automatism · Pathological Affect", "note": "The flow is no longer steered from within — predictive autopilot runs a closed loop without a subject."}, {"frame": "trad", "tag": "Character Armor (Reich) · Upadana", "note": "Calcification of an elastic wall into rigid armor and self-feeding clinging-fuel."}, {"frame": "trad", "tag": "Red Queen · Dead End", "note": "Hyper-specialization and carrying-capacity ceiling where acceleration turns self-consuming."}], [{"frame": "phys", "tag": "Spin Inversion · Injection Locking", "note": "A rigid oscillator strips incoming phase and grinds every external frequency into its own metric."}, {"frame": "phys", "tag": "Lobachevsky Divergence · Lyapunov", "note": "Positive Lyapunov exponent and exponential trajectory divergence right before the bifurcation point."}, {"frame": "eng", "tag": "Thermal Runaway · Input Conversion", "note": "Positive feedback and hard interface conversion: all incoming data is rewritten into a closed protocol."}, {"frame": "eng", "tag": "One-Way Hash", "note": "Irreversible key collapse: a living wave at the input folds into a rigid, non-invertible imprint."}, {"frame": "mind", "tag": "Excitotoxicity · MoE Panic", "note": "Amygdala + Habenula, GABA brake failure, and cascading routing collapse."}, {"frame": "mind", "tag": "Calcified Attractor · Matrix", "note": "Hermetic overvalued attractor: every external fact or counter-argument is converted into proof of the loop itself."}, {"frame": "trad", "tag": "Shevirat ha-Kelim · Armor Rupture (Reich)", "note": "Mature shell (Druj / Qlipha) at peak internal pressure right before vessel shattering and armor break."}, {"frame": "trad", "tag": "Catastrophic Shift", "note": "A configuration stripped of plasticity standing 0.00001 away from irreversible bifurcation."}], [{"frame": "phys", "tag": "Decoherence · Riemann", "note": "Everett world-branching, jump onto another Riemann sheet, and a 90° orthogonal basis rotation."}, {"frame": "phys", "tag": "Strange Attractor", "note": "Lorenz attractor and negative absolute temperature (population inversion)."}, {"frame": "eng", "tag": "Phase-Conjugate Mirror", "note": "3–6–9 axis closes and rotates: the time-reversed wave exits into an orthogonal space."}, {"frame": "eng", "tag": "Steganography · Cipher", "note": "The true signal withdraws into a hidden layer beyond the visible ciphertext."}, {"frame": "mind", "tag": "Refractory Block", "note": "Reset of the rigid loop and endogenous dissociation: the old model can no longer hold the observer."}, {"frame": "mind", "tag": "Derealization · Capsule", "note": "Ego splitting: repressed shadow shifts onto a perpendicular axis of perception."}, {"frame": "trad", "tag": "Qlipha · Barzakh (9.99 | 0)", "note": "Shell snaps shut; Sufi Barzakh (membrane between two seas) opens Lilith's gap."}, {"frame": "trad", "tag": "Punctuated Equilibrium", "note": "Allopatric speciation — leap across a barrier into a new zero of another dimension."}]];
  const isoContainers = Array.from(document.querySelectorAll('[data-genesis-iso]'));
  const frameBtns = Array.from(document.querySelectorAll('[data-frame-filter]'));

  let activeFrame = 'all';
  const openChipIdxByStep = {};

  function getIsoForStep(stepIdx) {
    const i18n = window.LILITH_I18N;
    const fromDict = i18n?.t(`act1.steps.${stepIdx}.iso`, null);
    return Array.isArray(fromDict) ? fromDict : (DEFAULT_ISO[stepIdx] || []);
  }

  function renderIsoChips() {
    isoContainers.forEach((container) => {
      const stepIdx = Number(container.dataset.genesisIso);
      const items = getIsoForStep(stepIdx);
      container.innerHTML = '';

      const list = document.createElement('div');
      list.className = 'genesis-iso__list';

      const noteBox = document.createElement('div');
      noteBox.className = 'genesis-iso__note';

      let openedIdx = openChipIdxByStep[stepIdx] ?? null;
      if (activeFrame !== 'all' && stepIdx === currentStep) {
        const curItem = openedIdx !== null ? items[openedIdx] : null;
        if (!curItem || curItem.frame !== activeFrame) {
          const firstMatch = items.findIndex((it) => it.frame === activeFrame);
          openedIdx = firstMatch >= 0 ? firstMatch : null;
        }
      }

      let activeNoteText = '';

      items.forEach((item, idx) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `genesis-iso__chip genesis-iso__chip_frame_${item.frame}`;
        chip.textContent = item.tag;

        const isOpen = openedIdx === idx;
        if (isOpen) {
          chip.classList.add('genesis-iso__chip_state_open');
          activeNoteText = item.note;
        }
        if (activeFrame !== 'all') {
          chip.classList.add(
            item.frame === activeFrame ? 'genesis-iso__chip_state_match' : 'genesis-iso__chip_state_dim'
          );
        }

        chip.setAttribute('aria-expanded', String(isOpen));
        chip.addEventListener('click', (e) => {
          e.stopPropagation();
          if (stepIdx !== currentStep) {
            setStep(stepIdx, true);
          }
          if (activeFrame !== 'all' && activeFrame !== item.frame) {
            setFrameFilter('all');
          }
          openChipIdxByStep[stepIdx] = (openChipIdxByStep[stepIdx] === idx) ? null : idx;
          renderIsoChips();
        });

        list.appendChild(chip);
      });

      container.appendChild(list);

      if (activeNoteText) {
        noteBox.textContent = activeNoteText;
        noteBox.classList.add('genesis-iso__note_visible_yes');
        container.appendChild(noteBox);
      }
    });
  }

  function setFrameFilter(frameKey) {
    activeFrame = frameKey || 'all';
    frameBtns.forEach((btn) => {
      const isAct = btn.dataset.frameFilter === activeFrame;
      btn.classList.toggle('genesis-frames__btn_state_active', isAct);
      btn.setAttribute('aria-pressed', String(isAct));
    });
    renderIsoChips();
  }

  frameBtns.forEach((btn) => {
    btn.addEventListener('click', () => setFrameFilter(btn.dataset.frameFilter));
  });

  // Re-sync chips when active step changes
  const origSetStep = setStep;
  setStep = function(idx, fromUserClick = false) {
    origSetStep(idx, fromUserClick);
    renderIsoChips();
  };

  window.addEventListener('lilith:lang', () => {
    updateHud();
    renderIsoChips();
  });

  setStep(0, false);
})();
