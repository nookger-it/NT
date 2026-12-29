"use client";

import React, { useRef } from "react";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@/types/presentation";
import { useDeckStore } from "@/store/useDeckStore";
import { BUSINESS_FRAMEWORKS, buildSmartDemoDeck } from "@/lib/templates";
import { SlideElementView } from "./SlideElementView";
import {
  BarChart3,
  Circle,
  Cloud,
  Coins,
  CopyCheck,
  FileSpreadsheet,
  Gauge,
  Heading,
  Image as ImageIcon,
  ImagePlus,
  KeyRound,
  Layers,
  Plus,
  PlusCircle,
  Puzzle,
  Redo2,
  Shapes,
  SlidersHorizontal,
  Sparkles,
  Square,
  Table2,
  Type,
  Undo2,
  X,
} from "lucide-react";

export type MobileSheetId =
  | null
  | "slides"
  | "insert"
  | "ai"
  | "inspector"
  | "more";

interface MobileStudioNavProps {
  activeSheet: MobileSheetId;
  onChangeSheet: (sheet: MobileSheetId) => void;
  onOpenAIWizard: () => void;
  onOpenSkills: () => void;
  onOpenDocToDeck: () => void;
  onOpenRefPptx: () => void;
  onOpenAIImage: () => void;
  onOpenIcons: () => void;
  onOpenCloud: () => void;
  onOpenUsage: () => void;
  onOpenSettings: () => void;
}

const MINI_W = 84;
const MINI_SCALE = MINI_W / CANVAS_WIDTH;
const MINI_H = CANVAS_HEIGHT * MINI_SCALE;

export const MobileStudioNav: React.FC<MobileStudioNavProps> = ({
  activeSheet,
  onChangeSheet,
  onOpenAIWizard,
  onOpenSkills,
  onOpenDocToDeck,
  onOpenRefPptx,
  onOpenAIImage,
  onOpenIcons,
  onOpenCloud,
  onOpenUsage,
  onOpenSettings,
}) => {
  const {
    deck,
    activeSlideId,
    selectedElementId,
    past,
    future,
    setDeck,
    setActiveSlide,
    addSlide,
    addElement,
    undo,
    redo,
  } = useDeckStore();

  const imgInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        addElement("image", reader.result);
        onChangeSheet(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  return (
    <>
      {/* Mobile Horizontal Slide Strip (< 768px) */}
      <div className="no-print no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-slate-200 bg-white px-3 py-2 md:hidden">
        {deck.slides.map((slide, idx) => {
          const active = slide.id === activeSlideId;
          const sorted = [...slide.elements].sort((a, b) => a.zIndex - b.zIndex);
          return (
            <button
              key={slide.id}
              onClick={() => setActiveSlide(slide.id)}
              className={`relative shrink-0 overflow-hidden rounded-lg border-2 transition ${
                active
                  ? "border-blue-600 ring-2 ring-blue-600/20"
                  : "border-slate-200"
              }`}
              style={{ width: `${MINI_W}px`, height: `${MINI_H}px` }}
            >
              <div
                style={{
                  width: `${CANVAS_WIDTH}px`,
                  height: `${CANVAS_HEIGHT}px`,
                  transform: `scale(${MINI_SCALE})`,
                  transformOrigin: "top left",
                  backgroundColor: slide.background,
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
              <span
                className={`absolute bottom-1 left-1 rounded px-1 text-[9px] font-bold ${
                  active ? "bg-blue-600 text-white" : "bg-black/60 text-white"
                }`}
              >
                {idx + 1}
              </span>
            </button>
          );
        })}
        <button
          onClick={() => addSlide("executive-summary")}
          className="flex h-[47px] w-14 shrink-0 flex-col items-center justify-center rounded-lg border border-dashed border-blue-400 bg-blue-50/50 text-blue-600 active:scale-95"
        >
          <Plus className="h-4 w-4" />
          <span className="text-[9px] font-bold">เพิ่มหน้า</span>
        </button>
      </div>

      {/* Mobile Bottom Navigation Bar (< 768px) */}
      <nav className="no-print pb-safe grid shrink-0 grid-cols-5 border-t border-slate-200 bg-white pt-1.5 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] md:hidden">
        <button
          onClick={() =>
            onChangeSheet(activeSheet === "slides" ? null : "slides")
          }
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold ${
            activeSheet === "slides" ? "text-blue-600" : "text-slate-500"
          }`}
        >
          <Layers className="h-5 w-5" />
          <span>สไลด์ ({deck.slides.length})</span>
        </button>

        <button
          onClick={() =>
            onChangeSheet(activeSheet === "insert" ? null : "insert")
          }
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold ${
            activeSheet === "insert" ? "text-blue-600" : "text-slate-500"
          }`}
        >
          <PlusCircle className="h-5 w-5" />
          <span>เพิ่มวัตถุ</span>
        </button>

        <button
          onClick={() => onChangeSheet(activeSheet === "ai" ? null : "ai")}
          className="flex flex-col items-center justify-center gap-0.5 py-0.5 text-[10px] font-bold text-indigo-700"
        >
          <span className="flex h-8 w-11 items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
          </span>
          <span>AI Hub</span>
        </button>

        <button
          onClick={() =>
            onChangeSheet(activeSheet === "inspector" ? null : "inspector")
          }
          className={`relative flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold ${
            activeSheet === "inspector" ? "text-blue-600" : "text-slate-500"
          }`}
        >
          <SlidersHorizontal className="h-5 w-5" />
          <span>ปรับแต่ง</span>
          {selectedElementId && (
            <span className="absolute right-4 top-1 h-2 w-2 rounded-full bg-blue-600" />
          )}
        </button>

        <button
          onClick={() => onChangeSheet(activeSheet === "more" ? null : "more")}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold ${
            activeSheet === "more" ? "text-blue-600" : "text-slate-500"
          }`}
        >
          <Cloud className="h-5 w-5" />
          <span>Cloud/อื่นๆ</span>
        </button>
      </nav>

      {/* Mobile Insert Bottom Sheet */}
      {activeSheet === "insert" && (
        <MobileSheetFrame
          title="เพิ่มองค์ประกอบลงสไลด์"
          onClose={() => onChangeSheet(null)}
        >
          <div className="grid grid-cols-3 gap-2.5 p-4 text-xs">
            {[
              {
                label: "หัวข้อ",
                icon: Heading,
                color: "text-slate-800 bg-slate-100",
                action: () => {
                  addElement("heading");
                  onChangeSheet(null);
                },
              },
              {
                label: "ข้อความ",
                icon: Type,
                color: "text-slate-800 bg-slate-100",
                action: () => {
                  addElement("text");
                  onChangeSheet(null);
                },
              },
              {
                label: "การ์ด KPI",
                icon: Gauge,
                color: "text-emerald-700 bg-emerald-50",
                action: () => {
                  addElement("kpi");
                  onChangeSheet(null);
                },
              },
              {
                label: "กราฟธุรกิจ",
                icon: BarChart3,
                color: "text-blue-700 bg-blue-50",
                action: () => {
                  addElement("chart");
                  onChangeSheet(null);
                },
              },
              {
                label: "ตารางข้อมูล",
                icon: Table2,
                color: "text-indigo-700 bg-indigo-50",
                action: () => {
                  addElement("table");
                  onChangeSheet(null);
                },
              },
              {
                label: "36 ไอคอน",
                icon: Shapes,
                color: "text-sky-700 bg-sky-50",
                action: () => {
                  onChangeSheet(null);
                  onOpenIcons();
                },
              },
              {
                label: "AI สร้างภาพ",
                icon: ImagePlus,
                color: "text-fuchsia-700 bg-fuchsia-50",
                action: () => {
                  onChangeSheet(null);
                  onOpenAIImage();
                },
              },
              {
                label: "รูปจากเครื่อง",
                icon: ImageIcon,
                color: "text-amber-700 bg-amber-50",
                action: () => imgInputRef.current?.click(),
              },
              {
                label: "กล่อง/รูปทรง",
                icon: Square,
                color: "text-slate-700 bg-slate-100",
                action: () => {
                  addElement("rect");
                  onChangeSheet(null);
                },
              },
              {
                label: "วงกลม",
                icon: Circle,
                color: "text-slate-700 bg-slate-100",
                action: () => {
                  addElement("circle");
                  onChangeSheet(null);
                },
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={item.action}
                  className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 p-3 font-semibold text-slate-800 active:scale-95"
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
          <input
            ref={imgInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
        </MobileSheetFrame>
      )}

      {/* Mobile AI Hub Bottom Sheet */}
      {activeSheet === "ai" && (
        <MobileSheetFrame
          title="ศูนย์รวมเครื่องมือ AI ธุรกิจ"
          onClose={() => onChangeSheet(null)}
        >
          <div className="space-y-2.5 p-4 text-xs">
            {[
              {
                title: "สร้างสไลด์ธุรกิจทั้งชุดด้วย AI",
                desc: "Pitch Deck, Sales Proposal, QBR, Strategy แบบ Outline-First",
                icon: Sparkles,
                color: "from-blue-600 to-indigo-600 text-white",
                action: () => {
                  onChangeSheet(null);
                  onOpenAIWizard();
                },
              },
              {
                title: "ข้อมูลดิบ → สไลด์ (Excel / PDF / Word / โน้ต)",
                desc: "คำนวณ Pivot, Top 5, Pareto และสกัด Action Plan อัตโนมัติ",
                icon: FileSpreadsheet,
                color: "from-teal-600 to-emerald-600 text-white",
                action: () => {
                  onChangeSheet(null);
                  onOpenDocToDeck();
                },
              },
              {
                title: "โคลนสไตล์ & อัปเดตจากไฟล์ .pptx ปีก่อน",
                desc: "แกะโทนสี โครงสร้างหน้า นำเข้าแก้ทับ หรือรีเฟรชข้อมูลปีใหม่",
                icon: CopyCheck,
                color: "from-amber-500 to-orange-600 text-white",
                action: () => {
                  onChangeSheet(null);
                  onOpenRefPptx();
                },
              },
              {
                title: "AI Image Studio (สร้างภาพประกอบ 16:9)",
                desc: "สร้างภาพธุรกิจหรือพื้นหลังหน้าปกด้วย Gemini Image",
                icon: ImagePlus,
                color: "from-fuchsia-600 to-indigo-600 text-white",
                action: () => {
                  onChangeSheet(null);
                  onOpenAIImage();
                },
              },
              {
                title: "คลังสกิล AI (Skill Manager / GitHub SKILL.md)",
                desc: "เปิด-ปิดสกิล Consulting หรือนำเข้า SKILL.md จาก GitHub",
                icon: Puzzle,
                color: "from-violet-600 to-purple-600 text-white",
                action: () => {
                  onChangeSheet(null);
                  onOpenSkills();
                },
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.title}
                  onClick={item.action}
                  className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left active:bg-slate-50"
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-xs ${item.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900">{item.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {item.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </MobileSheetFrame>
      )}

      {/* Mobile More / Cloud / Undo-Redo Bottom Sheet */}
      {activeSheet === "more" && (
        <MobileSheetFrame
          title="Cloud, เครดิต AI & เครื่องมือ"
          onClose={() => onChangeSheet(null)}
        >
          <div className="space-y-3 p-4 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={past.length === 0}
                onClick={undo}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2.5 font-bold text-slate-700 disabled:opacity-40"
              >
                <Undo2 className="h-4 w-4" />
                <span>ย้อนกลับ (Undo)</span>
              </button>
              <button
                disabled={future.length === 0}
                onClick={redo}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2.5 font-bold text-slate-700 disabled:opacity-40"
              >
                <Redo2 className="h-4 w-4" />
                <span>ทำซ้ำ (Redo)</span>
              </button>
            </div>

            <button
              onClick={() => {
                onChangeSheet(null);
                onOpenCloud();
              }}
              className="flex w-full items-center gap-3 rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-left font-bold text-sky-900"
            >
              <Cloud className="h-5 w-5 text-sky-600" />
              <div>
                <div>โปรเจกต์ Cloud & แชร์ลิงก์ออนไลน์ (Supabase)</div>
                <div className="text-[11px] font-normal text-sky-700">
                  บันทึกสไลด์หลายชุดและสร้างลิงก์แชร์ให้ลูกค้าเปิดดู
                </div>
              </div>
            </button>

            <button
              onClick={() => {
                onChangeSheet(null);
                onOpenUsage();
              }}
              className="flex w-full items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-left font-bold text-emerald-900"
            >
              <Coins className="h-5 w-5 text-emerald-600" />
              <div>
                <div>Token & Credit Usage Tracker</div>
                <div className="text-[11px] font-normal text-emerald-700">
                  ดูยอดโทเคน ค่าใช้จ่ายประมาณการ และตั้งวงเงินล็อก
                </div>
              </div>
            </button>

            <button
              onClick={() => {
                onChangeSheet(null);
                onOpenSettings();
              }}
              className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left font-bold text-slate-800"
            >
              <KeyRound className="h-5 w-5 text-slate-600" />
              <div>
                <div>ตั้งค่า AI Model / API Key</div>
                <div className="text-[11px] font-normal text-slate-500">
                  สลับระหว่าง Gemini 3.5 Flash, 3.1 Pro, OpenAI หรือ Demo
                </div>
              </div>
            </button>

            <div className="pt-1">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                ชุดสไลด์ธุรกิจเริ่มต้น (4 รูปแบบ)
              </div>
              <div className="grid grid-cols-2 gap-2">
                {BUSINESS_FRAMEWORKS.map((fw) => (
                  <button
                    key={fw.id}
                    onClick={() => {
                      const nextDeck = buildSmartDemoDeck({
                        topic: fw.samplePromptsTh[0],
                        framework: fw.id,
                        themeId: fw.defaultThemeId,
                        language: "th",
                      });
                      setDeck(nextDeck, true);
                      onChangeSheet(null);
                    }}
                    className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-left active:bg-blue-50"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: fw.badgeColor }}
                      />
                      <span className="truncate text-xs font-bold text-slate-800">
                        {fw.nameTh}
                      </span>
                    </div>
                    <span className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-500">
                      {fw.tagline}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </MobileSheetFrame>
      )}
    </>
  );
};

export const MobileSheetFrame: React.FC<{
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ title, onClose, children }) => (
  <div className="no-print fixed inset-0 z-[55] flex flex-col justify-end bg-slate-900/50 backdrop-blur-[1px] md:hidden">
    <div className="flex-1" onClick={onClose} />
    <div className="pb-safe flex max-h-[82dvh] flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <span className="text-sm font-extrabold text-slate-900">{title}</span>
        <button
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </div>
  </div>
);
