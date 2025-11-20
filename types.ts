export enum Mood {
  Great = 'Great',
  Good = 'Good',
  Neutral = 'Neutral',
  Down = 'Down',
  Stressed = 'Stressed'
}

export interface User {
  username: string;
  nickname: string;
}

export interface AIAnalysis {
  emotional_validation: string;
  cbt_reframing: string;
  core_value: string;
  encouragement: string;
}

export interface JournalEntry {
  id: string;
  date: string; // ISO string
  timestamp: number;
  content: string;
  mood: Mood;
  tags: string[];
  analysis?: AIAnalysis;
}

export interface UserStats {
  totalEntries: number;
  currentStreak: number;
  lastEntryDate: string | null;
}