// Practice: Circular Dependencies
// File: day-03/practice/circular-deps.js

console.log('\n=== Circular Dependencies Demo ===\n');

console.log('Loading module A...');
const a = require('./modules/circular-a');

console.log('\nResult:');
console.log('A exports:', a);
console.log('A.getName?', typeof a.getName);

// This demonstrates the incomplete export problem
// Module B tries to access A before A finishes exporting
