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
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

let mainWindow = null;
let tray = null;
let staticServer = null;
let serverPort = 0;
let powerSaveId = null;
let isQuitting = false;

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

  const updateMenu = (status = { formatted: '', isRunning: false, modeLabel: 'Hazır' }) => {
    const contextMenu = Menu.buildFromTemplate([
      {
        label: status.formatted ? `${status.formatted} — ${status.modeLabel}` : 'Timer',
        enabled: false,
      },
      { type: 'separator' },
      {
        label: status.isRunning ? 'Duraklat' : 'Başlat',
        click: () => sendCommand('toggle-run'),
      },
      {
        label: 'Sıfırla',
        click: () => sendCommand('reset'),
      },
      { type: 'separator' },
      {
        label: 'Pencereyi Göster / Gizle',
        click: () => toggleWindow(),
      },
      {
        label: 'Çıkış',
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

    if (tray) {
      tray.setToolTip(isRunning && formatted ? `${formatted} — ${modeLabel} | Timer` : 'Timer');
      if (process.platform === 'darwin') {
        tray.setTitle(isRunning && formatted ? ` ${formatted}` : '');
      }
      updateMenu({ formatted, isRunning, modeLabel });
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

app.whenReady().then(async () => {
  const distDir = path.join(__dirname, '..', 'dist');
  await startStaticServer(distDir);
  createAppMenu();
  createTray();
  createWindow();

  globalShortcut.register('CommandOrControl+Shift+Space', () => toggleWindow());
  globalShortcut.register('CommandOrControl+Shift+P', () => sendCommand('toggle-run'));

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
