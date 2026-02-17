/**
 * Storage Service
 * 
 * Handles long-term memory storage using SQLite
 * Stores memories with embeddings and metadata
 */

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

class StorageService {
  constructor(config = {}) {
    this.dataDir = config.dataDir || './data';
    this.dbPath = path.join(this.dataDir, 'memories.db');
    this.db = null;
  }

  async initialize() {
    // Ensure data directory exists
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }

    // Initialize SQLite database
    this.db = new Database(this.dbPath);

    // Create tables
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS memories (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        type TEXT NOT NULL,
        content TEXT NOT NULL,
        metadata TEXT,
        embedding BLOB,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now')),
        importance REAL DEFAULT 0.5,
        access_count INTEGER DEFAULT 0,
        last_accessed TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_user_id ON memories(user_id);
      CREATE INDEX IF NOT EXISTS idx_type ON memories(type);
      CREATE INDEX IF NOT EXISTS idx_created_at ON memories(created_at);
      CREATE INDEX IF NOT EXISTS idx_user_type ON memories(user_id, type);

      -- Create FTS5 virtual table for full-text search
      CREATE VIRTUAL TABLE IF NOT EXISTS memories_fts USING fts5(content);
    `);

    // Enable foreign keys
    this.db.pragma('foreign_keys = ON');

    console.log('✅ SQLite storage initialized');
  }

  /**
   * Save a memory to long-term storage
   */
  async saveMemory(memory) {
    const { id, userId, type, content, metadata = {}, embedding = null, importance = 0.5 } = memory;

    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO memories (id, user_id, type, content, metadata, embedding, importance)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const metadataJson = JSON.stringify(metadata);
    const embeddingBuffer = embedding ? (embedding instanceof Buffer ? embedding : Buffer.from(embedding)) : null;

    stmt.run(id, userId, type, content, metadataJson, embeddingBuffer, importance);

    // Update FTS index (optional - for now skip)
    // if (embedding === null) {
    //   this.db.prepare(`
    //     INSERT INTO memories_fts (rowid, content)
    //     VALUES ((SELECT rowid FROM memories WHERE id = ?), ?)
    //   `).run(id, content);
    // }

    return id;
  }

  /**
   * Get a memory by ID
   */
  getMemory(memoryId) {
    const stmt = this.db.prepare('SELECT * FROM memories WHERE id = ?');
    const row = stmt.get(memoryId);

    if (!row) return null;

    return this._rowToMemory(row);
  }

  /**
   * Get all memories for a user
   */
  async getUserMemories(userId, type = null, limit = 100) {
    let query = 'SELECT * FROM memories WHERE user_id = ?';
    const params = [userId];

    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    query += ' ORDER BY created_at DESC LIMIT ?';
    params.push(limit);

    const stmt = this.db.prepare(query);
    const rows = stmt.all(...params);

    return rows.map(row => this._rowToMemory(row));
  }

  /**
   * Search memories using full-text search (disabled - using keyword search instead)
   */
  async searchByText(userId, query, limit = 10) {
    // FTS disabled for now
    return [];
  }

  /**
   * Update memory metadata
   */
  updateMemory(memoryId, updates) {
    const allowedFields = ['type', 'content', 'metadata', 'importance'];
    const setClause = [];
    const params = [];

    allowedFields.forEach(field => {
      if (updates[field] !== undefined) {
        setClause.push(`${field} = ?`);
        params.push(field === 'metadata' ? JSON.stringify(updates[field]) : updates[field]);
      }
    });

    if (setClause.length === 0) return false;

    setClause.push("updated_at = datetime('now')");
    params.push(memoryId);

    const stmt = this.db.prepare(`
      UPDATE memories SET ${setClause.join(', ')} WHERE id = ?
    `);

    stmt.run(...params);
    return true;
  }

  /**
   * Delete a memory
   */
  deleteMemory(memoryId) {
    const stmt = this.db.prepare('DELETE FROM memories WHERE id = ?');
    const result = stmt.run(memoryId);
    return result.changes > 0;
  }

  /**
   * Increment access count
   */
  recordAccess(memoryId) {
    this.db.prepare(`
      UPDATE memories 
      SET access_count = access_count + 1, 
          last_accessed = datetime('now')
      WHERE id = ?
    `).run(memoryId);
  }

  /**
   * Clear expired memories
   */
  async clearExpiredMemories(ttlMs) {
    const cutoffDate = new Date(Date.now() - ttlMs).toISOString();

    const stmt = this.db.prepare(`
      DELETE FROM memories 
      WHERE created_at < ? AND importance < 0.3
    `);

    const result = stmt.run(cutoffDate);
    return result.changes;
  }

  /**
   * Get total memory count
   */
  getTotalCount() {
    const stmt = this.db.prepare('SELECT COUNT(*) as count FROM memories');
    const row = stmt.get();
    return row?.count || 0;
  }

  /**
   * Get memory statistics
   */
  getStats(userId = null) {
    let query = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN type = 'user_profile' THEN 1 END) as profiles,
        COUNT(CASE WHEN type = 'preference' THEN 1 END) as preferences,
        COUNT(CASE WHEN type = 'project' THEN 1 END) as projects,
        COUNT(CASE WHEN type = 'important_fact' THEN 1 END) as facts,
        AVG(importance) as avg_importance,
        SUM(access_count) as total_accesses
      FROM memories
    `;

    const params = [];
    if (userId) {
      query += ' WHERE user_id = ?';
      params.push(userId);
    }

    const stmt = this.db.prepare(query);
    const row = stmt.get(...params);

    return {
      total: row?.total || 0,
      byType: {
        profile: row?.profiles || 0,
        preference: row?.preferences || 0,
        project: row?.projects || 0,
        important_fact: row?.facts || 0
      },
      avgImportance: row?.avg_importance || 0,
      totalAccesses: row?.total_accesses || 0
    };
  }

  /**
   * Backup database
   */
  async backup(targetPath) {
    const backupDb = new Database(targetPath);
    this.db.backup(backupDb, 'end');
    backupDb.close();
    return true;
  }

  /**
   * Close database connection
   */
  close() {
    if (this.db) {
      this.db.close();
      console.log('✅ SQLite connection closed');
    }
  }

  // Private methods
  _rowToMemory(row) {
    return {
      id: row.id,
      userId: row.user_id,
      type: row.type,
      content: row.content,
      metadata: row.metadata ? JSON.parse(row.metadata) : {},
      embedding: row.embedding ? Array.from(row.embedding) : null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      importance: row.importance,
      accessCount: row.access_count,
      lastAccessed: row.last_accessed
    };
  }
}

module.exports = { StorageService };
