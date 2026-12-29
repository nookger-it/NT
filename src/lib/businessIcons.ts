export interface BusinessIconDef {
  id: string;
  label: string;
  category: "strategy" | "finance" | "people" | "tech";
  paths: string[]; // SVG path / shape fragments in 0 0 24 24 stroke-based viewBox
}

export const BUSINESS_ICONS: BusinessIconDef[] = [
  // Strategy & Goals
  {
    id: "target",
    label: "เป้าหมาย (Target)",
    category: "strategy",
    paths: [
      '<circle cx="12" cy="12" r="10"/>',
      '<circle cx="12" cy="12" r="6"/>',
      '<circle cx="12" cy="12" r="2"/>',
    ],
  },
  {
    id: "rocket",
    label: "เติบโตเร็ว (Rocket)",
    category: "strategy",
    paths: [
      '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/>',
      '<path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>',
      '<path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/>',
      '<path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    ],
  },
  {
    id: "trophy",
    label: "ความสำเร็จ (Trophy)",
    category: "strategy",
    paths: [
      '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/>',
      '<path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>',
      '<path d="M4 22h16"/>',
      '<path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>',
      '<path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>',
      '<path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    ],
  },
  {
    id: "lightbulb",
    label: "ไอเดีย/นวัตกรรม",
    category: "strategy",
    paths: [
      '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/>',
      '<path d="M9 18h6"/>',
      '<path d="M10 22h4"/>',
    ],
  },
  {
    id: "compass",
    label: "ทิศทาง/กลยุทธ์",
    category: "strategy",
    paths: [
      '<circle cx="12" cy="12" r="10"/>',
      '<polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    ],
  },
  {
    id: "flag",
    label: "หมุดหมาย (Milestone)",
    category: "strategy",
    paths: [
      '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>',
      '<line x1="4" x2="4" y1="22" y2="15"/>',
    ],
  },
  {
    id: "crown",
    label: "ผู้นำตลาด (Leader)",
    category: "strategy",
    paths: [
      '<path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/>',
    ],
  },
  {
    id: "award",
    label: "มาตรฐาน/รางวัล",
    category: "strategy",
    paths: [
      '<circle cx="12" cy="8" r="6"/>',
      '<path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    ],
  },
  {
    id: "check-circle",
    label: "สำเร็จ/ผ่านเกณฑ์",
    category: "strategy",
    paths: [
      '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>',
      '<path d="m9 11 3 3L22 4"/>',
    ],
  },

  // Finance & Data
  {
    id: "trending-up",
    label: "กราฟเติบโต",
    category: "finance",
    paths: [
      '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/>',
      '<polyline points="16 7 22 7 22 13"/>',
    ],
  },
  {
    id: "bar-chart",
    label: "แผนภูมิแท่ง",
    category: "finance",
    paths: [
      '<line x1="12" x2="12" y1="20" y2="10"/>',
      '<line x1="18" x2="18" y1="20" y2="4"/>',
      '<line x1="6" x2="6" y1="20" y2="16"/>',
    ],
  },
  {
    id: "pie-chart",
    label: "สัดส่วนตลาด",
    category: "finance",
    paths: [
      '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/>',
      '<path d="M22 12A10 10 0 0 0 12 2v10z"/>',
    ],
  },
  {
    id: "dollar",
    label: "รายได้/การเงิน",
    category: "finance",
    paths: [
      '<line x1="12" x2="12" y1="2" y2="22"/>',
      '<path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    ],
  },
  {
    id: "wallet",
    label: "งบประมาณ/กระแสเงินสด",
    category: "finance",
    paths: [
      '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/>',
      '<path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    ],
  },
  {
    id: "briefcase",
    label: "ธุรกิจ/โครงการ",
    category: "finance",
    paths: [
      '<rect width="20" height="14" x="2" y="7" rx="2" ry="2"/>',
      '<path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    ],
  },
  {
    id: "building",
    label: "องค์กร/สำนักงาน",
    category: "finance",
    paths: [
      '<rect width="16" height="20" x="4" y="2" rx="2" ry="2"/>',
      '<path d="M9 22v-4h6v4"/>',
      '<path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/>',
      '<path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/>',
      '<path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>',
    ],
  },
  {
    id: "landmark",
    label: "ธนาคาร/สถาบัน",
    category: "finance",
    paths: [
      '<line x1="3" x2="21" y1="22" y2="22"/>',
      '<line x1="6" x2="6" y1="18" y2="11"/>',
      '<line x1="10" x2="10" y1="18" y2="11"/>',
      '<line x1="14" x2="14" y1="18" y2="11"/>',
      '<line x1="18" x2="18" y1="18" y2="11"/>',
      '<polygon points="12 2 20 7 4 7"/>',
    ],
  },
  {
    id: "scale",
    label: "สมดุล/กฎหมาย/ESG",
    category: "finance",
    paths: [
      '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>',
      '<path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>',
      '<path d="M7 21h10"/><path d="M12 3v18"/>',
      '<path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    ],
  },

  // People & Sales
  {
    id: "users",
    label: "ทีมงาน/ลูกค้า",
    category: "people",
    paths: [
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>',
      '<circle cx="9" cy="7" r="4"/>',
      '<path d="M22 21v-2a4 4 0 0 0-3-3.87"/>',
      '<path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    ],
  },
  {
    id: "user-check",
    label: "ลูกค้ายืนยัน/HR",
    category: "people",
    paths: [
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>',
      '<circle cx="9" cy="7" r="4"/>',
      '<polyline points="16 11 18 13 22 9"/>',
    ],
  },
  {
    id: "handshake",
    label: "พันธมิตร/ปิดดีล",
    category: "people",
    paths: [
      '<path d="m11 17 2 2a1 1 0 1 0 3-3"/>',
      '<path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/>',
      '<path d="m21 3 1 11h-2"/>',
      '<path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/>',
      '<path d="M3 4h8"/>',
    ],
  },
  {
    id: "megaphone",
    label: "การตลาด/แคมเปญ",
    category: "people",
    paths: [
      '<path d="m3 11 18-5v12L3 14v-3z"/>',
      '<path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    ],
  },
  {
    id: "shopping-bag",
    label: "ค้าปลีก/E-Commerce",
    category: "people",
    paths: [
      '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/>',
      '<path d="M3 6h18"/>',
      '<path d="M16 10a4 4 0 0 1-8 0"/>',
    ],
  },
  {
    id: "globe",
    label: "ตลาดโลก/ภูมิภาค",
    category: "people",
    paths: [
      '<circle cx="12" cy="12" r="10"/>',
      '<path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/>',
      '<path d="M2 12h20"/>',
    ],
  },
  {
    id: "message",
    label: "สื่อสาร/เสียงลูกค้า",
    category: "people",
    paths: [
      '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    ],
  },
  {
    id: "star",
    label: "คะแนน NPS/คุณภาพ",
    category: "people",
    paths: [
      '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    ],
  },
  {
    id: "sparkles",
    label: "AI / พรีเมียม",
    category: "people",
    paths: [
      '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>',
    ],
  },

  // Tech & Operations
  {
    id: "cpu",
    label: "เทคโนโลยี/AI Core",
    category: "tech",
    paths: [
      '<rect width="16" height="16" x="4" y="4" rx="2"/>',
      '<rect width="6" height="6" x="9" y="9" rx="1"/>',
      '<path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/>',
      '<path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/>',
      '<path d="M9 2v2"/><path d="M9 20v2"/>',
    ],
  },
  {
    id: "cloud",
    label: "Cloud / SaaS",
    category: "tech",
    paths: [
      '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    ],
  },
  {
    id: "shield-check",
    label: "ความปลอดภัย/PDPA",
    category: "tech",
    paths: [
      '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
      '<path d="m9 12 2 2 4-4"/>',
    ],
  },
  {
    id: "zap",
    label: "รวดเร็ว/Automation",
    category: "tech",
    paths: [
      '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    ],
  },
  {
    id: "layers",
    label: "โครงสร้าง/Platform",
    category: "tech",
    paths: [
      '<polygon points="12 2 2 7 12 12 22 7 12 2"/>',
      '<polyline points="2 17 12 22 22 17"/>',
      '<polyline points="2 12 12 17 22 12"/>',
    ],
  },
  {
    id: "truck",
    label: "โลจิสติกส์/Supply Chain",
    category: "tech",
    paths: [
      '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/>',
      '<path d="M15 18H9"/>',
      '<path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/>',
      '<circle cx="17" cy="18" r="2"/>',
      '<circle cx="7" cy="18" r="2"/>',
    ],
  },
  {
    id: "settings",
    label: "กระบวนการ/ปฏิบัติการ",
    category: "tech",
    paths: [
      '<circle cx="12" cy="12" r="3"/>',
      '<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    ],
  },
  {
    id: "clock",
    label: "เวลา/SLA/ความเร็ว",
    category: "tech",
    paths: [
      '<circle cx="12" cy="12" r="10"/>',
      '<polyline points="12 6 12 12 16 14"/>',
    ],
  },
  {
    id: "leaf",
    label: "ความยั่งยืน/ESG",
    category: "tech",
    paths: [
      '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>',
      '<path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
    ],
  },
];

export function getBusinessIcon(iconName: string): BusinessIconDef {
  return (
    BUSINESS_ICONS.find((i) => i.id === iconName) ?? BUSINESS_ICONS[0]
  );
}

export function buildIconSvgMarkup(params: {
  iconName: string;
  color: string;
  bgColor?: string;
  borderRadius?: number;
  size?: number;
}): string {
  const def = getBusinessIcon(params.iconName);
  const size = params.size ?? 256;
  const rx = params.borderRadius
    ? Math.min(size / 2, Math.round((params.borderRadius / 100) * size))
    : Math.round(size * 0.22);

  const bgRect = params.bgColor
    ? `<rect x="0" y="0" width="${size}" height="${size}" rx="${rx}" fill="${params.bgColor}"/>`
    : "";

  const pad = params.bgColor ? size * 0.22 : size * 0.08;
  const innerSize = size - pad * 2;
  const scale = innerSize / 24;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${bgRect}<g transform="translate(${pad},${pad}) scale(${scale})" fill="none" stroke="${params.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${def.paths.join("")}</g></svg>`;
}
