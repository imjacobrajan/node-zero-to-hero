// Init Module - Demonstrates one-time execution
// File: day-03/practice/modules/init.js

console.log('Initializing module...');
console.log('This should only print once due to caching');

module.exports = {
  initialized: true,
  timestamp: new Date()
};
