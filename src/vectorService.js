/**
 * Vector Service
 * 
 * Handles vector embeddings and similarity search using FAISS
 * Lightweight alternative to Milvus for local部署
 */

const fs = require('fs');
const path = require('path');

// Try to load FAISS, but allow graceful fallback
let faiss = null;
try {
  faiss = require('faiss-node');
} catch (e) {
  console.log('⚠️ FAISS not available, using fallback mode');
}

class VectorService {
  constructor(config = {}) {
    this.dimension = config.dimension || 384;
    this.dataDir = config.dataDir || './data';
    this.index = null;
    this.metadata = new Map(); // id -> metadata
  }

  async initialize() {
    const indexPath = path.join(this.dataDir, 'vector.index');
    const metaPath = path.join(this.dataDir, 'vector-meta.json');

    // Check if FAISS is available
    if (!faiss) {
      console.log('⚠️ FAISS not available, using fallback mode (keyword search)');
      this.fallbackMode = true;
      this.metadata = new Map();
      return;
    }

    try {
      // Try to load FAISS, but gracefully fall back if unavailable
      try {
        this.index = await faiss.FAISS.load(indexPath);
        console.log('✅ Loaded existing vector index');
      } catch (loadError) {
        console.log('⚠️ FAISS load failed, creating new index...');
        this.index = await faiss.FAISS.create(this.dimension, 'flat');
        console.log('✅ Created new vector index');
      }
      
      // Load metadata
      if (fs.existsSync(metaPath)) {
        const data = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
        this.metadata = new Map(Object.entries(data));
      }

      console.log(`📊 Vector index: ${this.index.ntotal()} vectors`);
    } catch (error) {
      console.log('⚠️ FAISS initialization failed, using fallback mode');
      this.fallbackMode = true;
      this.metadata = new Map();
    }
  }

  /**
   * Generate embedding for text
   * Falls back to simple hash-based embedding if FAISS not available
   */
  async embed(text) {
    if (this.fallbackMode) {
      return this._simpleEmbedding(text);
    }

    // Use TF-IDF style embedding for lightweight local model
    return this._tfidfEmbedding(text);
  }

  /**
   * Add a vector to the index
   */
  async add(id, vector, meta = {}) {
    if (this.fallbackMode) {
      this.metadata.set(id, meta);
      return;
    }

    const float32Vector = new Float32Array(vector);
    await this.index.add(float32Vector);
    this.metadata.set(id, { ...meta, addedAt: new Date().toISOString() });

    // Persist
    await this._save();
  }

  /**
   * Search for similar vectors
   */
  async search(query, userId = null, topK = 10) {
    if (this.fallbackMode) {
      return this._fallbackSearch(query, userId, topK);
    }

    const queryVector = await this.embed(query);
    const float32Query = new Float32Array(queryVector);

    const searchResult = await this.index.search(float32Query, Math.min(topK * 2, this.index.ntotal() || topK));
    
    const results = [];
    for (let i = 0; i < searchResult.labels.length; i++) {
      const id = searchResult.labels[i].toString();
      const score = searchResult.distances[i];

      if (score === null || score === undefined) continue;

      const meta = this.metadata.get(id);
      
      // Filter by userId if specified
      if (userId && meta?.userId !== userId) continue;

      results.push({
        id,
        content: meta?.content || '',
        type: meta?.type || 'unknown',
        score: 1.0 / (1.0 + score) // Convert distance to similarity
      });
    }

    return results.slice(0, topK);
  }

  /**
   * Delete a vector by ID
   */
  async delete(id) {
    // FAISS doesn't support direct deletion, mark as invalid
    const meta = this.metadata.get(id);
    if (meta) {
      this.metadata.set(id, { ...meta, deleted: true });
      await this._save();
      return true;
    }
    return false;
  }

  /**
   * Get total number of vectors
   */
  async count() {
    return this.fallbackMode ? this.metadata.size : this.index.ntotal();
  }

  /**
   * Persist index and metadata
   */
  async _save() {
    if (this.fallbackMode) {
      const metaPath = path.join(this.dataDir, 'vector-meta.json');
      fs.writeFileSync(metaPath, JSON.stringify(Object.fromEntries(this.metadata)));
      return;
    }

    const indexPath = path.join(this.dataDir, 'vector.index');
    const metaPath = path.join(this.dataDir, 'vector-meta.json');

    await this.index.save(indexPath);
    fs.writeFileSync(metaPath, JSON.stringify(Object.fromEntries(this.metadata)));

    console.log(`💾 Vector index saved (${this.index.ntotal()} vectors)`);
  }

  /**
   * Simple TF-IDF style embedding (lightweight, no ML model needed)
   */
  _tfidfEmbedding(text) {
    const words = this._tokenize(text);
    const vector = new Float32Array(this.dimension);

    // Use a simple hash to map words to dimensions
    words.forEach(word => {
      const hash = this._hashString(word);
      const dimension = Math.abs(hash) % this.dimension;
      const weight = this._idfWeight(word, text);

      // Add to vector (simple bag-of-words with hashing trick)
      vector[dimension] += weight;
    });

    // Normalize
    let norm = 0;
    for (let i = 0; i < vector.length; i++) {
      norm += vector[i] * vector[i];
    }
    norm = Math.sqrt(norm) || 1;

    for (let i = 0; i < vector.length; i++) {
      vector[i] /= norm;
    }

    return Array.from(vector);
  }

  /**
   * Fallback embedding using word importance
   */
  _simpleEmbedding(text) {
    const words = this._tokenize(text);
    const vector = new Float32Array(this.dimension);

    // Simple hash-based vector
    words.forEach((word, i) => {
      const hash = this._hashString(word);
      for (let j = 0; j < Math.min(5, this.dimension / words.length); j++) {
        const dim = (hash + j * 10007) % this.dimension;
        vector[dim] += 1.0 / (i + 1); // Earlier words have higher weight
      }
    });

    return Array.from(vector);
  }

  /**
   * Fallback search using keyword matching
   */
  _fallbackSearch(query, userId, topK) {
    const queryWords = this._tokenize(query);
    const results = [];

    this.metadata.forEach((meta, id) => {
      if (meta.deleted) return;
      if (userId && meta.userId !== userId) return;

      const contentWords = this._tokenize(meta.content || '');
      
      // Calculate overlap score
      let score = 0;
      queryWords.forEach(qw => {
        contentWords.forEach(cw => {
          if (cw.includes(qw) || qw.includes(cw)) {
            score += 1.0 / (Math.abs(cw.length - qw.length) + 1);
          }
        });
      });

      if (score > 0) {
        results.push({
          id,
          content: meta.content || '',
          type: meta.type || 'unknown',
          score: Math.min(0.99, score / (queryWords.length * contentWords.length))
        });
      }
    });

    return results
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  _tokenize(text) {
    return text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 1);
  }

  _hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return hash;
  }

  _idfWeight(word, context) {
    // Simplified IDF - give higher weight to rare words
    const length = context.length;
    const wordLength = word.length;
    return Math.log((length + 1) / (wordLength + 1)) + 1;
  }
}

module.exports = { VectorService };
