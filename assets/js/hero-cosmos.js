// Hero Cosmos: builds a quiet twinkling background starfield plus an interactive
// Southern Sky celestial atlas (Crux, Centaurus & Musca) beside the hero title.
// Features authentic spectral tints, a diagonal Milky Way star band, the Coalsack
// dark nebula, the Jewel Box (kappa Crucis) cluster, Omega Centauri, and faint
// RA/Dec atlas arcs. Clicking all 12 spark stars traces the constellations,
// reveals their Bayer designations, and opens a hidden page (first light).
(function () {
    'use strict';

    const hero = document.getElementById('hero');
    const cosmos = document.getElementById('hero-cosmos');
    const starfield = document.getElementById('hero-starfield');
    const constellation = document.getElementById('hero-constellation');
    const constellationStars = document.getElementById('hero-constellation-stars');
    const constellationReadout = document.getElementById('hero-constellation-readout');
    const constellationSvg = constellation ? constellation.querySelector('.hero-constellation-lines') : null;
    if (!hero || !cosmos || !starfield) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const svgNS = 'http://www.w3.org/2000/svg';

    // ViewBox dimensions for the Southern Sky celestial atlas
    const CONSTELLATION_W = 460;
    const CONSTELLATION_H = 215;

    // 12 curated spark stars spanning Crux, Centaurus (Pointers + Southern Arc), and Musca.
    // Spectral classes: b (blue-white), a (crisp white), g (solar gold), k (warm amber), m (red-orange giant).
    const SPARK_STARS = [
        // Crux (Southern Cross)
        { x: 146, y: 40,  size: 5.8, spec: 'm', bayer: 'γ Cru', name: 'Gacrux',      dx: 0,   dy: -14, anchor: 'middle', ring: 11.5 },
        { x: 92,  y: 80,  size: 4.8, spec: 'b', bayer: 'δ Cru', name: 'Imai',        dx: -12, dy: 3,   anchor: 'end',    ring: 9.5  },
        { x: 192, y: 86,  size: 5.9, spec: 'b', bayer: 'β Cru', name: 'Mimosa',      dx: 12,  dy: -7,  anchor: 'start',  ring: 11.5 },
        { x: 132, y: 142, size: 6.4, spec: 'b', bayer: 'α Cru', name: 'Acrux',       dx: -13, dy: 4,   anchor: 'end',    ring: 13.0 },
        { x: 112, y: 108, size: 4.4, spec: 'k', bayer: 'ε Cru', name: 'Ginan',       dx: -11, dy: 4,   anchor: 'end',    ring: 8.5  },

        // Centaurus (The Pointers & Southern Arc)
        { x: 306, y: 98,  size: 6.0, spec: 'b', bayer: 'β Cen', name: 'Hadar',       dx: 10,  dy: 14,  anchor: 'start',  ring: 12.0 },
        { x: 392, y: 66,  size: 6.5, spec: 'g', bayer: 'α Cen', name: 'Rigil Kent',  dx: 0,   dy: -15, anchor: 'middle', ring: 13.5 },
        { x: 294, y: 46,  size: 4.8, spec: 'b', bayer: 'ε Cen', name: 'ε Centauri',  dx: 11,  dy: -6,  anchor: 'start',  ring: 9.5  },
        { x: 214, y: 28,  size: 4.9, spec: 'a', bayer: 'γ Cen', name: 'Muhlifain',   dx: 11,  dy: 3,   anchor: 'start',  ring: 9.5  },

        // Musca (The Southern Fly)
        { x: 176, y: 170, size: 4.7, spec: 'b', bayer: 'α Mus', name: 'α Muscae',    dx: 11,  dy: -5,  anchor: 'start',  ring: 9.0  },
        { x: 216, y: 186, size: 4.6, spec: 'b', bayer: 'β Mus', name: 'β Muscae',    dx: 11,  dy: 4,   anchor: 'start',  ring: 9.0  },
        { x: 126, y: 188, size: 4.4, spec: 'a', bayer: 'λ Mus', name: 'λ Muscae',    dx: -11, dy: 4,   anchor: 'end',    ring: 8.5  }
    ];

    // Constellation filaments: primary asterisms, secondary detail, and faint inter-constellation guides
    const CONSTELLATION_EDGES = [
        // Crux
        { a: 0, b: 3, kind: 'primary' },   // Gacrux – Acrux
        { a: 1, b: 2, kind: 'primary' },   // Imai – Mimosa
        { a: 1, b: 4, kind: 'secondary' }, // Imai – Ginan
        { a: 4, b: 3, kind: 'secondary' }, // Ginan – Acrux

        // Centaurus
        { a: 5, b: 6, kind: 'primary' },   // Hadar – Alpha Centauri (The Pointers)
        { a: 5, b: 7, kind: 'primary' },   // Hadar – ε Cen
        { a: 7, b: 8, kind: 'primary' },   // ε Cen – Muhlifain

        // Musca
        { a: 9, b: 10, kind: 'primary' },  // α Mus – β Mus
        { a: 9, b: 11, kind: 'primary' },  // α Mus – λ Mus
        { a: 10, b: 11, kind: 'secondary' }, // β Mus – λ Mus

        // Faint astronomical guides linking the Southern Sky landmarks
        { a: 2, b: 5, kind: 'guide' },     // Pointers to Crux (Mimosa – Hadar)
        { a: 3, b: 9, kind: 'guide' },     // Crux to Musca (Acrux – α Mus)
        { a: 0, b: 8, kind: 'guide' }      // Crux to Centaurus (Gacrux – Muhlifain)
    ];

    // Jewel Box (κ Crucis) open cluster nestled just southeast of Mimosa
    const JEWEL_BOX_STARS = [
        { x: 205, y: 97,  size: 2.3, color: '#fb7185', baseOpacity: 0.78 }, // ruby red supergiant
        { x: 209, y: 95,  size: 2.1, color: '#93c5fd', baseOpacity: 0.74 }, // sapphire blue
        { x: 202, y: 101, size: 1.9, color: '#fde68a', baseOpacity: 0.72 }, // warm gold
        { x: 208, y: 102, size: 1.8, color: '#e0f2fe', baseOpacity: 0.7  }, // diamond white
        { x: 212, y: 99,  size: 1.6, color: '#a5f3fc', baseOpacity: 0.62 }, // pale cyan
        { x: 204, y: 94,  size: 1.5, color: '#c4b5fd', baseOpacity: 0.58 }  // faint violet-blue
    ];

    // Constellation groups: each reveals its name cleanly as soon as all its stars are lit
    const CONSTELLATION_GROUPS = [
        { id: 'crux',      label: 'CRUX',      indices: [0, 1, 2, 3, 4], x: 52,  y: 34,  anchor: 'start'  },
        { id: 'centaurus', label: 'CENTAURUS', indices: [5, 6, 7, 8],    x: 348, y: 132, anchor: 'middle' },
        { id: 'musca',     label: 'MUSCA',     indices: [9, 10, 11],     x: 172, y: 207, anchor: 'middle' }
    ];

    const HIDDEN_PAGE_URL = 'pages/first-light.html';
    const BACKGROUND_STAR_COUNT = 85;
    const CLICK_PADDING_PX = 9;

    const sparkStars = [];
    const edgeElements = [];
    const ringElements = [];
    const labelElements = [];
    const groupLabelElements = [];

    // Deterministic PRNG so the Milky Way band is artfully composed and consistent
    function mulberry32(seed) {
        let a = seed >>> 0;
        return function () {
            a |= 0;
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function randomBetween(min, max, rng) {
        const r = rng ? rng() : Math.random();
        return min + r * (max - min);
    }

    function svgEl(tag, attrs) {
        const el = document.createElementNS(svgNS, tag);
        if (attrs) {
            Object.keys(attrs).forEach((k) => el.setAttribute(k, String(attrs[k])));
        }
        return el;
    }

    function createStar(options) {
        const star = document.createElement('span');
        star.className = options.className;
        star.style.setProperty('--x', options.x.toFixed(2) + '%');
        star.style.setProperty('--y', options.y.toFixed(2) + '%');
        star.style.setProperty('--size', options.size.toFixed(2) + 'px');
        star.style.setProperty('--base-opacity', options.baseOpacity.toFixed(2));
        star.style.setProperty('--peak-opacity', options.peakOpacity.toFixed(2));
        if (options.duration != null) {
            star.style.setProperty('--duration', options.duration.toFixed(2) + 's');
        }
        if (options.delay != null) {
            star.style.setProperty('--delay', options.delay.toFixed(2) + 's');
        }
        if (options.color) {
            star.style.setProperty('--star-color', options.color);
        }
        star.dataset.size = String(options.size);
        if (options.index != null) {
            star.dataset.sparkIndex = String(options.index);
        }
        return star;
    }

    // 1. Quiet distant ambient starfield across the hero cosmos
    const bgFragment = document.createDocumentFragment();
    for (let i = 0; i < BACKGROUND_STAR_COUNT; i++) {
        const size = randomBetween(1.0, 2.3);
        const baseOpacity = randomBetween(0.08, 0.27);
        bgFragment.appendChild(createStar({
            className: 'hero-star',
            x: randomBetween(0, 100),
            y: randomBetween(0, 100),
            size: size,
            baseOpacity: baseOpacity,
            peakOpacity: Math.min(0.5, baseOpacity + randomBetween(0.1, 0.22)),
            duration: randomBetween(5, 10),
            delay: randomBetween(0, 9)
        }));
    }
    starfield.appendChild(bgFragment);

    // 2. Build the Southern Sky Celestial Atlas SVG layers
    const interactiveLayer = constellationStars || starfield;
    const useConstellation = Boolean(constellation && constellationStars);

    if (useConstellation && constellationSvg) {
        const defs = svgEl('defs');

        // Soft diagonal Milky Way glow
        const mwGrad = svgEl('radialGradient', { id: 'atlas-mw-grad', cx: '50%', cy: '50%', r: '50%' });
        mwGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': 'var(--atlas-mw-core, rgba(165, 180, 252, 0.16))' }));
        mwGrad.appendChild(svgEl('stop', { offset: '48%', 'stop-color': 'var(--atlas-mw-mid, rgba(125, 211, 252, 0.07))' }));
        mwGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': 'rgba(125, 211, 252, 0)' }));
        defs.appendChild(mwGrad);

        // Coalsack dark nebula subtle dust pocket
        const coalGrad = svgEl('radialGradient', { id: 'atlas-coalsack-grad', cx: '50%', cy: '50%', r: '50%' });
        coalGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': 'var(--atlas-coalsack-core, rgba(2, 6, 23, 0.62))' }));
        coalGrad.appendChild(svgEl('stop', { offset: '65%', 'stop-color': 'var(--atlas-coalsack-mid, rgba(2, 6, 23, 0.24))' }));
        coalGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': 'rgba(2, 6, 23, 0)' }));
        defs.appendChild(coalGrad);

        // Omega Centauri fuzzy globular cluster halo
        const omegaGrad = svgEl('radialGradient', { id: 'atlas-omega-grad', cx: '50%', cy: '50%', r: '50%' });
        omegaGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': 'var(--atlas-dso-core, rgba(224, 231, 255, 0.55))' }));
        omegaGrad.appendChild(svgEl('stop', { offset: '45%', 'stop-color': 'var(--atlas-dso-mid, rgba(196, 181, 253, 0.22))' }));
        omegaGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': 'rgba(196, 181, 253, 0)' }));
        defs.appendChild(omegaGrad);

        // Carina Nebula soft distant rose-violet glow on the western edge
        const carinaGrad = svgEl('radialGradient', { id: 'atlas-carina-grad', cx: '50%', cy: '50%', r: '50%' });
        carinaGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': 'var(--atlas-carina-core, rgba(244, 114, 182, 0.14))' }));
        carinaGrad.appendChild(svgEl('stop', { offset: '55%', 'stop-color': 'var(--atlas-carina-mid, rgba(167, 139, 250, 0.06))' }));
        carinaGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': 'rgba(167, 139, 250, 0)' }));
        defs.appendChild(carinaGrad);

        constellationSvg.appendChild(defs);

        // Layer A: Nebulae & Deep-Sky Landmarks
        const nebulaeGroup = svgEl('g', { class: 'atlas-nebulae' });
        nebulaeGroup.appendChild(svgEl('ellipse', {
            cx: 226, cy: 104, rx: 225, ry: 54,
            transform: 'rotate(-11 226 104)',
            fill: 'url(#atlas-mw-grad)'
        }));
        nebulaeGroup.appendChild(svgEl('ellipse', {
            cx: 40, cy: 108, rx: 38, ry: 24,
            transform: 'rotate(-18 40 108)',
            fill: 'url(#atlas-carina-grad)'
        }));
        nebulaeGroup.appendChild(svgEl('ellipse', {
            cx: 166, cy: 122, rx: 27, ry: 18,
            transform: 'rotate(20 166 122)',
            fill: 'url(#atlas-coalsack-grad)'
        }));

        // Omega Centauri soft globular cluster glow (no chart ring/label clutter)
        nebulaeGroup.appendChild(svgEl('circle', {
            cx: 266, cy: 19, r: 8.5,
            fill: 'url(#atlas-omega-grad)'
        }));

        constellationSvg.appendChild(nebulaeGroup);

        // Layer B: Base constellation lines + animated luminous overlay lines
        const baseEdgesGroup = svgEl('g', { class: 'atlas-edges-base' });
        const litEdgesGroup = svgEl('g', { class: 'atlas-edges-lit' });

        CONSTELLATION_EDGES.forEach((edge) => {
            const p1 = SPARK_STARS[edge.a];
            const p2 = SPARK_STARS[edge.b];
            const length = Math.hypot(p2.x - p1.x, p2.y - p1.y);

            const baseClass = edge.kind === 'guide'
                ? 'hero-constellation-line hero-constellation-line--guide'
                : edge.kind === 'secondary'
                    ? 'hero-constellation-line hero-constellation-line--secondary'
                    : 'hero-constellation-line';

            const baseLine = svgEl('line', {
                x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
                class: baseClass
            });
            baseEdgesGroup.appendChild(baseLine);

            const litLine = svgEl('line', {
                x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
                class: 'hero-constellation-beam' + (edge.kind === 'guide' ? ' hero-constellation-beam--guide' : ''),
                'stroke-dasharray': length.toFixed(1),
                'stroke-dashoffset': length.toFixed(1)
            });
            litLine.style.setProperty('--edge-len', length.toFixed(1));
            litEdgesGroup.appendChild(litLine);

            edgeElements.push({ edge: edge, baseEl: baseLine, litEl: litLine });
        });
        constellationSvg.appendChild(baseEdgesGroup);
        constellationSvg.appendChild(litEdgesGroup);

        // Layer D: Magnitude rings around each primary star
        const ringsGroup = svgEl('g', { class: 'atlas-rings' });
        SPARK_STARS.forEach((preset, index) => {
            const ring = svgEl('circle', {
                cx: preset.x,
                cy: preset.y,
                r: preset.ring,
                class: 'atlas-star-ring',
                'data-spark-index': index
            });
            ringsGroup.appendChild(ring);
            ringElements.push(ring);
        });
        constellationSvg.appendChild(ringsGroup);

        // Layer E: Whispered Bayer labels (revealed on hover or discovery)
        const labelsGroup = svgEl('g', { class: 'atlas-labels' });
        SPARK_STARS.forEach((preset, index) => {
            const text = svgEl('text', {
                x: preset.x + preset.dx,
                y: preset.y + preset.dy,
                'text-anchor': preset.anchor,
                class: 'atlas-star-label',
                'data-spark-index': index
            });
            text.textContent = preset.bayer;
            labelsGroup.appendChild(text);
            labelElements.push(text);
        });
        constellationSvg.appendChild(labelsGroup);

        // Layer F: Constellation titles (Crux, Centaurus, Musca — revealed as each is completed)
        const groupLabelsGroup = svgEl('g', { class: 'atlas-group-labels' });
        CONSTELLATION_GROUPS.forEach((grp) => {
            const text = svgEl('text', {
                x: grp.x,
                y: grp.y,
                'text-anchor': grp.anchor,
                class: 'atlas-constellation-name'
            });
            text.textContent = grp.label;
            groupLabelsGroup.appendChild(text);
            groupLabelElements.push({ group: grp, el: text });
        });
        constellationSvg.appendChild(groupLabelsGroup);
    }

    // 3. Populate Milky Way field stars, Jewel Box cluster, and the 12 spark stars
    const clusterFragment = document.createDocumentFragment();

    if (useConstellation) {
        const rng = mulberry32(20261215);

        // 58 multi-tiered Milky Way & Southern Sky field stars
        const FIELD_STAR_COUNT = 58;
        let placed = 0;
        let attempts = 0;
        while (placed < FIELD_STAR_COUNT && attempts < 300) {
            attempts++;
            const inBand = rng() < 0.72;
            const x = randomBetween(14, CONSTELLATION_W - 14, rng);
            let y;
            if (inBand) {
                // Diagonal galactic plane sweeping through Carina -> Crux -> Pointers
                const bandCenterY = 122 - 0.13 * (x - 160);
                // Sum of two uniforms approximates a soft bell curve around the band
                const spread = (rng() + rng() - 1) * 58;
                y = Math.max(10, Math.min(CONSTELLATION_H - 10, bandCenterY + spread));
            } else {
                y = randomBetween(10, CONSTELLATION_H - 10, rng);
            }

            // Keep the Coalsack dark nebula pocket authentically sparse
            const dxCoal = (x - 166) / 25;
            const dyCoal = (y - 122) / 16;
            if (dxCoal * dxCoal + dyCoal * dyCoal < 1.0 && rng() < 0.88) {
                continue;
            }

            // Avoid crowding directly on top of a clickable spark star
            let tooClose = false;
            for (let s = 0; s < SPARK_STARS.length; s++) {
                if (Math.hypot(x - SPARK_STARS[s].x, y - SPARK_STARS[s].y) < 11) {
                    tooClose = true;
                    break;
                }
            }
            if (tooClose) continue;

            const tier = rng();
            const size = tier > 0.86 ? randomBetween(2.0, 2.7, rng)
                : tier > 0.45 ? randomBetween(1.4, 2.0, rng)
                    : randomBetween(1.0, 1.4, rng);
            const baseOpacity = tier > 0.86 ? randomBetween(0.32, 0.48, rng)
                : tier > 0.45 ? randomBetween(0.18, 0.32, rng)
                    : randomBetween(0.1, 0.22, rng);

            clusterFragment.appendChild(createStar({
                className: 'hero-star hero-star--field',
                x: (x / CONSTELLATION_W) * 100,
                y: (y / CONSTELLATION_H) * 100,
                size: size,
                baseOpacity: baseOpacity,
                peakOpacity: Math.min(0.75, baseOpacity + randomBetween(0.14, 0.26, rng)),
                duration: randomBetween(3.8, 8.5, rng),
                delay: randomBetween(0, 7, rng)
            }));
            placed++;
        }

        // Jewel Box (κ Crucis) micro-cluster beside Mimosa
        JEWEL_BOX_STARS.forEach((jb, i) => {
            clusterFragment.appendChild(createStar({
                className: 'hero-star hero-star--jewel',
                x: (jb.x / CONSTELLATION_W) * 100,
                y: (jb.y / CONSTELLATION_H) * 100,
                size: jb.size,
                color: jb.color,
                baseOpacity: jb.baseOpacity,
                peakOpacity: Math.min(0.95, jb.baseOpacity + 0.2),
                duration: 3.4 + i * 0.55,
                delay: i * 0.4
            }));
        });
    }

    // 12 interactive spark stars with spectral tints and gently staggered organic shimmer
    SPARK_STARS.forEach((preset, index) => {
        const star = createStar({
            className: 'hero-star hero-star--spark hero-star--spec-' + preset.spec,
            x: (preset.x / CONSTELLATION_W) * 100,
            y: (preset.y / CONSTELLATION_H) * 100,
            size: preset.size,
            baseOpacity: 0.9,
            peakOpacity: 1,
            delay: ((index * 0.37) % 2.4),
            index: index
        });
        clusterFragment.appendChild(star);
        sparkStars.push(star);
    });

    interactiveLayer.appendChild(clusterFragment);

    // ---- Easter egg: click every spark star → trace Southern Sky & open First Light ----
    const foundIndices = new Set();
    let hoveredIndex = -1;
    let eggActive = false;

    function starClientPosition(star) {
        const rect = star.getBoundingClientRect();
        return {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2
        };
    }

    function clickRadiusFor(star) {
        const size = parseFloat(star.dataset.size) || 5;
        return size / 2 + CLICK_PADDING_PX;
    }

    function findNearestSparkStar(clientX, clientY) {
        let best = null;
        let bestDist = Infinity;
        for (let i = 0; i < sparkStars.length; i++) {
            const star = sparkStars[i];
            const pos = starClientPosition(star);
            const dist = Math.hypot(clientX - pos.x, clientY - pos.y);
            const maxDist = clickRadiusFor(star);
            if (dist <= maxDist && dist < bestDist) {
                bestDist = dist;
                best = star;
            }
        }
        return best;
    }

    function setHoveredStar(nextIndex) {
        if (hoveredIndex === nextIndex) return;
        if (hoveredIndex >= 0) {
            if (ringElements[hoveredIndex]) ringElements[hoveredIndex].classList.remove('is-hovered');
            if (labelElements[hoveredIndex]) labelElements[hoveredIndex].classList.remove('is-hovered');
            if (sparkStars[hoveredIndex]) sparkStars[hoveredIndex].classList.remove('is-hovered');
        }
        hoveredIndex = nextIndex;
        if (hoveredIndex >= 0) {
            if (ringElements[hoveredIndex]) ringElements[hoveredIndex].classList.add('is-hovered');
            if (labelElements[hoveredIndex]) labelElements[hoveredIndex].classList.add('is-hovered');
            if (sparkStars[hoveredIndex]) sparkStars[hoveredIndex].classList.add('is-hovered');
        }
    }

    function spawnClickRipple(preset) {
        if (prefersReducedMotion || !useConstellation) return;
        const ripple = document.createElement('span');
        ripple.className = 'hero-star-ripple hero-star--spec-' + preset.spec;
        ripple.style.setProperty('--x', ((preset.x / CONSTELLATION_W) * 100).toFixed(2) + '%');
        ripple.style.setProperty('--y', ((preset.y / CONSTELLATION_H) * 100).toFixed(2) + '%');
        interactiveLayer.appendChild(ripple);
        ripple.addEventListener('animationend', function () {
            ripple.remove();
        });
    }

    function updateReadout(starPreset, isComplete) {
        if (!constellationReadout) return;
        if (isComplete) {
            constellationReadout.textContent = 'FIRST LIGHT · SOUTHERN SKY';
            constellationReadout.classList.add('is-visible', 'is-complete');
            return;
        }
        if (foundIndices.size > 0 && starPreset) {
            constellationReadout.textContent =
                starPreset.bayer + ' · ' + starPreset.name + '  ' + foundIndices.size + '/' + SPARK_STARS.length;
            constellationReadout.classList.add('is-visible');
        }
    }

    function updateConstellationEdges() {
        edgeElements.forEach((item) => {
            if (foundIndices.has(item.edge.a) && foundIndices.has(item.edge.b)) {
                item.baseEl.classList.add('is-lit');
                item.litEl.classList.add('is-lit');
            }
        });
        groupLabelElements.forEach((item) => {
            const allLit = item.group.indices.every((i) => foundIndices.has(i));
            if (allLit) {
                item.el.classList.add('is-lit');
            }
        });
    }

    function triggerEasterEgg() {
        if (eggActive) return;
        eggActive = true;
        setHoveredStar(-1);

        if (constellation) {
            constellation.classList.add('is-complete');
        }
        edgeElements.forEach((item) => {
            item.baseEl.classList.add('is-lit');
            item.litEl.classList.add('is-lit');
        });
        labelElements.forEach((el) => el.classList.add('is-picked'));
        groupLabelElements.forEach((item) => item.el.classList.add('is-lit'));
        updateReadout(null, true);

        const delayMs = prefersReducedMotion ? 260 : 1550;
        setTimeout(function () {
            window.location.href = HIDDEN_PAGE_URL;
        }, delayMs);
    }

    const pointerSurface = constellation || starfield;

    pointerSurface.addEventListener('mousemove', function (event) {
        if (eggActive) return;
        const star = findNearestSparkStar(event.clientX, event.clientY);
        pointerSurface.style.cursor = star ? 'pointer' : 'default';
        setHoveredStar(star ? Number(star.dataset.sparkIndex) : -1);
    });

    pointerSurface.addEventListener('mouseleave', function () {
        pointerSurface.style.cursor = 'default';
        setHoveredStar(-1);
    });

    pointerSurface.addEventListener('click', function (event) {
        if (eggActive) return;

        const star = findNearestSparkStar(event.clientX, event.clientY);
        if (!star) return;

        const idx = Number(star.dataset.sparkIndex);
        if (foundIndices.has(idx)) return;

        const preset = SPARK_STARS[idx];
        foundIndices.add(idx);
        star.classList.add('is-picked');
        if (ringElements[idx]) ringElements[idx].classList.add('is-picked');
        if (labelElements[idx]) labelElements[idx].classList.add('is-picked');

        spawnClickRipple(preset);
        updateConstellationEdges();
        updateReadout(preset, false);

        if (foundIndices.size >= sparkStars.length) {
            triggerEasterEgg();
        }
    });

    if (prefersReducedMotion) return;

    // Subtle cursor parallax for the starfield and celestial atlas
    const MAX_OFFSET = 14;
    let rafId = null;
    let pendingMx = 0;
    let pendingMy = 0;

    function applyOffset() {
        rafId = null;
        hero.style.setProperty('--mx', pendingMx.toFixed(2) + 'px');
        hero.style.setProperty('--my', pendingMy.toFixed(2) + 'px');
    }

    function scheduleUpdate(mx, my) {
        pendingMx = mx;
        pendingMy = my;
        if (rafId === null) {
            rafId = requestAnimationFrame(applyOffset);
        }
    }

    hero.addEventListener('mousemove', function (event) {
        const rect = hero.getBoundingClientRect();
        const relX = (event.clientX - rect.left) / rect.width - 0.5;
        const relY = (event.clientY - rect.top) / rect.height - 0.5;
        scheduleUpdate(relX * MAX_OFFSET * 2, relY * MAX_OFFSET * 2);
    });

    hero.addEventListener('mouseleave', function () {
        scheduleUpdate(0, 0);
    });
})();
