// Circular Module B
// File: day-03/practice/modules/circular-b.js

console.log('Loading b.js...');

// Require A (creates circular dependency)
const a = require('./circular-a');

console.log('b.js - a.getName:', typeof a.getName);
console.log('b.js - a.name:', a.name); // undefined!

function getName() {
  return 'B';
}

module.exports = {
  name: 'Module B',
  getName
};
