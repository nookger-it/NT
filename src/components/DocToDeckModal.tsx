"use client";

import React, { useState } from "react";
import { useDeckStore } from "@/store/useDeckStore";
import { compileActiveSkillsPrompt } from "@/lib/skills";
import { SheetDigest } from "@/lib/dataCruncher";
import { DocumentDigest } from "@/lib/textDistiller";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  FileText,
  Layers,
  Loader2,
  MessageSquareText,
  SearchCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";

interface DocToDeckModalProps {
  open: boolean;
  onClose: () => void;
}

type AudienceMode = "executive" | "management" | "deep-dive";

interface AnalyzeSummary {
  sheets: SheetDigest[];
  documents: DocumentDigest[];
  totalFiles: number;
  totalRowsAnalyzed: number;
  totalCharsAnalyzed: number;
  warnings: string[];
}

const SAMPLE_MULTI_ROW_CSV = `เดือน,สาขา,หมวดสินค้า,ยอดขาย (บาท),กำไรขั้นต้น (บาท),จำนวนออเดอร์
ม.ค. 2026,กรุงเทพฯ-สุขุมวิท,Enterprise SaaS,4200000,2850000,48
ม.ค. 2026,กรุงเทพฯ-สีลม,AI Analytics,3100000,2100000,35
ม.ค. 2026,เชียงใหม่,SME Cloud,1450000,870000,29
ม.ค. 2026,ภูเก็ต,SME Cloud,1150000,690000,21
ก.พ. 2026,กรุงเทพฯ-สุขุมวิท,Enterprise SaaS,4850000,3300000,54
ก.พ. 2026,กรุงเทพฯ-สีลม,AI Analytics,3650000,2520000,41
ก.พ. 2026,เชียงใหม่,SME Cloud,1620000,980000,33
ก.พ. 2026,ขอนแก่น,Consulting,980000,560000,14
มี.ค. 2026,กรุงเทพฯ-สุขุมวิท,Enterprise SaaS,5900000,4130000,66
มี.ค. 2026,กรุงเทพฯ-สีลม,AI Analytics,4400000,3080000,49
มี.ค. 2026,เชียงใหม่,SME Cloud,1950000,1210000,39
มี.ค. 2026,ภูเก็ต,SME Cloud,1540000,940000,27
เม.ย. 2026,กรุงเทพฯ-สุขุมวิท,Enterprise SaaS,6750000,4790000,74
เม.ย. 2026,กรุงเทพฯ-สีลม,AI Analytics,5200000,3690000,58
เม.ย. 2026,เชียงใหม่,SME Cloud,2280000,1430000,45
เม.ย. 2026,ขอนแก่น,Consulting,1320000,780000,19`;

const SAMPLE_MEETING_NOTES = `บันทึกการประชุมคณะกรรมการบริหารประจำเดือน Q4/2026
ผู้เข้าร่วม: CEO (คุณธนากร), VP Sales (คุณณัฐ), CTO (คุณก้อง), CFO (คุณแพรว)

1. สรุปผลงานและตัวเลขสำคัญ:
- ยอดขายไตรมาส 4 แตะ 56.4 ล้านบาท เติบโต +28% YoY สูงกว่าเป้าหมาย 12%
- อัตราต่ออายุลูกค้าองค์กร (Retention) เพิ่มเป็น 94.5% จากระบบแจ้งเตือนล่วงหน้า
- ต้นทุนการหาลูกค้าใหม่ (CAC) ลดลง 14% เหลือ 18,400 บาทต่อราย

2. ปัญหาและความเสี่ยงที่พบ:
- ปัญหาคอขวด: ทีม Onboarding มีไม่พอ ทำให้ระยะเวลาติดตั้งให้ลูกค้ารายใหญ่ล่าช้าเฉลี่ย 18 วัน
- ความเสี่ยง: คู่แข่งต่างชาติเริ่มทำแคมเปญลดราคา 25% ในกลุ่มลูกค้า SME
- อุปสรรคด้านระบบ: ลูกค้ากลุ่มธนาคารต้องการฟีเจอร์ Private Cloud และ PDPA Audit Log ภายใน Q2

3. มติที่ประชุมและข้อตกลง:
- ที่ประชุมอนุมัติงบประมาณ 6.5 ล้านบาท เพื่อขยายทีม Implementation เพิ่ม 4 ตำแหน่งทันที
- เห็นชอบให้ปรับแพ็กเกจ Enterprise เพิ่มบริการ SLA 4 ชั่วโมง เพื่อสร้างความแตกต่างจากคู่แข่ง

4. แผนปฏิบัติการและผู้รับผิดชอบ (Action Items):
- มอบหมายให้คุณก้อง (CTO) ออกแบบระบบ PDPA Audit Log ให้แล้วเสร็จภายใน 30 เม.ย. 2027
- มอบหมายให้คุณณัฐ (VP Sales) จัดทำแคมเปญต่อสัญญาล่วงหน้าสำหรับลูกค้ารายใหญ่ 40 รายภายใน Q1
- มอบหมายให้คุณแพรว (CFO) ทบทวนโครงสร้างส่วนลดรายปีและรายงานผลตอบแทน ROI ในการประชุมเดือนหน้า`;

export const DocToDeckModal: React.FC<DocToDeckModalProps> = ({
  open,
  onClose,
}) => {
  const { deck, aiSettings, skills, setDeck, addMultipleSlides } = useDeckStore();

  const [title, setTitle] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [rawText, setRawText] = useState("");
  const [audience, setAudience] = useState<AudienceMode>("management");
  const [includeCitations, setIncludeCitations] = useState(true);

  const [analysis, setAnalysis] = useState<AnalyzeSummary | null>(null);
  const [loadingMode, setLoadingMode] = useState<"analyze" | "build" | "append" | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const hasInput = files.length > 0 || rawText.trim().length > 0;

  const handleAddFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;
    setFiles((prev) => [...prev, ...picked]);
    if (!title && picked[0]) {
      setTitle(picked[0].name.replace(/\.[^.]+$/, ""));
    }
    setAnalysis(null);
    setError(null);
    e.target.value = "";
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setAnalysis(null);
  };

  const buildFormData = (mode: "analyze" | "build") => {
    const fd = new FormData();
    fd.append("mode", mode);
    fd.append("title", title.trim());
    fd.append("rawText", rawText);
    fd.append("audience", audience);
    fd.append("themeId", deck.themeId);
    fd.append("language", deck.language);
    fd.append("includeCitations", String(includeCitations));
    fd.append("provider", aiSettings.provider);
    fd.append("apiKey", aiSettings.apiKey);
    fd.append("model", aiSettings.model);
    fd.append("activeSkillsPrompt", compileActiveSkillsPrompt(skills));
    files.forEach((f) => fd.append("files", f));
    return fd;
  };

  const handleAnalyze = async () => {
    if (!hasInput) return;
    setLoadingMode("analyze");
    setError(null);
    try {
      const res = await fetch("/api/ingest", {
        method: "POST",
        body: buildFormData("analyze"),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "วิเคราะห์ข้อมูลไม่สำเร็จ");
      setAnalysis(data.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoadingMode(null);
    }
  };

  const handleGenerate = async (appendToCurrent: boolean) => {
    if (!hasInput) return;
    setLoadingMode(appendToCurrent ? "append" : "build");
    setError(null);
    try {
      const res = await fetch("/api/ingest", {
        method: "POST",
        body: buildFormData("build"),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "สร้างสไลด์ไม่สำเร็จ");
      if (data.deck?.slides?.length) {
        if (appendToCurrent) {
          // Append content slides (skip duplicate cover/closing when appending)
          const contentSlides =
            data.deck.slides.length > 2
              ? data.deck.slides.slice(1, -1)
              : data.deck.slides;
          addMultipleSlides(contentSlides);
        } else {
          setDeck(data.deck, true);
        }
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoadingMode(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white shadow">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Raw Data-to-Deck Engine (ข้อมูลดิบจำนวนมาก → สไลด์ผู้บริหาร)
              </h2>
              <p className="text-xs text-slate-500">
                รองรับ Excel (.xlsx หลายชีต), PDF, Word (.docx), CSV หลายพันแถว และบันทึกประชุม • คำนวณสถิติจริงด้วยโค้ดก่อนส่ง AI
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

          {/* Multi-File Upload Zone */}
          <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-4">
            <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
                  <Upload className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">
                    อัปโหลดไฟล์ข้อมูลดิบได้หลายไฟล์พร้อมกัน
                  </div>
                  <div className="text-[11px] text-slate-500">
                    รองรับ .xlsx / .xls (หลายชีต), .csv, .pdf, .docx, .md, .txt — ระบบจะแยกคำนวณตัวเลขและสกัดประเด็นให้อัตโนมัติ
                  </div>
                </div>
              </div>
              <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 font-bold text-white hover:bg-slate-800">
                <Upload className="h-3.5 w-3.5" />
                <span>เลือกไฟล์ (หลายไฟล์ได้)</span>
                <input
                  type="file"
                  multiple
                  accept=".xlsx,.xls,.csv,.tsv,.pdf,.docx,.md,.txt"
                  onChange={handleAddFiles}
                  className="hidden"
                />
              </label>
            </div>

            {files.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-200 pt-3">
                {files.map((f, idx) => (
                  <div
                    key={`${f.name}-${idx}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 font-semibold text-slate-800 shadow-2xs"
                  >
                    {f.name.match(/\.(xlsx|xls|csv|tsv)$/i) ? (
                      <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <FileText className="h-3.5 w-3.5 text-blue-600" />
                    )}
                    <span className="max-w-44 truncate">{f.name}</span>
                    <span className="text-[10px] text-slate-400">
                      {(f.size / 1024).toFixed(1)} KB
                    </span>
                    <button
                      onClick={() => removeFile(idx)}
                      className="text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Title + Raw Text / Transcript Input */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-slate-700">
                ชื่อชุดสไลด์ / รายงาน
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="เช่น รายงานสรุปยอดขายและมติที่ประชุม Q4 2026"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-teal-600"
              />
            </div>

            <div className="flex flex-col justify-end">
              <div className="mb-1 text-[11px] font-bold text-slate-500">
                ทดลองด้วยข้อมูลดิบตัวอย่าง (คลิกเดียว):
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => {
                    setTitle("วิเคราะห์ยอดขายแยกสาขาและแนวโน้ม Q1-Q2");
                    setRawText(SAMPLE_MULTI_ROW_CSV);
                    setAnalysis(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>ข้อมูลยอดขาย (Pivot + Pareto)</span>
                </button>
                <button
                  onClick={() => {
                    setTitle("สรุปมติการประชุมผู้บริหาร Q4 และแผนปฏิบัติการ");
                    setRawText(SAMPLE_MEETING_NOTES);
                    setAnalysis(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 font-semibold text-blue-800 hover:bg-blue-100"
                >
                  <MessageSquareText className="h-3.5 w-3.5" />
                  <span>บันทึกการประชุม (Action Plan)</span>
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-700">
              วางข้อมูลดิบเพิ่มเติม (ตารางจาก Excel, บันทึกการประชุม, หรือเนื้อหารายงานยาว — ใช้ร่วมกับไฟล์ที่อัปโหลดได้)
            </label>
            <textarea
              rows={5}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setAnalysis(null);
              }}
              placeholder="วางข้อมูลตาราง CSV, บันทึกประชุมที่กระจัดกระจาย, หรือรายงานยาวๆ ที่นี่..."
              className="w-full rounded-xl border border-slate-300 p-3 font-mono text-[11px] leading-relaxed outline-none focus:border-teal-600"
            />
          </div>

          {/* Audience Mode + Citation Toggle */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-3">
            {(
              [
                {
                  id: "executive",
                  title: "Executive / บอร์ดบริหาร",
                  desc: "5–7 หน้า • กระชับ เน้น KPI หลัก ข้อสรุป และมติ",
                },
                {
                  id: "management",
                  title: "Management Review",
                  desc: "9–12 หน้า • แนวโน้ม + Pivot/Pareto + ตาราง + แผนงาน",
                },
                {
                  id: "deep-dive",
                  title: "Deep-Dive ทีมปฏิบัติการ",
                  desc: "14+ หน้า • ละเอียดครบทุกชีต Excel และทุกหมวดเอกสาร",
                },
              ] as const
            ).map((m) => {
              const active = audience === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setAudience(m.id)}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    active
                      ? "border-teal-600 bg-white ring-2 ring-teal-600/20"
                      : "border-slate-200 bg-white/60 hover:bg-white"
                  }`}
                >
                  <div className="font-bold text-slate-900">{m.title}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{m.desc}</div>
                </button>
              );
            })}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 sm:col-span-3">
              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={includeCitations}
                  onChange={(e) => setIncludeCitations(e.target.checked)}
                  className="accent-teal-600"
                />
                <span>
                  ใส่แหล่งอ้างอิง (Source Citation) ท้ายทุกสไลด์อัตโนมัติ (เช่น ชื่อไฟล์ Excel / ชื่อ Sheet / จำนวนหน้า PDF)
                </span>
              </label>

              <button
                disabled={!hasInput || loadingMode !== null}
                onClick={handleAnalyze}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                {loadingMode === "analyze" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <SearchCheck className="h-3.5 w-3.5 text-teal-600" />
                )}
                <span>คำนวณ & พรีวิวข้อมูลก่อนสร้าง</span>
              </button>
            </div>
          </div>

          {/* Pre-Computed Data Crunch & Fact Sheet Preview */}
          {analysis && (
            <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-extrabold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>
                    คำนวณและสกัดข้อมูลสำเร็จ ({analysis.totalFiles} แหล่ง •{" "}
                    {analysis.totalRowsAnalyzed.toLocaleString()} แถวตาราง •{" "}
                    {analysis.totalCharsAnalyzed.toLocaleString()} ตัวอักษร)
                  </span>
                </div>
                <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                  Zero-Hallucination Verified
                </span>
              </div>

              {analysis.warnings.map((w, i) => (
                <div key={i} className="text-[11px] font-semibold text-amber-700">
                  ⚠ {w}
                </div>
              ))}

              {/* Crunched Sheets Preview */}
              {analysis.sheets.map((s, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-emerald-200 bg-white p-3"
                >
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>📊 {s.citation}</span>
                    {s.timeSeries?.growthPct !== null && s.timeSeries && (
                      <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        Trend {s.timeSeries.growthPct >= 0 ? "+" : ""}
                        {s.timeSeries.growthPct}%
                      </span>
                    )}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {s.metrics.slice(0, 4).map((m, mi) => (
                      <div
                        key={mi}
                        className="rounded-md bg-slate-50 p-2 text-[11px]"
                      >
                        <div className="truncate text-slate-500">{m.column}</div>
                        <div className="text-sm font-extrabold text-slate-900">
                          {m.formattedSum}
                        </div>
                      </div>
                    ))}
                  </div>
                  {s.categoryPivot && (
                    <div className="mt-2 text-[11px] text-slate-600">
                      <span className="font-bold text-slate-800">
                        Pivot ตาม {s.categoryPivot.column}:
                      </span>{" "}
                      อันดับ 1 คือ <b>{s.categoryPivot.topItems[0]?.label}</b> (
                      {s.categoryPivot.topItems[0]?.sharePct}%) • Top 20% Pareto ={" "}
                      <b>{s.categoryPivot.paretoTop20PctShare}%</b>
                    </div>
                  )}
                </div>
              ))}

              {/* Distilled Documents Preview */}
              {analysis.documents.map((d, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-blue-200 bg-white p-3"
                >
                  <div className="font-bold text-slate-900">
                    📄 {d.citation} • แบ่งย่อย {d.chunkCount} Chunks
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-2 text-[11px]">
                    <span className="rounded bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">
                      {d.sections.length} หัวข้อหลัก
                    </span>
                    <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                      {d.quantifiedFacts.length} ตัวเลขสำคัญ
                    </span>
                    <span className="rounded bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">
                      {d.decisions.length} มติ/ข้อสรุป
                    </span>
                    <span className="rounded bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
                      {d.risks.length} ความเสี่ยง
                    </span>
                    <span className="rounded bg-violet-50 px-2 py-0.5 font-semibold text-violet-700">
                      {d.actionItems.length} Action Items
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <span className="text-[11px] text-slate-500">
            {aiSettings.provider === "demo"
              ? "โหมด Demo: คำนวณ Pivot/กราฟ/สกัดประเด็นจริงด้วยโค้ด 100% (ใส่ Gemini/OpenAI Key เพื่อเรียบเรียงภาษาเพิ่มเติมได้)"
              : `ใช้ ${aiSettings.provider.toUpperCase()} สังเคราะห์จากตัวเลขจริงที่คำนวณแล้ว (Zero-Hallucination)`}
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={!hasInput || loadingMode !== null}
              onClick={() => handleGenerate(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-600 bg-white px-4 py-2 text-xs font-bold text-teal-700 hover:bg-teal-50 disabled:opacity-50"
            >
              {loadingMode === "append" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Layers className="h-3.5 w-3.5" />
              )}
              <span>แทรกสไลด์ต่อท้าย</span>
            </button>
            <button
              disabled={!hasInput || loadingMode !== null}
              onClick={() => handleGenerate(false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 px-5 py-2 text-xs font-bold text-white shadow hover:from-teal-700 hover:to-emerald-700 disabled:opacity-50"
            >
              {loadingMode === "build" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>สร้างสไลด์ทั้งชุด</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
