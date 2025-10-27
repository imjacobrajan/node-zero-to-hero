// Logger Module - Demonstrates function export
// File: day-03/practice/modules/logger.js

function log(level, message) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [${level.toUpperCase()}] ${message}`);
}

module.exports = function logger(message) {
  log('info', message);
};

module.exports.error = function(message) {
  log('error', message);
};

module.exports.warn = function(message) {
  log('warn', message);
};
