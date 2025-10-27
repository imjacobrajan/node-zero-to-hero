 // Practice: Blocking vs Non-Blocking I/O
// File: day-02/practice/non-blocking-io.js

const fs = require('fs');
const path = require('path');

console.log('\n=== Blocking vs Non-Blocking I/O ===\n');

// Exercise 1: Non-Blocking I/O
console.log('Exercise 1: Non-Blocking I/O');
console.log('Start');

// Create a test file for I/O operations
const testFile = path.join(__dirname, 'test-file.txt');
fs.writeFileSync(testFile, 'Hello from Node.js!');

// Non-blocking read
fs.readFile(testFile, 'utf8', (err, data) => {
  console.log('File content:', data);
  console.log('This runs after file is read');
});

console.log('This runs immediately - non-blocking!');
console.log('End');

// Clean up
setTimeout(() => {
  fs.unlink(testFile, () => {
    console.log('\nTest file cleaned up');
  });
}, 500);

// Exercise 2: Multiple I/O Operations
console.log('\nExercise 2: Multiple I/O Operations');
const files = ['file1.txt', 'file2.txt', 'file3.txt'];

files.forEach((file, index) => {
  const filePath = path.join(__dirname, file);
  fs.writeFileSync(filePath, `Content ${index + 1}`);
  
  fs.readFile(filePath, 'utf8', (err, data) => {
    console.log(`${file}: ${data}`);
  });
});

console.log('All reads started - processing concurrently');

// Clean up
setTimeout(() => {
  files.forEach(file => {
    fs.unlink(path.join(__dirname, file), () => {});
  });
}, 500);

// Exercise 3: I/O with Callbacks
console.log('\nExercise 3: I/O with Callbacks');
const outputFile = path.join(__dirname, 'output.txt');

fs.writeFile(outputFile, 'Initial content\n', (err) => {
  if (err) throw err;
  console.log('1. File written');
  
  fs.readFile(outputFile, 'utf8', (err, data) => {
    if (err) throw err;
    console.log('2. File read:', data);
    
    fs.appendFile(outputFile, 'Appended content\n', (err) => {
      if (err) throw err;
      console.log('3. Content appended');
      
      // Clean up
      fs.unlink(outputFile, () => {
        console.log('4. File deleted');
      });
    });
  });
});
