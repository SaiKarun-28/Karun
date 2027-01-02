"use client";

import React from "react";

/**
 * Abstract editorial data-art graphic inspired by topographic contour fields
 * and magazine print composition: a bold burnt-orange block paired with
 * mathematically generated flowing manifold lines and fine registration marks.
 * Pure vector SVG for zero network latency and sharp rendering at any DPI.
 */
function buildContourPaths(): Array<{ d: string; opacity: number; width: number }> {
  const paths: Array<{ d: string; opacity: number; width: number }> = [];
  const lineCount = 46;
  const xStart = 20;
  const xEnd = 380;
  const steps = 44;

  for (let i = 0; i < lineCount; i++) {
    const t = i / (lineCount - 1);
    const baseY = 128 + t * 336;
    const pts: Array<[number, number]> = [];

    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const x = xStart + u * (xEnd - xStart);

      // Sculpted dual-ridge Gaussian-modulated manifold surface
      const ridge1 = Math.exp(-Math.pow((u - 0.34) / 0.24, 2)) * Math.exp(-Math.pow((t - 0.38) / 0.34, 2));
      const ridge2 = Math.exp(-Math.pow((u - 0.72) / 0.22, 2)) * Math.exp(-Math.pow((t - 0.62) / 0.30, 2));
      const valley = Math.exp(-Math.pow((u - 0.56) / 0.16, 2)) * Math.exp(-Math.pow((t - 0.24) / 0.22, 2));

      const wave =
        Math.sin(u * Math.PI * 2.2 + t * 3.1) * 18 +
        Math.cos(u * Math.PI * 3.8 - t * 2.4) * 11;

      const y =
        baseY +
        wave * (0.45 + 0.55 * Math.sin(t * Math.PI)) -
        ridge1 * 68 +
        ridge2 * 64 -
        valley * 34;

      pts.push([Number(x.toFixed(1)), Number(y.toFixed(1))]);
    }

    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let s = 1; s < pts.length; s++) {
      const prev = pts[s - 1];
      const curr = pts[s];
      const mx = ((prev[0] + curr[0]) / 2).toFixed(1);
      const my = ((prev[1] + curr[1]) / 2).toFixed(1);
      d += ` Q ${prev[0]} ${prev[1]} ${mx} ${my}`;
    }
    const last = pts[pts.length - 1];
    d += ` L ${last[0]} ${last[1]}`;

    const edgeFade = Math.sin(t * Math.PI);
    paths.push({
      d,
      opacity: Number((0.28 + 0.64 * edgeFade).toFixed(2)),
      width: i % 5 === 0 ? 1.3 : 0.85,
    });
  }

  return paths;
}

const CONTOUR_PATHS = buildContourPaths();

export function HeroDataArt() {
  return (
    <div
      className="relative mx-auto w-full max-w-[380px] select-none lg:max-w-[430px]"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 400 500"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-auto w-full overflow-visible"
        role="presentation"
      >
        <defs>
          <clipPath id="contour-field-clip">
            <rect x="20" y="108" width="360" height="360" />
          </clipPath>
          <clipPath id="orange-overlap-clip">
            <rect x="20" y="24" width="212" height="270" />
          </clipPath>
        </defs>

        {/* Bold burnt orange geometric block (editorial print plate) */}
        <rect x="20" y="24" width="212" height="270" fill="#F4511E" />

        {/* Subtle editorial frame for the contour field */}
        <rect
          x="20"
          y="108"
          width="360"
          height="360"
          fill="#EFE8DE"
          fillOpacity="0.45"
        />

        {/* Delicate editorial crosshair registration mark (top right) */}
        <g stroke="#171717" strokeWidth="1" opacity="0.65">
          <line x1="340" y1="32" x2="340" y2="68" />
          <line x1="322" y1="50" x2="358" y2="50" />
          <circle cx="340" cy="50" r="2" fill="#F4511E" stroke="none" />
        </g>

        {/* Flowing mathematical contour lines in charcoal ink */}
        <g clipPath="url(#contour-field-clip)" className="hero-art-float">
          {CONTOUR_PATHS.map((line, index) => (
            <path
              key={index}
              d={line.d}
              stroke="#171717"
              strokeWidth={line.width}
              strokeOpacity={line.opacity}
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* Dark crisp accent lines where contours intersect the orange plate */}
        <g clipPath="url(#orange-overlap-clip)" className="hero-art-float">
          <g clipPath="url(#contour-field-clip)">
            {CONTOUR_PATHS.map((line, index) => (
              <path
                key={`ov-${index}`}
                d={line.d}
                stroke="#171717"
                strokeWidth={line.width * 1.05}
                strokeOpacity={Math.min(0.88, line.opacity + 0.14)}
                strokeLinecap="round"
              />
            ))}
          </g>
        </g>

        {/* Subtle orange corner tick and coordinate rule */}
        <line x1="20" y1="478" x2="108" y2="478" stroke="#F4511E" strokeWidth="1.5" />
        <text
          x="380"
          y="482"
          textAnchor="end"
          fill="#625D57"
          fontSize="10"
          letterSpacing="0.16em"
          fontFamily="var(--font-mono), monospace"
        >
          FIG. 01 — DATA FIELD
        </text>
      </svg>
    </div>
  );
}
