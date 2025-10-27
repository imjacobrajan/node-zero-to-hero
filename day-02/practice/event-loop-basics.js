 // Practice: Event Loop Basics
// File: day-02/practice/event-loop-basics.js

console.log('\n=== Event Loop Basics Practice ===\n');

// Exercise 1: Understanding execution order
console.log('1. Synchronous code first');
setTimeout(() => console.log('2. setTimeout callback'), 0);
console.log('3. More synchronous code');

// Exercise 2: Microtasks execute before macrotasks
console.log('\n--- Microtasks vs Macrotasks ---');
setTimeout(() => console.log('Macrotask: setTimeout'), 0);
Promise.resolve().then(() => console.log('Microtask: Promise'));
setTimeout(() => console.log('Macrotask: Another setTimeout'), 0);

// Exercise 3: process.nextTick has highest priority
console.log('\n--- Priority: process.nextTick ---');
setTimeout(() => console.log('setTimeout'), 0);
setImmediate(() => console.log('setImmediate'));
process.nextTick(() => console.log('process.nextTick - highest priority!'));

// Exercise 4: Visualizing event loop phases
console.log('\n--- Event Loop Phases ---');
console.log('Phase 1: Synchronous execution');
setTimeout(() => {
  console.log('Phase 2: Timers phase (setTimeout)');
}, 0);

setImmediate(() => {
  console.log('Phase 3: Check phase (setImmediate)');
});

console.log('Synchronous code continues...');
