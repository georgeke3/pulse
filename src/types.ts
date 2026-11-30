export type EventType = 'training' | 'recovery' | 'win' | 'sleep' | 'gratitude';
export type Duration = '<1h' | 'couple hours' | 'half day' | 'whole day';

export interface ScaleAnchor {
  value: number;
  label: string;
  description: string;
}

export interface QuestionOption {
  value: number;
  label: string;
  description?: string;
}

export interface DailyQuestion {
  id: string;
  prompt: string;
  options: QuestionOption[];
}

export interface Event {
  id: string;
  type: EventType;
  category: string;
  intensity: number; // Subjective (1-4)
  objectiveIntensity: number; // Objective (1-10)
  duration: Duration;
  custom_data: Record<string, any>;
  notes?: string;
  date: string; 
  isExpected?: boolean;
  streakCategory?: string;
}

export interface DayData {
  events: Event[];
  answers: Record<string, number>;
  note?: string;
  motto?: string;
}

export interface Config {
  categories: {
    training: string[];
    recovery: string[];
  };
  scales: {
    training: {
      objective: ScaleAnchor[];
      subjective: ScaleAnchor[];
    };
    recovery: {
      objective: ScaleAnchor[];
      subjective: ScaleAnchor[];
    };
    /** Sleep quality (how restorative), 1-10. The amount of sleep is the load control, not a scale. */
    sleep: {
      objective: ScaleAnchor[];
    };
  };
  daily_questions: DailyQuestion[];
}

export type TruthUtility = 'Bullseye' | 'Over-Indexed' | 'Hallucination' | 'Unrealistic';

export interface CoachingReport {
  id: string;
  date: string; // ISO string of when it was generated
  content: string;
  dataSnapshot: any; // The data it analyzed
  mode?: 'Standard' | 'Action Plan' | 'Philosophical';
  feedback?: string;
  truthUtility?: TruthUtility;
}

export interface AppState {
  config: Config;
  days: Record<string, DayData>;
  mottos: string[];
  streakCategories: string[];
  anthropicKey?: string;
  systemPrompt?: string;
  coachingHistory: CoachingReport[];
}
