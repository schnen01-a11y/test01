import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { generateSchedule, updateSingleSlot, calculateTotalSlots } from './src/lib/scheduler.js';
import { ScheduleInput, ScheduleResult } from './src/types.js';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Generate Schedule API
app.post('/api/schedule/generate', (req, res) => {
  try {
    const { input, existingSlots, version, approvedConflict } = req.body as {
      input: ScheduleInput;
      existingSlots?: any[];
      version?: number;
      approvedConflict?: boolean;
    };

    if (!input || !input.programs || !input.timeSlots) {
      return res.status(400).json({ error: '필수 입력 정보(프로그램 목록, 시간대 등)가 누락되었습니다.' });
    }

    const result = generateSchedule(input, existingSlots, version || 1, approvedConflict || false);
    return res.json(result);
  } catch (err: any) {
    console.error('Schedule Generation Error:', err);
    return res.status(400).json({ error: err.message || '회차 자동 편성 중 오류가 발생했습니다.' });
  }
});

// Update Single Slot API
app.post('/api/schedule/update-slot', (req, res) => {
  try {
    const { currentResult, input, slot_id, newProgramCode } = req.body as {
      currentResult: ScheduleResult;
      input: ScheduleInput;
      slot_id: string;
      newProgramCode: string;
    };

    if (!currentResult || !input || !slot_id || !newProgramCode) {
      return res.status(400).json({ error: '슬롯 수정 요청 파라미터가 올바르지 않습니다.' });
    }

    const { updatedResult, compensationProposal } = updateSingleSlot(
      currentResult,
      input,
      slot_id,
      newProgramCode,
      'manager'
    );

    return res.json({ updatedResult, compensationProposal });
  } catch (err: any) {
    console.error('Update Slot Error:', err);
    return res.status(400).json({ error: err.message || '슬롯 수정 중 오류가 발생했습니다.' });
  }
});

// Helper for Korean Gemini Error Mapping
function getKoreanGeminiErrorMsg(err: any): string {
  const errMsg = typeof err === 'string' ? err : err?.message || JSON.stringify(err || '');
  if (
    errMsg.includes('API_KEY_INVALID') ||
    errMsg.includes('API key not valid') ||
    errMsg.includes('INVALID_KEY') ||
    errMsg.includes('401') ||
    errMsg.includes('403') ||
    errMsg.includes('PermissionDenied') ||
    errMsg.includes('Unauthenticated')
  ) {
    return '유효하지 않은 Gemini API Key입니다. Key 형식을 다시 확인해 주세요.';
  }
  if (errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('quota') || errMsg.includes('QUOTA_EXCEEDED')) {
    return 'Gemini API 요청 한도(Quota)를 초과했습니다. 잠시 후 다시 시도해 주세요.';
  }
  if (errMsg.includes('FETCH_ERROR') || errMsg.includes('network') || errMsg.includes('ENOTFOUND') || errMsg.includes('Failed to fetch')) {
    return 'Gemini API 서버와의 통신에 실패했습니다. 네트워크 상태를 확인해 주세요.';
  }
  return 'Gemini API 처리 중 오류가 발생했습니다. Key 및 네트워크 상태를 확인해 주세요.';
}

// Helper to generate content trying standard public Gemini models
async function generateGeminiContentWithFallback(ai: GoogleGenAI, contents: any, systemInstruction?: string) {
  const modelsToTry = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-3.6-flash'];
  let lastError = null;

  for (const model of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: systemInstruction ? { systemInstruction, temperature: 0.3 } : { temperature: 0.3 },
      });
      if (response && response.text) {
        return response.text;
      }
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Gemini API 응답을 정상적으로 수신하지 못했습니다.');
}

// 1. Verify Gemini API Key Server Route
app.post('/api/verify-key', async (req, res) => {
  try {
    const rawKey = req.body?.apiKey || (req.headers['x-gemini-api-key'] as string);
    if (!rawKey || typeof rawKey !== 'string' || !rawKey.trim()) {
      return res.status(400).json({
        success: false,
        error: 'API Key를 입력해 주세요.',
      });
    }

    const cleanKey = rawKey.trim();

    // Verify key via official Google AI Studio REST models endpoint (fast, zero quota consumption, model-agnostic)
    const checkRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(cleanKey)}`);
    
    if (checkRes.ok) {
      return res.json({
        success: true,
        message: 'Gemini API Key가 성공적으로 검증 및 승인되었습니다.',
      });
    }

    const errData = await checkRes.json().catch(() => ({}));
    const userError = getKoreanGeminiErrorMsg(errData?.error || { message: checkRes.statusText });
    return res.status(400).json({
      success: false,
      error: userError,
    });
  } catch (err: any) {
    console.error('Verify Key Error:', err?.name || 'GeminiVerificationError');
    const userError = getKoreanGeminiErrorMsg(err);
    return res.status(400).json({
      success: false,
      error: userError,
    });
  }
});

// 2. Generic Gemini Proxy Endpoint (Server-Side)
app.post('/api/gemini/generate', async (req, res) => {
  try {
    const apiKey = (req.headers['x-gemini-api-key'] as string) || req.body?.userApiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'Gemini API Key 승인이 필요합니다. 랜딩 페이지에서 API Key를 활성화해 주세요.' });
    }

    const { prompt, systemInstruction } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: '요청 프롬프트(prompt)가 누락되었습니다.' });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const text = await generateGeminiContentWithFallback(ai, prompt, systemInstruction);
    return res.json({ text });
  } catch (err: any) {
    console.error('Gemini Generate Error:', err?.name || 'GeminiGenerateError');
    return res.status(400).json({ error: getKoreanGeminiErrorMsg(err) });
  }
});

// 3. Chat Assistant API using Gemini Server-Side
app.post('/api/schedule/chat', async (req, res) => {
  try {
    const { message, currentInput, currentSchedule, userApiKey } = req.body as {
      message: string;
      currentInput: ScheduleInput;
      currentSchedule?: ScheduleResult;
      userApiKey?: string;
    };

    if (!message) {
      return res.status(400).json({ error: '메시지를 입력해주세요.' });
    }

    const apiKey = (req.headers['x-gemini-api-key'] as string) || userApiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.json({
        reply: 'AI 서비스 연결을 위한 Gemini API Key 승인이 필요합니다. 상단 API Key 활성화 카드를 통해 Key를 승인해 주세요.',
        type: 'info',
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction = `
너는 대학의 소규모 집단상담 프로그램 운영을 지원하는 「AI 회차 편성 전문가」다.
담당자가 질문하거나 편성을 수정해달라고 할 때, 지정된 규칙을 준수하여 명확하고 정중하게 한국어로 응답하라.

규칙 지침:
1. 용어: 슬롯 id는 D{일차번호}-T{HHMM}-P{위치번호} 예: D2-T1300-P2
2. 담당자가 "다른 편성안을 보여줘" 라고 하면 고정된 locked 슬롯은 변경하지 말고 수락 가능함을 알린다.
3. 담당자가 "원래 AI 편성안으로 되돌려줘" 라고 하면 복원 처리됨을 알린다.
4. 특정 슬롯을 변경하라고 하면 해당 슬롯만 수정되고 재검증됨을 설명한다.
5. 모든 응답은 정중한 존댓말로 한국어로 작성한다.
`;

    const contextPrompt = `
[현재 입력 조건]
- 운영건명: ${currentInput?.title || '미지정'}
- 운영일수: ${currentInput?.days || 3}일
- 시간대: ${currentInput?.timeSlots?.join(', ') || '10:00, 13:00, 15:00'}
- 동시 운영 수: ${currentInput?.concurrencyMode === 'common' ? currentInput.commonConcurrency : JSON.stringify(currentInput?.customConcurrency)}개
- 프로그램: ${currentInput?.programs?.map((p) => `${p.name}(${p.code})`).join(', ') || 'A, B, C, D'}

[담당자 메시지]
${message}
`;

    const text = await generateGeminiContentWithFallback(ai, contextPrompt, systemInstruction);
    return res.json({ reply: text || '요청하신 내용을 처리했습니다.' });
  } catch (err: any) {
    console.error('Chat API Error:', err?.name || 'ChatApiError');
    return res.status(400).json({ error: getKoreanGeminiErrorMsg(err) });
  }
});

// Vite Middleware for Dev or Static Serving for Prod
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
