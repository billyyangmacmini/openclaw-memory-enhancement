/**
 * Test script for Memory Enhancement System
 */

const { MemoryEnhancementSystem } = require('./index');
const path = require('path');

async function runTests() {
  console.log('🧪 Running Memory Enhancement System Tests\n');

  // Initialize system
  const dataDir = path.join(__dirname, '../test_data');
  const memorySystem = new MemoryEnhancementSystem({ 
    dataDir,
    shortTermTTL: 60000, // 1 minute for testing
    mediumTermTTL: 300000 // 5 minutes for testing
  });

  await memorySystem.initialize();

  // Check if FAISS is available
  const isFAAIS = !memorySystem.vector.fallbackMode;
  console.log(`🔧 Vector search mode: ${isFAAIS ? 'FAISS (semantic)' : 'Fallback (keyword)'}`);

  const testUserId = 'test_user_001';

  // Test 1: Save different types of memories
  console.log('📝 Test 1: Saving memories...');
  
  await memorySystem.save(testUserId, 'user_profile', '我是Yang，住在北京，是一名公司律师');
  await memorySystem.save(testUserId, 'preference', '喜欢蓝色主题', { source: 'PPT讨论' });
  await memorySystem.save(testUserId, 'preference', '喝咖啡不喜欢加糖', { source: '日常对话' });
  await memorySystem.save(testUserId, 'habit', '每天早上7点起床', { source: '日常观察' });
  await memorySystem.save(testUserId, 'project', '正在开发记忆增强系统', { status: '进行中' });
  await memorySystem.save(testUserId, 'important_fact', '有两个孩子，喜欢打网球', { context: '家庭信息' });

  console.log('✅ Saved 6 memories\n');

  // Test 2: Retrieve memories
  console.log('🔍 Test 2: Retrieving memories...');
  
  const results1 = await memorySystem.retrieve(testUserId, '喜欢什么颜色');
  console.log(`Query: "喜欢什么颜色" - Found ${results1.length} results`);
  results1.forEach(r => console.log(`  - [${r.type}] ${r.content.substring(0, 50)}... (score: ${r.relevance?.toFixed(2) || 'N/A'})`));

  const results2 = await memorySystem.retrieve(testUserId, '工作相关');
  console.log(`\nQuery: "工作相关" - Found ${results2.length} results`);
  results2.forEach(r => console.log(`  - [${r.type}] ${r.content.substring(0, 50)}...`));

  const results3 = await memorySystem.retrieve(testUserId, '家庭情况');
  console.log(`\nQuery: "家庭情况" - Found ${results3.length} results`);
  results3.forEach(r => console.log(`  - [${r.type}] ${r.content}`));

  // Test 3: Get all user memories
  console.log('\n👤 Test 3: Get all user memories...');
  const allMemories = await memorySystem.getUserMemories(testUserId);
  console.log(`Short-term: ${allMemories.short.length}`);
  console.log(`Medium-term: ${allMemories.medium.length}`);
  console.log(`Long-term: ${allMemories.long.length}`);

  // Test 4: Statistics
  console.log('\n📊 Test 4: Statistics...');
  const stats = await memorySystem.getStats(testUserId);
  console.log(`Total memories: ${stats.total}`);

  // Test 5: Delete a memory
  console.log('\n🗑️ Test 5: Delete a memory...');
  if (allMemories.long.length > 0) {
    const deleteId = allMemories.long[0].id;
    await memorySystem.delete(testUserId, deleteId);
    console.log(`Deleted memory: ${deleteId}`);
  }

  // Test 6: Multiple users (isolation)
  console.log('\n👥 Test 6: Multi-user isolation...');
  await memorySystem.save('user_002', 'preference', 'User 002 likes red color');
  
  const user1Prefs = await memorySystem.retrieve(testUserId, '颜色');
  const user2Prefs = await memorySystem.retrieve('user_002', '颜色');
  
  console.log(`User 1 "颜色" results: ${user1Prefs.length}`);
  console.log(`User 2 "颜色" results: ${user2Prefs.length}`);

  // Verify isolation
  const user1All = await memorySystem.getUserMemories(testUserId);
  const user2All = await memorySystem.getUserMemories('user_002');
  
  console.log(`\nUser 1 has ${user1All.long.length} long-term memories`);
  console.log(`User 2 has ${user2All.long.length} long-term memories`);

  // Final stats
  console.log('\n📈 Final Statistics:');
  const finalStats = await memorySystem.getStats();
  console.log(`Total memories in system: ${finalStats.total}`);

  console.log('\n✅ All tests completed!');
}

runTests().catch(console.error);
