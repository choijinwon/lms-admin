/**
 * Type definitions for Electron API exposed via preload script
 */

export interface ElectronAPI {
  db: {
    testConnection: () => Promise<boolean>;
    initialize: () => Promise<{ success: boolean }>;
    createTriggers: () => Promise<{ success: boolean }>;
    runQuery: (sql: string, params?: any[]) => Promise<any>;
    getQuery: (sql: string, params?: any[]) => Promise<any>;
    allQuery: (sql: string, params?: any[]) => Promise<any[]>;
  };
  platform: string;
  versions: {
    node: string;
    chrome: string;
    electron: string;
  };
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export {};

