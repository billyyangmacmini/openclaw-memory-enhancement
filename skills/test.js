/**
 * OpenClaw Memory Integration Test
 * 
 * Test that the skill integrates correctly with OpenClaw
 */

const path = require('path');

// Get the correct skill path
const skillPath = path.dirname(require.resolve('./index.js'));

async function runIntegrationTest() {
  console.log('🧪 OpenClaw Memory Integration Test\n');

  try {
    // Import skill
    const {
      initializeMemory,
      rememberPreference,
      rememberProject,
      recall,
      getUserSummary,
      learnFromConversation
    } = require(skillPath);

    console.log('✅ Skill imported successfully\n');

    // Initialize
    await initializeMemory({
      dataDir: path.join(__dirname, 'test_data', 'integration')
    });
    console.log('✅ Memory system initialized\n');

    // Test 1: Save preference
    console.log('📝 Test 1: Save preference');
    const prefResult = await rememberPreference(
      'yang',
      '喜欢简洁的PPT风格',
      '讨论设计方案时提到'
    );
    console.log(`✅ Saved preference: ${prefResult.id}\n`);

    // Test 2: Save project
    console.log('📝 Test 2: Save project context');
    const projResult = await rememberProject(
      'yang',
      '记忆增强系统开发',
      '已完成核心功能开发',
      '下一步：集成到OpenClaw'
    );
    console.log(`✅ Saved project: ${projResult.id}\n`);

    // Test 3: Auto-learn
    console.log('📝 Test 3: Auto-learn from message');
    const learned = await learnFromConversation(
      'yang',
      '我今天早上6点起床，去跑了步，然后喝了杯咖啡，不加糖'
    );
    console.log(`✅ Learned ${learned.learned} items\n`);

    // Test 4: Recall
    console.log('📝 Test 4: Recall preferences');
    const prefs = await recall('yang', 'PPT 风格');
    console.log(`✅ Found ${prefs.length} memories`);
    prefs.forEach(p => console.log(`  - [${p.type}] ${p.content}`));
    console.log();

    // Test 5: Get summary
    console.log('📝 Test 5: Get user summary');
    const summary = await getUserSummary('yang');
    console.log('✅ User summary:');
    console.log(`   Total memories: ${summary.totalMemories}`);
    console.log(`   Preferences: ${summary.preferences.length}`);
    console.log(`   Projects: ${summary.projects.length}`);
    console.log(`   Habits: ${summary.habits.length}`);
    console.log(`   Facts: ${summary.facts.length}`);

    console.log('\n✅ All integration tests passed!');

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

runIntegrationTest();
