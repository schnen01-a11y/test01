import React from 'react';
import { Calendar, Sparkles, BookOpen, RotateCcw, FileSpreadsheet } from 'lucide-react';

interface HeaderProps {
  onLoadPreset: (presetKey: 'standard' | 'variable' | 'conflict') => void;
  onOpenRules: () => void;
  title?: string;
  isApiKeyApproved?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ onLoadPreset, onOpenRules, title, isApiKeyApproved }) => {
  const handlePresetClick = (presetKey: 'standard' | 'variable' | 'conflict') => {
    if (!isApiKeyApproved) {
      alert('Gemini API Key 승인이 필요합니다.\n상단의 "Gemini API Key 활성화 및 승인" 카드에서 Key를 승인받으신 후 사용하실 수 있습니다.');
      return;
    }
    onLoadPreset(presetKey);
  };

  const handleRulesClick = () => {
    if (!isApiKeyApproved) {
      alert('Gemini API Key 승인이 필요합니다.\n상단의 "Gemini API Key 활성화 및 승인" 카드에서 Key를 승인받으신 후 사용하실 수 있습니다.');
      return;
    }
    onOpenRules();
  };

  return (
    <header className="bg-stone-900 text-stone-100 border-b border-stone-800 sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center space-x-3.5">
          <div className="w-10 h-10 rounded-lg bg-stone-800 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-xs shrink-0">
            <Sparkles className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white font-sans">AI 회차 편성 전문가</h1>
              <span className="text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-md tracking-wider">
                대학 소규모 집단상담
              </span>
              {isApiKeyApproved ? (
                <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-md tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Gemini API 승인됨
                </span>
              ) : (
                <span className="text-[10px] font-semibold bg-amber-500/10 text-amber-400/80 border border-amber-500/20 px-2 py-0.5 rounded-md tracking-wider flex items-center gap-1">
                  🔒 Key 승인 필요
                </span>
              )}
            </div>
            <p className="text-xs text-stone-400 truncate max-w-md mt-0.5">
              {title || '운영 조건 분석 기반 자동 회차 편성 및 2단계 신청/대기 관리 시스템'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2.5">
          {/* Preset Buttons */}
          <div className="hidden md:flex items-center bg-stone-800/90 p-1 rounded-lg border border-stone-700/80 text-xs">
            <span className="text-stone-400 px-2 font-medium">예시 불러오기:</span>
            <button
              onClick={() => handlePresetClick('standard')}
              className={`px-2.5 py-1 rounded-md text-stone-200 hover:bg-stone-700 hover:text-white transition font-medium ${
                !isApiKeyApproved ? 'opacity-50 cursor-not-allowed' : ''
              }`}
              title={isApiKeyApproved ? '3일 / 3시간대 / 동시2개 / 4개 프로그램 표준 예시' : 'API Key 승인 필요'}
            >
              표준 18슬롯
            </button>
            <button
              onClick={() => handlePresetClick('variable')}
              className={`px-2.5 py-1 rounded-md text-stone-200 hover:bg-stone-700 hover:text-white transition font-medium ${
                !isApiKeyApproved ? 'opacity-50 cursor-not-allowed' : ''
              }`}
              title={isApiKeyApproved ? '시간대별 동시운영 수 차등 예시' : 'API Key 승인 필요'}
            >
              시간대별 차등
            </button>
            <button
              onClick={() => handlePresetClick('conflict')}
              className={`px-2.5 py-1 text-amber-400 hover:bg-amber-500/20 rounded-md transition font-semibold ${
                !isApiKeyApproved ? 'opacity-50 cursor-not-allowed' : ''
              }`}
              title={isApiKeyApproved ? '섹션 14 입력 예시 (36회 목표 vs 18슬롯 충돌 사례)' : 'API Key 승인 필요'}
            >
              조건 충돌 예시
            </button>
          </div>

          <button
            onClick={handleRulesClick}
            className={`flex items-center gap-1.5 px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 hover:text-white text-xs font-medium rounded-lg border border-stone-700 transition shadow-xs ${
              !isApiKeyApproved ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
            <span>운영 규칙 규정</span>
          </button>
        </div>
      </div>
    </header>
  );
};
