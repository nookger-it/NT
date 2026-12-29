"use client";

import React, { useMemo, useState } from "react";
import { useDeckStore } from "@/store/useDeckStore";
import { DECK_THEMES } from "@/lib/themes";
import { LAYOUT_LIBRARY } from "@/lib/slideBuilder";
import { compileActiveSkillsPrompt } from "@/lib/skills";
import { auditPresentationDeck } from "@/lib/slideAuditor";
import { DECK_FONTS } from "@/lib/fonts";
import { BUSINESS_ICONS } from "@/lib/businessIcons";
import {
  ChartElement,
  DeckFontId,
  IconElement,
  ImageElement,
  KpiElement,
  LayoutTemplateId,
  ShapeElement,
  TableElement,
  TextElement,
} from "@/types/presentation";
import {
  AlertTriangle,
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownToLine,
  ArrowUpToLine,
  Building2,
  CheckCircle2,
  Copy,
  LayoutGrid,
  Loader2,
  Palette,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from "lucide-react";

type TabId = "props" | "layouts" | "themes" | "qa" | "copilot";

interface InspectorPanelProps {
  className?: string;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  className = "",
}) => {
  const {
    deck,
    activeSlideId,
    selectedElementId,
    aiSettings,
    skills,
    brandKit,
    setActiveSlide,
    selectElement,
    updateElement,
    deleteElement,
    duplicateElement,
    reorderElement,
    updateSlideBackground,
    applyLayoutToActiveSlide,
    addSlide,
    applyTheme,
    setDeckFont,
    updateBrandKit,
    applyBrandColorsToDeck,
    runAutoFix,
  } = useDeckStore();

  const [tab, setTab] = useState<TabId>("props");
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotPrompt, setCopilotPrompt] = useState("");
  const [copilotLayout, setCopilotLayout] =
    useState<LayoutTemplateId>("kpi-bento");
  const [copilotMsg, setCopilotMsg] = useState<string | null>(null);

  const slide = deck.slides.find((s) => s.id === activeSlideId) ?? deck.slides[0];
  const selected = slide?.elements.find((e) => e.id === selectedElementId) ?? null;

  const auditReport = useMemo(() => auditPresentationDeck(deck), [deck]);
  const fixableCount = auditReport.issues.filter((i) => i.autoFixable).length;
  const activeSkillsCount = skills.filter((s) => s.enabled).length;

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateBrandKit({ logoDataUrl: reader.result, enabled: true });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleRewrite = async (
    tone: "executive" | "concise" | "persuasive" | "translate-en" | "translate-th"
  ) => {
    if (!selected || selected.type !== "text") return;
    setCopilotLoading(true);
    setCopilotMsg(null);
    try {
      const res = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "rewrite",
          text: selected.text,
          tone,
          provider: aiSettings.provider,
          apiKey: aiSettings.apiKey,
          model: aiSettings.model,
          activeSkillsPrompt: compileActiveSkillsPrompt(skills),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Copilot error");
      if (data.rewritten) {
        updateElement(selected.id, { text: data.rewritten }, true);
        setCopilotMsg(
          data.usedProvider === "demo"
            ? "ปรับข้อความแล้ว (โหมด Demo — ใส่ API Key เพื่อใช้ AI จริง)"
            : `ปรับข้อความสำเร็จด้วย ${data.usedProvider}`
        );
      }
    } catch (err) {
      setCopilotMsg(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setCopilotLoading(false);
    }
  };

  const handleGenerateSingleSlide = async () => {
    if (!copilotPrompt.trim()) return;
    setCopilotLoading(true);
    setCopilotMsg(null);
    try {
      const res = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "new-slide",
          prompt: copilotPrompt,
          layout: copilotLayout,
          themeId: deck.themeId,
          language: deck.language,
          provider: aiSettings.provider,
          apiKey: aiSettings.apiKey,
          model: aiSettings.model,
          activeSkillsPrompt: compileActiveSkillsPrompt(skills),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      if (data.slide) {
        addSlide(copilotLayout, data.slide);
        setCopilotPrompt("");
        setCopilotMsg("เพิ่มสไลด์ใหม่เรียบร้อยแล้ว!");
      }
    } catch (err) {
      setCopilotMsg(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setCopilotLoading(false);
    }
  };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>, el: ImageElement) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateElement(el.id, { src: reader.result }, true);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  return (
    <aside
      className={`no-print flex w-[310px] shrink-0 flex-col border-l border-slate-200 bg-white ${className}`}
    >
      {/* Tabs */}
      <div className="grid grid-cols-5 border-b border-slate-200 bg-slate-50/70 p-1">
        {(
          [
            { id: "props", label: "ปรับแต่ง", icon: SlidersHorizontal },
            { id: "layouts", label: "เลย์เอาต์", icon: LayoutGrid },
            { id: "themes", label: "ธีม/แบรนด์", icon: Palette },
            { id: "qa", label: "ตรวจ QA", icon: ShieldCheck },
            { id: "copilot", label: "AI ช่วย", icon: Sparkles },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold transition ${
                active
                  ? "bg-white text-blue-700 shadow-xs ring-1 ring-slate-200"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
              {t.id === "qa" && auditReport.issues.length > 0 && (
                <span className="absolute right-1 top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-white">
                  {auditReport.issues.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3.5 text-xs">
        {tab === "props" && (
          <div className="space-y-4">
            {!selected ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="font-bold text-slate-800">ตั้งค่าหน้าสไลด์ปัจจุบัน</div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    คลิกเลือกวัตถุบนสไลด์เพื่อแก้ไขข้อความ สี กราฟ ตาราง หรือปรับพื้นหลังด้านล่าง
                  </div>
                </div>

                {slide && (
                  <div className="space-y-2.5">
                    <label className="block font-semibold text-slate-700">
                      สีพื้นหลังสไลด์ (Background)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={slide.background}
                        onChange={(e) =>
                          updateSlideBackground(slide.id, e.target.value)
                        }
                        className="h-9 w-12 cursor-pointer rounded border border-slate-200"
                      />
                      <input
                        value={slide.background}
                        onChange={(e) =>
                          updateSlideBackground(slide.id, e.target.value)
                        }
                        className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-700"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="font-semibold text-slate-700">สรุปโครงสร้าง</div>
                  <div className="rounded-lg border border-slate-200 p-2.5 text-[11px] text-slate-600">
                    <div>Layout: <span className="font-bold text-slate-800">{slide?.layout}</span></div>
                    <div className="mt-1">จำนวนองค์ประกอบ: <span className="font-bold text-slate-800">{slide?.elements.length ?? 0} ชิ้น</span></div>
                    <div className="mt-1">ขนาด Canvas: <span className="font-bold text-slate-800">1280 × 720 (16:9 Wide)</span></div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Element Header + Quick Actions */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold uppercase text-blue-700">
                    {selected.type}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => reorderElement(selected.id, "front")}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100"
                      title="ย้ายมาด้านหน้าสุด"
                    >
                      <ArrowUpToLine className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => reorderElement(selected.id, "back")}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100"
                      title="ย้ายไปด้านหลังสุด"
                    >
                      <ArrowDownToLine className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => duplicateElement(selected.id)}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100"
                      title="ทำสำเนา (Ctrl+D)"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => deleteElement(selected.id)}
                      className="rounded p-1.5 text-rose-500 hover:bg-rose-50"
                      title="ลบ (Del)"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Position & Size */}
                <div className="grid grid-cols-4 gap-1.5">
                  {(["x", "y", "w", "h"] as const).map((axis) => (
                    <div key={axis}>
                      <label className="mb-0.5 block text-[10px] font-bold uppercase text-slate-400">
                        {axis}
                      </label>
                      <input
                        type="number"
                        value={Math.round(selected[axis])}
                        onChange={(e) =>
                          updateElement(
                            selected.id,
                            { [axis]: Number(e.target.value) || 0 },
                            false
                          )
                        }
                        className="w-full rounded-md border border-slate-200 px-1.5 py-1 font-mono text-[11px] text-slate-700"
                      />
                    </div>
                  ))}
                </div>

                {/* TEXT INSPECTOR */}
                {selected.type === "text" && (
                  <TextInspector
                    el={selected}
                    onChange={(p) => updateElement(selected.id, p, true)}
                  />
                )}

                {/* SHAPE INSPECTOR */}
                {selected.type === "shape" && (
                  <ShapeInspector
                    el={selected}
                    onChange={(p) => updateElement(selected.id, p, true)}
                  />
                )}

                {/* KPI INSPECTOR */}
                {selected.type === "kpi" && (
                  <KpiInspector
                    el={selected}
                    onChange={(p) => updateElement(selected.id, p, true)}
                  />
                )}

                {/* CHART INSPECTOR */}
                {selected.type === "chart" && (
                  <ChartInspector
                    el={selected}
                    onChange={(p) => updateElement(selected.id, p, true)}
                  />
                )}

                {/* TABLE INSPECTOR */}
                {selected.type === "table" && (
                  <TableInspector
                    el={selected}
                    onChange={(p) => updateElement(selected.id, p, true)}
                  />
                )}

                {/* IMAGE INSPECTOR */}
                {selected.type === "image" && (
                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        อัปโหลดรูปภาพใหม่
                      </label>
                      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 py-2.5 font-semibold text-slate-700 hover:bg-slate-100">
                        <Upload className="h-3.5 w-3.5" />
                        <span>เลือกไฟล์จากเครื่อง</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageFile(e, selected)}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        หรือวาง URL รูปภาพ
                      </label>
                      <input
                        value={selected.src.startsWith("data:") ? "" : selected.src}
                        onChange={(e) =>
                          updateElement(selected.id, { src: e.target.value }, true)
                        }
                        placeholder="https://..."
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block font-semibold text-slate-700">
                          การวางภาพ
                        </label>
                        <select
                          value={selected.fit}
                          onChange={(e) =>
                            updateElement(
                              selected.id,
                              { fit: e.target.value as "cover" | "contain" },
                              true
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5"
                        >
                          <option value="cover">เติมเต็มกรอบ (Cover)</option>
                          <option value="contain">แสดงครบทั้งรูป (Contain)</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-slate-700">
                          ขอบมน (px)
                        </label>
                        <input
                          type="number"
                          value={selected.borderRadius ?? 12}
                          onChange={(e) =>
                            updateElement(
                              selected.id,
                              { borderRadius: Number(e.target.value) || 0 },
                              true
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        ความทึบแสงภาพ ({Math.round((selected.opacity ?? 1) * 100)}%)
                      </label>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={selected.opacity ?? 1}
                        onChange={(e) =>
                          updateElement(
                            selected.id,
                            { opacity: Number(e.target.value) },
                            false
                          )
                        }
                        className="w-full"
                      />
                    </div>
                  </div>
                )}

                {/* ICON INSPECTOR */}
                {selected.type === "icon" && (
                  <IconInspector
                    el={selected}
                    onChange={(p) => updateElement(selected.id, p, true)}
                  />
                )}
              </div>
            )}
          </div>
        )}

        {/* LAYOUTS TAB */}
        {tab === "layouts" && (
          <div className="space-y-2.5">
            <div className="text-[11px] text-slate-500">
              เลือกเลย์เอาต์สไลด์ธุรกิจสำเร็จรูป เพื่อเพิ่มเป็นหน้าใหม่หรือเปลี่ยนโครงสร้างหน้าปัจจุบัน
            </div>
            {LAYOUT_LIBRARY.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 p-2.5 transition hover:border-blue-300 hover:bg-blue-50/30"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-800">{item.nameTh}</div>
                    <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                      {item.description}
                    </div>
                  </div>
                </div>
                <div className="mt-2 flex gap-1.5">
                  <button
                    onClick={() => addSlide(item.id)}
                    className="flex-1 rounded-md bg-blue-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-blue-700"
                  >
                    + เพิ่มเป็นหน้าใหม่
                  </button>
                  <button
                    onClick={() => applyLayoutToActiveSlide(item.id)}
                    className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    ใช้กับหน้านี้
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* THEMES & BRAND KIT TAB */}
        {tab === "themes" && (
          <div className="space-y-4">
            {/* Brand Kit Card */}
            <div className="space-y-2.5 rounded-xl border border-blue-200 bg-blue-50/40 p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-slate-900">
                  <Building2 className="h-4 w-4 text-blue-600" />
                  <span>Brand Kit (อัตลักษณ์องค์กร)</span>
                </div>
                <button
                  onClick={() => updateBrandKit({ enabled: !brandKit.enabled })}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${
                    brandKit.enabled ? "bg-blue-600" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition ${
                      brandKit.enabled ? "translate-x-4.5" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                ติดโลโก้ ชื่อบริษัท ท้ายหน้า และเลขหน้าอัตโนมัติบนทุกสไลด์ + ไฟล์ .pptx
              </p>

              <div className="space-y-2">
                <input
                  value={brandKit.companyName}
                  onChange={(e) =>
                    updateBrandKit({ companyName: e.target.value, enabled: true })
                  }
                  placeholder="ชื่อบริษัท / องค์กร"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                />
                <input
                  value={brandKit.footerText}
                  onChange={(e) =>
                    updateBrandKit({ footerText: e.target.value, enabled: true })
                  }
                  placeholder="ข้อความท้ายหน้า เช่น Confidential • Q1 2027"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
                />

                {/* Logo Upload */}
                <div className="flex items-center gap-2">
                  <label className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-blue-300 bg-white py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-50">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{brandKit.logoDataUrl ? "เปลี่ยนโลโก้" : "อัปโหลดโลโก้"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>
                  {brandKit.logoDataUrl && (
                    <button
                      onClick={() => updateBrandKit({ logoDataUrl: "" })}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] text-rose-500 hover:bg-rose-50"
                    >
                      ลบ
                    </button>
                  )}
                </div>

                {/* Brand Colors */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-500">
                      สีหลักแบรนด์
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        type="color"
                        value={brandKit.primaryColor}
                        onChange={(e) =>
                          updateBrandKit({ primaryColor: e.target.value })
                        }
                        className="h-7 w-9 cursor-pointer rounded border border-slate-200"
                      />
                      <span className="font-mono text-[10px] text-slate-600">
                        {brandKit.primaryColor}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-500">
                      สีรอง / Accent
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        type="color"
                        value={brandKit.accentColor}
                        onChange={(e) =>
                          updateBrandKit({ accentColor: e.target.value })
                        }
                        className="h-7 w-9 cursor-pointer rounded border border-slate-200"
                      />
                      <span className="font-mono text-[10px] text-slate-600">
                        {brandKit.accentColor}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-0.5 text-[11px] text-slate-700">
                  <label className="flex items-center gap-1.5 font-medium">
                    <input
                      type="checkbox"
                      checked={brandKit.showPageNumbers}
                      onChange={(e) =>
                        updateBrandKit({ showPageNumbers: e.target.checked, enabled: true })
                      }
                    />
                    <span>แสดงเลขหน้า</span>
                  </label>
                  <label className="flex items-center gap-1.5 font-medium">
                    <input
                      type="checkbox"
                      checked={brandKit.showLogoOnSlides}
                      onChange={(e) =>
                        updateBrandKit({ showLogoOnSlides: e.target.checked, enabled: true })
                      }
                    />
                    <span>แสดงโลโก้ทุกหน้า</span>
                  </label>
                </div>

                <button
                  onClick={applyBrandColorsToDeck}
                  className="w-full rounded-lg bg-blue-600 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700"
                >
                  นำสีแบรนด์ไปใช้กับทั้งสไลด์
                </button>
              </div>
            </div>

            {/* Deck-Wide Thai Font Selector */}
            <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
              <div className="font-bold text-slate-900">
                ฟอนต์หลักทั้งชุดสไลด์ (Thai & English)
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {DECK_FONTS.map((f) => {
                  const active = (deck.fontFamily ?? "plex") === f.id;
                  return (
                    <button
                      key={f.id}
                      onClick={() => setDeckFont(f.id)}
                      style={{ fontFamily: f.cssFamily }}
                      className={`rounded-lg border p-2 text-left transition ${
                        active
                          ? "border-blue-600 bg-blue-50/60 ring-1 ring-blue-600"
                          : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900">
                        {f.label}
                      </div>
                      <div className="mt-0.5 truncate text-[10px] text-slate-500">
                        ตัวอย่างภาษาไทย 123
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              ธีมสีธุรกิจสำเร็จรูป (6 ธีม)
            </div>
            <div className="space-y-2.5">
              {DECK_THEMES.map((t) => {
                const active = deck.themeId === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => applyTheme(t.id)}
                    className={`flex w-full flex-col rounded-xl border p-3 text-left transition ${
                      active
                        ? "border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/20"
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{t.nameTh}</span>
                      {active && (
                        <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          กำลังใช้
                        </span>
                      )}
                    </div>
                    <span className="mt-0.5 text-[11px] text-slate-500">
                      {t.description}
                    </span>
                    <div className="mt-2.5 flex items-center gap-1.5">
                      {[t.coverBg, t.primary, t.secondary, t.accent, t.bg].map(
                        (c, i) => (
                          <span
                            key={i}
                            style={{ backgroundColor: c }}
                            className="h-5 w-8 rounded border border-slate-300/60"
                          />
                        )
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* SLIDE QA AUDIT & AUTO-FIX TAB */}
        {tab === "qa" && (
          <div className="space-y-3.5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Executive Readiness Score
                  </div>
                  <div className="mt-0.5 text-2xl font-extrabold text-slate-900">
                    {auditReport.score}
                    <span className="text-sm font-semibold text-slate-400"> / 100</span>
                  </div>
                </div>
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-full text-sm font-extrabold ${
                    auditReport.score >= 90
                      ? "bg-emerald-100 text-emerald-700"
                      : auditReport.score >= 70
                        ? "bg-amber-100 text-amber-700"
                        : "bg-rose-100 text-rose-700"
                  }`}
                >
                  {auditReport.score >= 90 ? "A+" : auditReport.score >= 75 ? "B+" : "C"}
                </div>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                ตรวจข้อความล้นกรอบ วัตถุเลยขอบ คอนทราสต์สี และความหนาแน่นตามมาตรฐาน Consulting QA
              </p>

              {fixableCount > 0 && (
                <button
                  onClick={() => runAutoFix()}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  <span>Auto-Fix ปัญหาทั้งหมด ({fixableCount} จุด)</span>
                </button>
              )}
            </div>

            {auditReport.issues.length === 0 ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600" />
                <div className="mt-1.5 font-bold text-emerald-900">
                  สไลด์ทั้งชุดผ่านเกณฑ์คุณภาพ!
                </div>
                <div className="mt-0.5 text-[11px] text-emerald-700">
                  ไม่พบข้อความล้นกรอบ วัตถุเลยขอบ หรือสีกลืนกับพื้นหลัง พร้อมนำเสนอและ Export .pptx
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {auditReport.issues.map((issue) => (
                  <div
                    key={issue.id}
                    onClick={() => {
                      setActiveSlide(issue.slideId);
                      if (issue.elementId) {
                        selectElement(issue.elementId);
                      }
                    }}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-white p-2.5 transition hover:border-blue-300 hover:bg-blue-50/20"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-1.5">
                        <AlertTriangle
                          className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                            issue.severity === "error"
                              ? "text-rose-500"
                              : issue.severity === "warning"
                                ? "text-amber-500"
                                : "text-blue-500"
                          }`}
                        />
                        <div>
                          <div className="font-bold text-slate-800">{issue.title}</div>
                          <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                            {issue.detail}
                          </div>
                        </div>
                      </div>
                    </div>
                    {issue.autoFixable && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          runAutoFix([issue.id]);
                        }}
                        className="mt-2 inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                      >
                        <Wand2 className="h-3 w-3" />
                        <span>แก้ไขอัตโนมัติจุดนี้</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* AI COPILOT TAB */}
        {tab === "copilot" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-indigo-900">
                  <Sparkles className="h-4 w-4 text-indigo-600" />
                  <span>AI Slide Copilot</span>
                </div>
                <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  {activeSkillsCount} สกิลทำงาน
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-indigo-700">
                ช่วยเกลาข้อความระดับผู้บริหาร แปลภาษา หรือสั่งสร้างสไลด์ใหม่โดยอิงสกิลที่เปิดใช้งานอยู่
              </p>
            </div>

            {/* Text Rewrite Section */}
            <div className="space-y-2">
              <div className="font-bold text-slate-800">
                1. ปรับภาษาข้อความที่เลือก
              </div>
              {selected?.type === "text" ? (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    disabled={copilotLoading}
                    onClick={() => handleRewrite("executive")}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left font-semibold text-slate-700 hover:border-blue-400 hover:bg-blue-50 disabled:opacity-50"
                  >
                    โทนผู้บริหาร
                  </button>
                  <button
                    disabled={copilotLoading}
                    onClick={() => handleRewrite("concise")}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left font-semibold text-slate-700 hover:border-blue-400 hover:bg-blue-50 disabled:opacity-50"
                  >
                    ย่อให้กระชับ
                  </button>
                  <button
                    disabled={copilotLoading}
                    onClick={() => handleRewrite("persuasive")}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left font-semibold text-slate-700 hover:border-blue-400 hover:bg-blue-50 disabled:opacity-50"
                  >
                    โน้มน้าวขาย/ลงทุน
                  </button>
                  <button
                    disabled={copilotLoading}
                    onClick={() => handleRewrite("translate-en")}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left font-semibold text-slate-700 hover:border-blue-400 hover:bg-blue-50 disabled:opacity-50"
                  >
                    แปลเป็น English
                  </button>
                  <button
                    disabled={copilotLoading}
                    onClick={() => handleRewrite("translate-th")}
                    className="col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-center font-semibold text-slate-700 hover:border-blue-400 hover:bg-blue-50 disabled:opacity-50"
                  >
                    แปลเป็นภาษาไทย (ธุรกิจ)
                  </button>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-slate-300 p-3 text-center text-[11px] text-slate-500">
                  คลิกเลือกกล่องข้อความบนสไลด์ก่อน เพื่อใช้เครื่องมือเกลาข้อความ
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 pt-3">
              <div className="mb-2 font-bold text-slate-800">
                2. สั่ง AI สร้างสไลด์เพิ่ม 1 หน้า
              </div>
              <div className="space-y-2">
                <select
                  value={copilotLayout}
                  onChange={(e) =>
                    setCopilotLayout(e.target.value as LayoutTemplateId)
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  {LAYOUT_LIBRARY.filter((l) => l.id !== "blank").map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nameTh}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={3}
                  value={copilotPrompt}
                  onChange={(e) => setCopilotPrompt(e.target.value)}
                  placeholder="เช่น วิเคราะห์จุดแข็งและโอกาสของธุรกิจกาแฟในห้างสรรพสินค้า..."
                  className="w-full rounded-lg border border-slate-200 p-2.5 text-xs outline-none focus:border-blue-500"
                />
                <button
                  disabled={copilotLoading || !copilotPrompt.trim()}
                  onClick={handleGenerateSingleSlide}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {copilotLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>สร้างและเพิ่มหน้าใหม่</span>
                </button>
              </div>
            </div>

            {copilotMsg && (
              <div className="rounded-lg bg-slate-100 p-2.5 text-[11px] font-medium text-slate-700">
                {copilotMsg}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

/* --- Sub-Inspectors --- */

function TextInspector({
  el,
  onChange,
}: {
  el: TextElement;
  onChange: (p: Partial<TextElement>) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1 block font-semibold text-slate-700">เนื้อหาข้อความ</label>
        <textarea
          rows={4}
          value={el.text}
          onChange={(e) => onChange({ text: e.target.value })}
          className="w-full rounded-lg border border-slate-200 p-2 text-xs leading-relaxed outline-none focus:border-blue-500"
        />
      </div>

      <div>
        <label className="mb-1 block font-semibold text-slate-700">ฟอนต์ข้อความนี้</label>
        <select
          value={el.fontFamily || ""}
          onChange={(e) =>
            onChange({
              fontFamily: (e.target.value || undefined) as DeckFontId | undefined,
            })
          }
          className="w-full rounded-lg border border-slate-200 px-2 py-1.5"
        >
          <option value="">ตามฟอนต์หลักของชุดสไลด์</option>
          {DECK_FONTS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.labelTh}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block font-semibold text-slate-700">ขนาดฟอนต์</label>
          <input
            type="number"
            min={10}
            max={96}
            value={el.fontSize}
            onChange={(e) => onChange({ fontSize: Number(e.target.value) || 16 })}
            className="w-full rounded-lg border border-slate-200 px-2 py-1.5"
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold text-slate-700">ความหนา</label>
          <select
            value={el.fontWeight}
            onChange={(e) =>
              onChange({ fontWeight: e.target.value as TextElement["fontWeight"] })
            }
            className="w-full rounded-lg border border-slate-200 px-2 py-1.5"
          >
            <option value="normal">ปกติ (400)</option>
            <option value="medium">กลาง (500)</option>
            <option value="semibold">กึ่งหนา (600)</option>
            <option value="bold">หนา (700)</option>
            <option value="extrabold">หนาพิเศษ (800)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block font-semibold text-slate-700">สีตัวอักษร</label>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={el.color}
              onChange={(e) => onChange({ color: e.target.value })}
              className="h-8 w-10 cursor-pointer rounded border border-slate-200"
            />
            <input
              value={el.color}
              onChange={(e) => onChange({ color: e.target.value })}
              className="w-full rounded border border-slate-200 px-1.5 py-1 font-mono text-[11px]"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block font-semibold text-slate-700">จัดแนว</label>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { v: "left", icon: AlignLeft },
                { v: "center", icon: AlignCenter },
                { v: "right", icon: AlignRight },
              ] as const
            ).map((a) => {
              const Icon = a.icon;
              return (
                <button
                  key={a.v}
                  onClick={() => onChange({ align: a.v })}
                  className={`flex items-center justify-center rounded-md border py-1.5 ${
                    el.align === a.v
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div>
        <label className="mb-1 block font-semibold text-slate-700">
          สีพื้นหลังกล่อง (ว่าง = โปร่งใส)
        </label>
        <div className="flex items-center gap-1.5">
          <input
            type="color"
            value={el.backgroundColor || "#FFFFFF"}
            onChange={(e) => onChange({ backgroundColor: e.target.value })}
            className="h-8 w-10 cursor-pointer rounded border border-slate-200"
          />
          <input
            value={el.backgroundColor || ""}
            onChange={(e) =>
              onChange({ backgroundColor: e.target.value || undefined })
            }
            placeholder="transparent"
            className="flex-1 rounded border border-slate-200 px-2 py-1 font-mono text-[11px]"
          />
          {el.backgroundColor && (
            <button
              onClick={() => onChange({ backgroundColor: undefined })}
              className="rounded border border-slate-200 px-2 py-1 text-[11px] text-slate-500 hover:bg-slate-50"
            >
              ล้าง
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ShapeInspector({
  el,
  onChange,
}: {
  el: ShapeElement;
  onChange: (p: Partial<ShapeElement>) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1 block font-semibold text-slate-700">สีพื้น (Fill)</label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={el.fill}
            onChange={(e) => onChange({ fill: e.target.value })}
            className="h-8 w-10 cursor-pointer rounded border border-slate-200"
          />
          <input
            value={el.fill}
            onChange={(e) => onChange({ fill: e.target.value })}
            className="flex-1 rounded border border-slate-200 px-2 py-1 font-mono text-[11px]"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block font-semibold text-slate-700">สีเส้นขอบ (Stroke)</label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={el.stroke || "#CBD5E1"}
            onChange={(e) => onChange({ stroke: e.target.value, strokeWidth: el.strokeWidth ?? 1.5 })}
            className="h-8 w-10 cursor-pointer rounded border border-slate-200"
          />
          <input
            value={el.stroke || ""}
            onChange={(e) => onChange({ stroke: e.target.value || undefined })}
            placeholder="ไม่มีเส้นขอบ"
            className="flex-1 rounded border border-slate-200 px-2 py-1 font-mono text-[11px]"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block font-semibold text-slate-700">
            ความโปร่งแสง ({Math.round((el.opacity ?? 1) * 100)}%)
          </label>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={el.opacity ?? 1}
            onChange={(e) => onChange({ opacity: Number(e.target.value) })}
            className="w-full"
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold text-slate-700">ขอบมน (px)</label>
          <input
            type="number"
            min={0}
            max={200}
            value={el.borderRadius ?? 0}
            onChange={(e) => onChange({ borderRadius: Number(e.target.value) || 0 })}
            className="w-full rounded-lg border border-slate-200 px-2 py-1"
          />
        </div>
      </div>
    </div>
  );
}

function KpiInspector({
  el,
  onChange,
}: {
  el: KpiElement;
  onChange: (p: Partial<KpiElement>) => void;
}) {
  return (
    <div className="space-y-2.5">
      <div>
        <label className="mb-1 block font-semibold text-slate-700">ชื่อตัวชี้วัด (Label)</label>
        <input
          value={el.label}
          onChange={(e) => onChange({ label: e.target.value })}
          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block font-semibold text-slate-700">ตัวเลขหลัก (Value)</label>
          <input
            value={el.value}
            onChange={(e) => onChange({ value: e.target.value })}
            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold"
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold text-slate-700">การเติบโต (Delta)</label>
          <input
            value={el.delta}
            onChange={(e) => onChange({ delta: e.target.value })}
            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
          />
        </div>
      </div>
      <div>
        <label className="mb-1 block font-semibold text-slate-700">คำอธิบายเพิ่มเติม</label>
        <input
          value={el.subtext || ""}
          onChange={(e) => onChange({ subtext: e.target.value })}
          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
        />
      </div>
      <div className="flex items-center justify-between pt-1">
        <label className="flex items-center gap-2 font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={el.deltaPositive !== false}
            onChange={(e) => onChange({ deltaPositive: e.target.checked })}
          />
          <span>แนวโน้มเชิงบวก (สีเขียว)</span>
        </label>
        <input
          type="color"
          value={el.accentColor}
          onChange={(e) => onChange({ accentColor: e.target.value })}
          className="h-7 w-9 cursor-pointer rounded border border-slate-200"
          title="สีแถบเน้น"
        />
      </div>
    </div>
  );
}

function ChartInspector({
  el,
  onChange,
}: {
  el: ChartElement;
  onChange: (p: Partial<ChartElement>) => void;
}) {
  const updatePoint = (idx: number, key: "label" | "value", val: string) => {
    const next = el.data.map((pt, i) =>
      i === idx
        ? { ...pt, [key]: key === "value" ? Number(val) || 0 : val }
        : pt
    );
    onChange({ data: next });
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1 block font-semibold text-slate-700">ชื่อกราฟ</label>
        <input
          value={el.title}
          onChange={(e) => onChange({ title: e.target.value })}
          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block font-semibold text-slate-700">ประเภทกราฟ</label>
          <select
            value={el.chartType}
            onChange={(e) =>
              onChange({ chartType: e.target.value as ChartElement["chartType"] })
            }
            className="w-full rounded-lg border border-slate-200 px-2 py-1.5"
          >
            <option value="bar">กราฟแท่ง (Bar)</option>
            <option value="line">กราฟเส้น (Line)</option>
            <option value="donut">กราฟโดนัท (Donut)</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block font-semibold text-slate-700">หน่วย (Unit)</label>
          <input
            value={el.unit || ""}
            onChange={(e) => onChange({ unit: e.target.value })}
            placeholder="M, %, ฿"
            className="w-full rounded-lg border border-slate-200 px-2 py-1.5"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-700">ข้อมูลกราฟ</span>
          <button
            onClick={() =>
              onChange({
                data: [...el.data, { label: `รายการ ${el.data.length + 1}`, value: 25 }],
              })
            }
            className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
          >
            <Plus className="h-3 w-3" /> เพิ่มแถว
          </button>
        </div>
        {el.data.map((pt, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <input
              value={pt.label}
              onChange={(e) => updatePoint(i, "label", e.target.value)}
              className="flex-1 rounded border border-slate-200 px-2 py-1 text-[11px]"
            />
            <input
              type="number"
              value={pt.value}
              onChange={(e) => updatePoint(i, "value", e.target.value)}
              className="w-20 rounded border border-slate-200 px-2 py-1 font-mono text-[11px]"
            />
            <button
              onClick={() => {
                if (el.data.length <= 1) return;
                onChange({ data: el.data.filter((_, idx) => idx !== i) });
              }}
              className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function TableInspector({
  el,
  onChange,
}: {
  el: TableElement;
  onChange: (p: Partial<TableElement>) => void;
}) {
  const updateHeader = (cIdx: number, val: string) => {
    const headers = [...el.headers];
    headers[cIdx] = val;
    onChange({ headers });
  };

  const updateCell = (rIdx: number, cIdx: number, val: string) => {
    const rows = el.rows.map((r, ri) =>
      ri === rIdx ? r.map((c, ci) => (ci === cIdx ? val : c)) : r
    );
    onChange({ rows });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-slate-700">แก้ไขข้อมูลตาราง</span>
        <div className="flex gap-1">
          <button
            onClick={() =>
              onChange({
                rows: [...el.rows, el.headers.map(() => "-")],
              })
            }
            className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
          >
            + แถว
          </button>
          <button
            onClick={() =>
              onChange({
                headers: [...el.headers, `คอลัมน์ ${el.headers.length + 1}`],
                rows: el.rows.map((r) => [...r, "-"]),
              })
            }
            className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200"
          >
            + คอลัมน์
          </button>
        </div>
      </div>

      <div className="max-h-72 space-y-2 overflow-auto rounded-lg border border-slate-200 p-2">
        <div className="text-[10px] font-bold uppercase text-slate-400">หัวตาราง</div>
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${el.headers.length}, minmax(60px, 1fr))` }}>
          {el.headers.map((h, ci) => (
            <input
              key={ci}
              value={h}
              onChange={(e) => updateHeader(ci, e.target.value)}
              className="rounded border border-blue-200 bg-blue-50/40 px-1.5 py-1 text-[11px] font-bold"
            />
          ))}
        </div>

        <div className="pt-1 text-[10px] font-bold uppercase text-slate-400">แถวข้อมูล</div>
        {el.rows.map((row, ri) => (
          <div key={ri} className="flex items-center gap-1">
            <div
              className="grid flex-1 gap-1"
              style={{
                gridTemplateColumns: `repeat(${el.headers.length}, minmax(56px, 1fr))`,
              }}
            >
              {row.map((cell, ci) => (
                <input
                  key={ci}
                  value={cell}
                  onChange={(e) => updateCell(ri, ci, e.target.value)}
                  className="rounded border border-slate-200 px-1.5 py-1 text-[11px]"
                />
              ))}
            </div>
            <button
              onClick={() => {
                if (el.rows.length <= 1) return;
                onChange({ rows: el.rows.filter((_, idx) => idx !== ri) });
              }}
              className="rounded p-1 text-slate-400 hover:text-rose-500"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function IconInspector({
  el,
  onChange,
}: {
  el: IconElement;
  onChange: (p: Partial<IconElement>) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1 block font-semibold text-slate-700">เปลี่ยนไอคอน</label>
        <select
          value={el.iconName}
          onChange={(e) => onChange({ iconName: e.target.value })}
          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
        >
          {BUSINESS_ICONS.map((ic) => (
            <option key={ic.id} value={ic.id}>
              {ic.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block font-semibold text-slate-700">สีเส้นไอคอน</label>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={el.color}
              onChange={(e) => onChange({ color: e.target.value })}
              className="h-8 w-10 cursor-pointer rounded border border-slate-200"
            />
            <input
              value={el.color}
              onChange={(e) => onChange({ color: e.target.value })}
              className="w-full rounded border border-slate-200 px-1.5 py-1 font-mono text-[11px]"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block font-semibold text-slate-700">สีพื้นหลัง</label>
          <div className="flex items-center gap-1">
            <input
              type="color"
              value={el.bgColor || "#1E3A8A"}
              onChange={(e) => onChange({ bgColor: e.target.value })}
              className="h-8 w-10 cursor-pointer rounded border border-slate-200"
            />
            {el.bgColor && (
              <button
                onClick={() => onChange({ bgColor: undefined })}
                className="rounded border border-slate-200 px-2 py-1 text-[10px] text-slate-500 hover:bg-slate-50"
              >
                โปร่งใส
              </button>
            )}
          </div>
        </div>
      </div>

      <div>
        <label className="mb-1 block font-semibold text-slate-700">
          ความมนของกรอบ ({el.borderRadius ?? 22}%)
        </label>
        <input
          type="range"
          min={0}
          max={50}
          value={el.borderRadius ?? 22}
          onChange={(e) => onChange({ borderRadius: Number(e.target.value) })}
          className="w-full"
        />
      </div>
    </div>
  );
}
