# Event Loop Internals - Advanced Deep Dive
## Supplementary Material for Day 2

This document provides extremely in-depth coverage of event loop internals that complements the main event-loop.md notes.

## Understanding libuv Architecture

### What is libuv?

**libuv** is a multi-platform C library that provides:
- Event loop implementation
- Asynchronous I/O operations
- Thread pool management
- Network operations
- File system operations

**Why libuv?**
- JavaScript can't do system-level I/O directly
- V8 (JavaScript engine) only handles JavaScript
- Need a bridge between JavaScript and OS

### libuv Core Components

```
┌────────────────────────────────────────┐
│            libuv ARCHITECTURE          │
├────────────────────────────────────────┤
│                                        │
│  ┌──────────────────────────────────┐  │
│  │     EVENT LOOP                   │  │
│  │  • 6-phase cycle                 │  │
│  │  • Event queuing                 │  │
│  │  • Phase management              │  │
│  └──────────────────────────────────┘  │
│                                        │
│  ┌──────────────────────────────────┐  │
│  │     HANDLE & REQUEST             │  │
│  │  • I/O handles                   │  │
│  │  • Request objects               │  │
│  │  • Lifecycle management          │  │
│  └──────────────────────────────────┘  │
│                                        │
│  ┌──────────────────────────────────┐  │
│  │     THREAD POOL                  │  │
│  │  • Worker threads                │  │
│  │  • Queue management              │  │
│  │  • Job scheduling                │  │
│  └──────────────────────────────────┘  │
│                                        │
│  ┌──────────────────────────────────┐  │
│  │     ASYNC I/O (Platform)         │  │
│  │  • epoll (Linux)                 │  │
│  │  • kqueue (macOS/BSD)            │  │
│  │  • IOCP (Windows)                │  │
│  └──────────────────────────────────┘  │
│                                        │
└────────────────────────────────────────┘
```

## Handles and Requests - Core Concepts

### What are Handles?

**Handles** represent long-lived objects that can perform operations.

```cpp
// libuv handle types
- uv_tcp_t     // TCP socket
- uv_udp_t     // UDP socket
- uv_pipe_t    // Named pipe
- uv_timer_t   // Timer
- uv_poll_t    // File descriptor polling
- uv_idle_t    // Idle handle
- uv_prepare_t // Prepare handle
- uv_check_t   // Check handle
- uv_async_t   // Async handle
```

**Handle Lifecycle:**
```cpp
// 1. Initialization
uv_tcp_t* client = malloc(sizeof(uv_tcp_t));
uv_tcp_init(loop, client);

// 2. Use for operations
uv_tcp_connect(...);

// 3. Close and cleanup
uv_close((uv_handle_t*)client, callback);
```

### What are Requests?

**Requests** represent short-lived operations.

```cpp
// libuv request types
- uv_write_t    // Write operation
- uv_connect_t  // Connect operation
- uv_shutdown_t // Shutdown operation
- uv_getaddrinfo_t // DNS lookup
```

**Request Lifecycle:**
```cpp
// 1. Allocation
uv_write_t* write_req = malloc(sizeof(uv_write_t));

// 2. Submit for processing
uv_write(write_req, ...);

// 3. Completion callback
// Request is automatically freed after callback
```

## Thread Pool Deep Dive

### Why Does Node.js Need a Thread Pool?

**Answer:** JavaScript is single-threaded, but the OS requires threads for some operations.

**Which operations use the thread pool?**

1. **DNS operations** (`dns.lookup`)
2. **File system operations** (excluding file watchers)
3. **crypto operations** (pbkdf2, randomBytes, etc.)
4. **Zlib compression** (deflate, gzip, etc.)

**Which operations DON'T use the thread pool?**

1. **Network I/O** (TCP, UDP sockets)
2. **File watchers** (fs.watch)
3. **Timer callbacks** (setTimeout, setInterval)
4. **Process.nextTick**

### Thread Pool Configuration

```javascript
// Default: 4 threads
// Can be configured via environment variable

// Check current pool size
process.env.UV_THREADPOOL_SIZE;

// Change pool size (must be before any thread pool operation)
process.env.UV_THREADPOOL_SIZE = '8';
// or
process.env.UV_THREADPOOL_SIZE = '16';
```

**When to increase thread pool size:**

```javascript
// Scenario 1: Many concurrent file operations
const fs = require('fs');

// Opening 100 files simultaneously
// If thread pool is 4, only 4 will process at once
// Increase to 8 or 16 for better throughput

for (let i = 0; i < 100; i++) {
  fs.readFile(`file-${i}.txt`, () => {
    console.log(`File ${i} read`);
  });
}

// Scenario 2: Heavy crypto operations
const crypto = require('crypto');

// Multiple pbkdf2 operations
// Each uses a thread pool thread
for (let i = 0; i < 20; i++) {
  crypto.pbkdf2('password', 'salt', 100000, 64, 'sha512', () => {
    console.log(`Hash ${i} complete`);
  });
}
```

## Event Loop Phase Details

### Phase 1: Timers - Internal Mechanism

**How timers are implemented:**

```cpp
// libuv uses a min-heap for timers
// This allows O(log n) insertion and O(1) for finding minimum

struct uv_timer_s {
  uv_handle_t handle;
  uv_timer_cb cb;
  int64_t timeout;        // Requested timeout
  int64_t repeat;         // Repeat interval
  uint64_t start_id;      // Loop start ID when timer started
};

// Timer comparison function
int uv__timer_cmp(const uv_timer_t* a, const uv_timer_t* b) {
  if (a->timeout < b->timeout) return -1;
  if (a->timeout > b->timeout) return 1;
  return 0;
}
```

**Timer execution flow:**

```javascript
// JavaScript
setTimeout(() => console.log('Done'), 1000);

// libuv internal flow:
// 1. Calculate expiration time
//    expiration = now + timeout
//
// 2. Insert into min-heap
//    heap_insert(timer);
//
// 3. In Timers phase:
//    while (heap not empty) {
//      timer = heap_peek();  // Get minimum
//      if (now >= timer.expiration) {
//        heap_extract_min();
//        timer.callback();
//      }
//    }
```

### Phase 2: Pending Callbacks

**When callbacks are deferred:**

```javascript
// Pending callbacks are used for:
// 1. I/O callbacks that throw errors
// 2. Callbacks that need to be deferred

// Example: Filesystem operation that fails
const fs = require('fs');

fs.readFile('non-existent.txt', (err, data) => {
  if (err) {
    // This error callback is deferred to Pending phase
    console.error('Error:', err);
  }
});

// The Pending phase prevents infinite recursion
// and ensures proper error handling
```

### Phase 4: Poll - The Most Complex

**Poll phase detailed flow:**

```cpp
// Pseudo-code of poll phase
int uv__io_poll(uv_loop_t* loop, int timeout) {
  // 1. Check all I/O watchers
  QLIST_FOREACH(&loop->watcher_queue, q) {
    uv__poll(loop, watcher);
  }
  
  // 2. Use platform-specific mechanism
  // Linux: epoll_wait()
  // macOS: kevent()
  // Windows: GetQueuedCompletionStatus()
  
  platform_poll(timeout);
  
  // 3. Process all returned events
  for each event in returned_events {
    handle_io_event(event);
  }
  
  // 4. Calculate how long to wait
  return calculate_timeout();
}

int calculate_timeout() {
  // Get next timer expiration
  int64_t timeout = timer->timeout - now;
  
  if (timeout < 0) timeout = 0;  // Timer expired, don't wait
  if (timeout > MAX_TIMEOUT) timeout = MAX_TIMEOUT;  // Cap timeout
  
  return timeout;
}
```

**Platform-specific I/O:**

**Linux (epoll):**
```c
// Create epoll instance
int epfd = epoll_create1(EPOLL_CLOEXEC);

// Add file descriptor
struct epoll_event ev;
ev.events = EPOLLIN | EPOLLET;  // Edge-triggered
ev.data.fd = fd;
epoll_ctl(epfd, EPOLL_CTL_ADD, fd, &ev);

// Wait for events
epoll_wait(epfd, events, MAX_EVENTS, timeout);
```

**macOS/BSD (kqueue):**
```c
// Create kqueue
int kq = kqueue();

// Set up event filter
struct kevent kev;
EV_SET(&kev, fd, EVFILT_READ, EV_ADD | EV_CLEAR, 0, 0, NULL);
kevent(kq, &kev, 1, NULL, 0, NULL);

// Wait for events
kevent(kq, NULL, 0, events, MAX_EVENTS, &timeout);
```

**Windows (IOCP):**
```c
// Get completion port handle
HANDLE iocp = CreateIoCompletionPort(INVALID_HANDLE_VALUE, NULL, 0, 0);

// Associate file handle
CreateIoCompletionPort(file_handle, iocp, completion_key, 0);

// Wait for completion
GetQueuedCompletionStatus(iocp, &bytes, &key, &overlapped, timeout);
```

## Callback Queue Implementation

### Microtask Queue vs Macrotask Queue

**Internally, libuv has different queues:**

```cpp
// libuv event loop structure
struct uv_loop_s {
  // Macrotask queues (one per phase)
  void* pending_queue[4];      // Pending callbacks
  void* idle_handles;          // Idle phase
  void* check_handles;         // Check phase
  void* prepare_handles;       // Prepare phase
  void* close_handles;         // Close phase
  
  // Timer heap (special data structure)
  uv_timer_t* timer_heap;
  
  // I/O watchers
  uv__io_t watcher_queue;
  uv__io_t watchers[2];        // Array of watchers
  
  // Time tracking
  uint64_t time;
  void* stop_flag;
};
```

**JavaScript's V8 also has queues:**

```javascript
// V8 Microtask Queue
class MicrotaskQueue {
  constructor() {
    this.queue = [];
  }
  
  enqueue(task) {
    this.queue.push(task);
  }
  
  drain() {
    while (this.queue.length > 0) {
      const task = this.queue.shift();
      task.run();
    }
  }
}

// When to drain:
// 1. After script execution completes
// 2. After Promise callbacks
// 3. Before event loop continues
```

## Event Loop Optimization

### Reducing Event Loop Lag

**Problem:** Long-running synchronous code blocks event loop

```javascript
// This blocks the event loop
function computeFibonacci(n) {
  if (n <= 1) return n;
  return computeFibonacci(n - 1) + computeFibonacci(n - 2);
}

// Blocks for several seconds
const result = computeFibonacci(40);
```

**Solution 1: Break into chunks**

```javascript
function computeFibonacciAsync(n, callback) {
  let result = 0;
  let a = 0, b = 1;
  let i = 2;
  
  function compute() {
    // Process 100 iterations
    const end = Math.min(i + 100, n);
    
    while (i < end) {
      result = a + b;
      a = b;
      b = result;
      i++;
    }
    
    if (i < n) {
      // Yield to event loop
      setImmediate(compute);
    } else {
      callback(result);
    }
  }
  
  compute();
}

computeFibonacciAsync(40, (result) => {
  console.log('Result:', result);
});
```

**Solution 2: Use Worker Threads**

```javascript
const { Worker, isMainThread, parentPort } = require('worker_threads');

if (isMainThread) {
  // Main thread
  const worker = new Worker(__filename);
  
  worker.on('message', (result) => {
    console.log('Result:', result);
  });
  
  // Doesn't block!
  console.log('Still responsive');
} else {
  // Worker thread
  function computeFibonacci(n) {
    if (n <= 1) return n;
    return computeFibonacci(n - 1) + computeFibonacci(n - 2);
  }
  
  const result = computeFibonacci(40);
  parentPort.postMessage(result);
}
```

### Profiling Event Loop Performance

**Tool: eventloop-util**

```javascript
const util = require('util');

// Measure event loop lag
class EventLoopProfiler {
  constructor() {
    this.results = [];
    this.startTime = null;
  }
  
  start() {
    this.startTime = process.hrtime.bigint();
    this.monitor();
  }
  
  monitor() {
    const checkStart = process.hrtime.bigint();
    
    setImmediate(() => {
      const checkEnd = process.hrtime.bigint();
      const lag = Number(checkEnd - checkStart) / 1000000; // Convert to ms
      
      if (lag > 1) { // Log if lag > 1ms
        this.results.push({
          timestamp: Date.now(),
          lag: lag.toFixed(2) + 'ms'
        });
      }
      
      this.monitor();
    });
  }
  
  getReport() {
    const avg = this.results.reduce((sum, r) => {
      return sum + parseFloat(r.lag);
    }, 0) / this.results.length;
    
    return {
      totalSamples: this.results.length,
      avgLag: avg.toFixed(2) + 'ms',
      recent: this.results.slice(-10)
    };
  }
}

// Usage
const profiler = new EventLoopProfiler();
profiler.start();

setTimeout(() => {
  console.log(profiler.getReport());
}, 5000);
```

## Advanced Patterns

### Pattern 1: Adaptive Batch Processing

```javascript
class AdaptiveBatchProcessor {
  constructor(batchSize = 100, initialDelay = 10) {
    this.batchSize = batchSize;
    this.delay = initialDelay;
    this.processing = false;
  }
  
  processItems(items, processFn, callback) {
    let index = 0;
    const startTime = Date.now();
    
    const processBatch = () => {
      if (this.processing) return; // Prevent concurrent batches
      
      this.processing = true;
      const batchStart = Date.now();
      
      // Process batch
      for (let i = 0; i < this.batchSize && index < items.length; i++) {
        processFn(items[index++]);
      }
      
      const batchTime = Date.now() - batchStart;
      
      // Adapt batch size based on processing time
      if (batchTime > 100) {
        this.batchSize = Math.max(10, this.batchSize - 10);
      } else if (batchTime < 10) {
        this.batchSize = Math.min(1000, this.batchSize + 50);
      }
      
      this.processing = false;
      
      if (index < items.length) {
        setImmediate(processBatch);
      } else {
        const totalTime = Date.now() - startTime;
        callback({
          totalItems: items.length,
          totalTime: totalTime + 'ms',
          finalBatchSize: this.batchSize
        });
      }
    };
    
    processBatch();
  }
}

// Usage
const processor = new AdaptiveBatchProcessor();

const items = Array.from({length: 10000}, (_, i) => i);

processor.processItems(items, (item) => {
  // Process each item
  Math.sqrt(item);
}, (stats) => {
  console.log('Processing complete:', stats);
});
```

### Pattern 2: Priority Queue

```javascript
class PriorityQueue {
  constructor() {
    this.heap = [];
  }
  
  enqueue(item, priority) {
    this.heap.push({ item, priority });
    this.bubbleUp(this.heap.length - 1);
  }
  
  dequeue() {
    if (this.heap.length === 0) return null;
    
    const min = this.heap[0];
    const end = this.heap.pop();
    
    if (this.heap.length > 0) {
      this.heap[0] = end;
      this.sinkDown(0);
    }
    
    return min.item;
  }
  
  bubbleUp(index) {
    const element = this.heap[index];
    
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      const parent = this.heap[parentIndex];
      
      if (element.priority >= parent.priority) break;
      
      this.heap[parentIndex] = element;
      this.heap[index] = parent;
      index = parentIndex;
    }
  }
  
  sinkDown(index) {
    const length = this.heap.length;
    const element = this.heap[index];
    
    while (true) {
      const leftChildIndex = 2 * index + 1;
      const rightChildIndex = 2 * index + 2;
      let swap = null;
      
      if (leftChildIndex < length) {
        const leftChild = this.heap[leftChildIndex];
        if (leftChild.priority < element.priority) {
          swap = leftChildIndex;
        }
      }
      
      if (rightChildIndex < length) {
        const rightChild = this.heap[rightChildIndex];
        if ((swap === null && rightChild.priority < element.priority) ||
            (swap !== null && rightChild.priority < this.heap[leftChildIndex].priority)) {
          swap = rightChildIndex;
        }
      }
      
      if (swap === null) break;
      
      this.heap[index] = this.heap[swap];
      this.heap[swap] = element;
      index = swap;
    }
  }
}

// Usage
const queue = new PriorityQueue();

queue.enqueue('Low priority', 10);
queue.enqueue('High priority', 1);
queue.enqueue('Medium priority', 5);

console.log(queue.dequeue()); // High priority
console.log(queue.dequeue()); // Medium priority
console.log(queue.dequeue()); // Low priority
```

## Resources for Further Learning

1. **libuv Documentation**: http://docs.libuv.org/
2. **Node.js Event Loop**: https://nodejs.org/en/docs/guides/event-loop-timers-and-nexttick/
3. **V8 Engine**: https://v8.dev/
4. **JavaScript Concurrency Model**: https://developer.mozilla.org/en-US/docs/Web/JavaScript/EventLoop

## Key Insights

1. **Event loop is implemented in libuv (C++)**, not in JavaScript
2. **V8 provides microtask queue**, libuv provides macrotask queues
3. **Thread pool is used only for CPU-intensive operations**, not I/O
4. **Poll phase is the most complex**, handling all I/O operations
5. **Platform-specific mechanisms** (epoll, kqueue, IOCP) are abstracted by libuv

Understanding these internals helps you write better Node.js code and debug performance issues!
