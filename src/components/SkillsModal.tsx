"use client";

import React, { useState } from "react";
import { useDeckStore } from "@/store/useDeckStore";
import { PRESET_GITHUB_SKILL_URLS } from "@/lib/skills";
import {
  HoldToConfirmButton,
  SpringToggle,
} from "@/components/ui/MicroInteractions";
import {
  CheckCircle2,
  Code2,
  ExternalLink,
  GitBranch,
  Loader2,
  Plus,
  Puzzle,
  Trash2,
  Upload,
  X,
} from "lucide-react";

interface SkillsModalProps {
  open: boolean;
  onClose: () => void;
}

export const SkillsModal: React.FC<SkillsModalProps> = ({ open, onClose }) => {
  const { skills, toggleSkill, addCustomSkill, deleteSkill } = useDeckStore();

  const [view, setView] = useState<"library" | "github" | "create">("library");
  const [githubUrl, setGithubUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Create custom skill form
  const [customName, setCustomName] = useState("");
  const [customDesc, setCustomDesc] = useState("");
  const [customInstructions, setCustomInstructions] = useState("");

  if (!open) return null;

  const activeCount = skills.filter((s) => s.enabled).length;

  const handleImportGithub = async (targetUrl?: string) => {
    const urlToUse = (targetUrl ?? githubUrl).trim();
    if (!urlToUse) return;
    setImporting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/skills/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlToUse }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "นำเข้าไม่สำเร็จ");
      if (data.skill) {
        addCustomSkill(data.skill);
        setGithubUrl("");
        setStatusMsg(`นำเข้าสกิล "${data.skill.name}" และเปิดใช้งานเรียบร้อยแล้ว!`);
        setView("library");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setImporting(false);
    }
  };

  const handleUploadMdFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || "");
      const baseName = file.name.replace(/\.md$/i, "");
      const h1 = raw.match(/^#\s+(.+)$/m)?.[1] || baseName;
      addCustomSkill({
        name: h1.slice(0, 60),
        nameTh: h1.slice(0, 60),
        category: "custom",
        description: `อัปโหลดจากไฟล์ ${file.name}`,
        author: "Local Upload",
        instructions: raw.slice(0, 8000),
        enabled: true,
        badgeColor: "#8B5CF6",
      });
      setStatusMsg(`อัปโหลดสกิล "${h1}" และเปิดใช้งานเรียบร้อยแล้ว!`);
      setView("library");
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleCreateCustom = () => {
    if (!customName.trim() || !customInstructions.trim()) return;
    addCustomSkill({
      name: customName.trim(),
      nameTh: customName.trim(),
      category: "custom",
      description: customDesc.trim() || "สกิลเฉพาะทางที่สร้างขึ้นเอง",
      author: "Custom Skill",
      instructions: customInstructions.trim(),
      enabled: true,
      badgeColor: "#EC4899",
    });
    setCustomName("");
    setCustomDesc("");
    setCustomInstructions("");
    setStatusMsg("สร้างสกิลใหม่และเปิดใช้งานแล้ว!");
    setView("library");
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow">
              <Puzzle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                คลังสกิล AI Presentation (Skill Manager)
              </h2>
              <p className="text-xs text-slate-500">
                เปิด-ปิดสกิลระดับ Consulting หรือนำเข้าไฟล์ SKILL.md จาก GitHub มาใช้ควบคุม AI ได้ทันที ({activeCount} สกิลเปิดใช้อยู่)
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

        {/* Sub-nav */}
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-6 py-2.5 text-xs">
          <button
            onClick={() => setView("library")}
            className={`rounded-lg px-3 py-1.5 font-bold transition ${
              view === "library"
                ? "bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            สกิลทั้งหมด ({skills.length})
          </button>
          <button
            onClick={() => setView("github")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition ${
              view === "github"
                ? "bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>นำเข้าจาก GitHub / .md</span>
          </button>
          <button
            onClick={() => setView("create")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition ${
              view === "create"
                ? "bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>เขียนสกิลเอง</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {statusMsg && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>{statusMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          {view === "library" && (
            <div className="space-y-3">
              {skills.map((skill) => {
                const isExpanded = expandedId === skill.id;
                return (
                  <div
                    key={skill.id}
                    className={`rounded-xl border p-4 transition ${
                      skill.enabled
                        ? "border-indigo-300 bg-indigo-50/30"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: skill.badgeColor }}
                          />
                          <h3 className="text-sm font-bold text-slate-900">
                            {skill.nameTh}
                          </h3>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-500">
                            {skill.category}
                          </span>
                          {!skill.isBuiltIn && (
                            <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                              Custom
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {skill.description}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                          <span>โดย {skill.author}</span>
                          {skill.sourceUrl && (
                            <a
                              href={skill.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
                            >
                              <span>ดูต้นทาง</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          <button
                            onClick={() =>
                              setExpandedId(isExpanded ? null : skill.id)
                            }
                            className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-slate-800"
                          >
                            <Code2 className="h-3 w-3" />
                            <span>{isExpanded ? "ซ่อนคำสั่งสกิล" : "ดูคำสั่งสกิล (Prompt)"}</span>
                          </button>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {!skill.isBuiltIn && (
                          <HoldToConfirmButton
                            label="ลบ"
                            holdingLabel="กดค้าง..."
                            durationMs={900}
                            onConfirm={() => deleteSkill(skill.id)}
                            icon={<Trash2 className="h-3.5 w-3.5" />}
                            className="!px-2 !py-1 !text-[11px]"
                          />
                        )}
                        <SpringToggle
                          checked={skill.enabled}
                          onChange={() => toggleSkill(skill.id)}
                          colorClass="bg-indigo-600"
                          ariaLabel={`Toggle ${skill.name}`}
                        />
                      </div>
                    </div>

                    {isExpanded && (
                      <pre className="mt-3 max-h-44 overflow-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-200">
                        {skill.instructions}
                      </pre>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {view === "github" && (
            <div className="space-y-5 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="font-bold text-slate-900">
                  นำเข้าสกิลจาก GitHub URL (ไฟล์ SKILL.md)
                </div>
                <p className="mt-1 text-slate-500">
                  วางลิงก์ไฟล์ `SKILL.md` หรือลิงก์โฟลเดอร์สกิลจาก GitHub ระบบจะดึงคำสั่งมาฝังเป็น AI Skill ให้ทันที
                </p>
                <div className="mt-3 flex gap-2">
                  <input
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/anthropics/skills/blob/main/skills/pptx/SKILL.md"
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-600"
                  />
                  <button
                    disabled={importing || !githubUrl.trim()}
                    onClick={() => handleImportGithub()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {importing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <GitBranch className="h-4 w-4" />
                    )}
                    <span>ดึงสกิล</span>
                  </button>
                </div>
                {/* #5 Inline Validation for GitHub URL */}
                {githubUrl.trim().length > 0 && (
                  <div
                    className={`mt-1.5 text-[11px] font-semibold ${
                      /^https:\/\/(github\.com|raw\.githubusercontent\.com)\//i.test(
                        githubUrl.trim()
                      )
                        ? "text-emerald-700"
                        : "text-rose-600"
                    }`}
                  >
                    {/^https:\/\/(github\.com|raw\.githubusercontent\.com)\//i.test(
                      githubUrl.trim()
                    )
                      ? "✓ รูปแบบลิงก์ GitHub ถูกต้องพร้อมดึงไฟล์ SKILL.md"
                      : "✗ กรุณาใส่ลิงก์ที่ขึ้นต้นด้วย https://github.com/ หรือ https://raw.githubusercontent.com/"}
                  </div>
                )}

                <div className="mt-3">
                  <div className="mb-1.5 text-[11px] font-bold text-slate-500">
                    ลิงก์สกิลยอดนิยมบน GitHub (คลิกเพื่อนำเข้าทันที):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {PRESET_GITHUB_SKILL_URLS.map((preset) => (
                      <button
                        key={preset.url}
                        disabled={importing}
                        onClick={() => {
                          setGithubUrl(preset.url);
                          handleImportGithub(preset.url);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        <GitBranch className="h-3.5 w-3.5" />
                        <span>{preset.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center">
                <Upload className="mx-auto h-7 w-7 text-slate-400" />
                <div className="mt-2 font-bold text-slate-800">
                  หรืออัปโหลดไฟล์ SKILL.md จากเครื่องของคุณ
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  รองรับไฟล์ .md และ .txt (เช่น สกิลบริษัท คู่มือแบรนด์ หรือ Prompt เฉพาะสายธุรกิจ)
                </p>
                <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 font-bold text-white hover:bg-slate-800">
                  <Upload className="h-3.5 w-3.5" />
                  <span>เลือกไฟล์ .md</span>
                  <input
                    type="file"
                    accept=".md,.txt,text/markdown,text/plain"
                    onChange={handleUploadMdFile}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}

          {view === "create" && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  ชื่อสกิลธุรกิจ
                </label>
                <input
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="เช่น สกิลทำสไลด์เสนอโครงการอสังหาริมทรัพย์"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-indigo-600"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  คำอธิบายสั้นๆ
                </label>
                <input
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  placeholder="เน้น IRR, Payback Period, ทำเลที่ตั้ง และกลุ่มผู้ซื้อเป้าหมาย"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-indigo-600"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  คำสั่งควบคุม AI (Skill Instructions / Markdown)
                </label>
                <textarea
                  rows={8}
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  placeholder={`# Real Estate Proposal Skill\n- Always include IRR, Yield %, and Payback Period in KPI cards.\n- Compare nearby competitors by price per sq.m.\n- Keep tone formal and trustworthy for investors.`}
                  className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs outline-none focus:border-indigo-600"
                />
              </div>
              <button
                disabled={!customName.trim() || !customInstructions.trim()}
                onClick={handleCreateCustom}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                <span>บันทึกและเปิดใช้งานสกิล</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3 text-xs">
          <span className="text-slate-500">
            สกิลที่เปิดไว้จะถูกส่งเข้า AI อัตโนมัติทั้งตอนสร้าง Deck ใหม่และใน AI Copilot
          </span>
          <button
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white hover:bg-slate-800"
          >
            เสร็จสิ้น
          </button>
        </div>
      </div>
    </div>
  );
};
