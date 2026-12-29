export type FrameworkId =
  | "pitch-deck"
  | "sales-proposal"
  | "executive-qbr"
  | "business-strategy";

export type LayoutTemplateId =
  | "cover"
  | "executive-summary"
  | "kpi-bento"
  | "two-column"
  | "chart-insights"
  | "financial-table"
  | "swot-grid"
  | "strategy-matrix"
  | "roadmap"
  | "competitive-matrix"
  | "sales-funnel"
  | "pricing-cards"
  | "org-chart"
  | "closing-cta"
  | "blank";

export type ElementType =
  | "text"
  | "shape"
  | "kpi"
  | "chart"
  | "table"
  | "image"
  | "icon";

export type DeckFontId = "plex" | "sarabun" | "prompt" | "kanit";

export interface BaseElement {
  id: string;
  type: ElementType;
  x: number; // Logical 1280x720 coordinates
  y: number;
  w: number;
  h: number;
  zIndex: number;
  opacity?: number;
  locked?: boolean;
}

export interface TextElement extends BaseElement {
  type: "text";
  text: string;
  fontSize: number; // px in 1280x720 logical space
  fontWeight: "normal" | "medium" | "semibold" | "bold" | "extrabold";
  color: string;
  align: "left" | "center" | "right";
  valign?: "top" | "middle" | "bottom";
  backgroundColor?: string;
  borderColor?: string;
  borderRadius?: number;
  padding?: number;
  lineHeight?: number;
  letterSpacing?: number;
  isBadge?: boolean;
  fontFamily?: DeckFontId;
}

export interface ShapeElement extends BaseElement {
  type: "shape";
  shape: "rect" | "roundRect" | "circle" | "line" | "chevron";
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  borderRadius?: number;
}

export interface KpiElement extends BaseElement {
  type: "kpi";
  label: string;
  value: string;
  delta: string;
  deltaPositive?: boolean;
  subtext?: string;
  accentColor: string;
  cardBg: string;
  textColor: string;
  mutedColor: string;
  borderColor: string;
}

export interface ChartDataPoint {
  label: string;
  value: number;
  value2?: number;
}

export interface ChartElement extends BaseElement {
  type: "chart";
  chartType: "bar" | "line" | "donut";
  title: string;
  seriesName: string;
  series2Name?: string;
  unit?: string;
  data: ChartDataPoint[];
  colors: string[];
  cardBg: string;
  textColor: string;
  mutedColor: string;
  borderColor: string;
}

export interface TableElement extends BaseElement {
  type: "table";
  headers: string[];
  rows: string[][];
  headerBg: string;
  headerColor: string;
  rowBg: string;
  altRowBg: string;
  textColor: string;
  borderColor: string;
  fontSize?: number;
}

export interface ImageElement extends BaseElement {
  type: "image";
  src: string;
  alt?: string;
  fit: "cover" | "contain";
  borderRadius?: number;
}

export interface IconElement extends BaseElement {
  type: "icon";
  iconName: string;
  color: string;
  bgColor?: string;
  borderRadius?: number;
}

export type SlideElement =
  | TextElement
  | ShapeElement
  | KpiElement
  | ChartElement
  | TableElement
  | ImageElement
  | IconElement;

export interface Slide {
  id: string;
  title: string;
  layout: LayoutTemplateId;
  background: string;
  accentBar?: boolean;
  notes?: string;
  elements: SlideElement[];
}

export interface DeckTheme {
  id: string;
  name: string;
  nameTh: string;
  description: string;
  isDark: boolean;
  bg: string;
  coverBg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  primary: string;
  secondary: string;
  accent: string;
  text: string;
  textMuted: string;
  coverText: string;
  coverMuted: string;
  chartPalette: string[];
}

export interface BrandKit {
  enabled: boolean;
  companyName: string;
  logoDataUrl: string;
  primaryColor: string;
  accentColor: string;
  footerText: string;
  showPageNumbers: boolean;
  showLogoOnSlides: boolean;
}

export interface BusinessSkill {
  id: string;
  name: string;
  nameTh: string;
  category: "consulting" | "design" | "sales" | "data" | "custom";
  description: string;
  author: string;
  sourceUrl?: string;
  instructions: string;
  enabled: boolean;
  isBuiltIn: boolean;
  badgeColor: string;
}

export interface AuditIssue {
  id: string;
  slideId: string;
  slideIndex: number;
  slideTitle: string;
  elementId?: string;
  severity: "error" | "warning" | "tip";
  code: "overflow" | "out-of-bounds" | "low-contrast" | "wall-of-text" | "weak-title";
  title: string;
  detail: string;
  autoFixable: boolean;
}

export interface PresentationDeck {
  id: string;
  title: string;
  subtitle: string;
  framework: FrameworkId;
  themeId: string;
  fontFamily?: DeckFontId;
  language: "th" | "en";
  updatedAt: string;
  brandKit?: BrandKit;
  slides: Slide[];
}

export interface OutlineSlideDraft {
  id: string;
  title: string;
  layout: LayoutTemplateId;
  keyPoints: string[];
}

export type AIProvider = "demo" | "gemini" | "openai";

export interface AISettings {
  provider: AIProvider;
  apiKey: string;
  model: string;
}

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
