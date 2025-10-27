 // Practice: Timers and setImmediate
// File: day-02/practice/timers-practice.js

console.log('\n=== Timers Practice ===\n');

// Exercise 1: setTimeout behavior
console.log('Exercise 1: setTimeout behavior');
console.log('Start:', new Date().getTime());

setTimeout(() => {
  console.log('Timers elapsed (0ms delay):', new Date().getTime());
}, 0);

setTimeout(() => {
  console.log('Timer elapsed (100ms delay):', new Date().getTime());
}, 100);

console.log('End:', new Date().getTime());

// Exercise 2: setImmediate behavior
console.log('\nExercise 2: setImmediate behavior');
const fs = require('fs');

// Inside I/O callback
fs.readFile(__filename, () => {
  console.log('\n--- Inside I/O callback ---');
  
  setTimeout(() => console.log('setTimeout callback'), 0);
  setImmediate(() => console.log('setImmediate callback - runs first!'));
});

console.log('After scheduling I/O');

// Exercise 3: Nested timers
console.log('\nExercise 3: Nested timers');
setTimeout(() => {
  console.log('Outer setTimeout');
  
  setTimeout(() => {
    console.log('Inner setTimeout');
  }, 0);
  
  setImmediate(() => {
    console.log('setImmediate in setTimeout');
  });
}, 0);

// Exercise 4: Timer precision
console.log('\nExercise 4: Timer precision');
const start = Date.now();

setTimeout(() => {
  const actualDelay = Date.now() - start;
  console.log(`Requested: 0ms, Actual: ${actualDelay}ms`);
}, 0);

setTimeout(() => {
  const actualDelay = Date.now() - start;
  console.log(`Requested: 1ms, Actual: ${actualDelay}ms`);
}, 1);
