import React, { useState } from 'react';
import { Key, CheckCircle2, ShieldCheck, Eye, EyeOff, Lock, AlertCircle, Loader2, Sparkles, RefreshCw, ExternalLink } from 'lucide-react';

interface ApiKeyActivationCardProps {
  userApiKey: string;
  isApproved: boolean;
  onKeyApproved: (key: string) => void;
  onKeyReset: () => void;
}

export const ApiKeyActivationCard: React.FC<ApiKeyActivationCardProps> = ({
  userApiKey,
  isApproved,
  onKeyApproved,
  onKeyReset,
}) => {
  const [inputKey, setInputKey] = useState(userApiKey || '');
  const [showPassword, setShowPassword] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'info' | null;
    text: string;
  }>(
    isApproved
      ? { type: 'success', text: 'Gemini API Key가 성공적으로 승인되어 세션에 활성화되었습니다.' }
      : null
  );

  const handleVerifyKey = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const cleanKey = inputKey.trim();
    if (!cleanKey) {
      setStatusMessage({
        type: 'error',
        text: 'API Key를 입력해 주세요.',
      });
      return;
    }

    setIsVerifying(true);
    setStatusMessage({
      type: 'info',
      text: 'Google Gemini API 서버와 연결하여 Key 유효성을 확인하는 중입니다...',
    });

    try {
      let isVerifiedSuccess = false;
      let errorMsg = '';

      // 1. Attempt Server-side Verification Route
      try {
        const response = await fetch('/api/verify-key', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ apiKey: cleanKey }),
        });

        if (response.ok) {
          const contentType = response.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            const data = await response.json();
            if (data.success) {
              isVerifiedSuccess = true;
            } else {
              errorMsg = data.error;
            }
          }
        }
      } catch (err) {
        // Server endpoint not available or non-JSON (e.g. Vercel static deployment)
      }

      // 2. Direct Client-side Verification Fallback (Essential for Vercel / Netlify / Static hosting)
      if (!isVerifiedSuccess && !errorMsg) {
        try {
          const directCheck = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(cleanKey)}`
          );

          if (directCheck.ok) {
            isVerifiedSuccess = true;
          } else {
            const errJson = await directCheck.json().catch(() => ({}));
            const apiErrMsg = errJson?.error?.message || '';
            if (
              apiErrMsg.includes('API key not valid') ||
              apiErrMsg.includes('INVALID_KEY') ||
              directCheck.status === 400 ||
              directCheck.status === 401 ||
              directCheck.status === 403
            ) {
              errorMsg = '유효하지 않은 Gemini API Key입니다. Google AI Studio에서 발급받은 Key 형식을 확인해 주세요.';
            } else {
              errorMsg = `Gemini API 검증 오류: ${apiErrMsg || 'API Key를 확인해 주세요.'}`;
            }
          }
        } catch (clientErr) {
          errorMsg = 'Gemini API 서버 연결 실패: 네트워크 상태를 확인해 주세요.';
        }
      }

      if (isVerifiedSuccess) {
        setStatusMessage({
          type: 'success',
          text: '✅ Gemini API Key가 성공적으로 검증 및 승인되었습니다!',
        });
        onKeyApproved(cleanKey);
      } else {
        setStatusMessage({
          type: 'error',
          text: errorMsg || '유효하지 않은 Gemini API Key입니다. 다시 확인해 주세요.',
        });
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleReset = () => {
    setInputKey('');
    setStatusMessage(null);
    onKeyReset();
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-4">
      {/* Header Title */}
      <div className="border-b border-stone-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-stone-900 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0">
            <Key className="w-4.5 h-4.5 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-stone-900 font-sans tracking-tight">
                Gemini API Key 활성화 및 승인
              </h2>
              {isApproved ? (
                <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-full font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  승인 완료 (Active)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 bg-amber-50 text-amber-900 border border-amber-300 rounded-full font-bold">
                  <Lock className="w-3.5 h-3.5 text-amber-700" />
                  승인 필요
                </span>
              )}
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              사용자 개인 Gemini API Key를 서버 대 서버로 안전하게 검증하여 AI 자동 분석 및 어시스턴트 기능을 활성화합니다.
            </p>
          </div>
        </div>

        {isApproved && (
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-lg border border-stone-300 transition flex items-center gap-1.5 self-start sm:self-center"
          >
            <RefreshCw className="w-3.5 h-3.5 text-stone-500" />
            <span>Key 초기화/재입력</span>
          </button>
        )}
      </div>

      {/* Input Form & Activation Section */}
      <form onSubmit={handleVerifyKey} className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-stone-800 flex items-center gap-1">
              <span>Gemini API Key</span>
              <span className="text-amber-600">*</span>
            </label>
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-lg transition shadow-2xs"
              title="Google AI Studio에서 무료 API Key 발급받기 (새 창)"
            >
              <ExternalLink className="w-3 h-3 text-amber-700" />
              <span>API Key 발급</span>
            </a>
          </div>

          <div className="relative flex items-center">
            <input
              type={showPassword ? 'text' : 'password'}
              value={inputKey}
              onChange={(e) => {
                setInputKey(e.target.value);
                if (statusMessage?.type === 'error') {
                  setStatusMessage(null);
                }
              }}
              placeholder="AIzaSy..."
              disabled={isVerifying || isApproved}
              className={`w-full text-xs font-mono px-3.5 py-2.5 pr-10 border rounded-xl focus:ring-2 focus:outline-none transition ${
                isApproved
                  ? 'bg-stone-100/80 border-stone-300 text-stone-600 cursor-not-allowed'
                  : 'bg-white border-stone-300 text-stone-900 focus:ring-amber-500 focus:border-amber-500'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 text-stone-400 hover:text-stone-600 transition"
              title={showPassword ? '비밀번호 숨기기' : '비밀번호 표시'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Action Button & Status Alert */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
          {!isApproved ? (
            <button
              type="submit"
              disabled={isVerifying || !inputKey.trim()}
              className="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-amber-400 font-bold text-xs rounded-xl transition shadow-xs border border-amber-500/30 flex items-center justify-center gap-2 shrink-0"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                  <span>유효성 확인 중...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <span>유효성 확인 및 승인</span>
                </>
              )}
            </button>
          ) : (
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-50 px-3.5 py-2 rounded-xl border border-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>API Key 승인이 확인되어 모든 AI 대화 및 자동 편성 서비스가 활성화되었습니다.</span>
            </div>
          )}

          {/* Security Notice Banner */}
          <div className="flex items-center gap-1.5 text-[11px] text-stone-600 bg-stone-50/80 px-3 py-2 rounded-xl border border-stone-200/80">
            <Lock className="w-3.5 h-3.5 text-stone-500 shrink-0" />
            <span>🔒 입력하신 API Key는 서버나 DB에 저장되지 않으며, 세션 종료 시 즉시 파기됩니다.</span>
          </div>
        </div>

        {/* Status Message Alert */}
        {statusMessage && statusMessage.text && (
          <div
            className={`p-3.5 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 animate-in fade-in duration-150 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950 font-medium'
                : statusMessage.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-950 font-medium'
                : 'bg-amber-50 border-amber-200 text-amber-950 font-medium'
            }`}
          >
            {statusMessage.type === 'success' && (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            )}
            {statusMessage.type === 'error' && (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            )}
            {statusMessage.type === 'info' && (
              <Loader2 className="w-4 h-4 text-amber-600 animate-spin shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <span>{statusMessage.text}</span>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};
