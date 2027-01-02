"use client";

import React from "react";

/**
 * Cohesive editorial vector artworks for featured projects.
 * Styled strictly in the portfolio palette (#171717, #F4511E, #FAF6F0, #EDE4D8)
 * with subtle motion on parent group hover.
 */
export function ProjectArtwork({
  repository,
  variant = "card",
}: {
  repository?: string;
  variant?: "lead" | "card";
}) {
  const heightClass = variant === "lead" ? "h-56 sm:h-64 lg:h-full lg:min-h-[280px]" : "h-44";

  if (repository === "diabetes-risk-predictor-streamlit") {
    return (
      <div
        className={`relative w-full overflow-hidden bg-[#171717] ${heightClass}`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 480 280"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          {/* Subtle coordinate grid */}
          <g stroke="#FAF6F0" strokeOpacity="0.07" strokeWidth="1">
            {[48, 96, 144, 192, 240, 288, 336, 384, 432].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="280" />
            ))}
            {[56, 112, 168, 224].map((y) => (
              <line key={y} x1="0" y1={y} x2="480" y2={y} />
            ))}
          </g>

          {/* Diagonal random baseline */}
          <line
            x1="48"
            y1="236"
            x2="432"
            y2="36"
            stroke="#FAF6F0"
            strokeOpacity="0.22"
            strokeWidth="1.2"
            strokeDasharray="5 6"
          />

          {/* Shaded area under ROC curve */}
          <path
            d="M48 236 C 58 140, 74 72, 134 52 C 194 34, 312 36, 432 36 L432 236 Z"
            fill="#F4511E"
            fillOpacity="0.16"
          />

          {/* Crisp ROC curve */}
          <path
            d="M48 236 C 58 140, 74 72, 134 52 C 194 34, 312 36, 432 36"
            stroke="#F4511E"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {/* Heartbeat / diagnostic pulse overlay */}
          <path
            d="M0 176 H162 L180 148 L198 202 L222 108 L244 214 L264 162 L278 176 H480"
            stroke="#FAF6F0"
            strokeOpacity="0.82"
            strokeWidth="1.75"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Highlighted operating point */}
          <circle cx="134" cy="52" r="10" fill="#F4511E" fillOpacity="0.25" />
          <circle cx="134" cy="52" r="4.5" fill="#F4511E" />

          {/* Editorial metric callout */}
          <text
            x="432"
            y="214"
            textAnchor="end"
            fill="#FAF6F0"
            fontSize="11"
            letterSpacing="0.14em"
            opacity="0.72"
            fontFamily="var(--font-mono), monospace"
          >
            ROC-AUC 0.906
          </text>
          <text
            x="48"
            y="26"
            fill="#FAF6F0"
            fontSize="10"
            letterSpacing="0.16em"
            opacity="0.5"
            fontFamily="var(--font-mono), monospace"
          >
            LOGISTIC REGRESSION · N=15,000
          </text>
        </svg>
      </div>
    );
  }

  if (repository === "Research_Agent") {
    const nodes = [
      { x: 90, y: 120, r: 5 },
      { x: 165, y: 74, r: 6 },
      { x: 245, y: 140, r: 8, accent: true },
      { x: 325, y: 84, r: 6 },
      { x: 392, y: 148, r: 5 },
      { x: 165, y: 186, r: 5 },
      { x: 315, y: 196, r: 5 },
    ];
    const edges = [
      [0, 1],
      [0, 5],
      [1, 2],
      [1, 3],
      [2, 3],
      [2, 4],
      [2, 5],
      [2, 6],
      [3, 4],
      [5, 6],
      [6, 4],
    ];

    return (
      <div
        className={`relative w-full overflow-hidden bg-[#1B1917] ${heightClass}`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 480 240"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          {/* Orbit rings around central agent node */}
          <circle cx="245" cy="140" r="68" stroke="#FAF6F0" strokeOpacity="0.09" strokeDasharray="3 5" />
          <circle cx="245" cy="140" r="112" stroke="#FAF6F0" strokeOpacity="0.06" />

          {/* Edges */}
          {edges.map(([a, b], i) => (
            <line
              key={i}
              x1={nodes[a].x}
              y1={nodes[a].y}
              x2={nodes[b].x}
              y2={nodes[b].y}
              stroke={a === 2 || b === 2 ? "#F4511E" : "#FAF6F0"}
              strokeOpacity={a === 2 || b === 2 ? 0.55 : 0.22}
              strokeWidth={a === 2 || b === 2 ? 1.5 : 1}
            />
          ))}

          {/* Nodes */}
          {nodes.map((node, i) => (
            <g key={i}>
              {node.accent && (
                <circle cx={node.x} cy={node.y} r={18} fill="#F4511E" fillOpacity="0.22" />
              )}
              <circle
                cx={node.x}
                cy={node.y}
                r={node.r}
                fill={node.accent ? "#F4511E" : "#FAF6F0"}
              />
            </g>
          ))}

          <text
            x="24"
            y="26"
            fill="#FAF6F0"
            fontSize="10"
            letterSpacing="0.16em"
            opacity="0.55"
            fontFamily="var(--font-mono), monospace"
          >
            REACT AGENT · TOOL GRAPH
          </text>
        </svg>
      </div>
    );
  }

  // Default / Tech News Summarizer — distilled typography bars
  return (
    <div
      className={`relative w-full overflow-hidden bg-[#EDE4D8] ${heightClass}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 480 240"
        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Source article sheet */}
        <rect x="74" y="42" width="136" height="162" rx="4" fill="#FAF6F0" stroke="#171717" strokeWidth="1.2" />
        {[68, 86, 104, 122, 140, 158, 176].map((y, idx) => (
          <line
            key={y}
            x1="92"
            y1={y}
            x2={idx % 3 === 2 ? 168 : 192}
            y2={y}
            stroke="#171717"
            strokeOpacity="0.28"
            strokeWidth="3"
            strokeLinecap="round"
          />
        ))}

        {/* Distillation arrow */}
        <g stroke="#F4511E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="226" y1="123" x2="274" y2="123" />
          <path d="M266 115 L276 123 L266 131" />
        </g>

        {/* Output summary sheet */}
        <rect x="292" y="76" width="124" height="94" rx="4" fill="#171717" />
        <rect x="292" y="76" width="124" height="6" fill="#F4511E" />
        <line x1="312" y1="112" x2="394" y2="112" stroke="#FAF6F0" strokeWidth="4" strokeLinecap="round" />
        <line x1="312" y1="132" x2="372" y2="132" stroke="#F4511E" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="312" y1="150" x2="348" y2="150" stroke="#FAF6F0" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" />

        <text
          x="24"
          y="26"
          fill="#625D57"
          fontSize="10"
          letterSpacing="0.16em"
          fontFamily="var(--font-mono), monospace"
        >
          BART · ROUGE SUMMARIZATION
        </text>
      </svg>
    </div>
  );
}
