import React from 'react';
import { Lightbulb, Check } from 'lucide-react';

interface ReasonsViewProps {
  reasons: string[];
}

export const ReasonsView: React.FC<ReasonsViewProps> = ({ reasons }) => {
  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-4">
      <div className="border-b border-stone-100 pb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2 font-sans tracking-tight">
          <span className="w-6 h-6 rounded-md bg-stone-900 text-amber-400 text-xs font-bold flex items-center justify-center border border-amber-500/30">
            ⑤
          </span>
          <span>편성 이유 (AI 의사결정 근거)</span>
        </h3>
        <Lightbulb className="w-4 h-4 text-amber-600" />
      </div>

      <div className="space-y-2">
        {reasons.map((reason, idx) => (
          <div key={idx} className="flex items-start space-x-2.5 p-3 bg-stone-50/80 rounded-xl border border-stone-200/80 text-xs text-stone-900 font-medium">
            <span className="p-0.5 bg-stone-900 text-amber-400 rounded-md shrink-0 mt-0.5 border border-amber-500/30">
              <Check className="w-3 h-3" />
            </span>
            <span className="leading-relaxed">{reason}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
