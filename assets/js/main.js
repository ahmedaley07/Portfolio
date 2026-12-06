(function() {
    // --- COMPONENTS (header/footer) ---
    // shared.js does the actual loading once; here we just wait for it.
    async function initComponents() {
        if (window.loadComponents) await window.loadComponents();

        // Fix for sticky menu pill via JS
        const navPill = document.getElementById('desktop-nav');
        if (navPill) {
            navPill.style.position = 'fixed';
            navPill.style.top = '2.6rem';
            navPill.style.left = '50%';
            navPill.style.transform = 'translateX(-50%)';
            navPill.style.zIndex = '100';
        }

        // IMPORTANT: Initialize portfolio logic AFTER components are loaded
        initPortfolio();
    }

    // --- CUSTOM CURSOR LOGIC ---
    const cursor = document.getElementById("cursor");
    let mouseX = 0, mouseY = 0;
    let cursorX = 0, cursorY = 0;

    window.addEventListener("mousemove", (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
    });

    const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    function animateCursor() {
        if (!hasMouse) return;
        cursorX += (mouseX - cursorX) * 0.2;
        cursorY += (mouseY - cursorY) * 0.2;
        if (cursor) {
            cursor.style.left = `${cursorX}px`;
            cursor.style.top = `${cursorY}px`;
        }
        requestAnimationFrame(animateCursor);
    }
    animateCursor();

    // Lenis Smooth Scroll Initialization
    const lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        direction: 'vertical',
        gestureDirection: 'vertical',
        smooth: true,
        mouseMultiplier: 1,
        smoothTouch: false,
        touchMultiplier: 2,
        infinite: false,
    });

    // ==================================================
    // LENIS + GSAP SCROLLTRIGGER INTEGRATION (CRITICAL!)
    // ==================================================
    if (typeof gsap !== 'undefined' && gsap.plugins.ScrollTrigger) {
        gsap.registerPlugin(ScrollTrigger);

        // Tell ScrollTrigger to use Lenis for scroll position
        ScrollTrigger.scrollerProxy(document.body, {
            scrollTop(value) {
                return arguments.length
                    ? lenis.scrollTo(value, { immediate: true })
                    : lenis.scroll;
            },
            getBoundingClientRect() {
                return { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight };
            },
            pinType: document.body.style.transform ? 'transform' : 'fixed'
        });

        // Sync Lenis scroll with ScrollTrigger
        lenis.on('scroll', ScrollTrigger.update);

        // Refresh ScrollTrigger when Lenis resizes
        ScrollTrigger.addEventListener('refresh', () => lenis.resize());
    }

    function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);


    // ==================================================
    // SMOOTH PAGE TRANSITION LOGIC
    // ==================================================
    function initSmoothTransitions() {
        const overlay = document.getElementById('transition-overlay');
        if (!overlay) return;

        // 1. Handle Outgoing Transition (Clicking a link)
        document.addEventListener('click', (e) => {
            const link = e.target.closest('a');
            if (!link) return;

            const href = link.getAttribute('href');

            // Let the browser handle: new-tab clicks, target="_blank", downloads,
            // mailto:/tel: links, # anchors and external sites.
            // (Before, mailto/tel links left the red overlay stuck on screen.)
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            if (link.target === '_blank' || link.hasAttribute('download')) return;
            if (!href || href.startsWith('#') || /^(https?:|mailto:|tel:|javascript:)/i.test(href)) return;

            e.preventDefault();
            overlay.classList.remove('swipe-out');
            overlay.classList.add('swipe-in');

            setTimeout(() => {
                window.location.href = href;
            }, 450); // Matches animation duration
        });

        // 2. Handle Incoming Transition (On page load)
        window.addEventListener('DOMContentLoaded', () => {
            // Start with overlay already down
            overlay.style.transform = 'translateY(0%)';
            overlay.style.pointerEvents = 'all';

            // Trigger the swipe-out animation
            setTimeout(() => {
                overlay.classList.add('swipe-out');
                // Remove pointer events once it starts moving up
                overlay.style.pointerEvents = 'none';
            }, 100);
        });
    }

    // Back/forward button: the browser can restore the page with the red
    // overlay still covering it. Clear it when that happens.
    window.addEventListener('pageshow', (e) => {
        if (!e.persisted) return;
        const overlay = document.getElementById('transition-overlay');
        if (!overlay) return;
        overlay.classList.remove('swipe-in');
        overlay.classList.add('swipe-out');
        overlay.style.pointerEvents = 'none';
    });

    initSmoothTransitions();

    // ==================================================
    // PRELOADER + HERO INTRO
    // ==================================================
    // Settings
    const PRELOADER_ONCE_PER_SESSION = true; // false = show on every visit to Home
    const PRELOADER_MIN_TIME = 1800;          // ms, so the words animation can play
    const PRELOADER_MAX_TIME = 8000;          // ms, never block the page longer than this

    // The hero image + heading animation starts when the preloader finishes
    // (before, it used fixed 3.7s / 3.9s timers that did not match the preloader).
    let introStarted = false;
    function startHeroIntro(delayMs) {
        if (introStarted) return;
        introStarted = true;
        const heroImage = document.getElementById('hero-image');
        setTimeout(() => {
            if (heroImage) heroImage.classList.add('scale-one');
        }, delayMs);
        heroRevealDelay = (delayMs + 200) / 1000;
        if (heroReveal) heroReveal(heroRevealDelay);
    }

    // Hero heading word reveal (SplitType + GSAP)
    let heroReveal = null;
    let heroRevealDelay = null;
    const initHeroTextReveal = () => {
        const revealHeadings = document.querySelectorAll('.reveal-text');
        if (!revealHeadings.length || typeof SplitType === 'undefined' || typeof gsap === 'undefined') return;

        const tweens = [];
        revealHeadings.forEach((heading) => {
            const split = new SplitType(heading, { types: 'words' });
            tweens.push(gsap.from(split.words, {
                clipPath: 'polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)',
                duration: 0.8,
                stagger: 0.1,
                ease: 'power3.out',
                paused: true
            }));
        });
        heroReveal = (delaySec) => gsap.delayedCall(delaySec, () => tweens.forEach(tw => tw.play(0)));
        // Intro may already have started (preloader skipped)
        if (heroRevealDelay !== null) heroReveal(heroRevealDelay);
    };

    const wordsTrack = document.getElementById('wordsTrack');
    const progressFill = document.getElementById('progressFill');
    const progressPercent = document.getElementById('progressPercent');

    function getWordHeight() {
        const firstItem = wordsTrack.querySelector('.word-item');
        return firstItem ? firstItem.offsetHeight : 64;
    }

    let currentWordIndex = -1;
    function updateWordFromProgress(value) {
        const wordIndex = value >= 90 ? 3 : value >= 60 ? 2 : value >= 30 ? 1 : 0;
        if (wordIndex === currentWordIndex) return; // only move when the word changes
        currentWordIndex = wordIndex;
        wordsTrack.style.transition = 'transform 0.6s cubic-bezier(0.77, 0, 0.18, 1)';
        wordsTrack.style.transform = `translateY(-${wordIndex * getWordHeight()}px)`;
    }

    function setProgress(value) {
        progressFill.style.width = value + '%';
        progressPercent.textContent = value + '%';
        updateWordFromProgress(value);
    }

    let preloaderHidden = false;
    function hidePreloader(instant = false) {
        if (preloaderHidden) return;
        preloaderHidden = true;
        const preloaderEl = document.getElementById('preloader');
        const portfolioContentEl = document.getElementById('portfolio-content');
        if (preloaderEl) {
            if (instant) preloaderEl.style.transition = 'none';
            preloaderEl.classList.add('hidden');
        }
        document.body.style.overflow = '';
        if (typeof lenis.start === 'function') lenis.start();
        if (portfolioContentEl) {
            portfolioContentEl.classList.remove('opacity-0');
            portfolioContentEl.classList.add('opacity-100');
        }
        // Preloader slides up in 0.9s; start the hero intro while it leaves
        startHeroIntro(instant ? 450 : 600);
    }

    function initPreloader() {
        const preloaderEl = document.getElementById('preloader');
        if (!preloaderEl || !wordsTrack || !progressFill || !progressPercent) {
            // Page without a preloader: run the hero intro (if any) right away
            if (document.getElementById('hero-image')) startHeroIntro(450);
            return;
        }

        const preloaderEnabled = localStorage.getItem('preloaderEnabled') !== 'false';
        let seenThisSession = false;
        try { seenThisSession = sessionStorage.getItem('preloaderSeen') === '1'; } catch (e) {}

        if (!preloaderEnabled || (PRELOADER_ONCE_PER_SESSION && seenThisSession)) {
            hidePreloader(true);
            return;
        }
        try { sessionStorage.setItem('preloaderSeen', '1'); } catch (e) {}

        document.body.style.overflow = 'hidden';
        if (typeof lenis.stop === 'function') lenis.stop();

        // Progress follows real loading: above-the-fold images + window "load",
        // instead of a random fake counter.
        const trackedImages = Array.from(document.images).filter(img => img.loading !== 'lazy');
        let pageLoaded = document.readyState === 'complete';
        window.addEventListener('load', () => { pageLoaded = true; }, { once: true });

        const start = performance.now();
        let shown = 0;
        setProgress(0);

        function tick() {
            const elapsed = performance.now() - start;
            const done = trackedImages.filter(img => img.complete).length;
            const imageShare = trackedImages.length ? done / trackedImages.length : 1;

            let target = pageLoaded ? 100 : Math.min(95, Math.round(imageShare * 95));
            if (elapsed > PRELOADER_MAX_TIME) target = 100;
            const timeCap = Math.min(100, (elapsed / PRELOADER_MIN_TIME) * 100);
            const goal = Math.min(target, timeCap);

            shown += (goal - shown) * 0.12;
            if (goal - shown < 0.5) shown = goal;
            const value = Math.floor(shown);
            setProgress(value);

            if (value >= 100) {
                setTimeout(() => hidePreloader(false), 300);
            } else {
                requestAnimationFrame(tick);
            }
        }
        requestAnimationFrame(tick);
    }

    // ==================================================
    // PORTFOLIO LOGIC
    // ==================================================
    function initPortfolio() {
        const desktopNavBtns = document.querySelectorAll('.nav-btn');
        const mobileLinks = document.querySelectorAll('.mobile-link');

        function initMobileMenu() {
            const menuBtn = document.getElementById('menu-btn');
            const menuIcon = document.getElementById('menu-icon');
            const mobileMenu = document.getElementById('mobile-menu');

            if (!menuBtn || !mobileMenu || !menuIcon) return;

            function toggleMenu(forceClose = false) {
                const shouldOpen = forceClose ? false : !mobileMenu.classList.contains('active');
                if (shouldOpen) {
                    mobileMenu.classList.add('active');
                    mobileMenu.classList.remove('opacity-0', 'pointer-events-none', '-translate-y-4');
                    mobileMenu.classList.add('opacity-100', 'pointer-events-auto', 'translate-y-0');
                    menuIcon.classList.remove('fa-bars');
                    menuIcon.classList.add('fa-xmark');
                } else {
                    mobileMenu.classList.remove('active');
                    mobileMenu.classList.add('opacity-0', 'pointer-events-none', '-translate-y-4');
                    mobileMenu.classList.remove('opacity-100', 'pointer-events-auto', 'translate-y-0');
                    menuIcon.classList.remove('fa-xmark');
                    menuIcon.classList.add('fa-bars');
                }
            }

            if (!menuBtn.dataset.menuListener) {
                menuBtn.dataset.menuListener = 'true';
                menuBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    toggleMenu();
                });
            }

            if (!document.body.dataset.outsideMenuListener) {
                document.body.dataset.outsideMenuListener = 'true';
                document.addEventListener('click', (e) => {
                    const curMenu = document.getElementById('mobile-menu');
                    const curBtn = document.getElementById('menu-btn');
                    if (curMenu && curMenu.classList.contains('active')) {
                        if (!curMenu.contains(e.target) && (!curBtn || !curBtn.contains(e.target))) {
                            toggleMenu(true);
                        }
                    }
                });
            }

            mobileLinks.forEach(link => {
                if (!link.dataset.closeListener) {
                    link.dataset.closeListener = 'true';
                    link.addEventListener('click', () => {
                        toggleMenu(true);
                    });
                }
            });
        }
        window.initMobileMenu = initMobileMenu;
        initMobileMenu();

        function setActiveTab(targetHref) {
            desktopNavBtns.forEach(btn => {
                if (btn.getAttribute('href') === targetHref) {
                    btn.className = 'nav-btn bg-slate-900 text-white font-medium text-sm px-5 py-1.5 rounded-full shadow transition-all duration-300';
                } else {
                    btn.className = 'nav-btn text-gray-800 hover:text-black font-medium text-sm px-5 py-1.5 rounded-full transition-all duration-300';
                }
            });
            mobileLinks.forEach(link => {
                if (link.getAttribute('href') === targetHref) {
                    link.className = 'mobile-link bg-black text-white py-2.5 rounded-xl font-semibold transition-all';
                } else {
                    link.className = 'mobile-link text-gray-800 py-2 hover:bg-gray-100 rounded-xl transition-all';
                }
            });
        }

        desktopNavBtns.forEach(btn => btn.addEventListener('click', () => setActiveTab(btn.getAttribute('href'))));
        mobileLinks.forEach(link => link.addEventListener('click', () => {
            setActiveTab(link.getAttribute('href'));
        }));

        // Curved "Learn → Experiment → Build → Improve" text.
        // The text is the same phrase 4 times; it slides by exactly one phrase
        // and then jumps back, so the loop is seamless (no visible jump).
        // Runs only while the card is on screen.
        const curvedTextPath = document.getElementById('curvedTextPath');
        if (curvedTextPath) {
            const SPEED = 0.35;            // svg units per frame (higher = faster)
            const REPEATS = 4;
            const textEl = curvedTextPath.parentNode;
            let unitLength = 0;
            let textOffset = 0;
            let curvedVisible = true;
            let curvedRunning = false;
            function measure() {
                try { unitLength = textEl.getComputedTextLength() / REPEATS; } catch (e) { unitLength = 0; }
                if (unitLength > 0 && (textOffset > 0 || textOffset < -unitLength)) textOffset = -unitLength;
            }
            function animateCurvedText() {
                if (!curvedVisible) { curvedRunning = false; return; }
                if (!unitLength) measure();
                if (unitLength) {
                    textOffset += SPEED;
                    if (textOffset >= 0) textOffset -= unitLength;
                    curvedTextPath.setAttribute('startOffset', textOffset.toFixed(2));
                }
                requestAnimationFrame(animateCurvedText);
            }
            function startCurved() {
                if (curvedRunning) return;
                curvedRunning = true;
                requestAnimationFrame(animateCurvedText);
            }
            if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
            const curvedSvg = curvedTextPath.closest('svg');
            if ('IntersectionObserver' in window && curvedSvg) {
                new IntersectionObserver(entries => {
                    curvedVisible = entries[0].isIntersecting;
                    if (curvedVisible) startCurved();
                }).observe(curvedSvg);
            }
            startCurved();
        }

        // "What I Do" skill rows.
        // Rows load and hover with the SAME font/size (before, the first hover
        // swapped every row from bold/small to medium/large). Only colours change.
        const skillRows = document.querySelectorAll('.skill-row');
        const skillsContainer = document.getElementById('skills-container');
        const ACTIVE = { row: ['bg-brandRed', 'text-white', 'shadow-lg'], text: 'text-white', label: 'text-white/90' };
        const IDLE = { row: ['bg-transparent', 'text-gray-900'], text: 'text-gray-900', label: 'text-gray-500' };

        function setSkillRowState(row, active) {
            const on = active ? ACTIVE : IDLE;
            const off = active ? IDLE : ACTIVE;
            row.classList.remove(...off.row);
            row.classList.add(...on.row);
            row.querySelectorAll('.skill-title, .skill-action').forEach(el => {
                el.classList.remove(off.text);
                el.classList.add(on.text);
            });
            const label = row.querySelector('.skill-label');
            if (label) { label.classList.remove(off.label); label.classList.add(on.label); }
            const cards = row.querySelector('.mockup-cards');
            if (cards) {
                cards.classList.toggle('opacity-100', active);
                cards.classList.toggle('scale-100', active);
                cards.classList.toggle('opacity-0', !active);
                cards.classList.toggle('scale-95', !active);
            }
        }
        function activateSkillRow(targetRow) {
            skillRows.forEach(row => setSkillRowState(row, row === targetRow));
        }
        skillRows.forEach(row => {
            row.addEventListener('mouseenter', () => activateSkillRow(row));
            row.addEventListener('click', () => activateSkillRow(row));
        });
        // The two mockup images follow the mouse while a skill row is hovered.
        // Only on devices with a mouse; on touch screens they stay in their
        // normal spot on the right.
        const CARDS_CENTER_X = 136; // visual centre of the two stacked images
        const CARDS_CENTER_Y = 72;
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
            skillRows.forEach(row => {
                const cards = row.querySelector('.mockup-cards');
                if (!cards) return;
                let targetX = 0, targetY = 0, x = 0, y = 0, frame = null, placed = false;

                function follow() {
                    x += (targetX - x) * 0.18; // smooth trailing (lower = slower)
                    y += (targetY - y) * 0.18;
                    cards.style.left = x + 'px';
                    cards.style.top = y + 'px';
                    if (Math.abs(targetX - x) > 0.3 || Math.abs(targetY - y) > 0.3) {
                        frame = requestAnimationFrame(follow);
                    } else {
                        frame = null;
                    }
                }
                function onMove(e) {
                    const rect = row.getBoundingClientRect();
                    targetX = e.clientX - rect.left - CARDS_CENTER_X;
                    targetY = e.clientY - rect.top - CARDS_CENTER_Y;
                    if (!placed) { x = targetX; y = targetY; placed = true; } // appear right at the cursor
                    cards.style.right = 'auto';
                    if (!frame) frame = requestAnimationFrame(follow);
                }
                row.addEventListener('mouseenter', (e) => { placed = false; onMove(e); });
                row.addEventListener('mousemove', onMove);
            });
        }

        // Mouse leaves the list: go back to the normal (load) look
        if (skillsContainer) {
            skillsContainer.addEventListener('mouseleave', () => activateSkillRow(null));
        }

        const projects = [
            { title: "Porsche 911", category: "Car Render", image: (window.SITE_ROOT || "") + "assets/images/projects/porsche-911-wide.webp" },
            { title: "Studio Headphones", category: "Product Visualization", image: (window.SITE_ROOT || "") + "assets/images/projects/headphone-mockup.webp" },
            { title: "Type Design", category: "Graphic Design & Typography", image: (window.SITE_ROOT || "") + "assets/images/projects/type-design-mockup.webp" },
            { title: "Coffee Brand Mockup", category: "Packaging & Branding", image: (window.SITE_ROOT || "") + "assets/images/projects/coffee-mockup.webp" },
            { title: "Luxury Product Concept", category: "3D Visualization", image: (window.SITE_ROOT || "") + "assets/images/projects/luxury-mockup.webp" }
        ];
        let currentProjectIndex = 0;
        const slideBg = document.getElementById('showcase-slide');
        const slideTitle = document.getElementById('slide-title');
        const slideCategory = document.getElementById('slide-category');
        const prevBtn = document.getElementById('prev-slide-btn');
        const nextBtn = document.getElementById('next-slide-btn');
        function updateProjectSlide(index) {
            if (!slideBg || !slideTitle || !slideCategory) return;
            slideTitle.style.opacity = '0'; slideCategory.style.opacity = '0'; slideBg.style.opacity = '0.3';
            setTimeout(() => {
                const project = projects[index];
                slideBg.style.backgroundImage = `url('${project.image}')`;
                slideTitle.textContent = project.title;
                slideCategory.textContent = project.category;
                slideTitle.style.opacity = '1'; slideCategory.style.opacity = '1'; slideBg.style.opacity = '1';
            }, 200);
        }
        if (prevBtn && nextBtn) {
            prevBtn.addEventListener('click', () => { currentProjectIndex = (currentProjectIndex - 1 + projects.length) % projects.length; updateProjectSlide(currentProjectIndex); });
            nextBtn.addEventListener('click', () => { currentProjectIndex = (currentProjectIndex + 1) % projects.length; updateProjectSlide(currentProjectIndex); });
        }

            /* ================================================== */
            /* MY PROCESS TIMELINE SCROLL GRADIENT FILL           */
            /* ================================================== */
            const timelineLine = document.getElementById('timeline-line');
            const processSection = document.getElementById('my-process');

            // Use GSAP ScrollTrigger (now integrated with Lenis via scrollerProxy)
            if (timelineLine && processSection && typeof gsap !== 'undefined' && gsap.plugins.ScrollTrigger) {
                ScrollTrigger.create({
                    trigger: processSection,
                    scroller: document.body, // Use Lenis scroller
                    start: 'top 70%',        // starts when section top hits 70% of viewport
                    end: 'bottom 30%',       // ends when section bottom hits 30% of viewport
                    scrub: 0.3,              // smooth scrub (0.3s lag for nice feel)
                    onUpdate: self => {
                        const progress = self.progress * 100; // 0–100
                        const redEnd = Math.max(0, progress - 8);
                        const fadeEnd = Math.min(100, progress + 15);
                        timelineLine.style.background = `linear-gradient(to bottom, #e30613 0%, #e30613 ${redEnd}%, #e30613 ${progress}%, #e5e7eb ${fadeEnd}%, #e5e7eb 100%)`;
                    }
                });
            } else if (timelineLine && processSection) {
                // Fallback: simple scroll listener (no scrub smoothing)
                function updateTimelineProgress() {
                    const rect = processSection.getBoundingClientRect();
                    const windowHeight = window.innerHeight;
                    const startPoint = windowHeight * 0.7;
                    const endPoint = windowHeight * 0.3;
                    const totalScrollable = rect.height + windowHeight - startPoint - endPoint;
                    const scrolled = startPoint - rect.top;
                    let progress = Math.min(Math.max((scrolled / totalScrollable) * 100, 0), 100);
                    const redEnd = Math.max(0, progress - 8);
                    const fadeEnd = Math.min(100, progress + 15);
                    timelineLine.style.background = `linear-gradient(to bottom, #e30613 0%, #e30613 ${redEnd}%, #e30613 ${progress}%, #e5e7eb ${fadeEnd}%, #e5e7eb 100%)`;
                }
                window.addEventListener('scroll', updateTimelineProgress, { passive: true });
                window.addEventListener('resize', updateTimelineProgress);
                updateTimelineProgress();
            }
        }


    function boot() {
        initHeroTextReveal();
        initPreloader();
        initComponents();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();

// ==================================================
// GSAP TEXT FILL EFFECT
// ==================================================
function splitTextIntoChars(element) {
    const nodes = Array.from(element.childNodes);
    nodes.forEach(node => {
        if (node.nodeType === Node.TEXT_NODE) {
            const text = node.textContent;
            const fragment = document.createDocumentFragment();

            // Split by words first to keep words together
            const words = text.split(' ');
            words.forEach((word, wordIdx) => {
                const wordSpan = document.createElement('span');
                wordSpan.className = 'word-wrapper inline-block';

                // Split each word into characters
                word.split('').forEach(char => {
                    const charSpan = document.createElement('span');
                    charSpan.textContent = char;
                    charSpan.className = 'char inline-block text-gray-300';
                    wordSpan.appendChild(charSpan);
                });

                fragment.appendChild(wordSpan);

                // Add a regular space after the word, except for the last one
                if (wordIdx < words.length - 1) {
                    fragment.appendChild(document.createTextNode(' '));
                }
            });
            element.replaceChild(fragment, node);
        }
    });
}

function initTextFillEffect() {
    const targetH2 = document.querySelector('#myself h2');
    if (!targetH2) return;

    // Initialize GSAP plugin
    gsap.registerPlugin(ScrollTrigger);

    splitTextIntoChars(targetH2);

    const chars = targetH2.querySelectorAll('.char');

    gsap.to(chars, {
        scrollTrigger: {
            trigger: targetH2,
            start: 'top 80%',
            end: 'top 20%',
            scrub: true,
        },
        color: '#111827', // text-gray-900
        stagger: 0.1,
        ease: 'none'
    });
}

// Initialize the effect after the DOM is ready
if (document.readyState === 'complete') {
    initTextFillEffect();
} else {
    window.addEventListener('load', initTextFillEffect);
}

// ==================================================
// ADDED FROM Portfolio\script.js                    // ==================================================
// Toggle skill tags on click
const tagsContainer = document.getElementById('tags');
if (tagsContainer) {
  tagsContainer.addEventListener('click', (e) => {
    const tag = e.target.closest('.tag');
    if (!tag) return;
    tag.classList.toggle('is-active');
  });
}

// ==================================================
// Contact Page
// ==================================================

function initContactForm() {
    const contactForm = document.getElementById('contact-form');
    if (!contactForm) return;


    const statusEl = document.getElementById('status');
    const sendBtn = contactForm.querySelector('.send');

    const ACCESS_KEY = 'c9292753-4d4c-4367-adf4-8df1dab7368f';
    const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

    function setStatus(text, isError = false) {
      if (statusEl) {
        statusEl.textContent = text;
        statusEl.classList.toggle('is-error', isError);
      }
    }

    contactForm.addEventListener('input', (e) => {
      e.target.closest('.field')?.classList.remove('has-error');
      setStatus('');
    });

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      e.stopPropagation();

      const formData = new FormData(contactForm);
      const data = Object.fromEntries(formData.entries());

      const errors = [];
      if (!data.name?.trim()) errors.push('name');
      if (!isEmail(data.email?.trim())) errors.push('email');
      if (!data.message?.trim()) errors.push('message');

      contactForm.querySelectorAll('.field').forEach((f) => f.classList.remove('has-error'));

      if (errors.length) {
        errors.forEach((id) => {
            const el = document.getElementById(id);
            el?.closest('.field')?.classList.add('has-error');
        });
        document.getElementById(errors[0])?.focus();
        setStatus('Please fill in your name, a valid email, and a message.', true);
        return;
      }

      if (sendBtn) {
          sendBtn.disabled = true;
          sendBtn.textContent = 'Sending...';
      }
      setStatus('');

      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: ACCESS_KEY,
            subject: `Portfolio enquiry from ${data.name.trim()}`,
            from_name: 'Portfolio Contact Form',
            name: data.name.trim(),
            email: data.email.trim(),
            interested_in: data.interest?.trim() || '-',
            message: data.message.trim(),
          }),
        });
        const result = await res.json();

        if (result.success) {
          setStatus('Thanks! Your message has been sent.');
          contactForm.reset();
        } else {
          setStatus(result.message || 'Could not send your message. Please email me directly.', true);
        }
      } catch (err) {
        console.error("Submission error:", err);
        if (err.name === 'TypeError' || err.message?.includes('Failed to fetch')) {
          setStatus('Failed to send: AdBlocker or file:// protocol issue. Please disable AdBlocker or open via Live Server.', true);
        } else {
          setStatus(err.message || 'Could not send your message. Please email me directly.', true);
        }
      } finally {
        if (sendBtn) {
            sendBtn.disabled = false;
            sendBtn.textContent = 'Send Message';
        }
      }
    });
}

// Initialize both on DOMContentLoaded and immediately
if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initContactForm);
} else {
    initContactForm();
}

