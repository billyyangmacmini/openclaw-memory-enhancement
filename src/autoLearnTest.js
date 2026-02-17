/**
 * Auto-Learning Test
 */

const { AutoLearn } = require('./autoLearn');

function runAutoLearnTests() {
  console.log('🧪 Auto-Learning Tests\n');
  
  const autoLearn = new AutoLearn();

  // Test 1: Preference extraction
  console.log('📝 Test 1: Preference Extraction');
  const testMessages = [
    '我喜欢蓝色，特别是天蓝色',
    '我不太喜欢辣的食物',
    '我习惯每天早上6点起床',
    '我在北京工作，是一名律师',
    '我经常打网球和瑜伽',
    '我今天喝了咖啡，不加糖'
  ];

  testMessages.forEach(message => {
    console.log(`\nMessage: "${message}"`);
    const extracted = autoLearn.analyzeMessage(message, 'test_user');
    
    if (extracted.length > 0) {
      extracted.forEach(item => {
        console.log(`  → [${item.type}] ${item.content} (confidence: ${item.metadata.confidence})`);
      });
    } else {
      console.log('  → No patterns detected');
    }
  });

  // Test 2: Conversation analysis
  console.log('\n\n📊 Test 2: Conversation Analysis');
  const conversation = [
    { role: 'user', content: '我喜欢蓝色和绿色' },
    { role: 'assistant', content: '好的，我记住了' },
    { role: 'user', content: '我在北京工作，是一名律师' },
    { role: 'user', content: '我每天早上都会跑步' }
  ];

  const analysis = autoLearn.analyzeConversation(conversation, 'test_user');
  console.log('Topics:', analysis.topics);
  console.log('Keywords:', analysis.keywords);

  console.log('\n✅ Auto-Learning tests completed!');
}

// Run tests
runAutoLearnTests();
