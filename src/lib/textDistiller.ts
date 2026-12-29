export interface DocumentDigest {
  sourceName: string;
  sourceType: "pdf" | "docx" | "text" | "meeting";
  pageCount?: number;
  charCount: number;
  chunkCount: number;
  citation: string;
  sections: { heading: string; bullets: string[] }[];
  quantifiedFacts: string[];
  decisions: string[];
  risks: string[];
  actionItems: string[];
}

function splitIntoChunks(text: string, maxChunkSize = 3500): string[] {
  const chunks: string[] = [];
  let remaining = text.trim();
  while (remaining.length > 0) {
    if (remaining.length <= maxChunkSize) {
      chunks.push(remaining);
      break;
    }
    let cut = remaining.lastIndexOf("\n\n", maxChunkSize);
    if (cut < maxChunkSize * 0.5) cut = remaining.lastIndexOf("\n", maxChunkSize);
    if (cut < maxChunkSize * 0.5) cut = maxChunkSize;
    chunks.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trim();
  }
  return chunks;
}

function detectMeetingStyle(text: string): boolean {
  const hits = [
    /(ผู้เข้าร่วม|วาระการประชุม|มติที่ประชุม|บันทึกการประชุม|มอบหมายให้|กำหนดเสร็จ)/i,
    /(attendees|agenda|action items|meeting notes|minutes|next steps:|assigned to)/i,
    /^[\wก-๙]{2,20}:\s+.+/m,
  ].filter((re) => re.test(text)).length;
  return hits >= 2;
}

export function distillDocumentText(params: {
  sourceName: string;
  sourceType: "pdf" | "docx" | "text";
  rawText: string;
  pageCount?: number;
}): DocumentDigest {
  const { sourceName, rawText, pageCount } = params;
  const cleaned = rawText.replace(/\r\n/g, "\n").trim();
  const isMeeting = params.sourceType === "text" && detectMeetingStyle(cleaned);
  const chunks = splitIntoChunks(cleaned, 3500);

  const lines = cleaned
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 2);

  // Extract structured sections
  const sections: { heading: string; bullets: string[] }[] = [];
  let current: { heading: string; bullets: string[] } | null = null;

  for (const line of lines) {
    const isHeading =
      /^#{1,4}\s+/.test(line) ||
      /^(\d+\.|วาระที่|หัวข้อ|Section|Part)\s+/i.test(line) ||
      (line.length < 64 && line.endsWith(":"));

    if (isHeading) {
      if (current && current.bullets.length > 0) {
        sections.push(current);
      }
      current = {
        heading: line.replace(/^#{1,4}\s+/, "").replace(/:$/, "").trim(),
        bullets: [],
      };
    } else {
      if (!current) {
        current = { heading: "ประเด็นสำคัญหลัก", bullets: [] };
      }
      const norm = line.replace(/^[-*•▪●]\s*/, "").trim();
      if (norm.length >= 6 && current.bullets.length < 8) {
        current.bullets.push(norm.slice(0, 180));
      }
    }
  }
  if (current && current.bullets.length > 0) {
    sections.push(current);
  }

  // Extract quantified business facts (contains numbers + unit/percent/currency)
  const quantifiedFacts: string[] = [];
  const decisions: string[] = [];
  const risks: string[] = [];
  const actionItems: string[] = [];

  for (const line of lines) {
    const cleanLine = line.replace(/^[-*•▪●#]+\s*/, "").trim();
    if (cleanLine.length < 10 || cleanLine.length > 220) continue;

    if (
      quantifiedFacts.length < 10 &&
      /(\d+[\d,.]*\s*(%|ล้าน|พัน|บาท|ราย|วัน|เดือน|ปี|เท่า|M\b|K\b|B\b|\$|฿|USD|THB))/i.test(
        cleanLine
      )
    ) {
      quantifiedFacts.push(cleanLine);
    }

    if (
      decisions.length < 8 &&
      /(อนุมัติ|มติ|ตกลง|เห็นชอบ|สรุปว่า|เลือกใช้|decided|approved|agreed|confirmed)/i.test(
        cleanLine
      )
    ) {
      decisions.push(cleanLine);
    }

    if (
      risks.length < 8 &&
      /(ปัญหา|ความเสี่ยง|อุปสรรค|คอขวด|ล่าช้า|ลดลง|ขาดทุน|ท้าทาย|risk|blocker|challenge|issue|bottleneck|delay)/i.test(
        cleanLine
      )
    ) {
      risks.push(cleanLine);
    }

    if (
      actionItems.length < 8 &&
      /(ต้องทำ|มอบหมาย|รับผิดชอบ|ภายใน|แผนงาน|ดำเนินการ|ขั้นตอนถัดไป|ติดตาม|action|todo|owner|deadline|next step|follow up|by q[1-4])/i.test(
        cleanLine
      )
    ) {
      actionItems.push(cleanLine);
    }
  }

  const citation = pageCount
    ? `ที่มา: ${sourceName} (${pageCount} หน้า • ${cleaned.length.toLocaleString()} ตัวอักษร)`
    : `ที่มา: ${sourceName} (${cleaned.length.toLocaleString()} ตัวอักษร)`;

  return {
    sourceName,
    sourceType: isMeeting ? "meeting" : params.sourceType,
    pageCount,
    charCount: cleaned.length,
    chunkCount: chunks.length,
    citation,
    sections: sections.slice(0, 12),
    quantifiedFacts,
    decisions,
    risks,
    actionItems,
  };
}
