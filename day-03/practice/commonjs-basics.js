// Practice: CommonJS Basics
// File: day-03/practice/commonjs-basics.js

// Exercise 1: Creating and using modules
console.log('\n=== CommonJS Basics ===\n');

// Load the math module (we'll create this)
// const math = require('./modules/math');
// console.log('Add:', math.add(5, 3));
// console.log('Subtract:', math.subtract(10, 4));
// console.log('Multiply:', math.multiply(6, 7));
// console.log('Divide:', math.divide(20, 4));

// Exercise 2: Module information
console.log('Module Info:');
console.log('Filename:', __filename);
console.log('Directory:', __dirname);

// Exercise 3: Core modules
const fs = require('fs');
const path = require('path');

console.log('\nCore modules loaded successfully');

// Exercise 4: Multiple exports
// This demonstrates how modules work internally
const moduleInfo = {
  exports: module.exports,
  filename: __filename,
  dirname: __dirname,
  loaded: module.loaded
};

console.log('\nCurrent module info:', moduleInfo);
