import React from 'react';
import { ValidationResult, ValidationItem } from '../types';
import { CheckCircle2, AlertTriangle, XCircle, MinusCircle, ShieldCheck } from 'lucide-react';

interface ValidationViewProps {
  validation: ValidationResult;
}

export const ValidationView: React.FC<ValidationViewProps> = ({ validation }) => {
  const renderBadge = (item: ValidationItem, passText: string, warnText: string, failText: string) => {
    switch (item.status) {
      case 'pass':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-bold rounded-lg text-xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>✅ {passText}</span>
          </span>
        );
      case 'warn':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-900 border border-amber-300 font-bold rounded-lg text-xs">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
            <span>⚠️ {warnText}</span>
          </span>
        );
      case 'fail':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 text-red-800 border border-red-200/80 font-bold rounded-lg text-xs">
            <XCircle className="w-3.5 h-3.5 text-red-600" />
            <span>❌ {failText}</span>
          </span>
        );
      case 'na':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-100 text-stone-500 font-medium rounded-lg text-xs border border-stone-200">
            <MinusCircle className="w-3.5 h-3.5 text-stone-400" />
            <span>(해당 없음)</span>
          </span>
        );
      case 'off':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-100 text-stone-500 font-medium rounded-lg text-xs border border-stone-200">
            <MinusCircle className="w-3.5 h-3.5 text-stone-400" />
            <span>(OFF)</span>
          </span>
        );
    }
  };

  const checklist = [
    {
      title: '전체 슬롯 수',
      item: validation.totalSlots,
      passText: '충족',
      warnText: '부분 충족',
      failText: '미충족',
    },
    {
      title: '프로그램별 운영 횟수',
      item: validation.programCounts,
      passText: '충족',
      warnText: '부분 충족',
      failText: '미충족',
    },
    {
      title: '날짜별 운영 횟수',
      item: validation.dateCounts,
      passText: '충족',
      warnText: '부분 충족',
      failText: '미충족',
    },
    {
      title: '동일 시간대 프로그램 중복',
      item: validation.noDuplicateInTimeSlot,
      passText: '없음 (정상)',
      warnText: '중복 발생',
      failText: '중복 존재',
    },
    {
      title: '시간대 분산',
      item: validation.timeDispersion,
      passText: '양호',
      warnText: '일부 편중',
      failText: '편중 심함',
    },
    {
      title: '프로그램 조합 다양성',
      item: validation.combinationDiversity,
      passText: '양호',
      warnText: '일부 반복',
      failText: '반복 심함',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-4">
      <div className="border-b border-stone-100 pb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2 font-sans tracking-tight">
          <span className="w-6 h-6 rounded-md bg-stone-900 text-amber-400 text-xs font-bold flex items-center justify-center border border-amber-500/30">
            ④
          </span>
          <span>편성 검증 결과 (섹션 9 재검산)</span>
        </h3>
        <span className="text-xs text-stone-500 flex items-center gap-1">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>자기 검증 루프 완료</span>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {checklist.map((c) => (
          <div
            key={c.title}
            className="p-3 bg-stone-50/80 rounded-xl border border-stone-200/80 flex items-center justify-between"
          >
            <span className="text-xs font-bold text-stone-800">{c.title}</span>
            <div>{renderBadge(c.item, c.passText, c.warnText, c.failText)}</div>
          </div>
        ))}
      </div>

      {/* Warnings / Fail Details */}
      {checklist.some((c) => c.item.details && c.item.details.length > 0) && (
        <div className="p-3.5 bg-amber-50 border border-amber-200/80 rounded-xl space-y-1 text-xs text-amber-950">
          <span className="font-bold block">⚠️ 세부 주의사항:</span>
          <ul className="list-disc list-inside space-y-0.5 text-[11px]">
            {checklist.flatMap(
              (c) =>
                c.item.details?.map((d, idx) => (
                  <li key={`${c.title}-${idx}`}>
                    <strong>{c.title}:</strong> {d}
                  </li>
                )) || []
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
