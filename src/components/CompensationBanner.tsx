import React from 'react';
import { CompensationProposal } from '../types';
import { Sparkles, ArrowRight, Check, X } from 'lucide-react';

interface CompensationBannerProps {
  proposal: CompensationProposal;
  onApply: () => void;
  onDismiss: () => void;
}

export const CompensationBanner: React.FC<CompensationBannerProps> = ({
  proposal,
  onApply,
  onDismiss,
}) => {
  return (
    <div className="bg-stone-900 text-white rounded-2xl p-4 shadow-xl border border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in slide-in-from-top-3 duration-200">
      <div className="flex items-start space-x-3">
        <div className="p-2 bg-stone-800 text-amber-400 border border-amber-500/30 rounded-xl shrink-0 mt-0.5">
          <Sparkles className="w-4 h-4 text-amber-400" />
        </div>
        <div className="text-xs space-y-0.5">
          <span className="font-bold text-amber-400 block font-sans">AI 보상 제안 (Compensation Proposal)</span>
          <p className="text-stone-200 leading-relaxed">{proposal.reason}</p>
        </div>
      </div>

      <div className="flex items-center space-x-2 shrink-0">
        <button
          onClick={onApply}
          className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs rounded-xl shadow-xs flex items-center space-x-1.5 transition"
        >
          <Check className="w-3.5 h-3.5" />
          <span>보상 조정 적용</span>
        </button>

        <button
          onClick={onDismiss}
          className="p-1.5 text-stone-400 hover:text-stone-200 rounded-lg transition"
          title="닫기"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
