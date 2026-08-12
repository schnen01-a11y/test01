import {
  ScheduleInput,
  ScheduleResult,
  Slot,
  ProgramSummary,
  ValidationResult,
  ConflictProtocolData,
  CompensationProposal,
  RecommendedAdjustment,
  ValidationItem,
} from '../types';

/**
 * Format date string e.g. "2026-09-01" + offsetDays -> "1일차 (9/1 화)" and ISO date "2026-09-01"
 */
export function formatDayLabel(startDateStr: string | null, dayIndex: number): { dateLabel: string; isoDate: string | null } {
  if (!startDateStr) {
    return { dateLabel: `${dayIndex}일차`, isoDate: null };
  }
  const dateObj = new Date(startDateStr);
  if (isNaN(dateObj.getTime())) {
    return { dateLabel: `${dayIndex}일차`, isoDate: null };
  }
  // Add dayIndex - 1 days
  const targetDate = new Date(dateObj);
  targetDate.setDate(targetDate.getDate() + (dayIndex - 1));

  const month = targetDate.getMonth() + 1;
  const date = targetDate.getDate();
  const daysOfWeek = ['일', '월', '화', '수', '목', '금', '토'];
  const dayName = daysOfWeek[targetDate.getDay()];

  const isoDate = targetDate.toISOString().split('T')[0];
  const dateLabel = `${dayIndex}일차 (${month}/${date} ${dayName})`;

  return { dateLabel, isoDate };
}

/**
 * Convert time string "10:00" to "T1000", "15:30" to "T1530"
 */
export function formatHHMM(timeStr: string): string {
  const cleaned = timeStr.replace(':', '').trim();
  if (cleaned.length === 4) return `T${cleaned}`;
  // Fallback
  return `T${cleaned.padStart(4, '0')}`;
}

/**
 * Generate slot_id e.g. D1-T1000-P1
 */
export function makeSlotId(dayIndex: number, timeStr: string, position: number): string {
  return `D${dayIndex}-${formatHHMM(timeStr)}-P${position}`;
}

/**
 * Calculate total available slots formula
 */
export function calculateTotalSlots(input: ScheduleInput): { totalSlots: number; formulaText: string } {
  const { days, timeSlots, concurrencyMode, commonConcurrency, customConcurrency } = input;
  
  if (concurrencyMode === 'common') {
    const total = days * timeSlots.length * commonConcurrency;
    const formulaText = `${days}일 × ${timeSlots.length}시간대 × ${commonConcurrency}개 = ${total}슬롯`;
    return { totalSlots: total, formulaText };
  } else {
    let slotsPerDay = 0;
    const timeParts: string[] = [];
    for (const t of timeSlots) {
      const conc = customConcurrency[t] || 1;
      slotsPerDay += conc;
      timeParts.push(`${t}: ${conc}개`);
    }
    const total = days * slotsPerDay;
    const formulaText = `${days}일 × (${timeParts.join(' + ')}) = ${total}슬롯`;
    return { totalSlots: total, formulaText };
  }
}

/**
 * Calculate target counts (Section 2 - Auto Equal Distribution if not set)
 */
export function resolveTargetCounts(input: ScheduleInput, totalSlots: number): {
  targets: Record<string, number>;
  isAutoEqual: Record<string, boolean>;
  hasCustomTargets: boolean;
} {
  const { programs } = input;
  const targets: Record<string, number> = {};
  const isAutoEqual: Record<string, boolean> = {};

  const specifiedPrograms = programs.filter((p) => p.targetCount !== null && p.targetCount !== undefined);
  const hasCustomTargets = specifiedPrograms.length > 0;

  if (hasCustomTargets) {
    for (const p of programs) {
      targets[p.code] = p.targetCount ?? 0;
      isAutoEqual[p.code] = false;
    }
  } else {
    // Equal distribution rule: Total slots / N
    const N = programs.length;
    if (N > 0) {
      const base = Math.floor(totalSlots / N);
      const remainder = totalSlots % N;
      for (let i = 0; i < N; i++) {
        const p = programs[i];
        const count = i < remainder ? base + 1 : base;
        targets[p.code] = count;
        isAutoEqual[p.code] = true;
      }
    }
  }

  return { targets, isAutoEqual, hasCustomTargets };
}

/**
 * Check Section 10 Condition Conflict Protocol
 */
export function checkConditionConflict(
  input: ScheduleInput,
  totalSlots: number,
  targets: Record<string, number>
): ConflictProtocolData | null {
  const totalTargetSum = Object.values(targets).reduce((a, b) => a + b, 0);

  // Check 1: program target sum vs total available slots
  const diff = totalTargetSum - totalSlots;

  // Check 2: date targets sum vs program targets
  let dateTargetMismatch = false;
  for (const p of input.programs) {
    if (p.dateTargets) {
      const sum = Object.values(p.dateTargets).reduce((a, b) => a + b, 0);
      if (p.targetCount !== null && sum !== p.targetCount) {
        dateTargetMismatch = true;
      }
    }
  }

  if (diff === 0 && !dateTargetMismatch) {
    return null; // No conflict
  }

  // Conflict exists!
  let problemDescription = '';
  if (diff !== 0) {
    problemDescription = `입력된 프로그램별 목표 운영 횟수의 합계(${totalTargetSum}회)가 가능한 전체 슬롯 수(${totalSlots}회)와 ${
      diff > 0 ? `${diff}회 초과` : `${Math.abs(diff)}회 부족`
    }합니다.`;
  } else if (dateTargetMismatch) {
    problemDescription = '프로그램의 날짜별 목표 운영 횟수의 합계가 해당 프로그램의 전체 목표 운영 횟수와 일치하지 않습니다.';
  }

  // Calculate recommended adjustments (proportional reduction starting from highest target)
  const recommendedAdjustments: RecommendedAdjustment[] = [];
  if (diff > 0) {
    // Proportionally reduce from programs with highest target
    let remainingToCut = diff;
    const sortedProgs = [...input.programs].sort(
      (a, b) => (targets[b.code] || 0) - (targets[a.code] || 0)
    );

    const tempTargets = { ...targets };
    while (remainingToCut > 0) {
      let cutMade = false;
      for (const p of sortedProgs) {
        if (remainingToCut <= 0) break;
        if (tempTargets[p.code] > 1) {
          tempTargets[p.code] -= 1;
          remainingToCut -= 1;
          cutMade = true;
        }
      }
      if (!cutMade) break;
    }

    for (const p of input.programs) {
      recommendedAdjustments.push({
        programCode: p.code,
        name: p.name,
        original: targets[p.code],
        recommended: tempTargets[p.code],
      });
    }
  }

  return {
    hasConflict: true,
    totalAvailableSlots: totalSlots,
    totalTargetSum,
    difference: diff,
    problemDescription,
    recommendedAdjustments,
  };
}

/**
 * Main Schedule Generator Engine
 */
export function generateSchedule(
  input: ScheduleInput,
  existingSlots?: Slot[],
  version: number = 1,
  approvedConflict: boolean = false
): ScheduleResult {
  const { totalSlots, formulaText } = calculateTotalSlots(input);
  const { targets, isAutoEqual } = resolveTargetCounts(input, totalSlots);

  // Check 1-8: Max concurrency > Total programs count
  const maxConcurrency =
    input.concurrencyMode === 'common'
      ? input.commonConcurrency
      : Math.max(...Object.values(input.customConcurrency), 1);

  if (maxConcurrency > input.programs.length) {
    throw new Error(
      `한 시간대의 동시 운영 수(${maxConcurrency}개)가 전체 프로그램 수(${input.programs.length}개)를 초과합니다. 동일 시간대 내 중복 배정이 금지되므로 편성을 진행할 수 없습니다.`
    );
  }

  // Conflict Protocol Check
  const conflictData = checkConditionConflict(input, totalSlots, targets);
  if (conflictData && conflictData.hasConflict && !input.allowOverrideConflict && !approvedConflict) {
    return {
      meta: {
        title: input.title,
        period: input.startDate ? `${input.startDate} ~ (${input.days}일간)` : null,
        days: input.days,
        times: input.timeSlots,
        programs: input.programs.map((p) => p.name),
        concurrency:
          input.concurrencyMode === 'common'
            ? input.timeSlots.reduce((acc, t) => ({ ...acc, [t]: input.commonConcurrency }), {})
            : input.customConcurrency,
        total_slots: totalSlots,
        generated_at: new Date().toISOString(),
        version,
      },
      summary: [],
      slots: [],
      validation: {
        totalSlots: { status: 'fail', message: `총 슬롯(${totalSlots})과 목표 합계(${conflictData.totalTargetSum}) 불일치` },
        programCounts: { status: 'fail', message: '목표 횟수 불일치' },
        dateCounts: { status: 'na' },
        noDuplicateInTimeSlot: { status: 'pass' },
        timeDispersion: { status: 'off' },
        combinationDiversity: { status: 'off' },
      },
      reasons: [],
      conflictData,
    };
  }

  // Initialize Slots Grid
  const slotsGrid: Slot[] = [];
  const lockedSlotMap = new Map<string, Slot>();

  if (existingSlots) {
    for (const s of existingSlots) {
      if (s.locked) {
        lockedSlotMap.set(s.slot_id, s);
      }
    }
  }

  // Create empty slots or place locked slots
  for (let d = 1; d <= input.days; d++) {
    const { dateLabel, isoDate } = formatDayLabel(input.startDate, d);
    for (const t of input.timeSlots) {
      const conc = input.concurrencyMode === 'common' ? input.commonConcurrency : input.customConcurrency[t] || 1;
      for (let p = 1; p <= conc; p++) {
        const slot_id = makeSlotId(d, t, p);
        if (lockedSlotMap.has(slot_id)) {
          slotsGrid.push({ ...lockedSlotMap.get(slot_id)! });
        } else {
          slotsGrid.push({
            slot_id,
            date_label: dateLabel,
            date: isoDate,
            dayIndex: d,
            time: t,
            position: p,
            program: '',
            programCode: '',
            locked: false,
            modified_by: 'ai',
            modified_at: null,
          });
        }
      }
    }
  }

  // Solver algorithm: Fill empty slots
  const programMap = new Map(input.programs.map((p) => [p.code, p]));
  const currentProgramCounts: Record<string, number> = {};
  const currentDailyCounts: Record<number, Record<string, number>> = {};
  const currentTimeSlotCounts: Record<string, Record<string, number>> = {};
  const combinationHistory: Record<string, string[]> = {}; // key: "D1-10:00", value: programCode[]

  for (const p of input.programs) {
    currentProgramCounts[p.code] = 0;
    for (let d = 1; d <= input.days; d++) {
      if (!currentDailyCounts[d]) currentDailyCounts[d] = {};
      currentDailyCounts[d][p.code] = 0;
    }
    for (const t of input.timeSlots) {
      if (!currentTimeSlotCounts[t]) currentTimeSlotCounts[t] = {};
      currentTimeSlotCounts[t][p.code] = 0;
    }
  }

  // Tally locked slots
  for (const s of slotsGrid) {
    if (s.locked && s.programCode) {
      currentProgramCounts[s.programCode] = (currentProgramCounts[s.programCode] || 0) + 1;
      if (currentDailyCounts[s.dayIndex]) {
        currentDailyCounts[s.dayIndex][s.programCode] = (currentDailyCounts[s.dayIndex][s.programCode] || 0) + 1;
      }
      if (currentTimeSlotCounts[s.time]) {
        currentTimeSlotCounts[s.time][s.programCode] = (currentTimeSlotCounts[s.time][s.programCode] || 0) + 1;
      }
      const key = `${s.dayIndex}-${s.time}`;
      if (!combinationHistory[key]) combinationHistory[key] = [];
      combinationHistory[key].push(s.programCode);
    }
  }

  // Group empty slots by (day, time)
  const timeSlotGroups: Map<string, Slot[]> = new Map();
  for (const s of slotsGrid) {
    const key = `${s.dayIndex}-${s.time}`;
    if (!timeSlotGroups.has(key)) timeSlotGroups.set(key, []);
    timeSlotGroups.get(key)!.push(s);
  }

  // Solve slot assignment
  for (const [groupKey, groupSlots] of timeSlotGroups.entries()) {
    const [dStr, t] = groupKey.split('-');
    const dayIdx = parseInt(dStr, 10);

    // Existing programs in this time slot
    const assignedInTimeSlot = groupSlots.filter((s) => s.locked).map((s) => s.programCode);

    const emptySlots = groupSlots.filter((s) => !s.locked);

    for (const emptySlot of emptySlots) {
      // Pick best candidate program
      let bestProg: string | null = null;
      let maxScore = -Infinity;

      for (const prog of input.programs) {
        const code = prog.code;

        // Mandatory Rule 0-5 & 1-2: No duplicate program in same time slot!
        if (assignedInTimeSlot.includes(code)) {
          continue; // strictly skip
        }

        const target = targets[code] || 0;
        const currentCount = currentProgramCounts[code] || 0;

        let score = 0;

        // Priority 2: Target count fulfillment score
        const needed = target - currentCount;
        score += needed * 100;

        // Priority 3: Daily target match score
        if (prog.dateTargets && prog.dateTargets[dayIdx] !== undefined) {
          const dailyTarget = prog.dateTargets[dayIdx];
          const dailyCurrent = currentDailyCounts[dayIdx]?.[code] || 0;
          score += (dailyTarget - dailyCurrent) * 50;
        }

        // Priority 4: Time slot dispersion score (if enabled)
        if (input.timeDispersion) {
          const timeSlotCount = currentTimeSlotCounts[t]?.[code] || 0;
          score -= timeSlotCount * 20; // penalize over-assignment to same time slot
        }

        // Priority 5: Combination diversity score (if enabled)
        if (input.diversityMode) {
          // Check how many times this program code was paired with currently assignedInTimeSlot in other days
          for (const otherKey in combinationHistory) {
            if (otherKey !== groupKey) {
              const otherCombo = combinationHistory[otherKey];
              for (const existingCode of assignedInTimeSlot) {
                if (otherCombo.includes(existingCode) && otherCombo.includes(code)) {
                  score -= 15; // penalty for repeating pair
                }
              }
            }
          }
        }

        // Add small random noise for diversity when "다른 편성안" is requested
        score += Math.random() * 5;

        if (score > maxScore) {
          maxScore = score;
          bestProg = code;
        }
      }

      // If no valid program found without duplication, pick any least used
      if (!bestProg) {
        const validProgs = input.programs.filter((p) => !assignedInTimeSlot.includes(p.code));
        if (validProgs.length > 0) {
          validProgs.sort((a, b) => (currentProgramCounts[a.code] || 0) - (currentProgramCounts[b.code] || 0));
          bestProg = validProgs[0].code;
        } else {
          // Fallback if constrained
          bestProg = input.programs[0].code;
        }
      }

      // Assign selected program
      const progObj = programMap.get(bestProg)!;
      emptySlot.program = progObj.name;
      emptySlot.programCode = progObj.code;

      assignedInTimeSlot.push(bestProg);
      currentProgramCounts[bestProg] = (currentProgramCounts[bestProg] || 0) + 1;
      currentDailyCounts[dayIdx][bestProg] = (currentDailyCounts[dayIdx][bestProg] || 0) + 1;
      currentTimeSlotCounts[t][bestProg] = (currentTimeSlotCounts[t][bestProg] || 0) + 1;

      if (!combinationHistory[groupKey]) combinationHistory[groupKey] = [];
      combinationHistory[groupKey].push(bestProg);
    }
  }

  // Section 9: Self-Verification Loop (재검산)
  const validation = runSelfVerification(input, slotsGrid, targets, totalSlots);

  // Generate Program Summaries (Section 11 ②)
  const summary: ProgramSummary[] = input.programs.map((p) => {
    const targetCount = targets[p.code] || 0;
    const actualCount = slotsGrid.filter((s) => s.programCode === p.code).length;
    return {
      program: p.name,
      programCode: p.code,
      targetCount,
      isAutoEquallyDistributed: isAutoEqual[p.code] ?? true,
      actualCount,
      difference: actualCount - targetCount,
    };
  });

  // Reasons (Section 11 ⑤)
  const reasons: string[] = [
    `프로그램별 운영 횟수 ${input.programs.length > 0 && isAutoEqual[input.programs[0].code] ? '균등 배분' : '목표 횟수'} 기준 배치`,
    '동일 시간대 내 동일 프로그램 중복 배정 엄격 금지 적용',
    input.timeDispersion ? '특정 시간대 편중을 예방하는 시간대 균등 분산 배치' : '시간대 분산 미적용 기본 순차 배치',
    input.diversityMode ? '시간대별 프로그램 조합 반복을 최소화한 다양성 확보' : '조합 다양성 미적용',
    '담당자 수동 고정(locked) 슬롯 최우선 보존 및 반영',
  ];

  return {
    meta: {
      title: input.title,
      period: input.startDate ? `${input.startDate} ~ (${input.days}일간)` : null,
      days: input.days,
      times: input.timeSlots,
      programs: input.programs.map((p) => p.name),
      concurrency:
        input.concurrencyMode === 'common'
          ? input.timeSlots.reduce((acc, t) => ({ ...acc, [t]: input.commonConcurrency }), {})
          : input.customConcurrency,
      total_slots: totalSlots,
      generated_at: new Date().toISOString(),
      version,
    },
    summary,
    slots: slotsGrid,
    validation,
    reasons,
    conflictData: approvedConflict ? conflictData : null,
    isApprovedConflict: approvedConflict,
    originalAiSlots: JSON.parse(JSON.stringify(slotsGrid)),
  };
}

/**
 * Self Verification Loop (Section 9)
 */
export function runSelfVerification(
  input: ScheduleInput,
  slots: Slot[],
  targets: Record<string, number>,
  expectedTotalSlots: number
): ValidationResult {
  const actualTotal = slots.length;
  const totalSlotsVal: ValidationItem =
    actualTotal === expectedTotalSlots
      ? { status: 'pass' }
      : { status: 'fail', message: `총 슬롯 수 불일치 (예상 ${expectedTotalSlots}, 실제 ${actualTotal})` };

  // 1. Same time slot duplication check
  const duplicateDetails: string[] = [];
  const timeSlotGroups: Record<string, Slot[]> = {};
  for (const s of slots) {
    const key = `${s.date_label} ${s.time}`;
    if (!timeSlotGroups[key]) timeSlotGroups[key] = [];
    timeSlotGroups[key].push(s);
  }

  for (const [key, group] of Object.entries(timeSlotGroups)) {
    const codes = group.map((s) => s.programCode);
    const uniqueCodes = new Set(codes);
    if (codes.length !== uniqueCodes.size) {
      duplicateDetails.push(`${key} 시간대에 동일 프로그램 중복 배정됨`);
    }
  }

  const noDuplicateVal: ValidationItem =
    duplicateDetails.length === 0
      ? { status: 'pass' }
      : { status: 'fail', details: duplicateDetails };

  // 2. Program target counts check
  const programCountDetails: string[] = [];
  let isProgramPass = true;
  for (const p of input.programs) {
    const target = targets[p.code] || 0;
    const actual = slots.filter((s) => s.programCode === p.code).length;
    if (actual !== target) {
      isProgramPass = false;
      programCountDetails.push(
        `${p.name} (${p.code}): 목표 ${target}회, 실제 ${actual}회 (차이 ${actual - target > 0 ? `+${actual - target}` : actual - target}회)`
      );
    }
  }

  const programCountsVal: ValidationItem = isProgramPass
    ? { status: 'pass' }
    : { status: 'warn', details: programCountDetails };

  // 3. Date counts check
  let hasDateTargets = false;
  const dateCountDetails: string[] = [];
  let isDatePass = true;
  for (const p of input.programs) {
    if (p.dateTargets) {
      hasDateTargets = true;
      for (let d = 1; d <= input.days; d++) {
        const dt = p.dateTargets[d];
        if (dt !== undefined) {
          const actual = slots.filter((s) => s.programCode === p.code && s.dayIndex === d).length;
          if (actual !== dt) {
            isDatePass = false;
            dateCountDetails.push(`${d}일차 ${p.name}: 목표 ${dt}회, 실제 ${actual}회`);
          }
        }
      }
    }
  }

  const dateCountsVal: ValidationItem = !hasDateTargets
    ? { status: 'na' }
    : isDatePass
    ? { status: 'pass' }
    : { status: 'warn', details: dateCountDetails };

  // 4. Time slot dispersion check
  let timeDispersionVal: ValidationItem;
  if (!input.timeDispersion) {
    timeDispersionVal = { status: 'off' };
  } else {
    const dispersionDetails: string[] = [];
    for (const p of input.programs) {
      const counts = input.timeSlots.map(
        (t) => slots.filter((s) => s.programCode === p.code && s.time === t).length
      );
      const min = Math.min(...counts);
      const max = Math.max(...counts);
      if (max - min > 2) {
        dispersionDetails.push(`${p.name}: 시간대별 배정 편차 발생 (최소 ${min}회 ~ 최대 ${max}회)`);
      }
    }
    timeDispersionVal =
      dispersionDetails.length === 0
        ? { status: 'pass' }
        : { status: 'warn', details: dispersionDetails };
  }

  // 5. Combination diversity check
  let combinationVal: ValidationItem;
  if (!input.diversityMode) {
    combinationVal = { status: 'off' };
  } else {
    const comboMap: Record<string, number> = {};
    for (const group of Object.values(timeSlotGroups)) {
      const codes = group.map((s) => s.programCode).sort().join(',');
      if (codes) {
        comboMap[codes] = (comboMap[codes] || 0) + 1;
      }
    }
    const repeated = Object.entries(comboMap).filter(([_, count]) => count > 2);
    combinationVal =
      repeated.length === 0
        ? { status: 'pass' }
        : {
            status: 'warn',
            details: repeated.map(([combo, count]) => `조합 {${combo}}이(가) ${count}회 반복 배정됨`),
          };
  }

  return {
    totalSlots: totalSlotsVal,
    programCounts: programCountsVal,
    dateCounts: dateCountsVal,
    noDuplicateInTimeSlot: noDuplicateVal,
    timeDispersion: timeDispersionVal,
    combinationDiversity: combinationVal,
  };
}

/**
 * Handle Manager Manual Slot Editing (Section 8-2)
 */
export function updateSingleSlot(
  currentResult: ScheduleResult,
  input: ScheduleInput,
  slot_id: string,
  newProgramCode: string,
  modifiedBy: 'manager' | 'ai' = 'manager'
): { updatedResult: ScheduleResult; compensationProposal?: CompensationProposal } {
  const slots = currentResult.slots.map((s) => ({ ...s }));
  const targetSlot = slots.find((s) => s.slot_id === slot_id);

  if (!targetSlot) {
    throw new Error(`슬롯 ID '${slot_id}'를 찾을 수 없습니다.`);
  }

  const oldProgramCode = targetSlot.programCode;
  const programObj = input.programs.find((p) => p.code === newProgramCode);

  if (!programObj) {
    throw new Error(`프로그램 코드 '${newProgramCode}'가 올바르지 않습니다.`);
  }

  // Update only this target slot
  targetSlot.program = programObj.name;
  targetSlot.programCode = programObj.code;
  targetSlot.locked = true;
  targetSlot.modified_by = modifiedBy;
  targetSlot.modified_at = new Date().toISOString();

  const { totalSlots } = calculateTotalSlots(input);
  const { targets, isAutoEqual } = resolveTargetCounts(input, totalSlots);

  // Re-run validation
  const validation = runSelfVerification(input, slots, targets, totalSlots);

  // Generate Program Summary
  const summary: ProgramSummary[] = input.programs.map((p) => {
    const targetCount = targets[p.code] || 0;
    const actualCount = slots.filter((s) => s.programCode === p.code).length;
    return {
      program: p.name,
      programCode: p.code,
      targetCount,
      isAutoEquallyDistributed: isAutoEqual[p.code] ?? true,
      actualCount,
      difference: actualCount - targetCount,
    };
  });

  // Generate Compensation Proposal (Section 8-2 3번)
  let compensationProposal: CompensationProposal | undefined = undefined;

  if (oldProgramCode !== newProgramCode) {
    // oldProgramCode lost 1 count, newProgramCode gained 1 count
    // Look for an unlocked slot where program is newProgramCode, and can be safely swapped to oldProgramCode
    const candidateSlot = slots.find((s) => {
      if (s.locked || s.programCode !== newProgramCode || s.slot_id === slot_id) return false;

      // Check if oldProgramCode is already in candidateSlot's time slot
      const sameTimeSlots = slots.filter(
        (st) => st.date_label === s.date_label && st.time === s.time
      );
      const hasOldCode = sameTimeSlots.some((st) => st.programCode === oldProgramCode);
      return !hasOldCode;
    });

    if (candidateSlot) {
      const oldProgObj = input.programs.find((p) => p.code === oldProgramCode);
      const oldName = oldProgObj ? oldProgObj.name : oldProgramCode;
      compensationProposal = {
        slot_id: candidateSlot.slot_id,
        currentProgram: candidateSlot.program,
        proposedProgram: oldName,
        reason: `${candidateSlot.slot_id}의 ${candidateSlot.program}을(를) ${oldName}(으)로 바꾸면 목표 운영 횟수가 다시 맞춰집니다. 적용할까요?`,
      };
    }
  }

  const updatedResult: ScheduleResult = {
    ...currentResult,
    meta: {
      ...currentResult.meta,
      version: currentResult.meta.version + 1,
      generated_at: new Date().toISOString(),
    },
    summary,
    slots,
    validation,
    compensationProposal,
  };

  return { updatedResult, compensationProposal };
}

/**
 * Release / Unlock a single locked slot (Section 8-2)
 */
export function unlockSingleSlot(
  currentResult: ScheduleResult,
  input: ScheduleInput,
  slot_id: string
): ScheduleResult {
  const slots = currentResult.slots.map((s) => ({ ...s }));
  const targetSlot = slots.find((s) => s.slot_id === slot_id);

  if (!targetSlot) {
    throw new Error(`슬롯 ID '${slot_id}'를 찾을 수 없습니다.`);
  }

  targetSlot.locked = false;
  targetSlot.modified_by = 'manager';
  targetSlot.modified_at = new Date().toISOString();

  const { totalSlots } = calculateTotalSlots(input);
  const { targets, isAutoEqual } = resolveTargetCounts(input, totalSlots);

  // Re-run self verification
  const validation = runSelfVerification(input, slots, targets, totalSlots);

  // Generate Program Summary
  const summary: ProgramSummary[] = input.programs.map((p) => {
    const targetCount = targets[p.code] || 0;
    const actualCount = slots.filter((s) => s.programCode === p.code).length;
    return {
      program: p.name,
      programCode: p.code,
      targetCount,
      isAutoEquallyDistributed: isAutoEqual[p.code] ?? true,
      actualCount,
      difference: actualCount - targetCount,
    };
  });

  return {
    ...currentResult,
    meta: {
      ...currentResult.meta,
      version: currentResult.meta.version + 1,
      generated_at: new Date().toISOString(),
    },
    summary,
    slots,
    validation,
    compensationProposal: undefined,
  };
}

/**
 * Release / Unlock all locked slots
 */
export function unlockAllSlots(
  currentResult: ScheduleResult,
  input: ScheduleInput
): ScheduleResult {
  const slots = currentResult.slots.map((s) => ({ ...s, locked: false }));

  const { totalSlots } = calculateTotalSlots(input);
  const { targets, isAutoEqual } = resolveTargetCounts(input, totalSlots);

  const validation = runSelfVerification(input, slots, targets, totalSlots);

  const summary: ProgramSummary[] = input.programs.map((p) => {
    const targetCount = targets[p.code] || 0;
    const actualCount = slots.filter((s) => s.programCode === p.code).length;
    return {
      program: p.name,
      programCode: p.code,
      targetCount,
      isAutoEquallyDistributed: isAutoEqual[p.code] ?? true,
      actualCount,
      difference: actualCount - targetCount,
    };
  });

  return {
    ...currentResult,
    meta: {
      ...currentResult.meta,
      version: currentResult.meta.version + 1,
      generated_at: new Date().toISOString(),
    },
    summary,
    slots,
    validation,
    compensationProposal: undefined,
  };
}
