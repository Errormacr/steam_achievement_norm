export const LOCAL_API_SESSION_CHANNEL = 'steam-tracker:local-api-session';

export interface LocalApiSession {
  baseUrl: string;
  token: string;
}

declare global {
  interface Window {
    readonly localSteamApi?: LocalApiSession;
  }
}
