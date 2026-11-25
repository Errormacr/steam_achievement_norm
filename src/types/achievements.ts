export interface Achievements {
    appid : number;
    name : string;
    hidden : number;
    icon : string | null;
    grayIcon : string | null;
    percent : number;
    steamID : string;
    unlocked : boolean;
    unlockedDate : Date;
    language : string;
    description : string;
    displayName : string;
}
export interface AchievmentsFromView {
    appid : number;
    name : string;
    hidden : number;
    icon : string | null;
    grayIcon : string | null;
    percent : number;
    steamID : string;
    unlocked : boolean;
    unlockedDate : Date | null;
    language : string;
    description : string;
    lowerDisplayName : string;
    displayName : string;
    game?: AchGame
}

interface AchGame {
    gamename : string
}

export interface RareAchievementCount {
    [key : string] : number
}
export interface TimeAveragePercent {
    percents: Record<string, number>;
    undatedCount: number;
    currentPercent: number;
}
export interface TimeAchievementCount {
    date : string | null
    count : number
}

export interface AchContainerProps {
    appid?: number;
    all : boolean;
    minPercent?: number;
    maxPercent?: number;
    date?: string;
    unlocked?: -1 | 0 | 1;
}
