/* About section: the opening line lights up word by word while scrolling, then the
   cards rise in. Without GSAP, or with reduced motion, everything is simply shown. */
(() => {
  const about = document.querySelector("#about");
  if (!about || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    const lead = about.querySelector(".lead");
    const original = lead.innerHTML;
    lead.innerHTML = lead.textContent.trim().split(/\s+/).map((word) => `<span>${word}</span>`).join(" ");

    gsap.fromTo(
      lead.children,
      { opacity: 0.22 },
      {
        opacity: 1,
        ease: "none",
        stagger: 0.5,
        scrollTrigger: { trigger: lead, start: "top 82%", end: "bottom 48%", scrub: 0.8 },
      }
    );

    gsap.from(about.querySelectorAll(".about-more p"), {
      y: 28,
      autoAlpha: 0,
      duration: 0.8,
      ease: "power2.out",
      stagger: 0.12,
      scrollTrigger: { trigger: ".about-more", start: "top 85%", once: true },
    });

    const cards = about.querySelectorAll("#expertise > div");
    gsap.timeline({ scrollTrigger: { trigger: "#expertise", start: "top 82%", once: true } })
      .from(cards, { y: 60, autoAlpha: 0, duration: 0.9, ease: "power3.out", stagger: 0.14 })
      .from(about.querySelectorAll("#expertise img"), { y: -70, rotation: -14, duration: 1, ease: "power3.out", stagger: 0.14 }, 0.1);

    return () => {
      lead.innerHTML = original;
    };
  });
})();
