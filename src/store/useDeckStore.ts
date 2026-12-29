"use client";

import { create } from "zustand";
import {
  AISettings,
  BrandKit,
  BusinessSkill,
  ChartElement,
  DeckFontId,
  IconElement,
  ImageElement,
  KpiElement,
  LayoutTemplateId,
  PresentationDeck,
  ShapeElement,
  Slide,
  SlideElement,
  TableElement,
  TextElement,
} from "@/types/presentation";
import { buildSlideFromLayout, uid } from "@/lib/slideBuilder";
import { createStarterDeck } from "@/lib/templates";
import { getThemeById } from "@/lib/themes";
import { BUILT_IN_SKILLS, DEFAULT_BRAND_KIT } from "@/lib/skills";
import { autoFixDeckIssues } from "@/lib/slideAuditor";

const DECK_STORAGE_KEY = "bizdeck_studio_deck_v1";
const AI_SETTINGS_KEY = "bizdeck_studio_ai_settings_v1";
const SKILLS_STORAGE_KEY = "bizdeck_studio_skills_v1";
const BRAND_KIT_STORAGE_KEY = "bizdeck_studio_brandkit_v1";
const MAX_HISTORY = 40;

export interface ToastState {
  id: number;
  message: string;
  tone?: "info" | "success";
  canUndo?: boolean;
}

interface DeckStoreState {
  deck: PresentationDeck;
  activeSlideId: string;
  selectedElementId: string | null;
  past: PresentationDeck[];
  future: PresentationDeck[];
  toast: ToastState | null;
  aiSettings: AISettings;
  serverAiConnected: { gemini: boolean; openai: boolean };
  skills: BusinessSkill[];
  brandKit: BrandKit;
  hydrated: boolean;

  hydrate: () => void;
  setDeck: (deck: PresentationDeck, pushHistory?: boolean) => void;
  setDeckTitle: (title: string) => void;
  setDeckFont: (fontFamily: DeckFontId) => void;
  setActiveSlide: (slideId: string) => void;
  selectElement: (elementId: string | null) => void;

  addSlide: (layout?: LayoutTemplateId, customSlide?: Slide) => void;
  addMultipleSlides: (newSlides: Slide[]) => void;
  duplicateSlide: (slideId: string) => void;
  deleteSlide: (slideId: string) => void;
  moveSlide: (slideId: string, direction: "up" | "down") => void;
  updateSlideBackground: (slideId: string, background: string) => void;
  updateSlideNotes: (slideId: string, notes: string) => void;
  applyLayoutToActiveSlide: (layout: LayoutTemplateId) => void;
  applyTheme: (themeId: string) => void;

  addElement: (
    kind: "text" | "heading" | "rect" | "circle" | "kpi" | "chart" | "table" | "image",
    imageSrc?: string
  ) => void;
  addIconElement: (params: {
    iconName: string;
    color: string;
    bgColor?: string;
    borderRadius?: number;
  }) => void;
  addBackgroundImage: (imageSrc: string) => void;
  updateElement: (
    elementId: string,
    patch: Partial<SlideElement>,
    recordHistory?: boolean
  ) => void;
  commitHistorySnapshot: (snapshot: PresentationDeck) => void;
  deleteElement: (elementId: string) => void;
  duplicateElement: (elementId: string) => void;
  reorderElement: (elementId: string, dir: "front" | "back") => void;

  undo: () => void;
  redo: () => void;

  showToast: (t: Omit<ToastState, "id">) => void;
  clearToast: () => void;

  updateAISettings: (settings: Partial<AISettings>) => void;

  // Skills actions
  toggleSkill: (skillId: string) => void;
  addCustomSkill: (skill: Omit<BusinessSkill, "id" | "isBuiltIn">) => void;
  deleteSkill: (skillId: string) => void;

  // Brand Kit actions
  updateBrandKit: (patch: Partial<BrandKit>) => void;
  applyBrandColorsToDeck: () => void;

  // Slide QA Auto-Fix
  runAutoFix: (issueIds?: string[]) => void;
}

const initialDeck = createStarterDeck();

function persistDeck(deck: PresentationDeck) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DECK_STORAGE_KEY, JSON.stringify(deck));
  } catch {
    // Ignore storage quota errors
  }
}

function persistSkills(skills: BusinessSkill[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SKILLS_STORAGE_KEY, JSON.stringify(skills));
  } catch {
    // Ignore
  }
}

function persistBrandKit(brandKit: BrandKit) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(BRAND_KIT_STORAGE_KEY, JSON.stringify(brandKit));
  } catch {
    // Ignore
  }
}

export const useDeckStore = create<DeckStoreState>((set, get) => ({
  deck: initialDeck,
  activeSlideId: initialDeck.slides[0].id,
  selectedElementId: null,
  past: [],
  future: [],
  toast: null,
  aiSettings: {
    provider: "gemini",
    apiKey: "",
    model: "gemini-3.5-flash",
  },
  serverAiConnected: { gemini: false, openai: false },
  skills: BUILT_IN_SKILLS,
  brandKit: DEFAULT_BRAND_KIT,
  hydrated: false,

  hydrate: () => {
    if (typeof window === "undefined" || get().hydrated) return;
    try {
      const savedDeck = localStorage.getItem(DECK_STORAGE_KEY);
      const savedAi = localStorage.getItem(AI_SETTINGS_KEY);
      const savedSkills = localStorage.getItem(SKILLS_STORAGE_KEY);
      const savedBrand = localStorage.getItem(BRAND_KIT_STORAGE_KEY);
      const nextState: Partial<DeckStoreState> = { hydrated: true };

      if (savedBrand) {
        const parsedBrand = JSON.parse(savedBrand) as BrandKit;
        if (parsedBrand && typeof parsedBrand.companyName === "string") {
          nextState.brandKit = { ...DEFAULT_BRAND_KIT, ...parsedBrand };
        }
      }

      if (savedDeck) {
        const parsed = JSON.parse(savedDeck) as PresentationDeck;
        if (parsed?.slides?.length) {
          nextState.deck = {
            ...parsed,
            brandKit: nextState.brandKit ?? parsed.brandKit ?? DEFAULT_BRAND_KIT,
          };
          nextState.activeSlideId = parsed.slides[0].id;
        }
      }
      if (savedAi) {
        const parsedAi = JSON.parse(savedAi) as AISettings;
        if (parsedAi?.provider) {
          const normalizedModel =
            parsedAi.provider === "gemini" &&
            (parsedAi.model === "gemini-2.5-flash" ||
              parsedAi.model === "gemini-2.5-pro" ||
              parsedAi.model === "gemini-2.0-flash")
              ? "gemini-3.5-flash"
              : parsedAi.model;
          nextState.aiSettings = { ...parsedAi, model: normalizedModel };
        }
      }
      if (savedSkills) {
        const parsedSkills = JSON.parse(savedSkills) as BusinessSkill[];
        if (Array.isArray(parsedSkills) && parsedSkills.length > 0) {
          // Merge built-ins so new built-ins always appear while preserving user toggles & custom skills
          const byId = new Map(parsedSkills.map((s) => [s.id, s]));
          const mergedBuiltIns = BUILT_IN_SKILLS.map((b) =>
            byId.has(b.id) ? { ...b, enabled: byId.get(b.id)!.enabled } : b
          );
          const customOnes = parsedSkills.filter((s) => !s.isBuiltIn);
          nextState.skills = [...mergedBuiltIns, ...customOnes];
        }
      }
      set(nextState);

      // Check server-side .env.local AI keys and auto-activate Gemini if present
      fetch("/api/ai-status")
        .then((r) => r.json())
        .then(
          (status: {
            hasServerGeminiKey?: boolean;
            hasServerOpenAIKey?: boolean;
            defaultGeminiModel?: string;
          }) => {
            const hasGem = Boolean(status.hasServerGeminiKey);
            const hasOai = Boolean(status.hasServerOpenAIKey);
            const cur = get().aiSettings;
            const shouldAutoEnableGemini =
              hasGem && cur.provider === "demo" && !cur.apiKey;
            set({
              serverAiConnected: { gemini: hasGem, openai: hasOai },
              ...(shouldAutoEnableGemini
                ? {
                    aiSettings: {
                      provider: "gemini",
                      apiKey: "",
                      model: status.defaultGeminiModel || "gemini-3.5-flash",
                    },
                  }
                : {}),
            });
          }
        )
        .catch(() => {});
    } catch {
      set({ hydrated: true });
    }
  },

  setDeck: (newDeck, pushHistory = true) => {
    const prev = get().deck;
    const stamped: PresentationDeck = {
      ...newDeck,
      brandKit: newDeck.brandKit ?? get().brandKit,
      updatedAt: new Date().toISOString(),
    };
    persistDeck(stamped);
    set({
      deck: stamped,
      activeSlideId: stamped.slides[0]?.id ?? "",
      selectedElementId: null,
      past: pushHistory ? [...get().past.slice(-MAX_HISTORY + 1), prev] : get().past,
      future: pushHistory ? [] : get().future,
    });
  },

  setDeckTitle: (title) => {
    const prev = get().deck;
    const next = { ...prev, title, updatedAt: new Date().toISOString() };
    persistDeck(next);
    set({ deck: next });
  },

  setDeckFont: (fontFamily) => {
    const { deck, past } = get();
    const next: PresentationDeck = {
      ...deck,
      fontFamily,
      updatedAt: new Date().toISOString(),
    };
    persistDeck(next);
    set({
      deck: next,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
    });
  },

  setActiveSlide: (slideId) => set({ activeSlideId: slideId, selectedElementId: null }),
  selectElement: (elementId) => set({ selectedElementId: elementId }),

  addSlide: (layout = "executive-summary", customSlide) => {
    const { deck, activeSlideId, past } = get();
    const theme = getThemeById(deck.themeId);
    const newSlide =
      customSlide ||
      buildSlideFromLayout({
        layout,
        theme,
        language: deck.language,
      });
    const idx = deck.slides.findIndex((s) => s.id === activeSlideId);
    const insertIdx = idx >= 0 ? idx + 1 : deck.slides.length;
    const slides = [...deck.slides];
    slides.splice(insertIdx, 0, newSlide);
    const nextDeck = { ...deck, slides, updatedAt: new Date().toISOString() };
    persistDeck(nextDeck);
    set({
      deck: nextDeck,
      activeSlideId: newSlide.id,
      selectedElementId: null,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
    });
  },

  addMultipleSlides: (newSlides) => {
    if (!newSlides.length) return;
    const { deck, activeSlideId, past } = get();
    const idx = deck.slides.findIndex((s) => s.id === activeSlideId);
    const insertIdx = idx >= 0 ? idx + 1 : deck.slides.length;
    const slides = [...deck.slides];
    slides.splice(insertIdx, 0, ...newSlides);
    const nextDeck = { ...deck, slides, updatedAt: new Date().toISOString() };
    persistDeck(nextDeck);
    set({
      deck: nextDeck,
      activeSlideId: newSlides[0].id,
      selectedElementId: null,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
    });
  },

  duplicateSlide: (slideId) => {
    const { deck, past } = get();
    const idx = deck.slides.findIndex((s) => s.id === slideId);
    if (idx < 0) return;
    const orig = deck.slides[idx];
    const cloned: Slide = {
      ...JSON.parse(JSON.stringify(orig)),
      id: uid("slide"),
      title: `${orig.title} (Copy)`,
      elements: orig.elements.map((el) => ({
        ...JSON.parse(JSON.stringify(el)),
        id: uid(el.type),
      })),
    };
    const slides = [...deck.slides];
    slides.splice(idx + 1, 0, cloned);
    const nextDeck = { ...deck, slides, updatedAt: new Date().toISOString() };
    persistDeck(nextDeck);
    set({
      deck: nextDeck,
      activeSlideId: cloned.id,
      selectedElementId: null,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
    });
  },

  deleteSlide: (slideId) => {
    const { deck, activeSlideId, past } = get();
    if (deck.slides.length <= 1) return;
    const idx = deck.slides.findIndex((s) => s.id === slideId);
    if (idx < 0) return;
    const slides = deck.slides.filter((s) => s.id !== slideId);
    const nextActive =
      activeSlideId === slideId
        ? slides[Math.max(0, idx - 1)].id
        : activeSlideId;
    const removed = deck.slides[idx];
    const nextDeck = { ...deck, slides, updatedAt: new Date().toISOString() };
    persistDeck(nextDeck);
    set({
      deck: nextDeck,
      activeSlideId: nextActive,
      selectedElementId: null,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
      toast: {
        id: Date.now(),
        message: `ลบสไลด์ "${removed.title.slice(0, 28)}" แล้ว`,
        tone: "info",
        canUndo: true,
      },
    });
  },

  moveSlide: (slideId, direction) => {
    const { deck, past } = get();
    const idx = deck.slides.findIndex((s) => s.id === slideId);
    if (idx < 0) return;
    const target = direction === "up" ? idx - 1 : idx + 1;
    if (target < 0 || target >= deck.slides.length) return;
    const slides = [...deck.slides];
    const [moved] = slides.splice(idx, 1);
    slides.splice(target, 0, moved);
    const nextDeck = { ...deck, slides, updatedAt: new Date().toISOString() };
    persistDeck(nextDeck);
    set({
      deck: nextDeck,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
    });
  },

  updateSlideBackground: (slideId, background) => {
    const { deck, past } = get();
    const slides = deck.slides.map((s) =>
      s.id === slideId ? { ...s, background } : s
    );
    const nextDeck = { ...deck, slides, updatedAt: new Date().toISOString() };
    persistDeck(nextDeck);
    set({
      deck: nextDeck,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
    });
  },

  updateSlideNotes: (slideId, notes) => {
    const { deck } = get();
    const slides = deck.slides.map((s) =>
      s.id === slideId ? { ...s, notes } : s
    );
    const nextDeck = { ...deck, slides, updatedAt: new Date().toISOString() };
    persistDeck(nextDeck);
    set({ deck: nextDeck });
  },

  applyLayoutToActiveSlide: (layout) => {
    const { deck, activeSlideId, past } = get();
    const theme = getThemeById(deck.themeId);
    const current = deck.slides.find((s) => s.id === activeSlideId);
    const rebuilt = buildSlideFromLayout({
      layout,
      theme,
      language: deck.language,
      title: current?.title,
    });
    const slides = deck.slides.map((s) =>
      s.id === activeSlideId ? { ...rebuilt, id: s.id } : s
    );
    const nextDeck = { ...deck, slides, updatedAt: new Date().toISOString() };
    persistDeck(nextDeck);
    set({
      deck: nextDeck,
      selectedElementId: null,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
      toast: {
        id: Date.now(),
        message: "ลบองค์ประกอบบนสไลด์แล้ว",
        tone: "info",
        canUndo: true,
      },
    });
  },

  applyTheme: (themeId) => {
    const { deck, past } = get();
    const oldTheme = getThemeById(deck.themeId);
    const newTheme = getThemeById(themeId);

    const mapColor = (c?: string): string | undefined => {
      if (!c) return c;
      const upper = c.toUpperCase();
      if (upper === oldTheme.bg.toUpperCase()) return newTheme.bg;
      if (upper === oldTheme.coverBg.toUpperCase()) return newTheme.coverBg;
      if (upper === oldTheme.surface.toUpperCase()) return newTheme.surface;
      if (upper === oldTheme.surfaceAlt.toUpperCase()) return newTheme.surfaceAlt;
      if (upper === oldTheme.border.toUpperCase()) return newTheme.border;
      if (upper === oldTheme.primary.toUpperCase()) return newTheme.primary;
      if (upper === oldTheme.secondary.toUpperCase()) return newTheme.secondary;
      if (upper === oldTheme.accent.toUpperCase()) return newTheme.accent;
      if (upper === oldTheme.text.toUpperCase()) return newTheme.text;
      if (upper === oldTheme.textMuted.toUpperCase()) return newTheme.textMuted;
      if (upper === oldTheme.coverText.toUpperCase()) return newTheme.coverText;
      if (upper === oldTheme.coverMuted.toUpperCase()) return newTheme.coverMuted;
      const pIdx = oldTheme.chartPalette.findIndex(
        (p) => p.toUpperCase() === upper
      );
      if (pIdx >= 0) return newTheme.chartPalette[pIdx % newTheme.chartPalette.length];
      return c;
    };

    const slides: Slide[] = deck.slides.map((slide) => {
      const isCoverLike = slide.layout === "cover" || slide.layout === "closing-cta";
      return {
        ...slide,
        background: isCoverLike ? newTheme.coverBg : newTheme.bg,
        elements: slide.elements.map((el) => {
          if (el.type === "text") {
            return {
              ...el,
              color: mapColor(el.color) ?? el.color,
              backgroundColor: mapColor(el.backgroundColor),
              borderColor: mapColor(el.borderColor),
            };
          }
          if (el.type === "shape") {
            return {
              ...el,
              fill: mapColor(el.fill) ?? el.fill,
              stroke: mapColor(el.stroke),
            };
          }
          if (el.type === "kpi") {
            return {
              ...el,
              accentColor: mapColor(el.accentColor) ?? newTheme.primary,
              cardBg: newTheme.surface,
              textColor: newTheme.text,
              mutedColor: newTheme.textMuted,
              borderColor: newTheme.border,
            };
          }
          if (el.type === "chart") {
            return {
              ...el,
              colors: newTheme.chartPalette,
              cardBg: newTheme.surface,
              textColor: newTheme.text,
              mutedColor: newTheme.textMuted,
              borderColor: newTheme.border,
            };
          }
          if (el.type === "table") {
            return {
              ...el,
              headerBg: newTheme.primary,
              rowBg: newTheme.surface,
              altRowBg: newTheme.surfaceAlt,
              textColor: newTheme.text,
              borderColor: newTheme.border,
            };
          }
          return el;
        }),
      };
    });

    const nextDeck: PresentationDeck = {
      ...deck,
      themeId: newTheme.id,
      slides,
      updatedAt: new Date().toISOString(),
    };
    persistDeck(nextDeck);
    set({
      deck: nextDeck,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
    });
  },

  addElement: (kind, imageSrc) => {
    const { deck, activeSlideId, past } = get();
    const theme = getThemeById(deck.themeId);
    const activeSlide = deck.slides.find((s) => s.id === activeSlideId);
    if (!activeSlide) return;
    const maxZ = activeSlide.elements.reduce((m, e) => Math.max(m, e.zIndex), 1);
    const isDarkSlide =
      activeSlide.layout === "cover" || activeSlide.layout === "closing-cta" || theme.isDark;
    const isTh = deck.language === "th";

    let newEl: SlideElement;
    if (kind === "heading") {
      newEl = {
        id: uid("text"),
        type: "text",
        x: 120,
        y: 160,
        w: 620,
        h: 64,
        zIndex: maxZ + 1,
        text: isTh ? "หัวข้อประเด็นสำคัญ" : "Key Section Headline",
        fontSize: 34,
        fontWeight: "bold",
        color: isDarkSlide ? theme.coverText : theme.text,
        align: "left",
      } as TextElement;
    } else if (kind === "text") {
      newEl = {
        id: uid("text"),
        type: "text",
        x: 140,
        y: 250,
        w: 460,
        h: 120,
        zIndex: maxZ + 1,
        text: isTh
          ? "• พิมพ์รายละเอียดประเด็นธุรกิจที่นี่\n• คลิกสองครั้งเพื่อแก้ไขข้อความโดยตรง"
          : "• Add business insight here\n• Double-click to edit text inline",
        fontSize: 18,
        fontWeight: "normal",
        color: isDarkSlide ? theme.coverText : theme.text,
        align: "left",
        lineHeight: 1.6,
      } as TextElement;
    } else if (kind === "rect") {
      newEl = {
        id: uid("shape"),
        type: "shape",
        shape: "roundRect",
        x: 220,
        y: 220,
        w: 320,
        h: 180,
        zIndex: maxZ + 1,
        fill: theme.surface,
        stroke: theme.primary,
        strokeWidth: 2,
        borderRadius: 16,
      } as ShapeElement;
    } else if (kind === "circle") {
      newEl = {
        id: uid("shape"),
        type: "shape",
        shape: "circle",
        x: 420,
        y: 220,
        w: 180,
        h: 180,
        zIndex: maxZ + 1,
        fill: theme.primary,
        opacity: 0.85,
      } as ShapeElement;
    } else if (kind === "kpi") {
      newEl = {
        id: uid("kpi"),
        type: "kpi",
        x: 200,
        y: 210,
        w: 280,
        h: 220,
        zIndex: maxZ + 1,
        label: isTh ? "ยอดขายรวม" : "Total Revenue",
        value: "฿24.8M",
        delta: "+18.5% QoQ",
        deltaPositive: true,
        subtext: isTh ? "เกินเป้าหมายไตรมาสนี้" : "Above quarterly target",
        accentColor: theme.primary,
        cardBg: theme.surface,
        textColor: theme.text,
        mutedColor: theme.textMuted,
        borderColor: theme.border,
      } as KpiElement;
    } else if (kind === "chart") {
      newEl = {
        id: uid("chart"),
        type: "chart",
        x: 160,
        y: 190,
        w: 620,
        h: 390,
        zIndex: maxZ + 1,
        chartType: "bar",
        title: isTh ? "กราฟยอดขายรายไตรมาส (ล้านบาท)" : "Quarterly Revenue (M)",
        seriesName: isTh ? "ยอดขาย" : "Revenue",
        unit: "M",
        data: [
          { label: "Q1", value: 18 },
          { label: "Q2", value: 24 },
          { label: "Q3", value: 31 },
          { label: "Q4", value: 42 },
        ],
        colors: theme.chartPalette,
        cardBg: theme.surface,
        textColor: theme.text,
        mutedColor: theme.textMuted,
        borderColor: theme.border,
      } as ChartElement;
    } else if (kind === "table") {
      newEl = {
        id: uid("table"),
        type: "table",
        x: 140,
        y: 220,
        w: 760,
        h: 280,
        zIndex: maxZ + 1,
        headers: isTh
          ? ["รายการ", "เป้าหมาย", "ผลจริง", "สถานะ"]
          : ["Item", "Target", "Actual", "Status"],
        rows: isTh
          ? [
              ["ยอดขาย B2B", "฿20M", "฿23.5M", "เกินเป้า"],
              ["ลูกค้าใหม่", "50 ราย", "58 ราย", "เกินเป้า"],
              ["ต้นทุนการตลาด", "฿2.5M", "฿2.1M", "ต่ำกว่างบ"],
            ]
          : [
              ["B2B Sales", "$2.0M", "$2.35M", "Ahead"],
              ["New Clients", "50", "58", "Ahead"],
              ["Marketing Spend", "$250K", "$210K", "Under Budget"],
            ],
        headerBg: theme.primary,
        headerColor: "#FFFFFF",
        rowBg: theme.surface,
        altRowBg: theme.surfaceAlt,
        textColor: theme.text,
        borderColor: theme.border,
        fontSize: 15,
      } as TableElement;
    } else {
      newEl = {
        id: uid("image"),
        type: "image",
        x: 240,
        y: 180,
        w: 440,
        h: 300,
        zIndex: maxZ + 1,
        src: imageSrc || "",
        alt: "Business Visual",
        fit: "cover",
        borderRadius: 14,
      } as ImageElement;
    }

    const slides = deck.slides.map((s) =>
      s.id === activeSlideId ? { ...s, elements: [...s.elements, newEl] } : s
    );
    const nextDeck = { ...deck, slides, updatedAt: new Date().toISOString() };
    persistDeck(nextDeck);
    set({
      deck: nextDeck,
      selectedElementId: newEl.id,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
    });
  },

  addIconElement: ({ iconName, color, bgColor, borderRadius }) => {
    const { deck, activeSlideId, past } = get();
    const activeSlide = deck.slides.find((s) => s.id === activeSlideId);
    if (!activeSlide) return;
    const maxZ = activeSlide.elements.reduce((m, e) => Math.max(m, e.zIndex), 1);
    const newEl: IconElement = {
      id: uid("icon"),
      type: "icon",
      x: 590,
      y: 310,
      w: 96,
      h: 96,
      zIndex: maxZ + 1,
      iconName,
      color,
      bgColor,
      borderRadius: borderRadius ?? 24,
    };
    const slides = deck.slides.map((s) =>
      s.id === activeSlideId ? { ...s, elements: [...s.elements, newEl] } : s
    );
    const nextDeck = { ...deck, slides, updatedAt: new Date().toISOString() };
    persistDeck(nextDeck);
    set({
      deck: nextDeck,
      selectedElementId: newEl.id,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
    });
  },

  addBackgroundImage: (imageSrc) => {
    const { deck, activeSlideId, past } = get();
    const activeSlide = deck.slides.find((s) => s.id === activeSlideId);
    if (!activeSlide) return;
    const minZ = activeSlide.elements.reduce((m, e) => Math.min(m, e.zIndex), 1);
    const bgEl: ImageElement = {
      id: uid("image"),
      type: "image",
      x: 0,
      y: 0,
      w: 1280,
      h: 720,
      zIndex: Math.max(0, minZ - 1),
      src: imageSrc,
      alt: "AI Slide Background",
      fit: "cover",
      borderRadius: 0,
      opacity: 0.35,
    };
    const slides = deck.slides.map((s) =>
      s.id === activeSlideId ? { ...s, elements: [bgEl, ...s.elements] } : s
    );
    const nextDeck = { ...deck, slides, updatedAt: new Date().toISOString() };
    persistDeck(nextDeck);
    set({
      deck: nextDeck,
      selectedElementId: bgEl.id,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
    });
  },

  updateElement: (elementId, patch, recordHistory = false) => {
    const { deck, activeSlideId, past } = get();
    const slides = deck.slides.map((s) => {
      if (s.id !== activeSlideId) return s;
      return {
        ...s,
        elements: s.elements.map((el) =>
          el.id === elementId ? ({ ...el, ...patch } as SlideElement) : el
        ),
      };
    });
    const nextDeck = { ...deck, slides, updatedAt: new Date().toISOString() };
    persistDeck(nextDeck);
    set({
      deck: nextDeck,
      past: recordHistory ? [...past.slice(-MAX_HISTORY + 1), deck] : past,
      future: recordHistory ? [] : get().future,
    });
  },

  commitHistorySnapshot: (snapshot) => {
    set({
      past: [...get().past.slice(-MAX_HISTORY + 1), snapshot],
      future: [],
    });
  },

  deleteElement: (elementId) => {
    const { deck, activeSlideId, past } = get();
    const slides = deck.slides.map((s) =>
      s.id === activeSlideId
        ? { ...s, elements: s.elements.filter((el) => el.id !== elementId) }
        : s
    );
    const nextDeck = { ...deck, slides, updatedAt: new Date().toISOString() };
    persistDeck(nextDeck);
    set({
      deck: nextDeck,
      selectedElementId: null,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
      toast: {
        id: Date.now(),
        message: "ลบองค์ประกอบบนสไลด์แล้ว",
        tone: "info",
        canUndo: true,
      },
    });
  },

  duplicateElement: (elementId) => {
    const { deck, activeSlideId, past } = get();
    const slide = deck.slides.find((s) => s.id === activeSlideId);
    const orig = slide?.elements.find((e) => e.id === elementId);
    if (!slide || !orig) return;
    const maxZ = slide.elements.reduce((m, e) => Math.max(m, e.zIndex), 1);
    const clone: SlideElement = {
      ...JSON.parse(JSON.stringify(orig)),
      id: uid(orig.type),
      x: Math.min(1180, orig.x + 28),
      y: Math.min(640, orig.y + 28),
      zIndex: maxZ + 1,
    };
    const slides = deck.slides.map((s) =>
      s.id === activeSlideId ? { ...s, elements: [...s.elements, clone] } : s
    );
    const nextDeck = { ...deck, slides, updatedAt: new Date().toISOString() };
    persistDeck(nextDeck);
    set({
      deck: nextDeck,
      selectedElementId: clone.id,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
    });
  },

  reorderElement: (elementId, dir) => {
    const { deck, activeSlideId, past } = get();
    const slide = deck.slides.find((s) => s.id === activeSlideId);
    if (!slide) return;
    const zs = slide.elements.map((e) => e.zIndex);
    const targetZ =
      dir === "front" ? Math.max(...zs, 1) + 1 : Math.max(0, Math.min(...zs, 1) - 1);
    const slides = deck.slides.map((s) =>
      s.id === activeSlideId
        ? {
            ...s,
            elements: s.elements.map((e) =>
              e.id === elementId ? { ...e, zIndex: targetZ } : e
            ),
          }
        : s
    );
    const nextDeck = { ...deck, slides, updatedAt: new Date().toISOString() };
    persistDeck(nextDeck);
    set({
      deck: nextDeck,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
    });
  },

  undo: () => {
    const { past, deck, future, activeSlideId } = get();
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    persistDeck(previous);
    const stillHasSlide = previous.slides.some((s) => s.id === activeSlideId);
    set({
      deck: previous,
      activeSlideId: stillHasSlide ? activeSlideId : previous.slides[0]?.id ?? "",
      selectedElementId: null,
      past: past.slice(0, -1),
      future: [deck, ...future.slice(0, MAX_HISTORY - 1)],
    });
  },

  redo: () => {
    const { past, deck, future, activeSlideId } = get();
    if (future.length === 0) return;
    const next = future[0];
    persistDeck(next);
    const stillHasSlide = next.slides.some((s) => s.id === activeSlideId);
    set({
      deck: next,
      activeSlideId: stillHasSlide ? activeSlideId : next.slides[0]?.id ?? "",
      selectedElementId: null,
      past: [...past, deck],
      future: future.slice(1),
    });
  },

  showToast: (t) => set({ toast: { ...t, id: Date.now() } }),
  clearToast: () => set({ toast: null }),

  updateAISettings: (patch) => {
    const next = { ...get().aiSettings, ...patch };
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
    }
    set({ aiSettings: next });
  },

  toggleSkill: (skillId) => {
    const next = get().skills.map((s) =>
      s.id === skillId ? { ...s, enabled: !s.enabled } : s
    );
    persistSkills(next);
    set({ skills: next });
  },

  addCustomSkill: (skillInput) => {
    const newSkill: BusinessSkill = {
      ...skillInput,
      id: uid("skill"),
      isBuiltIn: false,
    };
    const next = [newSkill, ...get().skills];
    persistSkills(next);
    set({ skills: next });
  },

  deleteSkill: (skillId) => {
    const next = get().skills.filter((s) => s.id !== skillId || s.isBuiltIn);
    persistSkills(next);
    set({ skills: next });
  },

  updateBrandKit: (patch) => {
    const nextBrand = { ...get().brandKit, ...patch };
    persistBrandKit(nextBrand);
    const nextDeck = {
      ...get().deck,
      brandKit: nextBrand,
      updatedAt: new Date().toISOString(),
    };
    persistDeck(nextDeck);
    set({ brandKit: nextBrand, deck: nextDeck });
  },

  applyBrandColorsToDeck: () => {
    const { deck, brandKit, past } = get();
    const theme = getThemeById(deck.themeId);
    const oldPrimary = theme.primary.toUpperCase();
    const oldAccent = theme.accent.toUpperCase();
    const newPrimary = brandKit.primaryColor;
    const newAccent = brandKit.accentColor;

    const swap = (c?: string): string | undefined => {
      if (!c) return c;
      const u = c.toUpperCase();
      if (u === oldPrimary) return newPrimary;
      if (u === oldAccent) return newAccent;
      return c;
    };

    const slides = deck.slides.map((s) => ({
      ...s,
      elements: s.elements.map((el) => {
        if (el.type === "shape") {
          return { ...el, fill: swap(el.fill) ?? el.fill, stroke: swap(el.stroke) };
        }
        if (el.type === "text") {
          return {
            ...el,
            color: swap(el.color) ?? el.color,
            backgroundColor: swap(el.backgroundColor),
            borderColor: swap(el.borderColor),
          };
        }
        if (el.type === "table") {
          return { ...el, headerBg: newPrimary };
        }
        if (el.type === "kpi") {
          return { ...el, accentColor: swap(el.accentColor) ?? newPrimary };
        }
        if (el.type === "chart") {
          return {
            ...el,
            colors: [newPrimary, newAccent, ...el.colors.slice(2)],
          };
        }
        return el;
      }),
    }));

    const nextDeck: PresentationDeck = {
      ...deck,
      brandKit: { ...brandKit, enabled: true },
      slides,
      updatedAt: new Date().toISOString(),
    };
    persistBrandKit(nextDeck.brandKit!);
    persistDeck(nextDeck);
    set({
      deck: nextDeck,
      brandKit: nextDeck.brandKit!,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
    });
  },

  runAutoFix: (issueIds) => {
    const { deck, past } = get();
    const fixed = autoFixDeckIssues(deck, issueIds);
    if (fixed === deck) return;
    persistDeck(fixed);
    set({
      deck: fixed,
      past: [...past.slice(-MAX_HISTORY + 1), deck],
      future: [],
    });
  },
}));
