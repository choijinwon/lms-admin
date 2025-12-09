/**
 * Preload script for secure IPC communication
 * This script runs in a context that has access to both the DOM and Node.js APIs,
 * but runs before the web page's scripts, allowing us to expose a secure API.
 */

const { contextBridge, ipcRenderer } = require('electron');

console.log('[Preload] Preload script 로드 완료');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
try {
  contextBridge.exposeInMainWorld('electronAPI', {
    // Database IPC handlers
    db: {
      testConnection: () => {
        console.log('[Preload] db.testConnection() 호출됨');
        return ipcRenderer.invoke('db:test-connection');
      },
      initialize: () => ipcRenderer.invoke('db:initialize'),
      createTriggers: () => ipcRenderer.invoke('db:create-triggers'),
      runQuery: (sql, params) => ipcRenderer.invoke('db:run-query', sql, params),
      getQuery: (sql, params) => ipcRenderer.invoke('db:get-query', sql, params),
      allQuery: (sql, params) => ipcRenderer.invoke('db:all-query', sql, params),
    },
    
    // Auth IPC handlers
    auth: {
      login: (username, password) => ipcRenderer.invoke('auth:login', username, password),
    },
    
    // Users IPC handlers
    users: {
      add: (userData) => ipcRenderer.invoke('users:add', userData),
      update: (id, userData) => ipcRenderer.invoke('users:update', id, userData),
      delete: (id) => ipcRenderer.invoke('users:delete', id),
    },
    
    // Platform info
    platform: process.platform,
    
    // Version info
    versions: {
      node: process.versions.node,
      chrome: process.versions.chrome,
      electron: process.versions.electron,
    },
  });
  
  console.log('[Preload] electronAPI 노출 완료');
} catch (error) {
  console.error('[Preload] electronAPI 노출 실패:', error);
}

