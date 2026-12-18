import { useState } from 'react';
import { motion } from 'framer-motion';
import { KatexMath } from './KatexMath';
import type { GeometryType, OrbitalOccupancy, SpinStateType } from '../engine/types';

interface CFTOrbitalDiagramProps {
  geometry: GeometryType;
  dElectrons: number;
  spin: SpinStateType;
  orbitalOccupancies: OrbitalOccupancy[];
  compact?: boolean;
}

interface OrbitalLayoutItem {
  id: OrbitalOccupancy['id'];
  latex: string;
  electrons: 0 | 1 | 2;
  xPct: number;
  yPct: number;
  widthPct: number;
}

const SPRING = { type: 'spring' as const, stiffness: 380, damping: 32 };

function computeDiagramLayout(
  geometry: GeometryType,
  occupancies: OrbitalOccupancy[],
  cn5View: 'tbp' | 'sq_pyr'
): {
  items: OrbitalLayoutItem[];
  splitNoteLatex: string;
  tierAnnotations: Array<{ labelLatex: string; yPct: number; xPct: number }>;
  energyHintLatex: string;
} {
  const byId = new Map(occupancies.map((o) => [o.id, o]));
  const getOcc = (id: OrbitalOccupancy['id']) => byId.get(id)?.electrons ?? 0;

  const effectiveGeom: GeometryType =
    geometry === 'both_tbp_sq_pyr' ? cn5View : geometry;

  if (effectiveGeom === 'octahedral') {
    return {
      splitNoteLatex: '\\Delta_o',
      energyHintLatex: 't_{2g}\\;(-0.4\\Delta_o) < e_g\\;(+0.6\\Delta_o)',
      tierAnnotations: [
        { labelLatex: 'e_g\\;(+0.6\\Delta_o)', yPct: 22, xPct: 84 },
        { labelLatex: 't_{2g}\\;(-0.4\\Delta_o)', yPct: 72, xPct: 84 },
      ],
      items: [
        { id: 'd_z2', latex: 'd_{z^2}', electrons: getOcc('d_z2'), xPct: 28, yPct: 22, widthPct: 14 },
        { id: 'd_x2y2', latex: 'd_{x^2-y^2}', electrons: getOcc('d_x2y2'), xPct: 52, yPct: 22, widthPct: 14 },
        { id: 'd_xy', latex: 'd_{xy}', electrons: getOcc('d_xy'), xPct: 20, yPct: 72, widthPct: 14 },
        { id: 'd_yz', latex: 'd_{yz}', electrons: getOcc('d_yz'), xPct: 40, yPct: 72, widthPct: 14 },
        { id: 'd_xz', latex: 'd_{xz}', electrons: getOcc('d_xz'), xPct: 60, yPct: 72, widthPct: 14 },
      ],
    };
  }

  if (effectiveGeom === 'tetrahedral') {
    return {
      splitNoteLatex: '\\Delta_t \\approx \\tfrac{4}{9}\\Delta_o',
      energyHintLatex: 'e\\;(-0.6\\Delta_t) < t_2\\;(+0.4\\Delta_t)\\;\\text{· Always High Spin}',
      tierAnnotations: [
        { labelLatex: 't_2\\;(+0.4\\Delta_t)', yPct: 28, xPct: 84 },
        { labelLatex: 'e\\;(-0.6\\Delta_t)', yPct: 72, xPct: 84 },
      ],
      items: [
        { id: 'd_xy', latex: 'd_{xy}', electrons: getOcc('d_xy'), xPct: 20, yPct: 28, widthPct: 14 },
        { id: 'd_yz', latex: 'd_{yz}', electrons: getOcc('d_yz'), xPct: 40, yPct: 28, widthPct: 14 },
        { id: 'd_xz', latex: 'd_{xz}', electrons: getOcc('d_xz'), xPct: 60, yPct: 28, widthPct: 14 },
        { id: 'd_z2', latex: 'd_{z^2}', electrons: getOcc('d_z2'), xPct: 28, yPct: 72, widthPct: 14 },
        { id: 'd_x2y2', latex: 'd_{x^2-y^2}', electrons: getOcc('d_x2y2'), xPct: 52, yPct: 72, widthPct: 14 },
      ],
    };
  }

  if (effectiveGeom === 'square_planar') {
    return {
      splitNoteLatex: '\\Delta_{sp} \\approx 1.3\\Delta_o',
      energyHintLatex: '(d_{xz} = d_{yz}) < d_{z^2} < d_{xy} \\ll d_{x^2-y^2}',
      tierAnnotations: [
        { labelLatex: '\\text{dsp}^2\\text{ acceptor}', yPct: 12, xPct: 80 },
        { labelLatex: '\\Delta_1', yPct: 25, xPct: 84 },
      ],
      items: [
        { id: 'd_x2y2', latex: 'd_{x^2-y^2}', electrons: getOcc('d_x2y2'), xPct: 40, yPct: 12, widthPct: 18 },
        { id: 'd_xy', latex: 'd_{xy}', electrons: getOcc('d_xy'), xPct: 40, yPct: 37, widthPct: 18 },
        { id: 'd_z2', latex: 'd_{z^2}', electrons: getOcc('d_z2'), xPct: 40, yPct: 61, widthPct: 18 },
        { id: 'd_xz', latex: 'd_{xz}', electrons: getOcc('d_xz'), xPct: 28, yPct: 84, widthPct: 16 },
        { id: 'd_yz', latex: 'd_{yz}', electrons: getOcc('d_yz'), xPct: 52, yPct: 84, widthPct: 16 },
      ],
    };
  }

  if (effectiveGeom === 'sq_pyr') {
    return {
      splitNoteLatex: 'C_{4v}',
      energyHintLatex: '(d_{xz} = d_{yz}) < d_{xy} < d_{z^2} < d_{x^2-y^2}',
      tierAnnotations: [
        { labelLatex: 'd_{x^2-y^2}', yPct: 16, xPct: 84 },
        { labelLatex: 'd_{z^2}', yPct: 38, xPct: 84 },
      ],
      items: [
        { id: 'd_x2y2', latex: 'd_{x^2-y^2}', electrons: getOcc('d_x2y2'), xPct: 45, yPct: 16, widthPct: 18 },
        { id: 'd_z2', latex: 'd_{z^2}', electrons: getOcc('d_z2'), xPct: 45, yPct: 38, widthPct: 18 },
        { id: 'd_xy', latex: 'd_{xy}', electrons: getOcc('d_xy'), xPct: 45, yPct: 58, widthPct: 18 },
        { id: 'd_xz', latex: 'd_{xz}', electrons: getOcc('d_xz'), xPct: 32, yPct: 80, widthPct: 16 },
        { id: 'd_yz', latex: 'd_{yz}', electrons: getOcc('d_yz'), xPct: 58, yPct: 80, widthPct: 16 },
      ],
    };
  }

  if (effectiveGeom === 'tbp') {
    return {
      splitNoteLatex: 'D_{3h}',
      energyHintLatex: '(d_{xz} = d_{yz}) < (d_{xy} = d_{x^2-y^2}) < d_{z^2}',
      tierAnnotations: [
        { labelLatex: 'a_1\'\\;(d_{z^2})', yPct: 20, xPct: 84 },
        { labelLatex: 'e\'', yPct: 48, xPct: 84 },
        { labelLatex: 'e\'\'', yPct: 76, xPct: 84 },
      ],
      items: [
        { id: 'd_z2', latex: 'd_{z^2}', electrons: getOcc('d_z2'), xPct: 45, yPct: 20, widthPct: 18 },
        { id: 'd_xy', latex: 'd_{xy}', electrons: getOcc('d_xy'), xPct: 32, yPct: 48, widthPct: 16 },
        { id: 'd_x2y2', latex: 'd_{x^2-y^2}', electrons: getOcc('d_x2y2'), xPct: 58, yPct: 48, widthPct: 16 },
        { id: 'd_xz', latex: 'd_{xz}', electrons: getOcc('d_xz'), xPct: 32, yPct: 76, widthPct: 16 },
        { id: 'd_yz', latex: 'd_{yz}', electrons: getOcc('d_yz'), xPct: 58, yPct: 76, widthPct: 16 },
      ],
    };
  }

  if (effectiveGeom === 'linear') {
    return {
      splitNoteLatex: 'D_{\\infty h}',
      energyHintLatex: '(d_{xy} = d_{x^2-y^2}) < (d_{xz} = d_{yz}) < d_{z^2}',
      tierAnnotations: [
        { labelLatex: '\\sigma\\;(d_{z^2})', yPct: 20, xPct: 84 },
        { labelLatex: '\\pi', yPct: 48, xPct: 84 },
        { labelLatex: '\\delta', yPct: 76, xPct: 84 },
      ],
      items: [
        { id: 'd_z2', latex: 'd_{z^2}', electrons: getOcc('d_z2'), xPct: 45, yPct: 20, widthPct: 18 },
        { id: 'd_xz', latex: 'd_{xz}', electrons: getOcc('d_xz'), xPct: 32, yPct: 48, widthPct: 16 },
        { id: 'd_yz', latex: 'd_{yz}', electrons: getOcc('d_yz'), xPct: 58, yPct: 48, widthPct: 16 },
        { id: 'd_xy', latex: 'd_{xy}', electrons: getOcc('d_xy'), xPct: 32, yPct: 76, widthPct: 16 },
        { id: 'd_x2y2', latex: 'd_{x^2-y^2}', electrons: getOcc('d_x2y2'), xPct: 58, yPct: 76, widthPct: 16 },
      ],
    };
  }

  // trigonal_planar
  return {
    splitNoteLatex: 'D_{3h}',
    energyHintLatex: 'd_{z^2} < (d_{xz} = d_{yz}) < (d_{xy} = d_{x^2-y^2})',
    tierAnnotations: [
      { labelLatex: 'e\'', yPct: 22, xPct: 84 },
      { labelLatex: 'e\'\'', yPct: 50, xPct: 84 },
      { labelLatex: 'a_1\'', yPct: 78, xPct: 84 },
    ],
    items: [
      { id: 'd_xy', latex: 'd_{xy}', electrons: getOcc('d_xy'), xPct: 32, yPct: 22, widthPct: 16 },
      { id: 'd_x2y2', latex: 'd_{x^2-y^2}', electrons: getOcc('d_x2y2'), xPct: 58, yPct: 22, widthPct: 16 },
      { id: 'd_xz', latex: 'd_{xz}', electrons: getOcc('d_xz'), xPct: 32, yPct: 50, widthPct: 16 },
      { id: 'd_yz', latex: 'd_{yz}', electrons: getOcc('d_yz'), xPct: 58, yPct: 50, widthPct: 16 },
      { id: 'd_z2', latex: 'd_{z^2}', electrons: getOcc('d_z2'), xPct: 45, yPct: 78, widthPct: 18 },
    ],
  };
}

function SpinArrow({
  direction,
  x,
  y,
  highlight,
  delay,
}: {
  direction: 'up' | 'down';
  x: number;
  y: number;
  highlight: boolean;
  delay: number;
}) {
  const strokeColor = highlight ? 'var(--accent-cobalt)' : 'var(--text-primary)';
  const d =
    direction === 'up'
      ? `M ${x} ${y + 7} L ${x} ${y - 7} L ${x - 3} ${y - 3}`
      : `M ${x} ${y - 7} L ${x} ${y + 7} L ${x + 3} ${y + 3}`;

  return (
    <motion.path
      d={d}
      fill="none"
      stroke={strokeColor}
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      initial={{ opacity: 0, y: direction === 'up' ? 4 : -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING, delay }}
    />
  );
}

export function CFTOrbitalDiagram({
  geometry,
  dElectrons,
  spin,
  orbitalOccupancies,
  compact = false,
}: CFTOrbitalDiagramProps) {
  const [cn5View, setCn5View] = useState<'tbp' | 'sq_pyr'>('tbp');
  const layout = computeDiagramLayout(geometry, orbitalOccupancies, cn5View);

  const svgWidth = 520;
  const svgHeight = compact ? 255 : 280;

  // Build cumulative delay index across orbitals so arrows populate cleanly
  let arrowCounter = 0;

  return (
    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            CFT Splitting Diagram
          </div>
          <div className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
            <KatexMath math={layout.energyHintLatex} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {geometry === 'both_tbp_sq_pyr' && (
            <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setCn5View('tbp')}
                className={`rounded px-2 py-0.5 font-medium transition-colors ${
                  cn5View === 'tbp'
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                TBP
              </button>
              <button
                type="button"
                onClick={() => setCn5View('sq_pyr')}
                className={`rounded px-2 py-0.5 font-medium transition-colors ${
                  cn5View === 'sq_pyr'
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Sq. Pyr.
              </button>
            </div>
          )}
          <span className="inline-flex items-center rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
            <KatexMath math={`d^{${dElectrons}}`} />
            {spin !== 'na' && (
              <span className="ml-1.5 border-l border-[var(--border-hairline)] pl-1.5">
                {spin === 'low_spin' ? 'LS' : 'HS'}
              </span>
            )}
          </span>
        </div>
      </div>

      <div className="relative w-full select-none" style={{ aspectRatio: `${svgWidth} / ${svgHeight}` }}>
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-full w-full overflow-visible"
          role="img"
          aria-label="Crystal field orbital splitting diagram"
        >
          {/* Left energy axis */}
          <line
            x1={26}
            y1={svgHeight - 16}
            x2={26}
            y2={14}
            stroke="var(--border-strong)"
            strokeWidth={1.25}
          />
          <path
            d={`M 22.5 20 L 26 12 L 29.5 20`}
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth={1.25}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x={16}
            y={svgHeight / 2}
            textAnchor="middle"
            transform={`rotate(-90 16 ${svgHeight / 2})`}
            className="fill-[var(--text-muted)] text-[10px] font-medium tracking-wider uppercase"
          >
            Energy
          </text>

          {/* Barycenter / Free ion dashed baseline */}
          <line
            x1={38}
            y1={svgHeight * 0.5}
            x2={svgWidth - 16}
            y2={svgHeight * 0.5}
            stroke="var(--border-hairline)"
            strokeWidth={1}
            strokeDasharray="4 4"
          />

          {/* Orbital bars & spin arrows */}
          {layout.items.map((item) => {
            const cx = (item.xPct / 100) * svgWidth;
            const cy = (item.yPct / 100) * svgHeight;
            const barW = (item.widthPct / 100) * svgWidth;
            const half = barW / 2;
            const isUnpaired = item.electrons === 1;

            const upDelay = arrowCounter * 0.04;
            if (item.electrons >= 1) arrowCounter += 1;
            const downDelay = arrowCounter * 0.04;
            if (item.electrons === 2) arrowCounter += 1;

            return (
              <g key={`${geometry}-${dElectrons}-${spin}-${item.id}`}>
                {/* Subtle backdrop slot */}
                <rect
                  x={cx - half}
                  y={cy - 15}
                  width={barW}
                  height={30}
                  rx={5}
                  fill="var(--bg-surface)"
                  stroke={
                    isUnpaired
                      ? 'var(--accent-cobalt-border)'
                      : 'var(--border-hairline)'
                  }
                  strokeWidth={1}
                />
                {/* Orbital horizontal baseline */}
                <line
                  x1={cx - half + 6}
                  y1={cy + 11}
                  x2={cx + half - 6}
                  y2={cy + 11}
                  stroke="var(--border-strong)"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                />

                {item.electrons >= 1 && (
                  <SpinArrow
                    direction="up"
                    x={item.electrons === 2 ? cx - 4.5 : cx}
                    y={cy}
                    highlight={isUnpaired}
                    delay={upDelay}
                  />
                )}
                {item.electrons === 2 && (
                  <SpinArrow
                    direction="down"
                    x={cx + 4.5}
                    y={cy}
                    highlight={false}
                    delay={downDelay}
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* Crisp KaTeX HTML labels aligned to exact percentages */}
        {layout.items.map((item) => (
          <div
            key={`lbl-${item.id}`}
            className={`pointer-events-none absolute -translate-x-1/2 font-medium text-[var(--text-secondary)] ${
              compact ? 'text-[11.5px]' : 'text-[13px]'
            }`}
            style={{
              left: `${item.xPct}%`,
              top: `calc(${item.yPct}% + ${compact ? 14 : 17}px)`,
            }}
          >
            <KatexMath math={item.latex} />
          </div>
        ))}

        {/* Right tier group labels */}
        {layout.tierAnnotations.map((ann, idx) => (
          <div
            key={`ann-${idx}`}
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-medium text-[var(--text-muted)] ${
              compact ? 'text-[11px]' : 'text-[12.5px]'
            }`}
            style={{
              left: `${ann.xPct}%`,
              top: `${ann.yPct}%`,
            }}
          >
            <KatexMath math={ann.labelLatex} />
          </div>
        ))}
      </div>
    </div>
  );
}

