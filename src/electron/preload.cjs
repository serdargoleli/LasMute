const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopAudio', {
  mute: () => ipcRenderer.invoke('system-audio:mute'),
  unmute: () => ipcRenderer.invoke('system-audio:unmute')
});
