/**
 * OpenClaw Memory Enhancement Skill
 * 
 * This skill integrates the memory enhancement system with OpenClaw agents.
 * 
 * Usage in agent:
 * - Save user preferences automatically
 * - Retrieve context from previous conversations
 * - Learn from user interactions
 */

const path = require('path');
const { MemoryEnhancementSystem } = require('./src/index');

// Global memory system instance
let memorySystem = null;

/**
 * Initialize the memory system
 */
async function initializeMemory(config = {}) {
  if (memorySystem) return memorySystem;

  const dataDir = config.dataDir || path.join(process.cwd(), 'data', 'memory');
  
  memorySystem = new MemoryEnhancementSystem({
    dataDir,
    shortTermTTL: config.shortTermTTL || 3600000,
    mediumTermTTL: config.mediumTermTTL || 7 * 24 * 3600000,
    vectorDimension: config.vectorDimension || 384,
    maxVectorResults: config.maxVectorResults || 10
  });

  await memorySystem.initialize();
  return memorySystem;
}

/**
 * Get the memory system instance
 */
function getMemorySystem() {
  return memorySystem;
}

/**
 * Quick save preference
 */
async function rememberPreference(userId, preference, context = '') {
  if (!memorySystem) await initializeMemory();
  
  return await memorySystem.save(userId, 'preference', preference, {
    source: context || 'user_conversation',
    confidence: 0.8
  });
}

/**
 * Quick save project context
 */
async function rememberProject(userId, projectName, status, nextStep = '') {
  if (!memorySystem) await initializeMemory();
  
  return await memorySystem.save(userId, 'project', `${projectName}: ${status}`, {
    nextStep,
    context: 'project_tracking'
  });
}

/**
 * Retrieve relevant memories
 */
async function recall(userId, query, options = {}) {
  if (!memorySystem) await initializeMemory();
  
  return await memorySystem.retrieve(userId, query, options);
}

/**
 * Get user profile summary
 */
async function getUserSummary(userId) {
  if (!memorySystem) await initializeMemory();
  
  const memories = await memorySystem.getUserMemories(userId);
  const stats = await memorySystem.getStats(userId);
  
  return {
    totalMemories: stats.total,
    preferences: memories.medium.filter(m => m.type === 'preference'),
    projects: memories.long.filter(m => m.type === 'project'),
    habits: memories.medium.filter(m => m.type === 'habit'),
    facts: memories.long.filter(m => m.type === 'important_fact')
  };
}

/**
 * Auto-learn from conversation
 */
async function learnFromConversation(userId, message) {
  if (!memorySystem) await initializeMemory();
  
  const { AutoLearn } = require('./src/autoLearn');
  const autoLearn = new AutoLearn();
  
  // Analyze message and extract learnable items
  const extracted = autoLearn.analyzeMessage(message, userId);
  
  // Save extracted memories
  const saved = [];
  for (const item of extracted) {
    const result = await memorySystem.save(
      item.userId,
      item.type,
      item.content,
      item.metadata
    );
    saved.push(result);
  }
  
  return saved;
}

module.exports = {
  initializeMemory,
  getMemorySystem,
  rememberPreference,
  rememberProject,
  recall,
  getUserSummary,
  learnFromConversation
};
