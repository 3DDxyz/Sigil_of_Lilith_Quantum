/**
 * ============================================================================
 * HERO-SHADER.JS — Fullscreen Hybrid WebGL Sigil for the Prologue
 * ============================================================================
 * Highlights:
 * - Renders vector paths via fast Path2D (zero memory leaks, minimal CPU load).
 * - Automatically pauses via IntersectionObserver when scrolled out of view.
 */
(() => {
  // ==========================================================================
  // PROLOGUE CONTROL PANEL (tweak these parameters to adjust the visual)
  // ==========================================================================
  const CONFIG = {
    sigilScale:      1.22,                  // Lower value = larger sigil on screen
    bgColor:         [0.027, 0.043, 0.078], // Background color (#070b14)
    bronzeColor:     [0.90,  0.65,  0.28],  // Antique bronze (#e0a952)
    silverColor:     [0.52,  0.58,  0.68],  // Cool silver shadow
    shadowAlpha:     0.46,                  // Mirrored shadow opacity
    baseSpeed:       11.0,                  // Base rotation speed (deg/sec)
    lensPower:       0.065,                 // Gravitational lens strength around cursor
    mouseSmoothness: 0.07,                  // Cursor lens smoothing factor
    glowIntensity:   0.06                   // Soft center glow intensity
  };

  const section = document.getElementById('prologue');
  const canvas  = document.getElementById('hero-gl-canvas');
  const svgEl   = document.getElementById('hero-svg-source');
  if (!section || !canvas || !svgEl) return;

  const gl = canvas.getContext('webgl');
  if (!gl) return;

  const gVortex = document.getElementById('hero-vortex');
  const gLamed  = document.getElementById('hero-lamed');
  const gSparks = document.getElementById('hero-sparks');
  if (!gVortex || !gLamed || !gSparks) return;

  // --- 1. Shaders ---
  const vs = `
    attribute vec2 pos;
    varying vec2 v_uv;
    void main() {
      v_uv = pos * 0.5 + 0.5;
      v_uv.y = 1.0 - v_uv.y;
      gl_Position = vec4(pos, 0.0, 1.0);
    }
  `;

  const fs = `
    precision highp float;
    varying vec2 v_uv;
    uniform sampler2D u_tex;
    uniform vec2  u_res;
    uniform vec2  u_mouse;
    uniform float u_time;
    uniform float u_pulse;
    uniform float u_scale;
    uniform vec3  u_bgCol;
    uniform vec3  u_bronzeCol;
    uniform vec3  u_silverCol;
    uniform float u_lensPow;
    uniform float u_glowPow;

    void main() {
      float minSide = min(u_res.x, u_res.y);
      vec2 centered = (v_uv - 0.5) * u_res / minSide;
      vec2 mouseC   = (u_mouse - 0.5) * u_res / minSide;

      vec2  diff   = centered - mouseC;
      float dist   = length(diff);
      float lens   = (u_lensPow + u_pulse * 0.12) * exp(-dist * 3.8);
      float ripple = sin(dist * 38.0 - u_time * 6.0) * 0.008 * u_pulse * exp(-dist * 3.0);

      vec2 warped = centered - diff * (lens + ripple);
      vec2 texUV  = warped * u_scale + 0.5;

      float bounds = step(0.0, texUV.x) * step(texUV.x, 1.0)
                   * step(0.0, texUV.y) * step(texUV.y, 1.0);

      vec2 aberrDir = normalize(diff + vec2(0.0001)) * (0.0018 + lens * 0.09);

      vec4 texR = texture2D(u_tex, texUV + aberrDir) * bounds;
      vec4 texG = texture2D(u_tex, texUV) * bounds;
      vec4 texB = texture2D(u_tex, texUV - aberrDir) * bounds;

      float goldR = smoothstep(0.6, 0.95, texR.r);
      float goldG = smoothstep(0.6, 0.95, texG.r);
      float goldB = smoothstep(0.6, 0.95, texB.r);
      float silM  = max(0.0, texG.b - texG.r * 0.65);

      vec3 col = u_bgCol;
      col += u_silverCol * silM * 0.85;
      col.r += goldR * u_bronzeCol.r * 1.08;
      col.g += goldG * u_bronzeCol.g * 0.98;
      col.b += goldB * (u_bronzeCol.b + lens * 2.2);

      col = col / (1.0 + col * 0.25);
      col += u_bronzeCol * u_glowPow * exp(-length(warped) * 4.2);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compileShader(type, src) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    return shader;
  }

  const program = gl.createProgram();
  gl.attachShader(program, compileShader(gl.VERTEX_SHADER, vs));
  gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(program);
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const posLoc = gl.getAttribLocation(program, 'pos');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const u = {
    res:       gl.getUniformLocation(program, 'u_res'),
    mouse:     gl.getUniformLocation(program, 'u_mouse'),
    time:      gl.getUniformLocation(program, 'u_time'),
    pulse:     gl.getUniformLocation(program, 'u_pulse'),
    scale:     gl.getUniformLocation(program, 'u_scale'),
    bgCol:     gl.getUniformLocation(program, 'u_bgCol'),
    bronzeCol: gl.getUniformLocation(program, 'u_bronzeCol'),
    silverCol: gl.getUniformLocation(program, 'u_silverCol'),
    lensPow:   gl.getUniformLocation(program, 'u_lensPow'),
    glowPow:   gl.getUniformLocation(program, 'u_glowPow')
  };

  // --- 2. Path2D Preparation (once on load) ---
  const offCanvas = document.createElement('canvas');
  offCanvas.width = 1024;
  offCanvas.height = 1024;
  const offCtx = offCanvas.getContext('2d');

  function extractPaths(groupEl) {
    return Array.from(groupEl.querySelectorAll('path')).map((p) => ({
      path: new Path2D(p.getAttribute('d')),
      matrix: p.transform.baseVal.consolidate()?.matrix || null
    }));
  }

  const pathsVortex = extractPaths(gVortex);
  const pathsLamed  = extractPaths(gLamed);
  const pathsSparks = extractPaths(gSparks);

  function drawLayer(items, angleDeg, color, alpha, mirror) {
    offCtx.save();
    offCtx.globalAlpha = alpha;
    offCtx.fillStyle = color;

    const scale = 1024 / 529.17;
    offCtx.scale(scale, scale);

    if (mirror) {
      offCtx.translate(529.17, 0);
      offCtx.scale(-1, 1);
    }

    offCtx.translate(264.58, 264.58);
    offCtx.rotate((angleDeg * Math.PI) / 180);
    offCtx.translate(-264.58, -264.58);

    items.forEach(({ path, matrix }) => {
      offCtx.save();
      if (matrix) offCtx.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
      offCtx.fill(path);
      offCtx.restore();
    });
    offCtx.restore();
  }

  function drawStaticRings() {
    offCtx.save();
    const scale = 1024 / 529.17;
    offCtx.scale(scale, scale);
    offCtx.strokeStyle = '#ffffff';

    offCtx.lineWidth = 10.666;
    offCtx.beginPath();
    offCtx.arc(264.58, 264.58, 63.88, 0, Math.PI * 2);
    offCtx.stroke();

    offCtx.lineWidth = 4.7675;
    offCtx.beginPath();
    offCtx.arc(264.58, 264.58, 167.25, 0, Math.PI * 2);
    offCtx.stroke();

    offCtx.restore();
  }

  function updateTexture(tSec) {
    const aLamed  = (tSec * CONFIG.baseSpeed) % 360;
    const aVortex = -(tSec * CONFIG.baseSpeed * 1.618) % 360;
    const aSparks = (tSec * CONFIG.baseSpeed / 1.618) % 360;

    offCtx.clearRect(0, 0, 1024, 1024);

    // Mirrored silver shadow
    drawLayer(pathsVortex, aVortex, '#7a88a8', CONFIG.shadowAlpha, true);
    drawLayer(pathsLamed,  aLamed,  '#7a88a8', CONFIG.shadowAlpha, true);
    drawLayer(pathsSparks, aSparks, '#7a88a8', CONFIG.shadowAlpha, true);

    // Primary gold layer
    drawStaticRings();
    drawLayer(pathsVortex, aVortex, '#ffffff', 1, false);
    drawLayer(pathsLamed,  aLamed,  '#ffffff', 1, false);
    drawLayer(pathsSparks, aSparks, '#ffffff', 1, false);

    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, offCanvas);
  }

  // --- 3. Interaction & Visibility Control ---
  let mx = 0.5, my = 0.5, curMx = 0.5, curMy = 0.5, pulse = 0;
  let isVisible = true;
  let rafId = null;
  let frameCount = 0;

  section.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mx = (e.clientX - rect.left) / rect.width;
    my = (e.clientY - rect.top) / rect.height;
  }, { passive: true });

  section.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    pulse = 1.0;
  });

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(canvas.clientWidth * dpr);
    const h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  function render(now) {
    if (!isVisible) {
      rafId = null;
      return;
    }

    const t = now * 0.001;
    resize();

    if (frameCount++ % 2 === 0) updateTexture(t);

    curMx += (mx - curMx) * CONFIG.mouseSmoothness;
    curMy += (my - curMy) * CONFIG.mouseSmoothness;
    pulse *= 0.95;

    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform2f(u.mouse, curMx, curMy);
    gl.uniform1f(u.time, t);
    gl.uniform1f(u.pulse, pulse);
    gl.uniform1f(u.scale, CONFIG.sigilScale);
    gl.uniform3fv(u.bgCol, CONFIG.bgColor);
    gl.uniform3fv(u.bronzeCol, CONFIG.bronzeColor);
    gl.uniform3fv(u.silverCol, CONFIG.silverColor);
    gl.uniform1f(u.lensPow, CONFIG.lensPower);
    gl.uniform1f(u.glowPow, CONFIG.glowIntensity);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    rafId = requestAnimationFrame(render);
  }

  // Pause shader when the Prologue scrolls out of view
  const observer = new IntersectionObserver((entries) => {
    isVisible = entries[0].isIntersecting;
    if (isVisible && !rafId) {
      rafId = requestAnimationFrame(render);
    }
  }, { threshold: 0.05 });

  observer.observe(section);
  updateTexture(0);
  rafId = requestAnimationFrame(render);
})();
