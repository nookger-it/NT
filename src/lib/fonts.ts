export type DeckFontId = "plex" | "sarabun" | "prompt" | "kanit";

export interface FontOption {
  id: DeckFontId;
  label: string;
  labelTh: string;
  description: string;
  cssFamily: string;
  pptxFace: string;
}

export const DECK_FONTS: FontOption[] = [
  {
    id: "plex",
    label: "IBM Plex Sans Thai",
    labelTh: "IBM Plex Sans Thai (Executive)",
    description: "ทันสมัย อ่านง่าย คมชัด เหมาะกับรายงานผู้บริหารและ Tech",
    cssFamily: 'var(--font-thai), var(--font-latin), "IBM Plex Sans Thai", sans-serif',
    pptxFace: "IBM Plex Sans Thai",
  },
  {
    id: "sarabun",
    label: "Sarabun",
    labelTh: "Sarabun (ทางการ / การเงิน)",
    description: "มาตรฐานเอกสารทางการ รายงานการเงิน บอร์ด และภาครัฐ",
    cssFamily: 'var(--font-sarabun), "Sarabun", sans-serif',
    pptxFace: "Sarabun",
  },
  {
    id: "prompt",
    label: "Prompt",
    labelTh: "Prompt (โมเดิร์น / Pitch Deck)",
    description: "เรียบหรู สมดุล เหมาะกับ Startup Pitch Deck และ Proposal",
    cssFamily: 'var(--font-prompt), "Prompt", sans-serif',
    pptxFace: "Prompt",
  },
  {
    id: "kanit",
    label: "Kanit",
    labelTh: "Kanit (โดดเด่น / การตลาด)",
    description: "หัวข้อคมชัด ทรงพลัง เหมาะกับงานขาย รีเทล และแบรนด์",
    cssFamily: 'var(--font-kanit), "Kanit", sans-serif',
    pptxFace: "Kanit",
  },
];

export function getFontOption(fontId?: DeckFontId): FontOption {
  return DECK_FONTS.find((f) => f.id === fontId) ?? DECK_FONTS[0];
}
