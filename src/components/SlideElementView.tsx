"use client";

import React from "react";
import { ChartElement, SlideElement } from "@/types/presentation";
import { getBusinessIcon } from "@/lib/businessIcons";
import { getFontOption } from "@/lib/fonts";
import { Image as ImageIcon, TrendingDown, TrendingUp } from "lucide-react";

interface SlideElementViewProps {
  element: SlideElement;
  isEditing?: boolean;
  onTextChange?: (nextText: string) => void;
  onFinishEditing?: () => void;
}

const weightMap: Record<string, number> = {
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
};

function ChartRenderer({ el }: { el: ChartElement }) {
  const data = el.data.length
    ? el.data
    : [{ label: "Q1", value: 10 }];
  const maxVal = Math.max(...data.map((d) => Math.max(0, d.value)), 1);
  const unit = el.unit || "";

  if (el.chartType === "donut") {
    const total = Math.max(
      data.reduce((s, d) => s + Math.max(0, d.value), 0),
      1
    );
    const radius = 84;
    const strokeW = 34;
    const circ = 2 * Math.PI * radius;
    let cumulative = 0;

    return (
      <div className="flex h-full w-full items-center gap-6 px-4 pb-3 pt-2">
        <div className="relative flex flex-1 items-center justify-center">
          <svg viewBox="0 0 240 240" className="h-[220px] w-[220px] -rotate-90">
            {data.map((pt, i) => {
              const frac = Math.max(0, pt.value) / total;
              const dash = frac * circ;
              const offset = -cumulative * circ;
              cumulative += frac;
              return (
                <circle
                  key={`${pt.label}-${i}`}
                  cx="120"
                  cy="120"
                  r={radius}
                  fill="none"
                  stroke={el.colors[i % el.colors.length]}
                  strokeWidth={strokeW}
                  strokeDasharray={`${dash} ${circ}`}
                  strokeDashoffset={offset}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              className="text-2xl font-extrabold"
              style={{ color: el.textColor }}
            >
              {total}
              {unit}
            </span>
            <span className="text-xs font-medium" style={{ color: el.mutedColor }}>
              {el.seriesName || "Total"}
            </span>
          </div>
        </div>
        <div className="flex w-[44%] flex-col gap-2.5 pr-2">
          {data.map((pt, i) => {
            const pct = Math.round((Math.max(0, pt.value) / total) * 100);
            return (
              <div
                key={`${pt.label}-${i}`}
                className="flex items-center justify-between gap-2 text-sm"
              >
                <div className="flex items-center gap-2 truncate">
                  <span
                    className="inline-block h-3 w-3 shrink-0 rounded-sm"
                    style={{ background: el.colors[i % el.colors.length] }}
                  />
                  <span className="truncate font-medium" style={{ color: el.textColor }}>
                    {pt.label}
                  </span>
                </div>
                <span className="shrink-0 font-bold" style={{ color: el.mutedColor }}>
                  {pt.value}
                  {unit} ({pct}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (el.chartType === "line") {
    const svgW = 560;
    const svgH = 270;
    const padL = 44;
    const padR = 24;
    const padT = 28;
    const padB = 38;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;

    const coords = data.map((d, i) => {
      const x =
        data.length === 1
          ? padL + plotW / 2
          : padL + (i / (data.length - 1)) * plotW;
      const y = padT + plotH - (Math.max(0, d.value) / (maxVal * 1.15)) * plotH;
      return { x, y, ...d };
    });

    const polyPoints = coords.map((c) => `${c.x},${c.y}`).join(" ");
    const areaPoints = `${coords[0].x},${padT + plotH} ${polyPoints} ${
      coords[coords.length - 1].x
    },${padT + plotH}`;
    const lineColor = el.colors[0] || "#1E3A8A";

    return (
      <div className="flex h-full w-full items-center justify-center px-3 pb-2">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="h-full w-full">
          {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
            const y = padT + plotH * (1 - t);
            const labelVal = Math.round(maxVal * 1.15 * t);
            return (
              <g key={idx}>
                <line
                  x1={padL}
                  y1={y}
                  x2={svgW - padR}
                  y2={y}
                  stroke={el.borderColor}
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill={el.mutedColor}
                >
                  {labelVal}
                </text>
              </g>
            );
          })}
          <polygon points={areaPoints} fill={lineColor} opacity="0.12" />
          <polyline
            fill="none"
            stroke={lineColor}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyPoints}
          />
          {coords.map((c, i) => (
            <g key={i}>
              <circle
                cx={c.x}
                cy={c.y}
                r="6"
                fill="#FFFFFF"
                stroke={lineColor}
                strokeWidth="3"
              />
              <text
                x={c.x}
                y={c.y - 12}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill={el.textColor}
              >
                {c.value}
                {unit}
              </text>
              <text
                x={c.x}
                y={svgH - 12}
                textAnchor="middle"
                fontSize="12"
                fontWeight="600"
                fill={el.mutedColor}
              >
                {c.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  }

  // Bar Chart (default)
  const svgW = 560;
  const svgH = 270;
  const padL = 44;
  const padR = 20;
  const padT = 28;
  const padB = 38;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const slotW = plotW / data.length;
  const barW = Math.min(72, slotW * 0.56);

  return (
    <div className="flex h-full w-full items-center justify-center px-3 pb-2">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="h-full w-full">
        {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
          const y = padT + plotH * (1 - t);
          const labelVal = Math.round(maxVal * 1.15 * t);
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={svgW - padR}
                y2={y}
                stroke={el.borderColor}
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill={el.mutedColor}
              >
                {labelVal}
              </text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const h = (Math.max(0, d.value) / (maxVal * 1.15)) * plotH;
          const x = padL + i * slotW + (slotW - barW) / 2;
          const y = padT + plotH - h;
          const color = el.colors[i % el.colors.length] || "#1E3A8A";
          return (
            <g key={i}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(4, h)}
                rx="6"
                fill={color}
              />
              <text
                x={x + barW / 2}
                y={y - 8}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill={el.textColor}
              >
                {d.value}
                {unit}
              </text>
              <text
                x={x + barW / 2}
                y={svgH - 12}
                textAnchor="middle"
                fontSize="12"
                fontWeight="600"
                fill={el.mutedColor}
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export const SlideElementView: React.FC<SlideElementViewProps> = ({
  element,
  isEditing,
  onTextChange,
  onFinishEditing,
}) => {
  if (element.type === "shape") {
    if (element.shape === "chevron") {
      return (
        <div
          className="h-full w-full"
          style={{
            background: element.fill,
            opacity: element.opacity ?? 1,
            clipPath:
              "polygon(0% 0%, 82% 0%, 100% 50%, 82% 100%, 0% 100%, 18% 50%)",
          }}
        />
      );
    }

    const radius =
      element.shape === "circle"
        ? "9999px"
        : element.shape === "roundRect"
          ? `${element.borderRadius ?? 14}px`
          : "0px";

    return (
      <div
        className="h-full w-full"
        style={{
          backgroundColor: element.fill,
          opacity: element.opacity ?? 1,
          borderRadius: radius,
          border: element.stroke
            ? `${element.strokeWidth ?? 1.5}px solid ${element.stroke}`
            : undefined,
        }}
      />
    );
  }

  if (element.type === "text") {
    const justifyMap = {
      top: "flex-start",
      middle: "center",
      bottom: "flex-end",
    };

    const commonStyle: React.CSSProperties = {
      fontSize: `${element.fontSize}px`,
      fontWeight: weightMap[element.fontWeight] ?? 400,
      fontFamily: element.fontFamily
        ? getFontOption(element.fontFamily).cssFamily
        : undefined,
      color: element.color,
      textAlign: element.align,
      lineHeight: element.lineHeight ?? 1.35,
      letterSpacing: element.letterSpacing ? `${element.letterSpacing}px` : undefined,
      backgroundColor: element.backgroundColor || "transparent",
      border: element.borderColor ? `1.5px solid ${element.borderColor}` : undefined,
      borderRadius: element.borderRadius ? `${element.borderRadius}px` : undefined,
      padding: element.padding ? `${element.padding}px` : "2px 4px",
      opacity: element.opacity ?? 1,
    };

    if (isEditing) {
      return (
        <textarea
          autoFocus
          value={element.text}
          onChange={(e) => onTextChange?.(e.target.value)}
          onBlur={onFinishEditing}
          onMouseDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              onFinishEditing?.();
            }
          }}
          className="h-full w-full resize-none outline-none ring-2 ring-blue-500"
          style={{
            ...commonStyle,
            backgroundColor: element.backgroundColor || "rgba(37, 99, 235, 0.06)",
          }}
        />
      );
    }

    return (
      <div
        className="flex h-full w-full flex-col overflow-hidden whitespace-pre-wrap break-words"
        style={{
          ...commonStyle,
          justifyContent: justifyMap[element.valign ?? "top"],
        }}
      >
        {element.text}
      </div>
    );
  }

  if (element.type === "kpi") {
    const isPos = element.deltaPositive !== false;
    return (
      <div
        className="flex h-full w-full flex-col justify-between p-5"
        style={{
          backgroundColor: element.cardBg,
          border: `1.5px solid ${element.borderColor}`,
          borderRadius: "16px",
          opacity: element.opacity ?? 1,
        }}
      >
        <div>
          <div
            className="mb-3 h-1.5 w-12 rounded-full"
            style={{ backgroundColor: element.accentColor }}
          />
          <div
            className="text-sm font-semibold leading-snug"
            style={{ color: element.mutedColor }}
          >
            {element.label}
          </div>
        </div>

        <div
          className="my-1 text-4xl font-extrabold tracking-tight"
          style={{ color: element.textColor }}
        >
          {element.value}
        </div>

        <div className="space-y-1">
          <div
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold"
            style={{
              backgroundColor: isPos
                ? "rgba(16, 185, 129, 0.14)"
                : "rgba(239, 68, 68, 0.14)",
              color: isPos ? "#059669" : "#DC2626",
            }}
          >
            {isPos ? (
              <TrendingUp className="h-3.5 w-3.5" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5" />
            )}
            <span>{element.delta}</span>
          </div>
          {element.subtext && (
            <div
              className="truncate text-xs font-medium"
              style={{ color: element.mutedColor }}
            >
              {element.subtext}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (element.type === "chart") {
    return (
      <div
        className="flex h-full w-full flex-col overflow-hidden p-5"
        style={{
          backgroundColor: element.cardBg,
          border: `1.5px solid ${element.borderColor}`,
          borderRadius: "16px",
          opacity: element.opacity ?? 1,
        }}
      >
        <div className="mb-2 flex items-center justify-between">
          <div
            className="text-lg font-bold"
            style={{ color: element.textColor }}
          >
            {element.title}
          </div>
          <span
            className="rounded-md px-2 py-0.5 text-xs font-semibold uppercase"
            style={{
              backgroundColor: element.borderColor,
              color: element.mutedColor,
            }}
          >
            {element.chartType}
          </span>
        </div>
        <div className="min-h-0 flex-1">
          <ChartRenderer el={element} />
        </div>
      </div>
    );
  }

  if (element.type === "table") {
    return (
      <div
        className="h-full w-full overflow-hidden rounded-xl"
        style={{
          border: `1.5px solid ${element.borderColor}`,
          opacity: element.opacity ?? 1,
        }}
      >
        <table
          className="h-full w-full border-collapse text-left"
          style={{ fontSize: `${element.fontSize ?? 15}px` }}
        >
          <thead>
            <tr style={{ backgroundColor: element.headerBg, color: element.headerColor }}>
              {element.headers.map((h, i) => (
                <th
                  key={i}
                  className="px-4 py-3 font-bold"
                  style={{ borderBottom: `1px solid ${element.borderColor}` }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {element.rows.map((row, rIdx) => (
              <tr
                key={rIdx}
                style={{
                  backgroundColor:
                    rIdx % 2 === 1 ? element.altRowBg : element.rowBg,
                  color: element.textColor,
                }}
              >
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`px-4 py-2.5 ${
                      cIdx === 0 || rIdx === element.rows.length - 1
                        ? "font-semibold"
                        : "font-normal"
                    }`}
                    style={{ borderTop: `1px solid ${element.borderColor}` }}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (element.type === "image") {
    return (
      <div
        className="flex h-full w-full items-center justify-center overflow-hidden bg-slate-100"
        style={{
          borderRadius: `${element.borderRadius ?? 12}px`,
          opacity: element.opacity ?? 1,
        }}
      >
        {element.src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={element.src}
            alt={element.alt || "Slide visual"}
            draggable={false}
            className="h-full w-full select-none"
            style={{ objectFit: element.fit }}
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-slate-400">
            <ImageIcon className="h-10 w-10" />
            <span className="text-xs font-medium">อัปโหลดรูปหรือวาง URL ที่แถบขวา</span>
          </div>
        )}
      </div>
    );
  }

  if (element.type === "icon") {
    const def = getBusinessIcon(element.iconName);
    const padPct = element.bgColor ? "22%" : "8%";
    return (
      <div
        className="flex h-full w-full items-center justify-center"
        style={{
          backgroundColor: element.bgColor || "transparent",
          borderRadius: element.borderRadius ? `${element.borderRadius}%` : "22%",
          padding: padPct,
          opacity: element.opacity ?? 1,
        }}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-full w-full"
          fill="none"
          stroke={element.color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          dangerouslySetInnerHTML={{ __html: def.paths.join("") }}
        />
      </div>
    );
  }

  return null;
};
