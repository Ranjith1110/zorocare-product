import type { ProgramWords } from '../../../care/ProgramManagement';

/** Static labels only. Programs, reports and settings are loaded from the backend. */
export interface ProgramServiceConfig {
  service: 'care' | 'wellness';
  words: ProgramWords;
}
