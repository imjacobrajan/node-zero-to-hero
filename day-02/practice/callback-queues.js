 // Practice: Understanding Callback Queues
// File: day-02/practice/callback-queues.js

console.log('\n=== Callback Queues Practice ===\n');

// Exercise 1: Callback Queue (Macrotask Queue)
console.log('Exercise 1: Callback Queue');
console.log('1. Synchronous');

setTimeout(() => console.log('2. Callback queue (setTimeout)'), 0);
setTimeout(() => console.log('3. Another callback'), 0);

console.log('4. More synchronous');

// Exercise 2: Microtask Queue
console.log('\nExercise 2: Microtask Queue');
console.log('A');

Promise.resolve().then(() => console.log('B - Microtask'));
setTimeout(() => console.log('C - Macrotask'), 0);
Promise.resolve().then(() => console.log('D - Microtask'));

console.log('E');

// Exercise 3: process.nextTick Queue (Highest Priority)
console.log('\nExercise 3: process.nextTick Priority');
console.log('First');

process.nextTick(() => {
  console.log('nextTick 1 - Highest priority!');
  
  process.nextTick(() => {
    console.log('nextTick 2 - Inside nested');
  });
});

Promise.resolve().then(() => console.log('Promise'));
setTimeout(() => console.log('setTimeout'), 0);

console.log('Last');

// Exercise 4: Complete Priority Order
console.log('\nExercise 4: Complete Priority Order');
console.log('0. Synchronous');

Promise.resolve().then(() => {
  console.log('1. Promise (Microtask)');
  
  Promise.resolve().then(() => {
    console.log('2. Nested Promise');
  });
});

process.nextTick(() => {
  console.log('A. process.nextTick (Highest!)');
});

queueMicrotask(() => {
  console.log('3. queueMicrotask');
});

setTimeout(() => console.log('4. setTimeout (Macrotask)'), 0);
setImmediate(() => console.log('5. setImmediate (Macrotask)'));

console.log('Done synchronous');
