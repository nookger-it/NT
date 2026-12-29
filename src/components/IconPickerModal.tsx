"use client";

import React, { useState } from "react";
import { BUSINESS_ICONS, BusinessIconDef } from "@/lib/businessIcons";
import { useDeckStore } from "@/store/useDeckStore";
import { getThemeById } from "@/lib/themes";
import { Shapes, X } from "lucide-react";

interface IconPickerModalProps {
  open: boolean;
  onClose: () => void;
}

const CATEGORIES: { id: "all" | BusinessIconDef["category"]; label: string }[] = [
  { id: "all", label: "ทั้งหมด (36)" },
  { id: "strategy", label: "กลยุทธ์ & เป้าหมาย" },
  { id: "finance", label: "การเงิน & องค์กร" },
  { id: "people", label: "ลูกค้า & การตลาด" },
  { id: "tech", label: "เทคโนโลยี & ปฏิบัติการ" },
];

export const IconPickerModal: React.FC<IconPickerModalProps> = ({
  open,
  onClose,
}) => {
  const { deck, addIconElement } = useDeckStore();
  const theme = getThemeById(deck.themeId);
  const [cat, setCat] = useState<"all" | BusinessIconDef["category"]>("all");
  const [withBadgeBg, setWithBadgeBg] = useState(true);
  const [search, setSearch] = useState("");

  if (!open) return null;

  const filtered = BUSINESS_ICONS.filter((ic) => {
    if (cat !== "all" && ic.category !== cat) return false;
    if (
      search.trim() &&
      !ic.label.toLowerCase().includes(search.trim().toLowerCase()) &&
      !ic.id.toLowerCase().includes(search.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const handlePick = (iconId: string) => {
    addIconElement({
      iconName: iconId,
      color: withBadgeBg ? "#FFFFFF" : theme.primary,
      bgColor: withBadgeBg ? theme.primary : undefined,
      borderRadius: 24,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow">
              <Shapes className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                คลังไอคอนธุรกิจ (Business Icon Studio)
              </h3>
              <p className="text-[11px] text-slate-500">
                คลิกเพื่อวางลงสไลด์ ปรับสี/ขนาด/พื้นหลังได้อิสระ และส่งออกคมชัดเข้าไฟล์ .pptx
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

        {/* Filter Bar */}
        <div className="space-y-2.5 border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาไอคอน เช่น เป้าหมาย, เงิน, ทีม, AI, กราฟ..."
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-blue-600"
            />
            <label className="flex items-center gap-1.5 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={withBadgeBg}
                onChange={(e) => setWithBadgeBg(e.target.checked)}
                className="accent-blue-600"
              />
              <span>ใส่กรอบสีพื้นหลัง (Icon Badge)</span>
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                onClick={() => setCat(c.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  cat === c.id
                    ? "bg-blue-600 text-white"
                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Icon Grid */}
        <div className="grid flex-1 grid-cols-3 gap-2.5 overflow-y-auto p-5 sm:grid-cols-4">
          {filtered.map((ic) => (
            <button
              key={ic.id}
              onClick={() => handlePick(ic.id)}
              className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 p-3 text-center transition hover:border-blue-500 hover:bg-blue-50/40"
            >
              <div
                style={{
                  backgroundColor: withBadgeBg ? theme.primary : "transparent",
                  color: withBadgeBg ? "#FFFFFF" : theme.primary,
                }}
                className="flex h-11 w-11 items-center justify-center rounded-xl"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  dangerouslySetInnerHTML={{ __html: ic.paths.join("") }}
                />
              </div>
              <span className="text-[11px] font-semibold leading-tight text-slate-700">
                {ic.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
