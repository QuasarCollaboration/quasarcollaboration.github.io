// Hero Cosmos: builds a quiet twinkling background starfield plus an astronomically
// accurate Southern Sky map beside the hero title, computed via a J2000 gnomonic
// tangent-plane projection (North up, East left, centered at RA 14h21m, Dec -63.5 deg).
// Features three separate, unconnected Southern Sky groupings: Crux (5 stars),
// the Pointers of Centaurus (Alpha & Beta Cen), and Triangulum Australe (3 stars),
// along with the true Galactic plane Milky Way band, Coalsack dark nebula, and
// Jewel Box (kappa Crucis) cluster. Clicking all 10 stars reveals the constellation
// names and opens the hidden Queensland Astrophysics page.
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

    // ViewBox dimensions for the Southern Sky tangent-plane projection
    const CONSTELLATION_W = 460;
    const CONSTELLATION_H = 215;

    // 8 curated spark stars forming TWO 100% COMPLETE Southern Sky constellations
    // (Crux + Triangulum Australe) projected from exact J2000 Hipparcos/IAU coordinates
    // (North up, East left, uniform angular scale, no partial constellations).
    // Spectral classes: b (blue-white), a (white), g (solar gold), k (orange-gold), m (red-orange giant).
    const SPARK_STARS = [
        // Crux (Southern Cross, complete 5 bright stars)
        { x: 408.8, y: 20.0,  size: 5.8, spec: 'm', bayer: 'γ Cru', name: 'Gacrux', dx: 0,   dy: -10, anchor: 'middle', ring: 11.5 },
        { x: 426.1, y: 53.7,  size: 4.8, spec: 'b', bayer: 'δ Cru', name: 'Imai',   dx: 11,  dy: 3,   anchor: 'start',  ring: 9.5  },
        { x: 366.0, y: 42.0,  size: 5.9, spec: 'b', bayer: 'β Cru', name: 'Mimosa', dx: -12, dy: -4,  anchor: 'end',    ring: 11.5 },
        { x: 380.0, y: 99.2,  size: 6.4, spec: 'b', bayer: 'α Cru', name: 'Acrux',  dx: 0,   dy: 17,  anchor: 'middle', ring: 13.0 },
        { x: 404.9, y: 69.3,  size: 4.3, spec: 'k', bayer: 'ε Cru', name: 'Ginan',  dx: 11,  dy: 4,   anchor: 'start',  ring: 8.5  },

        // Triangulum Australe (complete 3-star constellation)
        { x: 33.9,  y: 195.0, size: 5.6, spec: 'k', bayer: 'α TrA', name: 'Atria',  dx: 12,  dy: 4,   anchor: 'start',  ring: 11.0 },
        { x: 66.2,  y: 90.8,  size: 4.8, spec: 'a', bayer: 'β TrA', name: 'β TrA',  dx: 0,   dy: -12, anchor: 'middle', ring: 9.5  },
        { x: 136.1, y: 144.4, size: 4.8, spec: 'a', bayer: 'γ TrA', name: 'γ TrA',  dx: 12,  dy: 4,   anchor: 'start',  ring: 9.5  }
    ];

    // True IAU stick-figure edges ONLY. Separate constellations are never connected.
    const CONSTELLATION_EDGES = [
        // Crux (classic two-bar cross; Ginan sits naturally inside without artificial lines)
        { a: 0, b: 3 }, // Gacrux - Acrux
        { a: 2, b: 1 }, // Mimosa - Imai

        // Triangulum Australe (complete triangle)
        { a: 5, b: 6 }, // Atria - Beta TrA
        { a: 6, b: 7 }, // Beta TrA - Gamma TrA
        { a: 7, b: 5 }  // Gamma TrA - Atria
    ];

    // Constellation groups: each reveals its name cleanly once all its stars are lit
    const CONSTELLATION_GROUPS = [
        { id: 'crux', label: 'CRUX',                indices: [0, 1, 2, 3, 4], x: 394, y: 135, anchor: 'middle' },
        { id: 'tra',  label: 'TRIANGULUM AUSTRALE', indices: [5, 6, 7],       x: 92,  y: 184, anchor: 'start'  }
    ];

    // Notable bright non-constellation sky landmarks in their true J2000 positions
    // (Hadar & Alpha Centauri rendered as natural bright field stars, no partial stick lines)
    const POINTER_FIELD_STARS = [
        { x: 236.2, y: 23.9, size: 3.4, color: '#dbeafe', baseOpacity: 0.62 }, // Hadar (Beta Cen)
        { x: 176.6, y: 30.3, size: 3.8, color: '#fef9c3', baseOpacity: 0.68 }  // Alpha Centauri
    ];

    // Jewel Box (kappa Crucis) open cluster at its true projected position beside Mimosa (353.0, 47.3)
    const JEWEL_BOX_STARS = [
        { x: 353.0, y: 47.3, size: 1.9, color: '#fb7185', baseOpacity: 0.56 }, // ruby supergiant
        { x: 356.2, y: 45.6, size: 1.7, color: '#93c5fd', baseOpacity: 0.52 }, // sapphire blue
        { x: 350.6, y: 49.4, size: 1.6, color: '#fde68a', baseOpacity: 0.50 }, // warm gold
        { x: 354.8, y: 50.2, size: 1.5, color: '#e0f2fe', baseOpacity: 0.46 }  // blue-white
    ];

    const HIDDEN_PAGE_URL = 'pages/queensland-skies.html';
    const BACKGROUND_STAR_COUNT = 115;
    const CLICK_PADDING_PX = 9;

    const sparkStars = [];
    const edgeElements = [];
    const ringElements = [];
    const labelElements = [];
    const groupLabelElements = [];

    // Deterministic PRNG so the Milky Way band is consistent on every visit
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

    // 2. Build the Southern Sky SVG layers
    const interactiveLayer = constellationStars || starfield;
    const useConstellation = Boolean(constellation && constellationStars);

    if (useConstellation && constellationSvg) {
        const defs = svgEl('defs');

        // Soft Milky Way glow aligned along the true J2000 Galactic equator (b = 0 deg)
        const mwGrad = svgEl('radialGradient', { id: 'atlas-mw-grad', cx: '50%', cy: '50%', r: '50%' });
        mwGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': 'var(--atlas-mw-core, rgba(165, 180, 252, 0.16))' }));
        mwGrad.appendChild(svgEl('stop', { offset: '48%', 'stop-color': 'var(--atlas-mw-mid, rgba(125, 211, 252, 0.07))' }));
        mwGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': 'rgba(125, 211, 252, 0)' }));
        defs.appendChild(mwGrad);

        // Coalsack dark nebula at its true projected position (343.4, 84.1)
        const coalGrad = svgEl('radialGradient', { id: 'atlas-coalsack-grad', cx: '50%', cy: '50%', r: '50%' });
        coalGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': 'var(--atlas-coalsack-core, rgba(2, 6, 23, 0.62))' }));
        coalGrad.appendChild(svgEl('stop', { offset: '65%', 'stop-color': 'var(--atlas-coalsack-mid, rgba(2, 6, 23, 0.24))' }));
        coalGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': 'rgba(2, 6, 23, 0)' }));
        defs.appendChild(coalGrad);

        constellationSvg.appendChild(defs);

        // Layer A: True Galactic plane wash + Coalsack dark dust pocket
        const nebulaeGroup = svgEl('g', { class: 'atlas-nebulae' });
        nebulaeGroup.appendChild(svgEl('ellipse', {
            cx: 278, cy: 59, rx: 225, ry: 52,
            transform: 'rotate(19.8 278 59)',
            fill: 'url(#atlas-mw-grad)'
        }));
        nebulaeGroup.appendChild(svgEl('ellipse', {
            cx: 343.4, cy: 84.1, rx: 23, ry: 17,
            transform: 'rotate(-16 343.4 84.1)',
            fill: 'url(#atlas-coalsack-grad)'
        }));
        constellationSvg.appendChild(nebulaeGroup);

        // Layer B: Base constellation lines + animated luminous overlay lines
        const baseEdgesGroup = svgEl('g', { class: 'atlas-edges-base' });
        const litEdgesGroup = svgEl('g', { class: 'atlas-edges-lit' });

        CONSTELLATION_EDGES.forEach((edge) => {
            const p1 = SPARK_STARS[edge.a];
            const p2 = SPARK_STARS[edge.b];
            const length = Math.hypot(p2.x - p1.x, p2.y - p1.y);

            const baseLine = svgEl('line', {
                x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
                class: 'hero-constellation-line'
            });
            baseEdgesGroup.appendChild(baseLine);

            const litLine = svgEl('line', {
                x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
                class: 'hero-constellation-beam',
                'stroke-dasharray': length.toFixed(1),
                'stroke-dashoffset': length.toFixed(1)
            });
            litLine.style.setProperty('--edge-len', length.toFixed(1));
            litEdgesGroup.appendChild(litLine);

            edgeElements.push({ edge: edge, baseEl: baseLine, litEl: litLine });
        });
        constellationSvg.appendChild(baseEdgesGroup);
        constellationSvg.appendChild(litEdgesGroup);

        // Layer C: Magnitude rings around each primary star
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

        // Layer D: Whispered Bayer labels (revealed on hover or discovery)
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

        // Layer E: Constellation titles (revealed as each separate constellation completes)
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

    // 3. Populate Milky Way field stars, Jewel Box cluster, and the 10 spark stars
    const clusterFragment = document.createDocumentFragment();

    if (useConstellation) {
        const rng = mulberry32(20261216);

        // 18 quiet Milky Way companion stars feathered smoothly into the surrounding sky
        const FIELD_STAR_COUNT = 18;
        let placed = 0;
        let attempts = 0;
        while (placed < FIELD_STAR_COUNT && attempts < 220) {
            attempts++;
            const x = randomBetween(36, CONSTELLATION_W - 28, rng);
            const bandCenterY = 59 + 0.361 * (x - 278);
            const spread = (rng() + rng() - 1) * 52;
            const y = Math.max(18, Math.min(CONSTELLATION_H - 18, bandCenterY + spread));

            // Keep the Coalsack dark nebula pocket authentically sparse
            const dxCoal = (x - 343.4) / 22;
            const dyCoal = (y - 84.1) / 16;
            if (dxCoal * dxCoal + dyCoal * dyCoal < 1.0) {
                continue;
            }

            // Avoid crowding any clickable spark star
            let tooClose = false;
            for (let s = 0; s < SPARK_STARS.length; s++) {
                if (Math.hypot(x - SPARK_STARS[s].x, y - SPARK_STARS[s].y) < 16) {
                    tooClose = true;
                    break;
                }
            }
            if (tooClose) continue;

            const size = randomBetween(1.1, 1.8, rng);
            const baseOpacity = randomBetween(0.12, 0.28, rng);

            clusterFragment.appendChild(createStar({
                className: 'hero-star hero-star--field',
                x: (x / CONSTELLATION_W) * 100,
                y: (y / CONSTELLATION_H) * 100,
                size: size,
                baseOpacity: baseOpacity,
                peakOpacity: Math.min(0.5, baseOpacity + randomBetween(0.1, 0.18, rng)),
                duration: randomBetween(4.5, 9.0, rng),
                delay: randomBetween(0, 7, rng)
            }));
            placed++;
        }

        // Natural bright field stars (Hadar & Alpha Centauri, non-clickable, no partial Centaurus line)
        POINTER_FIELD_STARS.forEach((ps, i) => {
            clusterFragment.appendChild(createStar({
                className: 'hero-star hero-star--jewel',
                x: (ps.x / CONSTELLATION_W) * 100,
                y: (ps.y / CONSTELLATION_H) * 100,
                size: ps.size,
                color: ps.color,
                baseOpacity: ps.baseOpacity,
                peakOpacity: Math.min(0.9, ps.baseOpacity + 0.18),
                duration: 4.8 + i * 0.9,
                delay: i * 1.1
            }));
        });

        // Jewel Box (kappa Crucis) micro-cluster at its true sky position beside Mimosa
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

    // 10 interactive spark stars with spectral tints and gently staggered organic shimmer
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

    // ---- Easter egg: click every spark star to illuminate the Southern Sky ----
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
            constellationReadout.textContent = 'QUEENSLAND SKIES · SOUTHERN SKY UNLOCKED';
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

    // Subtle cursor parallax for the starfield and Southern Sky map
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
