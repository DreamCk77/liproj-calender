const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { autoUpdater } = require('electron-updater');

let win;

// Configure logging for electron-updater
autoUpdater.logger = require('electron-log');
autoUpdater.logger.transports.file.level = 'info';

function sendUpdateStatusToWindow(status) {
  if (win) {
    win.webContents.send('update-status', status);
  }
}

autoUpdater.on('checking-for-update', () => {
  sendUpdateStatusToWindow({ message: 'در حال بررسی برای به‌روزرسانی...' });
});
autoUpdater.on('update-available', (info) => {
  sendUpdateStatusToWindow({ message: 'نسخه جدیدی یافت شد، در حال دانلود...' });
});
autoUpdater.on('update-not-available', (info) => {
  sendUpdateStatusToWindow({ message: 'شما از آخرین نسخه استفاده می‌کنید.', autoClose: true });
});
autoUpdater.on('error', (err) => {
  sendUpdateStatusToWindow({ message: `خطا در به‌روزرسانی: ${err.message}`, isError: true });
});
autoUpdater.on('download-progress', (progressObj) => {
  sendUpdateStatusToWindow({
    message: `در حال دانلود... (${Math.round(progressObj.percent)}%)`,
    progress: progressObj.percent,
  });
});
autoUpdater.on('update-downloaded', (info) => {
  sendUpdateStatusToWindow({ message: 'به‌روزرسانی آماده نصب است. لطفاً برنامه را مجدداً راه‌اندازی کنید.', downloaded: true });
});


function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, 'icon.png')
  });

  win.loadFile(path.join(__dirname, 'index.html'));

  if (!app.isPackaged) {
    win.webContents.openDevTools();
  }

  win.on('closed', () => {
    win = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });

  // Check for updates on startup
  autoUpdater.checkForUpdatesAndNotify();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Listen for update check requests from the renderer
ipcMain.on('check-for-updates', () => {
  autoUpdater.checkForUpdatesAndNotify();
});

// Listen for restart requests from the renderer
ipcMain.on('restart-app', () => {
  autoUpdater.quitAndInstall();
});
