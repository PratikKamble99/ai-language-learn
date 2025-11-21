#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting AI Language Tutor Development Environment\n');

// Check if we're in the right directory
const packageJsonPath = path.join(__dirname, 'package.json');
try {
  const pkg = require(packageJsonPath);
  if (pkg.name !== 'ai-language-tutor') {
    console.error('❌ Please run this script from the project root directory');
    process.exit(1);
  }
} catch (error) {
  console.error('❌ package.json not found. Please run from project root.');
  process.exit(1);
}

console.log('📋 Pre-flight checks:');
console.log('✅ Project structure verified');

// Check if node_modules exist
const fs = require('fs');
if (!fs.existsSync('./client/node_modules') || !fs.existsSync('./server/node_modules')) {
  console.log('❌ Dependencies not installed');
  console.log('   Run: npm run install-all');
  process.exit(1);
}
console.log('✅ Dependencies installed');

// Check environment files
if (!fs.existsSync('./server/.env')) {
  console.log('❌ Server environment file missing');
  console.log('   Run: cp server/.env.example server/.env');
  process.exit(1);
}
console.log('✅ Environment files present');

console.log('\n🔧 Database Setup Required:');
console.log('   Option 1: docker-compose up -d postgres');
console.log('   Option 2: Install PostgreSQL locally');
console.log('   Option 3: Use cloud database (Supabase/Neon)');
console.log('   Then run: cd server && npm run db:push\n');

console.log('🌐 Starting servers...');
console.log('   Frontend: http://localhost:3000');
console.log('   Backend:  http://localhost:5000');
console.log('   Press Ctrl+C to stop\n');

// Start backend
const backend = spawn('npm', ['run', 'dev'], {
  cwd: './server',
  stdio: 'inherit',
  shell: true
});

// Start frontend
const frontend = spawn('npm', ['run', 'dev'], {
  cwd: './client',
  stdio: 'inherit',
  shell: true
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down servers...');
  backend.kill();
  frontend.kill();
  process.exit(0);
});

backend.on('exit', (code) => {
  if (code !== 0) {
    console.log(`❌ Backend exited with code ${code}`);
  }
});

frontend.on('exit', (code) => {
  if (code !== 0) {
    console.log(`❌ Frontend exited with code ${code}`);
  }
});