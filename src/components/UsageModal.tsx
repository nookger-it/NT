"use client";

import React, { useCallback, useEffect, useState } from "react";
import { UsageDashboardSummary, UsageFeature } from "@/lib/usageTracker";
import {
  HoldToConfirmButton,
  PullToRefreshArea,
  SkeletonCardList,
} from "@/components/ui/MicroInteractions";
import {
  Activity,
  AlertTriangle,
  Check,
  Coins,
  Cpu,
  RefreshCw,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";

interface UsageModalProps {
  open: boolean;
  onClose: () => void;
  onUsageUpdated?: (summary: UsageDashboardSummary) => void;
}

const FEATURE_LABELS: Record<UsageFeature, string> = {
  outline: "สร้างโครงเรื่อง (Outline)",
  deck: "สร้างสไลด์ทั้งชุด (AI Deck)",
  "copilot-rewrite": "Copilot เกลา/แปลข้อความ",
  "copilot-slide": "Copilot สร้างสไลด์ 1 หน้า",
  "raw-data-ingest": "ข้อมูลดิบ→สไลด์ (Excel/PDF)",
  "pptx-refresh": "โคลน & อัปเดต .pptx",
  "ai-image": "AI สร้างภาพประกอบ (Gemini Image)",
  other: "อื่นๆ",
};

function fmtTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export const UsageModal: React.FC<UsageModalProps> = ({
  open,
  onClose,
  onUsageUpdated,
}) => {
  const [summary, setSummary] = useState<UsageDashboardSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Editable budget fields
  const [maxTokens, setMaxTokens] = useState("0");
  const [maxThb, setMaxThb] = useState("0");
  const [blockOnLimit, setBlockOnLimit] = useState(false);

  const loadUsage = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/usage", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as UsageDashboardSummary;
        setSummary(data);
        setMaxTokens(String(data.budget.maxTokensLimit || 0));
        setMaxThb(String(data.budget.maxThbLimit || 0));
        setBlockOnLimit(Boolean(data.budget.blockOnLimit));
        onUsageUpdated?.(data);
      }
    } finally {
      setLoading(false);
    }
  }, [onUsageUpdated]);

  useEffect(() => {
    if (open) {
      loadUsage();
    }
  }, [open, loadUsage]);

  if (!open) return null;

  const handleSaveBudget = async () => {
    setSaving(true);
    setSavedNotice(false);
    try {
      const res = await fetch("/api/usage", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maxTokensLimit: Math.max(0, Number(maxTokens) || 0),
          maxThbLimit: Math.max(0, Number(maxThb) || 0),
          blockOnLimit,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as UsageDashboardSummary;
        setSummary(data);
        onUsageUpdated?.(data);
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2500);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResetLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/usage", { method: "DELETE" });
      if (res.ok) {
        const data = (await res.json()) as UsageDashboardSummary;
        setSummary(data);
        onUsageUpdated?.(data);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-cyan-600 text-white shadow">
              <Coins className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Token & Credit Usage Tracker (หลังบ้าน)
              </h2>
              <p className="text-xs text-slate-500">
                นับ Token จริงจาก Gemini / OpenAI API บันทึกถาวรฝั่งเซิร์ฟเวอร์ พร้อมคำนวณงบประมาณและตั้งวงเงินล็อกอัตโนมัติ
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={loadUsage}
              disabled={loading}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
              title="รีเฟรชข้อมูล"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body with #15 Pull to Refresh & #8 Skeleton */}
        <PullToRefreshArea
          onRefresh={loadUsage}
          refreshing={loading}
          className="flex-1 space-y-5 p-6 text-xs"
        >
          {loading && !summary ? (
            <SkeletonCardList rows={4} />
          ) : null}
          {summary?.limitStatus.exceeded && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 font-bold text-rose-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                ใช้งานครบวงเงินที่ตั้งไว้แล้ว!{" "}
                {summary.budget.blockOnLimit
                  ? "ระบบกำลังหยุดการเรียก AI ชั่วคราว (เพิ่มวงเงินหรือล้างยอดด้านล่างเพื่อใช้งานต่อ)"
                  : "แนะนำให้ตรวจสอบงบหรือเพิ่มวงเงิน"}
              </span>
            </div>
          )}

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="text-[11px] font-bold text-slate-500">
                โทเคนวันนี้ (Today)
              </div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">
                {fmtTokens(summary?.today.totalTokens ?? 0)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                In {fmtTokens(summary?.today.promptTokens ?? 0)} / Out{" "}
                {fmtTokens(summary?.today.completionTokens ?? 0)}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="text-[11px] font-bold text-slate-500">
                โทเคนสะสมทั้งหมด
              </div>
              <div className="mt-1 text-2xl font-extrabold text-blue-700">
                {fmtTokens(summary?.allTime.totalTokens ?? 0)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                {summary?.allTime.calls ?? 0} ครั้งที่เรียก AI จริง
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
              <div className="text-[11px] font-bold text-emerald-700">
                ประมาณการค่าใช้จ่าย (บาท)
              </div>
              <div className="mt-1 text-2xl font-extrabold text-emerald-800">
                ฿{(summary?.allTime.estimatedThb ?? 0).toFixed(2)}
              </div>
              <div className="mt-0.5 text-[11px] text-emerald-700/80">
                ≈ ${(summary?.allTime.estimatedUsd ?? 0).toFixed(4)} USD
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="text-[11px] font-bold text-slate-500">
                ค่าใช้จ่ายวันนี้
              </div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">
                ฿{(summary?.today.estimatedThb ?? 0).toFixed(2)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                {summary?.today.calls ?? 0} ครั้งวันนี้
              </div>
            </div>
          </div>

          {/* Budget & Credit Guard */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold text-slate-900">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                <span>ตั้งวงเงิน / โควต้าเครดิต (Credit Budget Guard)</span>
              </div>
              {savedNotice && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  <Check className="h-3 w-3" /> บันทึกวงเงินแล้ว
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-semibold text-slate-600">
                  จำกัดโทเคนสูงสุด (0 = ไม่จำกัด)
                </label>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={maxTokens}
                  onChange={(e) => setMaxTokens(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-600">
                  จำกัดงบสูงสุด (บาท, 0 = ไม่จำกัด)
                </label>
                <input
                  type="number"
                  min={0}
                  step={10}
                  value={maxThb}
                  onChange={(e) => setMaxThb(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                />
              </div>
              <div className="flex flex-col justify-end gap-2">
                <label className="flex items-center gap-2 font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={blockOnLimit}
                    onChange={(e) => setBlockOnLimit(e.target.checked)}
                    className="accent-rose-600"
                  />
                  <span>หยุดเรียก AI อัตโนมัติเมื่อครบวงเงิน</span>
                </label>
                <button
                  disabled={saving}
                  onClick={handleSaveBudget}
                  className="rounded-lg bg-slate-900 py-1.5 font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  บันทึกวงเงิน
                </button>
              </div>
            </div>

            {/* Progress Bars when limit is set */}
            {summary &&
              (summary.budget.maxTokensLimit > 0 ||
                summary.budget.maxThbLimit > 0) && (
                <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
                  {summary.budget.maxTokensLimit > 0 && (
                    <div>
                      <div className="mb-1 flex justify-between text-[11px] font-semibold">
                        <span>โควต้าโทเคน</span>
                        <span>
                          {summary.allTime.totalTokens.toLocaleString()} /{" "}
                          {summary.budget.maxTokensLimit.toLocaleString()} (
                          {summary.limitStatus.tokenPct}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                        <div
                          style={{ width: `${summary.limitStatus.tokenPct}%` }}
                          className={`h-full rounded-full ${
                            summary.limitStatus.tokenPct >= 90
                              ? "bg-rose-500"
                              : summary.limitStatus.tokenPct >= 70
                                ? "bg-amber-500"
                                : "bg-emerald-500"
                          }`}
                        />
                      </div>
                    </div>
                  )}
                  {summary.budget.maxThbLimit > 0 && (
                    <div>
                      <div className="mb-1 flex justify-between text-[11px] font-semibold">
                        <span>งบประมาณ (บาท)</span>
                        <span>
                          ฿{summary.allTime.estimatedThb.toFixed(2)} / ฿
                          {summary.budget.maxThbLimit.toFixed(2)} (
                          {summary.limitStatus.thbPct}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                        <div
                          style={{ width: `${summary.limitStatus.thbPct}%` }}
                          className={`h-full rounded-full ${
                            summary.limitStatus.thbPct >= 90
                              ? "bg-rose-500"
                              : summary.limitStatus.thbPct >= 70
                                ? "bg-amber-500"
                                : "bg-blue-600"
                          }`}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
          </div>

          {/* Breakdown by Model & Feature */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="mb-2.5 flex items-center gap-1.5 font-bold text-slate-800">
                <Cpu className="h-4 w-4 text-blue-600" />
                <span>แยกตามโมเดล (By Model)</span>
              </div>
              {summary?.byModel.length ? (
                <div className="space-y-2">
                  {summary.byModel.map((m) => (
                    <div
                      key={`${m.provider}-${m.model}`}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2"
                    >
                      <div>
                        <div className="font-bold text-slate-900">{m.model}</div>
                        <div className="text-[10px] uppercase text-slate-400">
                          {m.provider} • {m.calls} ครั้ง
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-slate-800">
                          {fmtTokens(m.totalTokens)} tok
                        </div>
                        <div className="text-[11px] font-semibold text-emerald-700">
                          ฿{m.estimatedThb.toFixed(3)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-4 text-center text-slate-400">
                  ยังไม่มีประวัติการเรียก AI
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="mb-2.5 flex items-center gap-1.5 font-bold text-slate-800">
                <Activity className="h-4 w-4 text-indigo-600" />
                <span>แยกตามฟีเจอร์ (By Feature)</span>
              </div>
              {summary?.byFeature.length ? (
                <div className="space-y-2">
                  {summary.byFeature.map((f) => (
                    <div
                      key={f.feature}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          {FEATURE_LABELS[f.feature] || f.feature}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {f.calls} ครั้ง
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-slate-800">
                          {fmtTokens(f.totalTokens)} tok
                        </div>
                        <div className="text-[11px] font-semibold text-emerald-700">
                          ฿{f.estimatedThb.toFixed(3)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-4 text-center text-slate-400">
                  ยังไม่มีประวัติการเรียก AI
                </div>
              )}
            </div>
          </div>

          {/* Recent Call Logs Table */}
          <div>
            <div className="mb-2 font-bold text-slate-800">
              ประวัติการเรียก AI ล่าสุด (Recent API Calls)
            </div>
            <div className="max-h-56 overflow-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-left text-[11px]">
                <thead className="sticky top-0 bg-slate-100 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-bold">เวลา</th>
                    <th className="px-3 py-2 font-bold">ฟีเจอร์</th>
                    <th className="px-3 py-2 font-bold">โมเดล</th>
                    <th className="px-3 py-2 text-right font-bold">In / Out</th>
                    <th className="px-3 py-2 text-right font-bold">รวม Token</th>
                    <th className="px-3 py-2 text-right font-bold">ประมาณการ</th>
                    <th className="px-3 py-2 text-right font-bold">เวลาตอบ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary?.recentLogs.length ? (
                    summary.recentLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-mono text-slate-500">
                          {new Date(log.timestamp).toLocaleTimeString("th-TH", {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </td>
                        <td className="px-3 py-2 font-semibold text-slate-800">
                          {FEATURE_LABELS[log.feature] || log.feature}
                        </td>
                        <td className="px-3 py-2 font-mono text-slate-600">
                          {log.model}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-slate-500">
                          {log.promptTokens.toLocaleString()} /{" "}
                          {log.completionTokens.toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-slate-900">
                          {log.totalTokens.toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-semibold text-emerald-700">
                          ฿{log.estimatedThb.toFixed(4)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-slate-400">
                          {(log.durationMs / 1000).toFixed(1)}s
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-3 py-6 text-center text-slate-400"
                      >
                        ลองกด &ldquo;สร้างด้วย AI&rdquo; หรือใช้ &ldquo;AI ช่วย&rdquo; เพื่อเริ่มบันทึก Token จริงครับ
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </PullToRefreshArea>

        {/* Footer with #12 Hold to Confirm */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3 text-xs">
          <HoldToConfirmButton
            label="กดค้างเพื่อล้างประวัติ Token"
            holdingLabel="กำลังยืนยันการล้าง..."
            durationMs={1200}
            onConfirm={handleResetLogs}
            icon={<Trash2 className="h-3.5 w-3.5" />}
          />
          <span className="hidden text-[11px] text-slate-400 sm:inline">
            บันทึกถาวรบน Supabase PostgreSQL • อัตราคำนวณประมาณการ 34.5 ฿/USD
          </span>
          <button
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white hover:bg-slate-800"
          >
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
};
