(function () {
    'use strict';

    var activeCategory = 'all';

    function initResources() {
        var grid = document.getElementById('resources-grid');
        var cards = Array.prototype.slice.call(document.querySelectorAll('.js-resource-entry'));
        var input = document.getElementById('resource-search');
        var clearBtn = document.getElementById('resource-search-clear');
        var status = document.getElementById('resource-search-status');
        var emptyState = document.getElementById('resources-empty');
        var resetBtn = document.getElementById('resources-reset-btn');
        var categoryButtons = document.querySelectorAll('.resources-toc-btn[data-category]');

        if (!cards.length) {
            return;
        }

        // Populate category counts dynamically from the DOM
        var counts = { all: cards.length, seminars: 0, workshops: 0 };
        cards.forEach(function (card) {
            var cat = card.getAttribute('data-resource-category');
            if (cat && Object.prototype.hasOwnProperty.call(counts, cat)) {
                counts[cat] += 1;
            }
        });
        Object.keys(counts).forEach(function (key) {
            var badge = document.querySelector('[data-count-for="' + key + '"]');
            if (badge) {
                badge.textContent = String(counts[key]);
            }
        });

        function setActiveCategoryButton(category) {
            categoryButtons.forEach(function (btn) {
                var isActive = btn.getAttribute('data-category') === category;
                btn.classList.toggle('is-active', isActive);
                btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
            });
        }

        function updateClearButton() {
            if (!clearBtn || !input) return;
            clearBtn.classList.toggle('is-visible', input.value.trim().length > 0);
        }

        function applyFilters() {
            var query = input ? input.value.trim().toLowerCase() : '';
            var isFiltered = Boolean(query) || activeCategory !== 'all';
            var visibleCount = 0;

            cards.forEach(function (card) {
                var cat = card.getAttribute('data-resource-category');
                var categoryMatch = activeCategory === 'all' || cat === activeCategory;
                var haystack = (card.getAttribute('data-search') || card.textContent || '').toLowerCase();
                var searchMatch = !query || haystack.indexOf(query) !== -1;
                var show = categoryMatch && searchMatch;

                card.hidden = !show;
                if (show) {
                    visibleCount += 1;
                }
            });

            if (grid) {
                grid.classList.toggle('is-filtered', isFiltered);
                grid.hidden = visibleCount === 0;
            }

            if (emptyState) {
                emptyState.hidden = visibleCount > 0;
            }

            if (status) {
                if (visibleCount === 0) {
                    status.textContent = '';
                } else if (isFiltered) {
                    status.textContent = visibleCount + ' of ' + cards.length + ' shown';
                } else {
                    status.textContent = '';
                }
            }

            updateClearButton();
        }

        function setCategory(category) {
            if (category !== 'all' && category !== 'seminars' && category !== 'workshops') {
                return;
            }
            activeCategory = category;
            setActiveCategoryButton(category);
            applyFilters();
        }

        window.resourcesSetCategory = setCategory;

        categoryButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                setCategory(btn.getAttribute('data-category'));
            });
        });

        if (input) {
            input.addEventListener('input', applyFilters);
        }

        if (clearBtn && input) {
            clearBtn.addEventListener('click', function () {
                input.value = '';
                input.focus();
                applyFilters();
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', function () {
                if (input) input.value = '';
                setCategory('all');
            });
        }

        // ---- Video & Details Lightbox Modal ----
        var modal = document.getElementById('resource-modal');
        var modalIframe = document.getElementById('res-modal-iframe');
        var modalVideoWrap = document.getElementById('res-modal-video-wrap');
        var modalBadge = document.getElementById('res-modal-badge');
        var modalDate = document.getElementById('res-modal-date');
        var modalVenue = document.getElementById('res-modal-venue');
        var modalTitle = document.getElementById('res-modal-title');
        var modalSpeaker = document.getElementById('res-modal-speaker');
        var modalDesc = document.getElementById('res-modal-desc');
        var modalActions = document.getElementById('res-modal-actions');
        var lastTrigger = null;

        function openResourceModal(card, triggerEl) {
            if (!modal || !card) return;
            lastTrigger = triggerEl || document.activeElement;

            var videoId = card.getAttribute('data-video-id');
            var videoQuery = card.getAttribute('data-video-query') || '';
            var videoTitle = card.getAttribute('data-video-title') || 'QUASAR recording';

            if (modalVideoWrap && modalIframe) {
                if (videoId) {
                    var sep = videoQuery ? '&' : '?';
                    modalIframe.src = 'https://www.youtube.com/embed/' + videoId + videoQuery + sep + 'autoplay=1&rel=0';
                    modalIframe.title = videoTitle;
                    modalVideoWrap.hidden = false;
                } else {
                    modalIframe.src = '';
                    modalVideoWrap.hidden = true;
                }
            }

            var badgeEl = card.querySelector('.res-badge');
            if (modalBadge && badgeEl) {
                modalBadge.textContent = badgeEl.textContent;
                modalBadge.className = badgeEl.className;
            }

            var dateEl = card.querySelector('.res-date-pill');
            if (modalDate) {
                modalDate.textContent = dateEl ? dateEl.textContent : '';
            }

            var venueEl = card.querySelector('.res-venue');
            if (modalVenue) {
                modalVenue.textContent = venueEl ? venueEl.textContent : '';
            }

            var titleEl = card.querySelector('.res-title-btn');
            if (modalTitle) {
                modalTitle.textContent = titleEl ? titleEl.textContent.trim() : '';
            }

            var speakerEl = card.querySelector('.res-speaker');
            if (modalSpeaker) {
                modalSpeaker.textContent = speakerEl ? speakerEl.textContent.trim() : '';
            }

            var excerptEl = card.querySelector('.res-excerpt');
            if (modalDesc && excerptEl) {
                modalDesc.innerHTML = excerptEl.innerHTML;
            }

            if (modalActions) {
                modalActions.innerHTML = '';
                var links = card.querySelectorAll('.res-actions a.res-action-btn');
                links.forEach(function (link) {
                    modalActions.appendChild(link.cloneNode(true));
                });
                modalActions.hidden = links.length === 0;
            }

            modal.hidden = false;
            document.body.classList.add('res-modal-open');
            window.requestAnimationFrame(function () {
                modal.classList.add('is-open');
                var closeBtn = modal.querySelector('.res-modal-close');
                if (closeBtn) closeBtn.focus();
            });
        }

        function closeResourceModal() {
            if (!modal || modal.hidden) return;
            modal.classList.remove('is-open');
            document.body.classList.remove('res-modal-open');
            if (modalIframe) {
                modalIframe.src = '';
            }
            window.setTimeout(function () {
                if (!modal.classList.contains('is-open')) {
                    modal.hidden = true;
                }
            }, 220);
            if (lastTrigger && typeof lastTrigger.focus === 'function') {
                lastTrigger.focus();
            }
        }

        window.openResourceModal = openResourceModal;

        if (grid) {
            grid.addEventListener('click', function (event) {
                var trigger = event.target.closest('.js-open-resource');
                if (!trigger) return;
                var card = trigger.closest('.js-resource-entry');
                if (card) {
                    openResourceModal(card, trigger);
                }
            });
        }

        if (modal) {
            modal.addEventListener('click', function (event) {
                if (event.target.closest('[data-modal-close]')) {
                    closeResourceModal();
                }
            });
        }

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && modal && !modal.hidden) {
                closeResourceModal();
            }
        });

        setActiveCategoryButton(activeCategory);
        applyFilters();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initResources);
    } else {
        initResources();
    }
})();
