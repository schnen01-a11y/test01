import React, { useState } from 'react';
import { ScheduleResult, Slot, ScheduleInput } from '../types';
import { Lock, Unlock, Edit3, Check, Filter, Sparkles, AlertCircle } from 'lucide-react';

interface ScheduleTableViewProps {
  schedule: ScheduleResult;
  input: ScheduleInput;
  onUpdateSlot: (slot_id: string, newProgramCode: string) => void;
  onUnlockSlot: (slot_id: string) => void;
  onUnlockAllSlots?: () => void;
}

export const ScheduleTableView: React.FC<ScheduleTableViewProps> = ({
  schedule,
  input,
  onUpdateSlot,
  onUnlockSlot,
  onUnlockAllSlots,
}) => {
  const { slots, meta } = schedule;
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [selectedDayFilter, setSelectedDayFilter] = useState<number | 'all'>('all');

  const lockedCount = slots.filter((s) => s.locked).length;

  // Find max concurrency across time slots for column rendering
  const maxConcurrency = Math.max(
    ...meta.times.map((t) => meta.concurrency[t] || 1),
    1
  );

  // Group slots by (dayIndex, time)
  const groupedSlots: {
    dayIndex: number;
    dateLabel: string;
    time: string;
    slots: Slot[];
  }[] = [];

  for (let d = 1; d <= meta.days; d++) {
    if (selectedDayFilter !== 'all' && selectedDayFilter !== d) continue;

    for (const t of meta.times) {
      const timeSlots = slots.filter((s) => s.dayIndex === d && s.time === t);
      if (timeSlots.length > 0) {
        groupedSlots.push({
          dayIndex: d,
          dateLabel: timeSlots[0].date_label,
          time: t,
          slots: timeSlots,
        });
      }
    }
  }

  // Program color badges map
  const programColors: Record<string, string> = {
    A: 'bg-amber-500/10 text-amber-900 border-amber-300 font-bold',
    B: 'bg-emerald-500/10 text-emerald-900 border-emerald-300 font-bold',
    C: 'bg-sky-500/10 text-sky-900 border-sky-300 font-bold',
    D: 'bg-stone-800/10 text-stone-900 border-stone-300 font-bold',
    E: 'bg-purple-500/10 text-purple-900 border-purple-300 font-bold',
    F: 'bg-rose-500/10 text-rose-900 border-rose-300 font-bold',
  };

  const getProgramBadgeStyle = (code: string) => {
    return (
      programColors[code] ||
      'bg-stone-100 text-stone-800 border-stone-300 font-bold'
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-4">
      {/* Table Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
        <div>
          <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2 font-sans tracking-tight">
            <span className="w-6 h-6 rounded-md bg-stone-900 text-amber-400 text-xs font-bold flex items-center justify-center border border-amber-500/30">
              ③
            </span>
            <span>전체 회차 편성표</span>
            {lockedCount > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 text-xs px-2.5 py-0.5 bg-amber-50 text-amber-900 border border-amber-300 rounded-md font-semibold">
                <Lock className="w-3 h-3 text-amber-700" />
                {lockedCount}개 고정됨
              </span>
            )}
          </h3>
          <p className="text-xs text-stone-500 mt-1">
            슬롯을 클릭하면 수동 수정 가능하며, 고정(🔒) 상태 슬롯은 해제 버튼을 클릭해 언제든 AI 재배정이 가능하도록 초기화할 수 있습니다.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {lockedCount > 0 && onUnlockAllSlots && (
            <button
              onClick={onUnlockAllSlots}
              className="px-2.5 py-1 text-xs bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg font-semibold transition flex items-center gap-1 shadow-2xs"
              title="모든 고정(locked) 슬롯 상태를 해제하여 AI가 자유롭게 재배정할 수 있도록 설정"
            >
              <Unlock className="w-3.5 h-3.5 text-amber-700" />
              <span>전체 고정 해제</span>
            </button>
          )}

          {/* Day Filter */}
          <div className="flex items-center space-x-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-stone-400" />
            <span className="text-stone-600 font-medium">일차 필터:</span>
            <button
              onClick={() => setSelectedDayFilter('all')}
              className={`px-2 py-1 rounded-lg font-medium transition ${
                selectedDayFilter === 'all'
                  ? 'bg-stone-900 text-white font-bold'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              전체
            </button>
            {Array.from({ length: meta.days }, (_, i) => i + 1).map((d) => (
              <button
                key={d}
                onClick={() => setSelectedDayFilter(d)}
                className={`px-2 py-1 rounded-lg font-medium transition ${
                  selectedDayFilter === d
                    ? 'bg-stone-900 text-white font-bold'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {d}일차
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Schedule Table */}
      <div className="border border-stone-200/80 rounded-xl overflow-x-auto shadow-2xs">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-stone-900 text-stone-100 font-bold">
            <tr>
              <th className="p-3 w-28 text-center border-r border-stone-800">날짜</th>
              <th className="p-3 w-24 text-center border-r border-stone-800">시간</th>
              {Array.from({ length: maxConcurrency }, (_, i) => i + 1).map((pos) => (
                <th key={pos} className="p-3 text-center border-r border-stone-800 last:border-r-0">
                  프로그램 {pos}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200/80 bg-white font-medium">
            {groupedSlots.map((row, idx) => (
              <tr key={`${row.dayIndex}-${row.time}`} className="hover:bg-stone-50/80 transition">
                <td className="p-3 text-center font-bold text-stone-900 bg-stone-50/60 border-r border-stone-200/80">
                  {row.dateLabel}
                </td>
                <td className="p-3 text-center font-mono font-bold text-amber-800 bg-amber-50/30 border-r border-stone-200/80">
                  {row.time}
                </td>

                {/* Render Pos 1..maxConcurrency */}
                {Array.from({ length: maxConcurrency }, (_, pIdx) => pIdx + 1).map((pos) => {
                  const slotItem = row.slots.find((s) => s.position === pos);

                  if (!slotItem) {
                    return (
                      <td
                        key={pos}
                        className="p-3 text-center text-stone-300 border-r border-stone-200/80 last:border-r-0 bg-stone-50/30"
                      >
                        —
                      </td>
                    );
                  }

                  const isEditing = editingSlotId === slotItem.slot_id;

                  return (
                    <td
                      key={pos}
                      className="p-2.5 text-center border-r border-stone-200/80 last:border-r-0 relative group"
                    >
                      {isEditing ? (
                        <div className="flex items-center justify-center gap-1 flex-wrap">
                          <select
                            autoFocus
                            defaultValue={slotItem.programCode}
                            onChange={(e) => {
                              onUpdateSlot(slotItem.slot_id, e.target.value);
                              setEditingSlotId(null);
                            }}
                            className="px-2 py-1 text-xs border border-amber-500 rounded-md font-bold focus:ring-2 focus:ring-amber-500 bg-white text-stone-900"
                          >
                            {input.programs.map((p) => (
                              <option key={p.code} value={p.code}>
                                {p.code}: {p.name}
                              </option>
                            ))}
                          </select>
                          {slotItem.locked && (
                            <button
                              type="button"
                              onClick={() => {
                                onUnlockSlot(slotItem.slot_id);
                                setEditingSlotId(null);
                              }}
                              className="px-2 py-1 text-[11px] bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-md font-bold border border-amber-300 transition flex items-center gap-1 shadow-2xs"
                              title="고정(locked) 상태 해제하여 AI 재배정 가능하게 변경"
                            >
                              <Unlock className="w-3 h-3 text-amber-800" />
                              <span>고정 해제</span>
                            </button>
                          )}
                          <button
                            onClick={() => setEditingSlotId(null)}
                            className="p-1 text-stone-400 hover:text-stone-600 text-[10px]"
                          >
                            취소
                          </button>
                        </div>
                      ) : (
                        <div
                          onClick={() => setEditingSlotId(slotItem.slot_id)}
                          className={`cursor-pointer inline-flex items-center justify-between w-full px-3 py-1.5 rounded-lg border text-xs transition hover:shadow-xs ${getProgramBadgeStyle(
                            slotItem.programCode
                          )}`}
                          title={`슬롯 ID: ${slotItem.slot_id} (클릭 시 수정 및 고정)`}
                        >
                          <span className="font-bold truncate inline-flex items-center gap-1">
                            <span>{slotItem.program}</span>
                            {slotItem.locked && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUnlockSlot(slotItem.slot_id);
                                }}
                                className="ml-1 px-1.5 py-0.5 text-[10px] bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-md font-semibold border border-amber-300 transition inline-flex items-center gap-0.5 shadow-2xs group/lock cursor-pointer shrink-0"
                                title="고정 해제 (클릭 시 자물쇠가 해제되고 AI가 다시 배정할 수 있게 됩니다)"
                              >
                                <Lock className="w-3 h-3 text-amber-700 group-hover/lock:hidden" />
                                <Unlock className="w-3 h-3 text-amber-800 hidden group-hover/lock:inline" />
                                <span>해제</span>
                              </button>
                            )}
                          </span>

                          <span className="text-[10px] text-stone-400 font-mono opacity-0 group-hover:opacity-100 transition shrink-0 ml-1">
                            {slotItem.slot_id}
                          </span>
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
