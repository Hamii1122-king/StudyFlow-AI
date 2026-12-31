import { app, BrowserWindow, dialog } from 'electron';
import path from 'node:path';
import { createStudyFlowServer } from '../server.js';

const singleInstance = app.requestSingleInstanceLock();
let backend;
let mainWindow;
let isQuitting = false;

if (!singleInstance) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app.whenReady().then(async () => {
    const userData = app.getPath('userData');
    backend = createStudyFlowServer({
      dataFile: path.join(userData, 'studyflow.db'),
      distDirectory: path.join(app.getAppPath(), 'dist'),
      envFile: path.join(userData, '.env.local'),
    });

    await new Promise((resolve, reject) => {
      backend.once('error', reject);
      backend.listen(4173, '127.0.0.1', resolve);
    });

    const appUrl = 'http://127.0.0.1:4173/';
    mainWindow = new BrowserWindow({
      width: 1280,
      height: 840,
      minWidth: 900,
      minHeight: 640,
      show: false,
      autoHideMenuBar: true,
      backgroundColor: '#080b12',
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    mainWindow.webContents.on('will-navigate', (event, url) => {
      if (url !== appUrl) event.preventDefault();
    });
    mainWindow.once('ready-to-show', () => mainWindow.show());
    mainWindow.on('closed', () => { mainWindow = null; });
    await mainWindow.loadURL(appUrl);
  }).catch(error => {
    console.error('StudyFlow desktop startup failed:', error);
    dialog.showErrorBox(
      'StudyFlow could not start',
      'Close any other StudyFlow server using port 4173, then start the app again.',
    );
    app.quit();
  });

  app.on('before-quit', event => {
    if (isQuitting || !backend?.listening) return;
    event.preventDefault();
    isQuitting = true;
    backend.close(() => {
      backend = null;
      app.quit();
    });
  });
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
