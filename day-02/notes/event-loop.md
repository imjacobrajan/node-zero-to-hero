 # Day 2: Event Loop Deep Dive - In-Depth Notes

## 📚 Learning Objectives

By the end of this day, you will:
- ✅ Understand what the event loop is and why it exists
- ✅ Know all event loop phases in detail
- ✅ Understand call stack, callback queue, and microtask queue
- ✅ Grasp blocking vs non-blocking I/O
- ✅ Visualize event loop execution with setTimeout and setImmediate
- ✅ Write efficient async code by understanding event loop behavior

## What is the Event Loop?

The **Event Loop** is the mechanism that allows Node.js to perform non-blocking I/O operations — despite JavaScript being single-threaded — by offloading operations to the system kernel whenever possible.

### Simple Analogy: The Restaurant Model

Think of the event loop like a restaurant:

```
┌─────────────────────────────────────────┐
│         EVENT LOOP (Waiter)             │
│  Continuously checks what needs doing   │
└─────────────────────────────────────────┘
              ↓            ↓
    ┌─────────┐      ┌──────────┐
    │KITCHEN │      │ CUSTOMERS│
    │ (I/O)   │      │ (Events) │
    └─────────┘      └──────────┘
```

**Traditional Restaurant (Blocking):**
- Waiter takes order from Customer 1
- Waiter goes to kitchen, waits for food
- Returns with food after 10 minutes
- Takes order from Customer 2
- Waits another 10 minutes
- Total: 20 minutes for 2 customers

**Event-Driven Restaurant (Non-blocking):**
- Waiter takes order from Customer 1
- Gives order to kitchen (async), moves to next table
- Takes order from Customer 2
- Kitchen notifies waiter when ready
- Waiter delivers food when ready
- Total: ~10 minutes for 2 customers

### Technical Definition

The Event Loop:
1. Executes code in the call stack
2. Processes callbacks from event queues
3. Handles I/O operations asynchronously
4. Manages timers and delayed executions
5. Runs continuously while the program is running

## Event Loop Phases - Complete Breakdown

The Event Loop has **6 phases** that it goes through continuously:

```
┌────────────────────────────────────────┐
│         TIMERS                         │  ← setTimeout, setInterval
├────────────────────────────────────────┤
│         PENDING CALLBACKS              │  ← I/O callbacks deferred
├────────────────────────────────────────┤
│         IDLE, PREPARE                  │  ← Internal use
├────────────────────────────────────────┤
│         POLL                           │  ← Fetch new I/O events
├────────────────────────────────────────┤
│         CHECK                          │  ← setImmediate callbacks
├────────────────────────────────────────┤
│         CLOSE CALLBACKS                │  ← Socket close events
└────────────────────────────────────────┘
             ↓ (cycle repeats)
```

### Phase 1: Timers

Executes callbacks scheduled by `setTimeout()` and `setInterval()`.

```javascript
console.log('Start');

setTimeout(() => console.log('Timer 1'), 0);
setTimeout(() => console.log('Timer 2'), 0);

console.log('End');

// Output:
// Start
// End
// Timer 1
// Timer 2
```

**Key Points:**
- A delay of 0ms doesn't mean it runs immediately
- Minimum delay is ~1-4ms even if you specify 0
- Callbacks execute when the event loop reaches the timers phase

**Analogy**: Railway Station
- You arrive at 9:55 AM for a 10:00 AM train
- Timer: "Depart at 10:00 AM"
- Event loop checks every cycle: "Is it 10:00? Not yet"
- When it's 10:00, board the train

### Phase 2: Pending Callbacks

Executes I/O callbacks deferred to the next loop iteration.

```javascript
const fs = require('fs');

fs.readFile('file.txt', () => {
  console.log('File read complete');
  
  // Nested callbacks go here
  fs.writeFile('output.txt', 'data', () => {
    console.log('Write complete');
  });
});
```

### Phase 3: Idle, Prepare

Internal use only - Node.js housekeeping. You don't interact with this phase directly.

### Phase 4: Poll - The Heart of Node.js

Retrieves new I/O events and executes their callbacks.

**What happens in Poll phase:**
1. Check for timer callbacks ready to execute
2. Process I/O events (file reads, network responses)
3. Wait if no callbacks ready (block here if needed)
4. Move to Check phase if timers or setImmediate scheduled

```javascript
const fs = require('fs');

fs.readFile('a.txt', () => console.log('A done'));
fs.readFile('b.txt', () => console.log('B done'));

console.log('All reads started');
// Poll phase processes these as they complete
```

### Phase 5: Check

`setImmediate()` callbacks are invoked here.

```javascript
console.log('Start');

setImmediate(() => {
  console.log('setImmediate callback');
});

console.log('End');

// Output:
// Start
// End
// setImmediate callback
```

**Key Point:** Executes after Poll phase completes, before checking timers again.

### Phase 6: Close Callbacks

Close callbacks are executed here.

```javascript
const http = require('http');

const server = http.createServer();

server.on('close', () => {
  console.log('Server closed');
});

server.close(); // Triggers close callback
```

## Call Stack, Callback Queue, and Microtask Queue

### The Call Stack

**Call stack** tracks function calls (LIFO - Last In, First Out).

```javascript
function a() {
  console.log('a');
  b();
}

function b() {
  console.log('b');
  c();
}

function c() {
  console.log('c');
}

a();
```

**Execution Flow:**
```
[Empty]
   ↓
[c()]      ← c() added
   ↓
[b(), c()] ← b() calls c()
   ↓
[a(), b(), c()] ← a() calls b()
   ↓
[Execute: logs 'a', 'b', 'c']
   ↓
[Stack Empty]
```

**Analogy**: Stack of plates - add to top, remove from top.

### Callback Queue (Macrotask Queue)

Callbacks from timers and I/O operations go here.

```javascript
console.log('1');
setTimeout(() => console.log('2'), 0);
console.log('3');
```

**Execution:**
1. Call stack: `log('1')` → prints "1"
2. setTimeout callback → added to Callback Queue
3. Call stack: `log('3')` → prints "3"
4. Call stack empty
5. Event loop picks callback → prints "2"

### Microtask Queue

Higher priority than callback queue. Includes:
- Promises (`.then()`, `.catch()`)
- `queueMicrotask()`
- `process.nextTick()` (Node.js only, highest priority)

```javascript
console.log('1');

setTimeout(() => console.log('2'), 0);  // Callback queue
Promise.resolve().then(() => console.log('3')); // Microtask queue

console.log('5');
```

**Output:**
```
1
5
3  ← Promises execute before setTimeout
2
```

**Execution Order:**
1. All synchronous code
2. All microtasks
3. All macrotasks

## Blocking vs Non-Blocking I/O

### Blocking I/O

**Blocking I/O**: Thread waits for operation to complete before continuing.

```javascript
const fs = require('fs');

console.log('Start');

// Blocks here until file is read (2 seconds)
const data = fs.readFileSync('large-file.txt', 'utf8');

console.log('File read:', data.length);
console.log('End');
```

**Timeline:**
```
0ms:  Start
0ms:  [BLOCKED - waiting for file]
2000ms: File read
2000ms: End
```

### Non-Blocking I/O

**Non-Blocking I/O**: Operation starts, callback executes when ready.

```javascript
const fs = require('fs');

console.log('Start');

fs.readFile('large-file.txt', 'utf8', (err, data) => {
  console.log('File read:', data.length);
});

console.log('End');
```

**Timeline:**
```
0ms:  Start
0ms:  [File read scheduled]
0ms:  End
2000ms: File read complete
2000ms: Print file size
```

**Benefit:** UI remains responsive, server handles multiple requests concurrently.

## setTimeout vs setImmediate

### Understanding the Difference

```javascript
console.log('Start');

setTimeout(() => console.log('setTimeout'), 0);
setImmediate(() => console.log('setImmediate'));

console.log('End');
```

**Output may vary** depending on event loop state.

**Key Differences:**
- `setTimeout`: Runs in Timers phase
- `setImmediate`: Runs in Check phase (after I/O callbacks)

### When Each Runs First

```javascript
// Case 1: No I/O (script startup)
setTimeout(() => console.log('setTimeout'), 0);
setImmediate(() => console.log('setImmediate'));
// Output order can vary

// Case 2: Inside I/O callback
fs.readFile('file.txt', () => {
  setTimeout(() => console.log('setTimeout'), 0);
  setImmediate(() => console.log('setImmediate'));
});
// Always: setImmediate runs first
```

## process.nextTick - Highest Priority

```javascript
console.log('1');

setTimeout(() => console.log('2'), 0);
setImmediate(() => console.log('3'));
process.nextTick(() => console.log('4'));

console.log('5');
```

**Output (Always):**
```
1
5
4  ← process.nextTick ALWAYS first
2
3
```

**Warning:** Don't recurse with `process.nextTick` - it blocks the event loop!

```javascript
// BAD: Infinite recursion
function recurse() {
  console.log('Recursive');
  process.nextTick(recurse);
}

// GOOD: Use setImmediate instead
function recurse() {
  console.log('Recursive');
  setImmediate(recurse);
}
```

## Complex Examples

### Example 1: Nested Async

```javascript
console.log('1');

setTimeout(() => {
  console.log('2');
  Promise.resolve().then(() => console.log('3'));
}, 0);

Promise.resolve().then(() => {
  console.log('4');
  setTimeout(() => console.log('5'), 0);
});

console.log('6');
```

**Output:**
```
1
6
4
2
3
5
```

### Example 2: Multiple Queues

```javascript
console.log('1');

process.nextTick(() => {
  console.log('2');
  process.nextTick(() => console.log('3'));
});

Promise.resolve().then(() => console.log('4'));

setTimeout(() => console.log('5'), 0);
setImmediate(() => console.log('6'));

console.log('7');
```

**Output:**
```
1
7
2
3
4
5
6
```

## Performance Considerations

### Don't Block the Event Loop

```javascript
// BAD: Blocks event loop
function compute() {
  let result = 0;
  for (let i = 0; i < 10000000000; i++) {
    result += i;
  }
  return result;
}

// GOOD: Yield to event loop
function computeAsync(callback) {
  let result = 0;
  let i = 0;
  
  function compute() {
    while (i < 10000000000) {
      result += i;
      i++;
      
      if (i % 1000 === 0) {
        setImmediate(compute);
        return;
      }
    }
    
    callback(result);
  }
  
  compute();
}
```

## Best Practices

1. **Never block the event loop** - Keep operations asynchronous
2. **Understand execution order** - Microtasks before macrotasks
3. **Use process.nextTick sparingly** - Can starve the event loop
4. **Profile performance** - Monitor event loop lag
5. **Use async/await** - Modern alternative to callbacks

## Key Takeaways

1. **Event Loop has 6 phases: Timers → Pending → Idle → Poll → Check → Close**
2. **Execution Order: Sync → process.nextTick → Microtasks → Macrotasks**
3. **Poll phase handles I/O operations**
4. **Never block the event loop with heavy computation**
5. **setTimeout runs in Timers phase, setImmediate in Check phase**

## Event Loop Internals - Deep Dive

### How libuv Implements the Event Loop

**libuv** is the C++ library that provides the event loop to Node.js. Let's understand how it works internally.

#### Event Loop Structure in C++

```cpp
// Simplified pseudo-code of libuv event loop
while (true) {
  // Phase 1: Timers
  execute_timer_callbacks();
  
  // Phase 2: Pending Callbacks
  execute_pending_callbacks();
  
  // Phase 3: Idle/Prepare
  run_idle_handlers();
  run_prepare_handlers();
  
  // Phase 4: Poll (most complex)
  timeout = calculate_poll_timeout();
  poll_for_events(timeout);
  
  // Phase 5: Check
  run_check_handlers();
  
  // Phase 6: Close Callbacks
  run_close_callbacks();
}
```

### Event Loop Memory Model

**Understanding Memory Layout:**

```
┌────────────────────────────────────────────┐
│           NODE.JS PROCESS                  │
├────────────────────────────────────────────┤
│                                            │
│  ┌──────────────────────────────────────┐  │
│  │      JAVASCRIPT HEAP (V8)            │  │
│  │  • Call stack                        │  │
│  │  • Heap memory                       │  │
│  │  • Execution context                 │  │
│  └──────────────────────────────────────┘  │
│                                            │
│  ┌──────────────────────────────────────┐  │
│  │      EVENT LOOP (libuv)              │  │
│  │  • Phase queues                      │  │
│  │  • I/O watchers                      │  │
│  │  • Timer watchers                    │  │
│  └──────────────────────────────────────┘  │
│                                            │
│  ┌──────────────────────────────────────┐  │
│  │      THREAD POOL (libuv)             │  │
│  │  • 4 threads (default)               │  │
│  │  • Worker threads                    │  │
│  │  • Async operations                  │  │
│  └──────────────────────────────────────┘  │
│                                            │
│  ┌──────────────────────────────────────┐  │
│  │      SYSTEM KERNEL                   │  │
│  │  • epoll (Linux)                     │  │
│  │  • kqueue (macOS)                    │  │
│  │  • IOCP (Windows)                    │  │
│  └──────────────────────────────────────┘  │
│                                            │
└────────────────────────────────────────────┘
```

## Understanding Each Phase in Depth

### Phase 1: Timers - Complete Breakdown

#### How setTimeout Works Internally

**Analogy: Ticket System at a Theme Park**

```
┌─────────────────────────────────────┐
│    TIMER QUEUE (Priority Queue)    │
├─────────────────────────────────────┤
│  [10:05] Ticket 1 (early)          │
│  [10:10] Ticket 2                   │
│  [10:15] Ticket 3                   │
│  [10:20] Ticket 4                   │
└─────────────────────────────────────┘

Event Loop checks: Is current time >= ticket time?
If yes: Process callback
If no: Skip to next phase
```

**Implementation Details:**

```javascript
// What happens when you call setTimeout
setTimeout(callback, 1000);

// Internal flow:
// 1. Create a Timer object with:
//    - Callback function
//    - Delay: 1000ms
//    - Expiration time: now + 1000ms
//
// 2. Add to timer heap (binary heap for O(log n))
//
// 3. Event loop checks in Timers phase:
//    current_time = Date.now()
//    if (current_time >= timer.expiration_time) {
//      execute_callback(timer.callback)
//    }
```

**Example with Multiple Timers:**

```javascript
console.log('Start:', Date.now());

setTimeout(() => {
  console.log('Timer 100:', Date.now());
}, 100);

setTimeout(() => {
  console.log('Timer 50:', Date.now());
}, 50);

setTimeout(() => {
  console.log('Timer 0:', Date.now());
}, 0);

console.log('End:', Date.now());

// Output:
// Start: 1698324123456
// End: 1698324123457
// Timer 0: 1698324123458 (~1-4ms delay)
// Timer 50: 1698324123508 (~50ms)
// Timer 100: 1698324123558 (~100ms)
```

**Timer Heap Data Structure:**

```javascript
// Simplified timer heap implementation
class TimerHeap {
  constructor() {
    this.heap = [];
  }
  
  insert(timer) {
    this.heap.push(timer);
    this.heapifyUp();
  }
  
  extractMin() {
    if (this.heap.length === 0) return null;
    
    const min = this.heap[0];
    const last = this.heap.pop();
    
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.heapifyDown();
    }
    
    return min;
  }
  
  peek() {
    return this.heap[0];
  }
}
```

### Phase 2: Pending Callbacks - Detailed Explanation

**When Callbacks are Deferred to Pending Phase:**

```javascript
const fs = require('fs');

fs.readFile('file.txt', () => {
  // This I/O callback might be deferred if:
  // 1. It throws an error during execution
  // 2. It's deferred explicitly by Node.js
  
  // Error thrown here would be deferred
  throw new Error('Something went wrong');
  
  // Node.js catches this in the same phase
  // and schedules it for Pending phase
});

// Pending phase processes these deferred callbacks
```

**Real-World Scenario:**

```javascript
const fs = require('fs');

let callbackCount = 0;

// Multiple file operations
for (let i = 0; i < 10; i++) {
  fs.readFile('file.txt', () => {
    callbackCount++;
    
    // If this throws, it goes to pending phase
    if (callbackCount === 5) {
      throw new Error('Callback error');
    }
    
    console.log(`Callback ${i}`);
  });
}

// Pending phase will handle the error
```

### Phase 3: Idle & Prepare - What Actually Happens

**Even though you don't interact with this phase, understanding it helps:**

```javascript
// Internal libuv operations in this phase:
// 
// Idle Handlers:
// - Check for closed file descriptors
// - Free up unused resources
// - Internal cleanup tasks
//
// Prepare Handlers:
// - Setup for next poll operation
// - Prepare I/O watchers
// - Optimize for upcoming events
```

**Analogy:** Intermission between concert acts - setting up for next performance.

### Phase 4: Poll - The Most Complex Phase

#### Poll Phase Detailed Behavior

**Analogy: A Busy Airport**

```
┌─────────────────────────────────────────┐
│          POLL PHASE AIRPORT             │
├─────────────────────────────────────────┤
│                                         │
│  Terminal (I/O Ready):                 │
│  ✓ Flight 1 landed (File read done)    │
│  ✓ Flight 2 landed (Network response)  │
│  ✓ Flight 3 landed (Database query)    │
│                                         │
│  Processing Lounge:                    │
│  • Load passengers (Execute callbacks)  │
│  • Process bags (Handle data)          │
│  • Check schedules (Next I/O)          │
│                                         │
│  Waiting Area:                         │
│  • Flights delayed (Pending I/O)       │
│  • Check ETA periodically              │
│  • Alert when ready                    │
│                                         │
└─────────────────────────────────────────┘
```

**Poll Phase Flow Chart:**

```
START POLL
    ↓
Any I/O ready? ──YES──> Execute callbacks
    │                      ↓
   NO                    Continue
    ↓
Any timers? ──YES──> Calculate timeout
    │                    ↓
   NO                Wait (with timeout)
    ↓                    ↓
setImmediate? ──YES──> Move to Check phase
    │                    ↓
   NO                    │
    ↓                    ↓
Set timeout & wait    Process events
    ↓                    ↓
Wait for events <─────────┘
    ↓
Events arrive
    ↓
Execute callbacks
    ↓
END POLL → Next phase
```

#### Poll Phase Deep Dive

```javascript
const fs = require('fs');

console.log('Before I/O');

fs.readFile('file.txt', () => {
  console.log('I/O 1 complete');
});

fs.readFile('file2.txt', () => {
  console.log('I/O 2 complete');
});

// What happens in Poll phase:
// 
// 1. Event loop enters Poll phase
// 2. Checks file descriptors: Both files being read
// 3. Uses system call (epoll/kqueue) to wait
// 4. Blocks here until:
//    - Files are ready (unblocked)
//    - Timer threshold reached (move to Check)
//    - setImmediate callbacks scheduled
//
// 5. When files ready:
//    - libuv marks file descriptors as ready
//    - I/O callbacks added to queue
//    - Callbacks execute
//
// 6. Continue poll until no more I/O pending
```

**Poll Phase Timeout Calculation:**

```javascript
// How libuv calculates poll timeout
function calculatePollTimeout() {
  const now = Date.now();
  
  // Check if timers are scheduled
  const nextTimer = peekNextTimer();
  
  if (nextTimer) {
    const timeUntilTimer = nextTimer.expirationTime - now;
    
    // Don't wait longer than next timer
    return timeUntilTimer;
  }
  
  // No timers: wait indefinitely (or until I/O ready)
  if (hasPendingIO()) {
    return -1; // Wait indefinitely
  }
  
  // No I/O, no timers: exit poll immediately
  return 0;
}
```

### Phase 5: Check - setImmediate Details

**Why setImmediate Exists:**

```javascript
// Problem: We want to execute code AFTER current I/O callbacks
// but BEFORE waiting for more I/O

fs.readFile('file.txt', () => {
  console.log('File read');
  
  setTimeout(() => console.log('Timer'), 0);
  setImmediate(() => console.log('Immediate'));
});

// Output: (in I/O callback context)
// File read
// Immediate  ← Executes first (Check phase)
// Timer      ← Executes second (next Timers phase)
```

**setImmediate Use Cases:**

```javascript
// Use Case 1: After I/O, before more I/O
const fs = require('fs');

fs.readFile('config.json', () => {
  // File read complete, now process it
  const config = JSON.parse(data);
  
  // Schedule next I/O operation
  setImmediate(() => {
    fs.readFile('data.json', () => {
      // This runs after config is processed
    });
  });
});

// Use Case 2: Breaking up long chains
function processLargeArray(items) {
  let i = 0;
  
  function processBatch() {
    for (let j = 0; j < 100 && i < items.length; j++, i++) {
      processItem(items[i]);
    }
    
    if (i < items.length) {
      setImmediate(processBatch); // Yield to event loop
    }
  }
  
  processBatch();
}

// Use Case 3: Execution order control
console.log('1');
setImmediate(() => console.log('3'));
console.log('2');

// Guaranteed output: 1, 2, 3
```

### Phase 6: Close - Cleanup Operations

**Close Callbacks Explained:**

```javascript
const http = require('http');

const server = http.createServer((req, res) => {
  res.end('Hello');
});

server.on('close', () => {
  console.log('Server is closing');
  // Cleanup resources
});

// When server.close() is called:
// 1. Stop accepting new connections
// 2. Close existing connections
// 3. Emit 'close' event
// 4. Callback executes in Close phase
server.close();

// What happens:
// - All sockets are closed
// - File descriptors are released
// - Memory is freed
// - Callback runs in Close phase
```

## Understanding Callback Queues - Deep Dive

### Multiple Queue Types

**Analogy: Different Security Checkpoints at an Airport**

```
┌────────────────────────────────────────┐
│  VIP LANE (nextTick)                   │  ← Highest Priority
│  Processes immediately                  │     Skips all lines
├────────────────────────────────────────┤
│  EXPRESS LANE (microtasks)             │  ← High Priority  
│  Promises, queueMicrotask              │     Second in line
├────────────────────────────────────────┤
│  REGULAR LANE (macrotasks)             │  ← Normal Priority
│  setTimeout, setInterval, I/O callbacks│     Normal wait
└────────────────────────────────────────┘
```

### Internal Queue Implementation

```javascript
// Simplified queue implementation
class MicrotaskQueue {
  constructor() {
    this.queue = [];
  }
  
  enqueue(callback) {
    this.queue.push(callback);
  }
  
  drain() {
    // Execute all microtasks
    while (this.queue.length > 0) {
      const callback = this.queue.shift();
      try {
        callback();
      } catch (error) {
        // Handle error
      }
    }
  }
}

// Usage in event loop:
// After call stack empty:
microtaskQueue.drain();
macrotaskQueue.drain();
```

### Priority Resolution Algorithm

```javascript
// Event loop priority algorithm
function runEventLoop() {
  while (hasEvents()) {
    // 1. Execute all synchronous code
    
    // 2. Process nextTick queue (until empty)
    while (nextTickQueue.length > 0) {
      const callback = nextTickQueue.shift();
      callback();
    }
    
    // 3. Process all microtasks
    while (microtaskQueue.length > 0) {
      const callback = microtaskQueue.shift();
      callback();
    }
    
    // 4. Process ONE macrotask
    const macrotask = macrotaskQueue.shift();
    if (macrotask) {
      macrotask();
    }
    
    // 5. Check nextTick queue again (may have been populated)
    // 6. Repeat
  }
}
```

## Blocking vs Non-Blocking - Complete Analysis

### What Actually Blocks

**Blocking Operations:**

```javascript
// 1. Synchronous I/O
const data = fs.readFileSync('large-file.txt'); // BLOCKS

// 2. CPU-intensive computation
function fibonacci(n) {
  if (n < 2) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}
const result = fibonacci(50); // BLOCKS

// 3. Infinite loops
while (true) {
  // BLOCKS
}

// 4. Synchronous crypto operations
const hash = crypto.createHash('sha256')
  .update(largeData)
  .digest('hex'); // BLOCKS if data is large
```

**Non-Blocking Operations:**

```javascript
// 1. Asynchronous I/O
fs.readFile('file.txt', callback); // NON-BLOCKING

// 2. Timers
setTimeout(callback, 1000); // NON-BLOCKING

// 3. Network operations
http.get('url', callback); // NON-BLOCKING

// 4. Event emitters
eventEmitter.on('data', callback); // NON-BLOCKING
```

### Blocking Example - The Problem

```javascript
const http = require('http');

// Bad: Blocking computation
function badHandler(req, res) {
  console.log('Request received');
  
  // This blocks ALL requests
  let sum = 0;
  for (let i = 0; i < 10000000000; i++) {
    sum += i;
  }
  
  res.end(`Result: ${sum}`);
}

http.createServer(badHandler).listen(3000);

// Timeline:
// 0ms: Request 1 arrives → Blocked (computing)
// 50ms: Request 2 arrives → Waiting (can't process)
// 100ms: Request 3 arrives → Waiting
// 5000ms: Request 1 completes → Now process Request 2
// 10000ms: Request 2 completes → Now process Request 3
//
// Total time for 3 requests: 15000ms
// Each request waits for previous to complete!
```

### Non-Blocking Example - The Solution

```javascript
const http = require('http');

// Good: Non-blocking I/O
function goodHandler(req, res) {
  console.log('Request received');
  
  // Returns immediately
  res.end('Response sent');
}

http.createServer(goodHandler).listen(3000);

// Timeline:
// 0ms: Request 1 → Processed immediately
// 50ms: Request 2 → Processed immediately
// 100ms: Request 3 → Processed immediately
//
// Total time for 3 requests: 100ms
// All requests processed concurrently!
```

### Measuring Blocking Impact

```javascript
// Tool to measure event loop blocking
class EventLoopMonitor {
  constructor() {
    this.lastCheck = Date.now();
    this.maxLag = 0;
    this.totalLag = 0;
    this.checkCount = 0;
  }
  
  start() {
    setInterval(() => {
      const now = Date.now();
      const lag = now - this.lastCheck;
      
      if (lag > this.maxLag) {
        this.maxLag = lag;
      }
      
      this.totalLag += lag;
      this.checkCount++;
      
      console.log(`Event loop lag: ${lag}ms (max: ${this.maxLag}ms)`);
      
      this.lastCheck = now;
    }, 1000);
  }
  
  getStats() {
    return {
      maxLag: this.maxLag,
      avgLag: this.totalLag / this.checkCount
    };
  }
}

// Usage
const monitor = new EventLoopMonitor();
monitor.start();

// Block event loop to test
setTimeout(() => {
  const start = Date.now();
  while (Date.now() - start < 5000) {
    // Block for 5 seconds
  }
}, 2000);
```

## setTimeout, setImmediate, process.nextTick - Complete Comparison

### Execution Contexts

```javascript
// Context 1: Top-level code (script execution)
console.log('1');
setTimeout(() => console.log('2'), 0);
setImmediate(() => console.log('3'));
process.nextTick(() => console.log('4'));

// Output may vary:
// 1
// 4 (nextTick always first if at top level)
// 2 or 3 (timers are checked before setImmediate at top level)

// Context 2: Inside I/O callback
fs.readFile('file.txt', () => {
  console.log('1');
  setTimeout(() => console.log('2'), 0);
  setImmediate(() => console.log('3'));
  process.nextTick(() => console.log('4'));
  
  // Guaranteed output:
  // 1
  // 4 (nextTick first)
  // 3 (setImmediate after Poll phase)
  // 2 (setTimeout in next Timers phase)
});

// Context 3: Inside setImmediate
setImmediate(() => {
  console.log('1');
  setTimeout(() => console.log('2'), 0);
  setImmediate(() => console.log('3'));
  
  // Output:
  // 1
  // 3 (nested setImmediate in same Check phase)
  // 2 (next iteration)
});
```

### Timing Guarantees

```javascript
// setTimeout timing is NOT guaranteed
const start = Date.now();

setTimeout(() => {
  const elapsed = Date.now() - start;
  console.log(`setTimeout: Requested 0ms, Got ${elapsed}ms`);
}, 0);

// setImmediate timing is MORE predictable
const start2 = Date.now();

fs.readFile(__filename, () => {
  const elapsed = Date.now() - start2;
  setImmediate(() => {
    // Runs in Check phase of SAME event loop iteration
    console.log('setImmediate in I/O callback');
  });
});

// process.nextTick is INSTANT
const start3 = Date.now();

process.nextTick(() => {
  const elapsed = Date.now() - start3;
  console.log(`nextTick: ${elapsed}ms (usually 0)`);
});
```

### Choosing the Right One

```javascript
// Use setTimeout when:
// 1. You need a specific delay
setTimeout(() => {
  console.log('This runs in 1 second');
}, 1000);

// 2. You want to delay execution
const data = 'some data';
setTimeout(() => {
  console.log(data); // Closure captures data
}, 100);

// Use setImmediate when:
// 1. You need to run AFTER current operations
fs.readFile('file.txt', () => {
  // File read complete
  setImmediate(() => {
    // This runs AFTER file read but BEFORE next event loop cycle
    console.log('Processing complete');
  });
});

// 2. You want to yield to I/O
function process(items) {
  let i = 0;
  
  function next() {
    while (i < 100 && i < items.length) {
      processItem(items[i++]);
    }
    
    if (i < items.length) {
      setImmediate(next); // Allow I/O to process
    }
  }
  
  next();
}

// Use process.nextTick when:
// 1. You need the fastest execution
process.nextTick(() => {
  console.log('Highest priority!');
});

// 2. You need to ensure async behavior
function apiCall(callback) {
  // Make callback async even if operation is sync
  const result = someOperation();
  process.nextTick(() => callback(result));
}
```

## Advanced Event Loop Scenarios

### Scenario 1: Event Loop Starvation

```javascript
// Problem: Starving the event loop
function starve() {
  console.log('Processing...');
  process.nextTick(starve); // Infinite recursion!
}

starve();

// Result: Event loop never continues
// setImmediate/setTimeout never execute
// I/O callbacks never run

// Solution: Use setImmediate instead
function correct() {
  console.log('Processing...');
  setImmediate(correct); // Yields to event loop
}
```

### Scenario 2: Multiple Async Operations

```javascript
const fs = require('fs');
const http = require('http');

console.log('Start');

// Multiple async operations
fs.readFile('a.txt', () => console.log('A'));
fs.readFile('b.txt', () => console.log('B'));

http.get('http://example.com', () => console.log('C'));

setTimeout(() => console.log('D'), 0);
setImmediate(() => console.log('E'));

Promise.resolve().then(() => console.log('F'));

console.log('End');

// Execution order:
// Start, End (synchronous)
// F (microtask)
// E (setImmediate if in I/O context)
// D (setTimeout in timers)
// A, B, C (I/O callbacks as they complete)
```

### Scenario 3: Recursive Async

```javascript
// Recursive with setImmediate
function processData(data, callback) {
  if (data.length === 0) {
    return callback([]);
  }
  
  const item = data[0];
  const rest = data.slice(1);
  
  // Process item
  processItem(item, (result) => {
    // Process rest of data
    setImmediate(() => {
      processData(rest, (restResults) => {
        callback([result, ...restResults]);
      });
    });
  });
}

// This prevents stack overflow
// Each recursive call yields to event loop
```

## Performance Optimization Techniques

### Technique 1: Batch Processing with setImmediate

```javascript
// Process large dataset without blocking
function processLargeDataset(items, callback) {
  let index = 0;
  const batchSize = 100;
  const results = [];
  
  function processBatch() {
    const end = Math.min(index + batchSize, items.length);
    
    // Process batch
    for (let i = index; i < end; i++) {
      results.push(processItem(items[i]));
    }
    
    index = end;
    
    if (index < items.length) {
      setImmediate(processBatch); // Yield to event loop
    } else {
      callback(results);
    }
  }
  
  processBatch();
}

// Usage
processLargeDataset(Array.from({length: 10000}, (_, i) => i), (results) => {
  console.log(`Processed ${results.length} items`);
});
```

### Technique 2: Throttling with setTimeout

```javascript
// Throttle function calls
function throttle(func, delay) {
  let timeoutId;
  let lastExecTime = 0;
  
  return function(...args) {
    const currentTime = Date.now();
    
    if (currentTime - lastExecTime > delay) {
      func.apply(this, args);
      lastExecTime = currentTime;
    } else {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        func.apply(this, args);
        lastExecTime = Date.now();
      }, delay - (currentTime - lastExecTime));
    }
  };
}

// Usage
const handleScroll = throttle(() => {
  console.log('Scrolling...');
}, 100);

// Call handleScroll rapidly
for (let i = 0; i < 100; i++) {
  handleScroll();
  // Only ~10 calls will actually execute
}
```

### Technique 3: Debouncing

```javascript
// Debounce function
function debounce(func, delay) {
  let timeoutId;
  
  return function(...args) {
    clearTimeout(timeoutId);
    
    timeoutId = setTimeout(() => {
      func.apply(this, args);
    }, delay);
  };
}

// Usage: Search input
const searchInput = debounce((query) => {
  console.log(`Searching for: ${query}`);
}, 300);

// User types: "hello"
// keypress 'h' → searchInput('h') → starts timer
// keypress 'e' → searchInput('he') → clears timer, starts new
// keypress 'l' → searchInput('hel') → clears timer, starts new
// ... continues until 300ms of no input
// Then finally executes: searchInput('hello')
```

### Technique 4: Request Batching

```javascript
// Batch multiple requests together
class RequestBatcher {
  constructor(batchSize, delay) {
    this.batch = [];
    this.batchSize = batchSize;
    this.delay = delay;
    this.timeout = null;
  }
  
  add(request) {
    this.batch.push(request);
    
    if (this.batch.length >= this.batchSize) {
      this.flush();
    } else {
      this.scheduleFlush();
    }
  }
  
  scheduleFlush() {
    if (this.timeout) {
      clearTimeout(this.timeout);
    }
    
    this.timeout = setTimeout(() => {
      this.flush();
    }, this.delay);
  }
  
  flush() {
    if (this.batch.length === 0) return;
    
    const batch = this.batch;
    this.batch = [];
    clearTimeout(this.timeout);
    
    // Process batch
    this.processBatch(batch);
  }
  
  processBatch(batch) {
    console.log(`Processing batch of ${batch.length} requests`);
    // Actual processing logic here
  }
}

// Usage
const batcher = new RequestBatcher(10, 1000);

for (let i = 0; i < 25; i++) {
  batcher.add(`request-${i}`);
}

// Batches will be:
// Batch 1: requests 0-9 (when 10 reached)
// Batch 2: requests 10-19 (when 20 reached)
// Batch 3: requests 20-24 (after 1s delay)
```

## Debugging Event Loop Issues

### Tool 1: Event Loop Monitor

```javascript
class EventLoopMonitor {
  constructor() {
    this.intervals = new Set();
    this.events = [];
    this.startTime = Date.now();
  }
  
  monitor() {
    let lastCheck = Date.now();
    
    setInterval(() => {
      const now = Date.now();
      const lag = now - lastCheck;
      
      if (lag > 10) { // Log if lag > 10ms
        this.events.push({
          timestamp: now,
          lag: lag,
          memory: process.memoryUsage()
        });
      }
      
      lastCheck = now;
    }, 100);
  }
  
  getReport() {
    const avgLag = this.events.reduce((sum, e) => sum + e.lag, 0) / this.events.length;
    const maxLag = Math.max(...this.events.map(e => e.lag));
    
    return {
      totalEvents: this.events.length,
      avgLag: avgLag.toFixed(2) + 'ms',
      maxLag: maxLag + 'ms',
      events: this.events.slice(-10) // Last 10 events
    };
  }
}

// Usage
const monitor = new EventLoopMonitor();
monitor.monitor();

// Simulate blocking
setTimeout(() => {
  const start = Date.now();
  while (Date.now() - start < 100) {
    // Block for 100ms
  }
}, 2000);

// Check report after 5 seconds
setTimeout(() => {
  console.log(monitor.getReport());
}, 5000);
```

### Tool 2: Call Stack Visualizer

```javascript
// Visualize call stack depth
const originalConsole = console.log;

console.log = function(...args) {
  const stack = new Error().stack.split('\n');
  const depth = stack.length - 2; // Minus Error line and console.log line
  
  const indent = '  '.repeat(Math.min(depth, 10));
  originalConsole(indent + args.join(' '));
};

// Test
function level1() {
  console.log('Level 1');
  level2();
}

function level2() {
  console.log('Level 2');
  level3();
}

function level3() {
  console.log('Level 3');
}

level1();
```

### Tool 3: Async Operation Tracker

```javascript
class AsyncTracker {
  constructor() {
    this.activeOperations = new Map();
    this.completedOperations = [];
  }
  
  start(operation) {
    const id = this.generateId();
    const startTime = Date.now();
    
    this.activeOperations.set(id, {
      type: operation.type,
      details: operation.details,
      startTime: startTime
    });
    
    return id;
  }
  
  end(id) {
    const operation = this.activeOperations.get(id);
    if (!operation) return;
    
    const duration = Date.now() - operation.startTime;
    this.activeOperations.delete(id);
    
    this.completedOperations.push({
      ...operation,
      duration: duration
    });
  }
  
  getActive() {
    return Array.from(this.activeOperations.values());
  }
  
  getReport() {
    const avgDuration = this.completedOperations
      .reduce((sum, op) => sum + op.duration, 0) / this.completedOperations.length;
    
    return {
      active: this.activeOperations.size,
      completed: this.completedOperations.length,
      avgDuration: avgDuration.toFixed(2) + 'ms',
      recent: this.completedOperations.slice(-10)
    };
  }
  
  generateId() {
    return Math.random().toString(36).substr(2, 9);
  }
}

// Usage
const tracker = new AsyncTracker();

setInterval(() => {
  console.log(tracker.getReport());
}, 1000);

// Track operations
fs.readFile('file.txt', () => {
  const id = tracker.start({ type: 'readFile', details: 'file.txt' });
  
  setTimeout(() => {
    tracker.end(id);
  }, 100);
});
```

## Common Pitfalls and How to Avoid Them

### Pitfall 1: Assuming setTimeout(0) Runs Immediately

```javascript
// WRONG assumption
let count = 0;
setTimeout(() => console.log(count), 0);
count = 1;

// You might expect: 0
// Actual output: 1 (or could be 0 depending on execution)

// The issue: setTimeout(0) doesn't run immediately
// It queues the callback, then count is updated
// Then callback runs

// CORRECT approach
let count = 0;
process.nextTick(() => console.log(count));
count = 1;

// Output: 0 (nextTick runs before next statement)
```

### Pitfall 2: Blocking in Async Callbacks

```javascript
// WRONG: Blocking operation in callback
fs.readFile('file.txt', () => {
  // This blocks the event loop
  let sum = 0;
  for (let i = 0; i < 10000000000; i++) {
    sum += i;
  }
  console.log('Done');
});

// CORRECT: Yield to event loop
fs.readFile('file.txt', () => {
  let sum = 0;
  let i = 0;
  
  function compute() {
    while (i < 10000000000 && i % 1000 !== 0) {
      sum += i++;
    }
    
    if (i < 10000000000) {
      setImmediate(compute);
    } else {
      console.log('Done');
    }
  }
  
  compute();
});
```

### Pitfall 3: Uncontrolled Recursion

```javascript
// WRONG: Infinite nextTick recursion
function bad() {
  console.log('Running');
  process.nextTick(bad);
}
bad();
// Blocks event loop completely

// CORRECT: Controlled recursion
let count = 0;
function good() {
  count++;
  console.log('Running', count);
  
  if (count < 100) {
    process.nextTick(good);
  }
}
good();

// BETTER: Use setImmediate
function better() {
  console.log('Running');
  setImmediate(better); // Yields to event loop
}
```

### Pitfall 4: Race Conditions

```javascript
// WRONG: Race condition
let data = null;

fs.readFile('file1.txt', () => {
  data = 'file1';
  processData();
});

fs.readFile('file2.txt', () => {
  data = 'file2';
  processData();
});

function processData() {
  console.log(data); // Which data? Unpredictable!
}

// CORRECT: Use Promise.all
async function correct() {
  const [file1, file2] = await Promise.all([
    fs.promises.readFile('file1.txt'),
    fs.promises.readFile('file2.txt')
  ]);
  
  processData(file1, file2);
}
```

## Performance Metrics to Monitor

### Metric 1: Event Loop Latency

```javascript
// Measure how long between event loop iterations
let lastTime = process.hrtime.bigint();

setImmediate(function measure() {
  const currentTime = process.hrtime.bigint();
  const diff = Number(currentTime - lastTime) / 1000000; // Convert to ms
  
  if (diff > 100) {
    console.warn(`Event loop lag detected: ${diff.toFixed(2)}ms`);
  }
  
  lastTime = currentTime;
  setImmediate(measure);
});
```

### Metric 2: Memory Growth

```javascript
// Monitor memory usage
const memoryMonitor = {
  intervals: new Map(),
  
  start(key) {
    this.intervals.set(key, process.memoryUsage().heapUsed);
  },
  
  check(key) {
    const current = process.memoryUsage().heapUsed;
    const previous = this.intervals.get(key);
    const growth = current - previous;
    
    if (growth > 1024 * 1024) { // > 1MB
      console.warn(`Memory growth detected: ${(growth / 1024 / 1024).toFixed(2)}MB`);
    }
    
    this.intervals.set(key, current);
  }
};

memoryMonitor.start('baseline');

setInterval(() => {
  memoryMonitor.check('baseline');
}, 1000);
```

### Metric 3: Callback Queue Length

```javascript
// Monitor callback queue (approximation)
class CallbackQueueMonitor {
  constructor() {
    this.callbackCount = 0;
    this.maxCallbacks = 0;
  }
  
  wrap(setTimeoutOriginal) {
    const self = this;
    
    return function(callback, delay) {
      self.callbackCount++;
      self.maxCallbacks = Math.max(self.maxCallbacks, self.callbackCount);
      
      return setTimeoutOriginal(function(...args) {
        self.callbackCount--;
        callback(...args);
      }, delay);
    };
  }
  
  getStats() {
    return {
      current: this.callbackCount,
      max: this.maxCallbacks
    };
  }
}

const monitor = new CallbackQueueMonitor();
global.setTimeout = monitor.wrap(setTimeout);

// Use setTimeout
setTimeout(() => console.log('1'), 0);
setTimeout(() => console.log('2'), 0);
setTimeout(() => console.log('3'), 0);

setTimeout(() => {
  console.log(monitor.getStats());
}, 100);
```

## Best Practices - Complete Guide

### Practice 1: Async by Default

```javascript
// GOOD: Always use async I/O
function readConfig() {
  return new Promise((resolve, reject) => {
    fs.readFile('config.json', (err, data) => {
      if (err) reject(err);
      else resolve(JSON.parse(data));
    });
  });
}

// BAD: Blocking I/O (only use for bootstrapping)
function readConfigSync() {
  const data = fs.readFileSync('config.json');
  return JSON.parse(data);
}
```

### Practice 2: Error Handling in Callbacks

```javascript
// GOOD: Always handle errors
fs.readFile('file.txt', (err, data) => {
  if (err) {
    console.error('Error:', err);
    return;
  }
  
  try {
    processData(data);
  } catch (error) {
    console.error('Processing error:', error);
  }
});

// BAD: No error handling
fs.readFile('file.txt', (data) => {
  processData(data); // Crash if file doesn't exist
});
```

### Practice 3: Avoid Callback Hell

```javascript
// BAD: Callback hell
fs.readFile('a.txt', (err, data1) => {
  fs.readFile('b.txt', (err, data2) => {
    fs.writeFile('c.txt', data1 + data2, (err) => {
      fs.readFile('c.txt', (err, data) => {
        console.log(data);
      });
    });
  });
});

// GOOD: Named functions
function readA(callback) {
  fs.readFile('a.txt', callback);
}

function readB(callback) {
  fs.readFile('b.txt', callback);
}

function writeC(data, callback) {
  fs.writeFile('c.txt', data, callback);
}

function readC(callback) {
  fs.readFile('c.txt', callback);
}

function processFiles(callback) {
  readA((err, dataA) => {
    if (err) return callback(err);
    
    readB((err, dataB) => {
      if (err) return callback(err);
      
      writeC(dataA + dataB, (err) => {
        if (err) return callback(err);
        
        readC(callback);
      });
    });
  });
}

// BETTER: Use Promises
async function processFiles() {
  const dataA = await fs.promises.readFile('a.txt');
  const dataB = await fs.promises.readFile('b.txt');
  await fs.promises.writeFile('c.txt', dataA + dataB);
  const dataC = await fs.promises.readFile('c.txt');
  return dataC;
}
```

### Practice 4: Timeout Long-Running Operations

```javascript
// Wrap operations with timeout
function withTimeout(operation, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Operation timeout'));
    }, timeoutMs);
    
    operation()
      .then((result) => {
        clearTimeout(timeout);
        resolve(result);
      })
      .catch((error) => {
        clearTimeout(timeout);
        reject(error);
      });
  });
}

// Usage
withTimeout(() => fs.promises.readFile('large-file.txt'), 5000)
  .then(data => console.log('Success'))
  .catch(err => console.error('Timeout or error:', err));
```

### Practice 5: Resource Cleanup

```javascript
// Always clean up resources
class DatabaseConnection {
  constructor() {
    this.connection = null;
  }
  
  async connect() {
    this.connection = await connectToDatabase();
  }
  
  async disconnect() {
    if (this.connection) {
      await this.connection.close();
      this.connection = null;
    }
  }
}

// Cleanup on exit
process.on('SIGINT', async () => {
  console.log('Shutting down...');
  await db.disconnect();
  process.exit(0);
});
```

## Key Takeaways - Summary

1. **Event Loop has 6 phases: Timers → Pending → Idle → Poll → Check → Close**
2. **Execution Order: Sync → process.nextTick → Microtasks → Macrotasks**
3. **Poll phase is where I/O operations complete**
4. **Never block the event loop with heavy computation**
5. **setTimeout runs in Timers phase, setImmediate in Check phase**
6. **Use setImmediate to yield to event loop in long-running operations**
7. **process.nextTick has highest priority but can starve the event loop**
8. **Monitor event loop lag to detect performance issues**
9. **Always handle errors in callbacks**
10. **Use async/await for cleaner async code**

Understanding the event loop deeply is crucial for writing efficient, responsive Node.js applications!

**Next Day Preview**: We'll explore Modules & CommonJS - how to organize and share code efficiently!
