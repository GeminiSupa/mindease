"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export default function ScrollAnimations() {
  const pathname = usePathname();

  // This component lives in the layout, so it stays mounted while people move
  // between pages. Elements that arrive later must be watched too, otherwise
  // the CSS keeps them invisible.
  useEffect(() => {
    const root = document.documentElement;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    root.classList.add("motion-ready");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || reduceMotion.matches) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );

    const watch = (parent: ParentNode) => parent.querySelectorAll("[data-animate]").forEach((element) => observer.observe(element));
    watch(document);
    const added = new MutationObserver((changes) => {
      for (const change of changes) {
        for (const node of change.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches("[data-animate]")) observer.observe(node);
          watch(node);
        }
      }
    });
    added.observe(document.body, { childList: true, subtree: true });

    return () => {
      added.disconnect();
      observer.disconnect();
      root.classList.remove("motion-ready");
    };
  }, []);

  useEffect(() => {
    const canTilt = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const tiltElements = canTilt
      ? Array.from(document.querySelectorAll<HTMLElement>("[data-tilt]"))
      : [];

    const cleanups = tiltElements.map((element) => {
      const onMove = (event: PointerEvent) => {
        const bounds = element.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width;
        const y = (event.clientY - bounds.top) / bounds.height;
        element.style.setProperty("--tilt-x", `${(0.5 - y) * 7}deg`);
        element.style.setProperty("--tilt-y", `${(x - 0.5) * 9}deg`);
        element.style.setProperty("--glow-x", `${x * 100}%`);
        element.style.setProperty("--glow-y", `${y * 100}%`);
      };
      const onLeave = () => {
        element.style.removeProperty("--tilt-x");
        element.style.removeProperty("--tilt-y");
        element.style.removeProperty("--glow-x");
        element.style.removeProperty("--glow-y");
      };

      element.addEventListener("pointermove", onMove);
      element.addEventListener("pointerleave", onLeave);
      return () => {
        element.removeEventListener("pointermove", onMove);
        element.removeEventListener("pointerleave", onLeave);
      };
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, [pathname]);

  return null;
}
