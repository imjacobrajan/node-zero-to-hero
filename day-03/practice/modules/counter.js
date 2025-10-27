// Counter Module - Demonstrates module caching
// File: day-03/practice/modules/counter.js

let count = 0;

function increment() {
  count++;
  return count;
}

function decrement() {
  count--;
  return count;
}

function getValue() {
  return count;
}

function reset() {
  count = 0;
  return count;
}

module.exports = {
  increment,
  decrement,
  getValue,
  reset
};
