"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useDeckStore } from "@/store/useDeckStore";
import { PresentationDeck } from "@/types/presentation";
import {
  HoldToConfirmButton,
  PullToRefreshArea,
  SkeletonCardList,
} from "@/components/ui/MicroInteractions";
import {
  Check,
  Cloud,
  CloudUpload,
  Copy,
  ExternalLink,
  FolderOpen,
  Globe,
  Loader2,
  Lock,
  Trash2,
  X,
} from "lucide-react";

interface CloudDeckItem {
  id: string;
  shareSlug: string;
  isPublic: boolean;
  title: string;
  subtitle: string;
  framework: string;
  slideCount: number;
  updatedAt: string;
}

interface CloudDecksModalProps {
  open: boolean;
  onClose: () => void;
}

export const CloudDecksModal: React.FC<CloudDecksModalProps> = ({
  open,
  onClose,
}) => {
  const { deck, setDeck, showToast } = useDeckStore();
  const [items, setItems] = useState<CloudDeckItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDecks = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/decks", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "โหลดรายการไม่สำเร็จ");
      setItems(data.decks || []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "เชื่อมต่อ Supabase ไม่ได้");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setStatusMsg(null);
      loadDecks();
    }
  }, [open, loadDecks]);

  if (!open) return null;

  const handleSaveCurrent = async () => {
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/decks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deck, isPublic: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "บันทึกไม่สำเร็จ");
      setStatusMsg(
        `บันทึก "${deck.title}" ขึ้น Supabase Cloud แล้ว! สามารถกดคัดลอกลิงก์แชร์ได้ทันที`
      );
      await loadDecks();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "บันทึกไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  const handleOpenDeck = async (id: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/decks/${encodeURIComponent(id)}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "เปิดโปรเจกต์ไม่สำเร็จ");
      if (data.deck) {
        setDeck(data.deck as PresentationDeck, true);
        onClose();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "เปิดโปรเจกต์ไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  // #9 Optimistic UI for toggling public/private
  const handleTogglePublic = async (item: CloudDeckItem) => {
    const nextPublic = !item.isPublic;
    setItems((prev) =>
      prev.map((x) => (x.id === item.id ? { ...x, isPublic: nextPublic } : x))
    );
    showToast({
      message: nextPublic ? "เปิดลิงก์แชร์สาธารณะแล้ว" : "เปลี่ยนเป็นโหมดส่วนตัวแล้ว",
      tone: "success",
    });
    try {
      const res = await fetch(`/api/decks/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: nextPublic }),
      });
      if (!res.ok) throw new Error("Rollback");
    } catch {
      // Rollback on failure
      setItems((prev) =>
        prev.map((x) =>
          x.id === item.id ? { ...x, isPublic: item.isPublic } : x
        )
      );
      setErrorMsg("อัปเดตสถานะไม่สำเร็จ กำลังคืนค่าเดิม");
    }
  };

  // #9 Optimistic UI + #12 Hold-to-Confirm Delete
  const handleDelete = async (id: string) => {
    const snapshot = items;
    setItems((prev) => prev.filter((x) => x.id !== id));
    showToast({ message: "ลบโปรเจกต์ออกจาก Cloud แล้ว", tone: "info" });
    try {
      const res = await fetch(`/api/decks/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
    } catch {
      setItems(snapshot);
      setErrorMsg("ลบโปรเจกต์ไม่สำเร็จ กำลังคืนค่ารายการเดิม");
    }
  };

  // #11 Copy Feedback
  const copyShareUrl = (item: CloudDeckItem) => {
    const url = `${window.location.origin}/share/${item.shareSlug}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(item.id);
    showToast({
      message: `คัดลอกลิงก์แชร์ /share/${item.shareSlug} แล้ว!`,
      tone: "success",
    });
    setTimeout(() => setCopiedId(null), 2200);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-blue-700 text-white shadow">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                คลังโปรเจกต์ Cloud & แชร์ลิงก์ออนไลน์ (Supabase)
              </h2>
              <p className="text-xs text-slate-500">
                บันทึกสไลด์หลายโปรเจกต์ขึ้นฐานข้อมูล Cloud เปิดแก้ได้จากทุกเครื่อง และแชร์ลิงก์พรีเซนต์ให้ทีม/ลูกค้า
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

        {/* Save Current Deck Banner */}
        <div className="border-b border-slate-200 bg-sky-50/70 px-6 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900">
                โปรเจกต์ที่กำลังเปิดอยู่: <span className="text-blue-700">{deck.title}</span>
              </div>
              <div className="text-[11px] text-slate-500">
                {deck.slides.length} หน้า • บันทึกขึ้น Supabase เพื่อสร้างหรืออัปเดตลิงก์แชร์ออนไลน์
              </div>
            </div>
            <button
              disabled={saving}
              onClick={handleSaveCurrent}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CloudUpload className="h-4 w-4" />
              )}
              <span>บันทึกขึ้น Cloud ตอนนี้</span>
            </button>
          </div>
        </div>

        {/* Body with #15 Pull to Refresh & #8 Skeleton Loading */}
        <PullToRefreshArea
          onRefresh={loadDecks}
          refreshing={loading}
          className="flex-1 space-y-3 p-6 text-xs"
        >
          {statusMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 font-semibold text-emerald-800">
              ✓ {statusMsg}
            </div>
          )}
          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-700">
              โปรเจกต์ที่บันทึกไว้ใน Supabase ({items.length} รายการ)
            </span>
            <span className="text-[10px] text-slate-400">
              ดึงลงเพื่อรีเฟรช • กดค้างที่ปุ่มลบเพื่อกันกดพลาด
            </span>
          </div>

          {loading && items.length === 0 ? (
            <SkeletonCardList rows={3} />
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center text-slate-400">
              ยังไม่มีโปรเจกต์ใน Cloud — กด &ldquo;บันทึกขึ้น Cloud ตอนนี้&rdquo; ด้านบนเพื่อบันทึกชุดแรกครับ
            </div>
          ) : (
            <div className="space-y-2.5">
              {items.map((item) => {
                const isCurrent = item.id === deck.id;
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center ${
                      isCurrent
                        ? "border-blue-300 bg-blue-50/40"
                        : "border-slate-200 bg-white hover:bg-slate-50/60"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold text-slate-900">
                          {item.title}
                        </span>
                        {isCurrent && (
                          <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            กำลังเปิด
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span>{item.slideCount} หน้า</span>
                        <span>•</span>
                        <span>
                          อัปเดต{" "}
                          {new Date(item.updatedAt).toLocaleString("th-TH", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </span>
                        <span>•</span>
                        <span className="font-mono text-slate-400">
                          /share/{item.shareSlug}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        onClick={() => handleTogglePublic(item)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold ${
                          item.isPublic
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 bg-slate-100 text-slate-600"
                        }`}
                        title="สลับเปิด/ปิดลิงก์แชร์สาธารณะ"
                      >
                        {item.isPublic ? (
                          <>
                            <Globe className="h-3.5 w-3.5" />
                            <span>แชร์สาธารณะ</span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            <span>ส่วนตัว</span>
                          </>
                        )}
                      </button>

                      {item.isPublic && (
                        <>
                          <button
                            onClick={() => copyShareUrl(item)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                          >
                            {copiedId === item.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                <span className="text-emerald-700">คัดลอกแล้ว</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>คัดลอกลิงก์</span>
                              </>
                            )}
                          </button>
                          <a
                            href={`/share/${item.shareSlug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                            title="เปิดหน้าแชร์พรีเซนต์"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </>
                      )}

                      <button
                        onClick={() => handleOpenDeck(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        <span>เปิดแก้</span>
                      </button>

                      <HoldToConfirmButton
                        label="ลบ"
                        holdingLabel="กดค้าง..."
                        durationMs={1000}
                        onConfirm={() => handleDelete(item.id)}
                        icon={<Trash2 className="h-3.5 w-3.5" />}
                        className="!px-2.5 !py-1.5 !text-[11px]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </PullToRefreshArea>
      </div>
    </div>
  );
};
