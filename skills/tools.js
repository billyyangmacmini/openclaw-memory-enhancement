/**
 * Memory Enhancement Tools for OpenClaw
 * 
 * These tools are automatically loaded when the skill is enabled.
 */

const {
  initializeMemory,
  getMemorySystem,
  rememberPreference,
  rememberProject,
  recall,
  getUserSummary,
  learnFromConversation
} = require('./index');

/**
 * Tool definitions for OpenClaw agent
 */
const memoryTools = [
  {
    name: 'memory_save_preference',
    description: 'Save a user preference to long-term memory',
    parameters: {
      type: 'object',
      properties: {
        userId: {
          type: 'string',
          description: 'User identifier'
        },
        preference: {
          type: 'string',
          description: 'The preference to remember'
        },
        context: {
          type: 'string',
          description: 'Context where this preference was mentioned'
        }
      },
      required: ['userId', 'preference']
    },
    handler: async (args) => {
      const result = await rememberPreference(args.userId, args.preference, args.context);
      return { success: true, memoryId: result.id };
    }
  },
  {
    name: 'memory_save_project',
    description: 'Save project context to track progress',
    parameters: {
      type: 'object',
      properties: {
        userId: {
          type: 'string',
          description: 'User identifier'
        },
        projectName: {
          type: 'string',
          description: 'Name of the project'
        },
        status: {
          type: 'string',
          description: 'Current status or progress'
        },
        nextStep: {
          type: 'string',
          description: 'Next step to take'
        }
      },
      required: ['userId', 'projectName', 'status']
    },
    handler: async (args) => {
      const result = await rememberProject(args.userId, args.projectName, args.status, args.nextStep);
      return { success: true, memoryId: result.id };
    }
  },
  {
    name: 'memory_recall',
    description: 'Recall relevant memories using semantic search',
    parameters: {
      type: 'object',
      properties: {
        userId: {
          type: 'string',
          description: 'User identifier'
        },
        query: {
          type: 'string',
          description: 'What to search for'
        },
        type: {
          type: 'string',
          description: 'Filter by memory type (optional)'
        },
        limit: {
          type: 'number',
          description: 'Max results (default: 10)'
        }
      },
      required: ['userId', 'query']
    },
    handler: async (args) => {
      const results = await recall(args.userId, args.query, {
        type: args.type,
        limit: args.limit || 10
      });
      return { results };
    }
  },
  {
    name: 'memory_get_summary',
    description: 'Get a summary of all memories for a user',
    parameters: {
      type: 'object',
      properties: {
        userId: {
          type: 'string',
          description: 'User identifier'
        }
      },
      required: ['userId']
    },
    handler: async (args) => {
      const summary = await getUserSummary(args.userId);
      return summary;
    }
  },
  {
    name: 'memory_learn',
    description: 'Automatically learn from a conversation message',
    parameters: {
      type: 'object',
      properties: {
        userId: {
          type: 'string',
          description: 'User identifier'
        },
        message: {
          type: 'string',
          description: 'The message to analyze and learn from'
        }
      },
      required: ['userId', 'message']
    },
    handler: async (args) => {
      const saved = await learnFromConversation(args.userId, args.message);
      return { learned: saved.length, memories: saved };
    }
  }
];

module.exports = {
  memoryTools,
  initializeMemory,
  getMemorySystem,
  rememberPreference,
  rememberProject,
  recall,
  getUserSummary,
  learnFromConversation
};
