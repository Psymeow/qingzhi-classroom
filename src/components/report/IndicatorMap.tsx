'use client';

// ============================================================
// 二级指标地图（P1-2）
// 目的：把「五维 → 33 个二级指标」这一层第一次真正画出来。
//       此前三层结构只活在后端：维度分能对账，但教师看不到
//       33 个指标各自的名字、分数、哪几格是空的。
// 一格 = 一个二级指标；颜色 = 档位；虚线空框 = 本次未评（材料不足）；
// 琥珀点 = 多源分歧待复核；底部短横线 = 规则可核（硬指标，有词表信号兜底）。
// 纯展示组件：数据全部来自已有报告，不新增采集、不新增评分。
// ============================================================

import { evidenceKindOf, EVIDENCE_KIND_LABEL } from '@/lib/report/curriculum-2022';

interface MapIndicator {
  indicator_code: string;
  name?: string;
  score: number | null;
  need_review: boolean;
  source_scores?: Array<{ evidences: string[] }>;
  /**
   * 证据不足两分类（批次 1，渲染层）：
   * - missing_material：该指标所需材料本次一种都没交 → **B · 技术受限**，不计 0 分，待补录
   * - no_evidence：有材料但没找到对应课堂表现 → **A · 课堂未出现**，计 0 分
   * 两个字段由评分引擎写入；旧报告缺省时按 source_scores 里的证据条数兜底推断。
   */
  missing_material?: boolean;
  no_evidence?: boolean;
}

interface MapDimension {
  dimension_code: string;
  indicators: MapIndicator[];
}

interface Props {
  results: MapDimension[];
  meta: Array<{ code: string; name: string }>;
  /** 旧报告里 indicators 没有 name，用标准内容补一份 code → name 映射 */
  names?: Record<string, string>;
  className?: string;
}

function cellTone(score: number | null): string {
  if (score === null) {
    return 'border border-dashed border-border bg-transparent text-muted-foreground/50';
  }
  if (score >= 8.1) return 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-800';
  if (score >= 6.1) return 'border border-sky-500/40 bg-sky-500/15 text-sky-800';
  if (score >= 4.1) return 'border border-amber-500/40 bg-amber-500/15 text-amber-800';
  if (score >= 2.1) return 'border border-orange-500/40 bg-orange-500/15 text-orange-800';
  return 'border border-rose-500/40 bg-rose-500/15 text-rose-800';
}

const LEGEND = [
  { label: '优秀', tone: 'border border-emerald-500/40 bg-emerald-500/15' },
  { label: '良好', tone: 'border border-sky-500/40 bg-sky-500/15' },
  { label: '中等', tone: 'border border-amber-500/40 bg-amber-500/15' },
  { label: '可精进及以下', tone: 'border border-rose-500/40 bg-rose-500/15' },
];

/**
 * 证据不足两分类（批次 1，渲染层；gap_type 落库留到批次 2）。
 * A · 课堂未出现：有材料但没找到对应表现，确实没发生 → 计 0 分。
 * B · 技术受限：材料一种都没交/没采到 → 不是教学问题，**不计 0 分**，显示「待补录」。
 * 旧报告两个字段都缺省时按证据条数兜底：无任何证据 → A，否则不标记。
 */
function gapKindOf(ind: {
  score: number | null;
  missing_material?: boolean;
  no_evidence?: boolean;
  evidenceCount: number;
}): 'A' | 'B' | null {
  if (ind.missing_material) return 'B';
  if (ind.no_evidence) return 'A';
  // 旧报告兜底：未评 + 零证据 → A 类（课堂确实没出现）
  if (ind.score === null && ind.evidenceCount === 0) return 'A';
  return null;
}

const GAP_LABEL: Record<'A' | 'B', string> = {
  A: 'A · 课堂未出现',
  B: 'B · 技术受限 · 待补录',
};

export default function IndicatorMap({ results, meta, names, className = '' }: Props) {
  const rows = results
    .map((d) => {
      const m = meta.find((x) => x.code === d.dimension_code);
      return {
        code: d.dimension_code,
        name: m?.name ?? d.dimension_code,
        cells: d.indicators.map((ind, i) => ({
          ...ind,
          seq: i + 1,
          label: ind.name ?? names?.[ind.indicator_code] ?? ind.indicator_code,
          evidenceCount: (ind.source_scores ?? []).reduce(
            (n, s) => n + (s.evidences?.length ?? 0),
            0,
          ),
        })),
      };
    })
    .filter((r) => r.cells.length > 0);

  if (rows.length === 0) return null;

  const total = rows.reduce((n, r) => n + r.cells.length, 0);
  const scored = rows.reduce(
    (n, r) => n + r.cells.filter((c) => c.score !== null).length,
    0,
  );

  return (
    <div className={className}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] text-muted-foreground">
          共 <span className="font-medium tabular-nums text-foreground">{total}</span> 个二级指标，本次评出{' '}
          <span className="font-medium tabular-nums text-foreground">{scored}</span> 个
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
          {LEGEND.map((l) => (
            <span key={l.label} className="inline-flex items-center gap-1">
              <i className={`h-2.5 w-2.5 rounded-[3px] ${l.tone}`} />
              {l.label}
            </span>
          ))}
          <span className="inline-flex items-center gap-1">
            <i className="h-2.5 w-2.5 rounded-[3px] border border-dashed border-border" />
            待补
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="h-2.5 w-2.5 rounded-[3px] border border-dashed border-amber-500/70 bg-amber-500/10" />
            B · 技术受限（不计 0 分）
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="h-2.5 w-2.5 rounded-[3px] border border-border bg-muted" />
            A · 课堂未出现
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="relative h-2.5 w-2.5 rounded-[3px] border border-border">
              <i className="absolute bottom-[1px] left-1/2 h-[2px] w-2 -translate-x-1/2 rounded-full bg-foreground/60" />
            </i>
            规则可核
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            待复核
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        {rows.map((row) => (
          <div key={row.code} className="flex items-start gap-2 break-inside-avoid">
            <div
              className="w-[92px] shrink-0 truncate pt-0.5 text-[11px] leading-tight text-muted-foreground"
              title={`${row.code} ${row.name}`}
            >
              <span className="font-medium text-foreground/70">{row.code}</span> {row.name}
            </div>
            <div className="flex flex-1 flex-wrap gap-1">
              {row.cells.map((c) => {
                const kind = evidenceKindOf(c.indicator_code);
                const evidenceCount = (c.source_scores ?? []).reduce(
                  (n, s) => n + (s.evidences?.length ?? 0),
                  0,
                );
                const gap = gapKindOf({ ...c, evidenceCount });
                // B · 技术受限：不计 0 分，改判「待补录」，视觉上与「本次未评」区分
                const title =
                  c.score === null
                    ? gap
                      ? `${GAP_LABEL[gap]}${gap === 'B' ? '（不计入评分）' : '（本次确实未出现）'}`
                      : '本次未评（材料不足）'
                    : `${c.score.toFixed(1)} 分`;
                return (
                  <span
                    key={c.indicator_code}
                    title={`${c.indicator_code} ${c.label} · ${title} · ${evidenceCount} 条证据 · ${EVIDENCE_KIND_LABEL[kind]}${
                      c.need_review ? ' · 待复核' : ''
                    }${gap ? ` · ${GAP_LABEL[gap]}` : ''}`}
                    className={`relative flex h-6 w-6 items-center justify-center rounded-[5px] text-[10px] font-medium tabular-nums ${cellTone(
                      c.score,
                    )}${gap === 'B' ? ' !border-amber-500/70 !bg-amber-500/10' : ''}`}
                  >
                    {c.seq}
                    {kind === 'rule' && (
                      <i className="absolute bottom-[1px] left-1/2 h-[2px] w-3 -translate-x-1/2 rounded-full bg-foreground/60" />
                    )}
                    {c.need_review && (
                      <i className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-amber-500 ring-1 ring-background" />
                    )}
                    {/* B 类右下角标：一眼看出「这不是教学问题，是采集问题」 */}
                    {gap === 'B' && (
                      <i className="absolute -bottom-0.5 -right-0.5 text-[8px] leading-none text-amber-600">
                        B
                      </i>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
