"use client";

import React, { useState } from "react";
import { useDeckStore } from "@/store/useDeckStore";
import { BUSINESS_FRAMEWORKS } from "@/lib/templates";
import { DECK_THEMES } from "@/lib/themes";
import { LAYOUT_LIBRARY, uid } from "@/lib/slideBuilder";
import { compileActiveSkillsPrompt } from "@/lib/skills";
import {
  FrameworkId,
  LayoutTemplateId,
  OutlineSlideDraft,
} from "@/types/presentation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

interface AIGeneratorModalProps {
  open: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
}

export const AIGeneratorModal: React.FC<AIGeneratorModalProps> = ({
  open,
  onClose,
  onOpenSettings,
}) => {
  const { aiSettings, skills, setDeck } = useDeckStore();
  const activeSkillsCount = skills.filter((s) => s.enabled).length;

  const [step, setStep] = useState<1 | 2>(1);
  const [framework, setFramework] = useState<FrameworkId>("pitch-deck");
  const [topic, setTopic] = useState("");
  const [context, setContext] = useState("");
  const [language, setLanguage] = useState<"th" | "en">("th");
  const [slideCount, setSlideCount] = useState(6);
  const [themeId, setThemeId] = useState("midnight-pitch");

  const [outline, setOutline] = useState<OutlineSlideDraft[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const activeFramework = BUSINESS_FRAMEWORKS.find((f) => f.id === framework)!;

  const handleSelectFramework = (fwId: FrameworkId) => {
    setFramework(fwId);
    const meta = BUSINESS_FRAMEWORKS.find((f) => f.id === fwId);
    if (meta) {
      setThemeId(meta.defaultThemeId);
      setSlideCount(meta.recommendedSlides);
    }
  };

  const handleGenerateOutline = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "outline",
          topic: topic.trim() || activeFramework.samplePromptsTh[0],
          context,
          framework,
          themeId,
          language,
          slideCount,
          provider: aiSettings.provider,
          apiKey: aiSettings.apiKey,
          model: aiSettings.model,
          activeSkillsPrompt: compileActiveSkillsPrompt(skills),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ไม่สามารถสร้างโครงเรื่องได้");
      setOutline(data.outline || []);
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateDeck = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "deck",
          topic: topic.trim() || activeFramework.samplePromptsTh[0],
          context,
          framework,
          themeId,
          language,
          outline,
          provider: aiSettings.provider,
          apiKey: aiSettings.apiKey,
          model: aiSettings.model,
          activeSkillsPrompt: compileActiveSkillsPrompt(skills),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ไม่สามารถสร้างสไลด์ได้");
      if (data.deck) {
        setDeck(data.deck, true);
        setStep(1);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  };

  const updateOutlineSlide = (
    id: string,
    patch: Partial<OutlineSlideDraft>
  ) => {
    setOutline((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                สร้างงานนำเสนอธุรกิจด้วย AI (Outline-First)
              </h2>
              <p className="text-xs text-slate-500">
                ขั้นตอนที่ {step} จาก 2:{" "}
                {step === 1
                  ? "เลือกรูปแบบธุรกิจ ใส่หัวข้อ และเลือกธีม"
                  : "ตรวจสอบและปรับแก้โครงสไลด์ก่อนสร้างจริง"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <KeyRound className="h-3.5 w-3.5 text-blue-600" />
              <span>
                {aiSettings.provider === "demo"
                  ? "โหมด Demo (พร้อมใช้ทันที)"
                  : `ใช้ ${aiSettings.provider.toUpperCase()}`}
              </span>
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {step === 1 ? (
            <div className="space-y-5">
              {/* 4 Business Frameworks */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  1. เลือกรูปแบบงานนำเสนอทางธุรกิจ (Business Framework)
                </label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {BUSINESS_FRAMEWORKS.map((fw) => {
                    const active = fw.id === framework;
                    return (
                      <button
                        key={fw.id}
                        onClick={() => handleSelectFramework(fw.id)}
                        className={`flex flex-col rounded-xl border p-3.5 text-left transition ${
                          active
                            ? "border-blue-600 bg-blue-50/50 ring-2 ring-blue-600/20"
                            : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: fw.badgeColor }}
                            />
                            <span className="text-sm font-bold text-slate-900">
                              {fw.nameTh}
                            </span>
                          </div>
                          {active && (
                            <CheckCircle2 className="h-4 w-4 text-blue-600" />
                          )}
                        </div>
                        <p className="mt-1 pl-4 text-xs leading-relaxed text-slate-500">
                          {fw.tagline}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Topic & Brief */}
              <div className="space-y-3">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    2. หัวข้อหรือชื่อโปรเจกต์ธุรกิจของคุณ
                  </label>
                  <input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder={`เช่น ${activeFramework.samplePromptsTh[0]}`}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                  />
                  {/* Quick Sample Pills */}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {activeFramework.samplePromptsTh.map((sample, i) => (
                      <button
                        key={i}
                        onClick={() => setTopic(sample)}
                        className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                      >
                        + {sample}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    ข้อมูลประกอบเพิ่มเติม (ตัวเลข เป้าหมาย กลุ่มลูกค้า — ไม่บังคับ)
                  </label>
                  <textarea
                    rows={2}
                    value={context}
                    onChange={(e) => setContext(e.target.value)}
                    placeholder="เช่น เป้ายอดขายปี 2027 อยู่ที่ 150 ล้านบาท เน้นกลุ่มลูกค้าองค์กร B2B และลดต้นทุนปฏิบัติการ 20%"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              {/* Options: Language, Slide Count, Theme */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    ภาษาของสไลด์
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => setLanguage("th")}
                      className={`rounded-lg border py-2 text-xs font-bold ${
                        language === "th"
                          ? "border-blue-600 bg-blue-50 text-blue-700"
                          : "border-slate-200 text-slate-600"
                      }`}
                    >
                      ภาษาไทย
                    </button>
                    <button
                      onClick={() => setLanguage("en")}
                      className={`rounded-lg border py-2 text-xs font-bold ${
                        language === "en"
                          ? "border-blue-600 bg-blue-50 text-blue-700"
                          : "border-slate-200 text-slate-600"
                      }`}
                    >
                      English
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    จำนวนสไลด์ ({slideCount} หน้า)
                  </label>
                  <input
                    type="range"
                    min={4}
                    max={10}
                    value={slideCount}
                    onChange={(e) => setSlideCount(Number(e.target.value))}
                    className="mt-2 w-full accent-blue-600"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    ธีมสีธุรกิจ
                  </label>
                  <select
                    value={themeId}
                    onChange={(e) => setThemeId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-semibold text-slate-800"
                  >
                    {DECK_THEMES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nameTh} ({t.name})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ) : (
            /* STEP 2: OUTLINE EDITOR */
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">
                  ปรับแก้หัวข้อ เลือก Layout ของแต่ละสไลด์ หรือเพิ่ม/ลบหน้าได้ตามต้องการ
                </span>
                <button
                  onClick={() =>
                    setOutline((prev) => [
                      ...prev,
                      {
                        id: uid("out"),
                        title: language === "th" ? "ประเด็นวิเคราะห์เพิ่มเติม" : "Additional Analysis",
                        layout: "executive-summary",
                        keyPoints: [
                          language === "th" ? "ประเด็นสำคัญที่ต้องการนำเสนอ" : "Core takeaway",
                        ],
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 hover:bg-blue-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>เพิ่มสไลด์</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {outline.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3 sm:flex-row sm:items-start"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-900 text-xs font-bold text-white">
                      {idx + 1}
                    </span>

                    <div className="flex-1 space-y-1.5">
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          value={item.title}
                          onChange={(e) =>
                            updateOutlineSlide(item.id, { title: e.target.value })
                          }
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900"
                        />
                        <select
                          value={item.layout}
                          onChange={(e) =>
                            updateOutlineSlide(item.id, {
                              layout: e.target.value as LayoutTemplateId,
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-blue-700"
                        >
                          {LAYOUT_LIBRARY.filter((l) => l.id !== "blank").map(
                            (l) => (
                              <option key={l.id} value={l.id}>
                                {l.nameTh}
                              </option>
                            )
                          )}
                        </select>
                      </div>
                      <input
                        value={item.keyPoints.join(" | ")}
                        onChange={(e) =>
                          updateOutlineSlide(item.id, {
                            keyPoints: e.target.value
                              .split("|")
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        placeholder="ประเด็นสำคัญ (คั่นด้วย |)"
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-600"
                      />
                    </div>

                    <button
                      onClick={() =>
                        setOutline((prev) =>
                          prev.length > 1
                            ? prev.filter((s) => s.id !== item.id)
                            : prev
                        )
                      }
                      className="self-end rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-500 sm:self-start"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          {step === 2 ? (
            <button
              onClick={() => setStep(1)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>ย้อนกลับ</span>
            </button>
          ) : (
            <span className="text-xs text-slate-500">
              {aiSettings.provider === "demo"
                ? `โหมด Demo พร้อมใช้ทันที • เปิดใช้งาน ${activeSkillsCount} สกิล`
                : `ใช้ ${aiSettings.provider.toUpperCase()} (${aiSettings.model}) • เปิดใช้งาน ${activeSkillsCount} สกิล`}
            </span>
          )}

          {step === 1 ? (
            <button
              onClick={handleGenerateOutline}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" />
              )}
              <span>สร้างโครงเรื่อง (Outline)</span>
            </button>
          ) : (
            <button
              onClick={handleGenerateDeck}
              disabled={loading || outline.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>สร้างสไลด์ทั้งหมด ({outline.length} หน้า)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
