const { spawn } = require('child_process');
const path = require('path');

const isWindows = process.platform === 'win32';

console.log('🚀 Starting bot and web app...\n');

const nextProcess = spawn(
  isWindows ? 'npm.cmd' : 'npm',
  ['run', 'start'],
  {
    stdio: 'inherit',
    shell: true,
    cwd: process.cwd()
  }
);

const botProcess = spawn(
  isWindows ? 'npm.cmd' : 'npm',
  ['run', 'bot'],
  {
    stdio: 'inherit',
    shell: true,
    cwd: process.cwd()
  }
);

nextProcess.on('error', (err) => {
  console.error('❌ Next.js error:', err);
});

botProcess.on('error', (err) => {
  console.error('❌ Bot error:', err);
});

process.on('SIGINT', () => {
  console.log('\n⏹️ Stopping all processes...');
  nextProcess.kill('SIGINT');
  botProcess.kill('SIGINT');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n⏹️ Stopping all processes...');
  nextProcess.kill('SIGTERM');
  botProcess.kill('SIGTERM');
  process.exit(0);
});
