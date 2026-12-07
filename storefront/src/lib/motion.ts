export const STORE_MOTION = {
  fast: 120,
  normal: 200,
  card: 280,
  page: 300,
  carousel: 500,
  autoAdvance: 5000,
  feedbackReset: 1500,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
  pressScale: 0.96,
  hoverLift: 4,
  imageZoom: 1.05,
} as const;

export function motionIsReduced() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function flyProductToCart(image: string, source: HTMLElement) {
  if (motionIsReduced()) return;
  const target = document.querySelector('[data-cart-target="true"]');
  if (!(target instanceof HTMLElement)) return;
  const start =
    source.closest("article")?.querySelector("img")?.getBoundingClientRect() ??
    source.getBoundingClientRect();
  const end = target.getBoundingClientRect();
  const clone = document.createElement("img");
  clone.src = image;
  clone.alt = "";
  clone.setAttribute("aria-hidden", "true");
  clone.className = "cart-flight-image";
  document.body.append(clone);
  const x = start.x + start.width / 2 - 24;
  const y = start.y + start.height / 2 - 24;
  const tx = end.x + end.width / 2 - 24;
  const ty = end.y + end.height / 2 - 24;
  const animation = clone.animate(
    [
      { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 0.9 },
      {
        transform: `translate(${(x + tx) / 2}px, ${(y + ty) / 2 - 40}px) scale(.8)`,
        opacity: 0.8,
        offset: 0.45,
      },
      { transform: `translate(${tx}px, ${ty}px) scale(.25)`, opacity: 0 },
    ],
    { duration: 650, easing: STORE_MOTION.easing },
  );
  animation.finished.then(() => clone.remove()).catch(() => clone.remove());
}
