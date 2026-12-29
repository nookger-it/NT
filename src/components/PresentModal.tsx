"use client";

import React, { useEffect, useState } from "react";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@/types/presentation";
import { useDeckStore } from "@/store/useDeckStore";
import { SlideElementView } from "./SlideElementView";
import { BrandOverlay } from "./BrandOverlay";
import { getFontOption } from "@/lib/fonts";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

interface PresentModalProps {
  open: boolean;
  onClose: () => void;
}

export const PresentModal: React.FC<PresentModalProps> = ({ open, onClose }) => {
  const { deck, activeSlideId } = useDeckStore();
  const initialIdx = Math.max(
    0,
    deck.slides.findIndex((s) => s.id === activeSlideId)
  );
  const [index, setIndex] = useState(initialIdx);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (open) {
      setIndex(
        Math.max(
          0,
          deck.slides.findIndex((s) => s.id === activeSlideId)
        )
      );
    }
  }, [open, activeSlideId, deck.slides]);

  useEffect(() => {
    if (!open) return;
    const calcScale = () => {
      const vw = window.innerWidth - 32;
      const vh = window.innerHeight - 72;
      setScale(Math.min(vw / CANVAS_WIDTH, vh / CANVAS_HEIGHT));
    };
    calcScale();
    window.addEventListener("resize", calcScale);
    return () => window.removeEventListener("resize", calcScale);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
        e.preventDefault();
        setIndex((i) => Math.min(deck.slides.length - 1, i + 1));
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, deck.slides.length, onClose]);

  if (!open) return null;
  const slide = deck.slides[index] ?? deck.slides[0];
  if (!slide) return null;
  const sorted = [...slide.elements].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black">
      {/* Slide Frame */}
      <div
        onClick={() =>
          setIndex((i) => Math.min(deck.slides.length - 1, i + 1))
        }
        style={{
          width: `${CANVAS_WIDTH * scale}px`,
          height: `${CANVAS_HEIGHT * scale}px`,
        }}
        className="relative cursor-pointer overflow-hidden shadow-2xl"
      >
        <div
          style={{
            width: `${CANVAS_WIDTH}px`,
            height: `${CANVAS_HEIGHT}px`,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            backgroundColor: slide.background,
            fontFamily: getFontOption(deck.fontFamily).cssFamily,
          }}
          className="relative overflow-hidden select-none"
        >
          {sorted.map((el) => (
            <div
              key={el.id}
              style={{
                position: "absolute",
                left: `${el.x}px`,
                top: `${el.y}px`,
                width: `${el.w}px`,
                height: `${el.h}px`,
                zIndex: el.zIndex,
              }}
            >
              <SlideElementView element={el} />
            </div>
          ))}
          <BrandOverlay
            brandKit={deck.brandKit}
            slide={slide}
            slideIndex={index}
            totalSlides={deck.slides.length}
          />
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="fixed bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full bg-slate-900/90 px-4 py-2 text-xs font-semibold text-white shadow-xl ring-1 ring-white/15 backdrop-blur">
        <button
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          className="rounded-full p-1 hover:bg-white/10 disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="min-w-16 text-center">
          {index + 1} / {deck.slides.length}
        </span>
        <button
          onClick={() =>
            setIndex((i) => Math.min(deck.slides.length - 1, i + 1))
          }
          disabled={index === deck.slides.length - 1}
          className="rounded-full p-1 hover:bg-white/10 disabled:opacity-30"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <div className="h-4 w-px bg-white/20" />
        <button
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
          <span>ออก (Esc)</span>
        </button>
      </div>
    </div>
  );
};
