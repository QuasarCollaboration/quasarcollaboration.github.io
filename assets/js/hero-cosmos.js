// Hero Cosmos: builds a quiet twinkling background starfield plus a compact
// Southern Sky constellation (Crux & the Pointers) beside the hero title.
// Clicking all 6 pulsing spark stars illuminates the constellation and opens
// a hidden page (first light). No-ops safely on pages without the hero markup.
(function () {
    'use strict';

    const hero = document.getElementById('hero');
    const cosmos = document.getElementById('hero-cosmos');
    const starfield = document.getElementById('hero-starfield');
    const constellation = document.getElementById('hero-constellation');
    const constellationStars = document.getElementById('hero-constellation-stars');
    const constellationSvg = constellation ? constellation.querySelector('.hero-constellation-lines') : null;
    if (!hero || !cosmos || !starfield) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 6 curated spark stars arranged as Crux (Southern Cross) + the two Pointers
    // inside the compact constellation frame (viewBox 360 x 150).
    const CONSTELLATION_W = 360;
    const CONSTELLATION_H = 150;
    const SPARK_STARS = [
        { x: 108, y: 22, size: 5.4 },  // 0: Gacrux (top of Crux)
        { x: 54, y: 62, size: 4.8 },   // 1: Imai (left arm)
        { x: 152, y: 70, size: 5.5 },  // 2: Mimosa (right arm)
        { x: 96, y: 128, size: 6.0 },  // 3: Acrux (foot of Crux)
        { x: 234, y: 86, size: 5.4 },  // 4: Hadar (inner Pointer)
        { x: 304, y: 52, size: 5.8 }   // 5: Alpha Centauri (outer Pointer)
    ];

    // Subtle constellation edges between spark star indices
    const CONSTELLATION_EDGES = [
        { a: 0, b: 3, kind: 'primary' }, // Crux vertical bar
        { a: 1, b: 2, kind: 'primary' }, // Crux crossbar
        { a: 4, b: 5, kind: 'primary' }, // The Pointers
        { a: 2, b: 4, kind: 'guide' }    // Faint guide from Pointers to Crux
    ];

    // Quiet companion field stars inside the constellation cluster (incl. Ginan / ε Crucis)
    const CLUSTER_STARS = [
        { x: 78, y: 90, size: 2.8, baseOpacity: 0.45 },  // ε Crucis (Ginan)
        { x: 30, y: 34, size: 1.7, baseOpacity: 0.22 },
        { x: 138, y: 36, size: 1.8, baseOpacity: 0.25 },
        { x: 184, y: 44, size: 1.6, baseOpacity: 0.2 },
        { x: 196, y: 112, size: 1.8, baseOpacity: 0.22 },
        { x: 266, y: 30, size: 1.7, baseOpacity: 0.24 },
        { x: 274, y: 118, size: 1.9, baseOpacity: 0.22 },
        { x: 332, y: 92, size: 1.6, baseOpacity: 0.2 },
        { x: 44, y: 112, size: 1.5, baseOpacity: 0.18 },
        { x: 144, y: 114, size: 1.7, baseOpacity: 0.22 },
        { x: 214, y: 58, size: 1.5, baseOpacity: 0.2 },
        { x: 338, y: 28, size: 1.6, baseOpacity: 0.2 }
    ];

    const HIDDEN_PAGE_URL = 'pages/first-light.html';
    const BACKGROUND_STAR_COUNT = 75;
    // Hit target = star radius + a few px of padding.
    const CLICK_PADDING_PX = 8;

    const sparkStars = [];
    const edgeElements = [];

    function randomBetween(min, max) {
        return min + Math.random() * (max - min);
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
        star.dataset.size = String(options.size);
        if (options.index != null) {
            star.dataset.sparkIndex = String(options.index);
        }
        return star;
    }

    // 1. Quiet distant ambient starfield across the cosmic sky
    const bgFragment = document.createDocumentFragment();
    for (let i = 0; i < BACKGROUND_STAR_COUNT; i++) {
        const size = randomBetween(1.1, 2.3);
        const baseOpacity = randomBetween(0.08, 0.26);
        bgFragment.appendChild(createStar({
            className: 'hero-star',
            x: randomBetween(0, 100),
            y: randomBetween(0, 100),
            size: size,
            baseOpacity: baseOpacity,
            peakOpacity: Math.min(0.48, baseOpacity + randomBetween(0.1, 0.22)),
            duration: randomBetween(5, 10),
            delay: randomBetween(0, 9)
        }));
    }
    starfield.appendChild(bgFragment);

    // 2. Compact interactive constellation next to the title
    const interactiveLayer = constellationStars || starfield;
    const useConstellation = Boolean(constellation && constellationStars);

    if (useConstellation && constellationSvg) {
        const svgNS = 'http://www.w3.org/2000/svg';
        CONSTELLATION_EDGES.forEach((edge) => {
            const p1 = SPARK_STARS[edge.a];
            const p2 = SPARK_STARS[edge.b];
            const line = document.createElementNS(svgNS, 'line');
            line.setAttribute('x1', String(p1.x));
            line.setAttribute('y1', String(p1.y));
            line.setAttribute('x2', String(p2.x));
            line.setAttribute('y2', String(p2.y));
            line.setAttribute(
                'class',
                edge.kind === 'guide'
                    ? 'hero-constellation-line hero-constellation-line--guide'
                    : 'hero-constellation-line'
            );
            constellationSvg.appendChild(line);
            edgeElements.push({ edge: edge, el: line });
        });
    }

    const clusterFragment = document.createDocumentFragment();

    if (useConstellation) {
        CLUSTER_STARS.forEach((preset) => {
            clusterFragment.appendChild(createStar({
                className: 'hero-star',
                x: (preset.x / CONSTELLATION_W) * 100,
                y: (preset.y / CONSTELLATION_H) * 100,
                size: preset.size,
                baseOpacity: preset.baseOpacity,
                peakOpacity: Math.min(0.75, preset.baseOpacity + 0.22),
                duration: randomBetween(4, 8),
                delay: randomBetween(0, 6)
            }));
        });
    }

    SPARK_STARS.forEach((preset, index) => {
        const xPct = useConstellation ? (preset.x / CONSTELLATION_W) * 100 : (preset.x / CONSTELLATION_W) * 100;
        const yPct = useConstellation ? (preset.y / CONSTELLATION_H) * 100 : (preset.y / CONSTELLATION_H) * 100;
        const star = createStar({
            className: 'hero-star hero-star--spark',
            x: xPct,
            y: yPct,
            size: preset.size,
            baseOpacity: 0.9,
            peakOpacity: 1,
            index: index
        });
        clusterFragment.appendChild(star);
        sparkStars.push(star);
    });

    interactiveLayer.appendChild(clusterFragment);

    // ---- Easter egg: click every spark star → illuminate constellation & open first light ----
    const foundIndices = new Set();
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

    function updateConstellationEdges() {
        edgeElements.forEach((item) => {
            if (foundIndices.has(item.edge.a) && foundIndices.has(item.edge.b)) {
                item.el.classList.add('is-lit');
            }
        });
    }

    function updateSparkCursor(clientX, clientY) {
        const target = constellation || starfield;
        target.style.cursor = findNearestSparkStar(clientX, clientY) ? 'pointer' : 'default';
    }

    function triggerEasterEgg() {
        if (eggActive) return;
        eggActive = true;
        if (constellation) {
            constellation.classList.add('is-complete');
        }
        const delayMs = prefersReducedMotion ? 160 : 520;
        setTimeout(function () {
            window.location.href = HIDDEN_PAGE_URL;
        }, delayMs);
    }

    const pointerSurface = constellation || starfield;

    pointerSurface.addEventListener('mousemove', function (event) {
        updateSparkCursor(event.clientX, event.clientY);
    });

    pointerSurface.addEventListener('mouseleave', function () {
        pointerSurface.style.cursor = 'default';
    });

    pointerSurface.addEventListener('click', function (event) {
        if (eggActive) return;

        const star = findNearestSparkStar(event.clientX, event.clientY);
        if (!star) return;

        const idx = Number(star.dataset.sparkIndex);
        if (foundIndices.has(idx)) return;

        foundIndices.add(idx);
        star.classList.add('is-picked');
        updateConstellationEdges();

        if (foundIndices.size >= sparkStars.length) {
            triggerEasterEgg();
        }
    });

    if (prefersReducedMotion) return;

    // Subtle cursor parallax for the starfield and constellation.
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
