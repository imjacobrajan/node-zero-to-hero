# Day 3: Modules & CommonJS - In-Depth Notes

## 📚 Learning Objectives

By the end of this day, you will:
- ✅ Understand what modules are and why we need them
- ✅ Master CommonJS (require, module.exports)
- ✅ Learn ES6 modules (import, export)
- ✅ Understand module caching and circular dependencies
- ✅ Know how to structure modular applications
- ✅ Debug module resolution issues

## What are Modules?

### The Problem Modules Solve

**Without Modules:**
```javascript
// Everything in one file - 10,000+ lines!
// variables.js
var users = [];
var products = [];
var orders = [];

// functions.js
function getUser(id) { /* ... */ }
function getProduct(id) { /* ... */ }
function createOrder() { /* ... */ }

// All code in one place - hard to maintain!
```

**Problems:**
1. ❌ Global namespace pollution
2. ❌ Hard to find code
3. ❌ Difficult to test
4. ❌ No code reusability
5. ❌ Code conflicts and bugs

**With Modules:**
```javascript
// users.js - Users module
module.exports = {
  getUser,
  createUser
};

// products.js - Products module
module.exports = {
  getProduct,
  createProduct
};

// orders.js - Orders module
module.exports = {
  createOrder
};

// main.js
const users = require('./users');
const products = require('./products');
const orders = require('./orders');
```

**Benefits:**
1. ✅ Isolated scope per module
2. ✅ Easy to find and organize code
3. ✅ Simple to test modules independently
4. ✅ Reusable across projects
5. ✅ No naming conflicts

### Analogy: Building with Lego Blocks

Think of modules like **Lego blocks**:

```
Without modules = One giant Lego structure (hard to manage)

With modules = Separate Lego blocks:
├─ Engine block (engine.js)
├─ Wheel block (wheels.js)
├─ Chassis block (chassis.js)
└─ Assemble together (car.js)

Benefits:
- Build blocks independently
- Reuse blocks in different projects
- Replace a block without affecting others
- Test each block separately
```

## CommonJS - The Node.js Standard

### Module Definition (module.exports)

**Method 1: Object Export**

```javascript
// math.js
const add = (a, b) => a + b;
const subtract = (a, b) => a - b;
const multiply = (a, b) => a * b;
const divide = (a, b) => a / b;

// Export as object
module.exports = {
  add,
  subtract,
  multiply,
  divide
};
```

**Method 2: Individual Exports**

```javascript
// math.js
module.exports.add = (a, b) => a + b;
module.exports.subtract = (a, b) => a - b;
module.exports.multiply = (a, b) => a * b;
module.exports.divide = (a, b) => a / b;

// Usage same as Method 1
```

**Method 3: Single Export**

```javascript
// User.js - Export a class
class User {
  constructor(name, email) {
    this.name = name;
    this.email = email;
  }
  
  greet() {
    return `Hello, I'm ${this.name}`;
  }
}

module.exports = User;
```

**Method 4: Export a Function**

```javascript
// logger.js
module.exports = function(message) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${message}`);
};
```

### Module Loading (require)

**Loading Core Modules:**
```javascript
const fs = require('fs');
const http = require('http');
const path = require('path');
```

**Loading Local Modules:**
```javascript
// Same directory
const math = require('./math');

// Parent directory
const config = require('../config');

// Subdirectory
const utils = require('./utils/helpers');

// Absolute path
const module = require('/absolute/path/to/module');
```

**Loading NPM Packages:**
```javascript
const express = require('express');
const mongoose = require('mongoose');
```

### Understanding require()

**What happens when you call require()?**

```javascript
const module = require('./module');

// Step 1: Parse filename
// Step 2: Check if module is cached
// Step 3: If not cached, load and execute
// Step 4: Cache the module
// Step 5: Return module.exports
```

**Visual Representation:**
```
require('./math')
    ↓
Is it cached?
    ├─ YES → Return cached module
    └─ NO ↓
          Read file
          ↓
          Wrap in function wrapper
          ↓
          Execute wrapper
          ↓
          Store module.exports
          ↓
          Cache module
          ↓
          Return module.exports
```

**Function Wrapper:**
```javascript
// Every module is wrapped like this:
(function(exports, require, module, __filename, __dirname) {
  // Your code here
  module.exports = { /* ... */ };
})(
  module.exports,
  require,
  module,
  '/path/to/file.js',
  '/path/to/directory'
);
```

**Available in every module:**
```javascript
console.log(__filename); // Absolute path to current file
console.log(__dirname);  // Directory of current file

console.log(module);     // Current module object
console.log(require);    // Require function
console.log(exports);    // Alias for module.exports
```

## Module Caching - Important!

### Understanding Module Caching

**Key Point:** Modules are cached after first load.

```javascript
// counter.js
let count = 0;

function increment() {
  count++;
  return count;
}

module.exports = { increment };

// main.js
const counter1 = require('./counter');
const counter2 = require('./counter');

console.log(counter1.increment()); // 1
console.log(counter2.increment()); // 2 (NOT 1!)
console.log(counter1.increment()); // 3

// They share the same module instance!
```

**Visual Representation:**
```
First require('./counter')
    ↓
Module cache: EMPTY
    ↓
Load and execute counter.js
    ↓
Store module.exports in cache

Second require('./counter')
    ↓
Module cache: [counter.js] ← Found!
    ↓
Return cached module (same instance)
```

### Cache Implications

**1. State Persistence**

```javascript
// config.js
let config = {};

module.exports = {
  set: (key, value) => {
    config[key] = value;
  },
  get: (key) => {
    return config[key];
  }
};

// server.js
const config = require('./config');
config.set('host', 'localhost');

// database.js
const config = require('./config');
console.log(config.get('host')); // 'localhost'
// Same instance - state is shared!
```

**2. Initialization Runs Once**

```javascript
// init.js
console.log('Initializing module...');

module.exports = {
  data: 'some data'
};

// main.js
require('./init'); // Prints: "Initializing module..."
require('./init'); // Prints nothing (cached)
require('./init'); // Prints nothing (cached)
```

**3. Shared Objects**

```javascript
// shared.js
const data = [];

module.exports = data;

// file1.js
const data = require('./shared');
data.push('item1');

// file2.js
const data = require('./shared');
console.log(data); // ['item1'] - Same array!
```

### Clearing Cache (Advanced)

```javascript
// Normally, you shouldn't do this!
delete require.cache[require.resolve('./module')];
const module = require('./module'); // Fresh load
```

## Circular Dependencies

### What is a Circular Dependency?

**Example:**
```javascript
// a.js
const b = require('./b');
console.log('a.js loaded');

module.exports = { name: 'A' };

// b.js
const a = require('./a');
console.log('b.js loaded');

module.exports = { name: 'B' };

// main.js
require('./a'); // What happens?
```

**Output:**
```
b.js loaded
a.js loaded
```

**What happened?**
1. `main.js` requires `a.js`
2. `a.js` requires `b.js` (before exporting)
3. `b.js` requires `a.js` again
4. `a.js` is already loading, returns partial module
5. `b.js` continues, then exports
6. `a.js` continues, then exports

### Incomplete Exports Problem

```javascript
// a.js
console.log('Loading a.js');
const b = require('./b');

console.log('a.js - b.name:', b.name);

function getName() {
  return 'A';
}

module.exports = { name: 'Module A', getName };

// b.js
console.log('Loading b.js');
const a = require('./a');

console.log('b.js - a.name:', a.name); // undefined!

function getName() {
  return 'B';
}

module.exports = { name: 'Module B', getName };
```

**Output:**
```
Loading b.js
Loading a.js
Loading b.js
b.js - a.name: undefined
a.js - b.name: Module B
```

**Why is `a.name` undefined?**
- When `b.js` requires `a.js`, `a.js` hasn't finished exporting yet
- It gets an empty/incomplete module object
- Later exports don't affect the already-required module

### Solving Circular Dependencies

**Solution 1: Export Before Require**
```javascript
// a.js
function getName() {
  return 'A';
}

module.exports = { name: 'Module A', getName };

const b = require('./b'); // Require after export
console.log('a.js - b.name:', b.name);
```

**Solution 2: Use Factory Functions**
```javascript
// a.js
module.exports = {
  init: function() {
    const b = require('./b');
    return { name: 'A', bName: b.name };
  }
};

// b.js
module.exports = {
  init: function() {
    const a = require('./a');
    return { name: 'B', aName: a.name };
  }
};

// main.js
const a = require('./a').init();
const b = require('./b').init();
```

**Solution 3: Refactor Architecture**
```javascript
// Best solution: Remove circular dependency
// a.js
module.exports = {
  name: 'A'
};

// b.js
module.exports = {
  name: 'B'
};

// ab.js - Combines a and b
const a = require('./a');
const b = require('./b');

module.exports = {
  a,
  b,
  getAB: () => `${a.name} & ${b.name}`
};
```

## ES6 Modules (import/export)

### Why ES6 Modules?

**Advantages over CommonJS:**
1. Static analysis (tools can analyze imports)
2. Better tree-shaking (remove unused code)
3. Async support
4. Top-level await
5. Language standard (not Node.js specific)

### Export Syntax

**Named Exports:**
```javascript
// math.js
export const add = (a, b) => a + b;
export const subtract = (a, b) => a - b;
export const multiply = (a, b) => a * b;

// Or export at the end
const add = (a, b) => a + b;
const subtract = (a, b) => a - b;

export { add, subtract };
```

**Default Export:**
```javascript
// User.js
export default class User {
  constructor(name) {
    this.name = name;
  }
}

// Or
class User { /* ... */ }
export default User;
```

**Mixed Exports:**
```javascript
// utils.js
export const PI = 3.14159;

export default function helper() {
  return 'helper function';
}
```

### Import Syntax

**Named Imports:**
```javascript
import { add, subtract } from './math.js';
import { add as addNumbers, subtract } from './math.js';
```

**Default Import:**
```javascript
import User from './User.js';
import Helper from './utils.js';
```

**Mixed Imports:**
```javascript
import Helper, { PI } from './utils.js';
```

**Namespace Import:**
```javascript
import * as math from './math.js';

console.log(math.add(1, 2));
console.log(math.subtract(5, 2));
```

**Import Everything:**
```javascript
import * as utils from './utils.js';
```

**Side-Effect Only Import:**
```javascript
import './init.js'; // Runs init.js but doesn't import anything
```

### ES6 Modules in Node.js

**Using ES6 Modules:**

**Method 1: Use `.mjs` extension**
```javascript
// math.mjs
export const add = (a, b) => a + b;

// main.mjs
import { add } from './math.mjs';
```

**Method 2: Use `package.json`**
```json
{
  "type": "module",
  "main": "index.js"
}
```

**Method 3: Conditional Exports**
```json
{
  "exports": {
    "import": "./index.mjs",
    "require": "./index.cjs"
  }
}
```

### CommonJS vs ES6 Modules Comparison

| Feature | CommonJS | ES6 Modules |
|---------|----------|-------------|
| Syntax | require/module.exports | import/export |
| Loading | Synchronous | Asynchronous |
| Resolution | Runtime | Compile-time |
| Top-level | Not allowed | Allowed |
| Hoisting | N/A | Hoisted |
| Circular deps | Problematic | Handled better |

## Module Resolution

### How Node.js Finds Modules

**Resolution Order:**

1. **Core Modules** (http, fs, path, etc.)
   ```javascript
   require('fs'); // Core module
   ```

2. **Local Modules** (./ or ../)
   ```javascript
   require('./local'); // Current directory
   require('../parent'); // Parent directory
   ```

3. **node_modules**
   ```javascript
   require('express'); // Searches node_modules
   ```

**Search Path for `require('module')`:**
```
1. Current directory
2. Parent directory
3. Grandparent directory
4. ... (continues up to root)
5. node_modules in each directory
6. Global node_modules
```

### File Extensions

```javascript
// Node.js tries these extensions automatically:
require('./file');    // Searches:
                      // - file.js
                      // - file.json
                      // - file.node (native addon)

require('./file.js'); // Explicit extension
require('./file.json'); // Loads JSON
```

**JSON Loading:**
```javascript
// config.json
{
  "name": "My App",
  "version": "1.0.0"
}

// main.js
const config = require('./config.json');
console.log(config.name); // "My App"
```

### Package Main Field

**package.json:**
```json
{
  "name": "my-package",
  "version": "1.0.0",
  "main": "index.js"
}
```

```javascript
// When you require('my-package'):
require('my-package');
// Resolves to: node_modules/my-package/index.js
```

## Module Patterns

### Pattern 1: Singleton

```javascript
// db.js
class Database {
  constructor() {
    this.connection = null;
  }
  
  connect() {
    if (!this.connection) {
      this.connection = 'Connected to database';
    }
    return this.connection;
  }
}

module.exports = new Database(); // Single instance

// main.js
const db1 = require('./db');
const db2 = require('./db');
console.log(db1 === db2); // true (same instance)
```

### Pattern 2: Factory

```javascript
// userFactory.js
class User {
  constructor(name, email) {
    this.name = name;
    this.email = email;
  }
}

function createUser(name, email) {
  return new User(name, email);
}

module.exports = createUser; // Export factory function

// main.js
const createUser = require('./userFactory');
const user = createUser('John', 'john@example.com');
```

### Pattern 3: Observer

```javascript
// eventEmitter.js
class EventEmitter {
  constructor() {
    this.events = {};
  }
  
  on(event, callback) {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].push(callback);
  }
  
  emit(event, data) {
    if (this.events[event]) {
      this.events[event].forEach(callback => callback(data));
    }
  }
}

module.exports = EventEmitter;

// app.js
const EventEmitter = require('./eventEmitter');
const emitter = new EventEmitter();

emitter.on('userCreated', (user) => {
  console.log('User created:', user);
});

emitter.emit('userCreated', { name: 'John' });
```

## Best Practices

### 1. Organize by Feature

```
❌ Bad Structure:
project/
├── utils.js
├── helpers.js
├── functions.js
└── data.js

✅ Good Structure:
project/
├── users/
│   ├── User.js
│   ├── userService.js
│   └── userRoutes.js
├── products/
│   ├── Product.js
│   ├── productService.js
│   └── productRoutes.js
└── shared/
    ├── logger.js
    └── validator.js
```

### 2. Use index.js for Directory Exports

```javascript
// users/index.js
const UserService = require('./UserService');
const UserRoutes = require('./UserRoutes');

module.exports = {
  UserService,
  UserRoutes
};

// main.js
const { UserService, UserRoutes } = require('./users');
```

### 3. Clear Module Names

```javascript
// ❌ Bad
const a = require('./a');
const u = require('./user');
const s = require('./service');

// ✅ Good
const apiClient = require('./apiClient');
const userService = require('./userService');
const dbService = require('./dbService');
```

### 4. Avoid Global State

```javascript
// ❌ Bad: Global state in module
let count = 0;

function increment() {
  count++;
}

module.exports = { increment };

// ✅ Good: Encapsulated state
function createCounter() {
  let count = 0;
  
  return {
    increment() {
      count++;
    },
    getValue() {
      return count;
    }
  };
}

module.exports = createCounter;
```

### 5. Document Exports

```javascript
/**
 * User module for managing user operations
 * @module users
 */

/**
 * Creates a new user
 * @param {string} name - User's name
 * @param {string} email - User's email
 * @returns {Object} User object
 */
function createUser(name, email) {
  return { name, email, id: generateId() };
}

module.exports = { createUser };
```

## Debugging Module Issues

### Common Errors

**Error 1: Cannot find module**
```javascript
require('./nonexistent');
// Error: Cannot find module './nonexistent'
```
**Solution:** Check file path and extension

**Error 2: Module not defined**
```javascript
// In browser code (not Node.js)
require('./module');
// Error: require is not defined
```
**Solution:** Use bundler or Node.js environment

**Error 3: Circular dependency warning**
```javascript
// Warning: Circular dependency detected
```
**Solution:** Refactor to remove circular references

**Error 4: Exports not working**
```javascript
exports = { something }; // Wrong!
module.exports = { something }; // Correct
```
**Solution:** Always use `module.exports`

## Key Takeaways

1. **Modules isolate code and prevent namespace pollution**
2. **CommonJS uses require/module.exports (Node.js default)**
3. **ES6 modules use import/export (modern standard)**
4. **Modules are cached after first load**
5. **Circular dependencies can cause incomplete exports**
6. **Use clear naming and good organization**
7. **Document your module exports**

Understanding modules is essential for building maintainable Node.js applications!

**Next Day Preview**: We'll explore NPM and package management - how to use and create packages!
