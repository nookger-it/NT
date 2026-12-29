"use client";

import React, { useRef, useState } from "react";
import { useDeckStore } from "@/store/useDeckStore";
import { BUSINESS_FRAMEWORKS, buildSmartDemoDeck } from "@/lib/templates";
import { exportDeckToPptx } from "@/lib/exportPptx";
import { PresentationDeck } from "@/types/presentation";
import { BadgeBump } from "@/components/ui/MicroInteractions";
import {
  ChevronDown,
  Cloud,
  Coins,
  CopyCheck,
  Download,
  FileJson,
  FileSpreadsheet,
  FolderOpen,
  ImagePlus,
  KeyRound,
  LayoutTemplate,
  Loader2,
  Play,
  Printer,
  Puzzle,
  Redo2,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  Wand2,
} from "lucide-react";

interface TopToolbarProps {
  onOpenAIWizard: () => void;
  onOpenSkills: () => void;
  onOpenDocToDeck: () => void;
  onOpenRefPptx: () => void;
  onOpenAIImage: () => void;
  onOpenCloud: () => void;
  onOpenUsage: () => void;
  onOpenPresent: () => void;
  onOpenSettings: () => void;
  tabletInspectorOpen?: boolean;
  onToggleTabletInspector?: () => void;
  hasSelectedElement?: boolean;
  usageBadge?: { totalTokens: number; estimatedThb: number; exceeded: boolean };
}

type OpenMenu = "template" | "aiTools" | "export" | null;

export const TopToolbar: React.FC<TopToolbarProps> = ({
  onOpenAIWizard,
  onOpenSkills,
  onOpenDocToDeck,
  onOpenRefPptx,
  onOpenAIImage,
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
    undo,
    redo,
  } = useDeckStore();

  const activeSkillsCount = skills.filter((s) => s.enabled).length;

  const [exporting, setExporting] = useState(false);
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);

  const jsonInputRef = useRef<HTMLInputElement>(null);

  const toggleMenu = (menu: Exclude<OpenMenu, null>) => {
    setOpenMenu((prev) => (prev === menu ? null : menu));
  };

  const handleExportPptx = async () => {
    setOpenMenu(null);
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
    setOpenMenu(null);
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

  const handlePrintPdf = () => {
    setOpenMenu(null);
    setTimeout(() => window.print(), 120);
  };

  const providerLabel =
    aiSettings.provider === "demo"
      ? "Demo AI"
      : aiSettings.provider === "gemini"
        ? "Gemini Live"
        : "OpenAI Live";

  const formattedUsage = usageBadge
    ? `${
        usageBadge.totalTokens >= 1000
          ? `${(usageBadge.totalTokens / 1000).toFixed(1)}K`
          : usageBadge.totalTokens
      } tok • ฿${usageBadge.estimatedThb.toFixed(2)}`
    : "0 tok • ฿0.00";

  return (
    <header className="no-print pt-safe relative z-30 flex h-[54px] shrink-0 items-center justify-between gap-2 border-b border-slate-200/90 bg-white px-2.5 sm:px-3.5">
      {/* Left: Brand + Editable Title + Undo/Redo + Templates */}
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-xs">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="hidden leading-tight whitespace-nowrap lg:block">
            <div className="text-[13px] font-extrabold tracking-tight text-slate-900">
              BizDeck Studio
            </div>
            <div className="text-[10px] font-semibold text-blue-600">
              AI Business PPT
            </div>
          </div>
        </div>

        <div className="hidden h-5 w-px shrink-0 bg-slate-200 sm:block" />

        <input
          value={deck.title}
          onChange={(e) => setDeckTitle(e.target.value)}
          className="min-w-0 flex-1 max-w-[200px] truncate rounded-lg border border-transparent bg-transparent px-2 py-1 text-[13px] font-semibold text-slate-800 transition hover:border-slate-200 hover:bg-slate-50/80 focus:border-blue-500 focus:bg-white focus:outline-none sm:max-w-[220px] xl:max-w-[280px]"
          placeholder="ชื่อไฟล์นำเสนอ..."
          title={deck.title}
        />

        {/* Undo / Redo (sm+) */}
        <div className="hidden shrink-0 items-center gap-0.5 rounded-lg border border-slate-200/80 bg-slate-50/80 p-0.5 sm:inline-flex">
          <button
            onClick={undo}
            disabled={past.length === 0}
            className="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900 disabled:opacity-30"
            title="ย้อนกลับ (Ctrl+Z)"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={redo}
            disabled={future.length === 0}
            className="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900 disabled:opacity-30"
            title="ทำซ้ำ (Ctrl+Y)"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Business Framework Templates Dropdown (md+) */}
        <div className="relative hidden shrink-0 md:block">
          <button
            onClick={() => toggleMenu("template")}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              openMenu === "template"
                ? "border-blue-300 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-slate-50/80 text-slate-700 hover:bg-slate-100"
            }`}
            title="เลือกชุดสไลด์ธุรกิจ (4 รูปแบบหลัก)"
          >
            <LayoutTemplate className="h-3.5 w-3.5 shrink-0 text-blue-600" />
            <span className="hidden lg:inline">ชุดสไลด์ธุรกิจ</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          </button>

          {openMenu === "template" && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setOpenMenu(null)}
              />
              <div className="absolute left-0 top-10 z-50 w-80 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  เลือกเทมเพลตธุรกิจเริ่มต้น (4 รูปแบบหลัก)
                </div>
                {BUSINESS_FRAMEWORKS.map((fw) => (
                  <button
                    key={fw.id}
                    onClick={() => {
                      setOpenMenu(null);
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
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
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

      {/* Right: Clean Grouped Actions (Zero-Overlap Across All Breakpoints) */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {/* Primary AI Wizard CTA (md+) */}
        <button
          onClick={onOpenAIWizard}
          className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:from-blue-700 hover:to-indigo-700 md:inline-flex"
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span>สร้างด้วย AI</span>
        </button>

        {/* Unified AI Studio Tools & Status Menu (md+) */}
        <div className="relative hidden shrink-0 md:block">
          <button
            onClick={() => toggleMenu("aiTools")}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              openMenu === "aiTools"
                ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                : usageBadge?.exceeded
                  ? "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
            title="เครื่องมือ AI, ข้อมูลดิบ→สไลด์, โคลน .pptx, สกิล, เครดิต & ตั้งค่า"
          >
            <Wand2 className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
            <span className="hidden lg:inline">เครื่องมือ AI</span>
            <BadgeBump
              value={activeSkillsCount}
              className="rounded-full bg-violet-100 px-1.5 py-0.2 text-[10px] font-bold text-violet-700"
            />
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                usageBadge?.exceeded
                  ? "bg-rose-500"
                  : aiSettings.provider === "demo"
                    ? "bg-slate-300"
                    : "bg-emerald-500"
              }`}
            />
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          </button>

          {openMenu === "aiTools" && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setOpenMenu(null)}
              />
              <div className="absolute right-0 top-10 z-50 w-80 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl">
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  AI Workflows
                </div>

                <button
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenDocToDeck();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-teal-50/80"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                    <FileSpreadsheet className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-800">
                      ข้อมูลดิบ → สไลด์
                    </div>
                    <div className="truncate text-[11px] text-slate-500">
                      อัปโหลด Excel, PDF, Word, CSV หรือโน้ตประชุม
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenRefPptx();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-amber-50/80"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                    <CopyCheck className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-800">
                      โคลนสไตล์ / อัปเดตจาก .pptx
                    </div>
                    <div className="truncate text-[11px] text-slate-500">
                      ถอดโทนสีและโครงสร้างจากไฟล์ปีก่อน
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenAIImage();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-fuchsia-50/80"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-fuchsia-50 text-fuchsia-600">
                    <ImagePlus className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-800">
                      AI Image Studio
                    </div>
                    <div className="truncate text-[11px] text-slate-500">
                      สร้างภาพประกอบสไลด์ 16:9 ด้วย Gemini
                    </div>
                  </div>
                </button>

                <div className="my-1.5 border-t border-slate-100" />
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  สกิล, เครดิต & การเชื่อมต่อ
                </div>

                <button
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenSkills();
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition hover:bg-violet-50/80"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                      <Puzzle className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-xs font-bold text-slate-800">
                        คลังสกิล AI
                      </div>
                      <div className="text-[11px] text-slate-500">
                        จัดการ & นำเข้า SKILL.md
                      </div>
                    </div>
                  </div>
                  <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    {activeSkillsCount} เปิดใช้
                  </span>
                </button>

                <button
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenUsage();
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        usageBadge?.exceeded
                          ? "bg-rose-50 text-rose-600"
                          : "bg-emerald-50 text-emerald-600"
                      }`}
                    >
                      <Coins className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-xs font-bold text-slate-800">
                        Token & เครดิต AI
                      </div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {formattedUsage}
                      </div>
                    </div>
                  </div>
                  {usageBadge?.exceeded && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                      เกินวงเงิน
                    </span>
                  )}
                </button>

                <button
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenSettings();
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                      <KeyRound className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-xs font-bold text-slate-800">
                        ตั้งค่า AI Model / API Key
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Gemini / OpenAI / Demo
                      </div>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      aiSettings.provider === "demo"
                        ? "bg-slate-100 text-slate-600"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {providerLabel}
                  </span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Cloud Save & Share (md+) */}
        <button
          onClick={onOpenCloud}
          className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-sky-200 bg-sky-50/80 px-2.5 py-1.5 text-xs font-bold text-sky-700 transition hover:bg-sky-100 md:inline-flex"
          title="บันทึกโปรเจกต์ขึ้น Cloud และคัดลอกลิงก์แชร์"
        >
          <Cloud className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden xl:inline">Cloud</span>
        </button>

        {/* Tablet/iPad Inspector Drawer Toggle (768px - 1279px) */}
        {onToggleTabletInspector && (
          <button
            onClick={onToggleTabletInspector}
            className={`relative hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold transition md:inline-flex xl:hidden ${
              tabletInspectorOpen
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
            title="เปิด/ปิดแผงปรับแต่ง"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
            <span>ปรับแต่ง</span>
            {hasSelectedElement && !tabletInspectorOpen && (
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-blue-600 ring-2 ring-white" />
            )}
          </button>
        )}

        <div className="hidden h-5 w-px shrink-0 bg-slate-200 md:block" />

        {/* Present Mode */}
        <button
          onClick={onOpenPresent}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 sm:px-3"
          title="โหมดนำเสนอเต็มจอ"
        >
          <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
          <span className="hidden sm:inline">นำเสนอ</span>
        </button>

        {/* Export Dropdown */}
        <div className="relative shrink-0">
          <button
            onClick={() => toggleMenu("export")}
            disabled={exporting}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60 sm:px-3"
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>Export</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0" />
          </button>

          {openMenu === "export" && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setOpenMenu(null)}
              />
              <div className="absolute right-0 top-10 z-50 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                <button
                  onClick={handleExportPptx}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-emerald-50"
                >
                  <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600" />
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
                  <Printer className="h-4 w-4 shrink-0 text-blue-600" />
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
                  <FileJson className="h-4 w-4 shrink-0 text-slate-500" />
                  <span>บันทึกไฟล์โปรเจกต์ (.json)</span>
                </button>
                <button
                  onClick={() => {
                    setOpenMenu(null);
                    jsonInputRef.current?.click();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <FolderOpen className="h-4 w-4 shrink-0 text-slate-500" />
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
