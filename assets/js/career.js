/* Builds and animates the career journey. Content lives in career-data.js. */
(() => {
  const root = document.querySelector(".journey");
  const data = window.CAREER_MILESTONES;
  if (!root || !data) return;

  // Where each podium sits in the 1500 x 710 scene, and how far along the gold line it is.
  const SCENE = [
    { x: 140, y: 530, line: 0.075, text: "above" },
    { x: 386, y: 474, line: 0.257, text: "below" },
    { x: 632, y: 418, line: 0.447, text: "above" },
    { x: 878, y: 362, line: 0.629, text: "below" },
    { x: 1124, y: 306, line: 0.819, text: "above" },
    { x: 1370, y: 250, line: 1, text: "below" },
  ];
  const list = root.querySelector(".journey-list");
  const dialog = root.querySelector(".journey-dialog");
  const last = data.length - 1;

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const picture = (src, [width, height], className) =>
    Object.assign(el("img", className), { width, height, loading: "lazy", decoding: "async", alt: "", src });
  const tagList = (tags) => {
    const ul = el("ul", "journey-tags");
    ul.append(...tags.map((tag) => el("li", "", tag)));
    return ul;
  };
  const number = (i) => String(i + 1).padStart(2, "0");

  const items = data.map((milestone, i) => {
    const place = SCENE[i];
    const final = i === last;
    const li = el("li", `milestone text-${place.text}${final ? " is-final" : ""}`);
    li.style.setProperty("--x", place.x);
    li.style.setProperty("--y", place.y);
    if (final) li.setAttribute("aria-current", "step");

    const button = el("button", "platform");
    button.type = "button";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-label", `${milestone.title}: show details`);
    const podium = final ? ["podium-final", [404, 276]] : ["podium", [324, 238]];
    const float = el("span", "platform-float");
    float.append(picture(milestone.image, milestone.size, "platform-art"));
    button.append(
      picture(`./assets/images/career/${podium[0]}.webp`, podium[1], "platform-base"),
      el("span", "platform-number", number(i)),
      float
    );

    const text = el("div", "milestone-text");
    if (final) text.append(el("p", "milestone-now", "Where I am now"));
    text.append(el("h3", "", milestone.title), el("p", "", milestone.summary), tagList(milestone.tags));
    li.append(button, text);
    li.addEventListener("click", () => open(i));
    list.append(li);
    return { li, button, text, art: float.firstChild, base: button.firstChild, float };
  });

  /* Details panel */
  let current = 0;
  const panel = dialog.querySelector(".journey-panel");
  const fill = (i) => {
    const m = data[i];
    current = i;
    items.forEach(({ li }, k) => li.classList.toggle("is-open", k === i));
    const title = el("h3", "", m.title);
    title.id = "journey-dialog-title";
    const details = el("ul", "journey-details");
    details.append(...m.details.map((line) => el("li", "", line)));
    const copy = el("div", "journey-copy");
    copy.append(el("p", "journey-step", number(i)), title, el("p", "journey-meta", m.meta),
      el("p", "", m.summary), details, el("h4", "", m.tagLabel), tagList(m.tags));
    const stage = el("div", "journey-art");
    stage.append(picture(m.image, m.size));
    panel.replaceChildren(stage, copy);
    dialog.querySelector("[data-step='-1']").disabled = i === 0;
    dialog.querySelector("[data-step='1']").disabled = i === last;
  };
  function open(i) {
    fill(i);
    dialog.showModal();
  }
  dialog.addEventListener("click", (event) => {
    const step = event.target.closest("[data-step]");
    if (step) fill(current + Number(step.dataset.step));
    if (event.target === dialog || event.target.closest(".journey-close")) dialog.close();
  });
  dialog.addEventListener("close", () => items.forEach(({ li }) => li.classList.remove("is-open")));

  /* Animation. Without GSAP, or with reduced motion, everything is simply shown. */
  const showAll = () => items.forEach(({ li }) => li.classList.add("is-done"));
  if (!window.gsap || !window.ScrollTrigger) return showAll();
  gsap.registerPlugin(ScrollTrigger);
  const media = gsap.matchMedia();

  media.add("(prefers-reduced-motion: reduce)", showAll);

  const floating = (trigger) => {
    const tween = gsap.to(items.map((item) => item.float), {
      y: -6, duration: 2.2, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: 0.35, paused: true,
    });
    ScrollTrigger.create({ trigger, start: "top bottom", end: "bottom top", onToggle: (self) => tween.paused(!self.isActive) });
  };

  const wide = "(min-width: 1200px) and (prefers-reduced-motion: no-preference)";
  media.add(wide, () => {
    const scene = root.querySelector(".journey-scene");
    const road = root.querySelector(".journey-road");
    const lines = root.querySelectorAll(".line-glow, .line-core");
    // The first stretch draws on arrival; scrolling draws the rest.
    const intro = { x: 0, line: 0 };
    const scrub = { x: 0, line: 0 };
    const draw = () => {
      const x = Math.max(intro.x, scrub.x);
      const line = Math.max(intro.line, scrub.line);
      road.style.maskImage = `linear-gradient(90deg, #000 ${x}%, transparent ${x + 5}%)`;
      lines.forEach((path) => (path.style.strokeDashoffset = 1 - line));
      items.forEach(({ li }, i) => li.classList.toggle("is-done", line >= SCENE[i].line - 0.004));
    };
    const roadX = (i) => (i === last ? 100 : ((SCENE[i].x + 80 + 100) / 1680) * 100);
    const reveal = (timeline, { base, art, text, button }, at) => {
      timeline
        .fromTo(button, { opacity: 0, pointerEvents: "none" }, { opacity: 1, pointerEvents: "auto", duration: 0.2 }, at)
        .fromTo(base, { y: 60 }, { y: 0, duration: 0.55, ease: "power2.out" }, at)
        .fromTo(art, { y: -36, scale: 0.7, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.5, ease: "back.out(1.5)" }, at + 0.25)
        .fromTo(text, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4 }, at + 0.35);
    };

    const enter = gsap.timeline({ onUpdate: draw, scrollTrigger: { trigger: scene, start: "top 55%", once: true } });
    enter.to(intro, { x: roadX(0), line: SCENE[0].line, duration: 0.9, ease: "power1.inOut" }, 0);
    reveal(enter, items[0], 0.3);

    const journey = gsap.timeline({ defaults: { ease: "none" }, onUpdate: draw });
    for (let i = 1; i <= last; i++) {
      journey.fromTo(scrub, { x: roadX(i - 1), line: SCENE[i - 1].line },
        { x: roadX(i), line: SCENE[i].line, duration: 0.8, immediateRender: false }, i - 1);
      reveal(journey, items[i], i - 1 + 0.35);
    }
    journey.to({}, { duration: 0.5 });
    const trigger = ScrollTrigger.create({
      animation: journey, trigger: root.querySelector(".journey-pin"), pin: true,
      start: "center center", end: "+=1900", scrub: 0.6, invalidateOnRefresh: true,
    });
    draw();
    floating(scene);

    // Keyboard users: bring a hidden milestone into view when it is focused.
    const onFocus = (event) => {
      const i = items.findIndex(({ button }) => button === event.target);
      if (i < 0 || !event.target.matches(":focus-visible")) return;
      const at = i === 0 ? 0 : Math.min(1, (i + 0.3) / journey.duration());
      const top = trigger.start + at * (trigger.end - trigger.start);
      if (window.scrollY < top || window.scrollY > trigger.end) window.scrollTo({ top, behavior: "auto" });
    };
    list.addEventListener("focusin", onFocus);
    return () => {
      list.removeEventListener("focusin", onFocus);
      road.style.maskImage = "";
      lines.forEach((path) => (path.style.strokeDashoffset = ""));
      items.forEach(({ li }) => li.classList.remove("is-done"));
    };
  });

  media.add("(max-width: 1199px) and (prefers-reduced-motion: no-preference)", () => {
    gsap.fromTo(root.querySelector(".journey-track span"), { scaleY: 0 }, {
      scaleY: 1, ease: "none", scrollTrigger: { trigger: list, start: "top 65%", end: "bottom 65%", scrub: 0.4 },
    });
    items.forEach(({ li, art, text }) => {
      gsap.from([art, text], { y: 22, autoAlpha: 0, duration: 0.55, stagger: 0.12, ease: "power2.out", scrollTrigger: { trigger: li, start: "top 82%", once: true } });
      ScrollTrigger.create({ trigger: li, start: "top 60%", onEnter: () => li.classList.add("is-done"), onLeaveBack: () => li.classList.remove("is-done") });
    });
    return () => items.forEach(({ li }) => li.classList.remove("is-done"));
  });

  addEventListener("load", () => ScrollTrigger.refresh());
})();
