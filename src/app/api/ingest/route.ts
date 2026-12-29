import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import mammoth from "mammoth";
import { extractText } from "unpdf";
import {
  AIProvider,
  LayoutTemplateId,
  PresentationDeck,
  Slide,
} from "@/types/presentation";
import {
  crunchTabularData,
  formatCompactNumber,
  SheetDigest,
} from "@/lib/dataCruncher";
import { distillDocumentText, DocumentDigest } from "@/lib/textDistiller";
import { buildSlideFromLayout, BuildSlideInput, uid } from "@/lib/slideBuilder";
import { getThemeById } from "@/lib/themes";
import { callLLM, extractJson } from "@/lib/llmClient";

export type AudienceMode = "executive" | "management" | "deep-dive";

interface IngestionSummary {
  sheets: SheetDigest[];
  documents: DocumentDigest[];
  totalFiles: number;
  totalRowsAnalyzed: number;
  totalCharsAnalyzed: number;
  warnings: string[];
}

function detectDelimiterTable(raw: string): unknown[][] | null {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 3) return null;
  const first = lines[0];
  const delim = first.includes("\t")
    ? "\t"
    : first.includes(",")
      ? ","
      : null;
  if (!delim) return null;

  const firstCols = first.split(delim).length;
  if (firstCols < 2) return null;

  const sample = lines.slice(1, Math.min(12, lines.length));
  const consistent = sample.filter((l) => {
    const c = l.split(delim).length;
    if (c < 2) return false;
    return firstCols === 2 ? c === 2 : Math.abs(c - firstCols) <= 1;
  }).length;
  if (consistent / sample.length < 0.75) return null;

  // Parse robustly using SheetJS CSV parser
  const wb = XLSX.read(raw, { type: "string" });
  const ws = wb.Sheets[wb.SheetNames[0]];
  if (!ws) return null;
  return XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "" });
}

async function parseUploadedFile(
  file: File,
  sheets: SheetDigest[],
  documents: DocumentDigest[],
  warnings: string[]
) {
  const name = file.name || "uploaded_file";
  const lower = name.toLowerCase();
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
    const wb = XLSX.read(buffer, { type: "buffer" });
    for (const sheetName of wb.SheetNames.slice(0, 8)) {
      const ws = wb.Sheets[sheetName];
      if (!ws) continue;
      const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
        header: 1,
        defval: "",
      });
      const digest = crunchTabularData({
        sourceName: name,
        sheetName,
        rawRows: rows,
      });
      if (digest) {
        sheets.push(digest);
      }
    }
    if (wb.SheetNames.length > 8) {
      warnings.push(
        `ไฟล์ ${name} มี ${wb.SheetNames.length} ชีต — ระบบวิเคราะห์ 8 ชีตแรกให้อัตโนมัติ`
      );
    }
    return;
  }

  if (lower.endsWith(".csv") || lower.endsWith(".tsv")) {
    const text = buffer.toString("utf-8");
    const wb = XLSX.read(text, { type: "string" });
    const firstSheet = wb.SheetNames[0];
    if (firstSheet) {
      const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[firstSheet], {
        header: 1,
        defval: "",
      });
      const digest = crunchTabularData({
        sourceName: name,
        sheetName: "CSV",
        rawRows: rows,
      });
      if (digest) sheets.push(digest);
    }
    return;
  }

  if (lower.endsWith(".docx")) {
    const result = await mammoth.extractRawText({ buffer });
    const text = result.value?.trim() || "";
    if (text) {
      documents.push(
        distillDocumentText({
          sourceName: name,
          sourceType: "docx",
          rawText: text,
        })
      );
    } else {
      warnings.push(`ไม่พบข้อความในไฟล์ Word: ${name}`);
    }
    return;
  }

  if (lower.endsWith(".pdf")) {
    const pdfResult = await extractText(new Uint8Array(arrayBuffer), {
      mergePages: true,
    });
    const text =
      typeof pdfResult.text === "string"
        ? pdfResult.text.trim()
        : Array.isArray(pdfResult.text)
          ? (pdfResult.text as string[]).join("\n\n").trim()
          : "";
    if (text) {
      documents.push(
        distillDocumentText({
          sourceName: name,
          sourceType: "pdf",
          rawText: text,
          pageCount: pdfResult.totalPages,
        })
      );
    } else {
      warnings.push(
        `ไฟล์ PDF ${name} อาจเป็นภาพสแกน (ไม่พบ Text Layer ในไฟล์)`
      );
    }
    return;
  }

  // Fallback: .md, .txt, .json
  const text = buffer.toString("utf-8").trim();
  if (!text) return;
  const maybeTable = detectDelimiterTable(text);
  if (maybeTable) {
    const digest = crunchTabularData({
      sourceName: name,
      sheetName: "CSV",
      rawRows: maybeTable,
    });
    if (digest) {
      sheets.push(digest);
      return;
    }
  }
  documents.push(
    distillDocumentText({
      sourceName: name,
      sourceType: "text",
      rawText: text,
    })
  );
}

function buildDeterministicRawDataDeck(params: {
  title: string;
  summary: IngestionSummary;
  audience: AudienceMode;
  themeId: string;
  language: "th" | "en";
  includeCitations: boolean;
}): PresentationDeck {
  const { title, summary, audience, themeId, language, includeCitations } =
    params;
  const theme = getThemeById(themeId);
  const isTh = language === "th";
  const slides: Slide[] = [];

  const sourceList = [
    ...summary.sheets.map((s) => `${s.sourceName}${s.sheetName !== "CSV" ? ` (${s.sheetName})` : ""}`),
    ...summary.documents.map((d) => d.sourceName),
  ];
  const uniqueSources = Array.from(new Set(sourceList));
  const audienceLabel =
    audience === "executive"
      ? isTh
        ? "Executive Summary (บอร์ดบริหาร)"
        : "Executive Brief"
      : audience === "management"
        ? isTh
          ? "Management Review"
          : "Management Review"
        : isTh
          ? "Deep-Dive Analysis"
          : "Deep-Dive Analysis";

  const deckTitle =
    title.trim() ||
    summary.sheets[0]?.sourceName.replace(/\.[^.]+$/, "") ||
    summary.documents[0]?.sections[0]?.heading ||
    (isTh ? "รายงานวิเคราะห์ข้อมูลธุรกิจ" : "Business Intelligence Report");

  // 1. Cover Slide
  slides.push(
    buildSlideFromLayout({
      layout: "cover",
      theme,
      language,
      kicker: audienceLabel.toUpperCase(),
      title: deckTitle,
      subtitle: isTh
        ? `สังเคราะห์จากข้อมูลดิบ ${uniqueSources.length} แหล่ง (${summary.totalRowsAnalyzed.toLocaleString()} แถวข้อมูล • ${summary.totalCharsAnalyzed.toLocaleString()} ตัวอักษร)`
        : `Synthesized from ${uniqueSources.length} raw sources (${summary.totalRowsAnalyzed.toLocaleString()} rows • ${summary.totalCharsAnalyzed.toLocaleString()} chars)`,
      bullets: [
        isTh
          ? `แหล่งข้อมูล: ${uniqueSources.slice(0, 3).join(", ")}${uniqueSources.length > 3 ? ` +${uniqueSources.length - 3}` : ""}`
          : `Sources: ${uniqueSources.slice(0, 3).join(", ")}`,
      ],
    })
  );

  // Determine how many sheets/sections to expand based on audience depth
  const maxSheets =
    audience === "executive" ? 1 : audience === "management" ? 2 : summary.sheets.length;

  // 2. Quantitative Slides from Crunched Excel/CSV Sheets
  summary.sheets.slice(0, maxSheets).forEach((sheet, sIdx) => {
    const cite = includeCitations ? sheet.citation : undefined;

    // 2a. KPI Bento Card from exact computed totals
    if (sheet.metrics.length > 0) {
      const kpis = sheet.metrics.slice(0, 4).map((m) => ({
        label: m.column,
        value: m.formattedSum,
        delta:
          m.growthPct !== null
            ? `${m.growthPct >= 0 ? "+" : ""}${m.growthPct}% ช่วงข้อมูล`
            : `เฉลี่ย ${m.formattedAvg}`,
        positive: m.growthPct === null ? true : m.growthPct >= 0,
        subtext: isTh
          ? `ต่ำสุด ${formatCompactNumber(m.min)} • สูงสุด ${formatCompactNumber(m.max)}`
          : `Min ${formatCompactNumber(m.min)} • Max ${formatCompactNumber(m.max)}`,
      }));
      while (kpis.length < 4) {
        kpis.push({
          label: isTh ? "จำนวนรายการทั้งหมด" : "Total Records",
          value: sheet.totalRows.toLocaleString(),
          delta: `${sheet.headers.length} คอลัมน์`,
          positive: true,
          subtext: sheet.sheetName,
        });
      }

      const takeawayLines: string[] = [];
      if (sheet.timeSeries && sheet.timeSeries.growthPct !== null) {
        takeawayLines.push(
          isTh
            ? `แนวโน้ม "${sheet.timeSeries.metricName}" เปลี่ยนแปลง ${sheet.timeSeries.growthPct >= 0 ? "+" : ""}${sheet.timeSeries.growthPct}% ตลอดช่วงเวลาที่วิเคราะห์`
            : `"${sheet.timeSeries.metricName}" shifted ${sheet.timeSeries.growthPct >= 0 ? "+" : ""}${sheet.timeSeries.growthPct}% across the period.`
        );
      }
      if (sheet.categoryPivot) {
        const top1 = sheet.categoryPivot.topItems[0];
        takeawayLines.push(
          isTh
            ? `กลุ่มอันดับ 1 คือ "${top1.label}" คิดเป็น ${top1.sharePct}% ของยอดรวมทั้งหมด (กลุ่ม Top 20% ครองสัดส่วน ${sheet.categoryPivot.paretoTop20PctShare}%)`
            : `Top segment "${top1.label}" drives ${top1.sharePct}% of total (Top 20% Pareto share: ${sheet.categoryPivot.paretoTop20PctShare}%).`
        );
      }

      slides.push(
        buildSlideFromLayout({
          layout: "kpi-bento",
          theme,
          language,
          kicker: `DATA KPI • ${sheet.sheetName.toUpperCase()}`,
          title:
            sIdx === 0
              ? isTh
                ? `ภาพรวมตัวเลขหลักจากข้อมูล (${sheet.totalRows.toLocaleString()} รายการ)`
                : `Core Computed Metrics (${sheet.totalRows.toLocaleString()} Rows)`
              : `${sheet.sheetName}: KPI Summary`,
          subtitle: isTh
            ? "คำนวณตรงจากข้อมูลดิบ 100% ไม่มีการประมาณค่า"
            : "Deterministically aggregated directly from raw records",
          kpis,
          bullets: takeawayLines.length
            ? [takeawayLines.join(" • ")]
            : undefined,
          sourceCitation: cite,
        })
      );
    }

    // 2b. Time-series Trend Chart Slide
    if (sheet.timeSeries) {
      const pts = sheet.timeSeries.points;
      const peak = [...pts].sort((a, b) => b.value - a.value)[0];
      const low = [...pts].sort((a, b) => a.value - b.value)[0];
      slides.push(
        buildSlideFromLayout({
          layout: "chart-insights",
          theme,
          language,
          kicker: "TIME-SERIES ANALYSIS",
          title:
            sheet.timeSeries.growthPct !== null
              ? isTh
                ? `${sheet.timeSeries.metricName} ${sheet.timeSeries.growthPct >= 0 ? "เติบโต" : "ปรับลด"} ${Math.abs(sheet.timeSeries.growthPct)}% ตลอดช่วงเวลา`
                : `${sheet.timeSeries.metricName} ${sheet.timeSeries.growthPct >= 0 ? "grew" : "declined"} ${Math.abs(sheet.timeSeries.growthPct)}% over period`
              : isTh
                ? `แนวโน้ม ${sheet.timeSeries.metricName} ตามช่วงเวลา`
                : `${sheet.timeSeries.metricName} Trend`,
          subtitle: `${sheet.timeSeries.column} → ${sheet.timeSeries.metricName}`,
          chart: {
            chartType: sheet.timeSeries.recommendedChart,
            title: `${sheet.timeSeries.metricName} (${sheet.timeSeries.column})`,
            seriesName: sheet.timeSeries.metricName,
            data: pts,
          },
          bullets: isTh
            ? [
                `ช่วงเวลาที่ทำผลงานสูงสุดคือ "${peak.label}" ด้วยยอด ${formatCompactNumber(peak.value)}`,
                `ช่วงเวลาที่ต่ำสุดคือ "${low.label}" (${formatCompactNumber(low.value)}) ควรตรวจสอบปัจจัยฤดูกาลหรือคอขวด`,
                sheet.timeSeries.growthPct !== null
                  ? `เทียบงวดแรกกับงวดล่าสุด เปลี่ยนแปลง ${sheet.timeSeries.growthPct >= 0 ? "+" : ""}${sheet.timeSeries.growthPct}%`
                  : `วิเคราะห์ครอบคลุมทั้งหมด ${pts.length} ช่วงเวลาจากข้อมูลดิบ`,
              ]
            : [
                `Peak period "${peak.label}" reached ${formatCompactNumber(peak.value)}`,
                `Lowest period "${low.label}" at ${formatCompactNumber(low.value)} — review seasonality`,
                `Analyzed across ${pts.length} aggregated periods from raw source`,
              ],
          sourceCitation: cite,
        })
      );
    }

    // 2c. Category Pivot & Pareto Chart (Management & Deep-Dive, or Executive if no timeSeries)
    if (
      sheet.categoryPivot &&
      (audience !== "executive" || !sheet.timeSeries)
    ) {
      const cp = sheet.categoryPivot;
      const top1 = cp.topItems[0];
      const top2 = cp.topItems[1];
      const bottom1 = cp.bottomItems[0];
      slides.push(
        buildSlideFromLayout({
          layout: "chart-insights",
          theme,
          language,
          kicker: "PIVOT & PARETO 80/20",
          title: isTh
            ? `"${top1.label}" นำโด่งสัดส่วน ${top1.sharePct}% ของ ${cp.metricName}`
            : `"${top1.label}" leads ${cp.metricName} with ${top1.sharePct}% share`,
          subtitle: isTh
            ? `จัดกลุ่มตาม "${cp.column}" • Top 20% ครองสัดส่วน ${cp.paretoTop20PctShare}%`
            : `Grouped by "${cp.column}" • Top 20% concentration: ${cp.paretoTop20PctShare}%`,
          chart: {
            chartType: cp.recommendedChart,
            title: `Top ${cp.topItems.length} ${cp.column} (${cp.metricName})`,
            seriesName: cp.metricName,
            data: cp.topItems.map((it) => ({ label: it.label, value: it.value })),
          },
          bullets: isTh
            ? [
                `อันดับ 1: ${top1.label} = ${formatCompactNumber(top1.value)} (${top1.sharePct}% จาก ${top1.rowCount} รายการ)`,
                top2
                  ? `อันดับ 2: ${top2.label} = ${formatCompactNumber(top2.value)} (${top2.sharePct}%)`
                  : `การกระจายตัวของยอดรวมอยู่ในระดับสมดุล`,
                `กฎ Pareto: กลุ่มผู้นำ Top 20% สร้างผลลัพธ์ถึง ${cp.paretoTop20PctShare}% ขณะที่กลุ่มท้าย (${bottom1.label}: ${bottom1.sharePct}%) ควรพิจารณาปรับกลยุทธ์`,
              ]
            : [
                `#1 ${top1.label}: ${formatCompactNumber(top1.value)} (${top1.sharePct}% across ${top1.rowCount} records)`,
                top2
                  ? `#2 ${top2.label}: ${formatCompactNumber(top2.value)} (${top2.sharePct}%)`
                  : `Balanced category mix`,
                `Pareto insight: Top 20% accounts for ${cp.paretoTop20PctShare}% while "${bottom1.label}" trails at ${bottom1.sharePct}%`,
              ],
          sourceCitation: cite,
        })
      );
    }

    // 2d. Structured Summary Table (Management & Deep-Dive)
    if (audience !== "executive" || summary.documents.length === 0) {
      slides.push(
        buildSlideFromLayout({
          layout: "financial-table",
          theme,
          language,
          kicker: "AGGREGATED DATA TABLE",
          title: isTh
            ? `ตารางสรุปข้อมูล: ${sheet.sheetName === "CSV" ? sheet.sourceName : sheet.sheetName}`
            : `Summary Table: ${sheet.sheetName}`,
          subtitle: isTh
            ? `สรุปจากข้อมูลดิบทั้งหมด ${sheet.totalRows.toLocaleString()} แถว`
            : `Aggregated from ${sheet.totalRows.toLocaleString()} raw rows`,
          table: {
            headers: sheet.previewHeaders,
            rows: sheet.previewRows,
          },
          bullets: [
            isTh
              ? `คำนวณอัตโนมัติจากข้อมูลจริงทั้งหมด ${sheet.totalRows.toLocaleString()} แถว • สามารถแก้ไขตัวเลขและ Export เป็น Native PowerPoint Table ได้ทันที`
              : `Auto-computed from ${sheet.totalRows.toLocaleString()} rows • Exports as an editable PowerPoint table.`,
          ],
          sourceCitation: cite,
        })
      );
    }
  });

  // 3. Qualitative Slides from PDF / Word / Meeting Transcripts
  const allDecisions = summary.documents.flatMap((d) => d.decisions);
  const allRisks = summary.documents.flatMap((d) => d.risks);
  const allActions = summary.documents.flatMap((d) => d.actionItems);
  const allQuantFacts = summary.documents.flatMap((d) => d.quantifiedFacts);
  const docCite = includeCitations
    ? summary.documents.map((d) => d.citation).slice(0, 2).join("  |  ")
    : undefined;

  if (summary.documents.length > 0) {
    // 3a. Executive Summary Pillars from top sections or facts
    const allSections = summary.documents.flatMap((d) =>
      d.sections.map((sec) => ({ ...sec, cite: d.citation }))
    );

    if (allSections.length >= 2) {
      slides.push(
        buildSlideFromLayout({
          layout: "executive-summary",
          theme,
          language,
          kicker: "DISTILLED EXECUTIVE SUMMARY",
          title: isTh
            ? "สรุปประเด็นหลักจากการย่อยเอกสารดิบ"
            : "Key Themes Distilled from Source Documents",
          subtitle: isTh
            ? `คัดกรองเฉพาะสาระสำคัญจาก ${summary.documents.length} เอกสาร (${summary.totalCharsAnalyzed.toLocaleString()} ตัวอักษร)`
            : `Distilled from ${summary.documents.length} source documents`,
          cards: allSections.slice(0, 3).map((sec, i) => ({
            tag: `0${i + 1}`,
            title: sec.heading.slice(0, 44),
            body: sec.bullets
              .slice(0, 3)
              .map((b) => `• ${b.slice(0, 88)}`)
              .join("\n"),
          })),
          sourceCitation: docCite,
        })
      );
    }

    // 3b. Decisions / Highlights vs Risks / Blockers (great for Meeting Transcripts & Long Reports!)
    if (allDecisions.length > 0 || allRisks.length > 0 || allQuantFacts.length > 0) {
      slides.push(
        buildSlideFromLayout({
          layout: "two-column",
          theme,
          language,
          kicker: "KEY FINDINGS & RISKS",
          title: isTh
            ? "ข้อสรุป / ตัวเลขสำคัญ เทียบกับความเสี่ยงที่ต้องเร่งแก้ไข"
            : "Key Decisions & Metrics vs Risks to Address",
          subtitle: isTh
            ? "แยกประเด็นเชิงบวกและจุดเฝ้าระวังออกจากข้อมูลดิบอย่างชัดเจน"
            : "Separating confirmed facts/decisions from operational blockers",
          cards: [
            {
              tag: isTh ? "ข้อสรุป & ตัวเลขสำคัญ" : "DECISIONS & KEY FACTS",
              title: isTh ? "สาระสำคัญที่ได้รับการยืนยัน" : "Verified Takeaways",
              body: [...allDecisions.slice(0, 3), ...allQuantFacts.slice(0, 3)]
                .slice(0, 4)
                .map((x) => `• ${x.slice(0, 110)}`)
                .join("\n") || "• สรุปประเด็นหลักตามเอกสารแนบ",
            },
            {
              tag: isTh ? "ความเสี่ยง & คอขวด" : "RISKS & BLOCKERS",
              title: isTh ? "ประเด็นที่ผู้บริหารต้องจับตา" : "Priority Risks & Gaps",
              body:
                allRisks
                  .slice(0, 4)
                  .map((x) => `• ${x.slice(0, 110)}`)
                  .join("\n") ||
                (isTh
                  ? "• ยังไม่พบความเสี่ยงวิกฤตในเอกสารต้นฉบับ\n• ควรติดตามตัวชี้วัดและกำหนดส่งมอบตามแผน"
                  : "• No critical blockers flagged in source text\n• Monitor delivery milestones weekly"),
            },
          ],
          sourceCitation: docCite,
        })
      );
    }

    // 3c. Action Plan Roadmap (if actions detected OR management/deep-dive)
    if (allActions.length > 0) {
      const phases = allActions.slice(0, 4).map((act, idx) => ({
        tag: `ACTION 0${idx + 1}`,
        title: act.slice(0, 38) + (act.length > 38 ? "..." : ""),
        body: `• ${act.slice(0, 140)}`,
      }));
      while (phases.length < 4) {
        phases.push({
          tag: `ACTION 0${phases.length + 1}`,
          title: isTh ? "ติดตามผลและรายงานความคืบหน้า" : "Track & Review Progress",
          body: isTh
            ? "• สรุปผลลัพธ์เทียบเป้าหมายในการประชุมครั้งถัดไป"
            : "• Review measurable outcomes in next check-in",
        });
      }
      slides.push(
        buildSlideFromLayout({
          layout: "roadmap",
          theme,
          language,
          kicker: "ACTION PLAN & NEXT STEPS",
          title: isTh
            ? "แผนปฏิบัติการและผู้รับผิดชอบ (Action Plan)"
            : "Extracted Action Plan & Execution Steps",
          subtitle: isTh
            ? "สกัดรายการงานที่ต้องดำเนินการต่อจากบันทึกและเอกสารต้นฉบับ"
            : "Concrete action items extracted from source materials",
          cards: phases,
          sourceCitation: docCite,
        })
      );
    }

    // 3d. Deep-Dive extra section slides
    if (audience === "deep-dive" && allSections.length > 3) {
      allSections.slice(3, 7).forEach((sec, idx) => {
        const mid = Math.max(1, Math.ceil(sec.bullets.length / 2));
        slides.push(
          buildSlideFromLayout({
            layout: "two-column",
            theme,
            language,
            kicker: `DEEP-DIVE SECTION 0${idx + 4}`,
            title: sec.heading,
            cards: [
              {
                tag: isTh ? "ข้อมูลสำคัญ" : "DETAILS",
                title: isTh ? "ประเด็นวิเคราะห์ (ส่วนที่ 1)" : "Key Points (Part 1)",
                body: sec.bullets
                  .slice(0, mid)
                  .map((b) => `• ${b.slice(0, 115)}`)
                  .join("\n"),
              },
              {
                tag: isTh ? "รายละเอียดเพิ่มเติม" : "ADDITIONAL CONTEXT",
                title: isTh ? "ประเด็นวิเคราะห์ (ส่วนที่ 2)" : "Key Points (Part 2)",
                body: (sec.bullets.slice(mid).length
                  ? sec.bullets.slice(mid)
                  : sec.bullets.slice(0, mid)
                )
                  .map((b) => `• ${b.slice(0, 115)}`)
                  .join("\n"),
              },
            ],
            sourceCitation: includeCitations ? sec.cite : undefined,
          })
        );
      });
    }
  }

  // Final Closing Slide
  slides.push(
    buildSlideFromLayout({
      layout: "closing-cta",
      theme,
      language,
      title: isTh ? "สรุปและข้อเสนอเพื่อพิจารณา" : "Summary & Decisions Needed",
      subtitle: isTh
        ? `จัดทำจากข้อมูลจริง ${uniqueSources.length} แหล่ง • พร้อมนำไปแก้ไขและ Export เป็น PowerPoint (.pptx)`
        : `Synthesized from ${uniqueSources.length} verified sources • Ready to present or export to .pptx`,
      bullets: uniqueSources.slice(0, 3),
    })
  );

  return {
    id: uid("deck"),
    title: deckTitle,
    subtitle: `${audienceLabel} • Raw Data-to-Deck`,
    framework: "executive-qbr",
    themeId: theme.id,
    language,
    updatedAt: new Date().toISOString(),
    slides,
  };
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const mode = String(formData.get("mode") || "analyze") as "analyze" | "build";
    const title = String(formData.get("title") || "");
    const rawText = String(formData.get("rawText") || "").trim();
    const audience = String(formData.get("audience") || "executive") as AudienceMode;
    const themeId = String(formData.get("themeId") || "executive-navy");
    const language = (String(formData.get("language") || "th") === "en"
      ? "en"
      : "th") as "th" | "en";
    const includeCitations = String(formData.get("includeCitations") || "true") !== "false";
    const provider = String(formData.get("provider") || "demo") as AIProvider;
    const apiKey = String(formData.get("apiKey") || "");
    const model = String(formData.get("model") || "");
    const activeSkillsPrompt = String(formData.get("activeSkillsPrompt") || "");

    const files = formData
      .getAll("files")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    const sheets: SheetDigest[] = [];
    const documents: DocumentDigest[] = [];
    const warnings: string[] = [];

    for (const file of files) {
      try {
        await parseUploadedFile(file, sheets, documents, warnings);
      } catch (err) {
        warnings.push(
          `อ่านไฟล์ ${file.name} ไม่สำเร็จ: ${
            err instanceof Error ? err.message : "Unknown error"
          }`
        );
      }
    }

    if (rawText) {
      const maybeTable = detectDelimiterTable(rawText);
      if (maybeTable) {
        const digest = crunchTabularData({
          sourceName: "Pasted Table Data",
          sheetName: "CSV",
          rawRows: maybeTable,
        });
        if (digest) sheets.push(digest);
      } else {
        documents.push(
          distillDocumentText({
            sourceName: "Pasted Notes / Transcript",
            sourceType: "text",
            rawText,
          })
        );
      }
    }

    if (sheets.length === 0 && documents.length === 0) {
      return NextResponse.json(
        {
          error:
            warnings[0] ||
            "ไม่พบข้อมูลที่สามารถวิเคราะห์ได้ กรุณาอัปโหลดไฟล์ .xlsx / .csv / .pdf / .docx หรือวางข้อความ",
        },
        { status: 400 }
      );
    }

    const summary: IngestionSummary = {
      sheets,
      documents,
      totalFiles: files.length + (rawText ? 1 : 0),
      totalRowsAnalyzed: sheets.reduce((s, x) => s + x.totalRows, 0),
      totalCharsAnalyzed: documents.reduce((s, x) => s + x.charCount, 0),
      warnings,
    };

    if (mode === "analyze") {
      return NextResponse.json({ summary });
    }

    // mode === "build"
    // If Gemini/OpenAI is enabled, synthesize an executive deck strictly grounded in the crunched facts!
    if (
      provider !== "demo" &&
      (apiKey || process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY)
    ) {
      const targetSlideRange =
        audience === "executive"
          ? "6 to 7 slides (boardroom executive summary: crisp KPIs, top charts, key decisions)"
          : audience === "management"
            ? "9 to 12 slides (management review: KPIs, trends, category pivot/Pareto, table, risks & action roadmap)"
            : "13 to 16 slides (comprehensive deep-dive covering every sheet and major document section)";

      const compactContext = JSON.stringify(
        {
          sheets: sheets.map((s) => ({
            citation: s.citation,
            totalRows: s.totalRows,
            metrics: s.metrics,
            timeSeries: s.timeSeries,
            categoryPivot: s.categoryPivot,
            previewTable: { headers: s.previewHeaders, rows: s.previewRows },
          })),
          documents: documents.map((d) => ({
            citation: d.citation,
            type: d.sourceType,
            sections: d.sections.slice(0, 8),
            quantifiedFacts: d.quantifiedFacts,
            decisions: d.decisions,
            risks: d.risks,
            actionItems: d.actionItems,
          })),
        },
        null,
        0
      ).slice(0, 26000);

      const langRule =
        language === "th"
          ? "Write ALL slide content in crisp, executive Thai business language."
          : "Write ALL slide content in crisp consulting-grade English.";

      const systemPrompt = `You are a McKinsey Principal & Lead Data Storyteller.
Synthesize the verified pre-computed raw data digest below into ${targetSlideRange}.
CRITICAL ZERO-HALLUCINATION RULE:
- NEVER invent numbers. Every KPI, chart value, and table figure MUST come verbatim from the verified JSON digest.
- Include "sourceCitation" on every content slide referencing the exact citation from the digest.
Return STRICT JSON:
{
  "deckTitle": "string",
  "slides": [
    {
      "layout": "cover | executive-summary | kpi-bento | two-column | chart-insights | financial-table | swot-grid | strategy-matrix | roadmap | competitive-matrix | sales-funnel | pricing-cards | org-chart | closing-cta",
      "kicker": "SHORT TAG",
      "title": "Action headline (conclusion-first)",
      "subtitle": "1-sentence synthesis",
      "sourceCitation": "ที่มา: ...",
      "bullets": ["..."],
      "cards": [{"tag":"01","title":"...","body":"• ...\\n• ..."}],
      "kpis": [{"label":"...","value":"...","delta":"...","positive":true,"subtext":"..."}],
      "chart": {"chartType":"bar|line|donut","title":"...","seriesName":"...","unit":"","data":[{"label":"...","value":123}]},
      "table": {"headers":["..."],"rows":[["..."]]},
      "notes": "Brief executive speaker notes"
    }
  ]
}
${langRule}
${activeSkillsPrompt}`;

      const raw = await callLLM({
        provider,
        apiKey,
        model,
        systemPrompt,
        userPrompt: `Requested Title: ${title || "Auto-select executive title"}\nAudience Mode: ${audience}\nVerified Raw Data Digest:\n${compactContext}`,
        jsonMode: true,
        feature: "raw-data-ingest",
      });

      if (raw) {
        const parsed = extractJson<{
          deckTitle?: string;
          slides?: (BuildSlideInput & { layout: LayoutTemplateId })[];
        }>(raw);
        if (parsed?.slides?.length) {
          const theme = getThemeById(themeId);
          const builtSlides = parsed.slides.map((spec) =>
            buildSlideFromLayout({
              ...spec,
              theme,
              language,
              sourceCitation: includeCitations ? spec.sourceCitation : undefined,
            })
          );
          const deck: PresentationDeck = {
            id: uid("deck"),
            title: parsed.deckTitle || title || "Executive Data Deck",
            subtitle: `${audience.toUpperCase()} • AI Synthesized`,
            framework: "executive-qbr",
            themeId: theme.id,
            language,
            updatedAt: new Date().toISOString(),
            slides: builtSlides,
          };
          return NextResponse.json({ deck, summary, usedProvider: provider });
        }
      }
    }

    // Deterministic Zero-Hallucination Local Builder
    const deck = buildDeterministicRawDataDeck({
      title,
      summary,
      audience,
      themeId,
      language,
      includeCitations,
    });
    return NextResponse.json({ deck, summary, usedProvider: "demo" });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "เกิดข้อผิดพลาดในการประมวลผลข้อมูลดิบ",
      },
      { status: 500 }
    );
  }
}
