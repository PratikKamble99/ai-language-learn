const axios = require('axios');

// Test the lesson API endpoints
async function testLessonAPI() {
  const baseURL = 'http://localhost:4000/api';
  
  try {
    console.log('🧪 Testing Lesson API endpoints...\n');
    
    // Test 1: Health check
    console.log('1. Testing health endpoint...');
    const health = await axios.get(`${baseURL}/health`);
    console.log('✅ Health check:', health.data);
    
    // Test 2: Try to get lessons (will fail due to auth)
    console.log('\n2. Testing lessons endpoint (should fail - no auth)...');
    try {
      await axios.get(`${baseURL}/lessons`);
    } catch (error) {
      console.log('❌ Expected auth error:', error.response?.data?.error || error.message);
    }
    
    // Test 3: Try to get lesson content (will fail due to auth)
    console.log('\n3. Testing lesson content endpoint (should fail - no auth)...');
    try {
      await axios.get(`${baseURL}/lessons/2/content`);
    } catch (error) {
      console.log('❌ Expected auth error:', error.response?.data?.error || error.message);
    }
    
    console.log('\n📝 Note: All lesson endpoints require authentication.');
    console.log('💡 Next step: Start the frontend and test the lesson player with proper authentication.');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testLessonAPI();