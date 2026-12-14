/** Publish only discrete choices to React. Three owns the per-frame paper transforms. */
export type WorkshopPanel = {
  index: number;
  prompt: string;
  actions: [string, string];
  busy: boolean;
  orchard: boolean;
  winners: number[];
  choose: (option: number) => void;
  close: () => void;
  next: () => void;
  read: () => void;
};

export type StoryControls = {
  signal: AbortSignal;
  showPanel: (panel: WorkshopPanel | null) => void;
};
