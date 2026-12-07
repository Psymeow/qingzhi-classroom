'use client';

import { cn } from '@/lib/utils';
import { dispatchLocate, type LocateSource } from '@/lib/report/locate';

interface Props {
  /** 证据原文（AI 可能有轻微改写） */
  quote: string;
  source: LocateSource;
  /** 打印/导出件上的时间戳由调用方传入（ReportView 按缓存文本计算） */
  timestamp?: string | null;
  /** 证据所在行的说话人（教师/学生/齐声/媒体），由调用方按原文位置算出 */
  speaker?: string | null;
  /** B2：这条证据的解读（这反映了什么/为什么支撑这个分），旧报告缺省 */
  reading?: string | null;
  /** 离线样例等没有原文可跳转的场景 */
  disabled?: boolean;
  /**
   * 批次 1：全篇连续证据编号 E01…Enn（规范 §3.1，跨章节可引用「详见 E07」）。
   * 由 ReportView 按出现顺序统一编号，此处只负责渲染徽章。
   */
  seq?: number;
  /** 批次 1：截取本条证据时间码 ±15s 的音视频片段；无素材时由调用方不传 */
  onClip?: (() => void) | null;
  /** 片段下载进行中（仅当前这条转圈） */
  clipBusy?: boolean;
  /**
   * 批次 1（规范 §2.4）：无音视频素材时按钮**置灰而非消失**——让老师知道「这里本可以下片段」，
   * 只是这次没传素材。与 onClip 为 null（本就不适用，如教案行）区分开。
   */
  clipDisabled?: boolean;
}

const SOURCE_TAG: Record<LocateSource, string> = {
  av_transcript: '转写',
  observer_note: '观察',
  task_sheet: '任务单',
  lesson_plan: '教案',
  manual_annotation: '标注',
};

/**
 * 批次 1：时间码 chip 按来源着色（规范 §3.2），不再统一 bg-muted——
 * 一眼分清哪句是课堂实录、哪句是课前教案。DESIGN.md 的 4 色语义在这里落地。
 * 打印态一律降级为灰底黑字，保证黑白打印可读。
 */
const TIMESTAMP_TONE: Record<LocateSource, string> = {
  av_transcript: 'bg-emerald-50 text-emerald-700 print:bg-gray-200 print:text-black',
  task_sheet: 'bg-amber-50 text-amber-700 print:bg-gray-200 print:text-black',
  observer_note: 'bg-violet-50 text-violet-700 print:bg-gray-200 print:text-black',
  lesson_plan: 'bg-orange-50 text-orange-700 print:bg-gray-200 print:text-black',
  manual_annotation: 'bg-muted text-foreground/70 print:bg-gray-200 print:text-black',
};

/** 来源标签同色系加深一档，与时间码呼应但不喧宾夺主 */
const TAG_TONE: Record<LocateSource, string> = {
  av_transcript: 'bg-emerald-100 text-emerald-800 print:bg-gray-200 print:text-black',
  task_sheet: 'bg-amber-100 text-amber-800 print:bg-gray-200 print:text-black',
  observer_note: 'bg-violet-100 text-violet-800 print:bg-gray-200 print:text-black',
  lesson_plan: 'bg-orange-100 text-orange-800 print:bg-gray-200 print:text-black',
  manual_annotation: 'bg-primary/10 text-primary print:bg-gray-200 print:text-black',
};

/**
 * 单条证据：E 编号 → 时间戳 → 来源标签 → 引文 →（可选）截取本段。
 * V1.13（P1-1）：时间戳从来源标签里挪出来做成等宽 chip，放在行首——
 * 证据区从「一堆引用」变成「可按课堂进程顺读的切片」。
 * 批次 1：加全篇连续编号与来源着色；点击跳转「数据接入」原文；打印态降级为纯文本。
 */
export default function EvidenceItem({
  quote,
  source,
  timestamp,
  speaker,
  reading,
  disabled,
  seq,
  onClip,
  clipDisabled,
  clipBusy,
}: Props) {
  const tag = SOURCE_TAG[source];

  const handleClick = () => {
    if (disabled) return;
    dispatchLocate(source, quote);
  };

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled}
        data-export-keep="1"
        title={disabled ? undefined : '点击查看原文位置'}
        className={cn(
          'group/ev flex w-full items-start gap-1.5 rounded-md px-1.5 py-1 text-left transition-colors',
          disabled
            ? 'cursor-default'
            : 'cursor-pointer hover:bg-primary/[0.06] print:cursor-default print:hover:bg-transparent',
        )}
      >
        {typeof seq === 'number' && (
          <span
            data-export-keep="1"
            className="mt-px shrink-0 rounded bg-foreground/[0.06] px-1 py-px font-mono text-[10px] leading-tight tabular-nums text-foreground/70 print:bg-gray-200 print:text-black"
            title={`证据编号 E${String(seq).padStart(2, '0')}，全篇连续，可跨章节引用`}
          >
            E{String(seq).padStart(2, '0')}
          </span>
        )}
        {timestamp && (
          <span
            className={cn(
              'mt-px shrink-0 rounded px-1 py-px font-mono text-[10px] leading-tight tabular-nums',
              TIMESTAMP_TONE[source],
            )}
          >
            {timestamp}
          </span>
        )}
        {speaker && (
          <span className="mt-px shrink-0 rounded bg-muted px-1 py-px text-[10px] leading-tight text-foreground/70 print:bg-gray-200 print:text-black">
            {speaker}
          </span>
        )}
        <span className="min-w-0 flex-1 text-[11px] leading-relaxed text-muted-foreground">
          <span
            className={cn(
              'mr-1 inline-flex shrink-0 items-center rounded px-1 py-px text-[10px] font-medium print:bg-gray-200 print:text-black',
              TAG_TONE[source],
            )}
          >
            {tag}
          </span>
          {quote}
        </span>
      </button>

      {/* 批次 1：证据行接线「下载本段」——与关键事件同一接口（ffmpeg ±15s）。
          只在有时间码且调用方给了回调时出现；离线样例/无素材不渲染。 */}
      {(onClip || clipDisabled) && timestamp && (
        <div className="pl-1.5 pb-1 print:hidden" data-print-hide="1">
          <button
            type="button"
            onClick={onClip ?? undefined}
            disabled={clipBusy || clipDisabled || !onClip}
            className="inline-flex items-center gap-1 rounded-md border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
            title={
              clipDisabled
                ? '本次未上传音视频素材，暂无法截取片段'
                : `截取 ${timestamp} 前后各 15 秒的音视频片段`
            }
          >
            {clipBusy ? (
              <span className="h-2.5 w-2.5 animate-spin rounded-full border border-primary border-t-transparent" />
            ) : (
              <span className="text-[10px]">⤓</span>
            )}
            下载本段
          </button>
        </div>
      )}

      {reading && (
        <div
          data-export-keep="1"
          className="mt-0.5 mb-1 rounded-md border-l-2 border-primary/30 bg-muted/40 px-2 py-1 text-[11px] leading-relaxed text-foreground/80 print:border-l print:border-gray-400 print:bg-gray-50 print:text-black"
        >
          {reading}
        </div>
      )}
    </div>
  );
}
