"use client";

import React from "react";
import { BrandKit, Slide } from "@/types/presentation";

interface BrandOverlayProps {
  brandKit?: BrandKit;
  slide: Slide;
  slideIndex: number;
  totalSlides: number;
}

export const BrandOverlay: React.FC<BrandOverlayProps> = ({
  brandKit,
  slide,
  slideIndex,
  totalSlides,
}) => {
  if (!brandKit?.enabled) return null;

  const isCoverLike = slide.layout === "cover" || slide.layout === "closing-cta";

  return (
    <div className="pointer-events-none absolute inset-0 z-[900]">
      {/* Company Logo (Top-Right) */}
      {brandKit.showLogoOnSlides && brandKit.logoDataUrl && (
        <div
          style={{
            position: "absolute",
            right: "36px",
            top: "24px",
            maxWidth: "136px",
            maxHeight: "48px",
          }}
          className="flex items-center justify-end"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={brandKit.logoDataUrl}
            alt={brandKit.companyName || "Company Logo"}
            className="max-h-[46px] max-w-[136px] object-contain"
          />
        </div>
      )}

      {/* Footer & Page Numbers (Content slides) */}
      {!isCoverLike && (
        <div
          style={{
            position: "absolute",
            left: "64px",
            right: "64px",
            bottom: "16px",
          }}
          className="flex items-center justify-between text-[12px] font-medium text-slate-400"
        >
          <span className="truncate">
            {[brandKit.companyName, brandKit.footerText]
              .filter(Boolean)
              .join("  •  ")}
          </span>
          {brandKit.showPageNumbers && (
            <span className="shrink-0 font-bold text-slate-500">
              {slideIndex + 1} / {totalSlides}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
