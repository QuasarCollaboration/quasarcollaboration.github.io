(function () {
    'use strict';

    function openFromHash() {
        var hash = window.location.hash.slice(1);
        if (!hash) {
            return;
        }
        var target = document.getElementById(hash);
        if (!target) {
            return;
        }

        if (window.resourcesSetCategory) {
            window.resourcesSetCategory('all');
        }

        if (target.tagName === 'DETAILS') {
            target.open = true;
        }

        window.requestAnimationFrame(function () {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            if (target.classList.contains('js-resource-entry') && window.openResourceModal) {
                window.openResourceModal(target, target.querySelector('.js-open-resource'));
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', openFromHash);
    } else {
        openFromHash();
    }

    window.addEventListener('hashchange', openFromHash);
})();
