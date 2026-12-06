// ==================================================
// SHARED COMPONENT LOADER & NAV LOGIC
// Used by: index.html, pages/about.html, pages/contact.html, pages/projects.html
// Load order on every page: shared.js first, then main.js
// ==================================================

/**
 * SITE_ROOT = relative path from the current page to the site root.
 * Worked out from this script's own src, so it is "" on index.html
 * and "../" on pages inside /pages/. Works locally and on GitHub Pages.
 */
window.SITE_ROOT = (function () {
    const s = document.currentScript && document.currentScript.getAttribute('src');
    return s ? s.replace(/assets\/js\/shared\.js.*$/, '') : '';
})();

/** Builds a path relative to the site root, e.g. siteUrl('components/header.html') */
window.siteUrl = function (path) {
    return window.SITE_ROOT + path;
};

/**
 * Component HTML uses root-relative paths (e.g. "pages/about.html",
 * "assets/images/icons/logo.svg"). Prefix them so they work from any page.
 */
window.fixComponentPaths = function (root) {
    if (!root || root.dataset.pathsFixed === 'true') return;
    root.dataset.pathsFixed = 'true';
    const isLocal = (v) => v && !/^(https?:|mailto:|tel:|#|data:|\/\/|\/)/i.test(v);
    root.querySelectorAll('[href]').forEach(el => {
        const v = el.getAttribute('href');
        if (isLocal(v)) el.setAttribute('href', window.SITE_ROOT + v);
    });
    root.querySelectorAll('[src]').forEach(el => {
        const v = el.getAttribute('src');
        if (isLocal(v)) el.setAttribute('src', window.SITE_ROOT + v);
    });
};

/**
 * Puts one component (header/footer) into its placeholder.
 * The HTML comes from components/header.js and components/footer.js,
 * so no fetch() is needed: works on a server AND when opened as a file.
 */
function injectComponent(placeholderId, name) {
    const el = document.getElementById(placeholderId);
    if (!el || el.children.length > 0) return;
    const html = window.SITE_COMPONENTS && window.SITE_COMPONENTS[name];
    if (!html) {
        console.error(`Component "${name}" missing: add <script src=".../components/${name}.js"> before shared.js`);
        return;
    }
    el.innerHTML = html;
    window.fixComponentPaths(el);
}

/**
 * Loads the header and footer once per page and highlights the active nav link.
 * Returns a promise so main.js can wait for it.
 */
let componentsPromise = null;
function loadComponents() {
    if (!componentsPromise) {
        try {
            injectComponent('header-placeholder', 'header');
            injectComponent('footer-placeholder', 'footer');
            highlightActivePage();
        } catch (err) {
            console.error('Error loading components:', err);
        }
        componentsPromise = Promise.resolve();
    }
    return componentsPromise;
}
window.loadComponents = loadComponents;

/**
 * Highlights the active nav button based on current page
 */
function highlightActivePage() {
    const path = window.location.pathname.toLowerCase();
    const navButtons = document.querySelectorAll('.nav-btn, .mobile-link');

    navButtons.forEach(btn => {
        const page = btn.getAttribute('data-page')?.toLowerCase();
        if (!page) return;

        // Exact match for the page, or if it's index.html and path is just '/'
        const isExactMatch = path.endsWith(page) || (page === 'index.html' && path.endsWith('/'));

        if (isExactMatch) {
            btn.classList.add('nav-btn-active', 'bg-slate-900', 'text-white');
            btn.classList.remove('nav-btn-inactive', 'text-gray-800');
            if (btn.classList.contains('mobile-link')) {
                btn.classList.add('bg-black', 'text-white', 'font-semibold');
                btn.classList.remove('text-gray-800');
            }
        } else {
            btn.classList.add('nav-btn-inactive', 'text-gray-800');
            btn.classList.remove('nav-btn-active', 'bg-slate-900', 'text-white');
            if (btn.classList.contains('mobile-link')) {
                btn.classList.add('text-gray-800');
                btn.classList.remove('bg-black', 'text-white', 'font-semibold');
            }
        }
    });
}

// Insert right away (scripts sit at the end of <body>, so the placeholders exist)
loadComponents();
