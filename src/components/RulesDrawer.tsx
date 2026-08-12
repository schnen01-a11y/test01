import React from 'react';
import { BookOpen, X, CheckCircle2, ShieldCheck, Calculator } from 'lucide-react';

interface RulesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesDrawer: React.FC<RulesDrawerProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/80 backdrop-blur-xs flex justify-end">
      <div className="bg-white w-full max-w-xl h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-200 border-l border-stone-200">
        {/* Header */}
        <div className="p-4 bg-stone-900 text-white flex items-center justify-between border-b border-stone-800">
          <div className="flex items-center space-x-2">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <h2 className="text-sm font-bold font-sans">AI 회차 편성 전문가 운영 규칙 규정</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-stone-800 rounded-lg text-stone-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6 text-xs text-stone-700 leading-relaxed">
          <section className="space-y-2">
            <h3 className="font-bold text-stone-900 text-sm border-b border-stone-200 pb-1 flex items-center gap-1.5 font-sans">
              <Calculator className="w-4 h-4 text-amber-600" />
              <span>0. 용어 및 계산 규칙</span>
            </h3>
            <ul className="list-disc list-inside space-y-1 text-stone-600">
              <li>
                <strong>슬롯:</strong> 날짜 + 시간대 + 위치로 정의되는 1개 배정 단위.
              </li>
              <li>
                <strong>총 슬롯 수 계산 공식:</strong> Σ(운영일) Σ(시간대) [동시 운영 수]
              </li>
              <li>
                <strong>slot_id 규칙:</strong> <code>D&#123;일차&#125;-T&#123;HHMM&#125;-P&#123;위치&#125;</code> (예: D2-T1300-P2)
              </li>
              <li>
                <strong>프로그램 조합:</strong> 순서 무관 집합 (예: &#123;A,B&#125;와 &#123;B,A&#125;는 동일)
              </li>
              <li>
                <strong>같은 시간대 중복:</strong> 절대 금지 (동일 시간대에 같은 프로그램 2회 배정 불가)
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-stone-900 text-sm border-b border-stone-200 pb-1 flex items-center gap-1.5 font-sans">
              <ShieldCheck className="w-4 h-4 text-amber-600" />
              <span>1. 필수 조건 (1순위)</span>
            </h3>
            <ol className="list-decimal list-inside space-y-1 text-stone-600">
              <li>각 시간대 설정 수만큼 프로그램 배정</li>
              <li>동일 시간대 내 동일 프로그램 중복 배정 절대 금지</li>
              <li>동시 운영 수는 반드시 전체 프로그램 수 이하일 것 (초과 시 편성 불가 오류)</li>
              <li>담당자 목표 운영 횟수 최우선 반영</li>
            </ol>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-stone-900 text-sm border-b border-stone-200 pb-1 flex items-center gap-1.5 font-sans">
              <CheckCircle2 className="w-4 h-4 text-amber-600" />
              <span>2. 기본 원칙 & 슬롯 수정/고정(Lock)</span>
            </h3>
            <ul className="list-disc list-inside space-y-1 text-stone-600">
              <li>
                <strong>자동 균등 배분:</strong> 목표 미지정 시 전체 슬롯 / 프로그램 수 (나머지는 입력 순서대로 +1회 배정)
              </li>
              <li>
                <strong>담당자 수동 수정:</strong> 해당 슬롯만 변경 인식 후 재검증 실행
              </li>
              <li>
                <strong>슬롯 고정 (Lock 🔒):</strong> 담당자 수정 슬롯은 재편성 시 변경 대상에서 제어/보존
              </li>
              <li>
                <strong>보상 조정안 (Compensation Proposal):</strong> 수동 수정 시 목표 횟수를 복원하는 최소 1개 보상 제안 생성
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-stone-900 text-sm border-b border-stone-200 pb-1 flex items-center gap-1.5 font-sans">
              <BookOpen className="w-4 h-4 text-amber-600" />
              <span>7. 우선순위 체계</span>
            </h3>
            <div className="bg-stone-900 text-stone-200 p-3.5 rounded-xl border border-stone-800 font-medium space-y-1 text-xs">
              <div className="text-amber-400 font-bold">1순위: 필수 운영 조건 (시간대 중복 금지 등)</div>
              <div>2순위: 프로그램별 운영 횟수</div>
              <div>3순위: 날짜별 운영 횟수</div>
              <div>4순위: 시간대 분산</div>
              <div>5순위: 프로그램 조합 다양성</div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
