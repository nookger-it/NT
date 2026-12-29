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
  buildCustomThemeFromPptxDna,
  parsePptxBuffer,
  PptxStyleDna,
} from "@/lib/pptxParser";
import {
  crunchTabularData,
  formatCompactNumber,
  SheetDigest,
} from "@/lib/dataCruncher";
import { distillDocumentText, DocumentDigest } from "@/lib/textDistiller";
import { buildSlideFromLayout, BuildSlideInput, uid } from "@/lib/slideBuilder";
import { callLLM, extractJson } from "@/lib/llmClient";

async function parseNewDataFiles(
  files: File[],
  rawText: string
): Promise<{ sheets: SheetDigest[]; documents: DocumentDigest[] }> {
  const sheets: SheetDigest[] = [];
  const documents: DocumentDigest[] = [];

  for (const file of files) {
    const name = file.name || "data_file";
    const lower = name.toLowerCase();
    const ab = await file.arrayBuffer();
    const buf = Buffer.from(ab);

    if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
      const wb = XLSX.read(buf, { type: "buffer" });
      for (const sName of wb.SheetNames.slice(0, 6)) {
        const ws = wb.Sheets[sName];
        if (!ws) continue;
        const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
          header: 1,
          defval: "",
        });
        const d = crunchTabularData({ sourceName: name, sheetName: sName, rawRows: rows });
        if (d) sheets.push(d);
      }
    } else if (lower.endsWith(".csv") || lower.endsWith(".tsv")) {
      const wb = XLSX.read(buf.toString("utf-8"), { type: "string" });
      const sName = wb.SheetNames[0];
      if (sName) {
        const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sName], {
          header: 1,
          defval: "",
        });
        const d = crunchTabularData({ sourceName: name, sheetName: "CSV", rawRows: rows });
        if (d) sheets.push(d);
      }
    } else if (lower.endsWith(".docx")) {
      const res = await mammoth.extractRawText({ buffer: buf });
      if (res.value?.trim()) {
        documents.push(
          distillDocumentText({
            sourceName: name,
            sourceType: "docx",
            rawText: res.value,
          })
        );
      }
    } else if (lower.endsWith(".pdf")) {
      const res = await extractText(new Uint8Array(ab), { mergePages: true });
      const text =
        typeof res.text === "string"
          ? res.text
          : Array.isArray(res.text)
            ? (res.text as string[]).join("\n\n")
            : "";
      if (text.trim()) {
        documents.push(
          distillDocumentText({
            sourceName: name,
            sourceType: "pdf",
            rawText: text,
            pageCount: res.totalPages,
          })
        );
      }
    } else {
      const text = buf.toString("utf-8").trim();
      if (text) {
        documents.push(
          distillDocumentText({ sourceName: name, sourceType: "text", rawText: text })
        );
      }
    }
  }

  if (rawText.trim()) {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const first = lines[0] || "";
    const delim = first.includes("\t") ? "\t" : first.includes(",") ? "," : null;
    const isCsv =
      delim !== null &&
      lines.length >= 3 &&
      first.split(delim).length >= 2 &&
      lines
        .slice(1, 8)
        .filter((l) => l.split(delim).length >= 2).length /
        Math.min(7, lines.length - 1) >=
        0.75;

    if (isCsv) {
      const wb = XLSX.read(rawText, { type: "string" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      if (ws) {
        const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
          header: 1,
          defval: "",
        });
        const d = crunchTabularData({
          sourceName: "ข้อมูลปีใหม่ (ตาราง)",
          sheetName: "CSV",
          rawRows: rows,
        });
        if (d) sheets.push(d);
      }
    } else {
      documents.push(
        distillDocumentText({
          sourceName: "ข้อมูลปีใหม่ (ข้อความ/โน้ต)",
          sourceType: "text",
          rawText,
        })
      );
    }
  }

  return { sheets, documents };
}

function buildDeterministicRefreshedDeck(params: {
  dna: PptxStyleDna;
  newTitle: string;
  sheets: SheetDigest[];
  documents: DocumentDigest[];
  language: "th" | "en";
}): PresentationDeck {
  const { dna, newTitle, sheets, documents, language } = params;
  const customTheme = buildCustomThemeFromPptxDna(dna);
  const isTh = language === "th";

  const primarySheet = sheets[0] ?? null;
  const primaryDoc = documents[0] ?? null;
  const allSections = documents.flatMap((d) => d.sections);
  const allFacts = documents.flatMap((d) => d.quantifiedFacts);
  const allDecisions = documents.flatMap((d) => d.decisions);
  const allRisks = documents.flatMap((d) => d.risks);
  const allActions = documents.flatMap((d) => d.actionItems);

  let sectionCursor = 0;
  let sheetCursor = 0;

  const slides: Slide[] = dna.blueprint.map((bp, idx) => {
    const layout = bp.detectedLayout;
    const refKicker = `REF STYLE • SLIDE 0${idx + 1}`;
    const sourceCite =
      primarySheet?.citation || primaryDoc?.citation || undefined;

    if (layout === "cover" || idx === 0) {
      return buildSlideFromLayout({
        layout: "cover",
        theme: customTheme,
        language,
        kicker: isTh ? "UPDATED FROM REFERENCE DECK" : "REFRESHED PRESENTATION",
        title: newTitle || `${bp.title} (Updated)`,
        subtitle: isTh
          ? `ปรับปรุงข้อมูลล่าสุดโดยอ้างอิงโครงสร้างและโทนสีจาก "${dna.fileName}"`
          : `Refreshed with latest data following the blueprint of "${dna.fileName}"`,
        bullets: [
          isTh
            ? `อ้างอิงสไตล์ต้นแบบ: ${dna.fileName} (${dna.slideCount} หน้า)`
            : `Reference Style: ${dna.fileName} (${dna.slideCount} slides)`,
        ],
      });
    }

    if (layout === "kpi-bento" && primarySheet && primarySheet.metrics.length > 0) {
      const kpis = primarySheet.metrics.slice(0, 4).map((m) => ({
        label: m.column,
        value: m.formattedSum,
        delta:
          m.growthPct !== null
            ? `${m.growthPct >= 0 ? "+" : ""}${m.growthPct}%`
            : `เฉลี่ย ${m.formattedAvg}`,
        positive: m.growthPct === null ? true : m.growthPct >= 0,
        subtext: `Min ${formatCompactNumber(m.min)} • Max ${formatCompactNumber(m.max)}`,
      }));
      while (kpis.length < 4) {
        kpis.push({
          label: isTh ? "รายการข้อมูล" : "Records",
          value: primarySheet.totalRows.toLocaleString(),
          delta: primarySheet.sheetName,
          positive: true,
          subtext: primarySheet.sourceName,
        });
      }
      return buildSlideFromLayout({
        layout: "kpi-bento",
        theme: customTheme,
        language,
        kicker: refKicker,
        title: bp.title,
        subtitle: isTh
          ? `อัปเดตตัวเลขจริงจาก ${primarySheet.sourceName}`
          : `Updated with verified numbers from ${primarySheet.sourceName}`,
        kpis,
        sourceCitation: primarySheet.citation,
      });
    }

    if (layout === "chart-insights" && primarySheet) {
      const sheet = sheets[sheetCursor % Math.max(1, sheets.length)] ?? primarySheet;
      sheetCursor += 1;
      const chartData =
        sheet.timeSeries?.points ??
        sheet.categoryPivot?.topItems.map((t) => ({
          label: t.label,
          value: t.value,
        })) ??
        [];
      if (chartData.length >= 2) {
        return buildSlideFromLayout({
          layout: "chart-insights",
          theme: customTheme,
          language,
          kicker: refKicker,
          title: bp.title,
          chart: {
            chartType:
              sheet.timeSeries?.recommendedChart ??
              sheet.categoryPivot?.recommendedChart ??
              "bar",
            title:
              sheet.timeSeries?.metricName ??
              sheet.categoryPivot?.metricName ??
              bp.title,
            seriesName: sheet.metrics[0]?.column ?? "Value",
            data: chartData,
          },
          bullets: allFacts.length
            ? allFacts.slice(0, 3)
            : [
                `ข้อมูลล่าสุดจาก ${sheet.sourceName} (${sheet.totalRows} แถว)`,
                sheet.categoryPivot
                  ? `กลุ่มอันดับ 1: ${sheet.categoryPivot.topItems[0]?.label} (${sheet.categoryPivot.topItems[0]?.sharePct}%)`
                  : `ค่าเฉลี่ยรวม ${sheet.metrics[0]?.formattedAvg ?? "-"}`,
              ],
          sourceCitation: sheet.citation,
        });
      }
    }

    if (
      (layout === "financial-table" || layout === "competitive-matrix") &&
      primarySheet
    ) {
      return buildSlideFromLayout({
        layout,
        theme: customTheme,
        language,
        kicker: refKicker,
        title: bp.title,
        table: {
          headers: primarySheet.previewHeaders,
          rows: primarySheet.previewRows,
        },
        sourceCitation: primarySheet.citation,
      });
    }

    if (layout === "roadmap" && allActions.length > 0) {
      const cards = allActions.slice(0, 4).map((a, i) => ({
        tag: `PHASE 0${i + 1}`,
        title: a.slice(0, 36),
        body: `• ${a.slice(0, 140)}`,
      }));
      while (cards.length < 4) {
        cards.push({
          tag: `PHASE 0${cards.length + 1}`,
          title: isTh ? "ติดตามและประเมินผล" : "Track & Review",
          body: isTh ? "• ทบทวนผลลัพธ์เทียบเป้าหมาย" : "• Review outcomes vs KPI",
        });
      }
      return buildSlideFromLayout({
        layout: "roadmap",
        theme: customTheme,
        language,
        kicker: refKicker,
        title: bp.title,
        cards,
        sourceCitation: sourceCite,
      });
    }

    if (layout === "two-column" && (allDecisions.length > 0 || allRisks.length > 0)) {
      return buildSlideFromLayout({
        layout: "two-column",
        theme: customTheme,
        language,
        kicker: refKicker,
        title: bp.title,
        cards: [
          {
            tag: isTh ? "ไฮไลต์ & ข้อสรุปใหม่" : "UPDATED HIGHLIGHTS",
            title: isTh ? "ความคืบหน้าและตัวเลขหลัก" : "Key Progress & Facts",
            body: [...allDecisions, ...allFacts]
              .slice(0, 4)
              .map((x) => `• ${x.slice(0, 110)}`)
              .join("\n") || "• อัปเดตเนื้อหาล่าสุดเรียบร้อย",
          },
          {
            tag: isTh ? "ความเสี่ยง & ประเด็นต้องแก้" : "RISKS & PRIORITIES",
            title: isTh ? "จุดที่ต้องเร่งดำเนินการ" : "Key Focus Areas",
            body:
              allRisks
                .slice(0, 4)
                .map((x) => `• ${x.slice(0, 110)}`)
                .join("\n") || "• ติดตามความคืบหน้าตามแผน",
          },
        ],
        sourceCitation: sourceCite,
      });
    }

    if (layout === "closing-cta") {
      return buildSlideFromLayout({
        layout: "closing-cta",
        theme: customTheme,
        language,
        title: bp.title || (isTh ? "ขอบคุณ และขั้นตอนถัดไป" : "Thank You & Next Steps"),
        subtitle: newTitle || bp.snippets[0] || "",
      });
    }

    // Default: mirror layout & title, inject next distilled section if available
    const sec = allSections[sectionCursor];
    if (sec) sectionCursor += 1;
    return buildSlideFromLayout({
      layout,
      theme: customTheme,
      language,
      kicker: refKicker,
      title: sec?.heading || bp.title,
      subtitle: bp.snippets[0],
      bullets: sec?.bullets.length ? sec.bullets.slice(0, 4) : bp.snippets.slice(0, 3),
      sourceCitation: sourceCite,
    });
  });

  return {
    id: uid("deck"),
    title: newTitle || `${dna.fileName.replace(/\.pptx$/i, "")} (Updated)`,
    subtitle: `Refreshed from ${dna.fileName}`,
    framework: "executive-qbr",
    themeId: customTheme.isDark ? "midnight-pitch" : "executive-navy",
    language,
    updatedAt: new Date().toISOString(),
    slides,
  };
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const mode = String(formData.get("mode") || "analyze") as
      | "analyze"
      | "direct-import"
      | "refresh";
    const refFile = formData.get("referenceFile");

    if (!(refFile instanceof File) || refFile.size === 0) {
      return NextResponse.json(
        { error: "กรุณาอัปโหลดไฟล์ PowerPoint ต้นแบบ (.pptx)" },
        { status: 400 }
      );
    }
    if (!refFile.name.toLowerCase().endsWith(".pptx")) {
      return NextResponse.json(
        { error: "รองรับไฟล์นามสกุล .pptx เท่านั้น" },
        { status: 400 }
      );
    }

    const refBuffer = Buffer.from(await refFile.arrayBuffer());
    const { dna, importedDeck } = await parsePptxBuffer({
      buffer: refBuffer,
      fileName: refFile.name,
    });

    if (dna.slideCount === 0) {
      return NextResponse.json(
        { error: "ไม่พบหน้าสไลด์ในไฟล์ .pptx นี้" },
        { status: 400 }
      );
    }

    if (mode === "analyze") {
      return NextResponse.json({ dna });
    }

    if (mode === "direct-import") {
      return NextResponse.json({ dna, deck: importedDeck });
    }

    // mode === "refresh" (Reference PPTX + New Year Raw Data!)
    const newTitle = String(formData.get("newTitle") || "").trim();
    const newRawText = String(formData.get("newRawText") || "");
    const language = (String(formData.get("language") || "th") === "en"
      ? "en"
      : "th") as "th" | "en";
    const provider = String(formData.get("provider") || "demo") as AIProvider;
    const apiKey = String(formData.get("apiKey") || "");
    const model = String(formData.get("model") || "");
    const activeSkillsPrompt = String(formData.get("activeSkillsPrompt") || "");

    const newDataFiles = formData
      .getAll("newDataFiles")
      .filter((f): f is File => f instanceof File && f.size > 0);

    const { sheets, documents } = await parseNewDataFiles(newDataFiles, newRawText);

    // If user configured Gemini/OpenAI, let AI refresh every slide of the Reference Blueprint with the verified new data!
    if (
      provider !== "demo" &&
      (apiKey || process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY)
    ) {
      const customTheme = buildCustomThemeFromPptxDna(dna);
      const compactNewData = JSON.stringify({
        sheets: sheets.map((s) => ({
          citation: s.citation,
          metrics: s.metrics,
          timeSeries: s.timeSeries,
          categoryPivot: s.categoryPivot,
          previewTable: { headers: s.previewHeaders, rows: s.previewRows },
        })),
        documents: documents.map((d) => ({
          citation: d.citation,
          sections: d.sections.slice(0, 6),
          quantifiedFacts: d.quantifiedFacts,
          decisions: d.decisions,
          risks: d.risks,
          actionItems: d.actionItems,
        })),
      }).slice(0, 22000);

      const langRule =
        language === "th"
          ? "Write ALL updated slides in executive Thai matching the senior reference tone."
          : "Write ALL updated slides in executive English matching the reference tone.";

      const systemPrompt = `You are refreshing an existing corporate presentation to a new period/project while STRICTLY preserving the reference deck's structure, slide count (${dna.slideCount} slides), layout sequence, and storytelling style.
${dna.generatedSkillInstructions}
${activeSkillsPrompt}
ZERO-HALLUCINATION RULE: Populate all KPIs, charts, tables, and insights strictly using the new data digest provided.
Return STRICT JSON:
{
  "deckTitle": "string",
  "slides": [
    {
      "layout": "cover | executive-summary | kpi-bento | two-column | chart-insights | financial-table | swot-grid | strategy-matrix | roadmap | competitive-matrix | sales-funnel | pricing-cards | org-chart | closing-cta",
      "kicker": "string",
      "title": "string",
      "subtitle": "string",
      "sourceCitation": "string",
      "bullets": ["..."],
      "cards": [{"tag":"01","title":"...","body":"• ..."}],
      "kpis": [{"label":"...","value":"...","delta":"...","positive":true,"subtext":"..."}],
      "chart": {"chartType":"bar|line|donut","title":"...","seriesName":"...","data":[{"label":"...","value":10}]},
      "table": {"headers":["..."],"rows":[["..."]]}
    }
  ]
}
${langRule}`;

      const raw = await callLLM({
        provider,
        apiKey,
        model,
        systemPrompt,
        userPrompt: `New Deck Title: ${newTitle || "Update from Reference"}\nReference Slide Blueprint:\n${JSON.stringify(
          dna.blueprint
        )}\nNew Period Verified Data:\n${compactNewData}`,
        jsonMode: true,
        feature: "pptx-refresh",
      });

      if (raw) {
        const parsed = extractJson<{
          deckTitle?: string;
          slides?: (BuildSlideInput & { layout: LayoutTemplateId })[];
        }>(raw);
        if (parsed?.slides?.length) {
          const builtSlides = parsed.slides.map((spec) =>
            buildSlideFromLayout({
              ...spec,
              theme: customTheme,
              language,
            })
          );
          const refreshed: PresentationDeck = {
            id: uid("deck"),
            title:
              parsed.deckTitle ||
              newTitle ||
              `${dna.fileName.replace(/\.pptx$/i, "")} (Updated)`,
            subtitle: `Refreshed from ${dna.fileName}`,
            framework: "executive-qbr",
            themeId: customTheme.isDark ? "midnight-pitch" : "executive-navy",
            language,
            updatedAt: new Date().toISOString(),
            slides: builtSlides,
          };
          return NextResponse.json({
            dna,
            deck: refreshed,
            usedProvider: provider,
          });
        }
      }
    }

    const refreshed = buildDeterministicRefreshedDeck({
      dna,
      newTitle,
      sheets,
      documents,
      language,
    });
    return NextResponse.json({ dna, deck: refreshed, usedProvider: "demo" });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "ไม่สามารถอ่านหรือประมวลผลไฟล์ .pptx ได้",
      },
      { status: 500 }
    );
  }
}
