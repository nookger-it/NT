"use client";

import React from "react";
import { useDeckStore } from "@/store/useDeckStore";
import { AIProvider } from "@/types/presentation";
import { ApiKeyStrengthMeter } from "@/components/ui/MicroInteractions";
import { Check, KeyRound, ShieldCheck, X } from "lucide-react";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

const DEFAULT_MODELS: Record<AIProvider, string[]> = {
  demo: ["smart-template-v1"],
  gemini: [
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
    "gemini-flash-latest",
    "gemini-3.1-pro-preview",
  ],
  openai: ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini"],
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
}) => {
  const { aiSettings, serverAiConnected, updateAISettings } = useDeckStore();

  if (!open) return null;

  const selectProvider = (provider: AIProvider) => {
    updateAISettings({
      provider,
      model: DEFAULT_MODELS[provider][0],
    });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                ตั้งค่าเครื่องมือ AI (Bring Your Own Key)
              </h3>
              <p className="text-[11px] text-slate-500">
                ใช้งานได้ฟรีทันทีในโหมด Demo หรือใส่คีย์ Gemini / OpenAI เพื่อสร้างเนื้อหาสด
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

        <div className="space-y-4 p-5 text-xs">
          <div>
            <label className="mb-2 block font-bold text-slate-700">
              เลือกผู้ให้บริการ AI
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "demo", label: "Demo Mode", desc: "ไม่ต้องใช้คีย์" },
                  { id: "gemini", label: "Google Gemini", desc: "แนะนำ / เร็วมาก" },
                  { id: "openai", label: "OpenAI GPT", desc: "GPT-4o / Mini" },
                ] as const
              ).map((p) => {
                const active = aiSettings.provider === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => selectProvider(p.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? "border-blue-600 bg-blue-50/60 ring-2 ring-blue-600/20"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="font-bold text-slate-900">{p.label}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{p.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {aiSettings.provider !== "demo" && (
            <>
              {((aiSettings.provider === "gemini" && serverAiConnected.gemini) ||
                (aiSettings.provider === "openai" && serverAiConnected.openai)) && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                  <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    เชื่อมต่อ API Key จากเซิร์ฟเวอร์ (.env.local) เรียบร้อยแล้ว — ใช้งานได้ทันทีโดยไม่ต้องกรอกซ้ำ
                  </span>
                </div>
              )}

              <div>
                <label className="mb-1.5 block font-bold text-slate-700">
                  API Key ({aiSettings.provider === "gemini" ? "Google Gemini / AI Studio" : "OpenAI Platform"})
                </label>
                <input
                  type="password"
                  value={aiSettings.apiKey}
                  onChange={(e) => updateAISettings({ apiKey: e.target.value })}
                  placeholder={
                    aiSettings.provider === "gemini" && serverAiConnected.gemini
                      ? "กำลังใช้คีย์จากเซิร์ฟเวอร์ (.env.local) — ว่างไว้ได้เลย"
                      : aiSettings.provider === "gemini"
                        ? "AIzaSy... หรือ AQ...."
                        : "sk-proj-..."
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs outline-none focus:border-blue-600"
                />
                <ApiKeyStrengthMeter
                  provider={aiSettings.provider}
                  value={aiSettings.apiKey}
                  serverConnected={
                    aiSettings.provider === "gemini"
                      ? serverAiConnected.gemini
                      : serverAiConnected.openai
                  }
                />
              </div>

              <div>
                <label className="mb-1.5 block font-bold text-slate-700">
                  เลือกโมเดล (Model)
                </label>
                <select
                  value={aiSettings.model}
                  onChange={(e) => updateAISettings({ model: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800"
                >
                  {DEFAULT_MODELS[aiSettings.provider].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              คีย์ของคุณจะถูกบันทึกไว้ในเบราว์เซอร์ของคุณเอง (localStorage) เท่านั้น
              และส่งตรงผ่าน API Route เพื่อเรียกผู้ให้บริการ AI โดยไม่เก็บลงฐานข้อมูลภายนอก
            </span>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            <Check className="h-3.5 w-3.5" />
            <span>บันทึกและปิด</span>
          </button>
        </div>
      </div>
    </div>
  );
};
