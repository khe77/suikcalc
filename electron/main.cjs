const { app, BrowserWindow, session } = require('electron');
const path = require('node:path');

const isDev = process.env.NODE_ENV === 'development';

// Only the renderer's expected origin is permitted to navigate or load.
// Dev: Vite dev server. Prod: local file:// (the bundled index.html).
const ALLOWED_NAV_PREFIXES = isDev
  ? ['http://localhost:3000']
  : ['file://'];

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Hardening: any attempt to open a new window is denied. We have no UI for
  // it, but a future feature, a stray script, or a paste-into-anchor could
  // try; we'd rather break the attempt than silently spawn an unprivileged
  // BrowserWindow that inherits webPreferences.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  // Hardening: the renderer should never navigate away from its bundled
  // origin. If it tries (rogue script, malformed link, etc.), cancel.
  win.webContents.on('will-navigate', (event, url) => {
    if (!ALLOWED_NAV_PREFIXES.some((p) => url.startsWith(p))) {
      event.preventDefault();
    }
  });

  if (isDev) {
    win.loadURL('http://localhost:3000');
    win.webContents.openDevTools({ mode: 'detach' });
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  // Hardening: deny every Web API permission request by default. The app
  // doesn't use camera, mic, notifications, geolocation, or clipboard, so
  // a blanket deny is safe and silences a class of would-be social engineering.
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => {
    callback(false);
  });

  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
