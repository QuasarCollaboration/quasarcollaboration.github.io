// assets/js/motion.js
// Smooth scroll-reveal entrances, cursor-reactive glass sheen, and header scroll progress
(function () {
    'use strict';

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function initScrollProgress() {
        let ticking = false;
        function update() {
            ticking = false;
            const bar = document.getElementById('header-scroll-progress');
            if (!bar) return;
            const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
            const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
            bar.style.transform = `scaleX(${ratio})`;
        }

        window.addEventListener('scroll', () => {
            if (!ticking) {
                ticking = true;
                requestAnimationFrame(update);
            }
        }, { passive: true });
        window.addEventListener('resize', update, { passive: true });
        update();
    }

    function initScrollReveals() {
        if (prefersReduced || !('IntersectionObserver' in window)) return;

        const selector = [
            'main > section',
            'main .glass-panel',
            'main .glass-card',
            'main article'
        ].join(', ');

        const elements = Array.from(document.querySelectorAll(selector)).filter((el) => {
            if (el.id === 'hero' || el.closest('#hero')) return false;
            return true;
        });

        if (!elements.length) return;

        const viewportH = window.innerHeight || 900;
        const toObserve = [];

        elements.forEach((el, idx) => {
            const rect = el.getBoundingClientRect();
            if (rect.top < viewportH * 0.96) return;
            el.classList.add('q-reveal');
            el.style.setProperty('--reveal-delay', `${Math.min((idx % 3) * 55, 110)}ms`);
            toObserve.push(el);
        });

        if (!toObserve.length) return;

        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.01, rootMargin: '0px 0px 40px 0px' });

        toObserve.forEach((el) => io.observe(el));
    }

    function initGlassSheen() {
        if (prefersReduced) return;
        if (!window.matchMedia('(pointer: fine)').matches) return;

        document.addEventListener('pointermove', (event) => {
            const card = event.target.closest ? event.target.closest('main .glass-panel, main .glass-card, .q-group-card, .q-command-tile') : null;
            if (!card) return;
            const rect = card.getBoundingClientRect();
            const x = ((event.clientX - rect.left) / rect.width) * 100;
            const y = ((event.clientY - rect.top) / rect.height) * 100;
            card.style.setProperty('--hx', `${x.toFixed(1)}%`);
            card.style.setProperty('--hy', `${y.toFixed(1)}%`);
        }, { passive: true });
    }

    function boot() {
        initScrollProgress();
        initScrollReveals();
        initGlassSheen();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
