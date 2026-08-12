import React, { useState, useEffect } from 'react';
import { ScheduleInput, ProgramItem } from '../types';
import { calculateTotalSlots } from '../lib/scheduler';
import {
  Calendar,
  Clock,
  Layers,
  ListPlus,
  Trash2,
  Sliders,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Play,
  Calculator,
  Lock,
} from 'lucide-react';

interface InputPanelProps {
  input: ScheduleInput;
  onChangeInput: (newInput: ScheduleInput) => void;
  onSubmit: () => void;
  isGenerating: boolean;
  isApiKeyApproved?: boolean;
}

export const InputPanel: React.FC<InputPanelProps> = ({
  input,
  onChangeInput,
  onSubmit,
  isGenerating,
  isApiKeyApproved = false,
}) => {
  const [newTimeInput, setNewTimeInput] = useState('');
  const [showDailyTargets, setShowDailyTargets] = useState(false);

  const { totalSlots, formulaText } = calculateTotalSlots(input);

  // Auto program code generator
  const getNextProgramCode = () => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const usedCodes = new Set(input.programs.map((p) => p.code));
    for (let i = 0; i < alphabet.length; i++) {
      if (!usedCodes.has(alphabet[i])) return alphabet[i];
    }
    return `P${input.programs.length + 1}`;
  };

  const handleAddProgram = () => {
    const code = getNextProgramCode();
    const newProg: ProgramItem = {
      id: `prog-${Date.now()}`,
      code,
      name: `${code} 신규 집단상담 프로그램`,
      targetCount: null,
    };
    onChangeInput({
      ...input,
      programs: [...input.programs, newProg],
    });
  };

  const handleRemoveProgram = (id: string) => {
    if (input.programs.length <= 1) {
      alert('최소 1개 이상의 프로그램이 필요합니다.');
      return;
    }
    onChangeInput({
      ...input,
      programs: input.programs.filter((p) => p.id !== id),
    });
  };

  const handleProgramChange = (id: string, field: keyof ProgramItem, value: any) => {
    onChangeInput({
      ...input,
      programs: input.programs.map((p) => (p.id === id ? { ...p, [field]: value } : p)),
    });
  };

  const handleAddTimeSlot = () => {
    if (!newTimeInput.trim()) return;
    let formatted = newTimeInput.trim();
    if (!formatted.includes(':')) {
      if (formatted.length === 2) formatted = `${formatted}:00`;
      else if (formatted.length === 4) formatted = `${formatted.slice(0, 2)}:${formatted.slice(2)}`;
    }
    if (input.timeSlots.includes(formatted)) {
      alert('이미 등록된 시간대입니다.');
      return;
    }
    const updated = [...input.timeSlots, formatted].sort();
    onChangeInput({
      ...input,
      timeSlots: updated,
      customConcurrency: {
        ...input.customConcurrency,
        [formatted]: input.commonConcurrency || 1,
      },
    });
    setNewTimeInput('');
  };

  const handleRemoveTimeSlot = (time: string) => {
    if (input.timeSlots.length <= 1) {
      alert('최소 1개 이상의 시간대가 필요합니다.');
      return;
    }
    const updated = input.timeSlots.filter((t) => t !== time);
    const newCustom = { ...input.customConcurrency };
    delete newCustom[time];
    onChangeInput({
      ...input,
      timeSlots: updated,
      customConcurrency: newCustom,
    });
  };

  // Calculate sum of custom target counts
  const customTargetSum = input.programs.reduce(
    (sum, p) => sum + (p.targetCount !== null ? p.targetCount : 0),
    0
  );

  const hasAnyCustomTarget = input.programs.some((p) => p.targetCount !== null);

  return (
    <div className={`bg-white rounded-2xl border border-stone-200 shadow-xs p-6 sm:p-7 space-y-6 relative ${!isApiKeyApproved ? 'opacity-75' : ''}`}>
      {!isApiKeyApproved && (
        <div className="bg-amber-500/10 border border-amber-500/30 text-amber-950 rounded-xl p-4 flex items-center justify-between gap-3 animate-in fade-in duration-200">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-amber-500/20 rounded-lg text-amber-700 shrink-0">
              <Lock className="w-5 h-5 text-amber-800" />
            </div>
            <div>
              <span className="font-bold text-stone-900 block text-xs">🔒 Gemini API Key 승인 필요</span>
              <p className="text-[11px] text-stone-600 mt-0.5">
                상단의 "Gemini API Key 활성화 및 승인" 카드에서 API Key를 유효성 확인 후 승인받으셔야 모든 운영 조건 설정 및 자동 회차 편성 기능을 이용하실 수 있습니다.
              </p>
            </div>
          </div>
        </div>
      )}

      <fieldset disabled={!isApiKeyApproved} className="contents space-y-6">
      <div className="flex items-center justify-between border-b border-stone-100 pb-4">
        <div>
          <div className="w-7 h-0.5 bg-amber-600 mb-2"></div>
          <h2 className="text-base font-bold text-stone-900 flex items-center gap-2 font-sans tracking-tight">
            <Sliders className="w-4 h-4 text-amber-600" />
            <span>운영 조건 입력 (담당자 설정)</span>
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            운영 기간, 시간대, 프로그램 목록 및 운영 횟수를 입력하여 자동 회차 편성을 실행합니다.
          </p>
        </div>
        <div className="bg-amber-50/80 border border-amber-200/80 rounded-xl px-3.5 py-1.5 text-xs text-amber-900 font-medium flex items-center gap-2 shrink-0">
          <Calculator className="w-4 h-4 text-amber-600" />
          <span className="font-semibold">총 슬롯: {totalSlots}개</span>
        </div>
      </div>

      {/* 1. Basic Info & Dates */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">운영 건명</label>
          <input
            type="text"
            value={input.title}
            onChange={(e) => onChangeInput({ ...input, title: e.target.value })}
            className="w-full text-xs px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 text-stone-900 transition"
            placeholder="예: 2026학년도 2학기 소규모 집단상담"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            시작 일자 (선택)
          </label>
          <input
            type="date"
            value={input.startDate || ''}
            onChange={(e) =>
              onChangeInput({ ...input, startDate: e.target.value ? e.target.value : null })
            }
            className="w-full text-xs px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 text-stone-900 transition"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            운영일 수: <span className="text-amber-700 font-bold">{input.days}일</span>
          </label>
          <input
            type="range"
            min="1"
            max="10"
            value={input.days}
            onChange={(e) => onChangeInput({ ...input, days: parseInt(e.target.value, 10) })}
            className="w-full accent-amber-600 cursor-pointer mt-1"
          />
        </div>
      </div>

      {/* 2. Time Slots & Concurrency */}
      <div className="space-y-3 bg-stone-50/70 p-4 rounded-xl border border-stone-200/80">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/80 pb-2.5">
          <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-amber-600" />
            <span>시간대 및 시간대별 동시 운영 프로그램 수</span>
          </label>
          <div className="flex items-center space-x-2 text-xs">
            <label className="inline-flex items-center text-stone-700 cursor-pointer">
              <input
                type="radio"
                name="concurrencyMode"
                checked={input.concurrencyMode === 'common'}
                onChange={() => onChangeInput({ ...input, concurrencyMode: 'common' })}
                className="text-amber-600 focus:ring-amber-500"
              />
              <span className="ml-1.5 font-medium">전체 시간대 공통</span>
            </label>
            <label className="inline-flex items-center text-stone-700 cursor-pointer ml-3">
              <input
                type="radio"
                name="concurrencyMode"
                checked={input.concurrencyMode === 'custom'}
                onChange={() => onChangeInput({ ...input, concurrencyMode: 'custom' })}
                className="text-amber-600 focus:ring-amber-500"
              />
              <span className="ml-1.5 font-medium">시간대별 개별 설정</span>
            </label>
          </div>
        </div>

        {/* Common Concurrency Setting */}
        {input.concurrencyMode === 'common' ? (
          <div className="flex items-center gap-3 text-xs">
            <span className="font-medium text-stone-700">전체 시간대 동시 운영 수:</span>
            <select
              value={input.commonConcurrency}
              onChange={(e) =>
                onChangeInput({ ...input, commonConcurrency: parseInt(e.target.value, 10) })
              }
              className="px-3 py-1.5 border border-stone-300 rounded-md font-bold text-stone-900 bg-white focus:ring-2 focus:ring-amber-500/40"
            >
              {[1, 2, 3, 4, 5, 6].map((num) => (
                <option key={num} value={num}>
                  {num}개 동시 운영
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 text-xs">
            {input.timeSlots.map((time) => (
              <div
                key={time}
                className="flex items-center justify-between bg-white border border-stone-200 p-2 rounded-lg"
              >
                <span className="font-semibold text-stone-800">{time}</span>
                <select
                  value={input.customConcurrency[time] || 1}
                  onChange={(e) =>
                    onChangeInput({
                      ...input,
                      customConcurrency: {
                        ...input.customConcurrency,
                        [time]: parseInt(e.target.value, 10),
                      },
                    })
                  }
                  className="px-2 py-1 text-xs border border-stone-300 rounded focus:ring-1 focus:ring-amber-500 font-bold text-stone-900 bg-white"
                >
                  {[1, 2, 3, 4, 5, 6].map((num) => (
                    <option key={num} value={num}>
                      {num}개
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}

        {/* Time Slot Tags */}
        <div className="flex flex-wrap items-center gap-2 pt-2">
          {input.timeSlots.map((time) => (
            <span
              key={time}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-stone-300 rounded-full text-xs font-semibold text-stone-800 shadow-2xs"
            >
              <span>{time}</span>
              <button
                onClick={() => handleRemoveTimeSlot(time)}
                className="text-stone-400 hover:text-red-500 transition"
                title="시간대 삭제"
              >
                &times;
              </button>
            </span>
          ))}

          <div className="flex items-center gap-1">
            <input
              type="text"
              placeholder="10:00"
              value={newTimeInput}
              onChange={(e) => setNewTimeInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddTimeSlot()}
              className="w-20 text-xs px-2 py-1 border border-stone-300 rounded-lg focus:ring-1 focus:ring-amber-500 bg-white"
            />
            <button
              onClick={handleAddTimeSlot}
              className="px-2.5 py-1 bg-stone-900 text-stone-100 rounded-lg text-xs font-medium hover:bg-stone-800 transition"
            >
              + 추가
            </button>
          </div>
        </div>
      </div>

      {/* 3. Program List & Target Runs */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-stone-100 pb-2">
          <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-amber-600" />
            <span>프로그램 목록 및 목표 운영 횟수 설정</span>
          </label>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowDailyTargets(!showDailyTargets)}
              className="text-xs text-amber-700 font-medium hover:underline"
            >
              {showDailyTargets ? '날짜별 목표 숨기기' : '+ 날짜별 목표 설정'}
            </button>
            <button
              onClick={handleAddProgram}
              className="flex items-center gap-1 px-2.5 py-1 bg-amber-50/80 text-amber-900 border border-amber-200 hover:bg-amber-100 rounded-lg text-xs font-semibold transition"
            >
              <ListPlus className="w-3.5 h-3.5 text-amber-700" />
              <span>프로그램 추가</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {input.programs.map((prog, idx) => (
            <div
              key={prog.id}
              className="flex flex-col md:flex-row md:items-center justify-between gap-2 p-3 bg-white border border-stone-200 rounded-xl hover:border-amber-300 transition"
            >
              <div className="flex items-center gap-2 flex-1">
                <span className="w-7 h-7 rounded-lg bg-stone-900 text-amber-400 font-bold text-xs flex items-center justify-center shrink-0 border border-amber-500/30">
                  {prog.code}
                </span>
                <input
                  type="text"
                  value={prog.name}
                  onChange={(e) => handleProgramChange(prog.id, 'name', e.target.value)}
                  className="flex-1 text-xs px-3 py-1.5 border border-stone-300 rounded-lg focus:ring-1 focus:ring-amber-500 font-medium text-stone-900"
                  placeholder="프로그램명 입력"
                />
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 text-xs">
                  <span className="text-stone-500 whitespace-nowrap">목표 횟수:</span>
                  <input
                    type="number"
                    min="0"
                    placeholder="자동 균등"
                    value={prog.targetCount !== null ? prog.targetCount : ''}
                    onChange={(e) => {
                      const val = e.target.value === '' ? null : parseInt(e.target.value, 10);
                      handleProgramChange(prog.id, 'targetCount', val);
                    }}
                    className="w-20 text-xs px-2 py-1 border border-stone-300 rounded-lg font-bold text-stone-900 text-center focus:ring-1 focus:ring-amber-500"
                  />
                  <span className="text-stone-400">회</span>
                </div>

                <button
                  onClick={() => handleRemoveProgram(prog.id)}
                  className="p-1 text-stone-400 hover:text-red-500 transition rounded"
                  title="프로그램 삭제"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Optional Daily Targets Sub-row */}
              {showDailyTargets && (
                <div className="w-full pt-2 border-t border-stone-100 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-stone-500 font-medium">날짜별 목표:</span>
                  {Array.from({ length: input.days }, (_, i) => i + 1).map((dIdx) => (
                    <div key={dIdx} className="flex items-center gap-1">
                      <span className="text-stone-600">{dIdx}일차:</span>
                      <input
                        type="number"
                        min="0"
                        className="w-12 px-1.5 py-0.5 border border-stone-300 rounded text-center text-xs text-stone-900 font-bold"
                        value={prog.dateTargets?.[dIdx] ?? ''}
                        onChange={(e) => {
                          const val = e.target.value === '' ? undefined : parseInt(e.target.value, 10);
                          const newDateTargets = { ...(prog.dateTargets || {}) };
                          if (val === undefined) delete newDateTargets[dIdx];
                          else newDateTargets[dIdx] = val;
                          handleProgramChange(prog.id, 'dateTargets', newDateTargets);
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Target Sum Summary Alert */}
        <div className="text-xs flex items-center justify-between p-3 bg-stone-100/80 rounded-xl text-stone-700 border border-stone-200/60">
          <div>
            {!hasAnyCustomTarget ? (
              <span>
                목표 미지정 &rarr; <strong className="text-amber-800">자동 균등 배분 (Section 2 원칙)</strong> 적용
              </span>
            ) : (
              <span>
                지정 목표 합계: <strong className="text-stone-900">{customTargetSum}회</strong> / 총 슬롯:{' '}
                <strong className="text-amber-800">{totalSlots}개</strong>
              </span>
            )}
          </div>
          {hasAnyCustomTarget && customTargetSum !== totalSlots && (
            <span className="text-amber-900 font-semibold bg-amber-100/90 border border-amber-300 px-2.5 py-0.5 rounded-md">
              ⚠️ 목표 합계와 총 슬롯 수 불일치 ({customTargetSum - totalSlots > 0 ? `+${customTargetSum - totalSlots}` : customTargetSum - totalSlots}회)
            </span>
          )}
        </div>
      </div>

      {/* 4. Advanced Toggles (Dispersion & Diversity) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-100">
        <label className="flex items-center space-x-3 p-3 bg-stone-50/80 rounded-xl border border-stone-200 cursor-pointer hover:bg-stone-100/70 transition">
          <input
            type="checkbox"
            checked={input.timeDispersion}
            onChange={(e) => onChangeInput({ ...input, timeDispersion: e.target.checked })}
            className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500"
          />
          <div className="text-xs">
            <span className="font-bold text-stone-800 block">시간대 분산 고려 (기본값 ON)</span>
            <span className="text-stone-500">특정 프로그램이 특정 시간대에 쏠리지 않도록 편차 최소화</span>
          </div>
        </label>

        <label className="flex items-center space-x-3 p-3 bg-stone-50/80 rounded-xl border border-stone-200 cursor-pointer hover:bg-stone-100/70 transition">
          <input
            type="checkbox"
            checked={input.diversityMode}
            onChange={(e) => onChangeInput({ ...input, diversityMode: e.target.checked })}
            className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500"
          />
          <div className="text-xs">
            <span className="font-bold text-stone-800 block">프로그램 조합 다양성 고려 (기본값 ON)</span>
            <span className="text-stone-500">동일 시간대에 배정되는 프로그램들의 반복을 최소화</span>
          </div>
        </label>
      </div>

      {/* Formula & Live Calculation Bar */}
      <div className="bg-stone-900 text-stone-200 p-3.5 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 border border-stone-800">
        <div className="flex items-center gap-2">
          <span className="bg-amber-600 text-stone-950 font-bold px-2 py-0.5 rounded text-[10px]">
            0-1 공식
          </span>
          <span className="font-mono text-stone-300">{formulaText}</span>
        </div>
        <div className="text-stone-400 text-[11px]">
          슬롯 ID 형식: <code className="text-amber-300 font-mono">D&#123;일차&#125;-T&#123;HHMM&#125;-P&#123;위치&#125;</code>
        </div>
      </div>

      {/* Action Button */}
      <div className="pt-2">
        <button
          onClick={onSubmit}
          disabled={isGenerating || !isApiKeyApproved}
          className={`w-full py-3.5 font-bold text-sm rounded-xl shadow-md border flex items-center justify-center space-x-2 transition active:scale-[0.99] ${
            !isApiKeyApproved
              ? 'bg-stone-300 text-stone-600 border-stone-400 cursor-not-allowed shadow-none'
              : 'bg-stone-900 hover:bg-stone-800 text-white border-amber-500/30 disabled:opacity-50'
          }`}
        >
          {isGenerating ? (
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
              <span>AI 분석 및 회차 편성 중...</span>
            </div>
          ) : !isApiKeyApproved ? (
            <div className="flex items-center gap-2 text-stone-700">
              <Lock className="w-4 h-4 text-stone-600" />
              <span>🔒 Gemini API Key 승인 후 편성 실행 가능</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Play className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span>운영 조건 검증 및 자동 회차 편성 실행</span>
            </div>
          )}
        </button>
      </div>
      </fieldset>
    </div>
  );
};
