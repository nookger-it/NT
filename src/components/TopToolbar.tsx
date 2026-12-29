"use client";

import React, { useRef, useState } from "react";
import { useDeckStore } from "@/store/useDeckStore";
import { BUSINESS_FRAMEWORKS, buildSmartDemoDeck } from "@/lib/templates";
import { exportDeckToPptx } from "@/lib/exportPptx";
import { PresentationDeck } from "@/types/presentation";
import { BadgeBump } from "@/components/ui/MicroInteractions";
import {
  BarChart3,
  ChevronDown,
  Circle,
  Cloud,
  Coins,
  CopyCheck,
  Download,
  FileJson,
  FileSpreadsheet,
  FolderOpen,
  Gauge,
  Heading,
  Image as ImageIcon,
  ImagePlus,
  KeyRound,
  LayoutTemplate,
  Loader2,
  Play,
  Printer,
  Puzzle,
  Redo2,
  Shapes,
  SlidersHorizontal,
  Sparkles,
  Square,
  Table2,
  Type,
  Undo2,
} from "lucide-react";

interface TopToolbarProps {
  onOpenAIWizard: () => void;
  onOpenSkills: () => void;
  onOpenDocToDeck: () => void;
  onOpenRefPptx: () => void;
  onOpenAIImage: () => void;
  onOpenIcons: () => void;
  onOpenCloud: () => void;
  onOpenUsage: () => void;
  onOpenPresent: () => void;
  onOpenSettings: () => void;
  tabletInspectorOpen?: boolean;
  onToggleTabletInspector?: () => void;
  hasSelectedElement?: boolean;
  usageBadge?: { totalTokens: number; estimatedThb: number; exceeded: boolean };
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  onOpenAIWizard,
  onOpenSkills,
  onOpenDocToDeck,
  onOpenRefPptx,
  onOpenAIImage,
  onOpenIcons,
  onOpenCloud,
  onOpenUsage,
  onOpenPresent,
  onOpenSettings,
  tabletInspectorOpen,
  onToggleTabletInspector,
  hasSelectedElement,
  usageBadge,
}) => {
  const {
    deck,
    past,
    future,
    aiSettings,
    skills,
    setDeck,
    setDeckTitle,
    addElement,
    undo,
    redo,
  } = useDeckStore();

  const activeSkillsCount = skills.filter((s) => s.enabled).length;

  const [exporting, setExporting] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showTemplateMenu, setShowTemplateMenu] = useState(false);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const handleExportPptx = async () => {
    setShowExportMenu(false);
    setExporting(true);
    try {
      await exportDeckToPptx(deck);
    } catch (err) {
      alert(
        `ไม่สามารถส่งออกไฟล์ PPTX ได้: ${
          err instanceof Error ? err.message : "Unknown error"
        }`
      );
    } finally {
      setExporting(false);
    }
  };

  const handleExportJson = () => {
    setShowExportMenu(false);
    const blob = new Blob([JSON.stringify(deck, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${deck.title.replace(/[\\/:*?"<>|]/g, "").slice(0, 50) || "bizdeck"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PresentationDeck;
        if (parsed?.slides?.length) {
          setDeck(parsed, true);
        } else {
          alert("ไฟล์ JSON ไม่ถูกต้อง");
        }
      } catch {
        alert("ไม่สามารถอ่านไฟล์ JSON ได้");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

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

  const handlePrintPdf = () => {
    setShowExportMenu(false);
    setTimeout(() => window.print(), 120);
  };

  return (
    <header className="no-print pt-safe relative z-30 flex h-14 shrink-0 items-center justify-between gap-1.5 border-b border-slate-200 bg-white px-2.5 sm:gap-2 sm:px-3">
      {/* Left: Brand + Title + Framework Switcher */}
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-700 to-indigo-600 text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="hidden leading-tight xl:block">
            <div className="text-sm font-extrabold tracking-tight text-slate-900">
              BizDeck Studio
            </div>
            <div className="text-[10px] font-semibold text-blue-600">
              AI Business PPT
            </div>
          </div>
        </div>

        <div className="h-6 w-px bg-slate-200" />

        <input
          value={deck.title}
          onChange={(e) => setDeckTitle(e.target.value)}
          className="w-36 truncate rounded-md border border-transparent px-2 py-1 text-sm font-semibold text-slate-800 hover:border-slate-200 focus:border-blue-500 focus:bg-slate-50 focus:outline-none sm:w-52"
          placeholder="ชื่อไฟล์นำเสนอ..."
        />

        {/* 4 Business Framework Quick Menu */}
        <div className="relative">
          <button
            onClick={() => {
              setShowTemplateMenu((v) => !v);
              setShowExportMenu(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <LayoutTemplate className="h-3.5 w-3.5 text-blue-600" />
            <span className="hidden md:inline">ชุดสไลด์ธุรกิจ</span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {showTemplateMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowTemplateMenu(false)}
              />
              <div className="absolute left-0 top-10 z-50 w-80 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  เลือกเทมเพลตธุรกิจเริ่มต้น (4 รูปแบบหลัก)
                </div>
                {BUSINESS_FRAMEWORKS.map((fw) => (
                  <button
                    key={fw.id}
                    onClick={() => {
                      setShowTemplateMenu(false);
                      const nextDeck = buildSmartDemoDeck({
                        topic: fw.samplePromptsTh[0],
                        framework: fw.id,
                        themeId: fw.defaultThemeId,
                        language: "th",
                      });
                      setDeck(nextDeck, true);
                    }}
                    className="flex w-full flex-col rounded-lg px-2.5 py-2 text-left transition hover:bg-blue-50"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: fw.badgeColor }}
                      />
                      <span className="text-xs font-bold text-slate-800">
                        {fw.nameTh}
                      </span>
                    </div>
                    <span className="mt-0.5 pl-4 text-[11px] leading-snug text-slate-500">
                      {fw.tagline}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Center: Undo/Redo + Canvas Insert Palette */}
      <div className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-slate-50/80 px-1.5 py-1 lg:flex">
        <button
          onClick={undo}
          disabled={past.length === 0}
          className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-30"
          title="ย้อนกลับ (Ctrl+Z)"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          onClick={redo}
          disabled={future.length === 0}
          className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-30"
          title="ทำซ้ำ (Ctrl+Y)"
        >
          <Redo2 className="h-4 w-4" />
        </button>

        <div className="mx-1 h-5 w-px bg-slate-200" />

        <button
          onClick={() => addElement("heading")}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-700 hover:bg-white hover:shadow-xs"
          title="เพิ่มหัวข้อ"
        >
          <Heading className="h-3.5 w-3.5" />
          <span>หัวข้อ</span>
        </button>
        <button
          onClick={() => addElement("text")}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-700 hover:bg-white hover:shadow-xs"
          title="เพิ่มข้อความ"
        >
          <Type className="h-3.5 w-3.5" />
          <span>ข้อความ</span>
        </button>
        <button
          onClick={() => addElement("rect")}
          className="rounded-lg p-1.5 text-slate-700 hover:bg-white hover:shadow-xs"
          title="เพิ่มกล่อง/การ์ด"
        >
          <Square className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => addElement("circle")}
          className="rounded-lg p-1.5 text-slate-700 hover:bg-white hover:shadow-xs"
          title="เพิ่มวงกลม"
        >
          <Circle className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => addElement("kpi")}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-700 hover:bg-white hover:shadow-xs"
          title="เพิ่มการ์ด KPI"
        >
          <Gauge className="h-3.5 w-3.5 text-emerald-600" />
          <span>KPI</span>
        </button>
        <button
          onClick={() => addElement("chart")}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-700 hover:bg-white hover:shadow-xs"
          title="เพิ่มกราฟธุรกิจ"
        >
          <BarChart3 className="h-3.5 w-3.5 text-blue-600" />
          <span>กราฟ</span>
        </button>
        <button
          onClick={() => addElement("table")}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-700 hover:bg-white hover:shadow-xs"
          title="เพิ่มตารางข้อมูล"
        >
          <Table2 className="h-3.5 w-3.5 text-indigo-600" />
          <span>ตาราง</span>
        </button>
        <button
          onClick={() => imageInputRef.current?.click()}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-700 hover:bg-white hover:shadow-xs"
          title="อัปโหลดรูปภาพ"
        >
          <ImageIcon className="h-3.5 w-3.5 text-amber-600" />
          <span>รูป</span>
        </button>
        <button
          onClick={onOpenIcons}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-700 hover:bg-white hover:shadow-xs"
          title="แทรกไอคอนธุรกิจ (36+ แบบ)"
        >
          <Shapes className="h-3.5 w-3.5 text-sky-600" />
          <span>ไอคอน</span>
        </button>
        <button
          onClick={onOpenAIImage}
          className="inline-flex items-center gap-1 rounded-lg bg-fuchsia-50 px-2 py-1 text-xs font-bold text-fuchsia-700 hover:bg-fuchsia-100"
          title="สร้างภาพประกอบสไลด์ด้วย Gemini AI"
        >
          <ImagePlus className="h-3.5 w-3.5" />
          <span>AI ภาพ</span>
        </button>

        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />
      </div>

      {/* Right: Adaptive Actions (Mobile = Compact Present+Export | Tablet = +AI+Cloud+Inspector Toggle | PC = All) */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={onOpenSkills}
          className="hidden items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-xs font-bold text-violet-700 transition hover:bg-violet-100 md:inline-flex"
          title="คลังสกิล AI (นำเข้า SKILL.md จาก GitHub)"
        >
          <Puzzle className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">สกิล</span>
          <BadgeBump
            value={activeSkillsCount}
            className="rounded-full bg-violet-600 px-1.5 py-0.2 text-[10px] text-white"
          />
        </button>

        <button
          onClick={onOpenDocToDeck}
          className="hidden items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-bold text-teal-700 transition hover:bg-teal-100 md:inline-flex"
          title="อัปโหลด Excel / PDF / Word / CSV / บันทึกประชุม แปลงเป็นสไลด์"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          <span className="hidden 2xl:inline">ข้อมูลดิบ→สไลด์</span>
        </button>

        <button
          onClick={onOpenRefPptx}
          className="hidden items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 md:inline-flex"
          title="โคลนสไตล์ / นำเข้า / อัปเดตจากไฟล์ .pptx ปีก่อนหรือของรุ่นพี่"
        >
          <CopyCheck className="h-3.5 w-3.5 text-amber-600" />
          <span className="hidden 2xl:inline">โคลน .pptx</span>
        </button>

        <button
          onClick={onOpenAIWizard}
          className="hidden items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:from-blue-700 hover:to-indigo-700 md:inline-flex"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>สร้างด้วย AI</span>
        </button>

        <button
          onClick={onOpenCloud}
          className="hidden items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-bold text-sky-700 transition hover:bg-sky-100 md:inline-flex"
          title="บันทึกโปรเจกต์ขึ้น Supabase Cloud และคัดลอกลิงก์แชร์"
        >
          <Cloud className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Cloud</span>
        </button>

        <button
          onClick={onOpenUsage}
          className={`hidden items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-bold transition md:inline-flex ${
            usageBadge?.exceeded
              ? "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100"
              : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
          }`}
          title="ดูยอด Token & เครดิตที่ใช้ไป + ตั้งวงเงิน"
        >
          <Coins className="h-3.5 w-3.5 text-emerald-600" />
          <span className="hidden 2xl:inline font-mono text-[11px]">
            {usageBadge
              ? `${
                  usageBadge.totalTokens >= 1000
                    ? `${(usageBadge.totalTokens / 1000).toFixed(1)}K`
                    : usageBadge.totalTokens
                } tok • ฿${usageBadge.estimatedThb.toFixed(2)}`
              : "0 tok"}
          </span>
        </button>

        <button
          onClick={onOpenSettings}
          className={`hidden items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold md:inline-flex ${
            aiSettings.provider === "demo"
              ? "border-slate-200 text-slate-700 hover:bg-slate-50"
              : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
          }`}
          title="ตั้งค่า AI API Key (Gemini / OpenAI)"
        >
          <KeyRound className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">
            {aiSettings.provider === "demo"
              ? "Demo AI"
              : aiSettings.provider === "gemini"
                ? "Gemini Live"
                : "OpenAI Live"}
          </span>
        </button>

        {/* Tablet/iPad Inspector Drawer Toggle (visible 768px - 1279px) */}
        {onToggleTabletInspector && (
          <button
            onClick={onToggleTabletInspector}
            className={`relative hidden items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition md:inline-flex xl:hidden ${
              tabletInspectorOpen
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
            title="เปิด/ปิดแผงปรับแต่ง (Tablet/iPad)"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>ปรับแต่ง</span>
            {hasSelectedElement && !tabletInspectorOpen && (
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-blue-600 ring-2 ring-white" />
            )}
          </button>
        )}

        <button
          onClick={onOpenPresent}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span className="hidden sm:inline">นำเสนอ</span>
        </button>

        {/* Export Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowExportMenu((v) => !v);
              setShowTemplateMenu(false);
            }}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600 bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span>Export</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          {showExportMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowExportMenu(false)}
              />
              <div className="absolute right-0 top-10 z-50 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                <button
                  onClick={handleExportPptx}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-emerald-50"
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                  <div>
                    <div>ดาวน์โหลด PowerPoint (.pptx)</div>
                    <div className="text-[11px] font-normal text-slate-500">
                      แก้ไขข้อความ กราฟ ตารางต่อได้จริง
                    </div>
                  </div>
                </button>
                <button
                  onClick={handlePrintPdf}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-blue-50"
                >
                  <Printer className="h-4 w-4 text-blue-600" />
                  <div>
                    <div>บันทึกเป็น PDF / พิมพ์</div>
                    <div className="text-[11px] font-normal text-slate-500">
                      จัดหน้า 16:9 เต็มแผ่นอัตโนมัติ
                    </div>
                  </div>
                </button>
                <div className="my-1 border-t border-slate-100" />
                <button
                  onClick={handleExportJson}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <FileJson className="h-4 w-4 text-slate-500" />
                  <span>บันทึกไฟล์โปรเจกต์ (.json)</span>
                </button>
                <button
                  onClick={() => {
                    setShowExportMenu(false);
                    jsonInputRef.current?.click();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <FolderOpen className="h-4 w-4 text-slate-500" />
                  <span>เปิดไฟล์โปรเจกต์ (.json)</span>
                </button>
              </div>
            </>
          )}
          <input
            ref={jsonInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJson}
            className="hidden"
          />
        </div>
      </div>
    </header>
  );
};
