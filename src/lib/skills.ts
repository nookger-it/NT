import { BrandKit, BusinessSkill } from "@/types/presentation";

export const DEFAULT_BRAND_KIT: BrandKit = {
  enabled: false,
  companyName: "BizDeck Corp.",
  logoDataUrl: "",
  primaryColor: "#1E3A8A",
  accentColor: "#0EA5E9",
  footerText: "Confidential • Executive Presentation",
  showPageNumbers: true,
  showLogoOnSlides: true,
};

export const BUILT_IN_SKILLS: BusinessSkill[] = [
  {
    id: "skill-mckinsey-pyramid",
    name: "McKinsey Pyramid & Action Titles",
    nameTh: "McKinsey Pyramid & หัวข้อเชิงสรุป",
    category: "consulting",
    description:
      "บังคับโครงสร้างแบบ Consulting (SCQA + Pyramid Principle): หัวข้อสไลด์ทุกหน้าต้องเป็น 'ข้อสรุปหลัก' ไม่ใช่แค่ชื่อหมวดหมู่",
    author: "BizDeck Consulting Pack",
    sourceUrl: "https://github.com/BotTony329/consulting-deck-skill",
    badgeColor: "#0F766E",
    enabled: true,
    isBuiltIn: true,
    instructions: `# McKinsey Pyramid & Action Title Skill
- Every slide title MUST be an executive takeaway / action title (e.g., "B2B enterprise expansion drove 85% YoY revenue growth" instead of "Revenue Overview").
- Follow the Pyramid Principle: state the governing conclusion first, then 3 mutually exclusive, collectively exhaustive (MECE) supporting points.
- Quantify claims wherever possible (%, ฿/$, timeframes, multiples).
- Keep bullet points crisp (max 12-16 words per bullet, max 3-4 bullets per card).`,
  },
  {
    id: "skill-anthropic-visual-qa",
    name: "Visual Balance & Anti-Overflow QA",
    nameTh: "คุมสมดุลภาพ & กันข้อความล้นกรอบ",
    category: "design",
    description:
      "ได้แรงบันดาลใจจาก anthropics/skills (pptx): จำกัดความหนาแน่นข้อความต่อสไลด์ เว้นพื้นที่ว่างให้สะอาดตา ไม่ให้ตัวอักษรทับหรือล้นการ์ด",
    author: "Inspired by anthropics/skills",
    sourceUrl: "https://github.com/anthropics/skills",
    badgeColor: "#2563EB",
    enabled: true,
    isBuiltIn: true,
    instructions: `# Visual Balance & Anti-Overflow Skill
- Strictly limit total body copy per slide so text NEVER overflows card containers.
- Maintain clear typographic hierarchy: Short uppercase kicker -> Action Headline -> 1-line subtitle -> Scannable cards/charts.
- Prefer visual structures (KPI bento cards, bar/line charts, comparison tables, 2x2 matrices, funnels) over long paragraphs.
- Leave clean breathing room on every slide; never write paragraphs longer than 2 lines inside cards.`,
  },
  {
    id: "skill-thai-executive-tone",
    name: "Thai C-Level Business Tone",
    nameTh: "ภาษาไทยระดับผู้บริหาร (C-Level)",
    category: "consulting",
    description:
      "ใช้ภาษาธุรกิจไทยที่กระชับ เป็นธรรมชาติ ไม่แข็งทื่อแบบแปลตรงตัว คงศัพท์ธุรกิจสากล (KPI, ROI, EBITDA, B2B) อย่างลงตัว",
    author: "BizDeck Thailand Pack",
    badgeColor: "#4F46E5",
    enabled: true,
    isBuiltIn: true,
    instructions: `# Thai Executive Business Copywriting Skill
- When writing in Thai, use crisp, natural, modern corporate Thai used in Thai boardrooms (กระชับ ชัดเจน ทันสมัย).
- Avoid awkward literal translations from English.
- Keep standard executive terms in English where natural (e.g., KPI, ROI, EBITDA, B2B, SaaS, Recurring Revenue, Quick Wins, Margin).
- Use Thai Baht (฿ / ล้านบาท) for Thai business context unless specified otherwise.`,
  },
  {
    id: "skill-investor-pitch",
    name: "Series-A Investor Pitch Narrator",
    nameTh: "เล่าเรื่อง Pitch Deck ระดับนักลงทุน",
    category: "sales",
    description:
      "เน้นจุดขายที่ VC/นักลงทุนมองหา: Pain Point ที่เร่งด่วน, ขนาดตลาด, Traction, Unit Economics (LTV/CAC) และข้อเสนอที่ชัดเจน",
    author: "Inspired by Noi1r/powerpoint-business",
    sourceUrl: "https://github.com/Noi1r/powerpoint-business",
    badgeColor: "#7C3AED",
    enabled: false,
    isBuiltIn: true,
    instructions: `# Investor Pitch Storytelling Skill
- Structure narrative arc: Urgent Problem -> Differentiated Solution -> Market Size (TAM/SAM/SOM) -> Traction Proof -> Business Model & Unit Economics -> Competitive Moat -> Financial Plan & Ask.
- Emphasize defensibility, payback period, LTV:CAC ratio, and clear milestones unlocked by the funding.`,
  },
  {
    id: "skill-b2b-sales-closer",
    name: "B2B Enterprise Proposal Closer",
    nameTh: "สกิลปิดการขาย B2B & เสนอราคา",
    category: "sales",
    description:
      "เขียนข้อเสนอโครงการเน้นผลตอบแทนที่ลูกค้าจะได้รับ (ROI), ลดความเสี่ยงในการตัดสินใจ, และจัดแพ็กเกจราคาแบบ 3 ระดับ (Good-Better-Best)",
    author: "BizDeck Sales Pack",
    badgeColor: "#D97706",
    enabled: false,
    isBuiltIn: true,
    instructions: `# B2B Enterprise Proposal Skill
- Frame every slide from the buyer's perspective: quantified cost of inaction vs measurable ROI of adopting our solution.
- Highlight risk-reduction mechanisms (pilot phase, SLA guarantees, dedicated onboarding).
- Use 3-tier Good/Better/Best pricing anchoring with a clearly recommended middle package and concrete kickoff timeline.`,
  },
  {
    id: "skill-raw-data-distiller",
    name: "Raw Data Distillation & Zero-Hallucination",
    nameTh: "ย่อยข้อมูลดิบขนาดใหญ่ & ห้ามมั่วตัวเลข",
    category: "data",
    description:
      "บังคับให้ใช้ตัวเลขที่คำนวณจริงจาก Excel/CSV เท่านั้น ย่อยรายงานยาวด้วยหลัก SCQA/MECE ตัดน้ำออก 80% และแนบแหล่งอ้างอิงทุกหน้า",
    author: "BizDeck Data Engine",
    badgeColor: "#0EA5E9",
    enabled: true,
    isBuiltIn: true,
    instructions: `# Raw Data Distillation & Zero-Hallucination Skill
- NEVER invent, estimate, or alter numerical values. Use ONLY verified figures provided in the pre-computed Data Digest or Fact Sheet.
- Distill long reports/transcripts by 80%: surface only executive-grade insights, key drivers, anomalies, risks, and decisions needed.
- Group scattered meeting notes using MECE categories (Key Outcomes, Blockers/Risks, Decisions, Action Owners & Deadlines).
- Preserve source attribution (file name, sheet name, or page count) cleanly on every data slide.`,
  },
  {
    id: "skill-data-storyteller",
    name: "Data Storytelling & 'So What?' Insights",
    nameTh: "เล่าเรื่องจากข้อมูล & กราฟเชิงลึก",
    category: "data",
    description:
      "เปลี่ยนตัวเลขดิบและตารางให้กลายเป็น Insight ที่ตอบคำถาม 'แปลว่าอะไร และต้องทำอะไรต่อ' ในทุกสไลด์กราฟ",
    author: "BizDeck Analytics Pack",
    badgeColor: "#059669",
    enabled: false,
    isBuiltIn: true,
    instructions: `# Data Storytelling Skill
- Never merely restate raw numbers from a chart; explain the driver ("Why it happened") and the recommended decision ("What we do next").
- Pair every chart with 2-3 sharp analytical takeaways highlighting inflection points, variance vs target, or mix shifts.
- Keep chart labels short (4-6 categories max) so charts stay clean and legible.`,
  },
];

export const PRESET_GITHUB_SKILL_URLS = [
  {
    label: "Anthropic Official PPTX Skill",
    url: "https://github.com/anthropics/skills/blob/main/skills/pptx/SKILL.md",
  },
  {
    label: "Frontend Slides Skill (Web Design)",
    url: "https://github.com/zarazhangrui/frontend-slides/blob/main/SKILL.md",
  },
];

export function compileActiveSkillsPrompt(skills: BusinessSkill[]): string {
  const active = skills.filter((s) => s.enabled && s.instructions.trim());
  if (active.length === 0) return "";
  return [
    "=== ACTIVE PRESENTATION SKILLS (FOLLOW STRICTLY) ===",
    ...active.map(
      (s, i) => `--- Skill ${i + 1}: ${s.name} ---\n${s.instructions.trim()}`
    ),
    "=== END ACTIVE SKILLS ===",
  ].join("\n\n");
}
