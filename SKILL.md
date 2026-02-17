# OpenClaw Memory Enhancement Skill

## Overview

This skill adds long-term memory capability to OpenClaw agents, enabling persistent user preferences, project history, and contextual memory across sessions.

## Installation

Copy to OpenClaw skills directory:
```bash
cp -r openclaw-memory-enhancement ~/.openclaw/skills/
```

The skill will be automatically discovered by OpenClaw.

## Quick Start

### Basic Usage

```javascript
const { initializeMemory, rememberPreference, recall } = require('~/.openclaw/skills/memory-enhancement');

// Initialize (call once at agent startup)
await initializeMemory({
  dataDir: '~/.openclaw/data/memory',
  shortTermTTL: 3600000,      // 1 hour
  mediumTermTTL: 604800000    // 7 days
});
```

### Save User Preferences

```javascript
// Remember a preference
await rememberPreference('user_123', '喜欢蓝色主题', 'PPT设计讨论');

// Remember project context
await rememberProject('user_123', 'AI助手开发', '已完成对话模块', '下一步集成Tavily搜索');
```

### Retrieve Memories

```javascript
// Semantic search
const results = await recall('user_123', '设计风格偏好');
results.forEach(r => {
  console.log(`[${r.type}] ${r.content} (relevance: ${r.relevance})`);
});
```

### Get User Summary

```javascript
const summary = await getUserSummary('user_123');
console.log(`Total memories: ${summary.totalMemories}`);
console.log(`Preferences: ${summary.preferences.length}`);
console.log(`Projects: ${summary.projects.length}`);
```

### Auto-Learning

```javascript
// Automatically extract and save preferences from conversation
const learned = await learnFromConversation('user_123', '我今天喝了咖啡，不加糖');
console.log(`Learned ${learned.learned} new memories`);
```

## Available Tools

| Tool | Description |
|------|-------------|
| `memory_save_preference` | Save a user preference |
| `memory_save_project` | Save project context |
| `memory_recall` | Search memories with semantic search |
| `memory_get_summary` | Get user memory summary |
| `memory_learn` | Auto-learn from messages |

## Configuration

```javascript
{
  dataDir: '~/.openclaw/data/memory',  // Storage location
  shortTermTTL: 3600000,               // Session memory TTL (ms)
  mediumTermTTL: 604800000,            // Medium-term TTL (ms)
  vectorDimension: 384,                 // Embedding dimension
  maxVectorResults: 10                 // Max search results
}
```

## Memory Types

| Type | Tier | Use Case |
|------|------|----------|
| `preference` | Medium/Long | User likes/dislikes |
| `habit` | Medium | Behavioral patterns |
| `project` | Long | Project history |
| `important_fact` | Long | Key facts to remember |
| `context` | Short | Current task state |

## Files

- `index.js` - Skill entry point
- `tools.js` - OpenClaw tool definitions
- `skill.json` - Skill metadata
