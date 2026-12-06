// ==================================================
// SITE-WIDE ANIMATIONS & MOTION
// Loaded on every page after main.js. Uses GSAP + ScrollTrigger + SplitType
// (already on every page). Nothing here changes the layout: every element ends
// exactly where it was, and GSAP's inline styles are cleared after each reveal.
//
// Quick settings
const MOTION = {
    revealStart: 'top 94%',  // start as soon as the top of an element enters the screen
    ease: 'power3.out',
    speed: 1,                 // 1 = normal; 1.3 = 30% faster everything; 0.8 = slower
    fastScroll: 1800,         // px/sec: scrolling faster than this plays reveals 3x faster
    magneticStrength: 0.35,   // how far magnetic buttons follow the mouse (0 = off)
    navHideOnScroll: true,    // hide the top menu when scrolling down, show on scroll up
    progressBar: true,        // thin red scroll progress line at the top
};
// ==================================================

(function () {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';

    const $all = (sel, root = document) => Array.from(root.querySelectorAll(sel));

    // Time for the red page-transition overlay to move away on page load
    const PAGE_IN_DELAY = 0.45;
    const PAGE_START = performance.now();

    // ------------------------------------------------------------------
    // Reveal helpers
    // Order inside every section: label -> heading -> paragraph -> content.
    // Content further down the section waits until its heading has played.
    // ------------------------------------------------------------------

    /** Is the element already on screen when the page opens? */
    function inViewAtLoad(el) {
        const r = el.getBoundingClientRect();
        return r.top < window.innerHeight * 0.88 && r.bottom > 0;
    }

    // Every reveal that has not played yet (used by the bottom-of-page safety net)
    const pending = [];
    function addPending(play) {
        const item = { done: false, play: () => { if (!item.done) { item.done = true; play(); } } };
        pending.push(item);
        return item;
    }

    /**
     * Heading reveal, identical to the hero heading:
     * each word is wiped in from the bottom with a clip-path (no fade, no pop).
     */
    function wordsTween(el) {
        const onlyText = Array.from(el.children).every(c => c.tagName === 'BR');
        if (onlyText && typeof SplitType !== 'undefined') {
            const split = new SplitType(el, { types: 'words' });
            return gsap.fromTo(split.words,
                { clipPath: 'polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)' },
                {
                    clipPath: 'polygon(0% -20%, 100% -20%, 100% 120%, 0% 120%)',
                    duration: 0.7, stagger: 0.06, ease: 'power3.out',
                    clearProps: 'clipPath'
                });
        }
        // Heading with images inside (e.g. the "I'm Ahmed Ali" line): soft rise instead
        return gsap.from(el, { y: 40, opacity: 0, duration: 0.7, ease: MOTION.ease, clearProps: 'transform,opacity' });
    }

    /** Soft rise used for labels, paragraphs and content. */
    function riseVars(extra = {}) {
        return Object.assign({ y: 30, opacity: 0, duration: 0.6, ease: MOTION.ease, clearProps: 'transform,opacity' }, extra);
    }

    function noTransition(els) {
        els.forEach(el => { el.style.transition = 'none'; });
        return () => els.forEach(el => { el.style.transition = ''; });
    }

    /** Fast scrolling = play the reveal quicker, so nobody waits for old content. */
    function speedFor(self) {
        const v = self && self.getVelocity ? Math.abs(self.getVelocity()) : 0;
        return MOTION.speed * (v > MOTION.fastScroll ? 3 : 1);
    }

    /**
     * Section intro: one quick, overlapping timeline
     *   label -> heading words -> paragraph(s) -> items
     * Everything overlaps: the paragraph starts while the heading is still
     * wiping in, so the order is clear but the section never feels slow.
     * opts: { label, heading, body: [], items: [], itemVars, trigger }
     */
    function sectionIntro(key, opts) {
        const label = opts.label || null;
        const heading = opts.heading || null;
        const body = (opts.body || []).filter(Boolean);
        const items = (opts.items || []).filter(Boolean);
        const trigger = opts.trigger || heading || label || body[0];
        // headingStarted: content below may play from now on (no waiting for the full heading)
        const state = sections[key] = { headingStarted: false, waiting: [], start: null };
        if (!trigger) { state.headingStarted = true; return; }

        const restore = noTransition([label, ...body, ...items].filter(Boolean));
        const tl = gsap.timeline({ paused: true, onComplete: restore });

        if (label) tl.from(label, riseVars({ y: 16, duration: 0.45 }));
        if (heading) tl.add(wordsTween(heading), label ? 0.1 : 0);
        tl.call(() => {
            state.headingStarted = true;
            state.waiting.splice(0).forEach(fn => fn());
        }, null, heading ? '<0.15' : '>');
        if (body.length) tl.from(body, riseVars({ stagger: 0.08 }), heading ? '<0.05' : '<');
        if (items.length) tl.from(items, riseVars(Object.assign({ y: 30, stagger: 0.05 }, opts.itemVars || {})), '<0.1');

        let started = false;
        const visibleAtLoad = inViewAtLoad(trigger); // measured once, at page open
        state.start = (self, instant) => {
            if (started) return;
            started = true;
            tl.timeScale(speedFor(self));
            // Wait for the red page overlay only on page open, never while scrolling
            const justOpened = performance.now() - PAGE_START < 1500;
            const delay = !instant && visibleAtLoad && justOpened ? PAGE_IN_DELAY : 0;
            gsap.delayedCall(delay, () => tl.play());
        };
        const p = addPending(() => state.start(null, true));
        ScrollTrigger.create({ trigger, start: MOTION.revealStart, once: true, onEnter: (self) => { p.done = true; state.start(self); } });
    }

    /**
     * Run fn once the section's heading has STARTED (not finished).
     * If the heading has not even started (very fast scroll), start it now.
     */
    function afterHeading(key, fn) {
        const s = sections[key];
        if (!s || s.headingStarted) { fn(false); return; }
        s.waiting.push(() => fn(true));
        if (s.start) s.start(null, true);
    }

    /**
     * Content lower in a section: plays as soon as it enters the screen,
     * a moment after its heading has begun. Never waits for the whole heading.
     */
    function revealLater(key, targets, vars = {}, trigger) {
        const els = (Array.isArray(targets) ? targets : [targets]).filter(Boolean);
        if (!els.length) return;
        const restore = noTransition(els);
        const tween = gsap.from(els, Object.assign(riseVars({ y: 30, stagger: 0.06 }), vars, { paused: true, onComplete: restore }));
        const go = (self) => {
            tween.timeScale(speedFor(self));
            afterHeading(key, (waited) => gsap.delayedCall(waited ? 0.12 : 0, () => tween.play()));
        };
        const p = addPending(() => go(null));
        ScrollTrigger.create({ trigger: trigger || els[0], start: MOTION.revealStart, once: true, onEnter: (self) => { p.done = true; go(self); } });
    }

    /** Photo box opens like a curtain from the bottom (after the section heading). */
    function revealImage(key, el) {
        if (!el) return;
        const tween = gsap.from(el, {
            clipPath: 'inset(100% 0% 0% 0% round 10px)', duration: 1, ease: 'power4.out',
            clearProps: 'clipPath', paused: true
        });
        const go = (self) => { tween.timeScale(speedFor(self)); afterHeading(key, () => tween.play()); };
        const p = addPending(() => go(null));
        ScrollTrigger.create({ trigger: el, start: MOTION.revealStart, once: true, onEnter: (self) => { p.done = true; go(self); } });
    }

    const sections = {};

    // ------------------------------------------------------------------
    // Works on every page (mouse/scroll motion, no hiding involved)
    // ------------------------------------------------------------------

    /** Custom cursor grows over links, buttons and cards. */
    function initCursorHover() {
        const cursor = document.getElementById('cursor');
        if (!cursor || !hasMouse) return;
        const HOVER_SEL = 'a, button, .project-card, .tag, input, textarea, [role="button"]';
        document.addEventListener('mouseover', (e) => {
            if (e.target.closest(HOVER_SEL)) cursor.classList.add('is-hover');
        });
        document.addEventListener('mouseout', (e) => {
            const from = e.target.closest(HOVER_SEL);
            const to = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(HOVER_SEL);
            if (from && !to) cursor.classList.remove('is-hover');
        });
        document.addEventListener('mousedown', () => cursor.classList.add('is-down'));
        document.addEventListener('mouseup', () => cursor.classList.remove('is-down'));
    }

    /**
     * Magnetic buttons: they lean towards the mouse.
     * Uses the CSS "translate" property, so it never fights Tailwind's
     * transform classes (hover:scale etc.).
     */
    function initMagnetic() {
        if (!hasMouse || reduceMotion || !MOTION.magneticStrength) return;
        const SEL = '.btn-white, .btn-red, .send, #desktop-nav .nav-btn, #header-placeholder a[aria-label], #footer-placeholder .grid.grid-cols-3 a';
        $all(SEL).forEach(el => {
            if (el.dataset.magnetic) return;
            el.dataset.magnetic = 'true';
            el.classList.add('magnetic');
            el.addEventListener('mousemove', (e) => {
                const r = el.getBoundingClientRect();
                const x = (e.clientX - (r.left + r.width / 2)) * MOTION.magneticStrength;
                const y = (e.clientY - (r.top + r.height / 2)) * MOTION.magneticStrength;
                el.style.translate = `${x}px ${y}px`;
            });
            el.addEventListener('mouseleave', () => { el.style.translate = '0px 0px'; });
        });
    }

    /** Thin red progress line at the top of the page. */
    function initProgressBar() {
        if (!MOTION.progressBar) return;
        const bar = document.createElement('div');
        bar.className = 'scroll-progress';
        document.body.appendChild(bar);
        let ticking = false;
        const update = () => {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
            ticking = false;
        };
        window.addEventListener('scroll', () => {
            if (!ticking) { ticking = true; requestAnimationFrame(update); }
        }, { passive: true });
        update();
    }

    /** Top menu pill hides while scrolling down and comes back on scroll up. */
    function initNavHide() {
        if (!MOTION.navHideOnScroll) return;
        const nav = document.getElementById('desktop-nav');
        if (!nav) return;
        nav.classList.add('nav-autohide');
        let lastY = window.scrollY;
        window.addEventListener('scroll', () => {
            const y = window.scrollY;
            const goingDown = y > lastY + 4;
            const goingUp = y < lastY - 4;
            if (y < 200 || goingUp) nav.classList.remove('nav-hidden');
            else if (goingDown) nav.classList.add('nav-hidden');
            if (goingDown || goingUp) lastY = y;
        }, { passive: true });
    }

    /** Tools marquee speeds up while you scroll, then settles back. */
    function initMarqueeVelocity() {
        const tracks = $all('.animate-marquee-left, .animate-marquee-right');
        if (reduceMotion || !tracks.length || !tracks[0].getAnimations) return;
        let boost = 0, lastY = window.scrollY, lastT = performance.now();
        window.addEventListener('scroll', () => {
            const now = performance.now();
            const v = Math.abs(window.scrollY - lastY) / Math.max(16, now - lastT); // px per ms
            boost = Math.min(4, Math.max(boost, v * 2.5));
            lastY = window.scrollY; lastT = now;
        }, { passive: true });
        let rate = 1;
        (function loop() {
            boost *= 0.92;
            const target = 1 + boost;
            if (Math.abs(target - rate) > 0.01) {
                rate += (target - rate) * 0.15;
                tracks.forEach(t => t.getAnimations().forEach(a => { a.playbackRate = rate; }));
            }
            requestAnimationFrame(loop);
        })();
    }

    /** Hover tilt for the project gallery cards (3D feel). */
    function initTilt(card) {
        if (!hasMouse || reduceMotion || card.dataset.tilt) return;
        card.dataset.tilt = 'true';
        card.addEventListener('mousemove', (e) => {
            const r = card.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width - 0.5;
            const py = (e.clientY - r.top) / r.height - 0.5;
            card.style.transition = 'transform 0.15s ease-out';
            card.style.transform = `perspective(1000px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 5).toFixed(2)}deg)`;
        });
        card.addEventListener('mouseleave', () => {
            card.style.transition = 'transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1)';
            card.style.transform = '';
        });
    }

    // ------------------------------------------------------------------
    // Scroll reveals per page (need GSAP)
    // ------------------------------------------------------------------

    function animateFooter() {
        const footer = document.querySelector('#footer-placeholder footer');
        if (!footer) return;
        const right = footer.querySelector('.lg\\:col-span-5');
        sectionIntro('footer', {
            heading: footer.querySelector('h2'),
            body: right ? Array.from(right.children) : []
        });
        revealLater('footer', $all('.border-t > div', footer), { y: 20 });
        const word = footer.querySelector('img[alt="AHMED ALI"]');
        if (word) revealLater('footer', word, { y: 0, opacity: 1, yPercent: 100, duration: 1, ease: 'power4.out', clearProps: 'transform' }, word.parentElement);
        revealLater('footer', $all('.grid.grid-cols-3 > div', footer), { y: 20 });
    }

    function animateHome() {
        // About cards (the big line already has its own colour-fill effect)
        const myself = document.getElementById('myself');
        if (myself) {
            const grid = myself.querySelector('.grid');
            sectionIntro('myself', {
                label: myself.querySelector('.Sub-heading'),
                trigger: myself.querySelector('.Sub-heading')
            });
            if (grid) revealLater('myself', Array.from(grid.children), { y: 60, scale: 0.96, stagger: 0.12 }, grid);
        }

        // What I Do: label -> heading -> paragraph -> skill rows
        const whatIDo = document.getElementById('what-i-do');
        if (whatIDo) {
            sectionIntro('what', {
                label: whatIDo.querySelector('.Sub-heading'),
                heading: whatIDo.querySelector('h2'),
                body: [whatIDo.querySelector('.Body')]
            });
            revealLater('what', $all('.skill-row', whatIDo), { x: -40, y: 0, stagger: 0.08 });
        }

        // Selected work
        const work = document.getElementById('selected-work');
        if (work) {
            const h2 = work.querySelector('h2');
            sectionIntro('work', {
                label: h2 && h2.previousElementSibling,
                heading: h2,
                body: [h2 && h2.nextElementSibling]
            });
            const slider = work.querySelector('.group');
            if (slider) {
                gsap.fromTo(slider, { scale: 0.9, borderRadius: '24px' }, {
                    scale: 1, borderRadius: '10px', ease: 'none',
                    scrollTrigger: { trigger: slider, start: 'top 95%', end: 'top 35%', scrub: 0.6 }
                });
                const bg = document.getElementById('showcase-slide');
                if (bg) {
                    bg.style.transitionProperty = 'opacity'; // keep the slide fade, let GSAP own the zoom
                    gsap.fromTo(bg, { scale: 1.15 }, {
                        scale: 1, ease: 'none',
                        scrollTrigger: { trigger: slider, start: 'top bottom', end: 'bottom top', scrub: true }
                    });
                }
            }
        }

        // Process: heading first, then each step as you reach it
        const process = document.getElementById('my-process');
        if (process) {
            const h2 = process.querySelector('h2');
            sectionIntro('process', {
                label: h2 && h2.previousElementSibling,
                heading: h2,
                body: [h2 && h2.nextElementSibling]
            });
            const list = process.querySelector('.space-y-20');
            (list ? Array.from(list.children) : []).forEach(step => {
                const card = step.querySelector('.rounded-2xl');
                const dot = step.querySelector('.absolute');
                if (dot) revealLater('process', dot, { y: 0, opacity: 1, scale: 0, duration: 0.6, ease: 'back.out(2)', clearProps: 'scale,transform' }, step);
                // Slide in from the right on wide screens; on phones rise up (sideways would push the page wider)
                if (card) revealLater('process', card, window.innerWidth >= 1024 ? { y: 0, x: 50, duration: 0.6 } : { y: 30, duration: 0.6 }, step);
                const img = step.querySelector('img[alt="Step Name"]');
                if (img) {
                    gsap.fromTo(img, { scale: 1.2 }, {
                        scale: 1, ease: 'none',
                        scrollTrigger: { trigger: step, start: 'top bottom', end: 'bottom top', scrub: true }
                    });
                }
            });
        }

        // Tools
        const tools = document.getElementById('tools-skills');
        if (tools) {
            const h2 = tools.querySelector('h2');
            sectionIntro('tools', {
                label: h2 && h2.previousElementSibling,
                heading: h2,
                body: [h2 && h2.nextElementSibling],
                items: $all('.marquee-track', tools),
                itemVars: { y: 60, stagger: 0.12 }
            });
        }

        // Hero: heading drifts up and fades a little as you scroll away
        const heroMain = document.querySelector('.hero-bg main');
        if (heroMain) {
            gsap.to(heroMain, {
                yPercent: -18, opacity: 0.4, ease: 'none',
                scrollTrigger: { trigger: '.hero-bg', start: 'top top', end: 'bottom top', scrub: true }
            });
        }
    }

    function animateAbout() {
        const intro = document.querySelector('.intro');
        if (!intro) return;
        sectionIntro('intro', {
            label: intro.querySelector('.Sub-heading'),
            heading: intro.querySelector('h1'),
            body: [intro.querySelector('.intro__text > .Body')],
            items: [...$all('.tag', intro), intro.querySelector('.note')],
            itemVars: { y: 20, stagger: 0.06 }
        });
        revealImage('intro', intro.querySelector('.intro__photo'));

        const statement = document.querySelector('.statement');
        if (statement) {
            sectionIntro('statement', {
                heading: statement.querySelector('h2'),
                body: [statement.querySelector('.Body')]
            });
            const pills = $all('.pill', statement);
            if (pills.length) {
                const tween = gsap.from(pills, { width: 0, duration: 1, ease: 'power4.out', stagger: 0.15, clearProps: 'width', paused: true });
                afterHeading('statement', () => tween.play());
            }
        }

        const more = document.querySelector('.more');
        if (more) {
            sectionIntro('more', {
                heading: more.querySelector('h2'),
                body: $all('.Body', more)
            });
            revealImage('more', more.querySelector('.more__photo'));
        }
    }

    function animateProjects() {
        const grid = document.getElementById('portfolio-grid');
        if (!grid) return;
        const hero = document.querySelector('section');
        sectionIntro('projects', {
            label: hero && hero.querySelector('.Sub-heading'),
            heading: hero && hero.querySelector('h1'),
            body: [hero && hero.querySelector('.Body')],
            items: $all('.filter-btn'),
            itemVars: { y: 20, stagger: 0.06 }
        });

        // Cards: after the heading, and again every time a filter re-renders them
        const animateCards = () => {
            const cards = $all('.project-card', grid).filter(c => !c.dataset.revealed);
            cards.forEach(c => { c.dataset.revealed = 'true'; initTilt(c); });
            cards.forEach((card, i) => {
                const tween = gsap.from(card, Object.assign(riseVars({ y: 50, duration: 0.7 }), { delay: (i % 2) * 0.08, paused: true }));
                const go = (self) => {
                    tween.timeScale(speedFor(self));
                    afterHeading('projects', (waited) => gsap.delayedCall(waited ? 0.15 : 0, () => tween.play()));
                };
                const p = addPending(() => go(null));
                ScrollTrigger.create({ trigger: card, start: MOTION.revealStart, once: true, onEnter: (self) => { p.done = true; go(self); } });
            });
            if (cards.length) requestAnimationFrame(() => { ScrollTrigger.refresh(); ScrollTrigger.update(); });
        };
        animateCards();
        new MutationObserver(animateCards).observe(grid, { childList: true });

        // Lightbox zooms in
        const lightbox = document.getElementById('image-lightbox');
        const lbImg = document.getElementById('lightbox-img');
        if (lightbox && lbImg) {
            new MutationObserver(() => {
                if (lightbox.style.display === 'flex') {
                    gsap.fromTo(lightbox, { opacity: 0 }, { opacity: 1, duration: 0.3 });
                    gsap.fromTo(lbImg, { scale: 0.85, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'power3.out', clearProps: 'transform' });
                }
            }).observe(lightbox, { attributes: true, attributeFilter: ['style'] });
        }
    }

    function animateContact() {
        const info = document.querySelector('.contact__info');
        if (!info) return;
        sectionIntro('contact', {
            label: info.querySelector('.Sub-heading'),
            heading: info.querySelector('h1'),
            body: [info.querySelector('.Body')],
            items: [...$all('.details li', info), ...$all('#contact-form .field, #contact-form .actions')],
            itemVars: { y: 20, stagger: 0.07 }
        });
        const dots = $all('.details .dot', info);
        if (dots.length) {
            const tween = gsap.from(dots, { scale: 0, rotate: -90, duration: 0.7, ease: 'back.out(2)', stagger: 0.1, clearProps: 'transform', paused: true });
            afterHeading('contact', () => gsap.delayedCall(0.15, () => tween.play()));
        }
    }

    // ------------------------------------------------------------------
    // Start
    // ------------------------------------------------------------------
    function start() {
        initCursorHover();
        initProgressBar();
        initMarqueeVelocity();

        // Header/footer are inserted by shared.js; wait for them
        const ready = window.loadComponents ? window.loadComponents() : Promise.resolve();
        ready.then(() => {
            initNavHide();
            initMagnetic();

            if (reduceMotion || !hasGsap) return; // keep everything static
            gsap.registerPlugin(ScrollTrigger);
            try {
                animateHome();
                animateAbout();
                animateProjects();
                animateContact();
                animateFooter();
            } catch (err) {
                console.error('Animation setup error:', err);
            }
            // Safety net: items at the very bottom of a page can sit below the
            // trigger line even at max scroll. When the bottom is reached,
            // play every reveal that has not started yet.
            const playLeftovers = () => {
                const max = document.documentElement.scrollHeight - window.innerHeight;
                if (window.scrollY < max - 4) return;
                pending.forEach(p => p.play());
            };
            window.addEventListener('scroll', playLeftovers, { passive: true });
            window.addEventListener('resize', playLeftovers);
            setTimeout(playLeftovers, 1500); // short pages that cannot scroll at all

            // Positions change once images and fonts finish loading
            window.addEventListener('load', () => ScrollTrigger.refresh());
            if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
