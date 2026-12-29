"use client";

import React, { useRef, useState } from "react";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@/types/presentation";
import { useDeckStore } from "@/store/useDeckStore";
import { SlideElementView } from "./SlideElementView";
import { getFontOption } from "@/lib/fonts";
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from "lucide-react";

const THUMB_W = 184;

interface SlideSidebarProps {
  className?: string;
  compact?: boolean;
  onSelectSlide?: () => void;
}

export const SlideSidebar: React.FC<SlideSidebarProps> = ({
  className = "",
  compact = false,
  onSelectSlide,
}) => {
  const {
    deck,
    activeSlideId,
    setActiveSlide,
    addSlide,
    duplicateSlide,
    deleteSlide,
    moveSlide,
  } = useDeckStore();

  const [swipedSlideId, setSwipedSlideId] = useState<string | null>(null);
  const swipeStartX = useRef<number | null>(null);

  const thumbW = compact ? 132 : THUMB_W;
  const thumbScale = thumbW / CANVAS_WIDTH;
  const thumbH = CANVAS_HEIGHT * thumbScale;

  return (
    <aside
      className={`flex shrink-0 flex-col border-r border-slate-200 bg-white ${
        compact ? "w-[164px]" : "w-[224px] 2xl:w-[244px]"
      } ${className}`}
    >
      <div className="flex h-11 shrink-0 items-center justify-between gap-1.5 border-b border-slate-200 px-3">
        <span className="truncate text-xs font-bold uppercase tracking-wider text-slate-500">
          สไลด์ ({deck.slides.length})
        </span>
        <button
          onClick={() => addSlide("executive-summary")}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-blue-600 px-2 py-1 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700"
          title="เพิ่มหน้าสไลด์ใหม่"
        >
          <Plus className="h-3.5 w-3.5 shrink-0" />
          <span>{compact ? "เพิ่ม" : "เพิ่มหน้า"}</span>
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {deck.slides.map((slide, idx) => {
          const active = slide.id === activeSlideId;
          const isSwiped = swipedSlideId === slide.id;
          const sorted = [...slide.elements].sort((a, b) => a.zIndex - b.zIndex);

          return (
            <div
              key={slide.id}
              className="relative overflow-hidden rounded-xl"
              onPointerDown={(e) => {
                swipeStartX.current = e.clientX;
              }}
              onPointerUp={(e) => {
                if (swipeStartX.current === null) return;
                const dx = e.clientX - swipeStartX.current;
                swipeStartX.current = null;
                if (dx < -40) {
                  setSwipedSlideId(slide.id);
                } else if (dx > 30 && isSwiped) {
                  setSwipedSlideId(null);
                }
              }}
            >
              {/* #14 Swipe Actions Revealed Behind Card */}
              <div className="absolute inset-y-0 right-0 flex w-28 items-stretch overflow-hidden rounded-r-xl">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    duplicateSlide(slide.id);
                    setSwipedSlideId(null);
                  }}
                  className="flex flex-1 flex-col items-center justify-center gap-1 bg-blue-600 text-[10px] font-bold text-white hover:bg-blue-700"
                >
                  <Copy className="h-4 w-4" />
                  <span>สำเนา</span>
                </button>
                <button
                  disabled={deck.slides.length <= 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteSlide(slide.id);
                    setSwipedSlideId(null);
                  }}
                  className="flex flex-1 flex-col items-center justify-center gap-1 bg-rose-600 text-[10px] font-bold text-white hover:bg-rose-700 disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>ลบ</span>
                </button>
              </div>

              {/* Foreground Slide Card */}
              <div
                onClick={() => {
                  if (isSwiped) {
                    setSwipedSlideId(null);
                    return;
                  }
                  setActiveSlide(slide.id);
                  onSelectSlide?.();
                }}
                style={{
                  transform: isSwiped ? "translateX(-112px)" : "translateX(0px)",
                }}
                className={`group relative cursor-pointer rounded-xl border bg-white p-2 transition-transform duration-200 ease-out ${
                  active
                    ? "border-blue-600 bg-blue-50/50 ring-2 ring-blue-600/20"
                    : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5 truncate">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-bold ${
                        active
                          ? "bg-blue-600 text-white"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="truncate text-xs font-medium text-slate-700">
                      {slide.title}
                    </span>
                  </div>
                </div>

                {/* Scaled 16:9 Live Preview */}
                <div
                  style={{
                    width: `${thumbW}px`,
                    height: `${thumbH}px`,
                  }}
                  className="relative mx-auto overflow-hidden rounded-md border border-slate-200/80 shadow-xs"
                >
                  <div
                    style={{
                      width: `${CANVAS_WIDTH}px`,
                      height: `${CANVAS_HEIGHT}px`,
                      transform: `scale(${thumbScale})`,
                      transformOrigin: "top left",
                      backgroundColor: slide.background,
                      fontFamily: getFontOption(deck.fontFamily).cssFamily,
                    }}
                    className="pointer-events-none relative overflow-hidden"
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
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="mt-1.5 flex items-center justify-end gap-1 opacity-75 transition group-hover:opacity-100">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      moveSlide(slide.id, "up");
                    }}
                    disabled={idx === 0}
                    className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                    title="เลื่อนขึ้น"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      moveSlide(slide.id, "down");
                    }}
                    disabled={idx === deck.slides.length - 1}
                    className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                    title="เลื่อนลง"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      duplicateSlide(slide.id);
                    }}
                    className="rounded p-1 text-slate-500 hover:bg-slate-200"
                    title="ทำสำเนาหน้านี้"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSlide(slide.id);
                    }}
                    disabled={deck.slides.length <= 1}
                    className="rounded p-1 text-rose-500 hover:bg-rose-50 disabled:opacity-30"
                    title="ลบสไลด์ (กู้คืนได้ใน Undo Toast)"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
