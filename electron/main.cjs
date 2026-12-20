const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  globalShortcut,
  ipcMain,
  nativeImage,
  powerSaveBlocker,
} = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

let mainWindow = null;
let miniWindow = null;
let tray = null;
let staticServer = null;
let serverPort = 0;
let powerSaveId = null;
let isQuitting = false;
let lastStatus = {
  formatted: '25:00',
  isRunning: false,
  modeLabel: 'Çalışma',
  subjectName: 'Matematik',
  subjectColor: '#A855F7',
  isClock: false,
  language: 'tr',
};

function startStaticServer(distDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = (req.url || '/').split('?')[0];
      const safePath = path.normalize(reqUrl).replace(/^(\.\.(\/|\\|$))+/, '');
      let filePath = path.join(distDir, safePath === '/' ? 'index.html' : safePath);

      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(distDir, 'index.html');
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      fs.readFile(filePath, (err, content) => {
        if (err) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);
      });
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      serverPort = address.port;
      staticServer = server;
      resolve(serverPort);
    });
  });
}

function sendCommand(command) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send('studiestimer:command', command);
}

function notifyMiniOpenChanged(isOpen) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send('studiestimer:mini-open-changed', Boolean(isOpen));
}

function relayStateToMini() {
  if (!miniWindow || miniWindow.isDestroyed()) return;
  miniWindow.webContents.send('studiestimer:mini-state', lastStatus);
}

function createMiniWindow() {
  if (miniWindow && !miniWindow.isDestroyed()) {
    return miniWindow;
  }

  miniWindow = new BrowserWindow({
    width: 264,
    height: 118,
    minWidth: 220,
    minHeight: 100,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: true,
    fullscreenable: false,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Keep mini timer floating across all macOS Spaces / Desktops and fullscreen apps
  if (process.platform === 'darwin') {
    miniWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    miniWindow.setAlwaysOnTop(true, 'floating', 1);
  } else {
    miniWindow.setVisibleOnAllWorkspaces(true);
    miniWindow.setAlwaysOnTop(true, 'floating');
  }

  miniWindow.loadURL(`http://127.0.0.1:${serverPort}/?mini=1`);

  miniWindow.once('ready-to-show', () => {
    relayStateToMini();
    if (miniWindow && !miniWindow.isDestroyed()) {
      miniWindow.showInactive();
      notifyMiniOpenChanged(true);
    }
  });

  miniWindow.on('closed', () => {
    miniWindow = null;
    notifyMiniOpenChanged(false);
  });

  return miniWindow;
}

function setMiniWindowOpen(open) {
  if (open) {
    const win = createMiniWindow();
    if (win.isVisible()) {
      relayStateToMini();
    } else if (win.webContents && !win.webContents.isLoading()) {
      relayStateToMini();
      win.showInactive();
      notifyMiniOpenChanged(true);
    }
  } else if (miniWindow && !miniWindow.isDestroyed()) {
    miniWindow.close();
  }
}

function toggleMiniWindow() {
  const isOpen = Boolean(miniWindow && !miniWindow.isDestroyed() && miniWindow.isVisible());
  setMiniWindowOpen(!isOpen);
}

function toggleWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow();
    return;
  }
  if (mainWindow.isVisible() && mainWindow.isFocused()) {
    mainWindow.hide();
  } else {
    mainWindow.show();
    mainWindow.focus();
  }
}

function createTray() {
  const iconPath = path.join(__dirname, '..', 'public', 'pwa-192x192.png');
  let trayIcon;
  if (fs.existsSync(iconPath)) {
    trayIcon = nativeImage.createFromPath(iconPath).resize({ width: 18, height: 18 });
  } else {
    trayIcon = nativeImage.createEmpty();
  }

  tray = new Tray(trayIcon);
  tray.setToolTip('Timer');

  const updateMenu = (status = lastStatus) => {
    const isEn = status.language === 'en';
    const contextMenu = Menu.buildFromTemplate([
      {
        label: status.formatted ? `${status.formatted} — ${status.modeLabel}` : 'Timer',
        enabled: false,
      },
      { type: 'separator' },
      {
        label: status.isRunning ? (isEn ? 'Pause' : 'Duraklat') : (isEn ? 'Start' : 'Başlat'),
        click: () => sendCommand('toggle-run'),
      },
      {
        label: isEn ? 'Reset' : 'Sıfırla',
        click: () => sendCommand('reset'),
      },
      {
        label: isEn ? 'Mini Timer (All Desktops)' : 'Mini Zamanlayıcı (Tüm Masaüstleri)',
        click: () => toggleMiniWindow(),
      },
      { type: 'separator' },
      {
        label: isEn ? 'Show / Hide Window' : 'Pencereyi Göster / Gizle',
        click: () => toggleWindow(),
      },
      {
        label: isEn ? 'Quit' : 'Çıkış',
        accelerator: 'CommandOrControl+Q',
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]);
    tray.setContextMenu(contextMenu);
  };

  updateMenu();
  tray.on('click', () => toggleWindow());

  ipcMain.on('studiestimer:status', (_event, payload) => {
    const safePayload = payload && typeof payload === 'object' ? payload : {};
    const formatted = typeof safePayload.formatted === 'string' ? safePayload.formatted : '';
    const isRunning = Boolean(safePayload.isRunning);
    const modeLabel = typeof safePayload.modeLabel === 'string' ? safePayload.modeLabel : 'Odak';
    const subjectName = typeof safePayload.subjectName === 'string' ? safePayload.subjectName : '';
    const subjectColor = typeof safePayload.subjectColor === 'string' ? safePayload.subjectColor : '#A855F7';
    const isClock = Boolean(safePayload.isClock);
    const language = safePayload.language === 'en' ? 'en' : 'tr';

    lastStatus = { formatted, isRunning, modeLabel, subjectName, subjectColor, isClock, language };
    relayStateToMini();

    if (tray) {
      tray.setToolTip(isRunning && formatted ? `${formatted} — ${modeLabel} | Timer` : 'Timer');
      if (process.platform === 'darwin') {
        tray.setTitle(isRunning && formatted ? ` ${formatted}` : '');
      }
      updateMenu(lastStatus);
    }
    if (process.platform === 'darwin' && app.dock) {
      app.dock.setBadge(isRunning && formatted ? formatted : '');
    }
  });
}

function createAppMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about', label: 'Timer Hakkında' },
              { type: 'separator' },
              { role: 'hide', label: 'Gizle' },
              { role: 'hideOthers', label: 'Diğerlerini Gizle' },
              { role: 'unhide', label: 'Tümünü Göster' },
              { type: 'separator' },
              {
                label: 'Çıkış',
                accelerator: 'CommandOrControl+Q',
                click: () => {
                  isQuitting = true;
                  app.quit();
                },
              },
            ],
          },
        ]
      : []),
    {
      label: 'Zamanlayıcı',
      submenu: [
        { label: 'Başlat / Duraklat', accelerator: 'CommandOrControl+Shift+P', click: () => sendCommand('toggle-run') },
        { label: 'Sıfırla', accelerator: 'CommandOrControl+R', click: () => sendCommand('reset') },
        { label: 'Mini Zamanlayıcı', accelerator: 'CommandOrControl+Shift+M', click: () => toggleMiniWindow() },
        { type: 'separator' },
        { label: 'Tam Ekran', role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Düzenle',
      submenu: [
        { role: 'undo', label: 'Geri Al' },
        { role: 'redo', label: 'İleri Al' },
        { type: 'separator' },
        { role: 'cut', label: 'Kes' },
        { role: 'copy', label: 'Kopyala' },
        { role: 'paste', label: 'Yapıştır' },
        { role: 'selectAll', label: 'Tümünü Seç' },
      ],
    },
    {
      label: 'Pencere',
      submenu: [
        { role: 'minimize', label: 'Simge Durumuna Küçült' },
        { role: 'zoom', label: 'Yakınlaştır' },
        { type: 'separator' },
        { role: 'front', label: 'Tümünü Öne Getir' },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    title: 'Timer',
    width: 1240,
    height: 820,
    minWidth: 420,
    minHeight: 620,
    backgroundColor: '#0f0f0f',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: process.platform === 'darwin' ? { x: 16, y: 18 } : undefined,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.loadURL(`http://127.0.0.1:${serverPort}/`);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('close', (event) => {
    if (process.platform === 'darwin' && !isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

ipcMain.on('studiestimer:keep-awake', (_event, enabled) => {
  if (enabled) {
    if (powerSaveId === null || !powerSaveBlocker.isStarted(powerSaveId)) {
      powerSaveId = powerSaveBlocker.start('prevent-display-sleep');
    }
  } else if (powerSaveId !== null && powerSaveBlocker.isStarted(powerSaveId)) {
    powerSaveBlocker.stop(powerSaveId);
    powerSaveId = null;
  }
});

ipcMain.on('studiestimer:mini-toggle', () => {
  toggleMiniWindow();
});

ipcMain.on('studiestimer:mini-set-open', (_event, open) => {
  setMiniWindowOpen(Boolean(open));
});

ipcMain.on('studiestimer:mini-command', (_event, command) => {
  if (command === 'toggle-run' || command === 'reset' || command === 'toggle-mini') {
    sendCommand(command);
  }
});

app.whenReady().then(async () => {
  const distDir = path.join(__dirname, '..', 'dist');
  await startStaticServer(distDir);
  createAppMenu();
  createTray();
  createWindow();

  globalShortcut.register('CommandOrControl+Shift+Space', () => toggleWindow());
  globalShortcut.register('CommandOrControl+Shift+P', () => sendCommand('toggle-run'));
  globalShortcut.register('CommandOrControl+Shift+M', () => toggleMiniWindow());

  app.on('activate', () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      createWindow();
    } else {
      mainWindow.show();
    }
  });
});

app.on('before-quit', () => {
  isQuitting = true;
  if (miniWindow && !miniWindow.isDestroyed()) {
    miniWindow.destroy();
    miniWindow = null;
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  if (powerSaveId !== null && powerSaveBlocker.isStarted(powerSaveId)) {
    powerSaveBlocker.stop(powerSaveId);
  }
  if (staticServer) {
    staticServer.close();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
