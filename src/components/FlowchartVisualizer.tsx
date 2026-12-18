import { motion } from 'framer-motion';
import type { FlowchartNodeId } from '../engine/types';

type MainNodeId =
  | 'pre_step'
  | 'cn_2'
  | 'out_cn2'
  | 'cn_3'
  | 'out_cn3'
  | 'cn_4'
  | 'cn4_a'
  | 'out_cn4_sqpl'
  | 'cn4_b'
  | 'out_cn4_sp3'
  | 'out_cn4_d3s'
  | 'cn_5'
  | 'cn5_ls_rule'
  | 'cn5_hs_rule'
  | 'out_cn5_dsp3'
  | 'out_cn5_sp3d'
  | 'cn_6'
  | 'cn6_d03'
  | 'out_cn6_d2sp3_na'
  | 'cn6_d810'
  | 'out_cn6_sp3d2_na'
  | 'cn6_d47'
  | 'cn6_a'
  | 'cn6_b'
  | 'out_cn6_ls'
  | 'out_cn6_hs';

interface MainNodeDef {
  id: MainNodeId;
  mapsTo: FlowchartNodeId;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  subtitle?: string;
  kind: 'root' | 'branch' | 'rule' | 'exception' | 'out_ls' | 'out_hs' | 'out_na';
}

// Left -> Right Main Tree (x: 12..768, y: 12..418) — outputs sit right next to their parents
const MAIN_NODES: MainNodeDef[] = [
  {
    id: 'pre_step',
    mapsTo: 'pre_step',
    x: 12,
    y: 170,
    w: 124,
    h: 76,
    title: '1. Pre-Step',
    subtitle: 'CN, OS & dⁿ',
    kind: 'root',
  },

  // CN Branches
  { id: 'cn_2', mapsTo: 'cn_2', x: 168, y: 12, w: 92, h: 32, title: 'CN = 2', kind: 'branch' },
  { id: 'cn_3', mapsTo: 'cn_3', x: 168, y: 54, w: 92, h: 32, title: 'CN = 3', kind: 'branch' },
  { id: 'cn_4', mapsTo: 'cn_4', x: 168, y: 114, w: 92, h: 42, title: 'CN = 4', kind: 'branch' },
  { id: 'cn_5', mapsTo: 'cn_5', x: 168, y: 204, w: 92, h: 42, title: 'CN = 5', kind: 'branch' },
  { id: 'cn_6', mapsTo: 'cn_6', x: 168, y: 312, w: 92, h: 42, title: 'CN = 6', subtitle: 'Octahedral', kind: 'branch' },

  // CN = 2 & CN = 3 (right next to CN=2 / CN=3)
  { id: 'out_cn2', mapsTo: 'out_cn2', x: 296, y: 12, w: 184, h: 32, title: 'Linear · sp (N/A)', kind: 'out_na' },
  { id: 'out_cn3', mapsTo: 'out_cn3', x: 296, y: 54, w: 184, h: 32, title: 'Trig. Planar · sp² (N/A)', kind: 'out_na' },

  // CN = 4 (right next to Group A / B)
  { id: 'cn4_a', mapsTo: 'cn4_a1', x: 296, y: 98, w: 116, h: 36, title: 'Group A', subtitle: 'See below ↓', kind: 'rule' },
  { id: 'cn4_b', mapsTo: 'cn4_b', x: 296, y: 146, w: 116, h: 36, title: 'Group B', subtitle: 'All other CN=4', kind: 'rule' },
  { id: 'out_cn4_sqpl', mapsTo: 'out_cn4_sqpl', x: 446, y: 98, w: 184, h: 36, title: 'Sq. Planar · dsp² (LS)', kind: 'out_ls' },
  { id: 'out_cn4_sp3', mapsTo: 'out_cn4_sp3', x: 446, y: 142, w: 184, h: 28, title: 'Tetrahedral · sp³ (HS)', kind: 'out_hs' },
  { id: 'out_cn4_d3s', mapsTo: 'out_cn4_d3s', x: 446, y: 174, w: 184, h: 26, title: 'Tetrahedral · d³s (d⁰ oxo)', kind: 'out_hs' },

  // CN = 5 (right next to d-count rules)
  { id: 'cn5_ls_rule', mapsTo: 'cn5_d04', x: 296, y: 208, w: 152, h: 30, title: 'd⁰–d⁴ or d⁵–d⁸ SFL', kind: 'rule' },
  { id: 'cn5_hs_rule', mapsTo: 'cn5_d910', x: 296, y: 244, w: 152, h: 30, title: 'd⁹–d¹⁰ or d⁵–d⁸ WFL', kind: 'rule' },
  { id: 'out_cn5_dsp3', mapsTo: 'out_cn5_dsp3', x: 482, y: 208, w: 184, h: 30, title: 'CN = 5 · dsp³ (LS)', kind: 'out_ls' },
  { id: 'out_cn5_sp3d', mapsTo: 'out_cn5_sp3d', x: 482, y: 244, w: 184, h: 30, title: 'CN = 5 · sp³d (HS)', kind: 'out_hs' },

  // CN = 6
  { id: 'cn6_d03', mapsTo: 'cn6_d03', x: 296, y: 284, w: 96, h: 30, title: 'd⁰–d³', kind: 'rule' },
  { id: 'out_cn6_d2sp3_na', mapsTo: 'out_cn6_d2sp3_na', x: 424, y: 284, w: 188, h: 30, title: 'Octahedral · d²sp³ (N/A)', kind: 'out_na' },

  { id: 'cn6_d47', mapsTo: 'cn6_d47', x: 296, y: 328, w: 96, h: 42, title: 'd⁴–d⁷', subtitle: 'Spin split', kind: 'rule' },
  { id: 'cn6_a', mapsTo: 'cn6_a1', x: 424, y: 320, w: 112, h: 32, title: 'Group A ↓', kind: 'rule' },
  { id: 'cn6_b', mapsTo: 'cn6_b', x: 424, y: 358, w: 112, h: 32, title: 'Group B / Tie', kind: 'exception' },
  { id: 'out_cn6_ls', mapsTo: 'out_cn6_ls', x: 568, y: 320, w: 188, h: 32, title: 'Octahedral · d²sp³ (LS)', kind: 'out_ls' },
  { id: 'out_cn6_hs', mapsTo: 'out_cn6_hs', x: 568, y: 358, w: 188, h: 32, title: 'Octahedral · sp³d² (HS)', kind: 'out_hs' },

  { id: 'cn6_d810', mapsTo: 'cn6_d810', x: 296, y: 396, w: 96, h: 30, title: 'd⁸–d¹⁰', kind: 'rule' },
  { id: 'out_cn6_sp3d2_na', mapsTo: 'out_cn6_sp3d2_na', x: 424, y: 396, w: 188, h: 30, title: 'Octahedral · sp³d² (N/A)', kind: 'out_na' },
];

const EDGES: Array<[MainNodeId, MainNodeId]> = [
  ['pre_step', 'cn_2'],
  ['pre_step', 'cn_3'],
  ['pre_step', 'cn_4'],
  ['pre_step', 'cn_5'],
  ['pre_step', 'cn_6'],

  ['cn_2', 'out_cn2'],
  ['cn_3', 'out_cn3'],

  ['cn_4', 'cn4_a'],
  ['cn_4', 'cn4_b'],
  ['cn4_a', 'out_cn4_sqpl'],
  ['cn4_b', 'out_cn4_sp3'],
  ['cn4_b', 'out_cn4_d3s'],

  ['cn_5', 'cn5_ls_rule'],
  ['cn_5', 'cn5_hs_rule'],
  ['cn5_ls_rule', 'out_cn5_dsp3'],
  ['cn5_hs_rule', 'out_cn5_sp3d'],

  ['cn_6', 'cn6_d03'],
  ['cn_6', 'cn6_d47'],
  ['cn_6', 'cn6_d810'],
  ['cn6_d03', 'out_cn6_d2sp3_na'],
  ['cn6_d810', 'out_cn6_sp3d2_na'],
  ['cn6_d47', 'cn6_a'],
  ['cn6_d47', 'cn6_b'],
  ['cn6_a', 'out_cn6_ls'],
  ['cn6_b', 'out_cn6_hs'],
];

interface GroupRuleItem {
  id: FlowchartNodeId;
  text: string;
}

const CN4_GROUP_A_RULES: GroupRuleItem[] = [
  { id: 'cn4_a1', text: '(i) 4d⁸ / 5d⁸ metal (Pd²⁺, Pt²⁺, Au³⁺, Rh⁺)' },
  { id: 'cn4_a2', text: '(ii) 3d⁸ + SFL (NH₃, en, NO₂⁻, CN⁻, CO, dmg⁻, gly⁻)' },
  { id: 'cn4_a3', text: '(iii) 3d⁹ (Cu²⁺) with non-halide ligands' },
  { id: 'cn4_a4', text: '(iv) Macrocycles (porphyrin, Pc, salen)' },
  { id: 'cn4_a5', text: '(v) 3d⁷ (Co²⁺) with CN⁻ or dmg⁻' },
];

const CN6_GROUP_A_RULES: GroupRuleItem[] = [
  { id: 'cn6_a1', text: '(i) Any 4d / 5d metal' },
  { id: 'cn6_a2', text: '(ii) 3d metal with OS ≤ 0 or OS ≥ +4' },
  { id: 'cn6_a3', text: '(iii) 3d, OS = +3: C/N donors (excl. NCS⁻)' },
  { id: 'cn6_a4', text: '(iv) 3d, OS = +2: CO, CN⁻, NO₂⁻, bipy, phen, NO⁺' },
  { id: 'cn6_a5', text: '(v) Co³⁺ (3d⁶): all non-halide donors' },
  { id: 'cn6_tie_exc', text: 'Exception: [CoF₃(H₂O)₃] 3:3 tie → High Spin' },
];

const NODE_MAP = new Map(MAIN_NODES.map((n) => [n.id, n]));

function mapEngineIdsToMain(activeIds?: FlowchartNodeId[]): Set<MainNodeId> {
  const set = new Set<MainNodeId>();
  if (!activeIds) return set;

  for (const id of activeIds) {
    if (id.startsWith('cn4_a')) set.add('cn4_a');
    else if (id === 'cn4_b_oxo') set.add('cn4_b');
    else if (id.startsWith('cn6_a')) set.add('cn6_a');
    else if (id === 'cn6_tie_exc') set.add('cn6_b');
    else if (id === 'cn5_d04') set.add('cn5_ls_rule');
    else if (id === 'cn5_d910') set.add('cn5_hs_rule');
    else if (id === 'cn5_d58') {
      if (activeIds.includes('out_cn5_dsp3')) set.add('cn5_ls_rule');
      else set.add('cn5_hs_rule');
    } else {
      set.add(id as MainNodeId);
    }
  }
  return set;
}

function buildLeftToRightPath(
  fromId: MainNodeId,
  toId: MainNodeId,
  from: MainNodeDef,
  to: MainNodeDef
): string {
  const x1 = from.x + from.w;
  const y1 = from.y + from.h / 2;
  const x2 = to.x;
  const y2 = to.y + to.h / 2;

  if (Math.abs(y1 - y2) < 2) {
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }

  // Dedicated bus x-offsets so branches never cross
  let midX = x1 + (x2 - x1) * 0.48;
  if (fromId === 'pre_step') midX = 152;
  else if (fromId === 'cn_4' || fromId === 'cn_5' || fromId === 'cn_6') midX = 278;
  else if (fromId === 'cn6_d47') midX = 408;
  else if (fromId === 'cn4_b' && toId === 'out_cn4_d3s') midX = 428;

  return `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
}

interface FlowchartVisualizerProps {
  activeNodeIds?: FlowchartNodeId[];
  selectedNodeId?: FlowchartNodeId | null;
  onSelectNode?: (id: FlowchartNodeId) => void;
  traceKey?: string;
}

export function FlowchartVisualizer({
  activeNodeIds,
  selectedNodeId,
  onSelectNode,
  traceKey = 'static',
}: FlowchartVisualizerProps) {
  const isTraceMode = Boolean(activeNodeIds && activeNodeIds.length > 0);
  const activeEngineSet = new Set(activeNodeIds ?? []);
  const activeMainSet = mapEngineIdsToMain(activeNodeIds);
  const selectedMainSet = mapEngineIdsToMain(selectedNodeId ? [selectedNodeId] : undefined);

  const isEdgeActive = (fromId: MainNodeId, toId: MainNodeId): boolean => {
    if (!isTraceMode) return false;
    return activeMainSet.has(fromId) && activeMainSet.has(toId);
  };

  const getNodeColors = (node: MainNodeDef, active: boolean, selected: boolean) => {
    if (selected) {
      return {
        fill: 'var(--accent-rose-bg)',
        stroke: 'var(--accent-rose)',
        titleFill: 'var(--accent-rose)',
        subFill: 'var(--text-primary)',
      };
    }
    if (active) {
      if (node.kind === 'out_ls') {
        return {
          fill: 'var(--accent-emerald-bg)',
          stroke: 'var(--accent-emerald)',
          titleFill: 'var(--accent-emerald)',
          subFill: 'var(--text-primary)',
        };
      }
      if (node.kind === 'out_hs' || node.kind === 'exception') {
        return {
          fill: 'var(--accent-amber-bg)',
          stroke: 'var(--accent-amber)',
          titleFill: 'var(--accent-amber)',
          subFill: 'var(--text-primary)',
        };
      }
      return {
        fill: 'var(--accent-cobalt-bg)',
        stroke: 'var(--accent-cobalt)',
        titleFill: 'var(--accent-cobalt)',
        subFill: 'var(--text-primary)',
      };
    }
    if (node.kind === 'out_ls') {
      return {
        fill: 'var(--bg-elevated)',
        stroke: 'var(--accent-emerald-border)',
        titleFill: 'var(--accent-emerald)',
        subFill: 'var(--text-secondary)',
      };
    }
    if (node.kind === 'out_hs') {
      return {
        fill: 'var(--bg-elevated)',
        stroke: 'var(--accent-amber-border)',
        titleFill: 'var(--accent-amber)',
        subFill: 'var(--text-secondary)',
      };
    }
    return {
      fill: node.kind === 'root' || node.kind === 'branch' ? 'var(--bg-surface)' : 'var(--bg-elevated)',
      stroke: 'var(--border-strong)',
      titleFill: 'var(--text-primary)',
      subFill: 'var(--text-secondary)',
    };
  };

  return (
    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {isTraceMode ? 'Live Flowchart Path' : 'Interactive Master Flowchart'}
          </div>
          <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {isTraceMode
              ? 'Left → right decision tree with separated Group A/B rule reference on the right.'
              : 'Click any node or Group rule to inspect its chemical reasoning and open an example in the Solver.'}
          </div>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-emerald)]" />
            Low Spin
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-amber)]" />
            High Spin / Exception
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-cobalt)]" />
            Active Step
          </span>
        </div>
      </div>

      <div className="notion-scrollbar overflow-x-auto pb-1">
        <div className="w-full min-w-[640px] lg:min-w-0">
          <svg
            viewBox="0 0 772 436"
            className="h-auto w-full select-none"
            role="img"
            aria-label="JEE Coordination Chemistry Decision Flowchart"
          >
            {/* Inactive edges layer */}
            {EDGES.map(([fromId, toId]) => {
              const from = NODE_MAP.get(fromId);
              const to = NODE_MAP.get(toId);
              if (!from || !to) return null;
              if (isEdgeActive(fromId, toId)) return null;
              return (
                <path
                  key={`bg-${fromId}-${toId}`}
                  d={buildLeftToRightPath(fromId, toId, from, to)}
                  fill="none"
                  stroke="var(--border-hairline)"
                  strokeWidth={1.2}
                  opacity={isTraceMode ? 0.25 : 0.85}
                />
              );
            })}

            {/* Active edges layer */}
            {EDGES.map(([fromId, toId], idx) => {
              const from = NODE_MAP.get(fromId);
              const to = NODE_MAP.get(toId);
              if (!from || !to || !isEdgeActive(fromId, toId)) return null;
              const strokeColor =
                to.kind === 'out_ls'
                  ? 'var(--accent-emerald)'
                  : to.kind === 'out_hs' || to.kind === 'exception'
                    ? 'var(--accent-amber)'
                    : 'var(--accent-cobalt)';
              return (
                <motion.path
                  key={`act-${traceKey}-${fromId}-${toId}`}
                  d={buildLeftToRightPath(fromId, toId, from, to)}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={2.25}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0.4 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{
                    duration: 0.28,
                    delay: (idx % 4) * 0.08,
                    ease: 'easeOut',
                  }}
                />
              );
            })}

            {/* Main Tree Nodes */}
            {MAIN_NODES.map((node) => {
              const active = activeMainSet.has(node.id);
              const selected = selectedMainSet.has(node.id);
              const dimmed = isTraceMode && !active && !selected;
              const colors = getNodeColors(node, active, selected);

              return (
                <motion.g
                  key={node.id}
                  onClick={() => onSelectNode?.(node.mapsTo)}
                  style={{ cursor: onSelectNode ? 'pointer' : 'default' }}
                  animate={{ opacity: dimmed ? 0.3 : 1 }}
                  transition={{ duration: 0.2 }}
                  whileHover={onSelectNode ? { opacity: 1 } : undefined}
                >
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.w}
                    height={node.h}
                    rx={6}
                    fill={colors.fill}
                    stroke={colors.stroke}
                    strokeWidth={active || selected ? 1.85 : 1}
                  />
                  <text
                    x={node.x + node.w / 2}
                    y={node.subtitle ? node.y + node.h / 2 - 4 : node.y + node.h / 2 + 4}
                    textAnchor="middle"
                    fill={colors.titleFill}
                    fontSize={node.kind === 'root' ? 12.5 : 11.2}
                    fontWeight={active || selected || node.kind === 'root' || node.kind === 'branch' ? 600 : 500}
                  >
                    {node.title}
                  </text>
                  {node.subtitle && (
                    <text
                      x={node.x + node.w / 2}
                      y={node.y + node.h / 2 + 12}
                      textAnchor="middle"
                      fill={colors.subFill}
                      fontSize={9.8}
                      fontWeight={400}
                    >
                      {node.subtitle}
                    </text>
                  )}
                </motion.g>
              );
            })}

          </svg>
        </div>
      </div>

      {/* Separated Group A Logic Reference (below the main tree) */}
      <div className="mt-4 grid grid-cols-1 gap-3 border-t border-dashed border-[var(--border-strong)] pt-4 md:grid-cols-2">
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
          <div className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
            CN = 4 Group A Logic (Square Planar · dsp²)
          </div>
          <div className="space-y-1.5">
            {CN4_GROUP_A_RULES.map((rule) => {
              const isActive = activeEngineSet.has(rule.id);
              const isSel = selectedNodeId === rule.id;
              return (
                <button
                  key={rule.id}
                  type="button"
                  onClick={() => onSelectNode?.(rule.id)}
                  className={`block w-full rounded-md border px-2.5 py-1.5 text-left text-[11.5px] transition-colors ${
                    isSel
                      ? 'border-[var(--accent-rose)] bg-[var(--accent-rose-bg)] font-semibold text-[var(--accent-rose)]'
                      : isActive
                        ? 'border-[var(--accent-cobalt)] bg-[var(--accent-cobalt-bg)] font-semibold text-[var(--accent-cobalt)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {rule.text}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
          <div className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
            CN = 6 Group A Logic (d⁴–d⁷ Low Spin · d²sp³)
          </div>
          <div className="space-y-1.5">
            {CN6_GROUP_A_RULES.map((rule) => {
              const isActive = activeEngineSet.has(rule.id);
              const isSel = selectedNodeId === rule.id;
              const isExc = rule.id === 'cn6_tie_exc';
              return (
                <button
                  key={rule.id}
                  type="button"
                  onClick={() => onSelectNode?.(rule.id)}
                  className={`block w-full rounded-md border px-2.5 py-1.5 text-left text-[11.5px] transition-colors ${
                    isSel
                      ? 'border-[var(--accent-rose)] bg-[var(--accent-rose-bg)] font-semibold text-[var(--accent-rose)]'
                      : isActive
                        ? isExc
                          ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-bg)] font-semibold text-[var(--accent-amber)]'
                          : 'border-[var(--accent-cobalt)] bg-[var(--accent-cobalt-bg)] font-semibold text-[var(--accent-cobalt)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {rule.text}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
