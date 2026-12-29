import {
  DeckTheme,
  FrameworkId,
  LayoutTemplateId,
  OutlineSlideDraft,
  PresentationDeck,
  Slide,
} from "@/types/presentation";
import { buildSlideFromLayout, uid } from "./slideBuilder";
import { getThemeById } from "./themes";

export interface FrameworkMeta {
  id: FrameworkId;
  name: string;
  nameTh: string;
  tagline: string;
  defaultThemeId: string;
  badgeColor: string;
  recommendedSlides: number;
  samplePromptsTh: string[];
}

export const BUSINESS_FRAMEWORKS: FrameworkMeta[] = [
  {
    id: "pitch-deck",
    name: "Pitch Deck",
    nameTh: "Pitch Deck (เสนอโปรเจกต์ / ขอทุน)",
    tagline: "เล่าปัญหา โซลูชัน ขนาดตลาด โมเดลรายได้ ตัวเลขการเติบโต และแผนระดมทุน",
    defaultThemeId: "midnight-pitch",
    badgeColor: "#38BDF8",
    recommendedSlides: 7,
    samplePromptsTh: [
      "แพลตฟอร์ม AI จัดการคลังสินค้าและพยากรณ์ยอดขายสำหรับ SME ไทย",
      "แอปพลิเคชัน Telemedicine ดูแลผู้สูงอายุครบวงจรแบบรายเดือน",
      "ธุรกิจ EV Fleet เช่าระยะยาวสำหรับบริษัทขนส่งสินค้า",
    ],
  },
  {
    id: "sales-proposal",
    name: "Sales Proposal & Company Profile",
    nameTh: "เสนอขายงาน & แนะนำบริษัท",
    tagline: "แนะนำความเชี่ยวชาญ ระบุปัญหาของลูกค้า โซลูชัน ขอบเขตงาน ราคา และไทม์ไลน์",
    defaultThemeId: "executive-navy",
    badgeColor: "#2563EB",
    recommendedSlides: 6,
    samplePromptsTh: [
      "ข้อเสนอระบบ CRM และ LINE OA Automation สำหรับธุรกิจคลินิกความงาม 15 สาขา",
      "ข้อเสนอบริการ Digital Marketing & Performance Ads ประจำปี 2027",
      "Company Profile บริษัทที่ปรึกษาด้าน Data Analytics และ Cloud Transformation",
    ],
  },
  {
    id: "executive-qbr",
    name: "Executive Report / QBR",
    nameTh: "รายงานผู้บริหาร & QBR ประจำไตรมาส",
    tagline: "สรุป KPI หลัก กราฟรายได้เทียบเป้า ตารางการเงิน และแผนปฏิบัติการไตรมาสถัดไป",
    defaultThemeId: "consulting-slate",
    badgeColor: "#0F766E",
    recommendedSlides: 6,
    samplePromptsTh: [
      "รายงานผลประกอบการไตรมาส 4 และแผนงบประมาณปี 2027 ฝ่ายขายองค์กร",
      "สรุปผลงานประจำไตรมาสธุรกิจ E-Commerce และแผนลดต้นทุนโฆษณา",
      "รายงานความคืบหน้าโครงการ Digital Transformation ต่อคณะกรรมการบริหาร",
    ],
  },
  {
    id: "business-strategy",
    name: "Business Strategy",
    nameTh: "แผนกลยุทธ์ธุรกิจ (SWOT / Matrix / Roadmap)",
    tagline: "วิเคราะห์ SWOT จัดลำดับโครงการ Impact vs Effort และวาง Roadmap 4 ระยะ",
    defaultThemeId: "emerald-growth",
    badgeColor: "#059669",
    recommendedSlides: 6,
    samplePromptsTh: [
      "แผนกลยุทธ์ขยายตลาดแบรนด์กาแฟ Specialty จาก 12 สาขาเป็น 50 สาขาใน 3 ปี",
      "กลยุทธ์ปรับโมเดลธุรกิจค้าส่งดั้งเดิมสู่ B2B E-Commerce เต็มรูปแบบ",
      "แผนกลยุทธ์องค์กร 2027-2029 เน้นการเติบโตด้วย AI และลดต้นทุนปฏิบัติการ",
    ],
  },
];

export function generateDefaultOutline(
  framework: FrameworkId,
  topic: string,
  language: "th" | "en" = "th"
): OutlineSlideDraft[] {
  const isTh = language === "th";
  const cleanTopic =
    topic.trim() ||
    (isTh ? "กลยุทธ์ขยายธุรกิจด้วยเทคโนโลยี" : "Business Growth Strategy");

  if (framework === "pitch-deck") {
    return [
      {
        id: uid("out"),
        layout: "cover",
        title: cleanTopic,
        keyPoints: [
          isTh ? "นำเสนอโอกาสทางธุรกิจและการลงทุน" : "Investment & Growth Opportunity",
        ],
      },
      {
        id: uid("out"),
        layout: "two-column",
        title: isTh ? "ปัญหาของตลาด & โซลูชันของเรา" : "Market Pain Point vs Our Solution",
        keyPoints: [
          isTh ? "ข้อจำกัดของวิธีเดิมที่ทำให้เสียเวลาและต้นทุน" : "Legacy friction and cost inefficiencies",
          isTh ? `แนวทางใหม่ของ ${cleanTopic} ที่แก้ปัญหาได้ตรงจุด` : `How ${cleanTopic} solves the core gap`,
        ],
      },
      {
        id: uid("out"),
        layout: "kpi-bento",
        title: isTh ? "ขนาดตลาดและผลตอบรับเบื้องต้น (Traction)" : "Market Opportunity & Traction",
        keyPoints: [
          isTh ? "TAM / SAM / SOM และอัตราการเติบโตของตลาด" : "TAM / SAM / SOM & growth metrics",
          isTh ? "ลูกค้าใช้งานจริง อัตราการกลับมาใช้ซ้ำ และ Unit Economics" : "Active traction, retention, and payback",
        ],
      },
      {
        id: uid("out"),
        layout: "chart-insights",
        title: isTh ? "การเติบโตของรายได้ (Revenue Momentum)" : "Revenue Growth Trajectory",
        keyPoints: [
          isTh ? "แนวโน้มรายได้รายไตรมาสและปัจจัยขับเคลื่อน" : "Quarterly revenue progression",
          isTh ? "สัดส่วนรายได้ประจำ (Recurring Revenue)" : "Expanding recurring revenue mix",
        ],
      },
      {
        id: uid("out"),
        layout: "financial-table",
        title: isTh ? "ประมาณการทางการเงิน 3 ปี" : "3-Year Financial Projections",
        keyPoints: [
          isTh ? "รายได้ ต้นทุน อัตรากำไรขั้นต้น และจุดคุ้มทุน" : "Revenue, COGS, Gross Profit, and EBITDA",
        ],
      },
      {
        id: uid("out"),
        layout: "roadmap",
        title: isTh ? "แผนการใช้เงินทุนและ Roadmap 12 เดือน" : "Use of Funds & 12-Month Roadmap",
        keyPoints: [
          isTh ? "เป้าหมายผลิตภัณฑ์ การตลาด และการขยายทีมรายไตรมาส" : "Quarterly product, GTM, and hiring milestones",
        ],
      },
      {
        id: uid("out"),
        layout: "closing-cta",
        title: isTh ? "ร่วมเติบโตไปกับเรา" : "Partner With Us",
        keyPoints: [
          isTh ? "สรุปข้อเสนอการลงทุนและช่องทางติดต่อทีมผู้ก่อตั้ง" : "Funding ask and founder contact details",
        ],
      },
    ];
  }

  if (framework === "sales-proposal") {
    return [
      {
        id: uid("out"),
        layout: "cover",
        title: cleanTopic,
        keyPoints: [
          isTh ? "ข้อเสนอโครงการเพื่อยกระดับผลลัพธ์ทางธุรกิจ" : "Tailored Business Proposal",
        ],
      },
      {
        id: uid("out"),
        layout: "executive-summary",
        title: isTh ? "ทำไมต้องเลือกเรา (Value Proposition)" : "Why Partner With Us",
        keyPoints: [
          isTh ? "ความเชี่ยวชาญเฉพาะทาง ทีมงานมืออาชีพ และผลงานที่พิสูจน์ได้" : "Proven expertise, dedicated team, measurable ROI",
        ],
      },
      {
        id: uid("out"),
        layout: "two-column",
        title: isTh ? "ความท้าทายปัจจุบัน vs โซลูชันที่นำเสนอ" : "Your Challenge vs Proposed Solution",
        keyPoints: [
          isTh ? "สรุปปัญหาคอขวดปัจจุบันและผลลัพธ์ที่คาดว่าจะได้รับ" : "Current pain points vs target outcomes",
        ],
      },
      {
        id: uid("out"),
        layout: "roadmap",
        title: isTh ? "ขอบเขตงานและไทม์ไลน์ส่งมอบ" : "Scope & Delivery Timeline",
        keyPoints: [
          isTh ? "แบ่งงานเป็น 4 ระยะชัดเจนพร้อมเกณฑ์ตรวจรับ" : "4-phase implementation plan and sign-offs",
        ],
      },
      {
        id: uid("out"),
        layout: "financial-table",
        title: isTh ? "เปรียบเทียบแพ็กเกจและงบประมาณ" : "Investment & Package Comparison",
        keyPoints: [
          isTh ? "ตารางรายการบริการ แพ็กเกจ Standard / Pro / Enterprise" : "Transparent pricing tiers and deliverables",
        ],
      },
      {
        id: uid("out"),
        layout: "closing-cta",
        title: isTh ? "ขั้นตอนการเริ่มต้นโครงการ" : "Next Steps & Kickoff",
        keyPoints: [
          isTh ? "ยืนยันขอบเขต เซ็นสัญญา และเริ่ม Kickoff ภายใน 7 วัน" : "Confirm scope and launch kickoff within 7 days",
        ],
      },
    ];
  }

  if (framework === "executive-qbr") {
    return [
      {
        id: uid("out"),
        layout: "cover",
        title: cleanTopic,
        keyPoints: [
          isTh ? "รายงานสรุปผลประกอบการและทิศทางไตรมาสถัดไป" : "Quarterly Business Review",
        ],
      },
      {
        id: uid("out"),
        layout: "kpi-bento",
        title: isTh ? "สรุปตัวชี้วัดหลัก (KPI Scorecard)" : "Quarterly KPI Scorecard",
        keyPoints: [
          isTh ? "รายได้ อัตรากำไร ลูกค้าใหม่ และประสิทธิภาพต้นทุน" : "Revenue, margin, customer growth, efficiency",
        ],
      },
      {
        id: uid("out"),
        layout: "chart-insights",
        title: isTh ? "วิเคราะห์ผลการดำเนินงานเทียบเป้าหมาย" : "Performance Trend vs Target",
        keyPoints: [
          isTh ? "กราฟแนวโน้มรายไตรมาสพร้อมเจาะลึกปัจจัยความสำเร็จ" : "Quarterly chart and root-cause insights",
        ],
      },
      {
        id: uid("out"),
        layout: "financial-table",
        title: isTh ? "สรุปงบกำไรขาดทุนและงบประมาณ" : "P&L & Budget Variance",
        keyPoints: [
          isTh ? "เปรียบเทียบยอดจริงเทียบแผนและคาดการณ์ทั้งปี" : "Actual vs budget across key financial lines",
        ],
      },
      {
        id: uid("out"),
        layout: "strategy-matrix",
        title: isTh ? "ลำดับความสำคัญไตรมาสถัดไป" : "Next Quarter Priorities",
        keyPoints: [
          isTh ? "แยกโครงการ Quick Wins และโครงการลงทุนหลัก" : "Quick wins vs strategic bets for next quarter",
        ],
      },
      {
        id: uid("out"),
        layout: "closing-cta",
        title: isTh ? "ข้อเสนอเพื่อพิจารณาและมติที่ประชุม" : "Decisions Needed & Next Steps",
        keyPoints: [
          isTh ? "ประเด็นที่ต้องการอนุมัติจากผู้บริหารและผู้รับผิดชอบ" : "Executive sign-offs and action owners",
        ],
      },
    ];
  }

  // business-strategy
  return [
    {
      id: uid("out"),
      layout: "cover",
      title: cleanTopic,
      keyPoints: [
        isTh ? "แผนกลยุทธ์และการขับเคลื่อนองค์กรระยะยาว" : "Corporate Strategic Blueprint",
      ],
    },
    {
      id: uid("out"),
      layout: "executive-summary",
      title: isTh ? "3 เสาหลักเชิงกลยุทธ์ (Strategic Pillars)" : "Three Strategic Pillars",
      keyPoints: [
        isTh ? "ขยายตลาด เพิ่มประสิทธิภาพ และสร้างความได้เปรียบยั่งยืน" : "Growth, operational leverage, and moat",
      ],
    },
    {
      id: uid("out"),
      layout: "swot-grid",
      title: isTh ? "การวิเคราะห์ SWOT ของธุรกิจ" : "Strategic SWOT Analysis",
      keyPoints: [
        isTh ? "จุดแข็ง จุดอ่อน โอกาส และความเสี่ยงสำคัญ" : "Strengths, Weaknesses, Opportunities, Threats",
      ],
    },
    {
      id: uid("out"),
      layout: "strategy-matrix",
      title: isTh ? "จัดลำดับโครงการ (Impact vs Effort Matrix)" : "Initiative Prioritization Matrix",
      keyPoints: [
        isTh ? "จัดกลุ่มโครงการเร่งด่วนและโครงการระยะยาว" : "Quick wins vs long-term strategic bets",
      ],
    },
    {
      id: uid("out"),
      layout: "roadmap",
      title: isTh ? "แผนการดำเนินงาน 4 ระยะ (Strategic Roadmap)" : "4-Phase Execution Roadmap",
      keyPoints: [
        isTh ? "เป้าหมายและผลลัพธ์ที่วัดผลได้ในแต่ละไตรมาส" : "Clear quarterly deliverables and owners",
      ],
    },
    {
      id: uid("out"),
      layout: "kpi-bento",
      title: isTh ? "เป้าหมายความสำเร็จและ KPI วัดผล" : "Target North-Star KPIs",
      keyPoints: [
        isTh ? "ตัวเลขเป้าหมาย 12 เดือนเพื่อติดตามความคืบหน้า" : "12-month measurable target indicators",
      ],
    },
  ];
}

export function buildSmartDemoDeck(params: {
  topic: string;
  framework: FrameworkId;
  themeId: string;
  language: "th" | "en";
  outline?: OutlineSlideDraft[];
}): PresentationDeck {
  const { topic, framework, themeId, language } = params;
  const theme: DeckTheme = getThemeById(themeId);
  const isTh = language === "th";
  const cleanTopic =
    topic.trim() ||
    (isTh ? "แผนธุรกิจและการเติบโตปี 2027" : "2027 Business Growth Plan");
  const outline = params.outline?.length
    ? params.outline
    : generateDefaultOutline(framework, cleanTopic, language);

  const fwMeta = BUSINESS_FRAMEWORKS.find((f) => f.id === framework)!;

  const slides: Slide[] = outline.map((item, idx) => {
    const layout: LayoutTemplateId = item.layout;
    const isCover = layout === "cover" || idx === 0;

    if (isCover) {
      return buildSlideFromLayout({
        layout: "cover",
        theme,
        language,
        kicker: fwMeta.name.toUpperCase(),
        title: item.title || cleanTopic,
        subtitle:
          item.keyPoints[0] ||
          (isTh
            ? `แผนนำเสนอเชิงธุรกิจ: ${cleanTopic}`
            : `Executive business presentation for ${cleanTopic}`),
        bullets: [
          isTh
            ? `จัดทำด้วย BizDeck Studio  •  รูปแบบ ${fwMeta.name}  •  2027`
            : `Prepared with BizDeck Studio  •  ${fwMeta.name}  •  2027`,
        ],
      });
    }

    return buildSlideFromLayout({
      layout,
      theme,
      language,
      kicker: `${fwMeta.name.toUpperCase()} • 0${idx + 1}`,
      title: item.title,
      subtitle:
        item.keyPoints[0] ||
        (isTh ? `ประเด็นสำคัญสำหรับ ${cleanTopic}` : `Strategic focus for ${cleanTopic}`),
      bullets: item.keyPoints.length > 1 ? item.keyPoints : undefined,
      table:
        layout === "financial-table" && framework === "sales-proposal"
          ? {
              headers: isTh
                ? ["รายการส่งมอบ", "Standard", "Professional (แนะนำ)", "Enterprise"]
                : ["Deliverable", "Standard", "Professional (Recommended)", "Enterprise"],
              rows: isTh
                ? [
                    ["วางระบบและตั้งค่าเริ่มต้น", "✓ รวมในแพ็กเกจ", "✓ รวมในแพ็กเกจ", "✓ ปรับแต่งเฉพาะองค์กร"],
                    ["แดชบอร์ดรายงานผู้บริหาร", "พื้นฐาน 3 หน้า", "ครบทุกแผนก + Real-time", "Custom BI + API"],
                    ["อบรมทีมงาน (Workshop)", "1 วัน (Online)", "2 วัน (On-site)", "ไม่จำกัด + คู่มือเฉพาะ"],
                    ["การดูแลหลังการขาย (SLA)", "เวลาทำการ", "Support ภายใน 4 ชม.", "Dedicated Account Team"],
                    ["งบประมาณโครงการ (บาท)", "฿180,000", "฿350,000", "฿680,000+"],
                  ]
                : [
                    ["Setup & Onboarding", "Included", "Included", "Full Custom Setup"],
                    ["Executive Dashboards", "3 Core Views", "Department Real-time", "Custom BI + API"],
                    ["Team Training", "1-Day Remote", "2-Day On-site", "Unlimited + Playbook"],
                    ["Support SLA", "Business Hours", "4-Hour Priority", "Dedicated Success Team"],
                    ["Investment", "$6,000", "$12,000", "$24,000+"],
                  ],
            }
          : undefined,
    });
  });

  return {
    id: uid("deck"),
    title: cleanTopic,
    subtitle: fwMeta.nameTh,
    framework,
    themeId: theme.id,
    language,
    updatedAt: new Date().toISOString(),
    slides,
  };
}

export function createStarterDeck(): PresentationDeck {
  return buildSmartDemoDeck({
    topic: "กลยุทธ์ขยายธุรกิจ B2B และแผนการเติบโตปี 2027",
    framework: "executive-qbr",
    themeId: "executive-navy",
    language: "th",
  });
}
