export interface ProgramItem {
  id: string;
  code: string;
  name: string;
  targetCount: number | null; // null if auto equal distribution
  dateTargets?: Record<number, number> | null; // day index (1-based) -> count
}

export interface ScheduleInput {
  title: string;
  startDate: string | null; // e.g. "2026-09-01"
  days: number;
  timeSlots: string[];
  concurrencyMode: 'common' | 'custom';
  commonConcurrency: number;
  customConcurrency: Record<string, number>; // timeSlot -> concurrency
  programs: ProgramItem[];
  timeDispersion: boolean; // default: true
  diversityMode: boolean; // default: true
  allowOverrideConflict?: boolean;
}

export interface Slot {
  slot_id: string; // e.g. D1-T1000-P1
  date_label: string; // e.g. "1일차" or "1일차 (9/1 화)"
  date: string | null; // e.g. "2026-09-01" or null
  dayIndex: number; // 1-based
  time: string; // "10:00"
  position: number; // 1-based index in the time slot
  program: string; // Program display name or code
  programCode: string; // Program code e.g. "A"
  locked: boolean;
  modified_by: 'ai' | 'manager';
  modified_at: string | null;
}

export interface ScheduleMetadata {
  title: string;
  period: string | null;
  days: number;
  times: string[];
  programs: string[];
  concurrency: Record<string, number>;
  total_slots: number;
  generated_at: string | null;
  version: number;
}

export interface ProgramSummary {
  program: string;
  programCode: string;
  targetCount: number;
  isAutoEquallyDistributed: boolean;
  actualCount: number;
  difference: number;
}

export interface ValidationItem {
  status: 'pass' | 'warn' | 'fail' | 'na' | 'off';
  message?: string;
  details?: string[];
}

export interface ValidationResult {
  totalSlots: ValidationItem;
  programCounts: ValidationItem;
  dateCounts: ValidationItem;
  noDuplicateInTimeSlot: ValidationItem;
  timeDispersion: ValidationItem;
  combinationDiversity: ValidationItem;
}

export interface RecommendedAdjustment {
  programCode: string;
  name: string;
  original: number;
  recommended: number;
}

export interface ConflictProtocolData {
  hasConflict: boolean;
  totalAvailableSlots: number;
  totalTargetSum: number;
  difference: number;
  problemDescription: string;
  recommendedAdjustments: RecommendedAdjustment[];
}

export interface CompensationProposal {
  slot_id: string;
  currentProgram: string;
  proposedProgram: string;
  reason: string;
}

export interface ScheduleResult {
  meta: ScheduleMetadata;
  summary: ProgramSummary[];
  slots: Slot[];
  validation: ValidationResult;
  reasons: string[];
  conflictData?: ConflictProtocolData | null;
  originalAiSlots?: Slot[];
  compensationProposal?: CompensationProposal | null;
  isApprovedConflict?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant' | 'system';
  text: string;
  timestamp: string;
  updatedSchedule?: ScheduleResult;
  compensationProposal?: CompensationProposal;
}
