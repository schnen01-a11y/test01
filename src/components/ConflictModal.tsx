import React from 'react';
import { ConflictProtocolData } from '../types';
import { AlertTriangle, CheckCircle2, SlidersHorizontal, ArrowRight, ShieldAlert } from 'lucide-react';

interface ConflictModalProps {
  conflictData: ConflictProtocolData;
  onApplyAdjustment: (recommendedTargets: Record<string, number>) => void;
  onEditConditions: () => void;
  onProceedWithConflict: () => void;
}

export const ConflictModal: React.FC<ConflictModalProps> = ({
  conflictData,
  onApplyAdjustment,
  onEditConditions,
  onProceedWithConflict,
}) => {
  const handleApply = () => {
    const targets: Record<string, number> = {};
    for (const adj of conflictData.recommendedAdjustments) {
      targets[adj.programCode] = adj.recommended;
    }
    onApplyAdjustment(targets);
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white max-w-xl w-full rounded-2xl shadow-2xl border border-stone-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-stone-900 text-white p-5 flex items-center space-x-3 border-b border-amber-500/40">
          <div className="p-2 bg-amber-500/20 border border-amber-500/30 rounded-xl">
            <AlertTriangle className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold font-sans text-stone-100">편성 조건 충돌 (Condition Conflict Protocol)</h2>
            <p className="text-xs text-amber-300">
              섹션 10 프로토콜: 입력 조건 간 합계 불일치로 편성을 계속할 수 없습니다.
            </p>
          </div>
        </div>

        <div className="p-6 space-y-5 text-xs text-stone-700">
          {/* Summary Box */}
          <div className="grid grid-cols-3 gap-3 text-center bg-stone-50/80 p-3.5 rounded-xl border border-stone-200 font-semibold">
            <div>
              <span className="text-stone-500 text-[11px] block">가능한 전체 슬롯</span>
              <span className="text-base font-bold text-stone-900">{conflictData.totalAvailableSlots}회</span>
            </div>
            <div>
              <span className="text-stone-500 text-[11px] block">입력된 목표 합계</span>
              <span className="text-base font-bold text-stone-900">{conflictData.totalTargetSum}회</span>
            </div>
            <div>
              <span className="text-stone-500 text-[11px] block">차이</span>
              <span className={`text-base font-bold ${conflictData.difference > 0 ? 'text-red-700' : 'text-amber-800'}`}>
                {conflictData.difference > 0 ? `+${conflictData.difference}` : conflictData.difference}회
              </span>
            </div>
          </div>

          {/* Problem Explanation */}
          <div className="bg-red-50/80 border border-red-200 rounded-xl p-3.5 text-red-900 space-y-1">
            <div className="font-bold flex items-center gap-1.5 text-red-950">
              <ShieldAlert className="w-4 h-4 text-red-700" />
              <span>충돌 원인</span>
            </div>
            <p className="leading-relaxed">{conflictData.problemDescription}</p>
          </div>

          {/* Recommended Adjustment Table */}
          {conflictData.recommendedAdjustments.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-bold text-stone-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-amber-600" />
                <span>추천 조정안 (목표 횟수가 많은 프로그램 비례 조정)</span>
              </h3>
              <div className="border border-stone-200/80 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-700 font-bold border-b border-stone-200">
                    <tr>
                      <th className="p-2.5">프로그램</th>
                      <th className="p-2.5 text-center">기존 목표</th>
                      <th className="p-2.5 text-center">조정 제안</th>
                      <th className="p-2.5 text-center">변화</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200/60 bg-white font-medium">
                    {conflictData.recommendedAdjustments.map((adj) => (
                      <tr key={adj.programCode}>
                        <td className="p-2.5 font-semibold text-stone-900">
                          {adj.name} ({adj.programCode})
                        </td>
                        <td className="p-2.5 text-center text-stone-500 line-through">{adj.original}회</td>
                        <td className="p-2.5 text-center font-bold text-amber-800">{adj.recommended}회</td>
                        <td className="p-2.5 text-center">
                          {adj.recommended - adj.original < 0 ? (
                            <span className="text-red-700 font-bold">{adj.recommended - adj.original}회</span>
                          ) : (
                            <span className="text-stone-400">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Prompt Section 10 Manager Choice Question */}
          <div className="p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-xl text-amber-950 font-semibold leading-relaxed">
            &ldquo;위 조정안을 적용할까요, 조건을 직접 수정하시겠습니까, 아니면 조건 충돌을 감수하고 현재 상태로 진행하시겠습니까?&rdquo;
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 pt-2">
            <button
              onClick={handleApply}
              className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 text-amber-400 font-bold rounded-xl flex items-center justify-center space-x-2 shadow-xs transition border border-amber-500/30"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>1. 위 추천 조정안 적용하기</span>
            </button>

            <button
              onClick={onEditConditions}
              className="w-full py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold rounded-xl flex items-center justify-center space-x-2 transition border border-stone-300"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>2. 조건을 직접 수정하기</span>
            </button>

            <button
              onClick={onProceedWithConflict}
              className="w-full py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-950 font-bold rounded-xl flex items-center justify-center space-x-2 transition border border-amber-300"
            >
              <AlertTriangle className="w-4 h-4 text-amber-700" />
              <span>3. 조건 충돌을 감수하고 현재 상태로 진행</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
