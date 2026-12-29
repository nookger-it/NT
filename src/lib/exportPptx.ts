import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  PresentationDeck,
  SlideElement,
} from "@/types/presentation";
import { buildIconSvgMarkup } from "@/lib/businessIcons";
import { getFontOption } from "@/lib/fonts";

const PX_PER_INCH = 96; // 1280 / 96 = 13.3333 in, 720 / 96 = 7.5 in (exact PPTX LAYOUT_WIDE)

async function svgMarkupToPngDataUrl(svg: string, size = 256): Promise<string | null> {
  if (typeof window === "undefined") return null;
  return new Promise((resolve) => {
    const img = new Image();
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(url);
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const png = canvas.toDataURL("image/png");
        URL.revokeObjectURL(url);
        resolve(png);
      } catch {
        URL.revokeObjectURL(url);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

function pxToIn(px: number): number {
  return Number((px / PX_PER_INCH).toFixed(4));
}

function cleanHex(color?: string, fallback = "0F172A"): string {
  if (!color) return fallback;
  const trimmed = color.trim();
  if (trimmed.startsWith("#")) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      return hex
        .split("")
        .map((c) => c + c)
        .join("")
        .toUpperCase();
    }
    return hex.slice(0, 6).toUpperCase();
  }
  return fallback;
}

function pxToPt(px: number): number {
  return Math.max(8, Math.round(px * 0.75));
}

export async function exportDeckToPptx(deck: PresentationDeck): Promise<void> {
  const PptxGenJS = (await import("pptxgenjs")).default;
  const pptx = new PptxGenJS();

  pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 inches
  pptx.title = deck.title;
  pptx.subject = deck.subtitle || "Business Presentation";
  pptx.author = "BizDeck Studio";
  pptx.company = "BizDeck Studio";

  const brandKit = deck.brandKit;
  const deckFontFace = getFontOption(deck.fontFamily).pptxFace;

  for (let slideIdx = 0; slideIdx < deck.slides.length; slideIdx++) {
    const slideData = deck.slides[slideIdx];
    const slide = pptx.addSlide();
    slide.background = { color: cleanHex(slideData.background, "FFFFFF") };
    if (slideData.notes) {
      slide.addNotes(slideData.notes);
    }

    const sorted: SlideElement[] = [...slideData.elements].sort(
      (a, b) => a.zIndex - b.zIndex
    );

    for (const el of sorted) {
      const x = pxToIn(Math.max(0, Math.min(CANVAS_WIDTH, el.x)));
      const y = pxToIn(Math.max(0, Math.min(CANVAS_HEIGHT, el.y)));
      const w = pxToIn(Math.max(8, el.w));
      const h = pxToIn(Math.max(4, el.h));

      if (el.type === "shape") {
        const transparency =
          el.opacity !== undefined ? Math.round((1 - el.opacity) * 100) : 0;
        const fillObj = { color: cleanHex(el.fill, "1E3A8A"), transparency };
        const lineObj = el.stroke
          ? {
              color: cleanHex(el.stroke, "CBD5E1"),
              pt: el.strokeWidth ?? 1,
            }
          : { color: cleanHex(el.fill, "1E3A8A"), transparency: 100 };

        if (el.shape === "circle") {
          slide.addShape(pptx.ShapeType.ellipse, {
            x: pxToIn(el.x),
            y: pxToIn(el.y),
            w,
            h,
            fill: fillObj,
            line: lineObj,
          });
        } else if (el.shape === "roundRect") {
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y,
            w,
            h,
            fill: fillObj,
            line: lineObj,
            rectRadius: el.borderRadius && el.borderRadius > 40 ? 0.5 : 0.12,
          });
        } else if (el.shape === "chevron") {
          slide.addShape(pptx.ShapeType.chevron, {
            x,
            y,
            w,
            h,
            fill: fillObj,
            line: lineObj,
          });
        } else {
          slide.addShape(pptx.ShapeType.rect, {
            x,
            y,
            w,
            h,
            fill: fillObj,
            line: lineObj,
          });
        }
      } else if (el.type === "text") {
        if (el.backgroundColor) {
          slide.addShape(
            el.borderRadius && el.borderRadius > 0
              ? pptx.ShapeType.roundRect
              : pptx.ShapeType.rect,
            {
              x,
              y,
              w,
              h,
              fill: { color: cleanHex(el.backgroundColor, "F1F5F9") },
              line: el.borderColor
                ? { color: cleanHex(el.borderColor, "CBD5E1"), pt: 1 }
                : { color: cleanHex(el.backgroundColor, "F1F5F9"), transparency: 100 },
              rectRadius: el.borderRadius && el.borderRadius > 40 ? 0.5 : 0.1,
            }
          );
        }

        const pad = el.padding ? pxToIn(el.padding) : 0.04;
        slide.addText(el.text, {
          x: x + pad,
          y: y + pad / 2,
          w: Math.max(0.2, w - pad * 2),
          h: Math.max(0.2, h - pad),
          fontSize: pxToPt(el.fontSize),
          bold:
            el.fontWeight === "bold" ||
            el.fontWeight === "extrabold" ||
            el.fontWeight === "semibold",
          color: cleanHex(el.color, "0F172A"),
          align: el.align,
          valign: el.valign ?? "top",
          fontFace: deckFontFace,
          wrap: true,
          margin: 0,
        });
      } else if (el.type === "kpi") {
        // Card container
        slide.addShape(pptx.ShapeType.roundRect, {
          x,
          y,
          w,
          h,
          fill: { color: cleanHex(el.cardBg, "FFFFFF") },
          line: { color: cleanHex(el.borderColor, "E2E8F0"), pt: 1.25 },
          rectRadius: 0.12,
        });
        // Top accent bar
        slide.addShape(pptx.ShapeType.rect, {
          x: x + 0.18,
          y: y + 0.18,
          w: 0.55,
          h: 0.07,
          fill: { color: cleanHex(el.accentColor, "1E3A8A") },
          line: { color: cleanHex(el.accentColor, "1E3A8A"), transparency: 100 },
        });
        // Label
        slide.addText(el.label, {
          x: x + 0.18,
          y: y + 0.36,
          w: w - 0.36,
          h: 0.42,
          fontSize: 11,
          bold: true,
          color: cleanHex(el.mutedColor, "475569"),
          fontFace: deckFontFace,
          valign: "top",
        });
        // Big value
        slide.addText(el.value, {
          x: x + 0.18,
          y: y + 0.84,
          w: w - 0.36,
          h: 0.68,
          fontSize: 28,
          bold: true,
          color: cleanHex(el.textColor, "0F172A"),
          fontFace: deckFontFace,
          valign: "middle",
        });
        // Delta badge
        const deltaColor = el.deltaPositive !== false ? "059669" : "DC2626";
        slide.addText(el.delta, {
          x: x + 0.18,
          y: y + 1.56,
          w: w - 0.36,
          h: 0.34,
          fontSize: 12,
          bold: true,
          color: deltaColor,
          fontFace: deckFontFace,
        });
        if (el.subtext) {
          slide.addText(el.subtext, {
            x: x + 0.18,
            y: y + 1.92,
            w: w - 0.36,
            h: 0.38,
            fontSize: 10,
            color: cleanHex(el.mutedColor, "64748B"),
            fontFace: deckFontFace,
          });
        }
      } else if (el.type === "chart") {
        // Card container
        slide.addShape(pptx.ShapeType.roundRect, {
          x,
          y,
          w,
          h,
          fill: { color: cleanHex(el.cardBg, "FFFFFF") },
          line: { color: cleanHex(el.borderColor, "E2E8F0"), pt: 1.25 },
          rectRadius: 0.12,
        });
        slide.addText(el.title, {
          x: x + 0.22,
          y: y + 0.18,
          w: w - 0.44,
          h: 0.4,
          fontSize: 14,
          bold: true,
          color: cleanHex(el.textColor, "0F172A"),
          fontFace: deckFontFace,
        });

        const labels = el.data.map((d) => d.label);
        const values = el.data.map((d) => d.value);
        const chartColors = el.colors.map((c) => cleanHex(c, "1E3A8A"));

        const pptxChartType =
          el.chartType === "line"
            ? pptx.ChartType.line
            : el.chartType === "donut"
              ? pptx.ChartType.doughnut
              : pptx.ChartType.bar;

        slide.addChart(
          pptxChartType,
          [
            {
              name: el.seriesName || "Series 1",
              labels,
              values,
            },
          ],
          {
            x: x + 0.2,
            y: y + 0.65,
            w: Math.max(1.5, w - 0.4),
            h: Math.max(1.5, h - 0.85),
            chartColors,
            showLegend: el.chartType === "donut",
            legendPos: "r",
            showValue: true,
            dataLabelColor: cleanHex(el.textColor, "0F172A"),
            dataLabelFontSize: 10,
            catAxisLabelColor: cleanHex(el.mutedColor, "475569"),
            valAxisLabelColor: cleanHex(el.mutedColor, "475569"),
            valGridLine: { color: cleanHex(el.borderColor, "E2E8F0"), style: "dash" },
          }
        );
      } else if (el.type === "table") {
        const headerRow = el.headers.map((hText) => ({
          text: hText,
          options: {
            bold: true,
            color: cleanHex(el.headerColor, "FFFFFF"),
            fill: { color: cleanHex(el.headerBg, "1E3A8A") },
            fontFace: deckFontFace,
            fontSize: pxToPt(el.fontSize ?? 15),
            valign: "middle" as const,
            margin: [6, 8, 6, 8] as [number, number, number, number],
          },
        }));

        const bodyRows = el.rows.map((row, rIdx) =>
          row.map((cell, cIdx) => ({
            text: cell,
            options: {
              bold: cIdx === 0 || rIdx === el.rows.length - 1,
              color: cleanHex(el.textColor, "0F172A"),
              fill: {
                color: cleanHex(
                  rIdx % 2 === 1 ? el.altRowBg : el.rowBg,
                  "FFFFFF"
                ),
              },
              fontFace: deckFontFace,
              fontSize: pxToPt(el.fontSize ?? 15),
              valign: "middle" as const,
              margin: [6, 8, 6, 8] as [number, number, number, number],
            },
          }))
        );

        slide.addTable([headerRow, ...bodyRows], {
          x,
          y,
          w,
          h,
          border: {
            type: "solid",
            color: cleanHex(el.borderColor, "E2E8F0"),
            pt: 0.75,
          },
        });
      } else if (el.type === "image" && el.src) {
        try {
          if (el.src.startsWith("data:")) {
            slide.addImage({
              data: el.src,
              x,
              y,
              w,
              h,
              rounding: Boolean(el.borderRadius && el.borderRadius > 16),
            });
          } else {
            slide.addImage({
              path: el.src,
              x,
              y,
              w,
              h,
              rounding: Boolean(el.borderRadius && el.borderRadius > 16),
            });
          }
        } catch {
          // Skip invalid external image URL cleanly
        }
      } else if (el.type === "icon") {
        const svg = buildIconSvgMarkup({
          iconName: el.iconName,
          color: el.color,
          bgColor: el.bgColor,
          borderRadius: el.borderRadius,
          size: 256,
        });
        const pngData = await svgMarkupToPngDataUrl(svg, 256);
        if (pngData) {
          slide.addImage({
            data: pngData,
            x,
            y,
            w,
            h,
          });
        }
      }
    }

    // Brand Kit Native Overlay (Logo + Footer + Page Numbers)
    if (brandKit?.enabled) {
      const isCoverLike =
        slideData.layout === "cover" || slideData.layout === "closing-cta";
      if (brandKit.showLogoOnSlides && brandKit.logoDataUrl) {
        try {
          slide.addImage({
            data: brandKit.logoDataUrl,
            x: 11.75,
            y: 0.25,
            w: 1.2,
            h: 0.48,
            sizing: { type: "contain", w: 1.2, h: 0.48 },
          });
        } catch {
          // Ignore malformed logo data
        }
      }

      if (!isCoverLike) {
        const footerColor = "64748B";
        if (brandKit.footerText || brandKit.companyName) {
          slide.addText(
            [brandKit.companyName, brandKit.footerText].filter(Boolean).join("  •  "),
            {
              x: 0.66,
              y: 7.05,
              w: 9.5,
              h: 0.3,
              fontSize: 9,
              color: footerColor,
              fontFace: deckFontFace,
            }
          );
        }
        if (brandKit.showPageNumbers) {
          slide.addText(`${slideIdx + 1} / ${deck.slides.length}`, {
            x: 11.6,
            y: 7.05,
            w: 1.1,
            h: 0.3,
            fontSize: 9,
            bold: true,
            align: "right",
            color: footerColor,
            fontFace: deckFontFace,
          });
        }
      }
    }
  }

  const safeName =
    deck.title
      .replace(/[\\/:*?"<>|]/g, "")
      .trim()
      .slice(0, 60) || "BizDeck-Presentation";

  await pptx.writeFile({ fileName: `${safeName}.pptx` });
}
