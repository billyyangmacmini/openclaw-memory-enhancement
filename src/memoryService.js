/**
 * Memory Service
 * 
 * Manages the three-tier memory architecture:
 * - Short-term: Current session context (in-memory)
 * - Medium-term: Weekly tasks and preferences (JSON files)
 * - Long-term: User profiles and historical data (SQLite + Vectors)
 */

const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

class MemoryService {
  constructor(config = {}) {
    this.storage = config.storage;
    this.vector = config.vector;
    this.shortTermTTL = config.shortTermTTL || 3600000; // 1 hour
    this.mediumTermTTL = config.mediumTermTTL || 7 * 24 * 3600000; // 7 days
    this.maxVectorResults = config.maxVectorResults || 10;

    // In-memory short-term storage
    this.shortTermCache = new Map();

    // Medium-term file storage path
    this.mediumTermDir = path.join(config.storage?.dataDir || './data', 'medium_term');
  }

  /**
   * Save a memory with automatic tier selection
   */
  async save(userId, type, content, metadata = {}) {
    const memory = {
      id: uuidv4(),
      userId,
      type,
      content,
      metadata,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Determine storage tier based on type
    const tier = this._getTier(type);

    switch (tier) {
      case 'short':
        return await this._saveShortTerm(memory);
      case 'medium':
        return await this._saveMediumTerm(memory);
      case 'long':
        return await this._saveLongTerm(memory);
      default:
        return await this._saveMediumTerm(memory);
    }
  }

  /**
   * Retrieve memories using hybrid search (vector + keyword)
   */
  async retrieve(userId, query, options = {}) {
    const {
      type = null,
      limit = 10,
      tiers = ['short', 'medium', 'long'],
      hybrid = true
    } = options;

    let results = [];

    // Vector search in long-term memory
    if (hybrid && tiers.includes('long')) {
      const vectorResults = await this.vector.search(query, userId, this.maxVectorResults);
      results.push(...vectorResults.map(r => ({
        ...r,
        tier: 'long',
        relevance: r.score
      })));
    }

    // Keyword search in all tiers
    if (tiers.includes('short')) {
      const shortResults = await this._searchShortTerm(userId, query, limit);
      results.push(...shortResults.map(r => ({ ...r, tier: 'short' })));
    }

    if (tiers.includes('medium')) {
      const mediumResults = await this._searchMediumTerm(userId, query, limit);
      results.push(...mediumResults.map(r => ({ ...r, tier: 'medium' })));
    }

    // Filter by type if specified
    if (type) {
      results = results.filter(r => r.type === type);
    }

    // Sort by relevance and limit
    results = results
      .sort((a, b) => (b.relevance || 0) - (a.relevance || 0))
      .slice(0, limit);

    return results;
  }

  /**
   * Get all memories for a user
   */
  async getUserMemories(userId, type = null) {
    const memories = {
      short: [],
      medium: [],
      long: []
    };

    // Short-term
    if (this.shortTermCache.has(userId)) {
      const userMemories = this.shortTermCache.get(userId);
      memories.short = type ? userMemories.filter(m => m.type === type) : userMemories;
    }

    // Medium-term
    const mediumFile = this._getMediumTermFile(userId);
    if (fs.existsSync(mediumFile)) {
      const data = JSON.parse(fs.readFileSync(mediumFile, 'utf-8'));
      memories.medium = type ? data.filter(m => m.type === type) : data;
    }

    // Long-term (SQLite)
    memories.long = await this.storage.getUserMemories(userId, type);

    return memories;
  }

  /**
   * Delete a memory
   */
  async delete(userId, memoryId) {
    // Try each tier
    // Short-term
    if (this.shortTermCache.has(userId)) {
      const userMemories = this.shortTermCache.get(userId);
      const shortIndex = userMemories.findIndex(m => m.id === memoryId);
      if (shortIndex !== -1) {
        userMemories.splice(shortIndex, 1);
        return true;
      }
    }

    // Medium-term
    const mediumFile = this._getMediumTermFile(userId);
    if (fs.existsSync(mediumFile)) {
      let data = JSON.parse(fs.readFileSync(mediumFile, 'utf-8'));
      const mediumIndex = data.findIndex(m => m.id === memoryId);
      if (mediumIndex !== -1) {
        data.splice(mediumIndex, 1);
        fs.writeFileSync(mediumFile, JSON.stringify(data, null, 2));
        return true;
      }
    }

    // Long-term
    return await this.storage.deleteMemory(memoryId);
  }

  /**
   * Clear expired memories
   */
  async clearExpired() {
    const now = Date.now();
    let cleared = { short: 0, medium: 0, long: 0 };

    // Clear expired short-term
    this.shortTermCache.forEach((memories, userId) => {
      const valid = memories.filter(m => {
        const age = now - new Date(m.createdAt).getTime();
        if (age > this.shortTermTTL) {
          cleared.short++;
          return false;
        }
        return true;
      });
      if (valid.length === 0) {
        this.shortTermCache.delete(userId);
      } else {
        this.shortTermCache.set(userId, valid);
      }
    });

    // Clear expired medium-term
    const files = fs.readdirSync(this.mediumTermDir).filter(f => f.endsWith('.json'));
    files.forEach(file => {
      const userId = file.replace('.json', '');
      const filePath = path.join(this.mediumTermDir, file);
      let data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      
      const valid = data.filter(m => {
        const age = now - new Date(m.createdAt).getTime();
        if (age > this.mediumTermTTL) {
          cleared.medium++;
          return false;
        }
        return true;
      });

      if (valid.length === 0) {
        fs.unlinkSync(filePath);
      } else {
        fs.writeFileSync(filePath, JSON.stringify(valid, null, 2));
      }
    });

    // Long-term (managed by SQLite)
    const longCleared = await this.storage.clearExpiredMemories(this.mediumTermTTL);
    cleared.long = longCleared;

    return cleared;
  }

  /**
   * Get memory statistics
   */
  async getStats(userId = null) {
    const stats = {
      short: 0,
      medium: 0,
      long: 0,
      total: 0
    };

    if (userId) {
      const memories = await this.getUserMemories(userId);
      stats.short = memories.short.length;
      stats.medium = memories.medium.length;
      stats.long = memories.long.length;
    } else {
      // Global stats
      stats.short = Array.from(this.shortTermCache.values())
        .reduce((sum, arr) => sum + arr.length, 0);
      
      const files = fs.readdirSync(this.mediumTermDir).filter(f => f.endsWith('.json'));
      stats.medium = files.reduce((sum, file) => {
        const data = JSON.parse(fs.readFileSync(path.join(this.mediumTermDir, file), 'utf-8'));
        return sum + data.length;
      }, 0);

      stats.long = await this.storage.getTotalCount();
    }

    stats.total = stats.short + stats.medium + stats.long;
    return stats;
  }

  // Private methods
  _getTier(type) {
    const shortTermTypes = ['context', 'current_task', 'temporary'];
    const mediumTermTypes = ['preference', 'habit', 'weekly_task', 'project'];
    const longTermTypes = ['user_profile', 'historical_project', 'important_fact', 'relationship'];

    if (shortTermTypes.includes(type)) return 'short';
    if (mediumTermTypes.includes(type)) return 'medium';
    return 'long';
  }

  async _saveShortTerm(memory) {
    if (!this.shortTermCache.has(memory.userId)) {
      this.shortTermCache.set(memory.userId, []);
    }
    this.shortTermCache.get(memory.userId).push(memory);
    return memory;
  }

  async _saveMediumTerm(memory) {
    const filePath = this._getMediumTermFile(memory.userId);
    let data = [];

    if (fs.existsSync(filePath)) {
      data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }

    data.push(memory);

    // Limit medium-term storage
    const maxEntries = 10000;
    if (data.length > maxEntries) {
      data = data.slice(-maxEntries);
    }

    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    return memory;
  }

  async _saveLongTerm(memory) {
    // Generate vector embedding
    const embedding = await this.vector.embed(memory.content);

    // Save to SQLite
    const dbId = await this.storage.saveMemory({
      ...memory,
      embedding: Buffer.from(embedding)
    });

    // Add to vector index
    await this.vector.add(memory.id, embedding, {
      userId: memory.userId,
      type: memory.type,
      content: memory.content.substring(0, 200) // Store preview
    });

    return { ...memory, dbId };
  }

  _getMediumTermFile(userId) {
    return path.join(this.mediumTermDir, `${userId}.json`);
  }

  async _searchShortTerm(userId, query, limit) {
    const queryLower = query.toLowerCase();
    const memories = this.shortTermCache.get(userId) || [];

    // Calculate relevance and filter
    const results = memories
      .map(m => ({
        ...m,
        relevance: this._calculateRelevance(m.content, query)
      }))
      .filter(m => m.relevance > 0)
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, limit);

    return results;
  }

  async _searchMediumTerm(userId, query, limit) {
    const filePath = this._getMediumTermFile(userId);
    if (!fs.existsSync(filePath)) return [];

    const memories = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    const queryLower = query.toLowerCase();

    // Calculate relevance and filter
    const results = memories
      .map(m => ({
        ...m,
        relevance: this._calculateRelevance(m.content, query)
      }))
      .filter(m => m.relevance > 0)
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, limit);

    return results;
  }

  _calculateRelevance(content, query) {
    const contentLower = content.toLowerCase();
    const queryLower = query.toLowerCase();
    
    // Exact match
    if (contentLower === queryLower) return 1.0;
    
    // Check if content contains query (query is subset)
    if (contentLower.includes(queryLower)) return 0.8;
    
    // Check if query is subset of content
    if (queryLower.includes(contentLower)) return 0.7;
    
    // For Chinese, use character-level matching
    // Match common characters between query and content
    const queryChars = queryLower.replace(/[^\u4e00-\u9fa5\w]/g, '').split('');
    const contentChars = contentLower.replace(/[^\u4e00-\u9fa5\w]/g, '').split('');
    
    if (queryChars.length === 0 || contentChars.length === 0) return 0;
    
    const uniqueQueryChars = [...new Set(queryChars)];
    const uniqueContentChars = [...new Set(contentChars)];
    
    const matches = uniqueQueryChars.filter(c => uniqueContentChars.includes(c)).length;
    if (matches === 0) return 0;
    
    // Score based on character overlap ratio
    const ratio = matches / uniqueQueryChars.length;
    return Math.min(0.6, ratio * 0.6);
  }
}

module.exports = { MemoryService };
