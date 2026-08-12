import React from 'react';
import { ScheduleResult, ProgramSummary } from '../types';
import { Calculator, Calendar, Clock, Layers, Hash, CheckCircle, Info } from 'lucide-react';

interface ScheduleSummaryViewProps {
  schedule: ScheduleResult;
}

export const ScheduleSummaryView: React.FC<ScheduleSummaryViewProps> = ({ schedule }) => {
  const { meta, summary, isApprovedConflict } = schedule;

  // Format concurrency text
  const concurrencyText =
    typeof meta.concurrency === 'object' && meta.concurrency !== null
      ? Object.entries(meta.concurrency)
          .map(([t, count]) => `${t}: ${count}개`)
          .join(', ')
      : '동일 수';

  return (
    <div className="space-y-6">
      {/* Approved Conflict Banner if applicable */}
      {isApprovedConflict && (
        <div className="p-3 bg-amber-600 text-stone-950 rounded-xl font-bold text-xs flex items-center gap-2 shadow-xs border border-amber-400">
          <span>⚠️ 담당자 승인 하에 조건 충돌 상태로 편성됨</span>
        </div>
      )}

      {/* ① 편성 요약 */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-4">
        <div className="border-b border-stone-100 pb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2 font-sans tracking-tight">
            <span className="w-6 h-6 rounded-md bg-stone-900 text-amber-400 text-xs font-bold flex items-center justify-center border border-amber-500/30">
              ①
            </span>
            <span>편성 요약</span>
          </h3>
          <span className="text-xs text-stone-400 font-mono">버전 v{meta.version}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 text-xs">
          <div className="p-3 bg-stone-50/80 rounded-xl border border-stone-200/60">
            <span className="text-stone-400 text-[11px] block flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-amber-600" /> 운영 건명 / 기간
            </span>
            <span className="font-bold text-stone-900 block truncate mt-1">{meta.title}</span>
            <span className="text-[11px] text-stone-500">{meta.period || `${meta.days}일간`}</span>
          </div>

          <div className="p-3 bg-stone-50/80 rounded-xl border border-stone-200/60">
            <span className="text-stone-400 text-[11px] block flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-amber-600" /> 프로그램 / 시간대
            </span>
            <span className="font-bold text-stone-900 block mt-1">
              프로그램 {meta.programs.length}개 / 시간대 {meta.times.length}개
            </span>
            <span className="text-[11px] text-stone-500 truncate block">{meta.times.join(', ')}</span>
          </div>

          <div className="p-3 bg-stone-50/80 rounded-xl border border-stone-200/60">
            <span className="text-stone-400 text-[11px] block flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-600" /> 동시 운영 수
            </span>
            <span className="font-bold text-stone-900 block mt-1 truncate">{concurrencyText}</span>
          </div>

          <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200/80">
            <span className="text-amber-800 font-semibold text-[11px] block flex items-center gap-1">
              <Calculator className="w-3.5 h-3.5 text-amber-600" /> 총 슬롯 수 (0-1 공식)
            </span>
            <span className="font-extrabold text-stone-900 text-base block mt-0.5">
              {meta.total_slots}슬롯
            </span>
            <span className="text-[10px] text-amber-800 font-mono block">
              {meta.days}일 × {meta.times.length}시간대 = {meta.total_slots}
            </span>
          </div>
        </div>
      </div>

      {/* ② 프로그램별 운영 횟수 */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-4">
        <div className="border-b border-stone-100 pb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2 font-sans tracking-tight">
            <span className="w-6 h-6 rounded-md bg-stone-900 text-amber-400 text-xs font-bold flex items-center justify-center border border-amber-500/30">
              ②
            </span>
            <span>프로그램별 운영 횟수</span>
          </h3>
          <span className="text-xs text-stone-500">목표 vs 실제 배정 현황</span>
        </div>

        <div className="border border-stone-200/80 rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-700 font-bold border-b border-stone-200">
              <tr>
                <th className="p-3">프로그램</th>
                <th className="p-3 text-right">목표 운영 횟수</th>
                <th className="p-3 text-right">실제 편성 횟수</th>
                <th className="p-3 text-right">차이</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/60 font-medium bg-white">
              {summary.map((item) => (
                <tr key={item.programCode} className="hover:bg-stone-50/80 transition">
                  <td className="p-3 font-bold text-stone-900 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-stone-900 text-amber-400 text-[11px] font-bold flex items-center justify-center border border-amber-500/30">
                      {item.programCode}
                    </span>
                    <span>{item.program}</span>
                  </td>
                  <td className="p-3 text-right text-stone-600">
                    {item.isAutoEquallyDistributed ? (
                      <span className="text-stone-600 bg-stone-100/90 px-2 py-0.5 rounded text-[11px]">
                        자동 균등 배분 ({item.targetCount}회)
                      </span>
                    ) : (
                      <span className="font-semibold text-stone-800">{item.targetCount}회</span>
                    )}
                  </td>
                  <td className="p-3 text-right font-bold text-amber-800">{item.actualCount}회</td>
                  <td className="p-3 text-right">
                    {item.difference === 0 ? (
                      <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60">
                        0 (일치)
                      </span>
                    ) : (
                      <span
                        className={`font-bold px-2 py-0.5 rounded border ${
                          item.difference > 0
                            ? 'text-amber-800 bg-amber-50 border-amber-200'
                            : 'text-red-700 bg-red-50 border-red-200'
                        }`}
                      >
                        {item.difference > 0 ? `+${item.difference}` : item.difference}회
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
