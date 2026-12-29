"use client";

import React, { useState } from "react";
import { useDeckStore } from "@/store/useDeckStore";
import { compileActiveSkillsPrompt } from "@/lib/skills";
import { PptxStyleDna } from "@/lib/pptxParser";
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  CopyCheck,
  FileSpreadsheet,
  FileText,
  FileUp,
  Layers,
  Loader2,
  Palette,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";

interface ReferencePptxModalProps {
  open: boolean;
  onClose: () => void;
}

export const ReferencePptxModal: React.FC<ReferencePptxModalProps> = ({
  open,
  onClose,
}) => {
  const {
    deck,
    aiSettings,
    skills,
    setDeck,
    addCustomSkill,
    updateBrandKit,
  } = useDeckStore();

  const [refFile, setRefFile] = useState<File | null>(null);
  const [dna, setDna] = useState<PptxStyleDna | null>(null);
  const [activeMode, setActiveMode] = useState<"refresh" | "direct">("refresh");

  // Refresh mode fields
  const [newTitle, setNewTitle] = useState("");
  const [newDataFiles, setNewDataFiles] = useState<File[]>([]);
  const [newRawText, setNewRawText] = useState("");

  const [loading, setLoading] = useState<"analyze" | "import" | "refresh" | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  if (!open) return null;

  const handleSelectRefPptx = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setRefFile(file);
    setDna(null);
    setError(null);
    setToast(null);
    setLoading("analyze");

    try {
      const fd = new FormData();
      fd.append("mode", "analyze");
      fd.append("referenceFile", file);
      const res = await fetch("/api/pptx", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "วิเคราะห์ไฟล์ .pptx ไม่สำเร็จ");
      setDna(data.dna);
      if (!newTitle) {
        setNewTitle(`${file.name.replace(/\.pptx$/i, "")} (อัปเดตใหม่)`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(null);
    }
  };

  const handleSaveAsSkill = () => {
    if (!dna) return;
    addCustomSkill({
      name: dna.generatedSkillName,
      nameTh: dna.generatedSkillName,
      category: "custom",
      description: `แกะโครงสร้าง ${dna.slideCount} หน้าและโทนสีจากไฟล์ ${dna.fileName} เพื่อใช้สร้างสไลด์ในสไตล์เดียวกัน`,
      author: "PPTX DNA Extractor",
      instructions: dna.generatedSkillInstructions,
      enabled: true,
      badgeColor: dna.themeColors.primary,
    });
    setToast(`บันทึก "${dna.generatedSkillName}" เข้าคลังสกิลและเปิดใช้งานแล้ว!`);
  };

  const handleApplyColorsToBrandKit = () => {
    if (!dna) return;
    updateBrandKit({
      primaryColor: dna.themeColors.primary,
      accentColor: dna.themeColors.accent,
      enabled: true,
    });
    setToast("นำสีหลักและสีรองจากไฟล์ต้นแบบไปตั้งค่าใน Brand Kit แล้ว!");
  };

  const handleDirectImport = async () => {
    if (!refFile) return;
    setLoading("import");
    setError(null);
    try {
      const fd = new FormData();
      fd.append("mode", "direct-import");
      fd.append("referenceFile", refFile);
      const res = await fetch("/api/pptx", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "นำเข้าไฟล์ .pptx ไม่สำเร็จ");
      if (data.deck) {
        setDeck(data.deck, true);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(null);
    }
  };

  const handleDeckRefresh = async () => {
    if (!refFile) return;
    setLoading("refresh");
    setError(null);
    try {
      const fd = new FormData();
      fd.append("mode", "refresh");
      fd.append("referenceFile", refFile);
      fd.append("newTitle", newTitle.trim());
      fd.append("newRawText", newRawText);
      fd.append("language", deck.language);
      fd.append("provider", aiSettings.provider);
      fd.append("apiKey", aiSettings.apiKey);
      fd.append("model", aiSettings.model);
      fd.append("activeSkillsPrompt", compileActiveSkillsPrompt(skills));
      newDataFiles.forEach((f) => fd.append("newDataFiles", f));

      const res = await fetch("/api/pptx", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "อัปเดตสไลด์ไม่สำเร็จ");
      if (data.deck) {
        setDeck(data.deck, true);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow">
              <CopyCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                โคลนสไตล์ & อัปเดตจากไฟล์ .pptx ต้นแบบ (ไฟล์ปีก่อน / รุ่นพี่)
              </h2>
              <p className="text-xs text-slate-500">
                แกะโทนสี โครงสร้างสไลด์ บันทึกเป็นสกิลไว้ใช้ซ้ำ, นำเข้าแก้ทับตรงๆ หรืออัปเดตด้วยข้อมูลดิบปีใหม่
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
          {toast && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{toast}</span>
            </div>
          )}

          {/* Step 1: Upload Reference .pptx */}
          <div className="rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/50 p-4">
            <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <FileUp className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">
                    {refFile
                      ? `ไฟล์ต้นแบบ: ${refFile.name} (${(refFile.size / 1024).toFixed(1)} KB)`
                      : "1. เลือกไฟล์ PowerPoint ต้นแบบของปีก่อน / รุ่นพี่ (.pptx)"}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    ระบบจะแกะโทนสี ฟอนต์ โครงสร้างสไลด์ทุกหน้า ตาราง และรูปภาพจากไฟล์ต้นแบบอัตโนมัติ
                  </div>
                </div>
              </div>

              <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 font-bold text-white shadow-xs hover:bg-amber-700">
                {loading === "analyze" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                <span>{refFile ? "เปลี่ยนไฟล์ .pptx" : "อัปโหลด .pptx"}</span>
                <input
                  type="file"
                  accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                  onChange={handleSelectRefPptx}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Extracted DNA Preview */}
          {dna && (
            <>
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold text-slate-900">
                      🧬 แกะ Style & Structure DNA สำเร็จ ({dna.slideCount} หน้า • {dna.aspectRatio})
                    </div>
                    <div className="text-[11px] text-slate-500">
                      ฟอนต์หลัก: <b>{dna.primaryFont}</b> • เฉลี่ย <b>{dna.avgWordsPerSlide}</b> คำ/หน้า
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={handleSaveAsSkill}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 font-bold text-white hover:bg-violet-700"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" />
                      <span>บันทึกเป็นสกิลสไตล์รุ่นพี่</span>
                    </button>
                    <button
                      onClick={handleApplyColorsToBrandKit}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-100"
                    >
                      <Palette className="h-3.5 w-3.5 text-amber-600" />
                      <span>ใช้สีนี้ใน Brand Kit</span>
                    </button>
                  </div>
                </div>

                {/* Extracted Theme Palette */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-500">
                    โทนสีที่แกะได้:
                  </span>
                  {[
                    { label: "ปก", c: dna.themeColors.coverBg },
                    { label: "พื้นหลัง", c: dna.themeColors.bg },
                    { label: "สีหลัก", c: dna.themeColors.primary },
                    { label: "สีรอง", c: dna.themeColors.secondary },
                    { label: "Accent", c: dna.themeColors.accent },
                  ].map((sw, i) => (
                    <div
                      key={i}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1"
                    >
                      <span
                        style={{ backgroundColor: sw.c }}
                        className="h-4 w-4 rounded border border-slate-300"
                      />
                      <span className="text-[11px] font-semibold text-slate-700">
                        {sw.label}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {sw.c}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Blueprint List */}
                <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2.5">
                  {dna.blueprint.map((bp) => (
                    <div
                      key={bp.slideNumber}
                      className="flex items-center justify-between gap-2 rounded-md px-2 py-1 hover:bg-slate-50"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-900 text-[10px] font-bold text-white">
                          {bp.slideNumber}
                        </span>
                        <span className="truncate font-semibold text-slate-800">
                          {bp.title}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                          {bp.detectedLayout}
                        </span>
                        {bp.hasTable && (
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                            Table
                          </span>
                        )}
                        {bp.hasChart && (
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                            Chart
                          </span>
                        )}
                        {bp.hasImage && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                            Img
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Mode Tabs */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setActiveMode("refresh")}
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition ${
                    activeMode === "refresh"
                      ? "border-amber-600 bg-amber-50/50 ring-2 ring-amber-500/20"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <RefreshCw className="h-5 w-5 shrink-0 text-amber-600" />
                  <div>
                    <div className="font-bold text-slate-900">
                      โหมด Deck Refresh (อัปเดตด้วยข้อมูลปีใหม่)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      ล็อกโครงสร้าง+โทนสีเหมือนต้นแบบ แต่ใส่ตัวเลข/ข้อมูลปีใหม่แทน
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => setActiveMode("direct")}
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition ${
                    activeMode === "direct"
                      ? "border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/20"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Layers className="h-5 w-5 shrink-0 text-blue-600" />
                  <div>
                    <div className="font-bold text-slate-900">
                      โหมด Direct Import (แก้ทับไฟล์เดิมบน Canvas)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      ดึงกล่องข้อความ รูปทรง ตาราง และรูปภาพเดิมมาแก้ตรงตำแหน่งเดิม
                    </div>
                  </div>
                </button>
              </div>

              {activeMode === "refresh" ? (
                <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      ชื่อเรื่องสำหรับเวอร์ชันปีใหม่
                    </label>
                    <input
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="เช่น รายงานผลประกอบการประจำปี 2027"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold outline-none focus:border-amber-600"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="font-bold text-slate-700">
                        แนบไฟล์ข้อมูลดิบปีใหม่ (Excel / CSV / PDF / Word — ไม่บังคับ)
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-200">
                        <Upload className="h-3 w-3" />
                        <span>เพิ่มไฟล์ข้อมูลใหม่</span>
                        <input
                          type="file"
                          multiple
                          accept=".xlsx,.xls,.csv,.tsv,.pdf,.docx,.md,.txt"
                          onChange={(e) => {
                            const picked = Array.from(e.target.files || []);
                            if (picked.length)
                              setNewDataFiles((prev) => [...prev, ...picked]);
                            e.target.value = "";
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                    {newDataFiles.length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-1.5">
                        {newDataFiles.map((f, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-semibold"
                          >
                            {f.name.match(/\.(xlsx|xls|csv)$/i) ? (
                              <FileSpreadsheet className="h-3 w-3 text-emerald-600" />
                            ) : (
                              <FileText className="h-3 w-3 text-blue-600" />
                            )}
                            <span>{f.name}</span>
                            <button
                              onClick={() =>
                                setNewDataFiles((p) => p.filter((_, idx) => idx !== i))
                              }
                              className="text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    <textarea
                      rows={4}
                      value={newRawText}
                      onChange={(e) => setNewRawText(e.target.value)}
                      placeholder="หรือวางตัวเลข/ตาราง CSV/โน้ตสรุปของปีใหม่ที่นี่ เพื่อให้ระบบอัปเดตลงโครงสร้างของไฟล์ต้นแบบ..."
                      className="w-full rounded-xl border border-slate-300 p-2.5 font-mono text-[11px] outline-none focus:border-amber-600"
                    />
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 text-xs text-slate-700">
                  <div className="font-bold text-blue-900">
                    พร้อมนำเข้าทั้ง {dna.slideCount} หน้าลง Canvas Editor
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-600">
                    ระบบจะแปลงกล่องข้อความ สีพื้นหลัง รูปทรง ตาราง และรูปภาพจาก{" "}
                    <b>{dna.fileName}</b> มาวางบน Canvas ขนาด 16:9
                    เพื่อให้คุณดับเบิลคลิกแก้ไขตัวเลข/ข้อความทับลงไปตรงๆ แล้ว Export กลับเป็น{" "}
                    <code>.pptx</code> ได้ทันที
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <span className="text-[11px] text-slate-500">
            ทิป: คุณสามารถ Export ไฟล์จากเว็บนี้เป็น .pptx แล้วลองอัปโหลดกลับมาทดสอบโหมดโคลนได้เลย!
          </span>
          {dna &&
            (activeMode === "refresh" ? (
              <button
                disabled={loading !== null}
                onClick={handleDeckRefresh}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-5 py-2.5 text-xs font-bold text-white shadow hover:from-amber-600 hover:to-orange-700 disabled:opacity-50"
              >
                {loading === "refresh" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>สร้างสไลด์ปีใหม่ในสไตล์ไฟล์ต้นแบบ</span>
              </button>
            ) : (
              <button
                disabled={loading !== null}
                onClick={handleDirectImport}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow hover:bg-blue-700 disabled:opacity-50"
              >
                {loading === "import" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Layers className="h-4 w-4" />
                )}
                <span>นำเข้า {dna.slideCount} หน้าลง Canvas ทันที</span>
              </button>
            ))}
        </div>
      </div>
    </div>
  );
};
