"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  PresentationDeck,
} from "@/types/presentation";
import { SlideElementView } from "@/components/SlideElementView";
import { BrandOverlay } from "@/components/BrandOverlay";
import { getFontOption } from "@/lib/fonts";
import { exportDeckToPptx } from "@/lib/exportPptx";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Sparkles,
} from "lucide-react";

function SharedDeckViewer({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [deck, setDeck] = useState<PresentationDeck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [scale, setScale] = useState(0.8);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetch(`/api/share/${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "ไม่พบสไลด์นี้");
        setDeck(data.deck as PresentationDeck);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "โหลดสไลด์ไม่สำเร็จ")
      );
  }, [slug]);

  useEffect(() => {
    const calc = () => {
      const vw = window.innerWidth - 40;
      const vh = window.innerHeight - 128;
      setScale(Math.min(vw / CANVAS_WIDTH, vh / CANVAS_HEIGHT, 1.15));
    };
    calc();
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, []);

  useEffect(() => {
    if (!deck) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
        e.preventDefault();
        setIndex((i) => Math.min(deck.slides.length - 1, i + 1));
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deck]);

  if (error) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-slate-950 p-6 text-center text-white">
        <h1 className="text-xl font-extrabold">{error}</h1>
        <Link
          href="/"
          className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
        >
          กลับไปหน้า BizDeck Studio
        </Link>
      </div>
    );
  }

  if (!deck) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 text-white">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-400" />
        <span className="text-sm font-semibold">กำลังเปิดงานนำเสนอ...</span>
      </div>
    );
  }

  const slide = deck.slides[index] ?? deck.slides[0];
  const sorted = [...slide.elements].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div className="flex h-screen w-screen flex-col bg-slate-950 text-white">
      {/* Top Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-5">
        <div className="flex items-center gap-2.5 truncate">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="truncate">
            <div className="truncate text-sm font-bold">{deck.title}</div>
            <div className="text-[11px] text-slate-400">
              BizDeck Studio • Shared Presentation
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            disabled={exporting}
            onClick={async () => {
              setExporting(true);
              try {
                await exportDeckToPptx(deck);
              } finally {
                setExporting(false);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span>โหลด .pptx</span>
          </button>
          <Link
            href="/"
            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            สร้างสไลด์เอง
          </Link>
        </div>
      </header>

      {/* Center Slide Stage */}
      <main className="flex flex-1 items-center justify-center overflow-hidden p-4">
        <div
          onClick={() =>
            setIndex((i) => Math.min(deck.slides.length - 1, i + 1))
          }
          style={{
            width: `${CANVAS_WIDTH * scale}px`,
            height: `${CANVAS_HEIGHT * scale}px`,
          }}
          className="relative cursor-pointer overflow-hidden rounded-lg shadow-2xl ring-1 ring-white/10"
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
      </main>

      {/* Bottom Controls */}
      <footer className="flex h-14 shrink-0 items-center justify-center gap-4 border-t border-white/10">
        <button
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          className="rounded-full bg-white/10 p-2 hover:bg-white/20 disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="min-w-20 text-center text-xs font-bold">
          {index + 1} / {deck.slides.length}
        </span>
        <button
          onClick={() =>
            setIndex((i) => Math.min(deck.slides.length - 1, i + 1))
          }
          disabled={index === deck.slides.length - 1}
          className="rounded-full bg-white/10 p-2 hover:bg-white/20 disabled:opacity-30"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </footer>
    </div>
  );
}

export default function SharedDeckPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-slate-950 text-white">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-400" />
          <span className="text-sm font-semibold">กำลังเปิดงานนำเสนอ...</span>
        </div>
      }
    >
      <SharedDeckViewer params={params} />
    </Suspense>
  );
}
