// Circular Module A
// File: day-03/practice/modules/circular-a.js

console.log('Loading a.js...');

// Try to require B before exporting
const b = require('./circular-b');

console.log('a.js - b.getName:', b.getName);
console.log('a.js - b.name:', b.name);

function getName() {
  return 'A';
}

module.exports = {
  name: 'Module A',
  getName
};
