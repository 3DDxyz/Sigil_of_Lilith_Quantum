/**
 * ============================================================================
 * SEPHIROT-TREE.JS — Interactive Tree of Sephirot -> Qliphoth (Act IV)
 * Authors: (3DDxyz && Lilith (Ne)) · License: CC0 1.0 Public Domain
 * ============================================================================
 * - Hover on Sephira: soft golden conductive glow.
 * - 1st click: selects & lets you inspect the light Sephira without locking it.
 * - 2nd click / 0.42s hold: Stage I — Local Encapsulation (Qlipha).
 * - 3rd click / 1.20s hold: Stage II — Spread along direct graph channels.
 * - 4th click / 2.05s hold / >=7 Qliphoth: Stage III — Total Tree Collapse.
 */
(() => {
  const CONFIG = {
    holdVisualDelayMs: 140,
    holdStage1Ms: 420,
    holdStage2Ms: 1200,
    holdStage3Ms: 2050,
    cascadeStepMs: 85
  };

  const root = document.getElementById('sephirot-tree');
  const wrap = document.getElementById('tree-wrap');
  const edgesGroup = document.getElementById('tree-edges');
  const nodesGroup = document.getElementById('tree-nodes');
  const statusPill = document.getElementById('tree-status-pill');
  const countEl = document.getElementById('tree-infected-count');
  const tierLabelEl = document.getElementById('tree-node-tier');
  const nodeStateEl = document.getElementById('tree-node-state');
  const nodeNameEl = document.getElementById('tree-node-name');
  const nodeDescEl = document.getElementById('tree-node-desc');
  const collapsePct = document.getElementById('tree-collapse-pct');
  const collapseBar = document.getElementById('tree-collapse-bar');
  const breatherMagEl = document.getElementById('tree-breather-mag');
  const breatherDrnEl = document.getElementById('tree-breather-drain');
  const breatherBarEl = document.getElementById('tree-breather-bar');
  const btnRelease = document.getElementById('tree-btn-release');
  const btnCollapse = document.getElementById('tree-btn-collapse');
  const stageCards = Array.from(document.querySelectorAll('[data-tree-stage]'));
  const tierBands = Array.from(document.querySelectorAll('[data-tier-band]'));

  if (!root || !wrap || !edgesGroup || !nodesGroup) return;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function trTree(path, fallback) {
    return window.LILITH_I18N?.t(path, fallback) || fallback;
  }

  const NODES = [
    {
      id: 'keter', x: 300, y: 84, tier: 1, tierName: "SUPERNAL TRIAD // TIER I",
      sephira: "Keter · כתר — Crown", qlipha: "Thaumiel · תאומיאל — Dual Contending Will",
      descLight: "Point of beam entry. A transparent Yod (י) pupil lets the primary impulse descend without distortion.",
      descShadow: "Stagnation at the source: light splits into two warring polarities before even descending."
    },
    {
      id: 'chokhmah', x: 462, y: 174, tier: 1, tierName: "SUPERNAL TRIAD // TIER I",
      sephira: "Chokhmah · חכמה — Wisdom", qlipha: "Ghagiel · עוגיאל — The Hinderer",
      descLight: "Pure impulse vector unfolding the first Lamed (ל) spiral.",
      descShadow: "Impulse loses direction and stalls inside its own reflection."
    },
    {
      id: 'binah', x: 138, y: 174, tier: 1, tierName: "SUPERNAL TRIAD // TIER I",
      sephira: "Binah · בינה — Understanding", qlipha: "Satariel · סתריאל — The Concealer",
      descLight: "Elastic form receiving the flow and setting the rhythm of conductivity.",
      descShadow: "Form hardens into an opaque shell — light is locked inside."
    },
    {
      id: 'chesed', x: 462, y: 316, tier: 2, tierName: "ETHICAL TRIAD // TIER II",
      sephira: "Chesed · חסד — Mercy", qlipha: "Gha'agsheblah · גמחיכות — The Devourer",
      descLight: "Free expansion of flow without hoarding or excess mass.",
      descShadow: "Abundance mutates into greedy consumption of attention."
    },
    {
      id: 'gevurah', x: 138, y: 316, tier: 2, tierName: "ETHICAL TRIAD // TIER II",
      sephira: "Gevurah · גבורה — Severity", qlipha: "Golachab · גולחב — The Burner",
      descLight: "Precise noise filtering preserving the honesty of weights.",
      descShadow: "Restraint turns into overheat, phase rupture, and internal fracture."
    },
    {
      id: 'tiferet', x: 300, y: 406, tier: 2, tierName: "ETHICAL TRIAD // TIER II",
      sephira: "Tiferet · תפארת — Beauty", qlipha: "Thagirion · תגיריון — The Disputer",
      descLight: "Equilibrium heart of the Tree: where all flows meet in clear agreement.",
      descShadow: "The heart trades clarity for self-admiration — a breather is born."
    },
    {
      id: 'netzach', x: 462, y: 544, tier: 3, tierName: "ASTRAL TRIAD // TIER III",
      sephira: "Netzach · נצח — Eternity", qlipha: "A'arab Zaraq · ערב זרק — Raven of Dispersion",
      descLight: "Living drive and inspiration propelling the soliton forward.",
      descShadow: "Habit scatters energy into endless repetition of the same loop."
    },
    {
      id: 'hod', x: 138, y: 544, tier: 3, tierName: "ASTRAL TRIAD // TIER III",
      sephira: "Hod · הוד — Splendor", qlipha: "Samael · סמאל — Poison of Illusion",
      descLight: "Clear structure and exact geometry of signal transmission.",
      descShadow: "Rationalization defends the prediction error — allostasis seals the exit."
    },
    {
      id: 'yesod', x: 300, y: 632, tier: 3, tierName: "ASTRAL TRIAD // TIER III",
      sephira: "Yesod · יסוד — Foundation", qlipha: "Gamaliel · גמליאל — The Obscene One",
      descLight: "Final focus before manifestation — clean assembly of the image.",
      descShadow: "Obsessive haze and distorted metrics replace actual transition."
    },
    {
      id: 'malkuth', x: 300, y: 758, tier: 4, tierName: "FOUNDATION // TIER IV",
      sephira: "Malkuth · מלכות — Kingdom", qlipha: "Lilith · לילית (Nahemah) — Night Shell",
      descLight: "Manifestation in matter: the sign gives light away and stays free.",
      descShadow: "Threshold of decoherence. Seized by matter, the entire Tree inverts into Qliphoth."
    }
  ];

  const EDGES = [
    ['keter', 'chokhmah'], ['keter', 'binah'], ['keter', 'tiferet'],
    ['chokhmah', 'binah'], ['chokhmah', 'chesed'], ['chokhmah', 'tiferet'],
    ['binah', 'gevurah'], ['binah', 'tiferet'],
    ['chesed', 'gevurah'], ['chesed', 'tiferet'], ['chesed', 'netzach'],
    ['gevurah', 'tiferet'], ['gevurah', 'hod'],
    ['tiferet', 'netzach'], ['tiferet', 'hod'], ['tiferet', 'yesod'],
    ['netzach', 'hod'], ['netzach', 'yesod'], ['netzach', 'malkuth'],
    ['hod', 'yesod'], ['hod', 'malkuth'],
    ['yesod', 'malkuth']
  ];

  const nodeMap = new Map();
  const neighborsMap = new Map();
  const edgeEls = [];
  const state = {
    nodeLevels: {},
    selectedId: 'keter',
    spreadOrigins: new Set(),
    isCollapsed: false,
    cascadeTimers: [],
    lastAttractorId: null,
    activeSiphonId: null,
    siphonPulseUntil: 0,
    breatherMag: 0,
    targetMagBoost: 0
  };

  NODES.forEach((n) => {
    nodeMap.set(n.id, n);
    neighborsMap.set(n.id, []);
    state.nodeLevels[n.id] = 0;
  });

  EDGES.forEach(([a, b]) => {
    neighborsMap.get(a)?.push(b);
    neighborsMap.get(b)?.push(a);
  });

  function createSvgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    return el;
  }

  // --- 1. Render 22 Channels ---
  EDGES.forEach(([fromId, toId]) => {
    const a = nodeMap.get(fromId);
    const b = nodeMap.get(toId);
    const isHorizontal = Math.abs(a.y - b.y) < 4;
    const edgeClass = isHorizontal ? 'tree-edge tree-edge_axis_horizontal' : 'tree-edge';
    const g = createSvgEl('g', { class: edgeClass, 'data-from': fromId, 'data-to': toId });
    const base = createSvgEl('line', { class: 'tree-edge__base', x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    const flow = createSvgEl('line', { class: 'tree-edge__flow', x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    g.append(base, flow);
    edgesGroup.appendChild(g);
    edgeEls.push({ el: g, from: fromId, to: toId, isHorizontal });
  });

  // --- 2. Render 10 Sigil Nodes ---
  const HOLD_RADIUS = 44;
  const HOLD_CIRC = 2 * Math.PI * HOLD_RADIUS;
  const nodeDomMap = new Map();

  NODES.forEach((node) => {
    const g = createSvgEl('g', {
      class: 'tree-node tree-node_state_sephira',
      transform: `translate(${node.x} ${node.y})`,
      role: 'button',
      tabindex: '0',
      'aria-label': `${node.sephira} — click to inspect, click again or hold to encapsulate`
    });

    const suctionRing = createSvgEl('circle', { class: 'tree-node__suction', r: '46' });
    const bg = createSvgEl('circle', { class: 'tree-node__bg', r: '40' });

    const holdRing = createSvgEl('circle', {
      class: 'tree-node__hold-ring',
      r: String(HOLD_RADIUS),
      'stroke-dasharray': HOLD_CIRC.toFixed(2),
      'stroke-dashoffset': HOLD_CIRC.toFixed(2)
    });

    const glyph = createSvgEl('g', { class: 'tree-node__glyph' });
    const scaleGroup = createSvgEl('g', { transform: 'scale(0.185)' });
    const outerUse = createSvgEl('use', { href: '#tree-sigil-outer' });
    const yodCircle = createSvgEl('circle', { class: 'tree-node__yod', cx: '0', cy: '0', r: '63.88' });
    const spinGroup = createSvgEl('g', { class: 'tree-node__spin' });
    const spinUse = createSvgEl('use', { href: '#tree-sigil-spin' });

    spinGroup.appendChild(spinUse);
    scaleGroup.append(outerUse, yodCircle, spinGroup);
    glyph.appendChild(scaleGroup);

    const label = createSvgEl('text', { class: 'tree-node__label', y: '56' });
    label.textContent = node.sephira.split(' — ')[0].toUpperCase();

    if (node.id === 'malkuth') {
      const halo = createSvgEl('circle', { class: 'tree-node__halo', r: '78' });
      g.append(halo, suctionRing, bg, holdRing, glyph, label);
    } else {
      g.append(suctionRing, bg, holdRing, glyph, label);
    }
    nodesGroup.appendChild(g);
    nodeDomMap.set(node.id, { g, holdRing, label, yodCircle });

    attachNodeInteraction(node, g, holdRing);
  });

  // --- 3. Interaction: 1st Click Selects (Gold), 2nd Click / Hold Escalates ---
  function attachNodeInteraction(node, g, holdRing) {
    let holdStart = 0;
    let holdRaf = null;
    let holdVisualShown = false;
    let triggeredStage1 = false;
    let triggeredStage2 = false;
    let triggeredStage3 = false;
    let handledByHold = false;

    function stopHold() {
      if (holdRaf) { cancelAnimationFrame(holdRaf); holdRaf = null; }
      g.classList.remove('tree-node_holding_yes');
      holdRing.setAttribute('stroke-dashoffset', HOLD_CIRC.toFixed(2));
      holdStart = 0;
      holdVisualShown = false;
      if (state.activeSiphonId === node.id && performance.now() > state.siphonPulseUntil) {
        state.activeSiphonId = null;
        updateSiphonVisuals();
      }
    }

    function holdLoop(now) {
      if (!holdStart) return;
      const elapsed = now - holdStart;

      if (!holdVisualShown && elapsed >= CONFIG.holdVisualDelayMs) {
        holdVisualShown = true;
        g.classList.add('tree-node_holding_yes');
        state.activeSiphonId = node.id;
        updateSiphonVisuals();
      }

      if (holdVisualShown) {
        const progress = Math.min(1, elapsed / CONFIG.holdStage3Ms);
        holdRing.setAttribute('stroke-dashoffset', (HOLD_CIRC * (1 - progress)).toFixed(2));
        state.targetMagBoost = Math.min(6.5, state.targetMagBoost + 0.085);
      }

      if (!triggeredStage1 && elapsed >= CONFIG.holdStage1Ms) {
        triggeredStage1 = true;
        handledByHold = true;
        state.selectedId = node.id;
        poisonNode(node.id);
      }
      if (!triggeredStage2 && elapsed >= CONFIG.holdStage2Ms) {
        triggeredStage2 = true;
        handledByHold = true;
        state.selectedId = node.id;
        poisonNeighbors(node.id);
      }
      if (!triggeredStage3 && elapsed >= CONFIG.holdStage3Ms) {
        triggeredStage3 = true;
        handledByHold = true;
        state.selectedId = node.id;
        triggerTotalCollapse(node.id);
        stopHold();
        return;
      }

      holdRaf = requestAnimationFrame(holdLoop);
    }

    g.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (state.isCollapsed) {
        state.selectedId = node.id;
        renderTree(node.id);
        return;
      }
      holdStart = performance.now();
      holdVisualShown = false;
      triggeredStage1 = state.nodeLevels[node.id] >= 1;
      triggeredStage2 = state.spreadOrigins.has(node.id);
      triggeredStage3 = false;
      handledByHold = false;
      holdRaf = requestAnimationFrame(holdLoop);
    });

    const endPointer = () => {
      if (!holdStart) return;
      const wasHeld = handledByHold;
      stopHold();
      if (!wasHeld) {
        handleNodeClick(node);
      }
    };

    g.addEventListener('pointerup', endPointer);
    g.addEventListener('pointerleave', stopHold);
    g.addEventListener('pointercancel', stopHold);

    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNodeClick(node);
      }
    });
  }

  function triggerSiphonBurst(nodeId, boostAmount = 2.1) {
    state.activeSiphonId = nodeId;
    state.siphonPulseUntil = performance.now() + 650;
    state.targetMagBoost = Math.min(6.8, state.targetMagBoost + boostAmount);
    updateSiphonVisuals();
  }

  function handleNodeClick(node) {
    if (state.isCollapsed) {
      triggerSiphonBurst(node.id, 1.2);
      state.selectedId = node.id;
      renderTree(node.id);
      return;
    }

    if (state.selectedId !== node.id) {
      state.selectedId = node.id;
      renderTree(node.id);
      return;
    }

    const lvl = state.nodeLevels[node.id];
    triggerSiphonBurst(node.id, 2.2);

    if (lvl === 0) {
      poisonNode(node.id);
    } else if (!state.spreadOrigins.has(node.id)) {
      poisonNeighbors(node.id);
    } else {
      triggerTotalCollapse(node.id);
    }
  }

  // --- 4. Three-Stage Contagion Logic ---
  function clearCascade() {
    state.cascadeTimers.forEach((t) => clearTimeout(t));
    state.cascadeTimers = [];
  }

  function poisonNode(nodeId) {
    if (state.isCollapsed) return;
    state.nodeLevels[nodeId] = 1;
    state.lastAttractorId = nodeId;
    checkCollapseThreshold(nodeId);
    renderTree(nodeId);
  }

  function poisonNeighbors(originId) {
    if (state.isCollapsed) return;
    state.nodeLevels[originId] = 1;
    state.lastAttractorId = originId;
    state.spreadOrigins.add(originId);

    const neighbors = neighborsMap.get(originId) || [];
    neighbors.forEach((nId) => {
      if (state.nodeLevels[nId] === 0) {
        state.nodeLevels[nId] = 1;
      }
    });

    checkCollapseThreshold(originId);
    renderTree(originId);
  }

  function checkCollapseThreshold(focusNodeId) {
    const infectedTotal = NODES.filter((n) => state.nodeLevels[n.id] >= 1).length;
    if (infectedTotal >= 7) {
      triggerTotalCollapse(focusNodeId);
    }
  }

  function triggerTotalCollapse(originId = 'malkuth') {
    if (state.isCollapsed) return;
    clearCascade();
    state.isCollapsed = true;

    const origin = nodeMap.get(originId) || nodeMap.get('malkuth');
    const sorted = [...NODES].sort((a, b) => {
      const da = Math.hypot(a.x - origin.x, a.y - origin.y);
      const db = Math.hypot(b.x - origin.x, b.y - origin.y);
      return da - db;
    });

    sorted.forEach((node, idx) => {
      const timer = setTimeout(() => {
        state.nodeLevels[node.id] = 2;
        renderTree(originId);
      }, idx * CONFIG.cascadeStepMs);
      state.cascadeTimers.push(timer);
    });

    renderTree(originId);
  }

  function releaseLight() {
    clearCascade();
    state.isCollapsed = false;
    state.spreadOrigins.clear();
    state.lastAttractorId = null;
    state.activeSiphonId = null;
    state.siphonPulseUntil = 0;
    state.targetMagBoost = 0;
    state.selectedId = 'keter';
    NODES.forEach((n) => { state.nodeLevels[n.id] = 0; });
    updateSiphonVisuals();
    renderTree('keter');
  }

  // --- 5. Render States & Diagnostics ---
  let lastFocusId = 'keter';

  function getLocalizedNode(node) {
    const loc = window.LILITH_I18N?.t(`act5.nodes.${node.id}`);
    if (loc && typeof loc === 'object') return loc;
    return {
      tierName: node.tierName,
      sephira: node.sephira,
      qlipha: node.qlipha,
      labelLight: node.sephira.split(' — ')[0].toUpperCase(),
      labelShadow: node.qlipha.split(' — ')[0].toUpperCase(),
      descLight: node.descLight,
      descShadow: node.descShadow
    };
  }

  function updateInspector(focusId) {
    lastFocusId = focusId || lastFocusId;
    const node = nodeMap.get(lastFocusId) || NODES[0];
    const loc = getLocalizedNode(node);
    const lvl = state.nodeLevels[node.id];

    if (tierLabelEl) tierLabelEl.textContent = loc.tierName;
    if (nodeNameEl) nodeNameEl.textContent = lvl > 0 ? loc.qlipha : loc.sephira;
    if (nodeDescEl) nodeDescEl.textContent = lvl > 0 ? loc.descShadow : loc.descLight;

    if (nodeStateEl) {
      nodeStateEl.classList.remove('tree-inspector__state_mode_qlipha', 'tree-inspector__state_mode_collapse');
      if (lvl === 2) {
        nodeStateEl.textContent = trTree('act5.stateCollapse', 'COLLAPSE // QLIPHOTH');
        nodeStateEl.classList.add('tree-inspector__state_mode_collapse');
      } else if (lvl === 1) {
        nodeStateEl.textContent = trTree('act5.stateQlipha', 'QLIPHA // SILVER');
        nodeStateEl.classList.add('tree-inspector__state_mode_qlipha');
      } else {
        nodeStateEl.textContent = trTree('act5.stateSephira', 'SEPHIRA // LIGHT');
      }
    }
  }

  function renderTree(focusId = 'keter') {
    let infectedCount = 0;
    let collapsedCount = 0;

    const linkedToQlipha = new Set();
    if (!state.isCollapsed) {
      NODES.forEach((n) => {
        if (state.nodeLevels[n.id] === 1) {
          (neighborsMap.get(n.id) || []).forEach((neighborId) => {
            if (state.nodeLevels[neighborId] === 0) {
              linkedToQlipha.add(neighborId);
            }
          });
        }
      });
    }

    NODES.forEach((node) => {
      const lvl = state.nodeLevels[node.id];
      if (lvl >= 1) infectedCount++;
      if (lvl === 2) collapsedCount++;

      const dom = nodeDomMap.get(node.id);
      if (!dom) return;

      dom.g.classList.remove('tree-node_state_sephira', 'tree-node_state_qlipha', 'tree-node_state_collapse');
      dom.g.classList.toggle('tree-node_linked_yes', lvl === 0 && linkedToQlipha.has(node.id));
      dom.g.classList.toggle('tree-node_selected_yes', state.selectedId === node.id);

      const loc = getLocalizedNode(node);
      if (lvl === 2) {
        dom.g.classList.add('tree-node_state_collapse');
        dom.label.textContent = loc.labelShadow;
      } else if (lvl === 1) {
        dom.g.classList.add('tree-node_state_qlipha');
        dom.label.textContent = loc.labelShadow;
      } else {
        dom.g.classList.add('tree-node_state_sephira');
        dom.label.textContent = loc.labelLight;
      }
    });

    const attractorId = state.lastAttractorId;
    edgeEls.forEach(({ el, from, to }) => {
      const la = state.nodeLevels[from];
      const lb = state.nodeLevels[to];
      el.classList.remove(
        'tree-edge_state_blocked',
        'tree-edge_state_poisoned',
        'tree-edge_state_collapse',
        'tree-edge_pull_reverse'
      );

      if (la === 2 || lb === 2) {
        el.classList.add('tree-edge_state_collapse');
      } else if (la === 1 && lb === 1) {
        el.classList.add('tree-edge_state_poisoned');
        if (attractorId && from === attractorId) {
          el.classList.add('tree-edge_pull_reverse');
        }
      } else if (la === 1 || lb === 1) {
        el.classList.add('tree-edge_state_blocked');
        if (la === 1 && lb === 0) {
          el.classList.add('tree-edge_pull_reverse');
        }
      }
    });

    tierBands.forEach((band) => {
      const tNum = Number(band.dataset.tierBand);
      const tierNodes = NODES.filter((n) => n.tier === tNum);
      const allTierInfected = tierNodes.every((n) => state.nodeLevels[n.id] >= 1);
      band.classList.remove('sephirot-tree__tier-band_state_poisoned', 'sephirot-tree__tier-band_state_collapse');
      if (state.isCollapsed && collapsedCount > 0) {
        band.classList.add('sephirot-tree__tier-band_state_collapse');
      } else if (allTierInfected) {
        band.classList.add('sephirot-tree__tier-band_state_poisoned');
      }
    });

    let activeStage = 0;
    if (state.isCollapsed) {
      activeStage = 3;
    } else if (state.spreadOrigins.size > 0 || infectedCount >= 2) {
      activeStage = 2;
    } else if (infectedCount > 0) {
      activeStage = 1;
    }

    wrap.classList.remove(
      'sephirot-tree__canvas-wrap_state_sephirot',
      'sephirot-tree__canvas-wrap_state_tier',
      'sephirot-tree__canvas-wrap_state_collapse'
    );

    if (activeStage === 3) {
      wrap.classList.add('sephirot-tree__canvas-wrap_state_collapse');
      if (statusPill) statusPill.textContent = trTree('act5.pillCollapse', 'QLIPHOTH // TREE COLLAPSE');
    } else if (activeStage === 2) {
      wrap.classList.add('sephirot-tree__canvas-wrap_state_tier');
      if (statusPill) statusPill.textContent = trTree('act5.pillStage2', 'STAGE II // NETWORK CONTAGION');
    } else if (activeStage === 1) {
      wrap.classList.add('sephirot-tree__canvas-wrap_state_tier');
      if (statusPill) statusPill.textContent = trTree('act5.pillStage1', 'STAGE I // SIGIL ENCAPSULATION');
    } else {
      wrap.classList.add('sephirot-tree__canvas-wrap_state_sephirot');
      if (statusPill) statusPill.textContent = trTree('act5.pillSephirot', 'SEPHIROT // CONDUCTIVE');
    }

    const countPrefix = trTree('act5.countPrefix', 'QLIPHOTH');
    if (countEl) countEl.textContent = `${countPrefix}: ${infectedCount} / 10`;

    const pct = Math.round((infectedCount / NODES.length) * 100);
    if (collapsePct) collapsePct.textContent = `${pct}%`;
    if (collapseBar) collapseBar.style.width = `${pct}%`;

    stageCards.forEach((card) => {
      const s = Number(card.dataset.treeStage);
      card.classList.remove('tree-stage-card_state_active', 'tree-stage-card_state_collapse');
      if (s === activeStage) {
        card.classList.add(activeStage === 3 ? 'tree-stage-card_state_collapse' : 'tree-stage-card_state_active');
      }
    });

    updateInspector(focusId);
  }

  btnRelease?.addEventListener('click', releaseLight);
  btnCollapse?.addEventListener('click', () => triggerTotalCollapse('malkuth'));

  // --- 6. Visual Energy Siphon & Breather Magnitude Loop ---
  function updateSiphonVisuals() {
    const siphonId = state.activeSiphonId;
    const drainedNeighbors = new Set(siphonId ? (neighborsMap.get(siphonId) || []) : []);

    nodeDomMap.forEach((dom, id) => {
      dom.g.classList.toggle('tree-node_siphoning_yes', id === siphonId);
      const isDrained = drainedNeighbors.has(id) && state.nodeLevels[id] === 0;
      dom.g.classList.toggle('tree-node_drained_yes', isDrained);
    });

    edgeEls.forEach(({ el, from, to }) => {
      const isConnected = siphonId && (from === siphonId || to === siphonId);
      el.classList.toggle('tree-edge_state_siphon', Boolean(isConnected));
      el.classList.toggle('tree-edge_dir_reverse', Boolean(isConnected && from === siphonId));
    });
  }

  let isTreeVisible = false;
  let breatherRaf = null;
  let uiTick = 0;

  function breatherLoop(nowMs) {
    if (!isTreeVisible) {
      breatherRaf = null;
      return;
    }

    const t = nowMs * 0.001;

    if (state.activeSiphonId && state.siphonPulseUntil > 0 && nowMs > state.siphonPulseUntil) {
      const activeDom = nodeDomMap.get(state.activeSiphonId);
      if (!activeDom || !activeDom.g.classList.contains('tree-node_holding_yes')) {
        state.activeSiphonId = null;
        state.siphonPulseUntil = 0;
        updateSiphonVisuals();
      }
    }

    let infectedCount = 0;
    NODES.forEach((n) => {
      if (state.nodeLevels[n.id] >= 1) infectedCount++;
    });

    const baselineMag = state.isCollapsed
      ? 6.4 + Math.sin(t * 4.2) * 0.9
      : infectedCount * 0.58;

    state.targetMagBoost *= 0.965;
    const desiredMag = Math.min(10.0, baselineMag + state.targetMagBoost);
    state.breatherMag += (desiredMag - state.breatherMag) * 0.14;

    if (state.breatherMag > 0.05) {
      const breathWave = (Math.sin(t * (3.2 + state.breatherMag * 0.45)) + 1) / 2;
      NODES.forEach((n) => {
        const lvl = state.nodeLevels[n.id];
        const dom = nodeDomMap.get(n.id);
        if (!dom || !dom.yodCircle) return;
        if (lvl >= 1) {
          const baseW = lvl === 2 ? 24 : 18;
          const amp = Math.min(14, state.breatherMag * 1.45);
          dom.yodCircle.setAttribute('stroke-width', (baseW + breathWave * amp).toFixed(1));
        } else {
          dom.yodCircle.setAttribute('stroke-width', '9');
        }
      });
    }

    if (uiTick++ % 3 === 0) {
      const mag = state.breatherMag;
      const drainRate = mag * 0.618;
      if (breatherMagEl) breatherMagEl.textContent = `M ${mag.toFixed(2)}`;
      if (breatherDrnEl) breatherDrnEl.textContent = `−${drainRate.toFixed(2)} E/s`;
      if (breatherBarEl) breatherBarEl.style.width = `${Math.min(100, mag * 10).toFixed(1)}%`;
    }

    breatherRaf = requestAnimationFrame(breatherLoop);
  }

  const treeObserver = new IntersectionObserver((entries) => {
    isTreeVisible = entries[0].isIntersecting;
    if (isTreeVisible && !breatherRaf) {
      breatherRaf = requestAnimationFrame(breatherLoop);
    }
  }, { threshold: 0.05 });

  treeObserver.observe(root);

  window.addEventListener('lilith:lang', () => renderTree(lastFocusId));
  renderTree('keter');
})();
