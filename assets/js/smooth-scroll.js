/* Eases mouse-wheel and link scrolling, in step with the GSAP scroll animations.
   Touch screens keep their own scrolling, and reduced motion turns this off. */
(() => {
  if (!window.Lenis || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    const lenis = new Lenis({ lerp: 0.09 });
    const tick = (time) => lenis.raf(time * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    // Glide to links within the page, leaving the space each target asks for above it.
    const glide = (event) => {
      const link = event.target.closest('a[href^="#"]');
      const target = link && document.getElementById(link.hash.slice(1));
      if (!target || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const space = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      // A target still waiting to rise into place sits lower than where it will end up.
      const rise = Number(gsap.getProperty(target, "y")) || 0;
      lenis.scrollTo(target, { offset: -space - rise, duration: 1.4 });
    };
    document.addEventListener("click", glide);
    return () => {
      document.removeEventListener("click", glide);
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
    };
  });
})();
