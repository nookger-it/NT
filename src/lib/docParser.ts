import {
  ChartDataPoint,
  DeckTheme,
  PresentationDeck,
  Slide,
} from "@/types/presentation";
import { buildSlideFromLayout, uid } from "./slideBuilder";
import { getThemeById } from "./themes";

export interface ParsedCsvResult {
  headers: string[];
  rows: string[][];
  labelColumnIndex: number;
  numericColumnIndices: number[];
  summaryKpis: {
    label: string;
    value: string;
    delta: string;
    positive: boolean;
    subtext: string;
  }[];
  chartData: ChartDataPoint[];
  chartSeriesName: string;
}

function parseCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function toNumber(raw: string): number | null {
  const cleaned = raw.replace(/[฿$,%\s,]/g, "").trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function parseStructuredTableText(rawText: string): ParsedCsvResult | null {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return null;

  const first = lines[0];
  const delimiter = first.includes("\t")
    ? "\t"
    : first.includes(",")
      ? ","
      : first.includes(";")
        ? ";"
        : null;
  if (!delimiter) return null;

  const parsed = lines.map((l) => parseCsvLine(l, delimiter));
  const colCount = parsed[0].length;
  if (colCount < 2) return null;

  const headers = parsed[0].slice(0, 6);
  const rows = parsed
    .slice(1, 25)
    .map((r) => headers.map((_, idx) => r[idx] ?? ""));

  const numericColumnIndices: number[] = [];
  for (let c = 0; c < headers.length; c++) {
    const numericCount = rows.filter((r) => toNumber(r[c]) !== null).length;
    if (numericCount >= Math.max(1, Math.floor(rows.length * 0.6))) {
      numericColumnIndices.push(c);
    }
  }

  const labelColumnIndex =
    headers.findIndex((_, i) => !numericColumnIndices.includes(i)) >= 0
      ? headers.findIndex((_, i) => !numericColumnIndices.includes(i))
      : 0;

  const primaryMetricCol =
    numericColumnIndices[0] ?? (headers.length > 1 ? 1 : 0);

  const chartData: ChartDataPoint[] = rows.slice(0, 8).map((r, i) => ({
    label: (r[labelColumnIndex] || `Row ${i + 1}`).slice(0, 18),
    value: toNumber(r[primaryMetricCol]) ?? 0,
  }));

  const summaryKpis = numericColumnIndices.slice(0, 4).map((colIdx) => {
    const vals = rows
      .map((r) => toNumber(r[colIdx]))
      .filter((v): v is number => v !== null);
    const total = vals.reduce((s, v) => s + v, 0);
    const firstVal = vals[0] ?? 0;
    const lastVal = vals[vals.length - 1] ?? 0;
    const growthPct =
      firstVal !== 0 ? Math.round(((lastVal - firstVal) / Math.abs(firstVal)) * 100) : 0;
    const avg = vals.length ? total / vals.length : 0;

    return {
      label: headers[colIdx],
      value:
        total >= 1_000_000
          ? `${(total / 1_000_000).toFixed(1)}M`
          : total >= 10_000
            ? `${(total / 1_000).toFixed(1)}K`
            : Number.isInteger(total)
              ? total.toLocaleString()
              : total.toFixed(1),
      delta: `${growthPct >= 0 ? "+" : ""}${growthPct}% ช่วงข้อมูล`,
      positive: growthPct >= 0,
      subtext: `เฉลี่ย ${avg.toFixed(1)} (${vals.length} รายการ)`,
    };
  });

  return {
    headers,
    rows,
    labelColumnIndex,
    numericColumnIndices,
    summaryKpis,
    chartData,
    chartSeriesName: headers[primaryMetricCol] || "Value",
  };
}

export function buildInstantDataSlidesFromCsv(params: {
  title: string;
  csv: ParsedCsvResult;
  themeId: string;
  language: "th" | "en";
}): Slide[] {
  const { title, csv, themeId, language } = params;
  const theme: DeckTheme = getThemeById(themeId);
  const isTh = language === "th";
  const slides: Slide[] = [];

  if (csv.summaryKpis.length >= 2) {
    const paddedKpis = [...csv.summaryKpis];
    while (paddedKpis.length < 4) {
      paddedKpis.push({
        label: isTh ? "จำนวนรายการข้อมูล" : "Total Records",
        value: String(csv.rows.length),
        delta: `${csv.headers.length} คอลัมน์`,
        positive: true,
        subtext: isTh ? "นำเข้าจากไฟล์ CSV/ตาราง" : "Imported from dataset",
      });
    }
    slides.push(
      buildSlideFromLayout({
        layout: "kpi-bento",
        theme,
        language,
        kicker: "DATA KPI SUMMARY",
        title: isTh ? `สรุปตัวเลขสำคัญ: ${title}` : `Key Metrics: ${title}`,
        subtitle: isTh
          ? `คำนวณอัตโนมัติจากข้อมูล ${csv.rows.length} แถว × ${csv.headers.length} คอลัมน์`
          : `Auto-computed from ${csv.rows.length} rows × ${csv.headers.length} columns`,
        kpis: paddedKpis,
        bullets: [
          isTh
            ? `ตัวชี้วัดหลัก "${csv.chartSeriesName}" มีค่าสูงสุดที่ ${Math.max(
                ...csv.chartData.map((d) => d.value),
                0
              ).toLocaleString()} และค่าต่ำสุดที่ ${Math.min(
                ...csv.chartData.map((d) => d.value),
                0
              ).toLocaleString()}`
            : `Primary metric "${csv.chartSeriesName}" ranges from ${Math.min(
                ...csv.chartData.map((d) => d.value),
                0
              ).toLocaleString()} to ${Math.max(
                ...csv.chartData.map((d) => d.value),
                0
              ).toLocaleString()}.`,
        ],
      })
    );
  }

  if (csv.chartData.length >= 2) {
    const maxPt = [...csv.chartData].sort((a, b) => b.value - a.value)[0];
    const minPt = [...csv.chartData].sort((a, b) => a.value - b.value)[0];
    const sum = csv.chartData.reduce((s, d) => s + d.value, 0);

    slides.push(
      buildSlideFromLayout({
        layout: "chart-insights",
        theme,
        language,
        kicker: "AUTO CHART ANALYTICS",
        title: isTh
          ? `วิเคราะห์แนวโน้ม ${csv.chartSeriesName}`
          : `${csv.chartSeriesName} Breakdown`,
        subtitle: title,
        chart: {
          chartType: "bar",
          title: csv.chartSeriesName,
          seriesName: csv.chartSeriesName,
          data: csv.chartData,
        },
        bullets: isTh
          ? [
              `กลุ่มที่ทำผลงานสูงสุดคือ "${maxPt.label}" ด้วยค่า ${maxPt.value.toLocaleString()}`,
              `กลุ่มที่ต่ำสุดคือ "${minPt.label}" (${minPt.value.toLocaleString()}) ควรวิเคราะห์สาเหตุเพิ่มเติม`,
              `ยอดรวมของกลุ่มตัวอย่างในกราฟเท่ากับ ${sum.toLocaleString()} (เฉลี่ย ${(
                sum / csv.chartData.length
              ).toFixed(1)} ต่อรายการ)`,
            ]
          : [
              `Top performer is "${maxPt.label}" at ${maxPt.value.toLocaleString()}`,
              `Lowest segment is "${minPt.label}" (${minPt.value.toLocaleString()}) — review optimization levers`,
              `Combined total across plotted items is ${sum.toLocaleString()} (avg ${(
                sum / csv.chartData.length
              ).toFixed(1)})`,
            ],
      })
    );
  }

  slides.push(
    buildSlideFromLayout({
      layout: "financial-table",
      theme,
      language,
      kicker: "STRUCTURED DATASET",
      title: isTh ? `ตารางข้อมูล: ${title}` : `Data Table: ${title}`,
      subtitle: isTh
        ? `แสดงข้อมูล ${Math.min(csv.rows.length, 7)} แถวแรกจากทั้งหมด ${csv.rows.length} แถว`
        : `Showing top ${Math.min(csv.rows.length, 7)} of ${csv.rows.length} rows`,
      table: {
        headers: csv.headers,
        rows: csv.rows.slice(0, 7),
      },
      bullets: [
        isTh
          ? "ตารางนี้สามารถแก้ไขตัวเลขแต่ละช่องได้จากแถบขวา และส่งออกเป็น Native Table ในไฟล์ PowerPoint (.pptx)"
          : "All cells are editable in the right panel and export as a native PowerPoint table.",
      ],
    })
  );

  return slides;
}

export function buildDeckFromDocumentText(params: {
  title: string;
  rawText: string;
  themeId: string;
  language: "th" | "en";
}): PresentationDeck {
  const { title, rawText, themeId, language } = params;
  const theme = getThemeById(themeId);
  const isTh = language === "th";

  const csv = parseStructuredTableText(rawText);
  if (csv) {
    const cover = buildSlideFromLayout({
      layout: "cover",
      theme,
      language,
      kicker: "DATA REPORT DECK",
      title: title || (isTh ? "รายงานวิเคราะห์ข้อมูลธุรกิจ" : "Business Data Report"),
      subtitle: isTh
        ? `แปลงจากข้อมูลตาราง ${csv.rows.length} รายการ × ${csv.headers.length} ตัวชี้วัด`
        : `Generated from structured dataset (${csv.rows.length} rows × ${csv.headers.length} columns)`,
    });
    const dataSlides = buildInstantDataSlidesFromCsv({
      title,
      csv,
      themeId,
      language,
    });
    return {
      id: uid("deck"),
      title: title || "Data Report Deck",
      subtitle: "Document & CSV-to-Deck",
      framework: "executive-qbr",
      themeId: theme.id,
      language,
      updatedAt: new Date().toISOString(),
      slides: [cover, ...dataSlides],
    };
  }

  // Parse Markdown / plain report into sections
  const paragraphs = rawText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const sections: { heading: string; bullets: string[] }[] = [];
  let current: { heading: string; bullets: string[] } | null = null;

  for (const block of paragraphs) {
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const first = lines[0];
    if (first.startsWith("#") || (first.length < 70 && lines.length > 1)) {
      if (current) sections.push(current);
      current = {
        heading: first.replace(/^#+\s*/, ""),
        bullets: lines.slice(1).map((l) => l.replace(/^[-*•]\s*/, "")),
      };
    } else {
      if (!current) {
        current = {
          heading: isTh ? "สรุปประเด็นสำคัญจากเอกสาร" : "Executive Overview",
          bullets: [],
        };
      }
      lines.forEach((l) => current!.bullets.push(l.replace(/^[-*•]\s*/, "")));
    }
  }
  if (current) sections.push(current);

  const slides: Slide[] = [
    buildSlideFromLayout({
      layout: "cover",
      theme,
      language,
      kicker: "DOCUMENT TO DECK",
      title: title || sections[0]?.heading || (isTh ? "สรุปรายงานธุรกิจ" : "Business Report"),
      subtitle: isTh
        ? "สรุปและจัดโครงสร้างอัตโนมัติจากเอกสารต้นฉบับ"
        : "Structured executive deck synthesized from source document",
    }),
  ];

  // Build cards from up to 3 sections or chunked bullets
  if (sections.length >= 3) {
    slides.push(
      buildSlideFromLayout({
        layout: "executive-summary",
        theme,
        language,
        kicker: "EXECUTIVE SUMMARY",
        title: isTh ? "ภาพรวมประเด็นหลักจากเอกสาร" : "Core Takeaways",
        cards: sections.slice(0, 3).map((sec, idx) => ({
          tag: `0${idx + 1}`,
          title: sec.heading.slice(0, 46),
          body:
            sec.bullets
              .slice(0, 4)
              .map((b) => `• ${b.slice(0, 90)}`)
              .join("\n") || "• รายละเอียดสำคัญจากเอกสาร",
        })),
      })
    );
  }

  sections.slice(0, 4).forEach((sec, idx) => {
    const half = Math.ceil(sec.bullets.length / 2);
    const leftBullets = sec.bullets.slice(0, Math.max(1, half));
    const rightBullets = sec.bullets.slice(Math.max(1, half));
    slides.push(
      buildSlideFromLayout({
        layout: "two-column",
        theme,
        language,
        kicker: `SECTION 0${idx + 1}`,
        title: sec.heading,
        cards: [
          {
            tag: isTh ? "ประเด็นหลัก" : "KEY POINTS",
            title: isTh ? "รายละเอียดและข้อค้นพบ" : "Findings & Context",
            body:
              leftBullets.map((b) => `• ${b.slice(0, 120)}`).join("\n") ||
              `• ${sec.heading}`,
          },
          {
            tag: isTh ? "ข้อเสนอแนะ" : "IMPLICATIONS",
            title: isTh ? "แนวทางและผลกระทบต่อธุรกิจ" : "Business Implications",
            body:
              (rightBullets.length ? rightBullets : leftBullets)
                .map((b) => `• ${b.slice(0, 120)}`)
                .join("\n"),
          },
        ],
      })
    );
  });

  slides.push(
    buildSlideFromLayout({
      layout: "closing-cta",
      theme,
      language,
      title: isTh ? "สรุปและขั้นตอนถัดไป" : "Summary & Next Steps",
      subtitle: title || (isTh ? "พร้อมนำเสนอและดำเนินการต่อ" : "Ready for execution"),
    })
  );

  return {
    id: uid("deck"),
    title: title || sections[0]?.heading || "Document Deck",
    subtitle: "Document-to-Deck",
    framework: "executive-qbr",
    themeId: theme.id,
    language,
    updatedAt: new Date().toISOString(),
    slides,
  };
}
