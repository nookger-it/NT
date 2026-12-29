"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useDeckStore } from "@/store/useDeckStore";
import { TopToolbar } from "@/components/TopToolbar";
import { SlideSidebar } from "@/components/SlideSidebar";
import { SlideCanvas } from "@/components/SlideCanvas";
import { InspectorPanel } from "@/components/InspectorPanel";
import { AIGeneratorModal } from "@/components/AIGeneratorModal";
import { PresentModal } from "@/components/PresentModal";
import { SettingsModal } from "@/components/SettingsModal";
import { SkillsModal } from "@/components/SkillsModal";
import { DocToDeckModal } from "@/components/DocToDeckModal";
import { ReferencePptxModal } from "@/components/ReferencePptxModal";
import { UsageModal } from "@/components/UsageModal";
import { AIImageModal } from "@/components/AIImageModal";
import { IconPickerModal } from "@/components/IconPickerModal";
import { CloudDecksModal } from "@/components/CloudDecksModal";
import {
  MobileSheetFrame,
  MobileSheetId,
  MobileStudioNav,
} from "@/components/MobileStudioNav";
import { UndoToastBar } from "@/components/ui/UndoToastBar";
import { SlideElementView } from "@/components/SlideElementView";
import { BrandOverlay } from "@/components/BrandOverlay";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@/types/presentation";
import { UsageDashboardSummary } from "@/lib/usageTracker";
import { getFontOption } from "@/lib/fonts";
import { X } from "lucide-react";

export default function HomePage() {
  const { deck, selectedElementId, hydrate } = useDeckStore();
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [docToDeckOpen, setDocToDeckOpen] = useState(false);
  const [refPptxOpen, setRefPptxOpen] = useState(false);
  const [aiImageOpen, setAiImageOpen] = useState(false);
  const [iconsOpen, setIconsOpen] = useState(false);
  const [cloudOpen, setCloudOpen] = useState(false);
  const [usageOpen, setUsageOpen] = useState(false);
  const [presentOpen, setPresentOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Mobile (<768px) Bottom Sheet & Tablet (768-1279px) Inspector Drawer
  const [mobileSheet, setMobileSheet] = useState<MobileSheetId>(null);
  const [tabletInspectorOpen, setTabletInspectorOpen] = useState(false);

  const [usageBadge, setUsageBadge] = useState<{
    totalTokens: number;
    estimatedThb: number;
    exceeded: boolean;
  }>({ totalTokens: 0, estimatedThb: 0, exceeded: false });

  const refreshUsageBadge = useCallback(async () => {
    try {
      const res = await fetch("/api/usage", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as UsageDashboardSummary;
      setUsageBadge({
        totalTokens: data.allTime.totalTokens,
        estimatedThb: data.allTime.estimatedThb,
        exceeded: data.limitStatus.exceeded,
      });
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    hydrate();
    refreshUsageBadge();
  }, [hydrate, refreshUsageBadge]);

  useEffect(() => {
    refreshUsageBadge();
  }, [deck.updatedAt, refreshUsageBadge]);

  return (
    <>
      {/* Main Adaptive Studio Shell (Mobile / Tablet-iPad / PC) */}
      <div className="no-print flex h-[100dvh] w-screen flex-col overflow-hidden bg-slate-100">
        <TopToolbar
          onOpenAIWizard={() => setAiModalOpen(true)}
          onOpenSkills={() => setSkillsOpen(true)}
          onOpenDocToDeck={() => setDocToDeckOpen(true)}
          onOpenRefPptx={() => setRefPptxOpen(true)}
          onOpenAIImage={() => setAiImageOpen(true)}
          onOpenCloud={() => setCloudOpen(true)}
          onOpenUsage={() => setUsageOpen(true)}
          onOpenPresent={() => setPresentOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          tabletInspectorOpen={tabletInspectorOpen}
          onToggleTabletInspector={() => setTabletInspectorOpen((v) => !v)}
          hasSelectedElement={Boolean(selectedElementId)}
          usageBadge={usageBadge}
        />

        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {/* TABLET/iPad Compact Left Slide Rail (768px - 1279px) */}
          <SlideSidebar compact className="hidden md:flex xl:hidden" />

          {/* PC/Desktop Full Left Slide Sidebar (>= 1280px) */}
          <SlideSidebar className="hidden xl:flex" />

          {/* Center 16:9 Touch & Mouse Canvas (All 3 Devices) */}
          <SlideCanvas
            onOpenAIImage={() => setAiImageOpen(true)}
            onOpenIcons={() => setIconsOpen(true)}
          />

          {/* PC/Desktop Persistent Right Inspector (>= 1280px) */}
          <InspectorPanel className="hidden xl:flex" />

          {/* TABLET/iPad Slide-Over Right Inspector Drawer (768px - 1279px) */}
          {tabletInspectorOpen && (
            <div className="fixed inset-0 top-[54px] z-40 hidden justify-end bg-slate-900/30 backdrop-blur-[1px] md:flex xl:hidden">
              <div
                className="flex-1"
                onClick={() => setTabletInspectorOpen(false)}
              />
              <div className="relative flex h-full w-[330px] flex-col bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2">
                  <span className="text-xs font-extrabold text-slate-800">
                    แผงปรับแต่ง (Tablet / iPad)
                  </span>
                  <button
                    onClick={() => setTabletInspectorOpen(false)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <InspectorPanel className="!w-full flex-1 !border-l-0" />
              </div>
            </div>
          )}
        </div>

        {/* MOBILE (< 768px) Horizontal Slide Strip + Native Bottom Navigation Bar */}
        <MobileStudioNav
          activeSheet={mobileSheet}
          onChangeSheet={setMobileSheet}
          onOpenAIWizard={() => setAiModalOpen(true)}
          onOpenSkills={() => setSkillsOpen(true)}
          onOpenDocToDeck={() => setDocToDeckOpen(true)}
          onOpenRefPptx={() => setRefPptxOpen(true)}
          onOpenAIImage={() => setAiImageOpen(true)}
          onOpenIcons={() => setIconsOpen(true)}
          onOpenCloud={() => setCloudOpen(true)}
          onOpenUsage={() => setUsageOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        {/* MOBILE (< 768px) Slides Manager Bottom Sheet */}
        {mobileSheet === "slides" && (
          <MobileSheetFrame
            title={`จัดการหน้าสไลด์ทั้งหมด (${deck.slides.length} หน้า)`}
            onClose={() => setMobileSheet(null)}
          >
            <SlideSidebar
              className="!w-full !border-r-0"
              onSelectSlide={() => setMobileSheet(null)}
            />
          </MobileSheetFrame>
        )}

        {/* MOBILE (< 768px) Inspector Bottom Sheet */}
        {mobileSheet === "inspector" && (
          <MobileSheetFrame
            title="ปรับแต่งสไลด์ / ธีม / ตรวจ QA / AI ช่วย"
            onClose={() => setMobileSheet(null)}
          >
            <InspectorPanel className="!w-full !border-l-0" />
          </MobileSheetFrame>
        )}

        {/* Modals */}
        <AIGeneratorModal
          open={aiModalOpen}
          onClose={() => setAiModalOpen(false)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
        <SkillsModal open={skillsOpen} onClose={() => setSkillsOpen(false)} />
        <DocToDeckModal
          open={docToDeckOpen}
          onClose={() => setDocToDeckOpen(false)}
        />
        <ReferencePptxModal
          open={refPptxOpen}
          onClose={() => setRefPptxOpen(false)}
        />
        <AIImageModal
          open={aiImageOpen}
          onClose={() => setAiImageOpen(false)}
          onImageGenerated={refreshUsageBadge}
        />
        <IconPickerModal open={iconsOpen} onClose={() => setIconsOpen(false)} />
        <CloudDecksModal open={cloudOpen} onClose={() => setCloudOpen(false)} />
        <UsageModal
          open={usageOpen}
          onClose={() => setUsageOpen(false)}
          onUsageUpdated={(data) =>
            setUsageBadge({
              totalTokens: data.allTime.totalTokens,
              estimatedThb: data.allTime.estimatedThb,
              exceeded: data.limitStatus.exceeded,
            })
          }
        />
        <PresentModal
          open={presentOpen}
          onClose={() => setPresentOpen(false)}
        />
        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
        />
        <UndoToastBar />
      </div>

      {/* Print / Export PDF 16:9 View */}
      <div className="print-only">
        {deck.slides.map((slide, idx) => {
          const sorted = [...slide.elements].sort((a, b) => a.zIndex - b.zIndex);
          return (
            <div
              key={slide.id}
              className="print-slide-page"
              style={{
                width: `${CANVAS_WIDTH}px`,
                height: `${CANVAS_HEIGHT}px`,
                backgroundColor: slide.background,
                fontFamily: getFontOption(deck.fontFamily).cssFamily,
              }}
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
                slideIndex={idx}
                totalSlides={deck.slides.length}
              />
            </div>
          );
        })}
      </div>
    </>
  );
}
