"use client";

import React, { useEffect } from "react";
import { useDeckStore } from "@/store/useDeckStore";
import { CheckCircle2, Info, RotateCcw, X } from "lucide-react";

export const UndoToastBar: React.FC = () => {
  const { toast, clearToast, undo } = useDeckStore();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      clearToast();
    }, 5000);
    return () => clearTimeout(timer);
  }, [toast, clearToast]);

  if (!toast) return null;

  return (
    <div
      key={toast.id}
      className="no-print animate-toast-in fixed bottom-20 left-1/2 z-[120] w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-xl bg-slate-900 text-white shadow-2xl ring-1 ring-white/15 md:bottom-14"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          {toast.tone === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-sky-400" />
          )}
          <span className="truncate font-semibold">{toast.message}</span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {toast.canUndo && (
            <button
              onClick={() => {
                undo();
                clearToast();
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-500"
            >
              <RotateCcw className="h-3 w-3" />
              <span>เลิกทำ (Undo)</span>
            </button>
          )}
          <button
            onClick={clearToast}
            className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="ปิดการแจ้งเตือน"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div className="h-1 w-full bg-white/10">
        <div className="animate-toast-bar h-full bg-blue-500" />
      </div>
    </div>
  );
};
