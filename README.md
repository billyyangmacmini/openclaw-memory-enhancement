# OpenClaw Memory Enhancement System 📋

Lightweight memory enhancement system for OpenClaw AI Agent Framework

## 🎯 What This Does

Adds long-term memory capability to your AI assistant so it can:
- **Remember user preferences** across sessions (colors, habits, working style)
- **Recall past projects** and context
- **Learn automatically** from interactions
- **Retrieve relevant information** when you ask

## 🏗️ Architecture

```
OpenClaw Agent
      ↓
┌─────────────────────────────────────┐
│   Memory Enhancement Skill          │
│   ├─ Short-term: Current session    │
│   ├─ Medium-term: Weekly tasks      │
│   └─ Long-term: User profiles       │
└─────────────────────────────────────┘
      ↓
┌─────────────────────────────────────┐
│   Storage Layer                     │
│   ├─ SQLite (documents)             │
│   ├─ Vector search (FAISS)          │
│   └─ JSON files (local cache)      │
└─────────────────────────────────────┘
```

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd openclaw-memory-enhancement
npm install
```

### 2. Configure as OpenClaw Skill

Copy to your OpenClaw skills directory:
```bash
cp -r openclaw-memory-enhancement ~/.openclaw/skills/
```

### 3. Use in Your Agent

```javascript
const { MemoryEnhancementSystem } = require('~/.openclaw/skills/openclaw-memory-enhancement/src');

// Initialize
const memory = new MemoryEnhancementSystem({
  dataDir: '~/.openclaw/data/memory'
});
await memory.initialize();

// Save a memory
await memory.save('user_123', 'preference', '喜欢蓝色主题', {
  context: '讨论PPT设计时提到'
});

// Retrieve relevant memories
const memories = await memory.retrieve('user_123', '设计偏好');
```

## 📖 Usage Examples

### Remember User Preferences
```javascript
// Remember something the user said they like
await memory.save(userId, 'preference', '用户喜欢蓝色', {
  source: '讨论PPT颜色时'
});

// Later, retrieve when relevant
const prefs = await memory.retrieve(userId, '用户喜欢什么颜色');
```

### Track Project Context
```javascript
// Save project status
await memory.save(userId, 'project', '正在开发记忆增强系统', {
  framework: 'OpenClaw',
  progress: '已完成核心功能'
});

// Retrieve when working on related tasks
const projects = await memory.retrieve(userId, '开发项目');
```

### Auto-Learn from Conversations
```javascript
// Extract and save user preferences from chat
const preferencePattern = /喜欢|偏好|习惯/;
if (preferencePattern.test(message)) {
  await memory.save(userId, 'preference', extractedText, {
    autoLearned: true
  });
}
```

## 📁 Data Storage

All data is stored locally:
- `~/.openclaw/data/memory/` - Main data directory
  - `memories.db` - SQLite database (long-term memories)
  - `vector.index` - Vector search index
  - `medium_term/` - JSON files (weekly tasks/preferences)
  - `short_term/` - Temporary session data

## ⚙️ Configuration

| Parameter | Default | Description |
|-----------|---------|-------------|
| `dataDir` | `~/.openclaw/data/memory` | Data storage directory |
| `shortTermTTL` | 1 hour | Session memory retention |
| `mediumTermTTL` | 7 days | Weekly memory retention |
| `vectorDimension` | 384 | Vector embedding size |
| `maxVectorResults` | 10 | Max search results |

## 🔧 API Reference

### save(userId, type, content, metadata)
Save a new memory.

```javascript
await memory.save('user_123', 'preference', '喜欢简洁的设计', {
  category: 'design',
  confidence: 0.9
});
```

### retrieve(userId, query, options)
Search memories using semantic search.

```javascript
const results = await memory.retrieve('user_123', '设计风格', {
  type: 'preference',
  limit: 5,
  tiers: ['medium', 'long']
});
```

### getUserMemories(userId, type)
Get all memories for a user.

```javascript
const all = await memory.getUserMemories('user_123');
const prefs = await memory.getUserMemories('user_123', 'preference');
```

### delete(userId, memoryId)
Delete a specific memory.

### clearExpired()
Clean up old/expired memories.

### getStats(userId)
Get memory statistics.

## 🧠 Memory Types

| Type | Tier | Use Case |
|------|------|----------|
| `user_profile` | Long | Basic user info |
| `preference` | Medium/Long | Likes/dislikes |
| `habit` | Medium | Behavioral patterns |
| `project` | Long | Past projects |
| `important_fact` | Long | Key facts to remember |
| `context` | Short | Current task state |

## 🔒 Privacy

- ✅ All data stored locally
- ✅ No external servers
- ✅ User data isolation
- ✅ Optional data encryption

## 📝 Example Conversation

**User:** "我的PPT喜欢用蓝色主题"

**Agent (with Memory):**
```javascript
// Save preference
await memory.save(userId, 'preference', 'PPT使用蓝色主题', {
  context: '讨论设计偏好时提到',
  confidence: 0.8
});
```

**Later session:**

**User:** "帮我做个方案PPT"

**Agent:**
```javascript
// Retrieve relevant context
const prefs = await memory.retrieve(userId, 'PPT 主题 颜色');
// Found: "PPT使用蓝色主题"
// → Generate PPT with blue theme automatically
```

## 🐛 Troubleshooting

**Vector search not working?**
- FAISS requires native compilation
- Falls back to keyword search automatically

**Memory not found after save?**
- Check userId is consistent
- Verify memory type/tier

**Performance issues?**
- Run `memory.clearExpired()` periodically
- Limit total memories with importance filtering

## 📦 Dependencies

- `better-sqlite3` - Local database
- `faiss-node` - Vector similarity search
- `uuid` - Unique ID generation

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

MIT License

---

**Built with ❤️ for OpenClaw users**
