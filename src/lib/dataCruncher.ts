import { ChartDataPoint } from "@/types/presentation";

export interface MetricSummary {
  column: string;
  sum: number;
  avg: number;
  min: number;
  max: number;
  count: number;
  growthPct: number | null;
  formattedSum: string;
  formattedAvg: string;
}

export interface PivotRow {
  label: string;
  value: number;
  sharePct: number;
  rowCount: number;
}

export interface SheetDigest {
  sourceName: string;
  sheetName: string;
  citation: string;
  totalRows: number;
  headers: string[];
  timeColumn: string | null;
  categoryColumn: string | null;
  metricColumns: string[];
  metrics: MetricSummary[];
  timeSeries: {
    column: string;
    metricName: string;
    points: ChartDataPoint[];
    growthPct: number | null;
    recommendedChart: "line" | "bar";
  } | null;
  categoryPivot: {
    column: string;
    metricName: string;
    topItems: PivotRow[];
    bottomItems: PivotRow[];
    paretoTop20PctShare: number;
    recommendedChart: "bar" | "donut";
  } | null;
  previewHeaders: string[];
  previewRows: string[][];
}

function parseNumeric(raw: unknown): number | null {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim();
  if (!s || s === "-" || s === "N/A") return null;
  const cleaned = s.replace(/[฿$€£,\s%]/g, "");
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function formatCompactNumber(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 10_000) return `${sign}${(abs / 1_000).toFixed(1)}K`;
  if (Number.isInteger(val)) return val.toLocaleString();
  return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function looksLikeTimeHeader(name: string): boolean {
  return /(date|month|quarter|year|week|period|time|วัน|เดือน|ไตรมาส|ปี|งวด|สัปดาห์|q[1-4])/i.test(
    name
  );
}

function looksLikeTimeValue(val: string): boolean {
  return (
    /^Q[1-4]\b/i.test(val) ||
    /^\d{4}[-/]\d{1,2}/.test(val) ||
    /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test(val) ||
    /^(ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.|มกรา|กุมภา|มีนา|เมษา|พฤษภา|มิถุนา|กรกฎา|สิงหา|กันยา|ตุลา|พฤศจิกา|ธันวา)/i.test(
      val
    ) ||
    /^20\d{2}$/.test(val) ||
    /^25\d{2}$/.test(val)
  );
}

function looksLikeIdHeader(name: string): boolean {
  return /^(id|no\.?|#|code|sku|รหัส|ลำดับ)$/i.test(name.trim());
}

export function crunchTabularData(params: {
  sourceName: string;
  sheetName: string;
  rawRows: unknown[][];
}): SheetDigest | null {
  const { sourceName, sheetName, rawRows } = params;
  const nonEmpty = rawRows.filter(
    (r) => Array.isArray(r) && r.some((cell) => String(cell ?? "").trim() !== "")
  );
  if (nonEmpty.length < 2) return null;

  const headers = nonEmpty[0].map((h, i) => {
    const t = String(h ?? "").trim();
    return t || `Column ${i + 1}`;
  });
  const dataRows = nonEmpty.slice(1);
  const totalRows = dataRows.length;

  const metricIndices: number[] = [];
  const textIndices: number[] = [];
  let timeIndex: number | null = null;

  headers.forEach((h, colIdx) => {
    if (looksLikeIdHeader(h)) return;
    const sample = dataRows.slice(0, 200);
    const nonBlank = sample.filter((r) => String(r[colIdx] ?? "").trim() !== "");
    if (nonBlank.length === 0) return;

    const timeHits = nonBlank.filter((r) =>
      looksLikeTimeValue(String(r[colIdx] ?? "").trim())
    ).length;

    if (
      timeIndex === null &&
      (looksLikeTimeHeader(h) || timeHits / nonBlank.length >= 0.7)
    ) {
      timeIndex = colIdx;
      return;
    }

    const numHits = nonBlank.filter((r) => parseNumeric(r[colIdx]) !== null).length;
    if (numHits / nonBlank.length >= 0.7) {
      metricIndices.push(colIdx);
    } else {
      textIndices.push(colIdx);
    }
  });

  // Choose best category column (prefers 2..30 unique values for meaningful grouping)
  let categoryIndex: number | null = null;
  let bestCatScore = -1;
  for (const idx of textIndices) {
    const uniq = new Set(
      dataRows
        .map((r) => String(r[idx] ?? "").trim())
        .filter(Boolean)
    );
    if (uniq.size >= 2 && uniq.size <= 50) {
      // Sweet spot: 3 to 15 categories
      const score = uniq.size <= 15 ? 100 - Math.abs(uniq.size - 6) : 50 - uniq.size / 2;
      if (score > bestCatScore) {
        bestCatScore = score;
        categoryIndex = idx;
      }
    }
  }
  if (categoryIndex === null && textIndices.length > 0) {
    categoryIndex = textIndices[0];
  }

  // Deterministic summary stats for every numeric metric
  const metrics: MetricSummary[] = metricIndices.slice(0, 6).map((colIdx) => {
    const vals: number[] = [];
    for (const r of dataRows) {
      const n = parseNumeric(r[colIdx]);
      if (n !== null) vals.push(n);
    }
    const sum = vals.reduce((a, b) => a + b, 0);
    const avg = vals.length ? sum / vals.length : 0;
    const min = vals.length ? Math.min(...vals) : 0;
    const max = vals.length ? Math.max(...vals) : 0;
    const first = vals[0] ?? 0;
    const last = vals[vals.length - 1] ?? 0;
    const growthPct =
      vals.length >= 2 && first !== 0
        ? Number((((last - first) / Math.abs(first)) * 100).toFixed(1))
        : null;

    return {
      column: headers[colIdx],
      sum: Number(sum.toFixed(2)),
      avg: Number(avg.toFixed(2)),
      min: Number(min.toFixed(2)),
      max: Number(max.toFixed(2)),
      count: vals.length,
      growthPct,
      formattedSum: formatCompactNumber(sum),
      formattedAvg: formatCompactNumber(avg),
    };
  });

  const primaryMetricIdx = metricIndices[0] ?? null;

  // Group By Time Series
  let timeSeries: SheetDigest["timeSeries"] = null;
  if (timeIndex !== null && primaryMetricIdx !== null) {
    const grouped = new Map<string, number>();
    for (const r of dataRows) {
      const key = String(r[timeIndex] ?? "").trim();
      const val = parseNumeric(r[primaryMetricIdx]);
      if (!key || val === null) continue;
      grouped.set(key, (grouped.get(key) ?? 0) + val);
    }
    const entries = Array.from(grouped.entries()).slice(0, 12);
    if (entries.length >= 2) {
      const firstVal = entries[0][1];
      const lastVal = entries[entries.length - 1][1];
      const growthPct =
        firstVal !== 0
          ? Number((((lastVal - firstVal) / Math.abs(firstVal)) * 100).toFixed(1))
          : null;
      timeSeries = {
        column: headers[timeIndex],
        metricName: headers[primaryMetricIdx],
        points: entries.map(([label, val]) => ({
          label: label.slice(0, 16),
          value: Number(val.toFixed(2)),
        })),
        growthPct,
        recommendedChart: entries.length >= 5 ? "line" : "bar",
      };
    }
  }

  // Group By Category Pivot (Top 5, Bottom 3, Pareto 80/20)
  let categoryPivot: SheetDigest["categoryPivot"] = null;
  if (categoryIndex !== null && primaryMetricIdx !== null) {
    const grouped = new Map<string, { sum: number; count: number }>();
    for (const r of dataRows) {
      const key = String(r[categoryIndex] ?? "").trim();
      const val = parseNumeric(r[primaryMetricIdx]);
      if (!key || val === null) continue;
      const prev = grouped.get(key) ?? { sum: 0, count: 0 };
      grouped.set(key, { sum: prev.sum + val, count: prev.count + 1 });
    }
    const totalSum = Array.from(grouped.values()).reduce(
      (s, x) => s + Math.max(0, x.sum),
      0
    );
    const sorted: PivotRow[] = Array.from(grouped.entries())
      .map(([label, stats]) => ({
        label: label.slice(0, 22),
        value: Number(stats.sum.toFixed(2)),
        sharePct:
          totalSum > 0
            ? Number(((Math.max(0, stats.sum) / totalSum) * 100).toFixed(1))
            : 0,
        rowCount: stats.count,
      }))
      .sort((a, b) => b.value - a.value);

    if (sorted.length >= 2) {
      const top20Count = Math.max(1, Math.ceil(sorted.length * 0.2));
      const paretoShare = Number(
        sorted
          .slice(0, top20Count)
          .reduce((s, r) => s + r.sharePct, 0)
          .toFixed(1)
      );
      categoryPivot = {
        column: headers[categoryIndex],
        metricName: headers[primaryMetricIdx],
        topItems: sorted.slice(0, 6),
        bottomItems: sorted.slice(-3).reverse(),
        paretoTop20PctShare: paretoShare,
        recommendedChart: sorted.length <= 5 ? "donut" : "bar",
      };
    }
  }

  // Build crisp executive preview table (prefers aggregated pivot if huge dataset!)
  let previewHeaders: string[];
  let previewRows: string[][];
  if (totalRows > 10 && categoryPivot) {
    previewHeaders = [
      categoryPivot.column,
      `${categoryPivot.metricName} (รวม)`,
      "สัดส่วน (%)",
      "จำนวนรายการ",
    ];
    previewRows = categoryPivot.topItems.map((it) => [
      it.label,
      formatCompactNumber(it.value),
      `${it.sharePct}%`,
      it.rowCount.toLocaleString(),
    ]);
  } else {
    previewHeaders = headers.slice(0, 5);
    previewRows = dataRows.slice(0, 7).map((r) =>
      previewHeaders.map((_, idx) => {
        const raw = r[idx];
        const num = parseNumeric(raw);
        if (num !== null && metricIndices.includes(idx)) {
          return formatCompactNumber(num);
        }
        return String(raw ?? "-").slice(0, 34);
      })
    );
  }

  const citation = `ที่มา: ${sourceName}${
    sheetName && sheetName !== "CSV" ? ` (Sheet: ${sheetName})` : ""
  } • ${totalRows.toLocaleString()} แถว`;

  return {
    sourceName,
    sheetName,
    citation,
    totalRows,
    headers,
    timeColumn: timeIndex !== null ? headers[timeIndex] : null,
    categoryColumn: categoryIndex !== null ? headers[categoryIndex] : null,
    metricColumns: metricIndices.map((i) => headers[i]),
    metrics,
    timeSeries,
    categoryPivot,
    previewHeaders,
    previewRows,
  };
}
