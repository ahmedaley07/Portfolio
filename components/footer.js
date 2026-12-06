// FOOTER COMPONENT
// Edit the footer here; it appears on every page.
// Kept as JS (not fetched .html) so it also works when a page is opened
// straight from the folder (file://), not only on a server.
// Links/images use paths from the site root; shared.js fixes them per page.
window.SITE_COMPONENTS = window.SITE_COMPONENTS || {};
window.SITE_COMPONENTS.footer = `
<footer id="contact" class="w-full bg-black text-white py-16 md:py-24 px-6 md:px-12 font-manrope">
    <div class="w-full max-w-none flex flex-col justify-between">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start mb-20 md:mb-28">
            <div class="lg:col-span-7">
                <h2 class="text-4xl sm:text-5xl md:text-6xl lg:text-[4.25rem] font-medium tracking-[-0.05em] text-white leading-[1.1]">Have An Idea? Let’s<br>Build Something.</h2>
            </div>
            <div class="lg:col-span-5 flex flex-col items-start lg:items-start pt-2">
                <p class="text-gray-300 text-base sm:text-lg font-normal leading-relaxed mb-6 max-w-lg">Whether it’s a website, visual design, 3D project, or simply an interesting idea, I’m always open to creating something new.</p>
                <a href="mailto:aleyahmed54321@gmail.com" class="btn-white">Get in Touch</a>
            </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 text-base sm:text-lg font-normal text-gray-200 border-t border-white/10 pt-10 pb-12 md:pb-16">
            <div class="text-left"><span>Pakistan</span></div>
            <div class="text-left md:text-center">
                <a href="mailto:aleyahmed54321@gmail.com" class="hover:text-brandRed transition-colors duration-200">aleyahmed54321@gmail.com</a>
            </div>
            <div class="text-left md:text-right">
                <a href="tel:+923422435215" class="hover:text-brandRed transition-colors duration-200">+92 342 2435215</a>
            </div>
        </div>
        <div class="w-full my-6 sm:my-10 text-center select-none overflow-hidden">
            <img src="assets/images/icons/ahmed-ali-wordmark.svg" alt="AHMED ALI" class="w-full h-auto object-contain select-none pointer-events-none" />
        </div>
        <div class="grid grid-cols-3 text-base sm:text-lg font-normal text-gray-300 pt-8 sm:pt-12">
            <div class="text-left">
                <a href="https://instagram.com/ahmedaley07/" target="_blank" rel="noopener" class="hover:text-brandRed transition-colors duration-200">Instagram</a>
            </div>
            <div class="text-center">
                <a href="https://www.linkedin.com/in/ahmed-ali-rr07" target="_blank" rel="noopener" class="hover:text-brandRed transition-colors duration-200">LinkedIn</a>
            </div>
            <div class="text-right">
                <a href="https://behance.net" target="_blank" rel="noopener" class="hover:text-brandRed transition-colors duration-200">Behance</a>
            </div>
        </div>
    </div>
</footer>
`;
