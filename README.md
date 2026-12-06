# Ahmed Ali — Portfolio

Personal portfolio of Ahmed Ali: Designer, Developer & 3D Artist.

## Pages
- `index.html`: Home (hero, about cards, skills, selected work, process, tools)
- `pages/about.html`: About / Myself
- `pages/projects.html`: Project gallery
- `pages/contact.html`: Contact form (Web3Forms)

## Structure
```
Portfolio/
├── index.html
├── pages/            about, projects, contact
├── components/       header.js, footer.js (edit header/footer here) + preloader / transition snippets
└── assets/
    ├── css/          fonts, style, typography, transition, animations
    ├── js/           shared.js (component loader + paths), main.js (preloader, slider, form), animations.js (scroll + hover motion)
    ├── fonts/        Manrope (variable, 200–800) + Inter digits for the preloader counter
    ├── images/       profile, about, icons, process, projects (all WebP)
    └── docs/         put your CV PDF here
```

## Run locally
The site works when you double-click `index.html`, and on a local server too.
A server is still better for testing (the contact form needs http):

```
npx serve .
# or
python -m http.server 8000
```

VS Code: right-click `index.html`, then choose **Open with Live Server**.

## Preloader settings (assets/js/main.js)
- `PRELOADER_ONCE_PER_SESSION`: `true` shows it on the first visit only; `false` shows it on every visit to Home.
- `PRELOADER_MIN_TIME` / `PRELOADER_MAX_TIME`: shortest and longest time it stays on screen.
- To turn it off in your browser: `localStorage.setItem('preloaderEnabled', 'false')`.

## Animations (assets/js/animations.js)
Settings at the top of the file in `MOTION`: reveal start point, magnetic button strength,
hide-menu-on-scroll and the scroll progress line. If the visitor's system has
"reduce motion" turned on, scroll reveals and mouse effects are skipped.

## Adding images
Save new images as WebP (about 2400px wide for full-width images, 800px for small cards)
in the matching `assets/images/` folder, then use the path, e.g. `assets/images/projects/new-work.webp`
(inside `pages/`, start it with `../`).

## Fonts
Manrope and Inter are under the SIL Open Font License (see `assets/fonts/OFL-*.txt`).
