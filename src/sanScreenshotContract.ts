export const SAN_SCREENSHOT_CHANNELS = {
  getFolder: 'steam-tracker:san-folder',
  chooseFolder: 'steam-tracker:san-choose-folder',
  scan: 'steam-tracker:san-scan',
  read: 'steam-tracker:san-read',
} as const;

export interface SanScreenshotCandidate {
  id: string;
  gameName: string;
  fileName: string;
  modifiedAt: number;
}

export interface SanScreenshotScan {
  candidates: SanScreenshotCandidate[];
  truncated: boolean;
}

export interface SanScreenshotBridge {
  getFolder(): Promise<string | null>;
  chooseFolder(): Promise<string | null>;
  scan(since?: number): Promise<SanScreenshotScan>;
  read(id: string, automatic?: boolean): Promise<string>;
}

declare global {
  interface Window {
    readonly sanScreenshots?: SanScreenshotBridge;
  }
}
