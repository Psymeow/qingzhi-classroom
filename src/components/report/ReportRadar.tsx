'use client';

// recharts 体积约 392KB，占课例页首屏 JS 的三分之一以上。
// 抽成本组件后由 ReportView 用 next/dynamic 按需加载：首屏不再同步下载该 chunk，
// 用户滚到雷达图或等异步块就绪时再取。
//
// 批次 1 改动：
// 1. 颜色从硬编码 #5b54e6 改为设计 token var(--color-primary)——原先图表色与
//    globals.css 的 --primary（indigo）不是同一个色，token 与图表脱节。
// 2. 加第二层常模（norm）：有数据才渲染，虚线 + 低填充，与本课实线形成对照。
//    常模未建成期间不传 norm 即可，不假装有常模。
// 3. 补 Legend 与 Tooltip（得分 / 常模 / 差值），PolarGrid 改 polygon，
//    outerRadius 72% → 78% 给双层留呼吸。
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Legend,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

export interface ReportRadarDatum {
  dim: string;
  score: number;
  fullMark: number;
  /** 常模分 0-10；未建成时常模时留空，第二层不渲染 */
  norm?: number | null;
}

interface TooltipPayloadItem {
  name?: string;
  value?: number | null;
  color?: string;
  dataKey?: string | number;
}

function RadarTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const pick = (k: string) => payload.find((p) => p.dataKey === k)?.value;
  const score = pick('score');
  const norm = pick('norm');
  return (
    <div className="rounded-md border border-border bg-card px-2.5 py-1.5 text-[11px] shadow-card">
      <div className="mb-1 font-medium text-foreground">{label}</div>
      <div className="flex items-center gap-1.5 tabular-nums text-foreground/85">
        <span>本课</span>
        <span className="font-semibold">{score ?? '—'}</span>
      </div>
      {norm !== undefined && norm !== null && (
        <>
          <div className="flex items-center gap-1.5 tabular-nums text-muted-foreground">
            <span>常模</span>
            <span>{norm}</span>
          </div>
          <div className="flex items-center gap-1.5 tabular-nums text-muted-foreground">
            <span>差值</span>
            <span className={score !== undefined && score !== null && score >= norm ? 'text-emerald-600' : 'text-amber-600'}>
              {score !== undefined && score !== null ? `${(score - norm) >= 0 ? '+' : ''}${(score - norm).toFixed(1)}` : '—'}
            </span>
          </div>
        </>
      )}
    </div>
  );
}

export default function ReportRadar({ data }: { data: ReportRadarDatum[] }) {
  // 常模层只在「至少一维有常模值」时出现，避免画一条全 0 的假对照线
  const hasNorm = data.some((d) => d.norm !== undefined && d.norm !== null);
  return (
    <ResponsiveContainer width="100%" height="100%">
      <RadarChart data={data} outerRadius="78%">
        <PolarGrid gridType="polygon" />
        <PolarAngleAxis dataKey="dim" tick={{ fontSize: 11, fill: '#5b5468' }} />
        <PolarRadiusAxis domain={[0, 10]} tick={{ fontSize: 9, fill: '#9aa0b0' }} axisLine={false} />
        <Tooltip content={<RadarTooltip />} />
        {hasNorm && (
          <Radar
            name="常模"
            dataKey="norm"
            stroke="var(--color-muted-foreground)"
            strokeDasharray="4 3"
            fill="var(--color-muted-foreground)"
            fillOpacity={0.08}
            dot={false}
            isAnimationActive={false}
          />
        )}
        <Radar
          name="本课"
          dataKey="score"
          stroke="var(--color-primary)"
          fill="var(--color-primary)"
          fillOpacity={0.32}
          dot={{ r: 3, fill: 'var(--color-primary)', strokeWidth: 0 }}
          label={{ position: 'top', fontSize: 11, fontWeight: 600, fill: 'var(--color-primary)' }}
        />
        <Legend
          iconType="plainline"
          wrapperStyle={{ fontSize: 11, color: 'var(--color-muted-foreground)' }}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}
