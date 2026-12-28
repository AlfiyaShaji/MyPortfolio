/* Skills as a tech stack that builds itself.
   Wide screens: the section pins, loose blocks drift about, and scrolling lands them
   layer by layer as a 3D pyramid: 6, 5, 4, 3, 2, 1.
   Smaller screens: the blocks stay in rows and drop into place.
   Without GSAP, or with reduced motion, the rows are simply shown. */
(() => {
  const section = document.querySelector("#skills");
  if (!section || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  const pin = section.querySelector(".section");
  // The last group in the list is the bottom of the pyramid.
  const groups = [...section.querySelectorAll(".skills > div")]
    .filter((row) => row.querySelector(".skill-blocks"))
    .reverse()
    .map((row) => [...row.querySelectorAll(".skill-blocks li")]);
  const all = groups.flat();
  const rows = groups.map(([block]) => block.closest(".skills > div"));

  // Each layer has one block fewer than the layer below it.
  const layers = [];
  for (let start = 0, size = groups[0].length; start < all.length; start += size, size = Math.max(1, size - 1)) {
    layers.push(all.slice(start, start + size));
  }

  // Sizes in the units the pictures were rendered in (a block is 2 units wide).
  const ACROSS = 1.879; // shift per block along a layer
  const RISE = 0.2; // the layer climbs this much per block
  const UP = 1.913; // shift per layer
  const PICTURE = 2.9;
  const PLATFORM = 14;
  const LIST_WIDTH = 0.29;
  const SCROLL_PER_LAYER = 600; // higher is slower

  const media = gsap.matchMedia();

  media.add(
    "(min-width: 960px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)",
    () => {
      section.classList.add("is-stacking");
      const platform = Object.assign(new Image(), {
        className: "stack-platform",
        src: "./assets/images/skills/platform.webp",
        alt: "",
      });
      pin.append(platform);

      let unit, centre, base, stage;
      const measure = () => {
        // Not the pinned box: ScrollTrigger holds that at its old size during a resize.
        const width = Math.min(section.clientWidth, 1240);
        const height = window.innerHeight;
        const left = width * LIST_WIDTH;
        stage = { left, width: width - left, height };
        unit = Math.min(stage.width / PLATFORM, (height * 0.94) / 14.4);
        centre = left + stage.width / 2;
        base = height / 2 + 3.68 * unit;
        pin.style.setProperty("--block", `${PICTURE * unit}px`);
        pin.style.setProperty("--platform", `${PLATFORM * unit}px`);
      };
      measure();

      // Loose blocks: one per cell of a 6 x 4 grid, nudged so the grid doesn't show.
      const nudge = (i, seed) => (((Math.sin(i * 12.9898 + seed) * 43758.5453) % 1) + 1) % 1;
      const loose = (i) => {
        const cell = (i * 7) % 24;
        return {
          x: stage.left + ((cell % 6) + 0.2 + nudge(i, 1) * 0.6) * (stage.width / 6),
          y: (Math.floor(cell / 6) + 0.2 + nudge(i, 2) * 0.6) * (stage.height / 4),
        };
      };

      const slots = new Map();
      layers.forEach((blocks, level) =>
        blocks.forEach((block, i) => {
          const along = i - (blocks.length - 1) / 2;
          slots.set(block, {
            x: () => centre + along * ACROSS * unit,
            y: () => base - (along * RISE + level * UP) * unit,
            z: (level + 1) * 10 - i, // upper covers lower, left covers right
          });
        })
      );

      // Light up each group in the list as its layers land.
      const layerRows = layers.map(([block]) => block.closest(".skills > div"));
      const light = (time) => {
        const landed = layerRows.filter((_, i) => time > i + 0.6);
        const current = time <= layers.length + 0.6 ? landed[landed.length - 1] : null;
        rows.forEach((row) => {
          row.classList.toggle("is-built", landed.includes(row));
          row.classList.toggle("is-active", row === current);
        });
      };

      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        onUpdate: () => light(timeline.time()),
        scrollTrigger: {
          trigger: pin,
          pin: true,
          start: "top top",
          end: () => `+=${layers.length * SCROLL_PER_LAYER + 600}`,
          scrub: 1,
          invalidateOnRefresh: true,
          onRefreshInit: measure,
        },
      });

      gsap.set(all, { xPercent: -50, yPercent: -50 });

      // Extra movement on top of each block's path: a slow drift while it is loose,
      // and a lift for the final ripple.
      const extras = all.map((block, n) => ({
        drift: 1,
        lift: 0,
        phase: nudge(n, 5) * Math.PI * 2,
        speed: 0.7 + nudge(n, 6) * 0.5,
        setY: gsap.quickSetter(block.querySelector("img"), "y", "px"),
      }));
      const float = (time) => {
        if (!ScrollTrigger.isInViewport(pin)) return;
        extras.forEach(({ drift, lift, phase, speed, setY }) =>
          setY(Math.sin(time * speed + phase) * 14 * drift - lift * 0.4 * unit)
        );
      };
      gsap.ticker.add(float);

      layers.forEach((blocks, level) =>
        blocks.forEach((block, i) => {
          const slot = slots.get(block);
          const n = all.indexOf(block);
          const depth = 0.42 + nudge(n, 3) * 0.4;
          const at = level + 0.05 + i * 0.1;
          timeline
            .set(block, { zIndex: slot.z }, at)
            // Glide to just above its place...
            .fromTo(
              block,
              {
                x: () => loose(n).x,
                y: () => loose(n).y,
                scale: depth,
                opacity: 0.2 + depth * 0.45,
                rotation: (nudge(n, 4) - 0.5) * 50,
              },
              {
                x: slot.x,
                y: () => slot.y() - 0.9 * unit,
                scale: 1,
                opacity: 1,
                rotation: 0,
                duration: 0.65,
                ease: "sine.inOut",
                immediateRender: true,
              },
              at
            )
            .to(extras[n], { drift: 0, duration: 0.65 }, at)
            // ...then settle onto the stack.
            .to(block, { y: slot.y, duration: 0.3, ease: "sine.inOut" }, at + 0.65);
        })
      );

      timeline.fromTo(
        platform,
        { x: () => centre - (PLATFORM / 2) * unit, y: () => base + 1.5 * unit, opacity: 0 },
        { y: () => base - 1.232 * unit, opacity: 1, duration: 0.5, ease: "sine.out" },
        0
      );

      // Once complete, a ripple runs across the stack.
      layers.forEach((blocks, level) =>
        blocks.forEach((block, i) => {
          const at = layers.length + 0.35 + (i + level) * 0.06;
          const extra = extras[all.indexOf(block)];
          timeline
            .to(extra, { lift: 1, duration: 0.2, ease: "sine.inOut" }, at)
            .to(extra, { lift: 0, duration: 0.25, ease: "sine.inOut" }, at + 0.2);
        })
      );
      timeline.to({}, { duration: 0.35 });

      return () => {
        gsap.ticker.remove(float);
        gsap.set(section.querySelectorAll(".skill-blocks img"), { clearProps: "transform" });
        section.classList.remove("is-stacking");
        rows.forEach((row) => row.classList.remove("is-built", "is-active"));
        platform.remove();
        pin.style.removeProperty("--block");
        pin.style.removeProperty("--platform");
      };
    }
  );

  media.add(
    "((max-width: 959.98px) or (max-height: 559.98px)) and (prefers-reduced-motion: no-preference)",
    () => {
      groups.forEach((blocks) =>
        gsap.from(blocks, {
          y: -70,
          rotation: -8,
          autoAlpha: 0,
          duration: 0.7,
          ease: "back.out(1.5)",
          stagger: 0.08,
          scrollTrigger: { trigger: blocks[0].parentElement, start: "top 85%", once: true },
        })
      );
    }
  );
})();
