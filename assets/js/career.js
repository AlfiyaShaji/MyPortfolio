/* Builds the career journey. Content lives in career-data.js.
   Wide screens show one step at a time; smaller screens show every step in a list. */
(() => {
  const root = document.querySelector(".journey");
  const data = window.CAREER_MILESTONES;
  if (!root || !data) return;

  const list = root.querySelector(".journey-list");
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  const steps = data.map((milestone, i) => {
    const li = el("li", "step");
    const view = el("div", "step-view");
    view.id = `career-${milestone.id}`;

    const tab = el("button", "step-tab");
    tab.type = "button";
    tab.setAttribute("aria-controls", view.id);
    tab.append(el("span", "step-number", String(i + 1).padStart(2, "0")), el("span", "", milestone.title));

    const art = el("div", "step-art");
    art.append(Object.assign(el("img"), {
      width: 1000, height: 683, loading: "lazy", alt: "", src: milestone.image,
    }));

    const text = el("div", "step-text");
    const tags = el("ul", "step-tags");
    tags.append(...milestone.tags.map((tag) => el("li", "", tag)));
    if (i === data.length - 1) text.append(el("p", "step-now", "Where I am now"));
    text.append(el("h3", "", milestone.title), el("p", "step-meta", milestone.meta), el("p", "", milestone.summary), tags);

    view.append(art, text);
    li.append(tab, view);
    list.append(li);
    return { li, tab };
  });

  const count = steps.length;
  const show = (active, progress = (active + 0.5) / count) => {
    list.style.setProperty("--progress", progress);
    steps.forEach(({ li, tab }, i) => {
      li.classList.toggle("is-active", i === active);
      li.classList.toggle("is-past", i < active);
      if (i === active) tab.setAttribute("aria-current", "step");
      else tab.removeAttribute("aria-current");
    });
  };

  let goTo = show;
  steps.forEach(({ tab }, i) => tab.addEventListener("click", () => goTo(i)));
  show(0);

  // Without GSAP, or with reduced motion, the steps change on click only.
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add(
    "(min-width: 960px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)",
    () => {
      const trigger = ScrollTrigger.create({
        trigger: root.querySelector(".journey-pin"),
        pin: true,
        start: "top top",
        end: () => `+=${count * 340}`,
        onUpdate: ({ progress }) => show(Math.min(count - 1, Math.floor(progress * count)), progress),
      });
      goTo = (i) =>
        window.scrollTo({
          top: trigger.start + ((i + 0.5) / count) * (trigger.end - trigger.start),
          behavior: "instant",
        });
      return () => {
        goTo = show;
      };
    }
  );
  addEventListener("load", () => ScrollTrigger.refresh());
})();
