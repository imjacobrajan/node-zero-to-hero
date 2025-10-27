// Practice: Modular Application Demo
// File: day-03/practice/app-demo.js

console.log('\n=== Modular Application Demo ===\n');

// Load modules
const math = require('./modules/math');
const User = require('./modules/user');
const logger = require('./modules/logger');

// Use math module
console.log('=== Math Operations ===');
console.log('Add (5 + 3):', math.add(5, 3));
console.log('Subtract (10 - 4):', math.subtract(10, 4));
console.log('Multiply (6 * 7):', math.multiply(6, 7));
console.log('Divide (20 / 4):', math.divide(20, 4));

// Use logger module
console.log('\n=== Logging ===');
logger('Application started');
logger.error('This is an error');
logger.warn('This is a warning');

// Use User module
console.log('\n=== User Management ===');
const user1 = new User('John Doe', 'john@example.com');
const user2 = new User('Jane Smith', 'jane@example.com');

console.log(user1.greet());
console.log(user1.getInfo());

console.log(user2.greet());
console.log(user2.getInfo());

// Simulate a simple application flow
console.log('\n=== Application Flow ===');
logger('Processing users...');
const users = [user1, user2];

logger(`Total users: ${users.length}`);
logger('Application completed successfully');
