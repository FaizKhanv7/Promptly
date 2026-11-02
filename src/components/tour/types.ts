import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { TourData } from './tourModel';

export type ChapterProps = {
  data: TourData;
  beat: number;
  reduced: boolean;
  /** Draft prompt (only the Ignition chapter edits it). */
  draft: string;
  setDraft: (value: string) => void;
  /** Advance the tour, as if the learner pressed Next. */
  next: () => void;
  /** Back to the very first chapter. */
  restart: () => void;
};

export type ChapterDef = {
  id: string;
  /** Short label for the progress rail. */
  short: string;
  title: string;
  accent: string;
  icon: LucideIcon;
  beats: (data: TourData) => string[];
  Component: ComponentType<ChapterProps>;
};
