import React, { useState } from 'react';
import { ChatMessage } from '../types';
import { Bot, Send, User, RotateCcw, Sparkles, MessageSquare, RefreshCw, Lock } from 'lucide-react';

interface ChatAssistantProps {
  messages: ChatMessage[];
  onSendMessage: (msg: string) => void;
  onShowAlternateSchedule: () => void;
  onRevertOriginalSchedule: () => void;
  isLoading: boolean;
  isApiKeyApproved?: boolean;
}

export const ChatAssistant: React.FC<ChatAssistantProps> = ({
  messages,
  onSendMessage,
  onShowAlternateSchedule,
  onRevertOriginalSchedule,
  isLoading,
  isApiKeyApproved = false,
}) => {
  const [inputMsg, setInputMsg] = useState('');

  const handleSend = () => {
    if (!isApiKeyApproved) {
      alert('Gemini API Key 승인이 필요합니다.');
      return;
    }
    if (!inputMsg.trim() || isLoading) return;
    onSendMessage(inputMsg.trim());
    setInputMsg('');
  };

  const quickPrompts = [
    { label: '다른 편성안 보여줘', action: onShowAlternateSchedule },
    { label: '원래 AI 편성안으로 되돌려줘', action: onRevertOriginalSchedule },
    { label: 'D1-T1000-P1 A를 B로 변경', action: () => onSendMessage('D1-T1000-P1의 A를 B로 변경해줘') },
  ];

  return (
    <div className="bg-white rounded-2xl border border-stone-200 shadow-xs flex flex-col h-[500px] overflow-hidden">
      {/* Header */}
      <div className="bg-stone-900 text-white p-3.5 flex items-center justify-between border-b border-stone-800">
        <div className="flex items-center space-x-2">
          <div className="w-7 h-7 rounded-lg bg-stone-800 text-amber-400 border border-amber-500/30 flex items-center justify-center">
            <Bot className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <h3 className="text-xs font-bold font-sans">AI 회차 편성 대화형 어시스턴트</h3>
            <span className="text-[10px] text-stone-400">자연어 명령 및 문의 지원</span>
          </div>
        </div>

        <div className="flex items-center space-x-1">
          <button
            onClick={onShowAlternateSchedule}
            disabled={!isApiKeyApproved}
            className={`px-2 py-1 text-[11px] font-semibold rounded-md border transition ${
              isApiKeyApproved
                ? 'bg-stone-800 hover:bg-stone-700 text-amber-300 border-stone-700'
                : 'bg-stone-800/50 text-stone-500 border-stone-800 cursor-not-allowed'
            }`}
            title="고정 슬롯 보존 다른 편성안 생성"
          >
            다른 편성안
          </button>
          <button
            onClick={onRevertOriginalSchedule}
            disabled={!isApiKeyApproved}
            className={`p-1 rounded-md border transition ${
              isApiKeyApproved
                ? 'bg-stone-800 hover:bg-stone-700 text-stone-300 border-stone-700'
                : 'bg-stone-800/50 text-stone-500 border-stone-800 cursor-not-allowed'
            }`}
            title="원래 AI 편성안으로 되돌리기"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Quick Actions Bar */}
      <div className="bg-stone-50/80 px-3 py-2 border-b border-stone-200/80 flex flex-wrap gap-1.5 text-[11px]">
        {quickPrompts.map((qp, idx) => (
          <button
            key={idx}
            onClick={() => {
              if (!isApiKeyApproved) {
                alert('Gemini API Key 승인이 필요합니다.');
                return;
              }
              qp.action();
            }}
            disabled={!isApiKeyApproved}
            className={`px-2.5 py-1 rounded-lg border font-medium transition shadow-2xs ${
              isApiKeyApproved
                ? 'bg-white hover:bg-amber-50 hover:border-amber-300 text-stone-800 border-stone-200'
                : 'bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed'
            }`}
          >
            {qp.label}
          </button>
        ))}
      </div>

      {/* Messages Area */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-stone-50/30 text-xs relative">
        {!isApiKeyApproved && (
          <div className="absolute inset-0 bg-stone-100/70 backdrop-blur-[1px] z-10 flex flex-col items-center justify-center p-6 text-center">
            <div className="p-3 bg-stone-900 text-amber-400 rounded-2xl mb-2 shadow-sm border border-amber-500/30">
              <Lock className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-stone-900 text-sm">🔒 Gemini API Key 승인 필요</h4>
            <p className="text-xs text-stone-600 max-w-xs mt-1">
              어시스턴트 기능은 상단에서 Gemini API Key 유효성을 확인하고 승인받은 후 사용하실 수 있습니다.
            </p>
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex items-start space-x-2 ${
              m.sender === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {m.sender !== 'user' && (
              <div className="w-6 h-6 rounded-md bg-stone-900 text-amber-400 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold border border-amber-500/30">
                AI
              </div>
            )}

            <div
              className={`max-w-[80%] rounded-2xl p-3 leading-relaxed shadow-2xs ${
                m.sender === 'user'
                  ? 'bg-amber-600 text-stone-950 font-medium rounded-tr-none'
                  : 'bg-white border border-stone-200 text-stone-900 rounded-tl-none'
              }`}
            >
              <p className="whitespace-pre-wrap">{m.text}</p>
              <span
                className={`text-[9px] block mt-1 text-right ${
                  m.sender === 'user' ? 'text-amber-950/70 font-mono' : 'text-stone-400'
                }`}
              >
                {m.timestamp}
              </span>
            </div>

            {m.sender === 'user' && (
              <div className="w-6 h-6 rounded-md bg-stone-800 text-white flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">
                <User className="w-3 h-3" />
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center space-x-2 text-stone-500 text-xs">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-600" />
            <span>AI 회차 편성 전문가 분석 중...</span>
          </div>
        )}
      </div>

      {/* Input Box */}
      <div className="p-2.5 bg-white border-t border-stone-200 flex items-center gap-2">
        <input
          type="text"
          value={inputMsg}
          disabled={!isApiKeyApproved}
          onChange={(e) => setInputMsg(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder={
            isApiKeyApproved
              ? "예: D2-T1300-P2 프로그램 A를 C로 수정해줘"
              : "🔒 Gemini API Key 승인 후 이용이 가능합니다."
          }
          className={`flex-1 text-xs px-3 py-2 border rounded-xl transition ${
            isApiKeyApproved
              ? 'border-stone-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 bg-white text-stone-900'
              : 'border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
          }`}
        />
        <button
          onClick={handleSend}
          disabled={isLoading || !inputMsg.trim() || !isApiKeyApproved}
          className="p-2 bg-stone-900 hover:bg-stone-800 text-amber-400 rounded-xl transition disabled:opacity-40 shadow-xs border border-amber-500/30"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
