 // Practice: Event Loop Simulation
// File: day-02/practice/event-loop-simulation.js

console.log('\n=== Event Loop Simulation ===\n');

// Exercise 1: Predict the output
console.log('Exercise 1: Predict the output');
console.log('Step 1');

setTimeout(() => {
  console.log('Step 2');
  
  setTimeout(() => {
    console.log('Step 3');
  }, 0);
  
  Promise.resolve().then(() => {
    console.log('Step 4');
  });
}, 0);

console.log('Step 5');

// Exercise 2: Complex event loop scenario
console.log('\nExercise 2: Complex Scenario');
console.log('A');

Promise.resolve().then(() => {
  console.log('B');
  
  Promise.resolve().then(() => {
    console.log('C');
  });
  
  setTimeout(() => {
    console.log('D');
  }, 0);
});

setTimeout(() => {
  console.log('E');
  
  Promise.resolve().then(() => {
    console.log('F');
  });
}, 0);

console.log('G');

// Exercise 3: Event loop with file I/O
console.log('\nExercise 3: Event Loop with File I/O');
const fs = require('fs');

console.log('Before I/O');
fs.readFile(__filename, () => {
  console.log('I/O callback 1');
  
  setImmediate(() => {
    console.log('setImmediate in I/O');
  });
  
  setTimeout(() => {
    console.log('setTimeout in I/O');
  }, 0);
  
  fs.readFile(__filename, () => {
    console.log('I/O callback 2');
  });
});

console.log('After I/O scheduling');

// Exercise 4: Measuring event loop lag
console.log('\nExercise 4: Event Loop Lag');
const iterations = 5;

for (let i = 0; i < iterations; i++) {
  const start = Date.now();
  
  setImmediate(() => {
    const lag = Date.now() - start;
    console.log(`Event loop lag ${i + 1}: ${lag}ms`);
  });
}
