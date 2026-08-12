import React from 'react';
import {
  Sparkles,
  ShieldCheck,
  Zap,
  Lock,
  MessageSquare,
  CheckCircle2,
  Calendar,
  FileSpreadsheet,
  ArrowRight,
  ChevronDown,
  Clock,
  Layers,
  AlertTriangle,
  SlidersHorizontal,
  Key,
} from 'lucide-react';

interface LandingHeroProps {
  isApiKeyApproved: boolean;
  onScrollToApiKey: () => void;
  onLoadPreset: (presetKey: 'standard' | 'variable' | 'conflict') => void;
}

export const LandingHero: React.FC<LandingHeroProps> = ({
  isApiKeyApproved,
  onScrollToApiKey,
  onLoadPreset, }) => {
  return (
    <div className="space-y-6">
      {/* Main Hero Header Banner */}
      <div className="relative bg-stone-900 text-stone-100 rounded-3xl p-6 sm:p-8 lg:p-10 shadow-xl border border-stone-800 overflow-hidden">
        {/* Subtle Decorative Background Element */}
        <div className="absolute -right-16 -bottom-16 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -top-16 w-80 h-80 bg-stone-800/40 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-4xl space-y-6">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-stone-800/90 border border-amber-500/30 text-amber-400 text-xs font-semibold tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span>대학 상담센터 전용 · AI 회차 자동 편성 솔루션</span>
          </div>

          {/* Main Title */}
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
              복잡한 소규모 집단상담 회차 편성,
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500">
                AI 제약조건 최적화 엔진으로 1초 만에 완성
              </span>
            </h1>
            <p className="text-stone-300 text-xs sm:text-sm leading-relaxed max-w-2xl font-normal">
              날짜·시간대별 동시운영 제한, 동일 시간대 중복 배정 절대 방지, 프로그램별 목표 횟수 균등 배분 등
              대학 상담센터의 복잡한 운영 규칙을 완벽히 수용하여 최적의 회차표를 자동 생성합니다.
            </p>
          </div>

          {/* Quick Stats Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="bg-stone-800/70 border border-stone-700/60 rounded-xl p-3 text-left">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold text-base sm:text-lg">
                <Zap className="w-4 h-4" />
                <span>1초 완결</span>
              </div>
              <span className="text-[11px] text-stone-400 block mt-0.5">수시간 수작업 편성 즉시 해결</span>
            </div>

            <div className="bg-stone-800/70 border border-stone-700/60 rounded-xl p-3 text-left">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold text-base sm:text-lg">
                <ShieldCheck className="w-4 h-4" />
                <span>7가지 제약</span>
              </div>
              <span className="text-[11px] text-stone-400 block mt-0.5">중복 Zero & 실시간 자동 검증</span>
            </div>

            <div className="bg-stone-800/70 border border-stone-700/60 rounded-xl p-3 text-left">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold text-base sm:text-lg">
                <Lock className="w-4 h-4" />
                <span>부분 고정</span>
              </div>
              <span className="text-[11px] text-stone-400 block mt-0.5">확정 슬롯 보존 후 AI 재배정</span>
            </div>

            <div className="bg-stone-800/70 border border-stone-700/60 rounded-xl p-3 text-left">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold text-base sm:text-lg">
                <MessageSquare className="w-4 h-4" />
                <span>AI 대화형</span>
              </div>
              <span className="text-[11px] text-stone-400 block mt-0.5">자연어 명령으로 회차표 수정</span>
            </div>
          </div>

          {/* Primary Action Row */}
          <div className="pt-3 flex flex-wrap items-center gap-3">
            {!isApiKeyApproved ? (
              <button
                type="button"
                onClick={onScrollToApiKey}
                className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs sm:text-sm rounded-xl transition shadow-lg flex items-center gap-2 border border-amber-300"
              >
                <Key className="w-4 h-4" />
                <span>Gemini API Key 승인하고 시작하기</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            ) : (
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>API Key가 활성화되었습니다! 하단에서 운영 조건을 설정하세요.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4 Core Features Cards Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-stone-900 tracking-tight flex items-center gap-2">
            <span className="w-2 h-4 bg-amber-600 rounded-full" />
            <span>AI 회차 편성 시스템의 4대 핵심 강점</span>
          </h2>
          <span className="text-[11px] text-stone-500">대학 행정 맞춤 설계</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1 */}
          <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs space-y-2.5 hover:border-amber-400/60 transition group">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 flex items-center justify-center font-bold">
              <Zap className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="font-bold text-xs sm:text-sm text-stone-900 group-hover:text-amber-800 transition">
                1. 지능형 제약조건 최적화
              </h3>
              <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                시간대별 동시운영 수 차등 설정(10시 2개, 13시 3개 등) 및 동일 시간대 동일 프로그램 중복 배정을 절대 금지합니다.
              </p>
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs space-y-2.5 hover:border-amber-400/60 transition group">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 flex items-center justify-center font-bold">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="font-bold text-xs sm:text-sm text-stone-900 group-hover:text-amber-800 transition">
                2. 조건 충돌 자동 진단
              </h3>
              <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                전체 슬롯 대비 목표 횟수 초과 시, 원인을 정밀 분석(섹션 10 프로토콜)하고 비례 자동 조정안을 대안으로 제안합니다.
              </p>
            </div>
          </div>

          {/* Card 3 */}
          <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs space-y-2.5 hover:border-amber-400/60 transition group">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 flex items-center justify-center font-bold">
              <Lock className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="font-bold text-xs sm:text-sm text-stone-900 group-hover:text-amber-800 transition">
                3. 슬롯 부분 고정(Lock)
              </h3>
              <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                상담사 및 장소가 확정된 회차는 클릭 한 번으로 고정(Lock)하고, 남은 슬롯만 AI가 똑똑하게 재편성합니다.
              </p>
            </div>
          </div>

          {/* Card 4 */}
          <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs space-y-2.5 hover:border-amber-400/60 transition group">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 flex items-center justify-center font-bold">
              <FileSpreadsheet className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="font-bold text-xs sm:text-sm text-stone-900 group-hover:text-amber-800 transition">
                4. 행정 연동 & 표준 출력
              </h3>
              <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                완성된 편성표는 엑셀(CSV) 다운로드, 인쇄/PDF 저장, 표준 JSON 및 상세 편성 사유 리포트로 출력할 수 있습니다.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Step Workflow Guide */}
      <div className="bg-stone-900 text-white rounded-2xl p-6 border border-stone-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-800 pb-3">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-4 bg-amber-500 rounded-full" />
            <h3 className="font-bold text-sm tracking-tight text-stone-100">
              쉬운 사용 방법 (3-Step Quick Guide)
            </h3>
          </div>
          <span className="text-[11px] text-stone-400">누구나 3단계로 간편하게 사용</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {/* Step 1 */}
          <div className="bg-stone-800/80 p-4 rounded-xl border border-stone-700/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-md font-bold text-[10px]">
                STEP 1
              </span>
              <Key className="w-4 h-4 text-amber-400" />
            </div>
            <h4 className="font-bold text-stone-100 text-xs">Gemini API Key 승인</h4>
            <p className="text-stone-300 leading-relaxed text-[11px]">
              아래 카드에서 본인의 Gemini API Key를 입력 후 [유효성 확인 및 승인]을 클릭합니다. (서버/DB 저장 없는 안심 세션)
            </p>
          </div>

          {/* Step 2 */}
          <div className="bg-stone-800/80 p-4 rounded-xl border border-stone-700/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-md font-bold text-[10px]">
                STEP 2
              </span>
              <SlidersHorizontal className="w-4 h-4 text-amber-400" />
            </div>
            <h4 className="font-bold text-stone-100 text-xs">운영 조건 설정 & 예시 선택</h4>
            <p className="text-stone-300 leading-relaxed text-[11px]">
              운영 날짜, 시간대, 동시 운영 수, 프로그램 및 목표 횟수를 설정하거나 상단 표준 예시 버튼을 클릭합니다.
            </p>
          </div>

          {/* Step 3 */}
          <div className="bg-stone-800/80 p-4 rounded-xl border border-stone-700/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-md font-bold text-[10px]">
                STEP 3
              </span>
              <CheckCircle2 className="w-4 h-4 text-amber-400" />
            </div>
            <h4 className="font-bold text-stone-100 text-xs">AI 자동 편성 & 엑셀/대화형 수정</h4>
            <p className="text-stone-300 leading-relaxed text-[11px]">
              1초 만에 완성된 회차표를 확인하고 슬롯 고정/AI 재배정, 자연어 대화 수정, 엑셀 다운로드를 수행합니다.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
