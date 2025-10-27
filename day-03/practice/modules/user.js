// User Module - Demonstrates class export
// File: day-03/practice/modules/user.js

class User {
  constructor(name, email) {
    this.id = this.generateId();
    this.name = name;
    this.email = email;
    this.createdAt = new Date();
  }
  
  generateId() {
    return Math.random().toString(36).substr(2, 9);
  }
  
  greet() {
    return `Hello, I'm ${this.name}`;
  }
  
  getInfo() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      createdAt: this.createdAt
    };
  }
}

module.exports = User;
