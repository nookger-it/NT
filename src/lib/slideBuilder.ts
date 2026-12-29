import {
  ChartDataPoint,
  ChartElement,
  DeckTheme,
  KpiElement,
  LayoutTemplateId,
  ShapeElement,
  Slide,
  SlideElement,
  TableElement,
  TextElement,
} from "@/types/presentation";

let idCounter = 1;
export function uid(prefix = "el"): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}`;
}

export interface LayoutMeta {
  id: LayoutTemplateId;
  name: string;
  nameTh: string;
  category: "structure" | "data" | "strategy";
  description: string;
}

export const LAYOUT_LIBRARY: LayoutMeta[] = [
  {
    id: "cover",
    name: "Executive Cover",
    nameTh: "หน้าปกพรีเซนต์",
    category: "structure",
    description: "หน้าปกธุรกิจพร้อมแท็กหัวข้อ ชื่อเรื่อง และข้อมูลผู้บรรยาย",
  },
  {
    id: "executive-summary",
    name: "Executive Summary",
    nameTh: "สรุปผู้บริหาร 3 ประเด็น",
    category: "structure",
    description: "การ์ดสรุป 3 คอลัมน์พร้อมข้อสรุปหลักด้านบน",
  },
  {
    id: "kpi-bento",
    name: "KPI Bento Dashboard",
    nameTh: "บอร์ดตัวชี้วัด KPI",
    category: "data",
    description: "การ์ดตัวเลขสำคัญ 4 ใบ พร้อมกล่องสรุปประเด็นด้านล่าง",
  },
  {
    id: "chart-insights",
    name: "Chart + Key Insights",
    nameTh: "กราฟ + บทวิเคราะห์",
    category: "data",
    description: "กราฟธุรกิจขนาดใหญ่ด้านซ้าย พร้อมประเด็นวิเคราะห์ด้านขวา",
  },
  {
    id: "financial-table",
    name: "Data & Financial Table",
    nameTh: "ตารางข้อมูล / การเงิน",
    category: "data",
    description: "ตารางเปรียบเทียบข้อมูลธุรกิจพร้อมแถบสรุปประเด็นสำคัญ",
  },
  {
    id: "two-column",
    name: "2-Column Comparison",
    nameTh: "เปรียบเทียบ 2 ฝั่ง",
    category: "structure",
    description: "เปรียบเทียบปัญหา vs ทางออก หรือ Before vs After",
  },
  {
    id: "swot-grid",
    name: "SWOT Analysis 2×2",
    nameTh: "วิเคราะห์ SWOT 4 ช่อง",
    category: "strategy",
    description: "Strengths, Weaknesses, Opportunities, Threats แบบจัดเต็ม",
  },
  {
    id: "strategy-matrix",
    name: "2×2 Strategy Matrix",
    nameTh: "ตารางกลยุทธ์ 2×2",
    category: "strategy",
    description: "จัดลำดับความสำคัญ Impact vs Effort หรือ BCG Matrix",
  },
  {
    id: "roadmap",
    name: "4-Phase Roadmap",
    nameTh: "แผนงาน / Timeline 4 ระยะ",
    category: "strategy",
    description: "ไทม์ไลน์ดำเนินงาน Q1–Q4 หรือ 4 ขั้นตอนสำคัญ",
  },
  {
    id: "competitive-matrix",
    name: "Competitive Matrix",
    nameTh: "ตารางเทียบคู่แข่ง (Competitive)",
    category: "strategy",
    description: "เปรียบเทียบจุดเด่นของเรากับคู่แข่ง 3 รายแบบชัดเจน",
  },
  {
    id: "sales-funnel",
    name: "Sales & Conversion Funnel",
    nameTh: "กรวยการขาย (Sales Funnel)",
    category: "data",
    description: "แสดงอัตรา Conversion 4 ขั้นตอนตั้งแต่ Leads ถึงปิดการขาย",
  },
  {
    id: "pricing-cards",
    name: "3-Tier Pricing Cards",
    nameTh: "แพ็กเกจราคา 3 ระดับ (Pricing)",
    category: "structure",
    description: "การ์ดเปรียบเทียบราคา Starter / Pro (แนะนำ) / Enterprise",
  },
  {
    id: "org-chart",
    name: "Executive Org Chart",
    nameTh: "ผังองค์กร / ทีมบริหาร (Org Chart)",
    category: "structure",
    description: "โครงสร้างผู้บริหารและหัวหน้าสายงานพร้อมขอบเขตความรับผิดชอบ",
  },
  {
    id: "closing-cta",
    name: "Closing & Next Steps",
    nameTh: "หน้าปิด & ขั้นตอนถัดไป",
    category: "structure",
    description: "สรุปข้อเสนอ ขั้นตอนถัดไป และช่องทางติดต่อ",
  },
  {
    id: "blank",
    name: "Blank Canvas",
    nameTh: "หน้าว่าง (อิสระ)",
    category: "structure",
    description: "หน้าว่างสำหรับออกแบบลากวางเองตั้งแต่ศูนย์",
  },
];

function makeHeaderElements(
  theme: DeckTheme,
  kicker: string,
  title: string,
  subtitle?: string
): SlideElement[] {
  const els: SlideElement[] = [
    {
      id: uid("shape"),
      type: "shape",
      shape: "rect",
      x: 0,
      y: 0,
      w: 1280,
      h: 8,
      zIndex: 1,
      fill: theme.primary,
    },
    {
      id: uid("text"),
      type: "text",
      x: 64,
      y: 36,
      w: 360,
      h: 30,
      zIndex: 2,
      text: kicker.toUpperCase(),
      fontSize: 13,
      fontWeight: "bold",
      color: theme.primary,
      align: "left",
      letterSpacing: 1.4,
    },
    {
      id: uid("text"),
      type: "text",
      x: 64,
      y: 66,
      w: 1152,
      h: 52,
      zIndex: 3,
      text: title,
      fontSize: 34,
      fontWeight: "extrabold",
      color: theme.text,
      align: "left",
    },
  ];
  if (subtitle) {
    els.push({
      id: uid("text"),
      type: "text",
      x: 64,
      y: 120,
      w: 1152,
      h: 34,
      zIndex: 4,
      text: subtitle,
      fontSize: 16,
      fontWeight: "normal",
      color: theme.textMuted,
      align: "left",
    });
  }
  return els;
}

export interface BuildSlideInput {
  layout: LayoutTemplateId;
  theme: DeckTheme;
  language?: "th" | "en";
  kicker?: string;
  title?: string;
  subtitle?: string;
  bullets?: string[];
  cards?: { title: string; body: string; tag?: string }[];
  kpis?: { label: string; value: string; delta: string; positive?: boolean; subtext?: string }[];
  chart?: {
    chartType: "bar" | "line" | "donut";
    title: string;
    seriesName: string;
    unit?: string;
    data: ChartDataPoint[];
  };
  table?: { headers: string[]; rows: string[][] };
  notes?: string;
  sourceCitation?: string;
}

export function buildSlideFromLayout(input: BuildSlideInput): Slide {
  const built = buildSlideCore(input);
  if (
    input.sourceCitation &&
    built.layout !== "cover" &&
    built.layout !== "closing-cta"
  ) {
    built.elements.push({
      id: uid("text"),
      type: "text",
      x: 64,
      y: 672,
      w: 1020,
      h: 26,
      zIndex: 40,
      text: input.sourceCitation,
      fontSize: 11,
      fontWeight: "medium",
      color: input.theme.textMuted,
      align: "left",
      opacity: 0.85,
    });
  }
  return built;
}

function buildSlideCore(input: BuildSlideInput): Slide {
  const { layout, theme, language = "th" } = input;
  const isTh = language === "th";

  if (layout === "cover") {
    const title = input.title || (isTh ? "กลยุทธ์ขยายธุรกิจปี 2027" : "2027 Business Growth Strategy");
    const subtitle =
      input.subtitle ||
      (isTh
        ? "แผนการดำเนินงาน ตัวชี้วัดหลัก และเป้าหมายการเติบโตอย่างยั่งยืน"
        : "Strategic roadmap, key performance indicators, and growth priorities");
    const kicker = input.kicker || (isTh ? "EXECUTIVE PRESENTATION" : "EXECUTIVE PRESENTATION");
    const meta =
      input.bullets?.[0] ||
      (isTh ? "จัดทำโดย ทีมบริหารกลยุทธ์  •  Q1 2027" : "Prepared by Strategy Team  •  Q1 2027");

    return {
      id: uid("slide"),
      title,
      layout: "cover",
      background: theme.coverBg,
      notes: input.notes || "",
      elements: [
        {
          id: uid("shape"),
          type: "shape",
          shape: "rect",
          x: 0,
          y: 0,
          w: 18,
          h: 720,
          zIndex: 1,
          fill: theme.accent,
        },
        {
          id: uid("shape"),
          type: "shape",
          shape: "circle",
          x: 920,
          y: -120,
          w: 480,
          h: 480,
          zIndex: 1,
          fill: theme.primary,
          opacity: 0.25,
        },
        {
          id: uid("shape"),
          type: "shape",
          shape: "circle",
          x: 1020,
          y: 420,
          w: 360,
          h: 360,
          zIndex: 1,
          fill: theme.accent,
          opacity: 0.16,
        },
        {
          id: uid("text"),
          type: "text",
          x: 96,
          y: 156,
          w: 340,
          h: 38,
          zIndex: 2,
          text: kicker,
          fontSize: 14,
          fontWeight: "bold",
          color: theme.coverText,
          align: "center",
          valign: "middle",
          backgroundColor: theme.primary,
          borderRadius: 99,
          padding: 8,
          letterSpacing: 1.5,
          isBadge: true,
        },
        {
          id: uid("text"),
          type: "text",
          x: 96,
          y: 220,
          w: 980,
          h: 160,
          zIndex: 3,
          text: title,
          fontSize: 56,
          fontWeight: "extrabold",
          color: theme.coverText,
          align: "left",
          lineHeight: 1.15,
        },
        {
          id: uid("text"),
          type: "text",
          x: 96,
          y: 394,
          w: 840,
          h: 96,
          zIndex: 4,
          text: subtitle,
          fontSize: 22,
          fontWeight: "normal",
          color: theme.coverMuted,
          align: "left",
          lineHeight: 1.45,
        },
        {
          id: uid("shape"),
          type: "shape",
          shape: "line",
          x: 96,
          y: 556,
          w: 220,
          h: 4,
          zIndex: 5,
          fill: theme.accent,
        },
        {
          id: uid("text"),
          type: "text",
          x: 96,
          y: 582,
          w: 760,
          h: 40,
          zIndex: 6,
          text: meta,
          fontSize: 16,
          fontWeight: "medium",
          color: theme.coverMuted,
          align: "left",
        },
      ],
    };
  }

  if (layout === "executive-summary") {
    const title = input.title || (isTh ? "บทสรุปสำหรับผู้บริหาร" : "Executive Summary");
    const subtitle =
      input.subtitle ||
      (isTh
        ? "3 แกนหลักที่จะขับเคลื่อนผลประกอบการและการเติบโตในไตรมาสถัดไป"
        : "Three core pillars driving performance and sustainable growth");
    const cards = input.cards || [
      {
        tag: "01",
        title: isTh ? "เร่งการเติบโตของรายได้" : "Accelerate Revenue Growth",
        body: isTh
          ? "• ขยายฐานลูกค้าองค์กร B2B เพิ่มขึ้น 35%\n• เปิดแพ็กเกจสมาชิกรายปีเพิ่มความมั่นคง\n• ปรับราคาตามคุณค่าเพื่อยกระดับ Margin"
          : "• Expand B2B enterprise accounts by 35%\n• Launch annual plans for recurring revenue\n• Optimize pricing tiers to lift gross margin",
      },
      {
        tag: "02",
        title: isTh ? "เพิ่มประสิทธิภาพปฏิบัติการ" : "Operational Excellence",
        body: isTh
          ? "• นำระบบ Automation ลดงานซ้ำซ้อน 40%\n• ลดระยะเวลาส่งมอบงานจาก 14 เหลือ 5 วัน\n• ควบคุมต้นทุนต่อหน่วยให้อยู่ในกรอบงบ"
          : "• Automate repetitive workflows to cut cost 40%\n• Reduce delivery turnaround from 14 to 5 days\n• Maintain strict unit-economics discipline",
      },
      {
        tag: "03",
        title: isTh ? "ยกระดับประสบการณ์ลูกค้า" : "Customer Experience",
        body: isTh
          ? "• รักษาอัตราการต่ออายุลูกค้าเกิน 92%\n• ตั้งทีม Customer Success ดูแลลูกค้ารายใหญ่\n• เก็บคะแนน NPS เป้าหมาย 65+ ทุกไตรมาส"
          : "• Maintain net retention rate above 92%\n• Dedicate Customer Success for key accounts\n• Target quarterly NPS score above 65",
      },
    ];

    const elements: SlideElement[] = [
      ...makeHeaderElements(theme, input.kicker || "EXECUTIVE SUMMARY", title, subtitle),
    ];

    cards.slice(0, 3).forEach((card, idx) => {
      const x = 64 + idx * 392;
      const accent = theme.chartPalette[idx % theme.chartPalette.length];
      elements.push(
        {
          id: uid("shape"),
          type: "shape",
          shape: "roundRect",
          x,
          y: 184,
          w: 368,
          h: 456,
          zIndex: 5,
          fill: theme.surface,
          stroke: theme.border,
          strokeWidth: 1.5,
          borderRadius: 16,
        },
        {
          id: uid("shape"),
          type: "shape",
          shape: "roundRect",
          x: x + 24,
          y: 210,
          w: 56,
          h: 44,
          zIndex: 6,
          fill: accent,
          borderRadius: 10,
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 24,
          y: 210,
          w: 56,
          h: 44,
          zIndex: 7,
          text: card.tag || `0${idx + 1}`,
          fontSize: 18,
          fontWeight: "extrabold",
          color: "#FFFFFF",
          align: "center",
          valign: "middle",
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 24,
          y: 274,
          w: 320,
          h: 64,
          zIndex: 8,
          text: card.title,
          fontSize: 22,
          fontWeight: "bold",
          color: theme.text,
          align: "left",
          lineHeight: 1.25,
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 24,
          y: 350,
          w: 320,
          h: 264,
          zIndex: 9,
          text: card.body,
          fontSize: 16,
          fontWeight: "normal",
          color: theme.textMuted,
          align: "left",
          lineHeight: 1.65,
        }
      );
    });

    return {
      id: uid("slide"),
      title,
      layout: "executive-summary",
      background: theme.bg,
      notes: input.notes || "",
      elements,
    };
  }

  if (layout === "kpi-bento") {
    const title = input.title || (isTh ? "ภาพรวมผลการดำเนินงาน (KPI Highlights)" : "Key Performance Highlights");
    const subtitle =
      input.subtitle ||
      (isTh
        ? "ตัวชี้วัดสำคัญเปรียบเทียบกับไตรมาสก่อนหน้าและเป้าหมายประจำปี"
        : "Core business metrics compared to prior quarter and annual targets");
    const kpis = input.kpis || [
      {
        label: isTh ? "รายได้รวม (Revenue)" : "Total Revenue",
        value: "฿48.5M",
        delta: "+28.4% YoY",
        positive: true,
        subtext: isTh ? "สูงกว่าเป้าหมาย 12%" : "12% above target",
      },
      {
        label: isTh ? "อัตรากำไรขั้นต้น (Gross Margin)" : "Gross Margin",
        value: "64.2%",
        delta: "+4.1 pts",
        positive: true,
        subtext: isTh ? "ต้นทุนระบบลดลงชัดเจน" : "Improved unit economics",
      },
      {
        label: isTh ? "ลูกค้าองค์กร (Active B2B)" : "Active Enterprise Clients",
        value: "184",
        delta: "+32 รายใหม่",
        positive: true,
        subtext: isTh ? "อัตราต่ออายุ 94.5%" : "94.5% renewal rate",
      },
      {
        label: isTh ? "ต้นทุนหาลูกค้า (CAC)" : "Customer Acquisition Cost",
        value: "฿18,400",
        delta: "-14.2%",
        positive: true,
        subtext: isTh ? "คืนทุนภายใน 4.2 เดือน" : "4.2 mo payback period",
      },
    ];

    const summaryText =
      input.bullets?.join("\n") ||
      (isTh
        ? "สรุปประเด็นสำคัญ: การเติบโตของรายได้ขับเคลื่อนหลักจากลูกค้าองค์กรขนาดกลาง-ใหญ่ที่เลือกใช้แพ็กเกจรายปี ขณะที่ต้นทุนการขายต่อดีลลดลงอย่างมีนัยสำคัญจากการทำ Inbound Marketing"
        : "Key Takeaway: Revenue momentum is led by mid-market & enterprise annual contracts while inbound channels significantly reduced acquisition costs.");

    const elements: SlideElement[] = [
      ...makeHeaderElements(theme, input.kicker || "KPI DASHBOARD", title, subtitle),
    ];

    kpis.slice(0, 4).forEach((kpi, idx) => {
      const x = 64 + idx * 294;
      const kpiEl: KpiElement = {
        id: uid("kpi"),
        type: "kpi",
        x,
        y: 184,
        w: 270,
        h: 240,
        zIndex: 5 + idx,
        label: kpi.label,
        value: kpi.value,
        delta: kpi.delta,
        deltaPositive: kpi.positive !== false,
        subtext: kpi.subtext,
        accentColor: theme.chartPalette[idx % theme.chartPalette.length],
        cardBg: theme.surface,
        textColor: theme.text,
        mutedColor: theme.textMuted,
        borderColor: theme.border,
      };
      elements.push(kpiEl);
    });

    elements.push(
      {
        id: uid("shape"),
        type: "shape",
        shape: "roundRect",
        x: 64,
        y: 454,
        w: 1152,
        h: 196,
        zIndex: 10,
        fill: theme.surfaceAlt,
        stroke: theme.border,
        strokeWidth: 1.5,
        borderRadius: 16,
      },
      {
        id: uid("shape"),
        type: "shape",
        shape: "rect",
        x: 64,
        y: 454,
        w: 10,
        h: 196,
        zIndex: 11,
        fill: theme.primary,
      },
      {
        id: uid("text"),
        type: "text",
        x: 98,
        y: 474,
        w: 360,
        h: 32,
        zIndex: 12,
        text: isTh ? "EXECUTIVE TAKEAWAY" : "EXECUTIVE TAKEAWAY",
        fontSize: 13,
        fontWeight: "bold",
        color: theme.primary,
        align: "left",
        letterSpacing: 1.2,
      },
      {
        id: uid("text"),
        type: "text",
        x: 98,
        y: 512,
        w: 1090,
        h: 120,
        zIndex: 13,
        text: summaryText,
        fontSize: 18,
        fontWeight: "medium",
        color: theme.text,
        align: "left",
        lineHeight: 1.6,
      }
    );

    return {
      id: uid("slide"),
      title,
      layout: "kpi-bento",
      background: theme.bg,
      notes: input.notes || "",
      elements,
    };
  }

  if (layout === "chart-insights") {
    const title = input.title || (isTh ? "แนวโน้มการเติบโตของรายได้รายไตรมาส" : "Quarterly Revenue Growth Trend");
    const subtitle =
      input.subtitle ||
      (isTh
        ? "เปรียบเทียบรายได้จริงเทียบกับแผนเป้าหมาย (หน่วย: ล้านบาท)"
        : "Actual revenue progression vs forecast targets (THB Millions)");
    const chartSpec = input.chart || {
      chartType: "bar" as const,
      title: isTh ? "รายได้รายไตรมาส (ล้านบาท)" : "Quarterly Revenue (M)",
      seriesName: isTh ? "รายได้จริง" : "Actual Revenue",
      unit: "M",
      data: [
        { label: "Q1", value: 28 },
        { label: "Q2", value: 34 },
        { label: "Q3", value: 41 },
        { label: "Q4", value: 52 },
      ],
    };

    const insightText =
      input.bullets?.map((b) => (b.startsWith("•") ? b : `• ${b}`)).join("\n\n") ||
      (isTh
        ? "• รายได้เติบโตต่อเนื่อง 4 ไตรมาสติด โดย Q4 แตะ 52 ล้านบาท (+85% จาก Q1)\n\n• สัดส่วนรายได้ประจำ (Recurring) เพิ่มจาก 45% เป็น 68% ช่วยให้คาดการณ์กระแสเงินสดแม่นยำขึ้น\n\n• ปัจจัยเร่งสำคัญคือการปิดดีลลูกค้าระดับ Enterprise เพิ่มขึ้น 3 เท่าในครึ่งปีหลัง"
        : "• Consistent QoQ expansion reaching 52M in Q4 (+85% vs Q1)\n\n• Recurring revenue share rose from 45% to 68%, improving cashflow predictability\n\n• Enterprise deal velocity tripled during H2 following product launch");

    const chartEl: ChartElement = {
      id: uid("chart"),
      type: "chart",
      x: 64,
      y: 182,
      w: 710,
      h: 472,
      zIndex: 5,
      chartType: chartSpec.chartType,
      title: chartSpec.title,
      seriesName: chartSpec.seriesName,
      unit: chartSpec.unit,
      data: chartSpec.data,
      colors: theme.chartPalette,
      cardBg: theme.surface,
      textColor: theme.text,
      mutedColor: theme.textMuted,
      borderColor: theme.border,
    };

    return {
      id: uid("slide"),
      title,
      layout: "chart-insights",
      background: theme.bg,
      notes: input.notes || "",
      elements: [
        ...makeHeaderElements(theme, input.kicker || "DATA & ANALYTICS", title, subtitle),
        chartEl,
        {
          id: uid("shape"),
          type: "shape",
          shape: "roundRect",
          x: 800,
          y: 182,
          w: 416,
          h: 472,
          zIndex: 5,
          fill: theme.surface,
          stroke: theme.border,
          strokeWidth: 1.5,
          borderRadius: 16,
        },
        {
          id: uid("text"),
          type: "text",
          x: 828,
          y: 208,
          w: 360,
          h: 36,
          zIndex: 6,
          text: isTh ? "บทวิเคราะห์สำคัญ (Key Insights)" : "Key Analytical Insights",
          fontSize: 20,
          fontWeight: "bold",
          color: theme.primary,
          align: "left",
        },
        {
          id: uid("shape"),
          type: "shape",
          shape: "line",
          x: 828,
          y: 252,
          w: 360,
          h: 2,
          zIndex: 6,
          fill: theme.border,
        },
        {
          id: uid("text"),
          type: "text",
          x: 828,
          y: 272,
          w: 360,
          h: 356,
          zIndex: 7,
          text: insightText,
          fontSize: 16,
          fontWeight: "normal",
          color: theme.text,
          align: "left",
          lineHeight: 1.6,
        },
      ],
    };
  }

  if (layout === "financial-table") {
    const title = input.title || (isTh ? "ตารางสรุปแผนงบประมาณและผลตอบแทน" : "Financial Summary & Forecast");
    const subtitle =
      input.subtitle ||
      (isTh
        ? "ประมาณการรายได้ ต้นทุน และกำไรสุทธิระยะ 3 ปี (หน่วย: ล้านบาท)"
        : "3-year revenue, cost structure, and EBITDA projection");
    const tableSpec = input.table || {
      headers: isTh
        ? ["รายการ (ล้านบาท)", "ปี 2025 (จริง)", "ปี 2026 (คาดการณ์)", "ปี 2027 (เป้าหมาย)", "เติบโต YoY"]
        : ["Metric ($M)", "FY 2025", "FY 2026E", "FY 2027P", "YoY Growth"],
      rows: isTh
        ? [
            ["รายได้จากการขายและบริการ", "82.0", "124.5", "186.0", "+49.4%"],
            ["ต้นทุนขาย (COGS)", "31.2", "44.8", "63.2", "+41.1%"],
            ["กำไรขั้นต้น (Gross Profit)", "50.8", "79.7", "122.8", "+54.1%"],
            ["ค่าใช้จ่ายดำเนินงาน (OPEX)", "36.5", "49.2", "66.5", "+35.2%"],
            ["กำไรสุทธิก่อนดอกเบี้ย (EBITDA)", "14.3", "30.5", "56.3", "+84.6%"],
          ]
        : [
            ["Total Revenue", "$8.2M", "$12.5M", "$18.6M", "+49.4%"],
            ["Cost of Goods Sold", "$3.1M", "$4.5M", "$6.3M", "+41.1%"],
            ["Gross Profit", "$5.1M", "$8.0M", "$12.3M", "+54.1%"],
            ["Operating Expenses", "$3.7M", "$4.9M", "$6.7M", "+35.2%"],
            ["EBITDA", "$1.4M", "$3.1M", "$5.6M", "+84.6%"],
          ],
    };

    const tableEl: TableElement = {
      id: uid("table"),
      type: "table",
      x: 64,
      y: 184,
      w: 1152,
      h: 356,
      zIndex: 5,
      headers: tableSpec.headers,
      rows: tableSpec.rows,
      headerBg: theme.primary,
      headerColor: "#FFFFFF",
      rowBg: theme.surface,
      altRowBg: theme.surfaceAlt,
      textColor: theme.text,
      borderColor: theme.border,
      fontSize: 16,
    };

    const footnote =
      input.bullets?.[0] ||
      (isTh
        ? "หมายเหตุ: อัตรากำไร EBITDA คาดว่าจะขยายตัวจาก 17.4% เป็น 30.3% ภายในปี 2027 จากการประหยัดต่อขนาด (Economies of Scale)"
        : "Note: EBITDA margin expands from 17.4% to 30.3% by FY27 driven by operating leverage and economies of scale.");

    return {
      id: uid("slide"),
      title,
      layout: "financial-table",
      background: theme.bg,
      notes: input.notes || "",
      elements: [
        ...makeHeaderElements(theme, input.kicker || "FINANCIAL OVERVIEW", title, subtitle),
        tableEl,
        {
          id: uid("text"),
          type: "text",
          x: 64,
          y: 568,
          w: 1152,
          h: 72,
          zIndex: 6,
          text: footnote,
          fontSize: 15,
          fontWeight: "medium",
          color: theme.text,
          align: "left",
          valign: "middle",
          backgroundColor: theme.surfaceAlt,
          borderColor: theme.border,
          borderRadius: 12,
          padding: 16,
        },
      ],
    };
  }

  if (layout === "two-column") {
    const title = input.title || (isTh ? "ปัญหาของตลาด vs โซลูชันของเรา" : "Market Challenge vs Our Solution");
    const subtitle =
      input.subtitle ||
      (isTh
        ? "เปรียบเทียบข้อจำกัดเดิมกับแนวทางใหม่ที่สร้างความได้เปรียบชัดเจน"
        : "Contrasting legacy bottlenecks with our modern value proposition");
    const left = input.cards?.[0] || {
      tag: isTh ? "ปัญหาที่พบ (Pain Points)" : "Current Challenges",
      title: isTh ? "กระบวนการเดิมล่าช้าและต้นทุนสูง" : "Manual, Slow & Fragmented",
      body: isTh
        ? "• ข้อมูลกระจัดกระจายหลายระบบ ต้องรวบรวมด้วยมือ\n• ใช้เวลาจัดทำรายงานผู้บริหารเฉลี่ย 3–5 วัน\n• เกิดข้อผิดพลาดในการคำนวณและการตัดสินใจล่าช้า\n• ไม่สามารถมองเห็นตัวเลขแบบ Real-time ได้"
        : "• Disconnected spreadsheets and manual data gathering\n• Reporting cycles take 3–5 days of analyst effort\n• Prone to human error and delayed decisions\n• No real-time visibility into unit economics",
    };
    const right = input.cards?.[1] || {
      tag: isTh ? "โซลูชันของเรา (Our Solution)" : "Our Solution",
      title: isTh ? "แพลตฟอร์มอัจฉริยะครบวงจร" : "Automated & Executive-Ready",
      body: isTh
        ? "• เชื่อมต่อข้อมูลอัตโนมัติในหน้าเดียวแบบ Real-time\n• AI สรุปประเด็นและสร้างรายงานพร้อมนำเสนอใน 2 นาที\n• ลดต้นทุนการดำเนินงานได้สูงสุด 45%\n• พร้อมระบบแจ้งเตือนเมื่อ KPI หลุดกรอบเป้าหมาย"
        : "• Unified live dashboard connected to core data\n• AI generates executive-ready decks in under 2 minutes\n• Cuts operational overhead by up to 45%\n• Proactive alerts when KPIs deviate from target",
    };

    return {
      id: uid("slide"),
      title,
      layout: "two-column",
      background: theme.bg,
      notes: input.notes || "",
      elements: [
        ...makeHeaderElements(theme, input.kicker || "COMPARISON", title, subtitle),
        // Left Card
        {
          id: uid("shape"),
          type: "shape",
          shape: "roundRect",
          x: 64,
          y: 184,
          w: 556,
          h: 468,
          zIndex: 5,
          fill: theme.surface,
          stroke: theme.border,
          strokeWidth: 1.5,
          borderRadius: 16,
        },
        {
          id: uid("text"),
          type: "text",
          x: 92,
          y: 210,
          w: 280,
          h: 34,
          zIndex: 6,
          text: left.tag || "BEFORE",
          fontSize: 13,
          fontWeight: "bold",
          color: "#DC2626",
          align: "left",
          letterSpacing: 1,
        },
        {
          id: uid("text"),
          type: "text",
          x: 92,
          y: 248,
          w: 500,
          h: 48,
          zIndex: 7,
          text: left.title,
          fontSize: 24,
          fontWeight: "bold",
          color: theme.text,
          align: "left",
        },
        {
          id: uid("text"),
          type: "text",
          x: 92,
          y: 314,
          w: 500,
          h: 312,
          zIndex: 8,
          text: left.body,
          fontSize: 17,
          fontWeight: "normal",
          color: theme.textMuted,
          align: "left",
          lineHeight: 1.75,
        },
        // Right Card
        {
          id: uid("shape"),
          type: "shape",
          shape: "roundRect",
          x: 660,
          y: 184,
          w: 556,
          h: 468,
          zIndex: 5,
          fill: theme.surface,
          stroke: theme.primary,
          strokeWidth: 2,
          borderRadius: 16,
        },
        {
          id: uid("text"),
          type: "text",
          x: 688,
          y: 210,
          w: 280,
          h: 34,
          zIndex: 6,
          text: right.tag || "AFTER",
          fontSize: 13,
          fontWeight: "bold",
          color: theme.primary,
          align: "left",
          letterSpacing: 1,
        },
        {
          id: uid("text"),
          type: "text",
          x: 688,
          y: 248,
          w: 500,
          h: 48,
          zIndex: 7,
          text: right.title,
          fontSize: 24,
          fontWeight: "bold",
          color: theme.text,
          align: "left",
        },
        {
          id: uid("text"),
          type: "text",
          x: 688,
          y: 314,
          w: 500,
          h: 312,
          zIndex: 8,
          text: right.body,
          fontSize: 17,
          fontWeight: "normal",
          color: theme.text,
          align: "left",
          lineHeight: 1.75,
        },
      ],
    };
  }

  if (layout === "swot-grid") {
    const title = input.title || (isTh ? "การวิเคราะห์ SWOT เชิงกลยุทธ์" : "Strategic SWOT Analysis");
    const subtitle =
      input.subtitle ||
      (isTh
        ? "ประเมินปัจจัยภายในและภายนอกเพื่อกำหนดทิศทางการแข่งขัน"
        : "Internal capabilities and external market dynamics");
    const quadrants = input.cards || [
      {
        tag: "S",
        title: isTh ? "จุดแข็ง (Strengths)" : "Strengths",
        body: isTh
          ? "• เทคโนโลยีและทีมพัฒนาแข็งแกร่ง\n• ต้นทุนการดำเนินงานต่ำกว่าคู่แข่ง 25%\n• ฐานลูกค้าเดิมมีความภักดีสูง (Retention 94%)"
          : "• Proprietary tech stack & agile engineering team\n• 25% lower operating cost than incumbents\n• Strong brand loyalty with 94% retention",
      },
      {
        tag: "W",
        title: isTh ? "จุดอ่อน (Weaknesses)" : "Weaknesses",
        body: isTh
          ? "• การรับรู้แบรนด์ในตลาดภูมิภาคยังมีจำกัด\n• ทีมขายองค์กร (Enterprise Sales) ยังมีขนาดเล็ก\n• พึ่งพาช่องทางพันธมิตรหลักเพียง 2 ราย"
          : "• Limited brand awareness in regional markets\n• Small enterprise sales headcount\n• High dependency on top 2 channel partners",
      },
      {
        tag: "O",
        title: isTh ? "โอกาส (Opportunities)" : "Opportunities",
        body: isTh
          ? "• ความต้องการ Digital Transformation โต 30% ต่อปี\n• ขยายตลาดสู่กลุ่มประเทศ CLMV และอาเซียน\n• เพิ่มรายได้เสริมจากบริการ AI Analytics"
          : "• 30% annual growth in enterprise digitization\n• Regional expansion across SEA markets\n• Upsell AI-powered analytics add-on tier",
      },
      {
        tag: "T",
        title: isTh ? "อุปสรรค (Threats)" : "Threats",
        body: isTh
          ? "• คู่แข่งต่างชาติเริ่มเข้ามาทำตลาดตัดราคา\n• กฎระเบียบด้านข้อมูลและความปลอดภัยเข้มงวดขึ้น\n• งบประมาณ IT ของลูกค้าชะลอตัวตามเศรษฐกิจ"
          : "• Global competitors entering with aggressive pricing\n• Tightening data privacy & compliance standards\n• Macroeconomic tightening of enterprise IT budgets",
      },
    ];
    const quadColors = ["#059669", "#D97706", "#2563EB", "#DC2626"];
    const elements: SlideElement[] = [
      ...makeHeaderElements(theme, input.kicker || "STRATEGY FRAMEWORK", title, subtitle),
    ];

    quadrants.slice(0, 4).forEach((q, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 64 + col * 588;
      const y = 178 + row * 246;
      const accent = quadColors[idx];
      elements.push(
        {
          id: uid("shape"),
          type: "shape",
          shape: "roundRect",
          x,
          y,
          w: 564,
          h: 224,
          zIndex: 5,
          fill: theme.surface,
          stroke: theme.border,
          strokeWidth: 1.5,
          borderRadius: 14,
        },
        {
          id: uid("shape"),
          type: "shape",
          shape: "roundRect",
          x: x + 20,
          y: y + 20,
          w: 40,
          h: 40,
          zIndex: 6,
          fill: accent,
          borderRadius: 10,
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 20,
          y: y + 20,
          w: 40,
          h: 40,
          zIndex: 7,
          text: q.tag || ["S", "W", "O", "T"][idx],
          fontSize: 20,
          fontWeight: "extrabold",
          color: "#FFFFFF",
          align: "center",
          valign: "middle",
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 74,
          y: y + 22,
          w: 460,
          h: 36,
          zIndex: 8,
          text: q.title,
          fontSize: 20,
          fontWeight: "bold",
          color: theme.text,
          align: "left",
          valign: "middle",
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 24,
          y: y + 74,
          w: 516,
          h: 134,
          zIndex: 9,
          text: q.body,
          fontSize: 15,
          fontWeight: "normal",
          color: theme.textMuted,
          align: "left",
          lineHeight: 1.55,
        }
      );
    });

    return {
      id: uid("slide"),
      title,
      layout: "swot-grid",
      background: theme.bg,
      notes: input.notes || "",
      elements,
    };
  }

  if (layout === "strategy-matrix") {
    const title = input.title || (isTh ? "จัดลำดับความสำคัญโครงการ (Impact vs Effort)" : "Initiative Priority Matrix (Impact vs Effort)");
    const subtitle =
      input.subtitle ||
      (isTh
        ? "โฟกัสทรัพยากรไปยังโครงการที่สร้างผลลัพธ์สูงและลงมือทำได้เร็ว"
        : "Focusing resources on high-impact quick wins and strategic bets");
    const cells = input.cards || [
      {
        tag: isTh ? "ทำทันที (Quick Wins)" : "Quick Wins",
        title: isTh ? "ผลลัพธ์สูง • ใช้แรงน้อย" : "High Impact • Low Effort",
        body: isTh
          ? "• ปรับหน้า Landing Page & Pricing\n• เปิดใช้งานระบบ Auto Follow-up\n• แพ็กเกจต่ออายุรายปี"
          : "• Optimize pricing & conversion flow\n• Launch automated CRM follow-ups\n• Annual contract incentives",
      },
      {
        tag: isTh ? "โครงการหลัก (Major Bets)" : "Strategic Bets",
        title: isTh ? "ผลลัพธ์สูง • ใช้แรงมาก" : "High Impact • High Effort",
        body: isTh
          ? "• เปิดตัวระบบ AI Analytics เต็มรูปแบบ\n• ขยายสาขาและพันธมิตรต่างประเทศ\n• เชื่อมต่อ ERP องค์กรขนาดใหญ่"
          : "• Launch full AI Analytics suite\n• Regional market expansion\n• Enterprise ERP integrations",
      },
      {
        tag: isTh ? "ทำเสริม (Fill-ins)" : "Fill-Ins",
        title: isTh ? "ผลลัพธ์ปานกลาง • ใช้แรงน้อย" : "Lower Impact • Low Effort",
        body: isTh
          ? "• อัปเดตคู่มือการใช้งานและ FAQ\n• ปรับธีมอีเมลอัตโนมัติ\n• เพิ่มเทมเพลตย่อย"
          : "• Refresh help center & docs\n• Polish automated email templates\n• Minor UI refinements",
      },
      {
        tag: isTh ? "ชะลอไว้ก่อน (Deprioritize)" : "Deprioritize",
        title: isTh ? "ผลลัพธ์ต่ำ • ใช้แรงมาก" : "Lower Impact • High Effort",
        body: isTh
          ? "• พัฒนาฟีเจอร์เฉพาะลูกค้ารายเดียว\n• รื้อระบบเดิมที่ยังทำงานได้ดี\n• ช่องทางตลาดที่ ROI ต่ำ"
          : "• One-off custom client features\n• Rewriting stable legacy modules\n• Low-ROI acquisition channels",
      },
    ];
    const accents = [theme.accent, theme.primary, theme.textMuted, "#94A3B8"];
    const elements: SlideElement[] = [
      ...makeHeaderElements(theme, input.kicker || "PRIORITIZATION MATRIX", title, subtitle),
      {
        id: uid("text"),
        type: "text",
        x: 64,
        y: 174,
        w: 560,
        h: 28,
        zIndex: 4,
        text: isTh ? "← ใช้ทรัพยากรน้อย (Low Effort)" : "← Low Effort",
        fontSize: 13,
        fontWeight: "bold",
        color: theme.textMuted,
        align: "center",
      },
      {
        id: uid("text"),
        type: "text",
        x: 656,
        y: 174,
        w: 560,
        h: 28,
        zIndex: 4,
        text: isTh ? "ใช้ทรัพยากรมาก (High Effort) →" : "High Effort →",
        fontSize: 13,
        fontWeight: "bold",
        color: theme.textMuted,
        align: "center",
      },
    ];

    cells.slice(0, 4).forEach((c, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 64 + col * 588;
      const y = 208 + row * 234;
      elements.push(
        {
          id: uid("shape"),
          type: "shape",
          shape: "roundRect",
          x,
          y,
          w: 564,
          h: 214,
          zIndex: 5,
          fill: theme.surface,
          stroke: idx < 2 ? accents[idx] : theme.border,
          strokeWidth: idx < 2 ? 2 : 1.5,
          borderRadius: 14,
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 22,
          y: y + 18,
          w: 260,
          h: 28,
          zIndex: 6,
          text: c.tag || "",
          fontSize: 13,
          fontWeight: "extrabold",
          color: accents[idx],
          align: "left",
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 22,
          y: y + 46,
          w: 520,
          h: 32,
          zIndex: 7,
          text: c.title,
          fontSize: 18,
          fontWeight: "bold",
          color: theme.text,
          align: "left",
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 22,
          y: y + 86,
          w: 520,
          h: 112,
          zIndex: 8,
          text: c.body,
          fontSize: 15,
          fontWeight: "normal",
          color: theme.textMuted,
          align: "left",
          lineHeight: 1.55,
        }
      );
    });

    return {
      id: uid("slide"),
      title,
      layout: "strategy-matrix",
      background: theme.bg,
      notes: input.notes || "",
      elements,
    };
  }

  if (layout === "roadmap") {
    const title = input.title || (isTh ? "แผนการดำเนินงาน 4 ระยะ (Implementation Roadmap)" : "4-Phase Implementation Roadmap");
    const subtitle =
      input.subtitle ||
      (isTh
        ? "ลำดับขั้นตอนและเป้าหมายหลักตลอดทั้งปีเพื่อให้ทีมทำงานสอดคล้องกัน"
        : "Key milestones and deliverables across the execution timeline");
    const phases = input.cards || [
      {
        tag: "Q1 • PHASE 1",
        title: isTh ? "วางรากฐาน & วิจัย" : "Foundation & Discovery",
        body: isTh
          ? "• วิเคราะห์ความต้องการลูกค้า\n• ออกแบบสถาปัตยกรรมระบบ\n• สรุปงบประมาณและ KPI"
          : "• Stakeholder discovery\n• Architecture & blueprint\n• Finalize budget & KPIs",
      },
      {
        tag: "Q2 • PHASE 2",
        title: isTh ? "พัฒนา & ทดลองตลาด" : "Build & Pilot Launch",
        body: isTh
          ? "• พัฒนาผลิตภัณฑ์เวอร์ชันแรก\n• ทดลองใช้งานกับลูกค้า 20 ราย\n• ปรับปรุงตามผลตอบรับจริง"
          : "• Develop MVP release\n• Pilot with 20 key clients\n• Iterate on real feedback",
      },
      {
        tag: "Q3 • PHASE 3",
        title: isTh ? "เปิดตัวเต็มรูปแบบ" : "Full Market Rollout",
        body: isTh
          ? "• เปิดตัวแคมเปญการตลาด\n• ขยายทีมขายและพันธมิตร\n• เป้าหมายลูกค้าใหม่ 100 ราย"
          : "• Full commercial launch\n• Scale sales & partners\n• Target 100 new accounts",
      },
      {
        tag: "Q4 • PHASE 4",
        title: isTh ? "ขยายสเกล & ต่อยอด" : "Scale & Optimization",
        body: isTh
          ? "• เพิ่มฟีเจอร์ AI & Automation\n• ขยายสู่ตลาดภูมิภาค\n• ทบทวนผลประกอบการประจำปี"
          : "• Roll out AI automation\n• Expand regionally\n• Annual ROI review",
      },
    ];

    const elements: SlideElement[] = [
      ...makeHeaderElements(theme, input.kicker || "EXECUTION ROADMAP", title, subtitle),
      {
        id: uid("shape"),
        type: "shape",
        shape: "line",
        x: 96,
        y: 232,
        w: 1088,
        h: 4,
        zIndex: 4,
        fill: theme.border,
      },
    ];

    phases.slice(0, 4).forEach((p, idx) => {
      const x = 64 + idx * 294;
      const accent = theme.chartPalette[idx % theme.chartPalette.length];
      elements.push(
        {
          id: uid("shape"),
          type: "shape",
          shape: "roundRect",
          x,
          y: 204,
          w: 164,
          h: 48,
          zIndex: 6,
          fill: accent,
          borderRadius: 99,
        },
        {
          id: uid("text"),
          type: "text",
          x,
          y: 204,
          w: 164,
          h: 48,
          zIndex: 7,
          text: p.tag || `PHASE ${idx + 1}`,
          fontSize: 13,
          fontWeight: "extrabold",
          color: "#FFFFFF",
          align: "center",
          valign: "middle",
          letterSpacing: 0.8,
        },
        {
          id: uid("shape"),
          type: "shape",
          shape: "roundRect",
          x,
          y: 274,
          w: 270,
          h: 374,
          zIndex: 5,
          fill: theme.surface,
          stroke: theme.border,
          strokeWidth: 1.5,
          borderRadius: 16,
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 20,
          y: 298,
          w: 230,
          h: 64,
          zIndex: 8,
          text: p.title,
          fontSize: 20,
          fontWeight: "bold",
          color: theme.text,
          align: "left",
          lineHeight: 1.3,
        },
        {
          id: uid("shape"),
          type: "shape",
          shape: "line",
          x: x + 20,
          y: 372,
          w: 64,
          h: 3,
          zIndex: 8,
          fill: accent,
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 20,
          y: 392,
          w: 230,
          h: 236,
          zIndex: 9,
          text: p.body,
          fontSize: 15,
          fontWeight: "normal",
          color: theme.textMuted,
          align: "left",
          lineHeight: 1.65,
        }
      );
    });

    return {
      id: uid("slide"),
      title,
      layout: "roadmap",
      background: theme.bg,
      notes: input.notes || "",
      elements,
    };
  }

  if (layout === "competitive-matrix") {
    const title =
      input.title ||
      (isTh
        ? "ความได้เปรียบเชิงการแข่งขัน (Competitive Landscape)"
        : "Competitive Advantage Matrix");
    const subtitle =
      input.subtitle ||
      (isTh
        ? "เปรียบเทียบความสามารถหลักระหว่างโซลูชันของเรากับคู่แข่งในตลาด"
        : "Feature-by-feature differentiation against market alternatives");
    const tableSpec = input.table || {
      headers: isTh
        ? ["เกณฑ์เปรียบเทียบ", "โซลูชันของเรา ★", "คู่แข่งรายใหญ่ A", "คู่แข่งเฉพาะทาง B", "ระบบทำมือเดิม"]
        : ["Capability", "Our Solution ★", "Legacy Leader A", "Niche Rival B", "Manual Process"],
      rows: isTh
        ? [
            ["AI สร้างรายงานอัตโนมัติ", "✓ ครบวงจร", "△ มีบางส่วน", "✓ มีเฉพาะภาษาอังกฤษ", "✗ ไม่มี"],
            ["รองรับภาษาไทยและบริบทธุรกิจไทย", "✓ 100%", "△ แปลตรงตัว", "✗ ไม่รองรับ", "✓ ทำเอง"],
            ["ระยะเวลาติดตั้งและเริ่มใช้งาน", "✓ ภายใน 3 วัน", "✗ 2–3 เดือน", "△ 2–4 สัปดาห์", "✗ ใช้เวลานาน"],
            ["ความคุ้มค่าต่อ ROI (ปีแรก)", "✓ คืนทุน 4 เดือน", "✗ ต้นทุนสูงมาก", "△ คืนทุน 12 เดือน", "✗ เสียโอกาสธุรกิจ"],
            ["การเชื่อมต่อ API & PowerPoint", "✓ Native .pptx + API", "△ จำกัดแพ็กเกจแพง", "✗ Export เป็นภาพ", "✗ คัดลอกเอง"],
          ]
        : [
            ["AI Automation Engine", "✓ End-to-End", "△ Partial Add-on", "✓ Limited", "✗ None"],
            ["Local Market Readiness", "✓ 100% Native", "△ Basic", "✗ Unsupported", "✓ Manual"],
            ["Time to Deploy", "✓ 3 Days", "✗ 2-3 Months", "△ 3 Weeks", "✗ Slow"],
            ["First-Year ROI", "✓ 4-Mo Payback", "✗ High TCO", "△ 12-Mo Payback", "✗ High Cost"],
            ["Native PPTX & API", "✓ Full Native", "△ Enterprise Only", "✗ Static Image", "✗ Copy/Paste"],
          ],
    };

    const takeaway =
      input.bullets?.[0] ||
      (isTh
        ? "จุดแข็งที่คู่แข่งเลียนแบบได้ยาก (Moat): ผสานความเร็วของ AI เข้ากับมาตรฐานงานผู้บริหารและติดตั้งใช้งานได้เร็วกว่าคู่แข่งองค์กรถึง 10 เท่า"
        : "Defensible Moat: Combines executive-grade precision with 10x faster deployment and half the total cost of legacy suites.");

    return {
      id: uid("slide"),
      title,
      layout: "competitive-matrix",
      background: theme.bg,
      notes: input.notes || "",
      elements: [
        ...makeHeaderElements(
          theme,
          input.kicker || "COMPETITIVE LANDSCAPE",
          title,
          subtitle
        ),
        {
          id: uid("table"),
          type: "table",
          x: 64,
          y: 180,
          w: 1152,
          h: 368,
          zIndex: 5,
          headers: tableSpec.headers,
          rows: tableSpec.rows,
          headerBg: theme.primary,
          headerColor: "#FFFFFF",
          rowBg: theme.surface,
          altRowBg: theme.surfaceAlt,
          textColor: theme.text,
          borderColor: theme.border,
          fontSize: 15,
        } as TableElement,
        {
          id: uid("shape"),
          type: "shape",
          shape: "roundRect",
          x: 64,
          y: 570,
          w: 1152,
          h: 82,
          zIndex: 5,
          fill: theme.surfaceAlt,
          stroke: theme.primary,
          strokeWidth: 1.5,
          borderRadius: 12,
        },
        {
          id: uid("text"),
          type: "text",
          x: 88,
          y: 582,
          w: 1104,
          h: 58,
          zIndex: 6,
          text: takeaway,
          fontSize: 15,
          fontWeight: "semibold",
          color: theme.text,
          align: "left",
          valign: "middle",
        },
      ],
    };
  }

  if (layout === "sales-funnel") {
    const title =
      input.title ||
      (isTh
        ? "วิเคราะห์กรวยการขายและอัตรา Conversion (Sales Funnel)"
        : "Sales & Conversion Funnel Analysis");
    const subtitle =
      input.subtitle ||
      (isTh
        ? "ติดตามประสิทธิภาพการแปลงลูกค้าเป้าหมายในแต่ละขั้นตอนและจุดที่ควรปรับปรุง"
        : "Tracking pipeline conversion efficiency from top-of-funnel to closed-won");
    const stages = input.cards || [
      {
        tag: "12,500 ราย • 100%",
        title: isTh ? "1. การรับรู้ & เข้าถึง (Awareness / Leads)" : "1. Inbound & Outbound Leads",
        body: isTh ? "จากแคมเปญคอนเทนต์ โซเชียล และพันธมิตร" : "Content, paid search & referrals",
      },
      {
        tag: "3,250 ราย • 26%",
        title: isTh ? "2. คัดกรองศักยภาพ (Marketing Qualified)" : "2. Marketing Qualified (MQL)",
        body: isTh ? "ขอทดลองใช้งานและนัดสาธิตระบบ" : "Demo requests & trial signups",
      },
      {
        tag: "840 ดีล • 6.7%",
        title: isTh ? "3. เสนอราคาและเจรจา (Proposal Sent)" : "3. Proposal & Negotiation",
        body: isTh ? "มูลค่าเฉลี่ยต่อดีล ฿380,000" : "Average deal size $12,500",
      },
      {
        tag: "245 ดีล • 2.0%",
        title: isTh ? "4. ปิดการขายสำเร็จ (Closed Won)" : "4. Closed-Won Customers",
        body: isTh ? "Win Rate 29.2% • ระยะเวลาปิดดีล 21 วัน" : "29.2% win rate • 21-day cycle",
      },
    ];

    const insights =
      input.bullets?.map((b) => (b.startsWith("•") ? b : `• ${b}`)).join("\n\n") ||
      (isTh
        ? "• คอขวดหลักอยู่ที่ขั้น MQL → Proposal (25.8%) สามารถเพิ่มได้ด้วยการติดตามผลภายใน 2 ชม.\n\n• อัตราปิดการขาย (Proposal → Won) อยู่ที่ 29.2% สูงกว่าค่าเฉลี่ยอุตสาหกรรม (22%)\n\n• เป้าหมายไตรมาสหน้า: ยกระดับ Win Rate เป็น 34% เพื่อสร้างรายได้เพิ่มอีก ฿14M"
        : "• Primary bottleneck sits at MQL → Proposal; faster <2h follow-ups can lift conversion +6 pts\n\n• Proposal win rate of 29.2% outperforms the 22% industry benchmark\n\n• Next-quarter target: lift win rate to 34% to unlock $420K incremental ARR");

    const elements: SlideElement[] = [
      ...makeHeaderElements(theme, input.kicker || "PIPELINE FUNNEL", title, subtitle),
    ];

    const widths = [700, 580, 460, 350];
    stages.slice(0, 4).forEach((st, idx) => {
      const w = widths[idx];
      const x = 64 + Math.round((700 - w) / 2);
      const y = 192 + idx * 114;
      const fill = theme.chartPalette[idx % theme.chartPalette.length];
      elements.push(
        {
          id: uid("shape"),
          type: "shape",
          shape: "roundRect",
          x,
          y,
          w,
          h: 96,
          zIndex: 5,
          fill,
          borderRadius: 14,
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 20,
          y: y + 12,
          w: w - 40,
          h: 28,
          zIndex: 6,
          text: st.tag || "",
          fontSize: 13,
          fontWeight: "extrabold",
          color: "#FFFFFF",
          align: "center",
          opacity: 0.9,
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 16,
          y: y + 36,
          w: w - 32,
          h: 32,
          zIndex: 7,
          text: st.title,
          fontSize: 18,
          fontWeight: "bold",
          color: "#FFFFFF",
          align: "center",
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 16,
          y: y + 66,
          w: w - 32,
          h: 24,
          zIndex: 7,
          text: st.body,
          fontSize: 12,
          fontWeight: "normal",
          color: "#FFFFFF",
          align: "center",
          opacity: 0.88,
        }
      );
    });

    // Right insights panel
    elements.push(
      {
        id: uid("shape"),
        type: "shape",
        shape: "roundRect",
        x: 800,
        y: 192,
        w: 416,
        h: 440,
        zIndex: 5,
        fill: theme.surface,
        stroke: theme.border,
        strokeWidth: 1.5,
        borderRadius: 16,
      },
      {
        id: uid("text"),
        type: "text",
        x: 828,
        y: 218,
        w: 360,
        h: 36,
        zIndex: 6,
        text: isTh ? "จุดปรับปรุงและโอกาสเพิ่มยอด" : "Conversion Levers & Action",
        fontSize: 20,
        fontWeight: "bold",
        color: theme.primary,
        align: "left",
      },
      {
        id: uid("text"),
        type: "text",
        x: 828,
        y: 268,
        w: 360,
        h: 340,
        zIndex: 7,
        text: insights,
        fontSize: 15,
        fontWeight: "normal",
        color: theme.text,
        align: "left",
        lineHeight: 1.65,
      }
    );

    return {
      id: uid("slide"),
      title,
      layout: "sales-funnel",
      background: theme.bg,
      notes: input.notes || "",
      elements,
    };
  }

  if (layout === "pricing-cards") {
    const title =
      input.title ||
      (isTh ? "เปรียบเทียบแพ็กเกจและราคาบริการ" : "Transparent Package & Pricing Tiers");
    const subtitle =
      input.subtitle ||
      (isTh
        ? "เลือกแผนที่เหมาะกับขนาดองค์กร พร้อมการรับประกัน SLA และทีมดูแลเฉพาะทาง"
        : "Flexible options tailored to team scale with guaranteed SLA support");
    const tiers = input.cards || [
      {
        tag: isTh ? "฿180,000 / โครงการ" : "$6,000 / project",
        title: "Starter",
        body: isTh
          ? "เหมาะสำหรับทีมเริ่มต้นหรือสาขานำร่อง\n\n✓ ติดตั้งระบบมาตรฐาน 1 หน่วยงาน\n✓ แดชบอร์ดสรุปผล 3 หน้า\n✓ อบรมออนไลน์ 1 วัน\n✓ ดูแลหลังการขาย 3 เดือน"
          : "Ideal for pilot teams\n\n✓ Standard setup for 1 unit\n✓ 3 core executive dashboards\n✓ 1-day remote workshop\n✓ 3 months standard support",
      },
      {
        tag: isTh ? "฿350,000 / โครงการ • แนะนำ" : "$12,000 / project • POPULAR",
        title: "Professional",
        body: isTh
          ? "คุ้มค่าที่สุดสำหรับองค์กรที่ต้องการขยายผลเร็ว\n\n✓ เชื่อมต่อข้อมูลครบทุกแผนก + Automation\n✓ แดชบอร์ด Real-time + Export รายงาน\n✓ อบรม On-site 2 วันพร้อม Playbook\n✓ Priority Support ภายใน 4 ชม. (12 เดือน)"
          : "Best ROI for scaling organizations\n\n✓ Multi-department workflow automation\n✓ Real-time BI + automated reporting\n✓ 2-day on-site training & playbook\n✓ 4-hour priority SLA (12 months)",
      },
      {
        tag: isTh ? "฿680,000+ / กำหนดเอง" : "$24,000+ / custom",
        title: "Enterprise",
        body: isTh
          ? "สำหรับองค์กรขนาดใหญ่และหลายสาขา\n\n✓ ปรับแต่งระบบและเชื่อมต่อ ERP / API เฉพาะทาง\n✓ ระบบความปลอดภัย SSO และ Private Cloud\n✓ Dedicated Account & Engineering Team\n✓ สัญญา SLA 99.9% พร้อมตรวจสุขภาพระบบรายไตรมาส"
          : "Built for multi-entity enterprises\n\n✓ Custom ERP & private API integration\n✓ Enterprise SSO & private deployment\n✓ Dedicated Account & Success Team\n✓ 99.9% SLA + quarterly executive reviews",
      },
    ];

    const elements: SlideElement[] = [
      ...makeHeaderElements(theme, input.kicker || "INVESTMENT OPTIONS", title, subtitle),
    ];

    tiers.slice(0, 3).forEach((tier, idx) => {
      const isPopular = idx === 1;
      const x = 64 + idx * 392;
      const y = isPopular ? 174 : 194;
      const h = isPopular ? 484 : 454;

      elements.push(
        {
          id: uid("shape"),
          type: "shape",
          shape: "roundRect",
          x,
          y,
          w: 368,
          h,
          zIndex: isPopular ? 8 : 5,
          fill: isPopular ? theme.primary : theme.surface,
          stroke: isPopular ? theme.accent : theme.border,
          strokeWidth: isPopular ? 2.5 : 1.5,
          borderRadius: 18,
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 24,
          y: y + 24,
          w: 320,
          h: 36,
          zIndex: 10,
          text: tier.title,
          fontSize: 24,
          fontWeight: "extrabold",
          color: isPopular ? "#FFFFFF" : theme.text,
          align: "left",
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 24,
          y: y + 66,
          w: 320,
          h: 44,
          zIndex: 10,
          text: tier.tag || "",
          fontSize: 18,
          fontWeight: "bold",
          color: isPopular ? "#FDE68A" : theme.primary,
          align: "left",
        },
        {
          id: uid("shape"),
          type: "shape",
          shape: "line",
          x: x + 24,
          y: y + 118,
          w: 320,
          h: 2,
          zIndex: 10,
          fill: isPopular ? "#FFFFFF" : theme.border,
          opacity: isPopular ? 0.25 : 1,
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 24,
          y: y + 136,
          w: 320,
          h: h - 160,
          zIndex: 10,
          text: tier.body,
          fontSize: 15,
          fontWeight: "normal",
          color: isPopular ? "#F8FAFC" : theme.textMuted,
          align: "left",
          lineHeight: 1.65,
        }
      );
    });

    return {
      id: uid("slide"),
      title,
      layout: "pricing-cards",
      background: theme.bg,
      notes: input.notes || "",
      elements,
    };
  }

  if (layout === "org-chart") {
    const title =
      input.title ||
      (isTh ? "โครงสร้างทีมบริหารและผังองค์กร" : "Executive Leadership & Organization Chart");
    const subtitle =
      input.subtitle ||
      (isTh
        ? "แบ่งบทบาทหน้าที่ชัดเจนเพื่อขับเคลื่อนกลยุทธ์และรองรับการขยายธุรกิจ"
        : "Clear accountability across commercial, product, and operations teams");

    const leader = input.cards?.[0] || {
      tag: "CEO / MANAGING DIRECTOR",
      title: isTh ? "คุณธนากร วัฒนากุล" : "Alex Thanakorn",
      body: isTh ? "กำหนดวิสัยทัศน์ กลยุทธ์ และความร่วมมือพันธมิตร" : "Vision, strategy & board alignment",
    };
    const depts = input.cards?.slice(1, 4) || [
      {
        tag: isTh ? "ฝ่ายขายและการตลาด (12 คน)" : "Commercial & Growth (12)",
        title: isTh ? "VP of Sales & Marketing" : "VP of Sales & Marketing",
        body: isTh
          ? "• ขยายฐานลูกค้าองค์กร B2B\n• บริหารแคมเปญและการสร้างแบรนด์\n• ดูแลเป้าหมายรายได้ประจำปี"
          : "• Enterprise B2B acquisition\n• Brand & demand generation\n• Annual revenue targets",
      },
      {
        tag: isTh ? "ฝ่ายผลิตภัณฑ์และเทคโนโลยี (18 คน)" : "Product & Engineering (18)",
        title: isTh ? "CTO / Head of Product" : "CTO / Head of Product",
        body: isTh
          ? "• พัฒนาแพลตฟอร์ม AI และระบบหลัก\n• ดูแลความปลอดภัยและโครงสร้าง Cloud\n• ขับเคลื่อน Product Roadmap"
          : "• Core AI platform engineering\n• Cloud security & uptime\n• Product innovation roadmap",
      },
      {
        tag: isTh ? "ฝ่ายปฏิบัติการและการเงิน (10 คน)" : "Operations & Finance (10)",
        title: isTh ? "CFO / Head of Operations" : "CFO / Head of Operations",
        body: isTh
          ? "• บริหารกระแสเงินสดและงบประมาณ\n• Customer Success & SLA Delivery\n• กฎหมาย ทรัพยากรบุคคล และจัดซื้อ"
          : "• FP&A and cashflow governance\n• Customer Success & delivery SLA\n• Legal, People & Procurement",
      },
    ];

    const elements: SlideElement[] = [
      ...makeHeaderElements(theme, input.kicker || "ORGANIZATION STRUCTURE", title, subtitle),
      // Top CEO Card
      {
        id: uid("shape"),
        type: "shape",
        shape: "roundRect",
        x: 410,
        y: 176,
        w: 460,
        h: 122,
        zIndex: 6,
        fill: theme.primary,
        borderRadius: 16,
      },
      {
        id: uid("text"),
        type: "text",
        x: 430,
        y: 190,
        w: 420,
        h: 24,
        zIndex: 7,
        text: leader.tag || "EXECUTIVE LEAD",
        fontSize: 12,
        fontWeight: "extrabold",
        color: "#BFDBFE",
        align: "center",
        letterSpacing: 1.2,
      },
      {
        id: uid("text"),
        type: "text",
        x: 430,
        y: 214,
        w: 420,
        h: 36,
        zIndex: 7,
        text: leader.title,
        fontSize: 22,
        fontWeight: "bold",
        color: "#FFFFFF",
        align: "center",
      },
      {
        id: uid("text"),
        type: "text",
        x: 430,
        y: 254,
        w: 420,
        h: 32,
        zIndex: 7,
        text: leader.body,
        fontSize: 13,
        fontWeight: "normal",
        color: "#E2E8F0",
        align: "center",
      },
      // Org Connector Lines
      {
        id: uid("shape"),
        type: "shape",
        shape: "line",
        x: 638,
        y: 298,
        w: 4,
        h: 44,
        zIndex: 4,
        fill: theme.primary,
      },
      {
        id: uid("shape"),
        type: "shape",
        shape: "line",
        x: 248,
        y: 340,
        w: 784,
        h: 4,
        zIndex: 4,
        fill: theme.primary,
      },
    ];

    depts.forEach((dept, idx) => {
      const x = 64 + idx * 392;
      const centerX = x + 184;
      const accent = theme.chartPalette[(idx + 1) % theme.chartPalette.length];
      elements.push(
        {
          id: uid("shape"),
          type: "shape",
          shape: "line",
          x: centerX - 2,
          y: 340,
          w: 4,
          h: 36,
          zIndex: 4,
          fill: theme.primary,
        },
        {
          id: uid("shape"),
          type: "shape",
          shape: "roundRect",
          x,
          y: 376,
          w: 368,
          h: 274,
          zIndex: 5,
          fill: theme.surface,
          stroke: theme.border,
          strokeWidth: 1.5,
          borderRadius: 16,
        },
        {
          id: uid("shape"),
          type: "shape",
          shape: "rect",
          x,
          y: 376,
          w: 368,
          h: 8,
          zIndex: 6,
          fill: accent,
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 20,
          y: 398,
          w: 328,
          h: 26,
          zIndex: 7,
          text: dept.tag || "",
          fontSize: 12,
          fontWeight: "bold",
          color: accent,
          align: "left",
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 20,
          y: 426,
          w: 328,
          h: 40,
          zIndex: 7,
          text: dept.title,
          fontSize: 20,
          fontWeight: "bold",
          color: theme.text,
          align: "left",
        },
        {
          id: uid("text"),
          type: "text",
          x: x + 20,
          y: 476,
          w: 328,
          h: 158,
          zIndex: 7,
          text: dept.body,
          fontSize: 15,
          fontWeight: "normal",
          color: theme.textMuted,
          align: "left",
          lineHeight: 1.65,
        }
      );
    });

    return {
      id: uid("slide"),
      title,
      layout: "org-chart",
      background: theme.bg,
      notes: input.notes || "",
      elements,
    };
  }

  if (layout === "closing-cta") {
    const title = input.title || (isTh ? "ขอบคุณ และพร้อมเริ่มต้นร่วมกัน" : "Thank You — Let's Build Together");
    const subtitle =
      input.subtitle ||
      (isTh
        ? "ขั้นตอนถัดไป: นัดประชุมสรุปขอบเขตงานและแผนเริ่มต้นภายในสัปดาห์หน้า"
        : "Next Steps: Schedule kickoff alignment and implementation scope next week");
    const contact =
      input.bullets?.join("   •   ") ||
      (isTh
        ? "contact@yourcompany.co.th   •   02-000-0000   •   www.yourcompany.co.th"
        : "hello@yourcompany.com   •   +66 2-000-0000   •   www.yourcompany.com");

    return {
      id: uid("slide"),
      title,
      layout: "closing-cta",
      background: theme.coverBg,
      notes: input.notes || "",
      elements: [
        {
          id: uid("shape"),
          type: "shape",
          shape: "circle",
          x: -140,
          y: 420,
          w: 440,
          h: 440,
          zIndex: 1,
          fill: theme.primary,
          opacity: 0.28,
        },
        {
          id: uid("shape"),
          type: "shape",
          shape: "circle",
          x: 980,
          y: -120,
          w: 420,
          h: 420,
          zIndex: 1,
          fill: theme.accent,
          opacity: 0.18,
        },
        {
          id: uid("text"),
          type: "text",
          x: 140,
          y: 210,
          w: 1000,
          h: 110,
          zIndex: 2,
          text: title,
          fontSize: 52,
          fontWeight: "extrabold",
          color: theme.coverText,
          align: "center",
          valign: "middle",
        },
        {
          id: uid("text"),
          type: "text",
          x: 200,
          y: 332,
          w: 880,
          h: 88,
          zIndex: 3,
          text: subtitle,
          fontSize: 22,
          fontWeight: "normal",
          color: theme.coverMuted,
          align: "center",
          lineHeight: 1.5,
        },
        {
          id: uid("shape"),
          type: "shape",
          shape: "roundRect",
          x: 260,
          y: 484,
          w: 760,
          h: 64,
          zIndex: 4,
          fill: theme.primary,
          borderRadius: 99,
        },
        {
          id: uid("text"),
          type: "text",
          x: 260,
          y: 484,
          w: 760,
          h: 64,
          zIndex: 5,
          text: contact,
          fontSize: 16,
          fontWeight: "semibold",
          color: "#FFFFFF",
          align: "center",
          valign: "middle",
        },
      ],
    };
  }

  // Blank slide
  return {
    id: uid("slide"),
    title: input.title || (isTh ? "สไลด์ว่าง" : "Blank Slide"),
    layout: "blank",
    background: theme.bg,
    notes: input.notes || "",
    elements: [
      {
        id: uid("text"),
        type: "text",
        x: 64,
        y: 52,
        w: 860,
        h: 54,
        zIndex: 1,
        text: input.title || (isTh ? "คลิกสองครั้งเพื่อแก้ไขหัวข้อสไลด์" : "Double-click to edit slide title"),
        fontSize: 34,
        fontWeight: "bold",
        color: theme.text,
        align: "left",
      },
    ],
  };
}
