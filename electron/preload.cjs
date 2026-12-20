const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('studiesTimerDesktop', {
  isNativeMac: process.platform === 'darwin',
  updateStatus: (payload) => {
    ipcRenderer.send('studiestimer:status', payload);
  },
  setKeepAwake: (enabled) => {
    ipcRenderer.send('studiestimer:keep-awake', Boolean(enabled));
  },
  onCommand: (handler) => {
    const listener = (_event, command) => {
      if (typeof handler === 'function') handler(command);
    };
    ipcRenderer.on('studiestimer:command', listener);
    return () => ipcRenderer.removeListener('studiestimer:command', listener);
  },
});
