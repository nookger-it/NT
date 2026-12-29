import JSZip from "jszip";
import { XMLParser } from "fast-xml-parser";
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DeckTheme,
  ImageElement,
  LayoutTemplateId,
  PresentationDeck,
  ShapeElement,
  Slide,
  SlideElement,
  TableElement,
  TextElement,
} from "@/types/presentation";
import { uid } from "./slideBuilder";

export interface SlideBlueprintItem {
  slideNumber: number;
  title: string;
  detectedLayout: LayoutTemplateId;
  snippets: string[];
  hasTable: boolean;
  hasChart: boolean;
  hasImage: boolean;
  elementCount: number;
  wordCount: number;
  background: string;
}

export interface PptxStyleDna {
  fileName: string;
  slideCount: number;
  aspectRatio: string;
  primaryFont: string;
  themeColors: {
    bg: string;
    coverBg: string;
    primary: string;
    secondary: string;
    accent: string;
    text: string;
    textMuted: string;
    palette: string[];
  };
  blueprint: SlideBlueprintItem[];
  avgWordsPerSlide: number;
  generatedSkillName: string;
  generatedSkillInstructions: string;
}

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  removeNSPrefix: true,
  trimValues: false,
  parseTagValue: false,
});

function asArray<T>(val: T | T[] | undefined | null): T[] {
  if (val === undefined || val === null) return [];
  return Array.isArray(val) ? val : [val];
}

function normalizeHex(raw?: string): string | null {
  if (!raw || typeof raw !== "string") return null;
  const clean = raw.replace("#", "").trim().toUpperCase();
  if (/^[0-9A-F]{6}$/.test(clean)) return `#${clean}`;
  return null;
}

function isDarkHex(hex: string): boolean {
  const c = hex.replace("#", "");
  if (c.length !== 6) return false;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 128;
}

type XmlNode = Record<string, unknown>;

function resolveColorNode(
  node: XmlNode | undefined,
  schemeMap: Record<string, string>
): string | null {
  if (!node || typeof node !== "object") return null;
  const srgb = node.srgbClr as XmlNode | undefined;
  if (srgb?.["@_val"]) return normalizeHex(String(srgb["@_val"]));
  const scheme = node.schemeClr as XmlNode | undefined;
  if (scheme?.["@_val"]) {
    const key = String(scheme["@_val"]);
    return schemeMap[key] ?? null;
  }
  const sys = node.sysClr as XmlNode | undefined;
  if (sys?.["@_lastClr"]) return normalizeHex(String(sys["@_lastClr"]));
  return null;
}

function extractFillColor(
  node: XmlNode | undefined,
  schemeMap: Record<string, string>
): string | null {
  if (!node || typeof node !== "object") return null;
  if (node.noFill !== undefined) return null;
  if (node.solidFill) {
    return resolveColorNode(node.solidFill as XmlNode, schemeMap);
  }
  if (node.gradFill) {
    const gsLst = (node.gradFill as XmlNode).gsLst as XmlNode | undefined;
    const stops = asArray(gsLst?.gs as XmlNode | XmlNode[]);
    if (stops.length > 0) {
      return resolveColorNode(stops[0], schemeMap);
    }
  }
  return null;
}

function extractThemeScheme(themeXml: string | null): {
  schemeMap: Record<string, string>;
  primaryFont: string;
} {
  const defaults: Record<string, string> = {
    dk1: "#0F172A",
    lt1: "#FFFFFF",
    dk2: "#1E293B",
    lt2: "#F8FAFC",
    accent1: "#1E3A8A",
    accent2: "#2563EB",
    accent3: "#0EA5E9",
    accent4: "#10B981",
    accent5: "#F59E0B",
    accent6: "#6366F1",
    tx1: "#0F172A",
    bg1: "#FFFFFF",
    tx2: "#475569",
    bg2: "#F1F5F9",
  };
  let primaryFont = "IBM Plex Sans Thai";

  if (!themeXml) return { schemeMap: defaults, primaryFont };

  try {
    const parsed = xmlParser.parse(themeXml) as XmlNode;
    const themeEls = (parsed.theme as XmlNode)?.themeElements as XmlNode | undefined;
    const clrScheme = themeEls?.clrScheme as XmlNode | undefined;
    if (clrScheme) {
      for (const key of [
        "dk1",
        "lt1",
        "dk2",
        "lt2",
        "accent1",
        "accent2",
        "accent3",
        "accent4",
        "accent5",
        "accent6",
      ]) {
        const c = resolveColorNode(clrScheme[key] as XmlNode | undefined, defaults);
        if (c) defaults[key] = c;
      }
      defaults.tx1 = defaults.dk1;
      defaults.bg1 = defaults.lt1;
      defaults.tx2 = defaults.dk2;
      defaults.bg2 = defaults.lt2;
    }

    const fontScheme = themeEls?.fontScheme as XmlNode | undefined;
    const majorLatin = ((fontScheme?.majorFont as XmlNode)?.latin as XmlNode)?.[
      "@_typeface"
    ];
    if (majorLatin && typeof majorLatin === "string") {
      primaryFont = majorLatin;
    }
  } catch {
    // Use defaults cleanly
  }

  return { schemeMap: defaults, primaryFont };
}

function extractParagraphsText(txBody: XmlNode | undefined): {
  text: string;
  fontSizePx: number;
  bold: boolean;
  color: string | null;
  align: "left" | "center" | "right";
} {
  const paragraphs = asArray(txBody?.p as XmlNode | XmlNode[]);
  const lines: string[] = [];
  let maxFontPt = 0;
  let hasBold = false;
  let firstColor: string | null = null;
  let align: "left" | "center" | "right" = "left";

  for (const p of paragraphs) {
    const pPr = p?.pPr as XmlNode | undefined;
    const algn = pPr?.["@_algn"];
    if (algn === "ctr") align = "center";
    else if (algn === "r") align = "right";

    const runs = asArray(p?.r as XmlNode | XmlNode[]);
    const fields = asArray(p?.fld as XmlNode | XmlNode[]);
    const parts: string[] = [];

    for (const r of [...runs, ...fields]) {
      const t = r?.t;
      const str =
        typeof t === "string"
          ? t
          : typeof t === "number"
            ? String(t)
            : typeof t === "object" && t !== null && "#text" in t
              ? String((t as XmlNode)["#text"])
              : "";
      if (str) parts.push(str);

      const rPr = r?.rPr as XmlNode | undefined;
      if (rPr?.["@_sz"]) {
        const pt = Number(rPr["@_sz"]) / 100;
        if (pt > maxFontPt) maxFontPt = pt;
      }
      if (rPr?.["@_b"] === "1" || rPr?.["@_b"] === true) {
        hasBold = true;
      }
      if (!firstColor && rPr?.solidFill) {
        const srgb = (rPr.solidFill as XmlNode).srgbClr as XmlNode | undefined;
        if (srgb?.["@_val"]) {
          firstColor = normalizeHex(String(srgb["@_val"]));
        }
      }
    }

    const line = parts.join("");
    if (line.trim()) lines.push(line);
  }

  const fontSizePx = Math.max(
    11,
    Math.min(64, Math.round((maxFontPt > 0 ? maxFontPt : 16) * 1.333))
  );

  return {
    text: lines.join("\n").trim(),
    fontSizePx,
    bold: hasBold,
    color: firstColor,
    align,
  };
}

function guessSlideLayout(params: {
  slideNumber: number;
  totalSlides: number;
  title: string;
  snippets: string[];
  hasTable: boolean;
  hasChart: boolean;
  shapeCount: number;
  textBoxCount: number;
}): LayoutTemplateId {
  const {
    slideNumber,
    totalSlides,
    title,
    snippets,
    hasTable,
    hasChart,
    textBoxCount,
  } = params;
  const combined = `${title} ${snippets.join(" ")}`.toLowerCase();

  if (slideNumber === 1) return "cover";
  if (
    slideNumber === totalSlides &&
    /(thank|ขอบคุณ|q&a|contact|ติดต่อ|next step|ขั้นตอนถัดไป|สรุปและข้อเสนอ)/i.test(
      combined
    )
  ) {
    return "closing-cta";
  }
  if (/swot|strength|weakness|จุดแข็ง|จุดอ่อน/i.test(combined)) return "swot-grid";
  if (/funnel|กรวย|conversion|pipeline/i.test(combined)) return "sales-funnel";
  if (/org\s*chart|ผังองค์กร|โครงสร้างทีม|organization/i.test(combined))
    return "org-chart";
  if (/pricing|แพ็กเกจ|ราคา|starter|enterprise/i.test(combined) && !hasChart)
    return "pricing-cards";
  if (/competit|คู่แข่ง|เปรียบเทียบคู่แข่ง/i.test(combined) && hasTable)
    return "competitive-matrix";
  if (/roadmap|timeline|แผนงาน|ไทม์ไลน์|phase\s*1|q1.*q2.*q3/i.test(combined))
    return "roadmap";
  if (/matrix|impact.*effort|priority|จัดลำดับ/i.test(combined))
    return "strategy-matrix";
  if (hasChart) return "chart-insights";
  if (hasTable) return "financial-table";
  if (/(kpi|scorecard|ตัวชี้วัด|highlights|ผลงาน)/i.test(combined))
    return "kpi-bento";
  if (/(vs\.?|เทียบ|ปัญหา.*โซลูชัน|problem.*solution|before.*after)/i.test(combined))
    return "two-column";
  if (textBoxCount >= 6) return "executive-summary";
  return "executive-summary";
}

async function resolveSlidePaths(zip: JSZip): Promise<{
  slidePaths: string[];
  slideW: number;
  slideH: number;
}> {
  let slideW = 12192000; // default 16:9 13.333 in
  let slideH = 6858000; // default 7.5 in
  const slidePaths: string[] = [];

  const presXml = await zip.file("ppt/presentation.xml")?.async("string");
  const presRelsXml = await zip
    .file("ppt/_rels/presentation.xml.rels")
    ?.async("string");

  if (presXml) {
    try {
      const pres = xmlParser.parse(presXml) as XmlNode;
      const p = pres.presentation as XmlNode | undefined;
      const sldSz = p?.sldSz as XmlNode | undefined;
      if (sldSz?.["@_cx"] && sldSz?.["@_cy"]) {
        slideW = Number(sldSz["@_cx"]) || slideW;
        slideH = Number(sldSz["@_cy"]) || slideH;
      }

      if (presRelsXml) {
        const relsDoc = xmlParser.parse(presRelsXml) as XmlNode;
        const rels = asArray(
          (relsDoc.Relationships as XmlNode)?.Relationship as XmlNode | XmlNode[]
        );
        const relMap = new Map<string, string>();
        for (const rel of rels) {
          if (rel?.["@_Id"] && rel?.["@_Target"]) {
            relMap.set(String(rel["@_Id"]), String(rel["@_Target"]));
          }
        }
        const sldIds = asArray(
          (p?.sldIdLst as XmlNode)?.sldId as XmlNode | XmlNode[]
        );
        for (const s of sldIds) {
          const rId = String(s?.["@_id"] || s?.["@_r:id"] || "");
          // Because removeNSPrefix strips r:, attribute @_id appears twice; fast-xml-parser stores @_id; look up by rel target starting with slides/
          const target = relMap.get(rId);
          if (target) {
            const cleanTarget = target.startsWith("ppt/")
              ? target
              : `ppt/${target.replace(/^\/+/, "")}`;
            if (zip.file(cleanTarget)) slidePaths.push(cleanTarget);
          }
        }
      }
    } catch {
      // Fallback below
    }
  }

  if (slidePaths.length === 0) {
    // Natural numeric sort of ppt/slides/slideN.xml
    const matches = Object.keys(zip.files)
      .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
      .sort((a, b) => {
        const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
        const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
        return na - nb;
      });
    slidePaths.push(...matches);
  }

  return { slidePaths, slideW, slideH };
}

function getMimeFromPath(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return "image/png";
}

export async function parsePptxBuffer(params: {
  buffer: Buffer;
  fileName: string;
}): Promise<{ dna: PptxStyleDna; importedDeck: PresentationDeck }> {
  const { buffer, fileName } = params;
  const zip = await JSZip.loadAsync(buffer);

  const themeXml =
    (await zip.file("ppt/theme/theme1.xml")?.async("string")) ?? null;
  const { schemeMap, primaryFont } = extractThemeScheme(themeXml);
  const { slidePaths, slideW, slideH } = await resolveSlidePaths(zip);

  const scaleX = CANVAS_WIDTH / slideW;
  const scaleY = CANVAS_HEIGHT / slideH;

  const blueprint: SlideBlueprintItem[] = [];
  const importedSlides: Slide[] = [];
  const observedAccentCounts = new Map<string, number>();
  let coverBg = schemeMap.dk1;
  let contentBg = schemeMap.lt1;

  for (let i = 0; i < slidePaths.length; i++) {
    const slidePath = slidePaths[i];
    const xmlStr = await zip.file(slidePath)?.async("string");
    if (!xmlStr) continue;

    // Load slide relationships for embedded images & charts
    const relsPath = slidePath.replace(
      /ppt\/slides\/(slide\d+\.xml)$/i,
      "ppt/slides/_rels/$1.rels"
    );
    const relsStr = await zip.file(relsPath)?.async("string");
    const relMap = new Map<string, string>();
    let hasChart = false;
    if (relsStr) {
      try {
        const relDoc = xmlParser.parse(relsStr) as XmlNode;
        const rels = asArray(
          (relDoc.Relationships as XmlNode)?.Relationship as XmlNode | XmlNode[]
        );
        for (const r of rels) {
          const id = String(r?.["@_Id"] ?? "");
          const target = String(r?.["@_Target"] ?? "");
          const type = String(r?.["@_Type"] ?? "");
          if (id && target) relMap.set(id, target);
          if (type.includes("/chart") || target.includes("charts/")) {
            hasChart = true;
          }
        }
      } catch {
        // Ignore broken rels
      }
    }

    const parsed = xmlParser.parse(xmlStr) as XmlNode;
    const sld = parsed.sld as XmlNode | undefined;
    const cSld = sld?.cSld as XmlNode | undefined;

    // Slide Background
    const bgPr = (cSld?.bg as XmlNode)?.bgPr as XmlNode | undefined;
    const slideBg =
      extractFillColor(bgPr, schemeMap) ?? (i === 0 ? schemeMap.dk1 : schemeMap.lt1);
    if (i === 0) coverBg = slideBg;
    if (i === 1) contentBg = slideBg;

    const spTree = cSld?.spTree as XmlNode | undefined;
    const elements: SlideElement[] = [];
    const snippets: string[] = [];
    let bestTitle = "";
    let bestTitleSize = 0;
    let hasTable = false;
    let hasImage = false;
    let zIndex = 1;

    // 1. Parse Shapes & Text Boxes (<p:sp>)
    const shapes = asArray(spTree?.sp as XmlNode | XmlNode[]);
    for (const sp of shapes) {
      const spPr = sp?.spPr as XmlNode | undefined;
      const xfrm = spPr?.xfrm as XmlNode | undefined;
      const off = xfrm?.off as XmlNode | undefined;
      const ext = xfrm?.ext as XmlNode | undefined;

      const x = Math.round((Number(off?.["@_x"] ?? 0) || 0) * scaleX);
      const y = Math.round((Number(off?.["@_y"] ?? 0) || 0) * scaleY);
      const w = Math.max(20, Math.round((Number(ext?.["@_cx"] ?? 0) || 1200000) * scaleX));
      const h = Math.max(12, Math.round((Number(ext?.["@_cy"] ?? 0) || 400000) * scaleY));

      const fill = extractFillColor(spPr, schemeMap);
      const ln = spPr?.ln as XmlNode | undefined;
      const stroke = extractFillColor(ln, schemeMap) ?? undefined;
      const prstGeom = String((spPr?.prstGeom as XmlNode)?.["@_prst"] ?? "rect");

      if (fill && fill !== "#FFFFFF" && fill !== "#000000") {
        observedAccentCounts.set(fill, (observedAccentCounts.get(fill) ?? 0) + 1);
      }

      const tx = extractParagraphsText(sp?.txBody as XmlNode | undefined);

      if (tx.text) {
        snippets.push(tx.text.replace(/\s+/g, " ").slice(0, 120));
        if (
          tx.fontSizePx >= bestTitleSize &&
          tx.text.length >= 3 &&
          tx.text.length <= 120 &&
          y < 260
        ) {
          bestTitleSize = tx.fontSizePx;
          bestTitle = tx.text.split("\n")[0].trim();
        }

        const defaultTextColor = isDarkHex(fill || slideBg)
          ? "#FFFFFF"
          : schemeMap.dk1;

        const textEl: TextElement = {
          id: uid("text"),
          type: "text",
          x,
          y,
          w,
          h,
          zIndex: zIndex++,
          text: tx.text,
          fontSize: tx.fontSizePx,
          fontWeight: tx.bold ? "bold" : tx.fontSizePx >= 28 ? "bold" : "normal",
          color: tx.color ?? defaultTextColor,
          align: tx.align,
          backgroundColor: fill ?? undefined,
          borderColor: stroke,
          borderRadius: prstGeom.includes("round") ? 12 : undefined,
          padding: fill ? 10 : 4,
        };
        elements.push(textEl);
      } else if (fill || stroke) {
        const shapeType: ShapeElement["shape"] =
          prstGeom === "ellipse"
            ? "circle"
            : prstGeom.includes("round")
              ? "roundRect"
              : prstGeom.includes("chevron")
                ? "chevron"
                : "rect";
        const shapeEl: ShapeElement = {
          id: uid("shape"),
          type: "shape",
          shape: shapeType,
          x,
          y,
          w,
          h,
          zIndex: zIndex++,
          fill: fill ?? "transparent",
          stroke,
          strokeWidth: stroke ? 1.5 : undefined,
          borderRadius: shapeType === "roundRect" ? 14 : undefined,
        };
        elements.push(shapeEl);
      }
    }

    // 2. Parse Tables (<p:graphicFrame> -> <a:tbl>)
    const graphicFrames = asArray(spTree?.graphicFrame as XmlNode | XmlNode[]);
    for (const gf of graphicFrames) {
      const xfrm = gf?.xfrm as XmlNode | undefined;
      const off = xfrm?.off as XmlNode | undefined;
      const ext = xfrm?.ext as XmlNode | undefined;
      const x = Math.round((Number(off?.["@_x"] ?? 0) || 600000) * scaleX);
      const y = Math.round((Number(off?.["@_y"] ?? 0) || 1800000) * scaleY);
      const w = Math.max(200, Math.round((Number(ext?.["@_cx"] ?? 0) || 10000000) * scaleX));
      const h = Math.max(120, Math.round((Number(ext?.["@_cy"] ?? 0) || 3200000) * scaleY));

      const graphicData = (gf?.graphic as XmlNode)?.graphicData as XmlNode | undefined;
      const tbl = graphicData?.tbl as XmlNode | undefined;
      if (tbl) {
        hasTable = true;
        const trs = asArray(tbl.tr as XmlNode | XmlNode[]);
        const matrix: string[][] = trs.map((tr) =>
          asArray(tr?.tc as XmlNode | XmlNode[]).map(
            (tc) => extractParagraphsText(tc?.txBody as XmlNode | undefined).text || "-"
          )
        );
        if (matrix.length >= 2) {
          const tableEl: TableElement = {
            id: uid("table"),
            type: "table",
            x,
            y,
            w,
            h,
            zIndex: zIndex++,
            headers: matrix[0],
            rows: matrix.slice(1, 10),
            headerBg: schemeMap.accent1,
            headerColor: "#FFFFFF",
            rowBg: "#FFFFFF",
            altRowBg: "#F8FAFC",
            textColor: schemeMap.dk1,
            borderColor: "#E2E8F0",
            fontSize: 14,
          };
          elements.push(tableEl);
          snippets.push(`ตาราง: ${matrix[0].join(", ")}`);
        }
      }
    }

    // 3. Parse Embedded Images (<p:pic>)
    const pics = asArray(spTree?.pic as XmlNode | XmlNode[]);
    for (const pic of pics) {
      const blip = (pic?.blipFill as XmlNode)?.blip as XmlNode | undefined;
      const embedId = String(blip?.["@_embed"] ?? "");
      const target = relMap.get(embedId);
      if (!target) continue;

      const mediaPath = target.startsWith("../")
        ? `ppt/${target.replace(/^\.\.\//, "")}`
        : `ppt/slides/${target}`;
      const mediaFile = zip.file(mediaPath);
      if (!mediaFile) continue;

      // Limit embedded image size per image to 1.5MB for responsive browser state
      const imgBuf = await mediaFile.async("nodebuffer");
      if (imgBuf.length > 1_500_000) continue;

      const mime = getMimeFromPath(mediaPath);
      const dataUrl = `data:${mime};base64,${imgBuf.toString("base64")}`;
      const spPr = pic?.spPr as XmlNode | undefined;
      const xfrm = spPr?.xfrm as XmlNode | undefined;
      const off = xfrm?.off as XmlNode | undefined;
      const ext = xfrm?.ext as XmlNode | undefined;

      const imgEl: ImageElement = {
        id: uid("image"),
        type: "image",
        x: Math.round((Number(off?.["@_x"] ?? 0) || 600000) * scaleX),
        y: Math.round((Number(off?.["@_y"] ?? 0) || 1200000) * scaleY),
        w: Math.max(40, Math.round((Number(ext?.["@_cx"] ?? 0) || 3000000) * scaleX)),
        h: Math.max(40, Math.round((Number(ext?.["@_cy"] ?? 0) || 2000000) * scaleY)),
        zIndex: zIndex++,
        src: dataUrl,
        alt: mediaPath.split("/").pop() || "Imported Image",
        fit: "contain",
        borderRadius: 8,
      };
      elements.push(imgEl);
      hasImage = true;
    }

    const slideTitle =
      bestTitle || snippets[0]?.slice(0, 60) || `สไลด์ที่ ${i + 1}`;
    const wordCount = snippets
      .join(" ")
      .split(/\s+/)
      .filter(Boolean).length;

    const detectedLayout = guessSlideLayout({
      slideNumber: i + 1,
      totalSlides: slidePaths.length,
      title: slideTitle,
      snippets,
      hasTable,
      hasChart,
      shapeCount: elements.filter((e) => e.type === "shape").length,
      textBoxCount: elements.filter((e) => e.type === "text").length,
    });

    blueprint.push({
      slideNumber: i + 1,
      title: slideTitle,
      detectedLayout,
      snippets: snippets.slice(0, 5),
      hasTable,
      hasChart,
      hasImage,
      elementCount: elements.length,
      wordCount,
      background: slideBg,
    });

    importedSlides.push({
      id: uid("slide"),
      title: slideTitle,
      layout: detectedLayout,
      background: slideBg,
      notes: "",
      elements,
    });
  }

  const topObserved = Array.from(observedAccentCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([c]) => c);

  const primary = topObserved[0] || schemeMap.accent1;
  const secondary = topObserved[1] || schemeMap.accent2;
  const accent = topObserved[2] || schemeMap.accent3;
  const palette = Array.from(
    new Set([
      primary,
      secondary,
      accent,
      schemeMap.accent4,
      schemeMap.accent5,
      schemeMap.accent6,
    ])
  ).slice(0, 5);

  const avgWords =
    blueprint.length > 0
      ? Math.round(
          blueprint.reduce((s, b) => s + b.wordCount, 0) / blueprint.length
        )
      : 0;

  const cleanBaseName = fileName.replace(/\.pptx$/i, "");
  const generatedSkillName = `สไตล์ต้นแบบ: ${cleanBaseName}`;
  const generatedSkillInstructions = `# Reference Deck Style & Blueprint Skill (${cleanBaseName})
- Mirror the exact corporate presentation rhythm of "${cleanBaseName}" (${blueprint.length} slides).
- Color identity: Primary ${primary}, Secondary ${secondary}, Accent ${accent}, Cover BG ${coverBg}, Slide BG ${contentBg}.
- Keep density aligned with reference (~${Math.max(35, avgWords)} words per slide).
- Follow this exact slide-by-slide flow and narrative structure:
${blueprint
  .map(
    (b) =>
      `  ${b.slideNumber}. [${b.detectedLayout}] "${b.title}"${
        b.hasTable ? " (includes Table)" : ""
      }${b.hasChart ? " (includes Chart)" : ""}`
  )
  .join("\n")}
- Maintain the same executive tone, title phrasing style, and section ordering while updating every metric, chart, and takeaway to the new dataset.`;

  const dna: PptxStyleDna = {
    fileName,
    slideCount: blueprint.length,
    aspectRatio: slideW / slideH > 1.55 ? "16:9 Widescreen" : "4:3 Standard",
    primaryFont,
    themeColors: {
      bg: contentBg,
      coverBg,
      primary,
      secondary,
      accent,
      text: isDarkHex(contentBg) ? "#F8FAFC" : schemeMap.dk1,
      textMuted: isDarkHex(contentBg) ? "#94A3B8" : "#475569",
      palette,
    },
    blueprint,
    avgWordsPerSlide: avgWords,
    generatedSkillName,
    generatedSkillInstructions,
  };

  const importedDeck: PresentationDeck = {
    id: uid("deck"),
    title: cleanBaseName,
    subtitle: `Direct Imported from ${fileName}`,
    framework: "executive-qbr",
    themeId: isDarkHex(contentBg) ? "midnight-pitch" : "executive-navy",
    language: "th",
    updatedAt: new Date().toISOString(),
    slides: importedSlides,
  };

  return { dna, importedDeck };
}

export function buildCustomThemeFromPptxDna(dna: PptxStyleDna): DeckTheme {
  const darkContent = isDarkHex(dna.themeColors.bg);
  const darkCover = isDarkHex(dna.themeColors.coverBg);
  return {
    id: "reference-custom",
    name: `Ref: ${dna.fileName}`,
    nameTh: `ธีมจาก ${dna.fileName}`,
    description: "สกัดจากไฟล์ .pptx ต้นแบบ",
    isDark: darkContent,
    bg: dna.themeColors.bg,
    coverBg: dna.themeColors.coverBg,
    surface: darkContent ? "#151E32" : "#FFFFFF",
    surfaceAlt: darkContent ? "#1E293B" : "#F1F5F9",
    border: darkContent ? "#2A3854" : "#E2E8F0",
    primary: dna.themeColors.primary,
    secondary: dna.themeColors.secondary,
    accent: dna.themeColors.accent,
    text: dna.themeColors.text,
    textMuted: dna.themeColors.textMuted,
    coverText: darkCover ? "#FFFFFF" : "#0F172A",
    coverMuted: darkCover ? "#CBD5E1" : "#475569",
    chartPalette: dna.themeColors.palette.length
      ? dna.themeColors.palette
      : ["#1E3A8A", "#2563EB", "#0EA5E9", "#10B981", "#64748B"],
  };
}
