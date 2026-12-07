import { useEffect } from "react";
import { useLocation } from "@tanstack/react-router";
import { motionIsReduced, STORE_MOTION } from "@/lib/motion";

// Progressive enhancement: content is never hidden while waiting for JavaScript or observation.
export function StoreMotion() {
  const location = useLocation();
  useEffect(() => {
    if (motionIsReduced() || !("IntersectionObserver" in window)) return;
    const animations = new Set<Animation>();
    const seen = new WeakSet<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || seen.has(entry.target)) continue;
          seen.add(entry.target);
          observer.unobserve(entry.target);
          const siblings = Array.from(entry.target.parentElement?.children ?? []);
          const stagger = Math.max(0, siblings.indexOf(entry.target)) % 4;
          const animation = entry.target.animate(
            [
              { opacity: 0.7, translate: "0 8px" },
              { opacity: 1, translate: "0 0" },
            ],
            { duration: STORE_MOTION.card, delay: stagger * 25, easing: STORE_MOTION.easing },
          );
          animations.add(animation);
          void animation.finished.then(() => animations.delete(animation)).catch(() => undefined);
        }
      },
      { threshold: 0.05 },
    );
    const selector = ".product-card-surface, .category-card-surface";
    const observe = (element: Element) => {
      if (!seen.has(element)) observer.observe(element);
    };
    document.querySelectorAll(selector).forEach(observe);
    const mutations = new MutationObserver((records) => {
      for (const record of records) for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches(selector)) observe(node);
        node.querySelectorAll(selector).forEach(observe);
      }
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => {
      if (preference.matches) animations.forEach((animation) => animation.cancel());
    };
    preference.addEventListener("change", stop);
    return () => {
      observer.disconnect();
      mutations.disconnect();
      animations.forEach((animation) => animation.cancel());
      preference.removeEventListener("change", stop);
    };
  }, []);
  useEffect(() => {
    if (motionIsReduced()) return;
    const content =
      document.querySelector("main") ?? document.querySelector(".product-detail-page");
    const animation = content?.animate(
      [
        { opacity: 0.8, translate: "0 8px" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: STORE_MOTION.page, easing: STORE_MOTION.easing },
    );
    return () => animation?.cancel();
  }, [location.pathname, location.searchStr]);
  return null;
}
