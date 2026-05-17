const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { exec } = require('child_process');

const isDev = !app.isPackaged;

function runCommand(command) {
  return new Promise((resolve) => {
    exec(command, (error, stdout, stderr) => {
      if (error) {
        resolve({ ok: false, message: stderr || error.message });
        return;
      }
      resolve({ ok: true, message: stdout?.trim() || 'ok' });
    });
  });
}

function muteCommand() {
  switch (process.platform) {
    case 'darwin':
      return "osascript -e 'set volume with output muted'";
    case 'win32':
      return 'nircmd.exe mutesysvolume 1';
    case 'linux':
      return 'pactl set-sink-mute @DEFAULT_SINK@ 1';
    default:
      return null;
  }
}

function unmuteCommand() {
  switch (process.platform) {
    case 'darwin':
      return "osascript -e 'set volume without output muted'";
    case 'win32':
      return 'nircmd.exe mutesysvolume 0';
    case 'linux':
      return 'pactl set-sink-mute @DEFAULT_SINK@ 0';
    default:
      return null;
  }
}

async function muteSystem() {
  const cmd = muteCommand();
  if (!cmd) {
    return { ok: false, message: `Desteklenmeyen platform: ${process.platform}` };
  }
  return runCommand(cmd);
}

async function unmuteSystem() {
  const cmd = unmuteCommand();
  if (!cmd) {
    return { ok: false, message: `Desteklenmeyen platform: ${process.platform}` };
  }
  return runCommand(cmd);
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1240,
    height: 840,
    minWidth: 980,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
  }
}

ipcMain.handle('system-audio:mute', async () => muteSystem());
ipcMain.handle('system-audio:unmute', async () => unmuteSystem());

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
