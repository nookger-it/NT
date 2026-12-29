import {
  AuditIssue,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  PresentationDeck,
  Slide,
  SlideElement,
  TextElement,
} from "@/types/presentation";
import { getThemeById } from "./themes";

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if ([r, g, b].some(Number.isNaN)) return null;
    return [r, g, b];
  }
  return null;
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function contrastRatio(hexA: string, hexB: string): number {
  const rgbA = hexToRgb(hexA);
  const rgbB = hexToRgb(hexB);
  if (!rgbA || !rgbB) return 7;
  const l1 = relativeLuminance(rgbA);
  const l2 = relativeLuminance(rgbB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function estimateTextOverflow(el: TextElement): boolean {
  const pad = el.padding ?? 4;
  const usableW = Math.max(24, el.w - pad * 2);
  const usableH = Math.max(16, el.h - pad * 2);
  const avgCharW = el.fontSize * 0.56;
  const charsPerLine = Math.max(4, Math.floor(usableW / avgCharW));
  const lineH = el.fontSize * (el.lineHeight ?? 1.35);

  const lines = el.text.split("\n");
  let totalLines = 0;
  for (const line of lines) {
    totalLines += Math.max(1, Math.ceil(line.length / charsPerLine));
  }
  const neededH = totalLines * lineH;
  return neededH > usableH * 1.18;
}

export interface AuditReport {
  score: number;
  issues: AuditIssue[];
  passedChecks: number;
}

export function auditPresentationDeck(deck: PresentationDeck): AuditReport {
  const issues: AuditIssue[] = [];
  let penalty = 0;

  deck.slides.forEach((slide, sIdx) => {
    let slideCharCount = 0;
    const isCoverLike = slide.layout === "cover" || slide.layout === "closing-cta";

    slide.elements.forEach((el) => {
      // 1. Out of bounds (skip decorative circles on cover/closing)
      const isDecorativeCircle =
        el.type === "shape" && el.shape === "circle" && isCoverLike;
      if (
        !isDecorativeCircle &&
        (el.x < -4 ||
          el.y < -4 ||
          el.x + el.w > CANVAS_WIDTH + 6 ||
          el.y + el.h > CANVAS_HEIGHT + 6)
      ) {
        penalty += 6;
        issues.push({
          id: `oob_${slide.id}_${el.id}`,
          slideId: slide.id,
          slideIndex: sIdx,
          slideTitle: slide.title,
          elementId: el.id,
          severity: "error",
          code: "out-of-bounds",
          title: `วัตถุล้นขอบสไลด์หน้า ${sIdx + 1}`,
          detail: `องค์ประกอบ (${el.type}) เลยกรอบ 1280×720 อาจถูกตัดขอบตอนส่งออก PowerPoint`,
          autoFixable: true,
        });
      }

      if (el.type === "text") {
        slideCharCount += el.text.trim().length;

        // 2. Overflow detection
        if (estimateTextOverflow(el)) {
          penalty += 8;
          issues.push({
            id: `ovf_${slide.id}_${el.id}`,
            slideId: slide.id,
            slideIndex: sIdx,
            slideTitle: slide.title,
            elementId: el.id,
            severity: "warning",
            code: "overflow",
            title: `ข้อความเสี่ยงล้นกรอบในหน้า ${sIdx + 1}`,
            detail: `"${el.text.slice(0, 36)}..." อาจยาวเกินขนาดกล่อง (${el.w}×${el.h}px @ ${el.fontSize}px)`,
            autoFixable: true,
          });
        }

        // 3. Contrast check (when text has explicit background or sits directly on slide bg)
        const bgToCheck = el.backgroundColor || slide.background;
        const ratio = contrastRatio(el.color, bgToCheck);
        if (ratio < 2.6 && !el.isBadge) {
          // Check if it might be sitting over a card shape with different fill
          const underCard = slide.elements.find(
            (other) =>
              other.type === "shape" &&
              other.zIndex < el.zIndex &&
              el.x >= other.x - 4 &&
              el.y >= other.y - 4 &&
              el.x + el.w <= other.x + other.w + 8 &&
              el.y + el.h <= other.y + other.h + 8
          );
          const effectiveBg =
            underCard && underCard.type === "shape" ? underCard.fill : bgToCheck;
          if (contrastRatio(el.color, effectiveBg) < 3.0) {
            penalty += 7;
            issues.push({
              id: `ctr_${slide.id}_${el.id}`,
              slideId: slide.id,
              slideIndex: sIdx,
              slideTitle: slide.title,
              elementId: el.id,
              severity: "error",
              code: "low-contrast",
              title: `สีตัวอักษรกลืนกับพื้นหลัง (หน้า ${sIdx + 1})`,
              detail: `ความต่างสีต่ำกว่ามาตรฐานอ่านง่ายบนโปรเจกเตอร์ (${el.color} บน ${effectiveBg})`,
              autoFixable: true,
            });
          }
        }
      }
    });

    // 4. Wall of text check (Consulting best practice: < 750 chars/slide)
    if (slideCharCount > 820) {
      penalty += 6;
      issues.push({
        id: `wot_${slide.id}`,
        slideId: slide.id,
        slideIndex: sIdx,
        slideTitle: slide.title,
        severity: "warning",
        code: "wall-of-text",
        title: `หน้า ${sIdx + 1} มีข้อความหนาแน่นเกินไป (${slideCharCount} ตัวอักษร)`,
        detail: "หลัก McKinsey แนะนำไม่เกิน 600–750 ตัวอักษรต่อสไลด์ เพื่อให้ผู้บริหารกวาดสายตาอ่านได้ใน 5 วินาที",
        autoFixable: false,
      });
    }

    // 5. Generic/placeholder title check
    if (
      !isCoverLike &&
      (slide.title.trim().length < 6 ||
        /^(สไลด์ว่าง|blank slide|untitled)/i.test(slide.title.trim()))
    ) {
      penalty += 4;
      issues.push({
        id: `ttl_${slide.id}`,
        slideId: slide.id,
        slideIndex: sIdx,
        slideTitle: slide.title,
        severity: "tip",
        code: "weak-title",
        title: `หัวข้อหน้า ${sIdx + 1} ยังไม่สื่อข้อสรุป (Action Title)`,
        detail: "ควรตั้งหัวข้อเป็นประโยคสรุปใจความสำคัญ เช่น 'รายได้ B2B โต 49% จากแพ็กเกจรายปี'",
        autoFixable: false,
      });
    }
  });

  const score = Math.max(25, Math.min(100, 100 - penalty));
  const totalChecks = deck.slides.length * 4;
  return {
    score,
    issues,
    passedChecks: Math.max(0, totalChecks - issues.length),
  };
}

export function autoFixDeckIssues(
  deck: PresentationDeck,
  issueIds?: string[]
): PresentationDeck {
  const report = auditPresentationDeck(deck);
  const targets = issueIds
    ? report.issues.filter((i) => issueIds.includes(i.id) && i.autoFixable)
    : report.issues.filter((i) => i.autoFixable);

  if (targets.length === 0) return deck;
  const theme = getThemeById(deck.themeId);

  const slides: Slide[] = deck.slides.map((slide) => {
    const slideTargets = targets.filter((t) => t.slideId === slide.id);
    if (slideTargets.length === 0) return slide;

    const elements: SlideElement[] = slide.elements.map((el) => {
      const elTargets = slideTargets.filter((t) => t.elementId === el.id);
      if (elTargets.length === 0) return el;

      let updated: SlideElement = { ...el };

      for (const issue of elTargets) {
        if (issue.code === "out-of-bounds") {
          const w = Math.min(updated.w, CANVAS_WIDTH - 48);
          const h = Math.min(updated.h, CANVAS_HEIGHT - 48);
          const x = Math.max(24, Math.min(CANVAS_WIDTH - w - 24, updated.x));
          const y = Math.max(24, Math.min(CANVAS_HEIGHT - h - 24, updated.y));
          updated = { ...updated, x, y, w, h };
        } else if (issue.code === "overflow" && updated.type === "text") {
          let fontSize = updated.fontSize;
          let h = updated.h;
          let probe: TextElement = { ...updated };
          let tries = 0;
          while (estimateTextOverflow(probe) && tries < 8) {
            if (fontSize > 13) fontSize -= 2;
            else h = Math.min(CANVAS_HEIGHT - probe.y - 24, h + 28);
            probe = { ...probe, fontSize, h };
            tries++;
          }
          updated = probe;
        } else if (issue.code === "low-contrast" && updated.type === "text") {
          const bgToCheck = updated.backgroundColor || slide.background;
          const darkRatio = contrastRatio("#0F172A", bgToCheck);
          const lightRatio = contrastRatio("#FFFFFF", bgToCheck);
          updated = {
            ...updated,
            color:
              darkRatio >= lightRatio
                ? theme.isDark
                  ? "#0F172A"
                  : theme.text
                : "#FFFFFF",
          };
        }
      }

      return updated;
    });

    return { ...slide, elements };
  });

  return {
    ...deck,
    slides,
    updatedAt: new Date().toISOString(),
  };
}
