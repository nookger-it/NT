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
import { SlideElementView } from "@/components/SlideElementView";
import { BrandOverlay } from "@/components/BrandOverlay";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@/types/presentation";
import { UsageDashboardSummary } from "@/lib/usageTracker";
import { getFontOption } from "@/lib/fonts";

export default function HomePage() {
  const { deck, hydrate } = useDeckStore();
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

  // Refresh live token pill whenever deck is updated by AI
  useEffect(() => {
    refreshUsageBadge();
  }, [deck.updatedAt, refreshUsageBadge]);

  return (
    <>
      {/* Main Studio App */}
      <div className="no-print flex h-screen w-screen flex-col overflow-hidden bg-slate-100">
        <TopToolbar
          onOpenAIWizard={() => setAiModalOpen(true)}
          onOpenSkills={() => setSkillsOpen(true)}
          onOpenDocToDeck={() => setDocToDeckOpen(true)}
          onOpenRefPptx={() => setRefPptxOpen(true)}
          onOpenAIImage={() => setAiImageOpen(true)}
          onOpenIcons={() => setIconsOpen(true)}
          onOpenCloud={() => setCloudOpen(true)}
          onOpenUsage={() => setUsageOpen(true)}
          onOpenPresent={() => setPresentOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          usageBadge={usageBadge}
        />

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <SlideSidebar />
          <SlideCanvas />
          <InspectorPanel />
        </div>

        <AIGeneratorModal
          open={aiModalOpen}
          onClose={() => setAiModalOpen(false)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
        <SkillsModal
          open={skillsOpen}
          onClose={() => setSkillsOpen(false)}
        />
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
        <IconPickerModal
          open={iconsOpen}
          onClose={() => setIconsOpen(false)}
        />
        <CloudDecksModal
          open={cloudOpen}
          onClose={() => setCloudOpen(false)}
        />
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
