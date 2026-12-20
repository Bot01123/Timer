const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('studiesTimerDesktop', {
  isNativeMac: process.platform === 'darwin',
  isElectron: true,
  updateStatus: (payload) => {
    ipcRenderer.send('studiestimer:status', payload);
  },
  setKeepAwake: (enabled) => {
    ipcRenderer.send('studiestimer:keep-awake', Boolean(enabled));
  },
  toggleMini: () => {
    ipcRenderer.send('studiestimer:mini-toggle');
  },
  setMiniOpen: (open) => {
    ipcRenderer.send('studiestimer:mini-set-open', Boolean(open));
  },
  sendCommand: (command) => {
    ipcRenderer.send('studiestimer:mini-command', command);
  },
  onCommand: (handler) => {
    const listener = (_event, command) => {
      if (typeof handler === 'function') handler(command);
    };
    ipcRenderer.on('studiestimer:command', listener);
    return () => ipcRenderer.removeListener('studiestimer:command', listener);
  },
  onMiniState: (handler) => {
    const listener = (_event, payload) => {
      if (typeof handler === 'function') handler(payload);
    };
    ipcRenderer.on('studiestimer:mini-state', listener);
    return () => ipcRenderer.removeListener('studiestimer:mini-state', listener);
  },
  onMiniOpenChanged: (handler) => {
    const listener = (_event, isOpen) => {
      if (typeof handler === 'function') handler(Boolean(isOpen));
    };
    ipcRenderer.on('studiestimer:mini-open-changed', listener);
    return () => ipcRenderer.removeListener('studiestimer:mini-open-changed', listener);
  },
});
