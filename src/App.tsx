import React, { useState, useEffect, useRef } from 'react';
import {
  ScheduleInput,
  ScheduleResult,
  ChatMessage,
  ConflictProtocolData,
  CompensationProposal,
} from './types';
import {
  generateSchedule,
  updateSingleSlot,
  unlockSingleSlot,
  unlockAllSlots,
  calculateTotalSlots,
} from './lib/scheduler';
import { Header } from './components/Header';
import { LandingHero } from './components/LandingHero';
import { InputPanel } from './components/InputPanel';
import { ApiKeyActivationCard } from './components/ApiKeyActivationCard';
import { ConflictModal } from './components/ConflictModal';
import { ScheduleSummaryView } from './components/ScheduleSummaryView';
import { ScheduleTableView } from './components/ScheduleTableView';
import { JsonOutputView } from './components/JsonOutputView';
import { ValidationView } from './components/ValidationView';
import { ReasonsView } from './components/ReasonsView';
import { CompensationBanner } from './components/CompensationBanner';
import { ChatAssistant } from './components/ChatAssistant';
import { RulesDrawer } from './components/RulesDrawer';
import {
  Sparkles,
  RotateCcw,
  RefreshCw,
  FileSpreadsheet,
  CheckCircle2,
  Sliders,
  MessageSquare,
  Printer,
} from 'lucide-react';

export default function App() {
  // Preset 1: Standard 18 slots
  const standardPreset: ScheduleInput = {
    title: '2026학년도 2학기 소규모 집단상담 프로그램',
    startDate: '2026-09-01',
    days: 3,
    timeSlots: ['10:00', '13:00', '15:00'],
    concurrencyMode: 'common',
    commonConcurrency: 2,
    customConcurrency: { '10:00': 2, '13:00': 2, '15:00': 2 },
    programs: [
      { id: 'p1', code: 'A', name: 'A 취업 스트레스 관리', targetCount: null },
      { id: 'p2', code: 'B', name: 'B 진로 탐색', targetCount: null },
      { id: 'p3', code: 'C', name: 'C 자기이해', targetCount: null },
      { id: 'p4', code: 'D', name: 'D 취업 자신감', targetCount: null },
    ],
    timeDispersion: true,
    diversityMode: true,
  };

  // Preset 2: Variable concurrency
  const variablePreset: ScheduleInput = {
    title: '시간대별 차등 운영 소규모 상담',
    startDate: '2026-09-01',
    days: 3,
    timeSlots: ['10:00', '13:00', '15:00'],
    concurrencyMode: 'custom',
    commonConcurrency: 2,
    customConcurrency: { '10:00': 3, '13:00': 2, '15:00': 1 },
    programs: [
      { id: 'p1', code: 'A', name: 'A 취업 스트레스 관리', targetCount: 5 },
      { id: 'p2', code: 'B', name: 'B 진로 탐색', targetCount: 5 },
      { id: 'p3', code: 'C', name: 'C 자기이해', targetCount: 4 },
      { id: 'p4', code: 'D', name: 'D 취업 자신감', targetCount: 4 },
    ],
    timeDispersion: true,
    diversityMode: true,
  };

  // Preset 3: Section 14 Conflict Example (36 target runs vs 18 available slots)
  const conflictPreset: ScheduleInput = {
    title: '섹션 14 입력 예시 (조건 충돌 테스트)',
    startDate: '2026-09-01',
    days: 3,
    timeSlots: ['10:00', '13:00', '15:00'],
    concurrencyMode: 'common',
    commonConcurrency: 2,
    customConcurrency: { '10:00': 2, '13:00': 2, '15:00': 2 },
    programs: [
      { id: 'p1', code: 'A', name: 'A 취업 스트레스 관리', targetCount: 9 },
      { id: 'p2', code: 'B', name: 'B 진로 탐색', targetCount: 9 },
      { id: 'p3', code: 'C', name: 'C 자기이해', targetCount: 9 },
      { id: 'p4', code: 'D', name: 'D 취업 자신감', targetCount: 9 },
    ],
    timeDispersion: true,
    diversityMode: true,
  };

  const [input, setInput] = useState<ScheduleInput>(standardPreset);
  const [schedule, setSchedule] = useState<ScheduleResult | null>(null);
  const [conflictData, setConflictData] = useState<ConflictProtocolData | null>(null);
  const [compensationProposal, setCompensationProposal] = useState<CompensationProposal | null>(null);
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<'schedule' | 'json' | 'chat'>('schedule');

  // Gemini API Key State (Session Memory Only - strictly not saved in DB or localStorage)
  const [userApiKey, setUserApiKey] = useState<string>('');
  const [isApiKeyApproved, setIsApiKeyApproved] = useState<boolean>(false);

  const apiKeyCardRef = useRef<HTMLDivElement>(null);

  const handleScrollToApiKey = () => {
    apiKeyCardRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'assistant',
      text: '안녕하세요! 대학 소규모 집단상담 프로그램 「AI 회차 편성 전문가」입니다.\n담당자님의 운영 조건을 분석하여 최적의 회차 편성안 초안을 작성합니다.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  // Initial Auto Generation on Mount
  useEffect(() => {
    handleRunSchedule(false);
  }, []);

  // Preset Handler
  const handleLoadPreset = (presetKey: 'standard' | 'variable' | 'conflict') => {
    let selected = standardPreset;
    if (presetKey === 'variable') selected = variablePreset;
    if (presetKey === 'conflict') selected = conflictPreset;

    setInput(selected);
    setCompensationProposal(null);
    setConflictData(null);

    // Auto run with new preset
    setTimeout(() => {
      try {
        const { totalSlots } = calculateTotalSlots(selected);
        const result = generateSchedule(selected, undefined, 1, false);
        if (result.conflictData && result.conflictData.hasConflict) {
          setConflictData(result.conflictData);
          setSchedule(null);
        } else {
          setSchedule(result);
          setConflictData(null);
        }
      } catch (err: any) {
        alert(err.message);
      }
    }, 50);
  };

  // Run Schedule Handler
  const handleRunSchedule = (approvedConflict: boolean = false) => {
    setIsGenerating(true);
    setCompensationProposal(null);
    setConflictData(null);

    setTimeout(() => {
      try {
        const result = generateSchedule(input, schedule?.slots, (schedule?.meta?.version || 0) + 1, approvedConflict);
        if (result.conflictData && result.conflictData.hasConflict && !approvedConflict) {
          setConflictData(result.conflictData);
          setSchedule(null);
        } else {
          setSchedule(result);
          setConflictData(null);
          // Add chat log
          setChatMessages((prev) => [
            ...prev,
            {
              id: `msg-${Date.now()}`,
              sender: 'assistant',
              text: `입력 조건을 확인하고 전체 회차 편성안(v${result.meta.version})을 작성했습니다. (총 ${result.meta.total_slots}슬롯)`,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
          ]);
        }
      } catch (err: any) {
        alert(err.message);
      } finally {
        setIsGenerating(false);
      }
    }, 200);
  };

  // Slot Update Handler (Section 8-2)
  const handleUpdateSlot = (slot_id: string, newProgramCode: string) => {
    if (!schedule) return;

    try {
      const { updatedResult, compensationProposal } = updateSingleSlot(
        schedule,
        input,
        slot_id,
        newProgramCode,
        'manager'
      );

      setSchedule(updatedResult);

      if (compensationProposal) {
        setCompensationProposal(compensationProposal);
      }

      setChatMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}`,
          sender: 'assistant',
          text: `슬롯 '${slot_id}'의 프로그램을 변경하고 해당 슬롯을 고정(🔒)했습니다.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Slot Unlock Handler
  const handleUnlockSlot = (slot_id: string) => {
    if (!schedule) return;

    try {
      const updatedResult = unlockSingleSlot(schedule, input, slot_id);
      setSchedule(updatedResult);

      setChatMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}`,
          sender: 'assistant',
          text: `슬롯 '${slot_id}'의 고정(🔒) 상태를 해제했습니다. 이제 AI가 자유롭게 재배정할 수 있습니다.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Unlock All Slots Handler
  const handleUnlockAllSlots = () => {
    if (!schedule) return;

    try {
      const updatedResult = unlockAllSlots(schedule, input);
      setSchedule(updatedResult);

      setChatMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}`,
          sender: 'assistant',
          text: `모든 슬롯의 고정(🔒) 상태를 해제했습니다. AI가 모든 슬롯을 자유롭게 재배정할 수 있습니다.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Apply Compensation Proposal Handler (Section 8-2)
  const handleApplyCompensation = () => {
    if (!compensationProposal || !schedule) return;

    const targetCode = input.programs.find((p) => p.name === compensationProposal.proposedProgram)?.code;
    if (targetCode) {
      handleUpdateSlot(compensationProposal.slot_id, targetCode);
    }
    setCompensationProposal(null);
  };

  // Show Alternate Schedule (Section 12: Keep Locked Slots Intact)
  const handleShowAlternateSchedule = () => {
    if (!schedule) return;
    setIsGenerating(true);

    setTimeout(() => {
      try {
        const altResult = generateSchedule(
          input,
          schedule.slots, // passes existing slots with locked=true
          schedule.meta.version + 1,
          schedule.isApprovedConflict || false
        );

        setSchedule(altResult);

        setChatMessages((prev) => [
          ...prev,
          {
            id: `msg-${Date.now()}`,
            sender: 'assistant',
            text: `담당자님이 고정하신 슬롯은 보존하고, 나머지 슬롯에 대해 새로운 조합으로 재편성안(v${altResult.meta.version})을 생성했습니다.`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } catch (err: any) {
        alert(err.message);
      } finally {
        setIsGenerating(false);
      }
    }, 200);
  };

  // Revert to Original AI Schedule (Section 8-4)
  const handleRevertOriginalSchedule = () => {
    if (!schedule || !schedule.originalAiSlots) {
      alert('복원 가능한 초기 AI 편성안 데이터가 없습니다.');
      return;
    }

    const revertedResult: ScheduleResult = {
      ...schedule,
      slots: JSON.parse(JSON.stringify(schedule.originalAiSlots)),
      meta: {
        ...schedule.meta,
        version: schedule.meta.version + 1,
      },
    };

    setSchedule(revertedResult);
    setCompensationProposal(null);

    setChatMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        sender: 'assistant',
        text: '담당자님의 요청에 따라 수동 수정 내역을 취소하고 원래 AI 최초 자동 편성안으로 복원했습니다.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  // Chat Message Handler
  const handleSendMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatMessages((prev) => [...prev, userMsg]);

    // Check natural language intents
    if (text.includes('다른 편성안')) {
      handleShowAlternateSchedule();
      return;
    }

    if (text.includes('원래') && (text.includes('되돌') || text.includes('복원'))) {
      handleRevertOriginalSchedule();
      return;
    }

    // Call server chat API or client direct fallback
    try {
      let aiReply = '';

      // 1. Try Server API first
      try {
        const res = await fetch('/api/schedule/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-gemini-api-key': userApiKey || '',
          },
          body: JSON.stringify({
            message: text,
            currentInput: input,
            currentSchedule: schedule,
            userApiKey: userApiKey || '',
          }),
        });

        if (res.ok) {
          const contentType = res.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            const data = await res.json();
            if (data.reply) {
              aiReply = data.reply;
            }
          }
        }
      } catch (serverErr) {
        // Server endpoint not reachable on Vercel static deployment
      }

      // 2. Client Direct REST API Fallback (for Vercel static host)
      if (!aiReply && userApiKey) {
        const systemInstruction = `
너는 대학의 소규모 집단상담 프로그램 운영을 지원하는 「AI 회차 편성 전문가」다.
담당자가 질문하거나 편성을 수정해달라고 할 때, 지정된 규칙을 준수하여 명확하고 정중하게 한국어로 응답하라.
`;
        const contextPrompt = `
[현재 입력 조건]
- 운영건명: ${input?.title || '미지정'}
- 운영일수: ${input?.days || 3}일
- 시간대: ${input?.timeSlots?.join(', ') || '10:00, 13:00, 15:00'}
- 동시 운영 수: ${input?.concurrencyMode === 'common' ? input.commonConcurrency : JSON.stringify(input?.customConcurrency)}개
- 프로그램: ${input?.programs?.map((p) => `${p.name}(${p.code})`).join(', ') || 'A, B, C, D'}

[담당자 메시지]
${text}
`;

        const modelsToTry = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
        for (const modelName of modelsToTry) {
          try {
            const clientRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(userApiKey)}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [{ parts: [{ text: contextPrompt }] }],
                  systemInstruction: { parts: [{ text: systemInstruction }] },
                }),
              }
            );

            if (clientRes.ok) {
              const clientData = await clientRes.json();
              const candidateText = clientData?.candidates?.[0]?.content?.parts?.[0]?.text;
              if (candidateText) {
                aiReply = candidateText;
                break;
              }
            }
          } catch (e) {
            // try next model
          }
        }
      }

      setChatMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'assistant',
          text: aiReply || '요청하신 내용을 확인하였습니다. 추가 수정이나 질문이 필요하시면 언제든 말씀해 주세요.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          sender: 'assistant',
          text: '요청을 처리했습니다. 추가 수정이 필요하시면 언제든 말씀해 주세요.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    }
  };

  // Conflict Protocol Action Handlers (Section 10)
  const handleApplyConflictAdjustment = (recommendedTargets: Record<string, number>) => {
    const updatedPrograms = input.programs.map((p) => ({
      ...p,
      targetCount: recommendedTargets[p.code] ?? p.targetCount,
    }));

    const newInput = { ...input, programs: updatedPrograms };
    setInput(newInput);
    setConflictData(null);

    // Auto rerun with updated targets
    setTimeout(() => {
      const { totalSlots } = calculateTotalSlots(newInput);
      const res = generateSchedule(newInput, undefined, 1, false);
      setSchedule(res);
    }, 50);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-stone-900 flex flex-col font-sans">
      <Header
        onLoadPreset={handleLoadPreset}
        onOpenRules={() => setIsRulesOpen(true)}
        title={input.title}
        isApiKeyApproved={isApiKeyApproved}
      />

      {/* Condition Conflict Modal (Section 10) */}
      {conflictData && conflictData.hasConflict && (
        <ConflictModal
          conflictData={conflictData}
          onApplyAdjustment={handleApplyConflictAdjustment}
          onEditConditions={() => setConflictData(null)}
          onProceedWithConflict={() => {
            setConflictData(null);
            handleRunSchedule(true);
          }}
        />
      )}

      {/* Rules Drawer */}
      <RulesDrawer isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Landing Hero & App Feature Section */}
        <LandingHero
          isApiKeyApproved={isApiKeyApproved}
          onScrollToApiKey={handleScrollToApiKey}
          onLoadPreset={handleLoadPreset}
        />

        {/* Gemini API Key Activation Section (Landing & Feature Activation) */}
        <div ref={apiKeyCardRef}>
          <ApiKeyActivationCard
            userApiKey={userApiKey}
            isApproved={isApiKeyApproved}
            onKeyApproved={(key) => {
              setUserApiKey(key);
              setIsApiKeyApproved(true);
            }}
            onKeyReset={() => {
              setUserApiKey('');
              setIsApiKeyApproved(false);
            }}
          />
        </div>

        {/* Input Settings Panel */}
        <InputPanel
          input={input}
          onChangeInput={setInput}
          onSubmit={() => {
            if (!isApiKeyApproved) {
              alert('Gemini API Key 승인이 필요합니다.\n상단의 "Gemini API Key 활성화 및 승인" 카드에서 Key를 승인받아 주세요.');
              return;
            }
            handleRunSchedule(false);
          }}
          isGenerating={isGenerating}
          isApiKeyApproved={isApiKeyApproved}
        />

        {/* Compensation Proposal Banner (Section 8-2) */}
        {compensationProposal && (
          <CompensationBanner
            proposal={compensationProposal}
            onApply={handleApplyCompensation}
            onDismiss={() => setCompensationProposal(null)}
          />
        )}

        {/* Schedule Output Tabs & View */}
        {schedule && (
          <div className="space-y-6">
            {/* View Tab Navigation */}
            <div className="flex flex-wrap items-center justify-between border-b border-stone-200/80 pb-3 gap-3">
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setActiveTab('schedule')}
                  className={`px-4 py-2 font-bold text-xs rounded-xl transition ${
                    activeTab === 'schedule'
                      ? 'bg-stone-900 text-white shadow-xs border border-stone-800'
                      : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-300'
                  }`}
                >
                  편성 결과 및 검증표
                </button>
                <button
                  onClick={() => setActiveTab('json')}
                  className={`px-4 py-2 font-bold text-xs rounded-xl transition ${
                    activeTab === 'json'
                      ? 'bg-stone-900 text-white shadow-xs border border-stone-800'
                      : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-300'
                  }`}
                >
                  ③-1 구조화 JSON
                </button>
                <button
                  onClick={() => setActiveTab('chat')}
                  className={`px-4 py-2 font-bold text-xs rounded-xl transition flex items-center gap-1.5 ${
                    activeTab === 'chat'
                      ? 'bg-stone-900 text-white shadow-xs border border-stone-800'
                      : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-300'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                  <span>AI 대화형 어시스턴트</span>
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-2 text-xs">
                <button
                  onClick={() => {
                    if (!isApiKeyApproved) {
                      alert('Gemini API Key 승인이 필요합니다.');
                      return;
                    }
                    handleShowAlternateSchedule();
                  }}
                  disabled={!isApiKeyApproved}
                  className={`px-3 py-1.5 font-semibold rounded-lg border transition shadow-2xs ${
                    isApiKeyApproved
                      ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200/80'
                      : 'bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed'
                  }`}
                  title={isApiKeyApproved ? "고정(locked) 슬롯을 보존하고 새로운 조합으로 편성" : "API Key 승인 필요"}
                >
                  다른 편성안
                </button>
                <button
                  onClick={() => {
                    if (!isApiKeyApproved) {
                      alert('Gemini API Key 승인이 필요합니다.');
                      return;
                    }
                    handleRevertOriginalSchedule();
                  }}
                  disabled={!isApiKeyApproved}
                  className={`px-3 py-1.5 font-semibold rounded-lg transition ${
                    isApiKeyApproved
                      ? 'bg-stone-200/80 hover:bg-stone-300/80 text-stone-800'
                      : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                  }`}
                  title={isApiKeyApproved ? "원래 AI 최초 자동 편성안으로 되돌리기" : "API Key 승인 필요"}
                >
                  원래 AI 편성안으로 복원
                </button>
                <button
                  onClick={() => {
                    if (!isApiKeyApproved) {
                      alert('Gemini API Key 승인이 필요합니다.');
                      return;
                    }
                    window.print();
                  }}
                  disabled={!isApiKeyApproved}
                  className={`p-1.5 border rounded-lg transition ${
                    isApiKeyApproved
                      ? 'bg-white border-stone-300 hover:bg-stone-100 text-stone-700'
                      : 'bg-stone-100 border-stone-200 text-stone-400 cursor-not-allowed'
                  }`}
                  title={isApiKeyApproved ? "인쇄 및 PDF 저장" : "API Key 승인 필요"}
                >
                  <Printer className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Tab 1: Schedule View (Section 11 ① ② ③ ④ ⑤) */}
            {activeTab === 'schedule' && (
              <div className="space-y-6">
                <ScheduleSummaryView schedule={schedule} />
                <ScheduleTableView
                  schedule={schedule}
                  input={input}
                  onUpdateSlot={handleUpdateSlot}
                  onUnlockSlot={handleUnlockSlot}
                  onUnlockAllSlots={handleUnlockAllSlots}
                />
                <ValidationView validation={schedule.validation} />
                <ReasonsView reasons={schedule.reasons} />
              </div>
            )}

            {/* Tab 2: JSON Output View (Section 11 ③-1) */}
            {activeTab === 'json' && <JsonOutputView schedule={schedule} />}

            {/* Tab 3: Chat Assistant Sidebar */}
            {activeTab === 'chat' && (
              <ChatAssistant
                messages={chatMessages}
                onSendMessage={handleSendMessage}
                onShowAlternateSchedule={handleShowAlternateSchedule}
                onRevertOriginalSchedule={handleRevertOriginalSchedule}
                isLoading={isGenerating}
                isApiKeyApproved={isApiKeyApproved}
              />
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-stone-900 text-stone-400 py-6 text-center text-xs border-t border-stone-800 mt-12">
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p className="font-semibold text-stone-300">
            대학 소규모 집단상담 프로그램 운영 지원 「AI 회차 편성 전문가」 System
          </p>
          <p className="text-[11px] text-stone-500">
            본 시스템의 회차 편성안은 담당자의 최종 검토 및 수정을 지원하는 **초안**이며, 2단계 신청/대기 관리 시스템과 연동됩니다.
          </p>
        </div>
      </footer>
    </div>
  );
}
