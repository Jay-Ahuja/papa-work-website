"use client";

import { animate, createTimeline, stagger } from "animejs";
import { useEffect } from "react";

/** Hero intro timeline, scroll reveals and staggered entrances. */
export function LandingEffects() {
  useEffect(() => {
    const intro = createTimeline({ defaults: { ease: "outExpo" } })
      .add(".hero-eyebrow", { opacity: [0, 1], translateY: [16, 0], duration: 700 })
      .add(".hero-headline", { opacity: [0, 1], translateY: [24, 0], duration: 900 }, 200)
      .add(".hero-body", { opacity: [0, 1], translateY: [16, 0], duration: 700 }, 600)
      .add(".hero-cta-wrap", { opacity: [0, 1], translateY: [16, 0], duration: 600 }, 900);

    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      },
      { threshold: 0.1 },
    );
    document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

    const staggerObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const group = entry.target.closest("[data-stagger]");
          if (group) {
            animate(group.querySelectorAll("[data-stagger-item]"), {
              opacity: [0, 1],
              translateY: [20, 0],
              delay: stagger(50),
              duration: 500,
              ease: "outCubic",
            });
          }
          staggerObserver.unobserve(entry.target);
        }
      },
      { threshold: 0.1 },
    );
    document
      .querySelectorAll("[data-stagger-item]:first-child")
      .forEach((el) => staggerObserver.observe(el));

    return () => {
      intro.revert();
      revealObserver.disconnect();
      staggerObserver.disconnect();
    };
  }, []);

  return null;
}
