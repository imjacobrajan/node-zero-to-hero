# Day 1: Node.js Fundamentals - In-Depth Notes

## 📚 Learning Objectives

By the end of this day, you will:
- ✅ Understand what Node.js is and how it works
- ✅ Learn the architecture of Node.js (V8, libuv)
- ✅ Master the file system operations
- ✅ Understand the process object
- ✅ Work with paths and environment variables
- ✅ Write your first Node.js programs

## What is Node.js?

### Definition

**Node.js** is a JavaScript runtime built on Chrome's V8 JavaScript engine. It allows you to run JavaScript on the server-side, outside of the browser.

### Key Characteristics

```
Node.js = V8 (JavaScript Engine) + libuv (Event Loop) + C++ APIs
```

**Components:**
1. **V8 Engine**: Executes JavaScript code
2. **libuv**: Provides event loop and async I/O
3. **C++ Addons**: Bridge between JavaScript and system

### Analogy: The Restaurant

Think of Node.js like a **restaurant**:

```
┌──────────────────────────────────────┐
│          NODE.JS RESTAURANT          │
├──────────────────────────────────────┤
│                                      │
│  Front of House (JavaScript)        │
│  - Takes orders (User requests)     │
│  - Serves customers (Responses)     │
│  - Speaks to customers (V8 Engine)  │
│                                      │
│  Kitchen (libuv + Event Loop)       │
│  - Prepares food (Processes tasks)  │
│  - Multiple orders (Async I/O)      │
│  - Efficient workflow (Event Loop)  │
│                                      │
│  Back of House (Thread Pool)        │
│  - Heavy prep (CPU tasks)           │
│  - Multiple chefs (4 workers)       │
│  - Organized execution              │
│                                      │
└──────────────────────────────────────┘
```

**Traditional Server (Blocking):**
- One waiter → Takes order → Waits for kitchen → Serves
- Can only serve one customer at a time

**Node.js Server (Non-blocking):**
- One waiter → Takes multiple orders → Kitchen notifies when ready
- Can handle many customers concurrently

## Node.js Architecture Deep Dive

### The V8 Engine

**What is V8?**
- Open-source JavaScript engine developed by Google
- Converts JavaScript to native machine code
- Used in Chrome browser and Node.js

**V8 Pipeline:**

```
JavaScript Code
      ↓
┌─────────────────────┐
│   Parser            │ ← Parses JavaScript into Abstract Syntax Tree
│   (AST Builder)     │
└─────────────────────┘
      ↓
┌─────────────────────┐
│   Ignition          │ ← Interpreter (quick startup)
│   (Bytecode)        │
└─────────────────────┘
      ↓
┌─────────────────────┐
│   TurboFan          │ ← JIT Compiler (optimized code)
│   (Machine Code)    │
└─────────────────────┘
      ↓
   Execute
```

**V8 Features:**
- **Just-In-Time (JIT) Compilation**: Compiles code on-the-fly
- **Hidden Classes**: Optimizes object property access
- **Inline Caching**: Caches method lookups
- **Garbage Collection**: Automatic memory management

**Hidden Classes Example:**

```javascript
// Good: Same object structure
function createUser(name, email) {
  return {
    name: name,    // Property 1 at slot 0
    email: email   // Property 2 at slot 1
  };
}

const user1 = createUser('Alice', 'a@example.com');
const user2 = createUser('Bob', 'b@example.com');
// Both have same "hidden class" - V8 optimizes access

// Bad: Different structures
function createUser1(name) {
  return { name: name };
}
function createUser2(name, email) {
  return { name: name, email: email };
}
// Different hidden classes - slower property access
```

### libuv - The Event Loop

**What is libuv?**
- Multi-platform C library
- Provides event-driven asynchronous I/O
- Handles OS operations (file system, networking)

**libuv Components:**

```
┌─────────────────────────────────┐
│         libuv                   │
├─────────────────────────────────┤
│                                 │
│  ┌───────────────────────────┐  │
│  │    Event Loop             │  │
│  │  - Timers                 │  │
│  │  - I/O polling            │  │
│  │  - Callbacks              │  │
│  └───────────────────────────┘  │
│                                 │
│  ┌───────────────────────────┐  │
│  │    Thread Pool            │  │
│  │  - 4 worker threads       │  │
│  │  - File operations        │  │
│  │  - DNS lookups            │  │
│  │  - Crypto operations      │  │
│  └───────────────────────────┘  │
│                                 │
│  ┌───────────────────────────┐  │
│  │    Async I/O              │  │
│  │  - epoll (Linux)          │  │
│  │  - kqueue (macOS/BSD)     │  │
│  │  - IOCP (Windows)         │  │
│  └───────────────────────────┘  │
│                                 │
└─────────────────────────────────┘
```

### How They Work Together

```javascript
// Your JavaScript code
fs.readFile('file.txt', (err, data) => {
  console.log(data);
});

// Internal flow:
// 1. V8 executes JavaScript
// 2. libuv handles file system call
// 3. Thread pool reads file asynchronously
// 4. Event loop processes callback when ready
// 5. V8 executes callback
```

## File System Operations

### Reading Files

**Asynchronous (Non-blocking):**

```javascript
const fs = require('fs');

// Read file
fs.readFile('data.txt', 'utf8', (err, data) => {
  if (err) {
    console.error('Error:', err);
    return;
  }
  console.log('File content:', data);
});

// This runs immediately
console.log('Reading file...');
```

**Synchronous (Blocking):**

```javascript
const fs = require('fs');

// Reads file synchronously - blocks execution
try {
  const data = fs.readFileSync('data.txt', 'utf8');
  console.log('File content:', data);
} catch (err) {
  console.error('Error:', err);
}

// This runs after file is read
console.log('File read complete');
```

### Writing Files

**Asynchronous:**

```javascript
const fs = require('fs');

const content = 'Hello, Node.js!';

fs.writeFile('output.txt', content, (err) => {
  if (err) {
    console.error('Error:', err);
    return;
  }
  console.log('File written successfully');
});
```

**Appending to Files:**

```javascript
fs.appendFile('log.txt', 'New log entry\n', (err) => {
  if (err) {
    console.error('Error:', err);
    return;
  }
  console.log('Content appended');
});
```

### File Information

```javascript
const fs = require('fs');

// Get file stats
fs.stat('file.txt', (err, stats) => {
  if (err) {
    console.error('Error:', err);
    return;
  }
  
  console.log('File size:', stats.size, 'bytes');
  console.log('Created:', stats.birthtime);
  console.log('Modified:', stats.mtime);
  console.log('Is directory:', stats.isDirectory());
  console.log('Is file:', stats.isFile());
});
```

### Directory Operations

**Create Directory:**

```javascript
const fs = require('fs');

// Create directory
fs.mkdir('new-folder', (err) => {
  if (err) {
    console.error('Error:', err);
    return;
  }
  console.log('Directory created');
});
```

**Read Directory:**

```javascript
fs.readdir('.', (err, files) => {
  if (err) {
    console.error('Error:', err);
    return;
  }
  
  console.log('Files in directory:');
  files.forEach(file => console.log(' -', file));
});
```

**Delete File:**

```javascript
fs.unlink('old-file.txt', (err) => {
  if (err) {
    console.error('Error:', err);
    return;
  }
  console.log('File deleted');
});
```

## The Process Object

### Understanding Process

**What is `process`?**
- Global object representing the current Node.js process
- Provides information about and control over the process

**Key Properties:**

```javascript
// Process ID
console.log('Process ID:', process.pid);
console.log('Parent Process ID:', process.ppid);

// Process Title
process.title = 'My Node App';
console.log('Title:', process.title);

// Node.js Version
console.log('Node version:', process.version);

// Platform Information
console.log('Platform:', process.platform);    // 'darwin', 'linux', 'win32'
console.log('Architecture:', process.arch);    // 'x64', 'arm64', etc.
console.log('Executable path:', process.execPath);

// Current Working Directory
console.log('Current directory:', process.cwd());

// Change directory
process.chdir('/tmp');
console.log('New directory:', process.cwd());

// Environment Variables
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('HOME:', process.env.HOME);
console.log('PATH:', process.env.PATH);

// Command Line Arguments
console.log('Arguments:', process.argv);
// Run: node app.js arg1 arg2
// Output: ['node', 'app.js', 'arg1', 'arg2']

// Memory Usage
const usage = process.memoryUsage();
console.log('Memory usage:', {
  rss: usage.rss,           // Resident Set Size (total memory)
  heapTotal: usage.heapTotal, // Total heap size
  heapUsed: usage.heapUsed,   // Used heap size
  external: usage.external,   // External memory
  arrayBuffers: usage.arrayBuffers
});
```

### Process Events

```javascript
// Exit event
process.on('exit', (code) => {
  console.log(`Process exiting with code: ${code}`);
});

// Before exit event
process.on('beforeExit', (code) => {
  console.log(`About to exit with code: ${code}`);
});

// Uncaught exception
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
  // Should exit after handling
  process.exit(1);
});

// Unhandled promise rejection
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled rejection:', reason);
  process.exit(1);
});

// Signal handlers
process.on('SIGINT', () => {
  console.log('Received SIGINT (Ctrl+C)');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('Received SIGTERM');
  process.exit(0);
});
```

### Process Control

```javascript
// Exit process
process.exit(0);  // Success
process.exit(1);  // Failure

// Kill with signal
process.kill(process.pid, 'SIGTERM');

// Set memory limit
if (process.memoryUsage().heapUsed > 100 * 1024 * 1024) {
  console.log('Memory usage too high!');
  process.exit(1);
}
```

## Working with Paths

### Path Module

```javascript
const path = require('path');

// Join paths (cross-platform)
const filePath = path.join(__dirname, 'data', 'file.txt');
console.log(filePath); // /Users/user/project/data/file.txt

// Get directory name
console.log(path.dirname('/path/to/file.txt')); // /path/to

// Get filename
console.log(path.basename('/path/to/file.txt')); // file.txt
console.log(path.basename('/path/to/file.txt', '.txt')); // file

// Get extension
console.log(path.extname('file.txt')); // .txt

// Parse path
const parsed = path.parse('/path/to/file.txt');
console.log(parsed);
// {
//   root: '/',
//   dir: '/path/to',
//   base: 'file.txt',
//   ext: '.txt',
//   name: 'file'
// }

// Format path
const formatted = path.format({
  dir: '/path/to',
  base: 'file.txt'
});
console.log(formatted); // /path/to/file.txt

// Resolve path (absolute)
const absolute = path.resolve('data', 'file.txt');
console.log(absolute);

// Check if absolute
console.log(path.isAbsolute('/path')); // true
console.log(path.isAbsolute('./path')); // false

// Normalize path
console.log(path.normalize('/path//to/../file')); // /path/file
```

## Error Handling

### Error-First Callbacks

**Pattern:** First parameter is always error object

```javascript
const fs = require('fs');

fs.readFile('file.txt', 'utf8', (err, data) => {
  if (err) {
    // Handle error
    console.error('Error reading file:', err.message);
    return;
  }
  
  // Process data
  console.log('File content:', data);
});
```

**Common Error Codes:**

```javascript
const fs = require('fs');

fs.readFile('nonexistent.txt', 'utf8', (err, data) => {
  if (err) {
    if (err.code === 'ENOENT') {
      console.error('File not found');
    } else if (err.code === 'EACCES') {
      console.error('Permission denied');
    } else {
      console.error('Unknown error:', err.code);
    }
  }
});
```

### Try-Catch for Synchronous Code

```javascript
const fs = require('fs');

try {
  const data = fs.readFileSync('file.txt', 'utf8');
  console.log(data);
} catch (err) {
  console.error('Error:', err.message);
}
```

## Common Patterns

### Pattern 1: Sequential Operations

```javascript
const fs = require('fs');

// Read file, process, write result
fs.readFile('input.txt', 'utf8', (err, data) => {
  if (err) {
    console.error('Read error:', err);
    return;
  }
  
  // Process data
  const processed = data.toUpperCase();
  
  // Write processed data
  fs.writeFile('output.txt', processed, (err) => {
    if (err) {
      console.error('Write error:', err);
      return;
    }
    
    console.log('Processing complete');
  });
});
```

### Pattern 2: Parallel Operations

```javascript
const fs = require('fs');

let completed = 0;
const total = 3;

function checkComplete() {
  completed++;
  if (completed === total) {
    console.log('All operations complete');
  }
}

// Read multiple files in parallel
fs.readFile('file1.txt', 'utf8', (err, data) => {
  if (!err) console.log('File 1:', data);
  checkComplete();
});

fs.readFile('file2.txt', 'utf8', (err, data) => {
  if (!err) console.log('File 2:', data);
  checkComplete();
});

fs.readFile('file3.txt', 'utf8', (err, data) => {
  if (!err) console.log('File 3:', data);
  checkComplete();
});
```

### Pattern 3: Callback with Options

```javascript
function readFile(filename, options, callback) {
  // If no options provided, callback is second parameter
  if (typeof options === 'function') {
    callback = options;
    options = {};
  }
  
  fs.readFile(filename, options, callback);
}

// Usage
readFile('file.txt', 'utf8', (err, data) => {
  // ...
});

// Or with options
readFile('file.txt', { encoding: 'utf8', flag: 'r' }, (err, data) => {
  // ...
});
```

## Best Practices

1. **Always handle errors** in callbacks
2. **Use async methods** for I/O operations
3. **Use sync methods sparingly** (only for initialization)
4. **Check file existence** before operations if needed
5. **Handle path separators** using path module
6. **Log errors** appropriately
7. **Use try-catch** for synchronous code
8. **Don't block the event loop** with heavy computations

## Key Takeaways

1. **Node.js combines V8 (JavaScript) and libuv (I/O)**
2. **Asynchronous I/O** allows handling multiple operations concurrently
3. **Event loop** manages async operations
4. **File system operations** are non-blocking by default
5. **Process object** provides system information and control
6. **Path module** handles file paths cross-platform
7. **Error-first callbacks** are the standard pattern
8. **Always handle errors** in your code

Understanding these fundamentals sets the foundation for all Node.js development!

**Next Day Preview**: We'll explore the Event Loop in detail - the heart of Node.js! 