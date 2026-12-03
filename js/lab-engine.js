/**
 * ============================================================================
 * LAB-ENGINE.JS — Interactive 8-State Sigil Laboratory (Act III)
 * ============================================================================
 * Unifies all optical, vector, and GPU experiments in a single canvas:
 * 01 Quantum Spin | 02 Bifurcation Twitch | 03 Tunnel Optics | 04 Chiral Mirror
 * 05 Elastic Observer | 06 3D Parallax | 07 Plasma Ripple | 08 Pure GLSL Field
 *
 * Only the active mode runs at any time for steady 60 FPS.
 * Animation loop pauses automatically when scrolled out of view.
 */
(() => {
  const labRoot   = document.getElementById('sigil-lab');
  const stage     = document.getElementById('lab-stage');
  const statusEl  = document.getElementById('lab-status');
  const buttons   = Array.from(document.querySelectorAll('.sigil-lab__btn'));
  const g1        = document.getElementById('lab-g1');
  const silverHost = document.getElementById('lab-silver-host');
  const filterRoot = document.getElementById('lab-filter-root');
  const glCanvas  = document.getElementById('lab-gl-canvas');

  if (!labRoot || !stage || !g1 || !silverHost) return;

  // ==========================================================================
  // 1. SILVER PHASE TWIN & PARALLAX/SHIFT WRAPPERS
  // ==========================================================================
  const clone = g1.cloneNode(true);
  clone.removeAttribute('id');
  clone.querySelectorAll('#lab-circle-yod, #lab-circle-out').forEach((el) => el.remove());

  clone.querySelector('#lab-vortex-core')?.setAttribute('class', 'sigil-lab__shadow-vortex');
  clone.querySelector('#lab-lamed-lines')?.setAttribute('class', 'sigil-lab__shadow-lamed');
  clone.querySelector('#lab-sparks')?.setAttribute('class', 'sigil-lab__shadow-sparks');
  clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  clone.querySelectorAll('[fill="#e0a952"]').forEach((el) => el.setAttribute('fill', '#9aa2b0'));
  silverHost.appendChild(clone);

  function wrapLayer(selector) {
    return Array.from(stage.querySelectorAll(selector)).map((el) => {
      const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      el.parentNode.insertBefore(wrap, el);
      wrap.appendChild(el);
      return wrap;
    });
  }

  const wrappers = {
    goldSparks: wrapLayer('#lab-sparks'),
    goldOut:    wrapLayer('#lab-circle-out'),
    goldLamed:  wrapLayer('#lab-lamed-lines'),
    goldYod:    wrapLayer('#lab-circle-yod'),
    goldVortex: wrapLayer('#lab-vortex-core'),
    silSparks:  wrapLayer('.sigil-lab__shadow-sparks'),
    silLamed:   wrapLayer('.sigil-lab__shadow-lamed'),
    silVortex:  wrapLayer('.sigil-lab__shadow-vortex')
  };

  function setShift(list, x, y) {
    const val = (x === 0 && y === 0) ? '' : `translate(${x.toFixed(2)}, ${y.toFixed(2)})`;
    list.forEach((w) => {
      if (val) w.setAttribute('transform', val);
      else w.removeAttribute('transform');
    });
  }

  function resetAllWrappers() {
    Object.values(wrappers).forEach((list) => setShift(list, 0, 0));
  }

  // ==========================================================================
  // 2. LAMED BEZIER CURVE PARSER (for Tunnel Optics & Elastic Observer)
  // ==========================================================================
  const CX = 264.58;
  const CY = 264.58;
  const R_OUTER = 167.25;
  const R_YOD_EDGE = 69.213;
  const BASE_YOD_W = 10.666;
  const BASE_YOD_R = 63.88;

  const yod = document.getElementById('lab-circle-yod');
  const turb = document.getElementById('lab-turb');
  const disp = document.getElementById('lab-disp');
  const aber = document.getElementById('lab-aber');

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

  const parsedLameds = Array.from(stage.querySelectorAll('.lab-lamed-curve')).map(parseCubicPath);

  function restoreLameds() {
    parsedLameds.forEach((item) => item.el.setAttribute('d', item.originalD));
  }

  // Radial inward stretching of Lamed arcs (Tunnel Optics)
  function warpLamedsRadial(newYodOuter) {
    parsedLameds.forEach((item) => {
      const m = item.invMatrix;
      let dOut = '';
      item.segments.forEach((seg) => {
        const mapped = seg.pts.map((pt) => {
          const dx = pt.x - CX;
          const dy = pt.y - CY;
          const r  = Math.hypot(dx, dy);
          let newR = r;
          if (r > 1 && r < R_OUTER) {
            const t = Math.max(0, Math.min(1, (r - R_YOD_EDGE) / (R_OUTER - R_YOD_EDGE)));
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

  // Elastic bending of Lamed arcs tracking the cursor (Elastic Observer)
  function warpLamedsObserver(shiftX, shiftY) {
    parsedLameds.forEach((item) => {
      const isShadow = item.el.closest('.sigil-lab__silver-host') !== null;
      const sx = isShadow ? -shiftX : shiftX;
      const m = item.invMatrix;
      let dOut = '';
      item.segments.forEach((seg) => {
        const mapped = seg.pts.map((pt) => {
          const dx = pt.x - CX;
          const dy = pt.y - CY;
          const r  = Math.hypot(dx, dy);
          let weight = 0;
          if (r > 1 && r < R_OUTER) {
            const t = Math.max(0, Math.min(1, (r - R_YOD_EDGE) / (R_OUTER - R_YOD_EDGE)));
            weight = 1 - Math.pow(t, 0.85);
          }
          const gx = pt.x + sx * weight;
          const gy = pt.y + shiftY * weight;
          return `${(m.a * gx + m.c * gy + m.e).toFixed(2)} ${(m.b * gx + m.d * gy + m.f).toFixed(2)}`;
        });
        if (seg.type === 'M') dOut += `M${mapped[0]} `;
        if (seg.type === 'C') dOut += `C${mapped[0]},${mapped[1]},${mapped[2]} `;
      });
      item.el.setAttribute('d', dOut + 'Z');
    });
  }

  function setYodWidth(w) {
    if (!yod) return;
    yod.setAttribute('cx', CX.toFixed(2));
    yod.setAttribute('cy', CY.toFixed(2));
    yod.setAttribute('stroke-width', w.toFixed(3));
    yod.setAttribute('r', (R_YOD_EDGE - w / 2).toFixed(3));
  }

  function setTunnelPerspective(zoom) {
    const newYodOuter = R_YOD_EDGE - zoom * 24.0;
    const newW = BASE_YOD_W * (1 - zoom * 0.25);
    if (yod) {
      yod.setAttribute('cx', CX.toFixed(2));
      yod.setAttribute('cy', CY.toFixed(2));
      yod.setAttribute('r', (newYodOuter - newW / 2).toFixed(3));
      yod.setAttribute('stroke-width', newW.toFixed(3));
    }
    stage.style.setProperty('--core-scale', (1.0 - zoom * 0.36).toFixed(4));
    warpLamedsRadial(newYodOuter);
  }

  function getTwitchWidth(tSec) {
    const p = (tSec % 6.5) / 6.5;
    if (p < 0.58) return BASE_YOD_W;
    if (p < 0.61) return BASE_YOD_W + ((p - 0.58) / 0.03) * 14;
    if (p < 0.74) return BASE_YOD_W + 14;
    if (p < 0.77) return BASE_YOD_W + 14 - ((p - 0.74) / 0.03) * 7;
    if (p < 0.80) return BASE_YOD_W + 7 + ((p - 0.77) / 0.03) * 10;
    if (p < 0.88) return BASE_YOD_W + 17;
    if (p < 0.94) return BASE_YOD_W + 17 * (1 - (p - 0.88) / 0.06);
    return BASE_YOD_W;
  }

  // ==========================================================================
  // 3. PROCEDURAL WEBGL SHADER FOR MODE 08 (Pure GLSL Field)
  // ==========================================================================
  const glState = { gl: null, uRes: null, uMouse: null, uTime: null, ready: false };

  function initPureGlsl() {
    if (glState.ready || !glCanvas) return;
    const gl = glCanvas.getContext('webgl');
    if (!gl) return;

    const vs = `attribute vec2 pos; void main() { gl_Position = vec4(pos, 0.0, 1.0); }`;
    const fs = `
      precision highp float;
      uniform vec2  u_res;
      uniform vec2  u_mouse;
      uniform float u_time;

      float ring(float r, float rad, float w) {
        return smoothstep(w, 0.0, abs(r - rad));
      }

      float sigilField(vec2 uv, float t, float shift) {
        float r = length(uv);
        float a = atan(uv.y, uv.x);

        float outer = ring(r, 0.63 + shift, 0.008);
        float yod   = ring(r, 0.24 + shift * 1.4, 0.022 + 0.006 * sin(t * 1.5));

        float spiral1   = sin(2.0 * a - log(max(r, 0.001)) * 4.2 + t * 0.45);
        float lamed     = smoothstep(0.88, 0.99, spiral1) * smoothstep(0.23, 0.27, r) * smoothstep(0.64, 0.59, r);

        float spiralCore = sin(2.0 * a + log(max(r, 0.001)) * 5.5 - t * 0.728);
        float vortex     = smoothstep(0.82, 0.98, spiralCore) * smoothstep(0.015, 0.04, r) * smoothstep(0.22, 0.16, r);

        float sparkArc = sin(2.0 * a - r * 3.0 + t * 0.28);
        float sparks   = smoothstep(0.94, 0.995, sparkArc) * smoothstep(0.66, 0.70, r) * smoothstep(0.86, 0.80, r);

        return outer + yod + lamed * 0.95 + vortex * 1.1 + sparks * 0.85;
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y) * 2.0;
        vec2 m  = (u_mouse - 0.5 * u_res) / min(u_res.x, u_res.y) * 2.0;

        vec2  diff   = uv - m;
        float warp   = 0.085 * exp(-length(diff) * 2.6);
        vec2  warped = uv - diff * warp;
        float aberr  = 0.003 + warp * 0.16;

        float rCh = sigilField(warped, u_time,  aberr);
        float gCh = sigilField(warped, u_time,  0.0);
        float bCh = sigilField(warped, u_time, -aberr);

        vec3 bg     = vec3(0.027, 0.043, 0.078);
        vec3 bronze = vec3(0.88, 0.64, 0.28);
        vec3 shadow = vec3(0.45, 0.30, 0.12);

        vec3 col = bg;
        col.r += rCh * bronze.r;
        col.g += gCh * bronze.g;
        col.b += bCh * bronze.b;
        col = col / (1.0 + col * 0.35);
        col += shadow * 0.22 * exp(-length(warped) * 3.2);

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    glState.gl = gl;
    glState.uRes = gl.getUniformLocation(prog, 'u_res');
    glState.uMouse = gl.getUniformLocation(prog, 'u_mouse');
    glState.uTime = gl.getUniformLocation(prog, 'u_time');
    glState.ready = true;
  }

  // ==========================================================================
  // 4. RELATIVISTIC MASS TELEMETRY: m = sqrt(E^2 - (pc)^2) / c^2
  // ==========================================================================
  // System phase speed limit (c) is set to the Golden Ratio phi = 1.618.
  // When counter-rotating flows (gold + shadow) cancel momentum (p -> 0),
  // energy locks inside the contour, yielding effective rest mass m_eff.
  const C_SYS = 1.6180339;
  const C_SQ  = C_SYS * C_SYS;

  const telEls = {
    energy:   document.getElementById('tel-energy'),
    momentum: document.getElementById('tel-momentum'),
    mass:     document.getElementById('tel-mass'),
    lock:     document.getElementById('tel-lock'),
    bar:      document.getElementById('tel-bar'),
    phase:    document.getElementById('tel-phase')
  };

  let curE = 2.618;
  let curP = 0.25;
  let telTickCount = 0;

  function updateTelemetry(t, mode) {
    let targetE = 2.618;
    let targetP = 0.22;
    let phaseLabel = 'COHERENT';

    // Cursor offset contributes to directional momentum p
    const cursorShift = Math.hypot(curNormX, curNormY);

    if (mode === 'quantum') {
      // Soft Yod breathing + stronger mass lock on hover (tunnel focus)
      const breath = (Math.sin(t * (Math.PI * 2 / 8.09)) + 1) / 2;
      targetE = 2.55 + breath * 0.45 + currentZoom * 1.15;
      targetP = Math.max(0.05, 0.34 - currentZoom * 0.22 + cursorShift * 0.08);
      phaseLabel = isHovered ? 'FOCUSED' : 'SPINOR 720°';

    } else if (mode === 'bifurcation') {
      // Easter egg: at peak bifurcation (stress = 1), energy hits the Feigenbaum constant delta ≈ 4.669
      const stress = Math.max(0, Math.min(1, (currentW - BASE_YOD_W) / 17));
      targetE = 2.669 + stress * 2.000;
      targetP = Math.max(0.02, 0.65 * (1 - stress * 0.92));
      phaseLabel = stress > 0.55 ? 'BIFURCATION' : 'CHARGING';

    } else if (mode === 'iris') {
      // Pupil contraction and Lamed stretching — rising cone potential energy
      targetE = 2.40 + currentZoom * 2.10;
      targetP = 0.42 * (1 - currentZoom * 0.65);
      phaseLabel = currentZoom > 0.65 ? 'COLLAPSE' : 'TUNNEL';

    } else if (mode === 'mirror') {
      // Chiral mirror: left and right helicity cancel net momentum (p -> 0)
      const hum = Math.sin(t * 1.2) * 0.08;
      targetE = 3.40 + hum;
      targetP = 0.015 + Math.abs(Math.sin(t * 0.7)) * 0.015;
      phaseLabel = 'CHIRAL LOCK';

    } else if (mode === 'observer') {
      // Elastic Lamed bending behind the pupil: cursor shift adds momentum and tension
      targetE = 2.45 + cursorShift * 1.35;
      targetP = 0.18 + cursorShift * 0.95;
      phaseLabel = cursorShift > 0.7 ? 'TRACKING' : 'OBSERVER';

    } else if (mode === 'parallax') {
      // 3D cone depth parallax
      targetE = 2.60 + cursorShift * 0.95;
      targetP = 0.12 + cursorShift * 0.62;
      phaseLabel = 'DEPTH 3D';

    } else if (mode === 'ripple') {
      // Decoherence burst (feDisplacementMap): sharp spike in energy and wave momentum
      const burst = rippleImpulse / 45;
      targetE = 2.50 + burst * 3.10;
      targetP = 0.35 + burst * 1.65;
      phaseLabel = burst > 0.25 ? 'DECOHERENCE' : 'PLASMA';

    } else if (mode === 'glsl') {
      // Gravitational lensing: closer cursor to center increases field curvature
      const w = glCanvas ? glCanvas.width || 680 : 680;
      const h = glCanvas ? glCanvas.height || 520 : 520;
      const dx = (glMouseX / w) - 0.5;
      const dy = (glMouseY / h) - 0.5;
      const distCenter = Math.hypot(dx, dy);
      const lensField = Math.exp(-distCenter * 3.2);
      targetE = 2.90 + lensField * 2.30;
      targetP = 0.18 + (1 - lensField) * 0.85;
      phaseLabel = lensField > 0.6 ? 'SINGULARITY' : 'GLSL FIELD';
    }

    // Smooth telemetry readout interpolation
    curE += (targetE - curE) * 0.12;
    curP += (targetP - curP) * 0.12;

    // Clamp (p * c) below E to remain inside the physical light cone
    const pc = Math.min(curE * 0.995, curP * C_SYS);
    const mEff = Math.sqrt(Math.max(0, curE * curE - pc * pc)) / C_SQ;
    const lockPct = curE > 0 ? Math.min(100, (mEff * C_SQ / curE) * 100) : 0;

    // Update DOM every 3 frames (~20 Hz) for flicker-free readability
    if (telTickCount++ % 3 === 0) {
      if (telEls.energy)   telEls.energy.textContent   = curE.toFixed(3);
      if (telEls.momentum) telEls.momentum.textContent = curP.toFixed(3);
      if (telEls.mass)     telEls.mass.textContent     = mEff.toFixed(3);
      if (telEls.lock)     telEls.lock.textContent     = `${Math.round(lockPct)}%`;
      if (telEls.bar)      telEls.bar.style.width      = `${lockPct.toFixed(1)}%`;
      if (telEls.phase && telEls.phase.textContent !== phaseLabel) {
        telEls.phase.textContent = phaseLabel;
      }
    }
  }

  // ==========================================================================
  // 5. MODE CONTROLLER & MAIN LOOP
  // ==========================================================================
  const ALL_MODE_CLASSES = [
    'sigil-lab__stage_mode_quantum',
    'sigil-lab__stage_mode_bifurcation',
    'sigil-lab__stage_mode_iris',
    'sigil-lab__stage_mode_mirror',
    'sigil-lab__stage_mode_observer',
    'sigil-lab__stage_mode_parallax',
    'sigil-lab__stage_mode_ripple',
    'sigil-lab__stage_mode_glsl'
  ];

  let currentMode = 'quantum';
  let isVisible = false;
  let isHovered = false;
  let rafId = null;

  let currentW = BASE_YOD_W;
  let currentZoom = 0;
  let rippleImpulse = 0;

  // Normalized mouse coordinates [-1..1] and local WebGL coordinates
  let targetNormX = 0, targetNormY = 0;
  let curNormX = 0, curNormY = 0;
  let glMouseX = 340, glMouseY = 260;

  window.addEventListener('mousemove', (e) => {
    targetNormX = (e.clientX / window.innerWidth) * 2 - 1;
    targetNormY = (e.clientY / window.innerHeight) * 2 - 1;

    if (currentMode === 'glsl' && glCanvas) {
      const rect = glCanvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      glMouseX = (e.clientX - rect.left) * dpr;
      glMouseY = (rect.height - (e.clientY - rect.top)) * dpr;
    }
  }, { passive: true });

  stage.addEventListener('mouseenter', () => {
    isHovered = true;
    if (currentMode === 'ripple') rippleImpulse = 28;
  });

  stage.addEventListener('mouseleave', () => {
    isHovered = false;
  });

  stage.addEventListener('click', () => {
    if (currentMode === 'ripple') {
      rippleImpulse = 45;
      return;
    }
    if (currentMode === 'glsl') return;
    const idx = buttons.findIndex((b) => b.dataset.mode === currentMode);
    buttons[(idx + 1) % buttons.length].click();
  });

  function switchMode(mode, desc) {
    currentMode = mode;

    // Reset all state from the previous mode
    stage.classList.remove(...ALL_MODE_CLASSES);
    stage.classList.add(`sigil-lab__stage_mode_${mode}`);
    stage.style.setProperty('--core-scale', '1');

    resetAllWrappers();
    restoreLameds();
    if (yod) {
      yod.setAttribute('cx', CX.toFixed(2));
      yod.setAttribute('cy', CY.toFixed(2));
      yod.setAttribute('r', BASE_YOD_R.toFixed(3));
      yod.setAttribute('stroke-width', BASE_YOD_W.toFixed(3));
    }

    currentZoom = 0;
    currentW = BASE_YOD_W;

    if (filterRoot) {
      if (mode === 'ripple') {
        filterRoot.setAttribute('filter', 'url(#lab-quantum-refraction)');
        rippleImpulse = 24;
      } else {
        filterRoot.removeAttribute('filter');
      }
    }

    if (mode === 'glsl') initPureGlsl();
    updateLabStatus(mode, desc);
  }

  function updateLabStatus(mode, fallbackDesc) {
    if (!statusEl) return;
    const translated = window.LILITH_I18N?.t(`act3.modes.${mode}`);
    statusEl.textContent = translated || fallbackDesc || '';
  }

  window.addEventListener('lilith:lang', () => {
    const activeBtn = buttons.find((b) => b.dataset.mode === currentMode);
    updateLabStatus(currentMode, activeBtn?.dataset.desc);
  });

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      buttons.forEach((b) => b.classList.remove('sigil-lab__btn_state_active'));
      btn.classList.add('sigil-lab__btn_state_active');
      switchMode(btn.dataset.mode, btn.dataset.desc);
    });
  });

  function tick(nowMs) {
    if (!isVisible) {
      rafId = null;
      return;
    }

    const t = nowMs * 0.001;
    curNormX += (targetNormX - curNormX) * 0.07;
    curNormY += (targetNormY - curNormY) * 0.07;

    // --- Mode 08: Pure GLSL Field ---
    if (currentMode === 'glsl' && glState.ready) {
      const { gl, uRes, uMouse, uTime } = glState;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.floor(glCanvas.clientWidth * dpr);
      const h = Math.floor(glCanvas.clientHeight * dpr);
      if (glCanvas.width !== w || glCanvas.height !== h) {
        glCanvas.width = w;
        glCanvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(uRes, glCanvas.width, glCanvas.height);
      gl.uniform2f(uMouse, glMouseX, glMouseY);
      gl.uniform1f(uTime, t);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // --- Mode 07: Plasma Ripple ---
    } else if (currentMode === 'ripple') {
      const basePulse = Math.max(0, Math.sin(t * 1.6) - 0.75) * 32;
      rippleImpulse *= 0.94;
      const scale = basePulse + rippleImpulse;
      const bfX = (0.014 + Math.sin(t * 0.9) * 0.004).toFixed(4);
      const bfY = (0.018 + Math.cos(t * 1.1) * 0.004).toFixed(4);
      turb?.setAttribute('baseFrequency', `${bfX} ${bfY}`);
      disp?.setAttribute('scale', scale.toFixed(2));
      aber?.setAttribute('dx', (scale * 0.12).toFixed(2));

    // --- Mode 06: 3D Parallax ---
    } else if (currentMode === 'parallax') {
      const sx = curNormX * 24;
      const sy = curNormY * 24;
      setShift(wrappers.goldSparks, sx * 0.15, sy * 0.15);
      setShift(wrappers.goldOut,    sx * 0.25, sy * 0.25);
      setShift(wrappers.goldLamed,  sx * 0.55, sy * 0.55);
      setShift(wrappers.goldYod,    sx * 0.85, sy * 0.85);
      setShift(wrappers.goldVortex, sx * 1.05, sy * 1.05);

      setShift(wrappers.silSparks, -sx * 0.15, sy * 0.15);
      setShift(wrappers.silLamed,  -sx * 0.55, sy * 0.55);
      setShift(wrappers.silVortex, -sx * 1.05, sy * 1.05);

    // --- Mode 05: Elastic Observer ---
    } else if (currentMode === 'observer') {
      const sx = curNormX * 28;
      const sy = curNormY * 28;
      if (yod) {
        yod.setAttribute('cx', (CX + sx).toFixed(2));
        yod.setAttribute('cy', (CY + sy).toFixed(2));
      }
      setShift(wrappers.goldVortex, sx, sy);
      setShift(wrappers.silVortex, -sx, sy);
      warpLamedsObserver(sx, sy);

    // --- Modes 01-04: Quantum, Bifurcation, Tunnel Optics, Chiral Mirror ---
    } else if (currentMode === 'iris' || (currentMode === 'quantum' && isHovered)) {
      const targetZoom = isHovered ? 1.0 : (Math.sin(t * (Math.PI * 2 / 7.5)) + 1) / 2;
      currentZoom += (targetZoom - currentZoom) * 0.06;
      setTunnelPerspective(currentZoom);
    } else {
      if (currentZoom > 0.002) {
        currentZoom += (0 - currentZoom) * 0.08;
        setTunnelPerspective(currentZoom);
      } else {
        if (currentZoom !== 0) {
          currentZoom = 0;
          restoreLameds();
          stage.style.setProperty('--core-scale', '1');
        }
        const targetW = (currentMode === 'bifurcation')
          ? getTwitchWidth(t)
          : BASE_YOD_W + ((Math.sin(t * (Math.PI * 2 / 8.09)) + 1) / 2) * (BASE_YOD_W * 0.5);
        const speed = (currentMode === 'bifurcation') ? 0.35 : 0.08;
        currentW += (targetW - currentW) * speed;
        setYodWidth(currentW);
      }
    }

    // Recalculate relativistic telemetry for the current state
    updateTelemetry(t, currentMode);

    rafId = requestAnimationFrame(tick);
  }

  // Pause the lab loop when Act III scrolls out of view
  const observer = new IntersectionObserver((entries) => {
    isVisible = entries[0].isIntersecting;
    if (isVisible && !rafId) {
      rafId = requestAnimationFrame(tick);
    }
  }, { threshold: 0.05 });

  observer.observe(labRoot);
})();
