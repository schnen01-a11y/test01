import React, { useState } from 'react';
import { ScheduleResult } from '../types';
import { Code, Copy, Check, Download, FileText } from 'lucide-react';

interface JsonOutputViewProps {
  schedule: ScheduleResult;
}

export const JsonOutputView: React.FC<JsonOutputViewProps> = ({ schedule }) => {
  const [copied, setCopied] = useState(false);

  // Format clean JSON object according to Section 11 ③-1 schema
  const formattedJsonData = {
    meta: schedule.meta,
    slots: schedule.slots.map((s) => ({
      slot_id: s.slot_id,
      date_label: s.date_label,
      date: s.date,
      time: s.time,
      position: s.position,
      program: s.programCode, // or s.program
      locked: s.locked,
      modified_by: s.modified_by,
      modified_at: s.modified_at,
    })),
  };

  const jsonString = JSON.stringify(formattedJsonData, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `schedule_${schedule.meta.title.replace(/\s+/g, '_')}_v${schedule.meta.version}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-stone-900 rounded-2xl border border-stone-800 p-6 text-white space-y-4 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-800 pb-3">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2 font-sans tracking-tight">
            <span className="w-6 h-6 rounded-md bg-stone-800 text-amber-400 text-xs font-bold flex items-center justify-center border border-amber-500/30">
              ③-1
            </span>
            <span>구조화 데이터 (시스템 연동용 JSON)</span>
          </h3>
          <p className="text-xs text-stone-400 mt-1">
            2단계 신청/대기 관리 시스템 및 데이터베이스 연동용 자동 생성 JSON 데이터입니다.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium rounded-lg border border-stone-700 transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-amber-400" />}
            <span>{copied ? '복사 완료' : 'JSON 복사'}</span>
          </button>

          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs rounded-lg shadow-sm transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>JSON 다운로드</span>
          </button>
        </div>
      </div>

      <div className="bg-stone-950 p-4 rounded-xl border border-stone-800 font-mono text-xs text-stone-300 max-h-80 overflow-y-auto leading-relaxed shadow-inner">
        <pre>{jsonString}</pre>
      </div>
    </div>
  );
};
