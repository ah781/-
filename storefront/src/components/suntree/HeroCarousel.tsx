import {useCatalog} from '@/context/catalog';
import { Button } from "@/components/ui/button";
import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { BadgeCheck, ChevronLeft, ChevronRight, ShieldCheck, Zap } from "lucide-react";

import { STORE_MOTION } from "@/lib/motion";
import { MotionImage } from "./MotionImage";

interface HeroCarouselProps {
  activeIndex: number;
  onSelectSlide: (index: number) => void;
}

export function HeroCarousel({ activeIndex, onSelectSlide }: HeroCarouselProps) {
 const {HERO_SLIDES}=useCatalog();

  const [viewport, api] = useEmblaCarousel({
    loop: true,
    direction: "rtl",
    duration: STORE_MOTION.carousel / 15,
  });
  const [interacting, setInteracting] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(true);
  const select = useCallback(() => {
    if (api) onSelectSlide(api.selectedScrollSnap());
  }, [api, onSelectSlide]);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(preference.matches);
    const visibility = () => setVisible(document.visibilityState === "visible");
    update();
    visibility();
    preference.addEventListener("change", update);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      preference.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  useEffect(() => {
    if (!api) return;
    const down = () => setInteracting(true);
    const up = () => setInteracting(false);
    api.on("select", select).on("pointerDown", down).on("pointerUp", up);
    return () => {
      api.off("select", select).off("pointerDown", down).off("pointerUp", up);
    };
  }, [api, select]);
  useEffect(() => {
    if (api && api.selectedScrollSnap() !== activeIndex) api.scrollTo(activeIndex, reduced);
  }, [api, activeIndex, reduced]);
  useEffect(() => {
    if (!api || interacting || focused || reduced || !visible) return;
    const timer = window.setInterval(() => api.scrollNext(), STORE_MOTION.autoAdvance);
    return () => window.clearInterval(timer);
  }, [api, interacting, focused, reduced, visible]);
  const featureIcons = [ShieldCheck, BadgeCheck, Zap] as const;

  if (!HERO_SLIDES.length) return null;

  return (
    <section
      aria-label="العروض المميزة"
      aria-roledescription="عارض شرائح"
      className="premium-carousel px-4 pt-3"
      onMouseEnter={() => setInteracting(true)}
      onMouseLeave={() => setInteracting(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      <div ref={viewport} className="carousel-viewport overflow-hidden rounded-[24px]">
        <div className="carousel-track flex">
          {HERO_SLIDES.map((slide, slideIndex) => (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="شريحة"
              aria-label={`${slideIndex + 1} من ${HERO_SLIDES.length}`}
              aria-hidden={slideIndex !== activeIndex}
              className="carousel-slide hero-banner-surface relative min-w-0 shrink-0 basis-full overflow-hidden rounded-[24px] px-4 py-4"
            >
              {/* Decorative lime-green diagonal ribbons matching the reference banner */}
              <div
                aria-hidden="true"
                className="bg-primary-lime pointer-events-none absolute -top-6 -left-10 h-28 w-28 -rotate-45 opacity-85"
              />
              <div
                aria-hidden="true"
                className="bg-primary-lime pointer-events-none absolute -right-8 -bottom-10 h-20 w-36 -rotate-24 opacity-80"
              />

              <div className="relative z-10 grid grid-cols-[1.15fr_0.85fr] items-center gap-2">
                {/* Right column (RTL start): Title, lime ribbon, 3 feature pillars */}
                <div className="flex flex-col items-start text-right">
                  <h1 className="text-[26px] leading-tight font-black text-primary-foreground">
                    {slide.title}
                  </h1>

                  <div className="hero-ribbon-pill mt-2 inline-block -skew-x-12 rounded-md px-3 py-1 shadow-sm">
                    <p className="skew-x-12 text-[12.5px] font-extrabold text-primary-foreground">
                      {slide.ribbon}
                    </p>
                  </div>

                  <div className="mt-3.5 grid w-full grid-cols-3 items-start pt-0.5">
                    {slide.features.map((label, idx) => {
                      const Icon = featureIcons[idx] ?? ShieldCheck;
                      return (
                        <div
                          key={label}
                          className={`flex flex-col items-center gap-1 px-1 text-center ${
                            idx > 0 ? "border-r border-primary-foreground/20" : ""
                          }`}
                        >
                          <Icon className="h-4 w-4 text-primary-foreground/95" strokeWidth={1.9} />
                          <span className="text-[9.5px] leading-tight font-bold text-primary-foreground/95">
                            {label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Left column (RTL end): Product image over glowing emerald pedestal */}
                <div className="relative flex h-[138px] items-end justify-center">
                  <div
                    aria-hidden="true"
                    className="hero-pedestal-glow absolute bottom-1 h-5 w-[90%] rounded-[100%]"
                  />
                  <MotionImage
                    src={slide.image}
                    alt={slide.title}
                    className="carousel-product-image relative z-10 h-[132px] w-auto max-w-full object-contain imported-shadow-12"
                    loading={slideIndex === 0 ? "eager" : "lazy"}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Carousel pagination dots */}
      <div
        className="carousel-controls mt-2.5 flex items-center justify-center gap-1.5"
        role="group"
        aria-label="شرائح البانر"
      >
        <Button
          variant="store"
          size="store"
          type="button"
          className="carousel-arrow hidden h-6 w-6 items-center justify-center rounded-full text-primary sm:flex"
          aria-label="الشريحة السابقة"
          title="الشريحة السابقة"
          onClick={() => api?.scrollPrev(reduced)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        {HERO_SLIDES.map((item, idx) => {
          const isActive = idx === activeIndex;
          return (
            <Button
              variant="store"
              size="store"
              key={item.id}
              type="button"
              aria-pressed={isActive}
              aria-label={`عرض ${item.title}`}
              onClick={() => onSelectSlide(idx)}
              className="carousel-dot flex h-6 w-6 items-center justify-center"
            >
              <span className={isActive ? "carousel-dot-fill is-active" : "carousel-dot-fill"} />
            </Button>
          );
        })}
        <Button
          variant="store"
          size="store"
          type="button"
          className="carousel-arrow hidden h-6 w-6 items-center justify-center rounded-full text-primary sm:flex"
          aria-label="الشريحة التالية"
          title="الشريحة التالية"
          onClick={() => api?.scrollNext(reduced)}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
      </div>
    </section>
  );
}
