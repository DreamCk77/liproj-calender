const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('updateApi', {
  /**
   * Listens for update status messages from the main process.
   * @param {Function} callback - The function to call with the status message.
   * @returns {Function} - A function to remove the event listener.
   */
  onUpdateStatus: (callback) => {
    const listener = (event, status) => callback(status);
    ipcRenderer.on('update-status', listener);
    return () => {
      ipcRenderer.removeListener('update-status', listener);
    };
  },

  /**
   * Tells the main process to check for updates.
   */
  checkForUpdates: () => {
    ipcRenderer.send('check-for-updates');
  },
  
  /**
   * Tells the main process to quit and install the downloaded update.
   */
  restartApp: () => {
    ipcRenderer.send('restart-app');
  },
});
