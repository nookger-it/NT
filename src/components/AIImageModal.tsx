"use client";

import React, { useState } from "react";
import { useDeckStore } from "@/store/useDeckStore";
import {
  AlertCircle,
  ImagePlus,
  Layers,
  Loader2,
  RefreshCw,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";

interface AIImageModalProps {
  open: boolean;
  onClose: () => void;
  onImageGenerated?: () => void;
}

const IMAGE_STYLES = [
  {
    id: "corporate-photo",
    label: "Corporate Photo",
    desc: "ภาพถ่ายธุรกิจสมจริง แสงสวยระดับโฆษณา",
  },
  {
    id: "minimal-3d",
    label: "Minimal 3D Isometric",
    desc: "กราฟิก 3D มินิมอล สไตล์ SaaS / Tech",
  },
  {
    id: "abstract-geo",
    label: "Abstract Executive",
    desc: "พื้นหลังเรขาคณิตเรียบหรู เหมาะทำหน้าปก",
  },
  {
    id: "editorial-flat",
    label: "Editorial Illustration",
    desc: "ภาพประกอบแบนมินิมอล สไตล์ HBR",
  },
  {
    id: "futuristic-data",
    label: "AI & Data Visual",
    desc: "โทนเทคโนโลยี ข้อมูล และนวัตกรรมล้ำสมัย",
  },
] as const;

export const AIImageModal: React.FC<AIImageModalProps> = ({
  open,
  onClose,
  onImageGenerated,
}) => {
  const { deck, activeSlideId, aiSettings, addElement, addBackgroundImage } =
    useDeckStore();
  const activeSlide = deck.slides.find((s) => s.id === activeSlideId);

  const [prompt, setPrompt] = useState("");
  const [style, setStyle] =
    useState<(typeof IMAGE_STYLES)[number]["id"]>("minimal-3d");
  const [aspect, setAspect] = useState<"16:9" | "4:3" | "1:1">("16:9");
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [metaText, setMetaText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSuggestFromSlide = () => {
    const title = activeSlide?.title || deck.title;
    setPrompt(
      `ภาพประกอบสไลด์ธุรกิจระดับผู้บริหารสำหรับหัวข้อ "${title}" โทนสีสุภาพ ทันสมัย สะอาดตา ไม่มีตัวอักษรในภาพ`
    );
  };

  const handleGenerate = async () => {
    const p = prompt.trim();
    if (!p) return;
    setLoading(true);
    setError(null);
    setMetaText(null);
    try {
      const res = await fetch("/api/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: p,
          style,
          aspect,
          apiKey: aiSettings.provider === "gemini" ? aiSettings.apiKey : "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "สร้างภาพไม่สำเร็จ");
      setPreviewUrl(data.dataUrl);
      setMetaText(
        `สร้างด้วย ${data.model} • ใช้ไป ${Number(data.tokensUsed || 0).toLocaleString()} tokens`
      );
      onImageGenerated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  };

  const handleInsertFloating = () => {
    if (!previewUrl) return;
    addElement("image", previewUrl);
    onClose();
  };

  const handleSetAsBackground = () => {
    if (!previewUrl) return;
    addBackgroundImage(previewUrl);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-600 to-indigo-600 text-white shadow">
              <ImagePlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                AI Image Studio (Gemini 3.1 Flash Image)
              </h2>
              <p className="text-xs text-slate-500">
                สร้างภาพประกอบธุรกิจหรือภาพพื้นหลังหน้าปกแบบไร้ตัวอักษรกวน พร้อมส่งออกเข้า PowerPoint (.pptx)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-6 text-xs">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="font-bold text-slate-700">
                อธิบายภาพที่ต้องการ (พิมพ์ไทยหรืออังกฤษได้เลย)
              </label>
              <button
                onClick={handleSuggestFromSlide}
                className="inline-flex items-center gap-1 rounded-lg bg-fuchsia-50 px-2.5 py-1 text-[11px] font-bold text-fuchsia-700 hover:bg-fuchsia-100"
              >
                <Wand2 className="h-3 w-3" />
                <span>คิดโจทย์จากชื่อสไลด์หน้านี้</span>
              </button>
            </div>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="เช่น ตึกสำนักงานกระจกสมัยใหม่ใจกลางกรุงเทพฯ โทนน้ำเงินทอง สะท้อนการเติบโตทางธุรกิจ"
              className="w-full rounded-xl border border-slate-300 p-3 text-xs leading-relaxed outline-none focus:border-fuchsia-600"
            />
          </div>

          {/* Style Picker */}
          <div>
            <label className="mb-1.5 block font-bold text-slate-700">
              เลือกสไตล์ภาพธุรกิจ
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {IMAGE_STYLES.map((st) => {
                const active = style === st.id;
                return (
                  <button
                    key={st.id}
                    onClick={() => setStyle(st.id)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      active
                        ? "border-fuchsia-600 bg-fuchsia-50/50 ring-2 ring-fuchsia-500/20"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="font-bold text-slate-900">{st.label}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {st.desc}
                    </div>
                  </button>
                );
              })}
              <div className="flex flex-col justify-center rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <label className="mb-1 text-[10px] font-bold uppercase text-slate-500">
                  สัดส่วนภาพ
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(["16:9", "4:3", "1:1"] as const).map((a) => (
                    <button
                      key={a}
                      onClick={() => setAspect(a)}
                      className={`rounded-md py-1 text-[11px] font-bold ${
                        aspect === a
                          ? "bg-slate-900 text-white"
                          : "bg-white text-slate-600 ring-1 ring-slate-200"
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Preview Box */}
          {previewUrl && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">ภาพที่สร้างได้</span>
                {metaText && (
                  <span className="font-mono text-[11px] text-slate-500">
                    {metaText}
                  </span>
                )}
              </div>
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="AI generated visual"
                  className="mx-auto max-h-72 w-full object-contain"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            disabled={loading || !prompt.trim()}
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow hover:from-fuchsia-700 hover:to-indigo-700 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : previewUrl ? (
              <RefreshCw className="h-4 w-4" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>{previewUrl ? "สร้างภาพใหม่" : "สร้างภาพด้วย AI"}</span>
          </button>

          {previewUrl && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleSetAsBackground}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
              >
                <Layers className="h-3.5 w-3.5 text-indigo-600" />
                <span>วางเป็นพื้นหลังสไลด์ (16:9)</span>
              </button>
              <button
                onClick={handleInsertFloating}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-emerald-700"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                <span>แทรกเป็นภาพประกอบ</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
