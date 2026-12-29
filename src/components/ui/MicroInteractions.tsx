"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Minus, Plus, RefreshCw, ShieldCheck } from "lucide-react";

/* #2 Spring Toggle */
export const SpringToggle: React.FC<{
  checked: boolean;
  onChange: () => void;
  colorClass?: string;
  size?: "sm" | "md";
  ariaLabel?: string;
}> = ({
  checked,
  onChange,
  colorClass = "bg-blue-600",
  size = "md",
  ariaLabel = "Toggle",
}) => {
  const track = size === "sm" ? "h-5 w-9" : "h-6 w-11";
  const thumb = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  const shift =
    size === "sm"
      ? checked
        ? "translate-x-4.5"
        : "translate-x-1"
      : checked
        ? "translate-x-6"
        : "translate-x-1";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onChange}
      className={`relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 ${track} ${
        checked ? colorClass : "bg-slate-300"
      }`}
    >
      <span
        className={`inline-block transform rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${thumb} ${shift}`}
      />
    </button>
  );
};

/* #3 Quantity Stepper */
export const QuantityStepper: React.FC<{
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (next: number) => void;
}> = ({ value, min, max, step = 1, suffix = "", onChange }) => {
  const [bump, setBump] = useState(false);

  const trigger = (next: number) => {
    const clamped = Math.max(min, Math.min(max, next));
    if (clamped === value) return;
    onChange(clamped);
    setBump(false);
    requestAnimationFrame(() => setBump(true));
  };

  return (
    <div className="inline-flex items-center overflow-hidden rounded-xl border border-slate-300 bg-white shadow-2xs">
      <button
        type="button"
        disabled={value <= min}
        onClick={() => trigger(value - step)}
        className="flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-30"
        aria-label="ลดจำนวน"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span
        className={`min-w-14 px-2 text-center text-xs font-extrabold text-slate-900 ${
          bump ? "animate-badge-bump" : ""
        }`}
      >
        {value}
        {suffix}
      </span>
      <button
        type="button"
        disabled={value >= max}
        onClick={() => trigger(value + step)}
        className="flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-30"
        aria-label="เพิ่มจำนวน"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

/* #10 Badge Bump */
export const BadgeBump: React.FC<{
  value: string | number;
  className?: string;
}> = ({ value, className = "" }) => {
  const [animKey, setAnimKey] = useState(0);
  const prevRef = useRef(value);

  useEffect(() => {
    if (prevRef.current !== value) {
      prevRef.current = value;
      setAnimKey((k) => k + 1);
    }
  }, [value]);

  return (
    <span key={animKey} className={`inline-block animate-badge-bump ${className}`}>
      {value}
    </span>
  );
};

/* #12 Hold to Confirm (Prevents accidental deletion!) */
export const HoldToConfirmButton: React.FC<{
  label: string;
  holdingLabel?: string;
  durationMs?: number;
  onConfirm: () => void;
  className?: string;
  icon?: React.ReactNode;
}> = ({
  label,
  holdingLabel = "กดค้างเพื่อยืนยัน...",
  durationMs = 1100,
  onConfirm,
  className = "",
  icon,
}) => {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const confirmedRef = useRef(false);

  const stop = () => {
    setHolding(false);
    setProgress(0);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const start = (e: React.PointerEvent) => {
    e.stopPropagation();
    confirmedRef.current = false;
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        if (!confirmedRef.current) {
          confirmedRef.current = true;
          stop();
          onConfirm();
        }
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <button
      type="button"
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      style={{ touchAction: "none" }}
      className={`relative inline-flex select-none items-center justify-center gap-1.5 overflow-hidden rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:border-rose-300 hover:bg-rose-50 ${className}`}
      title="กดค้างไว้ 1 วินาทีเพื่อยืนยันการลบ (กันกดพลาด)"
    >
      <span
        style={{ width: `${progress}%` }}
        className="pointer-events-none absolute inset-y-0 left-0 bg-rose-600/90 transition-none"
      />
      <span
        className={`relative z-10 inline-flex items-center gap-1.5 ${
          progress > 45 ? "text-white" : ""
        }`}
      >
        {icon}
        <span>{holding ? holdingLabel : label}</span>
      </span>
    </button>
  );
};

/* #8 Skeleton Loading List */
export const SkeletonCardList: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="space-y-2.5">
    {Array.from({ length: rows }).map((_, i) => (
      <div
        key={i}
        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
      >
        <div className="flex-1 space-y-2">
          <div className="skeleton-shimmer h-4 w-2/5 rounded-md" />
          <div className="skeleton-shimmer h-3 w-3/5 rounded-md" />
        </div>
        <div className="flex gap-2">
          <div className="skeleton-shimmer h-7 w-16 rounded-lg" />
          <div className="skeleton-shimmer h-7 w-16 rounded-lg" />
        </div>
      </div>
    ))}
  </div>
);

/* #6 Key / Password Strength & Format Meter */
export const ApiKeyStrengthMeter: React.FC<{
  provider: "gemini" | "openai";
  value: string;
  serverConnected?: boolean;
}> = ({ provider, value, serverConnected }) => {
  const trimmed = value.trim();

  if (!trimmed && serverConnected) {
    return (
      <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>พร้อมใช้งานด้วยคีย์เซิร์ฟเวอร์ (.env.local) ที่เข้ารหัสแล้ว</span>
      </div>
    );
  }

  if (!trimmed) {
    return (
      <div className="mt-1.5 text-[11px] text-slate-400">
        กรุณากรอก API Key เพื่อตรวจรูปแบบและความปลอดภัยแบบเรียลไทม์
      </div>
    );
  }

  const validPrefix =
    provider === "gemini"
      ? trimmed.startsWith("AIza") || trimmed.startsWith("AQ.")
      : trimmed.startsWith("sk-");
  const hasGoodLen = trimmed.length >= 30;
  const hasNoSpaces = !/\s/.test(trimmed);

  const score =
    (validPrefix ? 2 : 0) + (hasGoodLen ? 1 : 0) + (hasNoSpaces ? 1 : 0);

  const label =
    score >= 4
      ? "รูปแบบคีย์ถูกต้องและปลอดภัยพร้อมใช้"
      : score >= 2
        ? "คีย์ยังไม่ครบหรือรูปแบบไม่ตรงมาตรฐาน"
        : provider === "gemini"
          ? "คีย์ Gemini ควรขึ้นต้นด้วย AIza... หรือ AQ...."
          : "คีย์ OpenAI ควรขึ้นต้นด้วย sk-...";

  const barColor =
    score >= 4
      ? "bg-emerald-500"
      : score >= 2
        ? "bg-amber-500"
        : "bg-rose-500";

  return (
    <div className="mt-2 space-y-1">
      <div className="grid grid-cols-4 gap-1">
        {[1, 2, 3, 4].map((lvl) => (
          <div
            key={lvl}
            className={`h-1.5 rounded-full transition-colors ${
              score >= lvl ? barColor : "bg-slate-200"
            }`}
          />
        ))}
      </div>
      <div
        className={`flex items-center gap-1 text-[11px] font-semibold ${
          score >= 4
            ? "text-emerald-700"
            : score >= 2
              ? "text-amber-700"
              : "text-rose-600"
        }`}
      >
        {score >= 4 && <Check className="h-3 w-3" />}
        <span>{label}</span>
      </div>
    </div>
  );
};

/* #15 Pull to Refresh Container */
export const PullToRefreshArea: React.FC<{
  onRefresh: () => Promise<void> | void;
  refreshing?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ onRefresh, refreshing = false, className = "", children }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const startYRef = useRef<number | null>(null);
  const [pullDist, setPullDist] = useState(0);

  const onPointerDown = (e: React.PointerEvent) => {
    const el = containerRef.current;
    if (!el || el.scrollTop > 2) return;
    startYRef.current = e.clientY;
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (startYRef.current === null) return;
    const el = containerRef.current;
    if (!el || el.scrollTop > 2) {
      startYRef.current = null;
      setPullDist(0);
      return;
    }
    const delta = e.clientY - startYRef.current;
    if (delta > 0) {
      setPullDist(Math.min(72, delta * 0.5));
    }
  };

  const onPointerEnd = () => {
    if (pullDist >= 48 && !refreshing) {
      onRefresh();
    }
    startYRef.current = null;
    setPullDist(0);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      className={`relative overflow-y-auto ${className}`}
    >
      {(pullDist > 8 || refreshing) && (
        <div
          style={{ height: refreshing ? "36px" : `${pullDist}px` }}
          className="flex items-center justify-center gap-1.5 overflow-hidden text-[11px] font-semibold text-blue-600 transition-all"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            style={{
              transform: refreshing ? undefined : `rotate(${pullDist * 4}deg)`,
            }}
          />
          <span>
            {refreshing
              ? "กำลังอัปเดตข้อมูลล่าสุด..."
              : pullDist >= 48
                ? "ปล่อยเพื่อรีเฟรชข้อมูล"
                : "ดึงลงเพื่อรีเฟรช"}
          </span>
        </div>
      )}
      {children}
    </div>
  );
};
