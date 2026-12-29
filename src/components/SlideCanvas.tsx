"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  PresentationDeck,
  SlideElement,
} from "@/types/presentation";
import { useDeckStore } from "@/store/useDeckStore";
import { SlideElementView } from "./SlideElementView";
import { BrandOverlay } from "./BrandOverlay";
import { getFontOption } from "@/lib/fonts";
import {
  BarChart3,
  Circle,
  Gauge,
  Heading,
  Image as ImageIcon,
  ImagePlus,
  Maximize2,
  MessageSquareText,
  Shapes,
  Square,
  Table2,
  Type,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

type ResizeHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

const HANDLES: { id: ResizeHandle; className: string; cursor: string }[] = [
  { id: "nw", className: "-left-1.5 -top-1.5", cursor: "nwse-resize" },
  { id: "n", className: "left-1/2 -top-1.5 -translate-x-1/2", cursor: "ns-resize" },
  { id: "ne", className: "-right-1.5 -top-1.5", cursor: "nesw-resize" },
  { id: "e", className: "-right-1.5 top-1/2 -translate-y-1/2", cursor: "ew-resize" },
  { id: "se", className: "-right-1.5 -bottom-1.5", cursor: "nwse-resize" },
  { id: "s", className: "left-1/2 -bottom-1.5 -translate-x-1/2", cursor: "ns-resize" },
  { id: "sw", className: "-left-1.5 -bottom-1.5", cursor: "nesw-resize" },
  { id: "w", className: "-left-1.5 top-1/2 -translate-y-1/2", cursor: "ew-resize" },
];

interface SlideCanvasProps {
  onOpenAIImage?: () => void;
  onOpenIcons?: () => void;
}

export const SlideCanvas: React.FC<SlideCanvasProps> = ({
  onOpenAIImage,
  onOpenIcons,
}) => {
  const {
    deck,
    activeSlideId,
    selectedElementId,
    selectElement,
    addElement,
    updateElement,
    commitHistorySnapshot,
    deleteElement,
    duplicateElement,
    updateSlideNotes,
    undo,
    redo,
  } = useDeckStore();

  const imageInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        addElement("image", reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const slideIndex = Math.max(
    0,
    deck.slides.findIndex((s) => s.id === activeSlideId)
  );
  const slide = deck.slides[slideIndex] ?? deck.slides[0];
  const containerRef = useRef<HTMLDivElement>(null);

  const [fitScale, setFitScale] = useState(0.68);
  const [zoomMode, setZoomMode] = useState<"fit" | number>("fit");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [snapGuideX, setSnapGuideX] = useState<number | null>(null);
  const [snapGuideY, setSnapGuideY] = useState<number | null>(null);
  const [showNotes, setShowNotes] = useState(false);

  const scale = zoomMode === "fit" ? fitScale : zoomMode;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const pad = rect.width < 640 ? 20 : 56;
      const availW = Math.max(240, rect.width - pad);
      const availH = Math.max(150, rect.height - pad);
      const next = Math.min(availW / CANVAS_WIDTH, availH / CANVAS_HEIGHT, 1.15);
      setFitScale(Number(next.toFixed(4)));
    };
    updateScale();
    const obs = new ResizeObserver(updateScale);
    obs.observe(el);
    return () => obs.disconnect();
  }, [showNotes]);

  // Reset editing when slide changes
  useEffect(() => {
    setEditingId(null);
  }, [activeSlideId]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !inInput) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y" && !inInput) {
        e.preventDefault();
        redo();
        return;
      }

      if (inInput || editingId) return;
      if (!selectedElementId) return;

      const selected = slide?.elements.find((el) => el.id === selectedElementId);
      if (!selected) return;

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteElement(selectedElementId);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicateElement(selectedElementId);
      } else if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 12 : 2;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        updateElement(
          selectedElementId,
          { x: Math.round(selected.x + dx), y: Math.round(selected.y + dy) },
          true
        );
      } else if (e.key === "Escape") {
        selectElement(null);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    selectedElementId,
    editingId,
    slide,
    deleteElement,
    duplicateElement,
    updateElement,
    selectElement,
    undo,
    redo,
  ]);

  const startDrag = (e: React.PointerEvent, el: SlideElement) => {
    if (e.button !== 0 || editingId === el.id || el.locked) return;
    e.stopPropagation();
    selectElement(el.id);

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const origX = el.x;
    const origY = el.y;
    const snapshot: PresentationDeck = JSON.parse(JSON.stringify(deck));
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startMouseX) / scale;
      const dy = (ev.clientY - startMouseY) / scale;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) moved = true;

      let nextX = Math.round(origX + dx);
      let nextY = Math.round(origY + dy);

      // Center snap guides
      const centerX = nextX + el.w / 2;
      const centerY = nextY + el.h / 2;
      if (Math.abs(centerX - CANVAS_WIDTH / 2) < 10) {
        nextX = Math.round(CANVAS_WIDTH / 2 - el.w / 2);
        setSnapGuideX(CANVAS_WIDTH / 2);
      } else {
        setSnapGuideX(null);
      }
      if (Math.abs(centerY - CANVAS_HEIGHT / 2) < 10) {
        nextY = Math.round(CANVAS_HEIGHT / 2 - el.h / 2);
        setSnapGuideY(CANVAS_HEIGHT / 2);
      } else {
        setSnapGuideY(null);
      }

      updateElement(el.id, { x: nextX, y: nextY }, false);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      setSnapGuideX(null);
      setSnapGuideY(null);
      if (moved) {
        commitHistorySnapshot(snapshot);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const startResize = (
    e: React.PointerEvent,
    el: SlideElement,
    handle: ResizeHandle
  ) => {
    e.stopPropagation();
    e.preventDefault();
    if (el.locked) return;

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const { x: origX, y: origY, w: origW, h: origH } = el;
    const snapshot: PresentationDeck = JSON.parse(JSON.stringify(deck));
    let changed = false;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startMouseX) / scale;
      const dy = (ev.clientY - startMouseY) / scale;
      changed = true;

      let x = origX;
      let y = origY;
      let w = origW;
      let h = origH;

      if (handle.includes("e")) w = Math.max(36, origW + dx);
      if (handle.includes("s")) h = Math.max(24, origH + dy);
      if (handle.includes("w")) {
        const nextW = Math.max(36, origW - dx);
        x = origX + (origW - nextW);
        w = nextW;
      }
      if (handle.includes("n")) {
        const nextH = Math.max(24, origH - dy);
        y = origY + (origH - nextH);
        h = nextH;
      }

      updateElement(
        el.id,
        {
          x: Math.round(x),
          y: Math.round(y),
          w: Math.round(w),
          h: Math.round(h),
        },
        false
      );
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (changed) {
        commitHistorySnapshot(snapshot);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  if (!slide) return null;

  const sortedElements = [...slide.elements].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-[#EEF2F6]">
      {/* Dedicated Canvas Insert Sub-Toolbar (Tablet & Desktop: md+) */}
      <div className="no-print hidden h-11 shrink-0 items-center justify-center border-b border-slate-200/80 bg-white/95 px-3 md:flex">
        <div className="no-scrollbar flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-slate-200/80 bg-slate-50/90 px-1.5 py-1">
          <button
            onClick={() => addElement("heading")}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-white hover:shadow-xs"
            title="เพิ่มหัวข้อ"
          >
            <Heading className="h-3.5 w-3.5 shrink-0" />
            <span>หัวข้อ</span>
          </button>
          <button
            onClick={() => addElement("text")}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-white hover:shadow-xs"
            title="เพิ่มข้อความ"
          >
            <Type className="h-3.5 w-3.5 shrink-0" />
            <span>ข้อความ</span>
          </button>

          <div className="mx-1 h-4 w-px shrink-0 bg-slate-200" />

          <button
            onClick={() => addElement("kpi")}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-white hover:shadow-xs"
            title="เพิ่มการ์ด KPI"
          >
            <Gauge className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>KPI</span>
          </button>
          <button
            onClick={() => addElement("chart")}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-white hover:shadow-xs"
            title="เพิ่มกราฟธุรกิจ"
          >
            <BarChart3 className="h-3.5 w-3.5 shrink-0 text-blue-600" />
            <span>กราฟ</span>
          </button>
          <button
            onClick={() => addElement("table")}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-white hover:shadow-xs"
            title="เพิ่มตารางข้อมูล"
          >
            <Table2 className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
            <span>ตาราง</span>
          </button>

          <div className="mx-1 h-4 w-px shrink-0 bg-slate-200" />

          <button
            onClick={() => addElement("rect")}
            className="shrink-0 rounded-lg p-1.5 text-slate-700 transition hover:bg-white hover:shadow-xs"
            title="เพิ่มกล่อง/การ์ด"
          >
            <Square className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => addElement("circle")}
            className="shrink-0 rounded-lg p-1.5 text-slate-700 transition hover:bg-white hover:shadow-xs"
            title="เพิ่มวงกลม"
          >
            <Circle className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => imageInputRef.current?.click()}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-white hover:shadow-xs"
            title="อัปโหลดรูปภาพ"
          >
            <ImageIcon className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>รูป</span>
          </button>
          {onOpenIcons && (
            <button
              onClick={onOpenIcons}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-white hover:shadow-xs"
              title="แทรกไอคอนธุรกิจ (36+ แบบ)"
            >
              <Shapes className="h-3.5 w-3.5 shrink-0 text-sky-600" />
              <span>ไอคอน</span>
            </button>
          )}

          {onOpenAIImage && (
            <>
              <div className="mx-1 h-4 w-px shrink-0 bg-slate-200" />
              <button
                onClick={onOpenAIImage}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-fuchsia-50 px-2.5 py-1 text-xs font-bold text-fuchsia-700 transition hover:bg-fuchsia-100"
                title="สร้างภาพประกอบสไลด์ด้วย Gemini AI"
              >
                <ImagePlus className="h-3.5 w-3.5 shrink-0" />
                <span>AI ภาพ</span>
              </button>
            </>
          )}
        </div>
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />
      </div>

      {/* Canvas Stage */}
      <div
        ref={containerRef}
        onPointerDown={() => {
          selectElement(null);
          setEditingId(null);
        }}
        className="canvas-grid-bg relative flex min-h-0 flex-1 items-center justify-center overflow-auto p-2.5 sm:p-5 lg:p-6"
      >
        <div
          style={{
            width: `${CANVAS_WIDTH * scale}px`,
            height: `${CANVAS_HEIGHT * scale}px`,
          }}
          className="relative shrink-0 shadow-[0_18px_50px_rgba(15,23,42,0.16)] ring-1 ring-slate-900/10"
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
            {sortedElements.map((el) => {
              const isSelected = el.id === selectedElementId;
              const isEditing = el.id === editingId;
              return (
                <div
                  key={el.id}
                  onPointerDown={(e) => startDrag(e, el)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (el.type === "text" && !el.locked) {
                      selectElement(el.id);
                      setEditingId(el.id);
                    }
                  }}
                  style={{
                    position: "absolute",
                    left: `${el.x}px`,
                    top: `${el.y}px`,
                    width: `${el.w}px`,
                    height: `${el.h}px`,
                    zIndex: el.zIndex,
                    touchAction: isEditing ? "auto" : "none",
                    cursor: isEditing
                      ? "text"
                      : el.locked
                        ? "default"
                        : "move",
                  }}
                  className={`group ${
                    isSelected
                      ? "outline outline-2 outline-blue-500"
                      : "hover:outline hover:outline-1 hover:outline-blue-400/60"
                  }`}
                >
                  <SlideElementView
                    element={el}
                    isEditing={isEditing}
                    onTextChange={(txt) => updateElement(el.id, { text: txt }, false)}
                    onFinishEditing={() => setEditingId(null)}
                  />

                  {/* 8 Resize Handles */}
                  {isSelected && !isEditing && !el.locked && (
                    <>
                      {HANDLES.map((h) => (
                        <div
                          key={h.id}
                          onPointerDown={(e) => startResize(e, el, h.id)}
                          style={{ cursor: h.cursor, touchAction: "none" }}
                          className={`resize-handle-dot absolute z-50 h-3 w-3 rounded-full border-2 border-blue-600 bg-white shadow ${h.className}`}
                        />
                      ))}
                    </>
                  )}
                </div>
              );
            })}

            {/* Brand Kit Live Overlay */}
            <BrandOverlay
              brandKit={deck.brandKit}
              slide={slide}
              slideIndex={slideIndex}
              totalSlides={deck.slides.length}
            />

            {/* Snap Center Guides */}
            {snapGuideX !== null && (
              <div
                style={{ left: `${snapGuideX}px` }}
                className="pointer-events-none absolute top-0 z-[999] h-full w-[1.5px] bg-pink-500/80"
              />
            )}
            {snapGuideY !== null && (
              <div
                style={{ top: `${snapGuideY}px` }}
                className="pointer-events-none absolute left-0 z-[999] h-[1.5px] w-full bg-pink-500/80"
              />
            )}
          </div>
        </div>
      </div>

      {/* Speaker Notes Drawer (Optional Toggle) */}
      {showNotes && (
        <div className="border-t border-slate-200 bg-white px-4 py-2.5">
          <div className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>สคริปต์พูดผู้บรรยาย (Speaker Notes — ส่งออกเข้าไฟล์ PowerPoint ด้วย)</span>
            <button
              onClick={() => setShowNotes(false)}
              className="text-slate-400 hover:text-slate-600"
            >
              ซ่อน
            </button>
          </div>
          <textarea
            rows={2}
            value={slide.notes || ""}
            onChange={(e) => updateSlideNotes(slide.id, e.target.value)}
            placeholder="จดประเด็นสำคัญหรือสคริปต์พูดสำหรับสไลด์หน้านี้..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
          />
        </div>
      )}

      {/* Bottom Canvas Status & Zoom Bar */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-t border-slate-200/80 bg-white px-3 text-xs text-slate-500 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            onClick={() => setShowNotes((v) => !v)}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 font-medium transition ${
              showNotes
                ? "bg-blue-50 text-blue-700"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <MessageSquareText className="h-3.5 w-3.5 shrink-0" />
            <span>Speaker Notes</span>
          </button>
          <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 lg:hidden">
            {slideIndex + 1} / {deck.slides.length}
          </span>
          <span className="hidden text-slate-300 xl:inline">|</span>
          <span className="hidden truncate xl:inline">
            ดับเบิลคลิกข้อความเพื่อแก้ไข • ลากเพื่อย้าย • ลูกศรขยับละเอียด • Del ลบ
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={() =>
              setZoomMode(Math.max(0.35, Number((scale - 0.1).toFixed(2))))
            }
            className="rounded p-1 hover:bg-slate-100"
            title="ซูมออก"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="w-11 text-center font-semibold tabular-nums text-slate-700">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={() =>
              setZoomMode(Math.min(1.3, Number((scale + 0.1).toFixed(2))))
            }
            className="rounded p-1 hover:bg-slate-100"
            title="ซูมเข้า"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setZoomMode("fit")}
            className={`ml-1 inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded px-2 py-0.5 font-medium ${
              zoomMode === "fit"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
            title="พอดีจอ"
          >
            <Maximize2 className="h-3 w-3" />
            <span>Fit</span>
          </button>
        </div>
      </div>
    </div>
  );
};
