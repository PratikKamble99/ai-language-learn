const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up Redis and RabbitMQ infrastructure...\n');

// Check if Docker is available
function checkDocker() {
  try {
    execSync('docker --version', { stdio: 'ignore' });
    return true;
  } catch (error) {
    return false;
  }
}

// Check if services are running
function checkService(service, port) {
  try {
    const { execSync } = require('child_process');
    execSync(`nc -z localhost ${port}`, { stdio: 'ignore' });
    return true;
  } catch (error) {
    return false;
  }
}

// Setup with Docker
async function setupWithDocker() {
  console.log('🐳 Using Docker for infrastructure setup...');
  
  try {
    // Start services
    console.log('📦 Starting Redis and RabbitMQ containers...');
    execSync('docker-compose up -d redis rabbitmq', { stdio: 'inherit' });
    
    // Wait for services to be ready
    console.log('⏳ Waiting for services to be ready...');
    await new Promise(resolve => setTimeout(resolve, 10000));
    
    // Check if services are running
    const redisRunning = checkService('redis', 6379);
    const rabbitmqRunning = checkService('rabbitmq', 5672);
    
    console.log(`Redis: ${redisRunning ? '✅ Running' : '❌ Not running'}`);
    console.log(`RabbitMQ: ${rabbitmqRunning ? '✅ Running' : '❌ Not running'}`);
    
    if (redisRunning && rabbitmqRunning) {
      console.log('\n🎉 Infrastructure setup complete!');
      console.log('🔗 RabbitMQ Management UI: http://localhost:15672');
      console.log('   Username: admin, Password: password');
      return true;
    } else {
      console.log('\n⚠️  Some services failed to start. Check Docker logs.');
      return false;
    }
    
  } catch (error) {
    console.error('❌ Docker setup failed:', error.message);
    return false;
  }
}

// Setup with Homebrew (macOS)
async function setupWithHomebrew() {
  console.log('🍺 Using Homebrew for infrastructure setup...');
  
  try {
    // Check if Homebrew is available
    execSync('brew --version', { stdio: 'ignore' });
    
    console.log('📦 Installing Redis and RabbitMQ...');
    
    // Install Redis
    try {
      execSync('brew install redis', { stdio: 'inherit' });
      execSync('brew services start redis', { stdio: 'inherit' });
    } catch (error) {
      console.log('Redis might already be installed');
    }
    
    // Install RabbitMQ
    try {
      execSync('brew install rabbitmq', { stdio: 'inherit' });
      execSync('brew services start rabbitmq', { stdio: 'inherit' });
    } catch (error) {
      console.log('RabbitMQ might already be installed');
    }
    
    // Wait for services
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Check services
    const redisRunning = checkService('redis', 6379);
    const rabbitmqRunning = checkService('rabbitmq', 5672);
    
    console.log(`Redis: ${redisRunning ? '✅ Running' : '❌ Not running'}`);
    console.log(`RabbitMQ: ${rabbitmqRunning ? '✅ Running' : '❌ Not running'}`);
    
    if (redisRunning && rabbitmqRunning) {
      console.log('\n🎉 Infrastructure setup complete!');
      console.log('🔗 RabbitMQ Management UI: http://localhost:15672');
      return true;
    } else {
      console.log('\n⚠️  Some services failed to start.');
      return false;
    }
    
  } catch (error) {
    console.error('❌ Homebrew setup failed:', error.message);
    return false;
  }
}

// Manual setup instructions
function showManualInstructions() {
  console.log('\n📋 Manual Setup Instructions:');
  console.log('\n🔴 Redis:');
  console.log('   • Download: https://redis.io/download');
  console.log('   • Install and start Redis server on port 6379');
  console.log('   • Test: redis-cli ping (should return PONG)');
  
  console.log('\n🐰 RabbitMQ:');
  console.log('   • Download: https://www.rabbitmq.com/download.html');
  console.log('   • Install and start RabbitMQ server on port 5672');
  console.log('   • Enable management plugin: rabbitmq-plugins enable rabbitmq_management');
  console.log('   • Access UI: http://localhost:15672 (guest/guest)');
  
  console.log('\n⚙️  Environment Variables:');
  console.log('   Add to server/.env:');
  console.log('   REDIS_HOST=localhost');
  console.log('   REDIS_PORT=6379');
  console.log('   RABBITMQ_URL=amqp://localhost:5672');
}

// Test infrastructure
async function testInfrastructure() {
  console.log('\n🧪 Testing infrastructure...');
  
  const redisRunning = checkService('redis', 6379);
  const rabbitmqRunning = checkService('rabbitmq', 5672);
  
  console.log(`Redis (port 6379): ${redisRunning ? '✅ Available' : '❌ Not available'}`);
  console.log(`RabbitMQ (port 5672): ${rabbitmqRunning ? '✅ Available' : '❌ Not available'}`);
  
  if (redisRunning && rabbitmqRunning) {
    console.log('\n🎉 All services are running!');
    console.log('You can now start the server with: npm run dev');
    return true;
  } else {
    console.log('\n⚠️  Some services are not running.');
    return false;
  }
}

// Main setup function
async function main() {
  console.log('🔧 AI Language Tutor - Infrastructure Setup\n');
  
  // Check current status
  const redisRunning = checkService('redis', 6379);
  const rabbitmqRunning = checkService('rabbitmq', 5672);
  
  if (redisRunning && rabbitmqRunning) {
    console.log('✅ All services are already running!');
    console.log('🔗 RabbitMQ Management: http://localhost:15672');
    return;
  }
  
  console.log('Current status:');
  console.log(`Redis: ${redisRunning ? '✅ Running' : '❌ Not running'}`);
  console.log(`RabbitMQ: ${rabbitmqRunning ? '✅ Running' : '❌ Not running'}\n`);
  
  // Try Docker first
  if (checkDocker()) {
    const dockerSuccess = await setupWithDocker();
    if (dockerSuccess) return;
  }
  
  // Try Homebrew on macOS
  if (process.platform === 'darwin') {
    try {
      const homebrewSuccess = await setupWithHomebrew();
      if (homebrewSuccess) return;
    } catch (error) {
      console.log('Homebrew setup failed, showing manual instructions...');
    }
  }
  
  // Show manual instructions
  showManualInstructions();
  
  // Final test
  await new Promise(resolve => setTimeout(resolve, 2000));
  await testInfrastructure();
}

// Run setup
main().catch(error => {
  console.error('❌ Setup failed:', error);
  process.exit(1);
});