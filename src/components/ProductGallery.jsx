import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { Image } from "@/components/ui/image";

const SWIPE_THRESHOLD = 40;

export default function ProductGallery({ images, alt, badge }) {
  const slides = images.filter(Boolean);
  const [active, setActive] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef(null);

  const count = slides.length;
  const current = Math.min(active, Math.max(0, count - 1));

  const goTo = useCallback(
    (index) => {
      if (!count) return;
      setActive(((index % count) + count) % count);
    },
    [count]
  );
  const next = useCallback(() => goTo(current + 1), [current, goTo]);
  const prev = useCallback(() => goTo(current - 1), [current, goTo]);

  useEffect(() => {
    setActive(0);
  }, [count]);

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setLightboxOpen(false);
      if (event.key === "ArrowRight") next();
      if (event.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [lightboxOpen, next, prev]);

  const onTouchStart = (event) => {
    touchStartX.current = event.touches[0].clientX;
  };
  const onTouchEnd = (event) => {
    if (touchStartX.current === null) return;
    const delta = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < SWIPE_THRESHOLD) return;
    if (delta < 0) next();
    else prev();
  };

  if (!count) return null;

  return (
    <div>
      <div
        className="group relative aspect-[4/3] cursor-zoom-in overflow-hidden rounded-xl border border-border bg-muted"
        onClick={() => setLightboxOpen(true)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        role="button"
        tabIndex={0}
        aria-label={`View ${alt} image ${current + 1} of ${count}`}
        onKeyDown={(event) => {
          if (event.key === "Enter") setLightboxOpen(true);
        }}
      >
        <Image key={slides[current]} src={slides[current]} alt={alt} className="h-full w-full" fittingType="fill" />
        {badge}

        {count > 1 && (
          <>
            <GalleryButton direction="left" onClick={(e) => { e.stopPropagation(); prev(); }} label="Previous image" />
            <GalleryButton direction="right" onClick={(e) => { e.stopPropagation(); next(); }} label="Next image" />
            <span className="absolute bottom-3 right-3 rounded-full bg-primary/80 px-2.5 py-1 text-[11px] font-semibold text-primary-foreground">
              {current + 1} / {count}
            </span>
          </>
        )}
        <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-primary/80 px-2.5 py-1 text-[11px] font-semibold text-primary-foreground opacity-0 transition-opacity group-hover:opacity-100">
          <Expand className="h-3 w-3" /> Tap to zoom
        </span>
      </div>

      {count > 1 && (
        <div className="mt-3 grid grid-cols-6 gap-2.5">
          {slides.map((src, index) => (
            <button
              key={`${src}-${index}`}
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Show image ${index + 1}`}
              className={`aspect-square overflow-hidden rounded-md border bg-muted transition-all ${
                index === current
                  ? "border-accent ring-2 ring-accent/40"
                  : "border-border opacity-60 hover:opacity-100"
              }`}
            >
              <Image src={src} alt="" className="h-full w-full" fittingType="fill" />
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-primary/95 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close image viewer"
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="relative max-h-full w-full max-w-4xl"
            onClick={(event) => event.stopPropagation()}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <img
              key={slides[current]}
              src={slides[current]}
              alt={alt}
              className="mx-auto max-h-[82vh] w-auto max-w-full rounded-lg object-contain"
            />
            {count > 1 && (
              <>
                <GalleryButton direction="left" onClick={prev} label="Previous image" lightbox />
                <GalleryButton direction="right" onClick={next} label="Next image" lightbox />
                <div className="mt-3 flex justify-center gap-2">
                  {slides.map((src, index) => (
                    <button
                      key={`${src}-${index}`}
                      type="button"
                      onClick={() => goTo(index)}
                      aria-label={`Show image ${index + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        index === current ? "w-6 bg-accent" : "w-1.5 bg-white/40 hover:bg-white/70"
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function GalleryButton({ direction, onClick, label, lightbox }) {
  const Icon = direction === "left" ? ChevronLeft : ChevronRight;
  const position = direction === "left" ? "left-3" : "right-3";
  const style = lightbox
    ? "absolute top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white transition-colors hover:bg-white/25"
    : "absolute top-1/2 -translate-y-1/2 rounded-full bg-card/90 p-2 text-primary shadow-md transition-all hover:bg-card md:opacity-0 md:group-hover:opacity-100";
  return (
    <button type="button" onClick={onClick} aria-label={label} className={`${position} ${style}`}>
      <Icon className="h-5 w-5" />
    </button>
  );
}
