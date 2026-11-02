import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { TourData } from './tourModel';
import type { CoreMood } from './scene/AiCore';

export type PipPose = 'edupip' | 'readingpip' | 'computerpip' | 'jollypip' | 'cheerpip' | 'musicpip';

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
  /** Headline in the site's style: light text with one bold phrase. */
  headline: { lead: string; bold: string };
  /** Which Pip drawing guides this chapter. */
  pose: PipPose;
  /** How the AI model behaves while you're at this station. */
  mood: CoreMood;
  icon: LucideIcon;
  beats: (data: TourData) => string[];
  Component: ComponentType<ChapterProps>;
};
