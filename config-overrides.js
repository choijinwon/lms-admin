module.exports = function override(config) {
  // Externalize Node.js modules for Electron
  config.resolve.fallback = {
    ...config.resolve.fallback,
    "path": false,
    "fs": false,
    "electron": false,
      "sqlite3": false,
  };
  
  // Mark as external so webpack doesn't try to bundle them
  config.externals = config.externals || {};
  config.externals['sqlite3'] = 'commonjs sqlite3';
  config.externals['electron'] = 'commonjs electron';
  
  return config;
};

