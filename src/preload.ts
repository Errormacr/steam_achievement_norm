import { contextBridge, ipcRenderer } from 'electron';
import { LOCAL_API_SESSION_CHANNEL, LocalApiSession } from './localApiContract';

if (process.isMainFrame) {
  const session = ipcRenderer.sendSync(LOCAL_API_SESSION_CHANNEL) as LocalApiSession | null;
  if (session) contextBridge.exposeInMainWorld('localSteamApi', session);
}
