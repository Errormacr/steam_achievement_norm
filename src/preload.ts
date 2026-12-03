import { contextBridge, ipcRenderer } from 'electron';
import { LOCAL_API_SESSION_CHANNEL, LocalApiSession } from './localApiContract';
import { SAN_SCREENSHOT_CHANNELS, SanScreenshotBridge } from './sanScreenshotContract';

if (process.isMainFrame) {
  const session = ipcRenderer.sendSync(LOCAL_API_SESSION_CHANNEL) as LocalApiSession | null;
  if (session) contextBridge.exposeInMainWorld('localSteamApi', session);
  const bridge: SanScreenshotBridge = {
    getFolder: () => ipcRenderer.invoke(SAN_SCREENSHOT_CHANNELS.getFolder),
    chooseFolder: () => ipcRenderer.invoke(SAN_SCREENSHOT_CHANNELS.chooseFolder),
    scan: (since) => ipcRenderer.invoke(SAN_SCREENSHOT_CHANNELS.scan, since),
    read: (id, automatic) => ipcRenderer.invoke(SAN_SCREENSHOT_CHANNELS.read, id, automatic),
  };
  contextBridge.exposeInMainWorld('sanScreenshots', bridge);
}
