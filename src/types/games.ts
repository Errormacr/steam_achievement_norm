import { AchievmentsFromView } from '.';

export interface ProgressChartGame {
    appid: number;
    name: string;
}

export interface UpdatedGame {
    updatet: Updated[];
    success?: boolean;
    percent: Percent;
}
export interface UpdateGameEvent {
    appid: number;
    gamename: string;
    reward?: AchievementRewardGame;
}
export interface AchievementReward {
    name: string;
    displayName: string;
    description: string;
    icon: string | null;
    percent: number;
}
export interface AchievementRewardGame {
    appid: number;
    gameName: string;
    capsuleUrl: string | null;
    previousPercent: number;
    percent: number;
    achievements: AchievementReward[];
}
export type ShowAchievementRewards = (rewards: AchievementRewardGame[], accountProgress?: Percent) => void;
export interface UpdateErrorEvent extends UpdateGameEvent {
    message: string;
}
export interface UpdateStatusEvent {
    success: boolean;
    total: number;
    failed: number;
    errors: UpdateErrorEvent[];
    percent?: number;
}
export type InitialImportPhase = 'waiting' | 'running' | 'failed' | 'completed';
export interface Percent {
    oldPercent: number;
    newPercent: number;
    change: number;
}

export interface Updated {
    appid: number;
    gamename: string;
    lowerGamename: string;
}

export interface GameData {
    steamID: string;
    appid: number;
    gainedAch: number;
    lastLaunchTime: Date;
    percent: number;
    playtime: number;
}

export interface GameDataRow extends Omit<GameData, 'gainedAch'>{
    allAchCount: number;
    unlockedCount: number;
    notUnlockedCount: number;
    lastLaunchTime: Date;
    percent: number;
    playtime: number;
    game?: Pick<Game, 'gamename' | 'capsuleUrl' | 'headerUrl' | 'libraryCapsule2xUrl'>;
    achievementPreview?: GameAchievementPreview[];
}

export type GameAchievementPreview = Pick<AchievmentsFromView,
    'name' | 'displayName' | 'description' | 'icon' | 'grayIcon' | 'percent' | 'unlocked' | 'unlockedDate'>;

export interface Game {
    appid: number;
    gamename: string;
    lowerGamename: string;
    capsuleUrl?: string | null;
    headerUrl?: string | null;
    libraryCapsule2xUrl?: string | null;
    imageUrlUpdatedAt?: string | null;
}

export interface GameDataWithAch {
    appid: number;
    gamename: string;
    lowerGamename: string;
    capsuleUrl?: string | null;
    headerUrl?: string | null;
    libraryCapsule2xUrl?: string | null;
    imageUrlUpdatedAt?: string | null;
    userData: GameUserData[];
    achievementsFromView?: AchievmentsFromView[];
    achievementCount: number;
}

export interface GameUserData {
    steamID: string;
    appid: number;
    gainedAch: number;
    lastLaunchTime: string;
    percent: number;
    playtime: number;
}
