# OpenClaw Memory Enhancement Skill

## Overview

This skill adds long-term memory capability to OpenClaw agents, enabling persistent user preferences, project history, and contextual memory across sessions.

## Installation

```bash
cd openclaw-memory-enhancement
npm install
```

## Usage

### Basic Initialization

```javascript
const { MemoryEnhancementSystem } = require('./src/index');

const memory = new MemoryEnhancementSystem({
  dataDir: '~/.openclaw/data/memory',
  shortTermTTL: 3600000,      // 1 hour
  mediumTermTTL: 7 * 24 * 3600000,  // 7 days
  vectorDimension: 384,
  maxVectorResults: 10
});

await memory.initialize();
```

### Saving Memories

```javascript
// Save user preference
await memory.save('user_123', 'preference', '用户喜欢蓝色主题', {
  source: 'PPT设计讨论',
  confidence: 0.9
});

// Save project context
await memory.save('user_123', 'project', '正在开发AI助手', {
  framework: 'OpenClaw',
  progress: '核心功能完成'
});
```

### Retrieving Memories

```javascript
// Semantic search
const results = await memory.retrieve('user_123', '设计风格偏好');
results.forEach(r => {
  console.log(`[${r.type}] ${r.content} (relevance: ${r.relevance})`);
});

// Get all user memories
const allMemories = await memory.getUserMemories('user_123');
```

## Memory Tiers

| Tier | Storage | TTL | Use Case |
|------|---------|-----|----------|
| Short | In-memory | 1 hour | Current session context |
| Medium | JSON files | 7 days | Weekly tasks, recent preferences |
| Long | SQLite + Vectors | Indefinite | User profiles, project history |

## Supported Types

- `user_profile` - Basic user information
- `preference` - User likes/dislikes
- `habit` - Behavioral patterns
- `project` - Project history
- `important_fact` - Key facts to remember
- `context` - Current task state

## API

### `save(userId, type, content, metadata)`
Save a new memory.

### `retrieve(userId, query, options)`
Search memories with semantic similarity.

### `getUserMemories(userId, type)`
Get all memories for a user.

### `delete(userId, memoryId)`
Delete a specific memory.

### `clearExpired()`
Remove old/expired memories.

### `getStats(userId)`
Get memory statistics.

## Configuration

```javascript
{
  dataDir: '~/.openclaw/data/memory',  // Storage location
  shortTermTTL: 3600000,               // Session memory TTL (ms)
  mediumTermTTL: 604800000,             // Medium-term TTL (ms)
  vectorDimension: 384,                 // Embedding dimension
  maxVectorResults: 10                 // Max search results
}
```

## Files

- `src/index.js` - Main entry point
- `src/memoryService.js` - Memory management
- `src/vectorService.js` - Vector similarity search
- `src/storageService.js` - SQLite storage layer
