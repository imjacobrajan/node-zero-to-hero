// Config Module - Demonstrates state persistence
// File: day-03/practice/modules/config.js

let config = {};

function set(key, value) {
  config[key] = value;
}

function get(key) {
  return config[key];
}

function getAll() {
  return { ...config };
}

function clear() {
  config = {};
}

module.exports = {
  set,
  get,
  getAll,
  clear
};
