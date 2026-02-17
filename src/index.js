/**
 * OpenClaw Memory Enhancement System
 * 
 * Lightweight memory enhancement for OpenClaw AI Agent
 * Features:
 * - Short-term memory (current session)
 * - Medium-term memory (weekly tasks, JSON storage)
 * - Long-term memory (user profiles, SQLite + Vector search)
 * - Automatic learning of user preferences
 */

const fs = require('fs');
const path = require('path');
const { MemoryService } = require('./memoryService');
const { VectorService } = require('./vectorService');
const { StorageService } = require('./storageService');

class MemoryEnhancementSystem {
  constructor(config = {}) {
    this.config = {
      dataDir: config.dataDir || path.join(__dirname, '../data'),
      shortTermTTL: config.shortTermTTL || 3600000, // 1 hour
      mediumTermTTL: config.mediumTermTTL || 7 * 24 * 3600000, // 7 days
      vectorDimension: config.vectorDimension || 384,
      maxVectorResults: config.maxVectorResults || 10,
      ...config
    };

    // Initialize services
    this.storage = new StorageService({ dataDir: this.config.dataDir });
    this.vector = new VectorService({ 
      dimension: this.config.vectorDimension,
      dataDir: this.config.dataDir 
    });
    this.memory = new MemoryService({
      storage: this.storage,
      vector: this.vector,
      shortTermTTL: this.config.shortTermTTL,
      mediumTermTTL: this.config.mediumTermTTL,
      maxVectorResults: this.config.maxVectorResults
    });

    // Ensure data directories exist
    this._ensureDirectories();
  }

  _ensureDirectories() {
    const dirs = [
      this.config.dataDir,
      path.join(this.config.dataDir, 'short_term'),
      path.join(this.config.dataDir, 'medium_term'),
      path.join(this.config.dataDir, 'long_term'),
      path.join(this.config.dataDir, 'backups')
    ];

    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  async initialize() {
    await this.vector.initialize();
    await this.storage.initialize();
    console.log('✅ Memory Enhancement System initialized');
    return this;
  }

  // Quick API methods
  async save(userId, type, content, metadata = {}) {
    return await this.memory.save(userId, type, content, metadata);
  }

  async retrieve(userId, query, options = {}) {
    return await this.memory.retrieve(userId, query, options);
  }

  async getUserMemories(userId, type = null) {
    return await this.memory.getUserMemories(userId, type);
  }

  async delete(userId, memoryId) {
    return await this.memory.delete(userId, memoryId);
  }

  async clearExpired() {
    return await this.memory.clearExpired();
  }

  // Stats
  async getStats(userId = null) {
    return await this.memory.getStats(userId);
  }
}

module.exports = { MemoryEnhancementSystem };
