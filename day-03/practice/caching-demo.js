// Practice: Module Caching
// File: day-03/practice/caching-demo.js

console.log('\n=== Module Caching Demo ===\n');

// Exercise 1: Counter module demonstration
console.log('Exercise 1: Counter Module');
const counter = require('./modules/counter');

console.log('Instance 1:', counter.increment());
console.log('Instance 1:', counter.increment());

// Get counter again - should be same instance
const counter2 = require('./modules/counter');
console.log('Instance 2:', counter2.increment()); // Continues from 3!
console.log('Are they the same?', counter === counter2);

// Exercise 2: State persistence
console.log('\nExercise 2: Config Module');
const config1 = require('./modules/config');
const config2 = require('./modules/config');

config1.set('name', 'My App');
config1.set('version', '1.0.0');

console.log('Config1 name:', config1.get('name'));
console.log('Config2 name:', config2.get('name')); // Same!
console.log('Same instance?', config1 === config2);

// Exercise 3: Initialization runs once
console.log('\nExercise 3: Init Module');
require('./modules/init');
require('./modules/init'); // Won't print again
require('./modules/init'); // Won't print again
