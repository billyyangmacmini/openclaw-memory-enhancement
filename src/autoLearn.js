/**
 * Auto-Learning Module
 * 
 * Automatically extracts preferences and patterns from conversations
 * - Preference detection
 * - Habit recognition
 * - Interest extraction
 * - Context learning
 */

class AutoLearn {
  constructor() {
    // Patterns for detecting preferences
    this.preferencePatterns = {
      positive: [
        /喜欢|爱|偏好|倾向于|想(要|吃|喝|做)|中意|钟爱|欣赏|满意/,
        /不(喜欢|爱|想)|讨庆|讨厌|排斥|拒绝|避免|没兴趣/
      ],
      intensity: [
        /非常|特别|十分|超级|极|太|格外/
      ]
    };

    // Patterns for detecting habits
    this.habitPatterns = [
      /每天|经常|总是|通常|习惯|规律|定时|固定/,
      /早上|中午|晚上|睡前|起床|吃饭|下班|周末/
    ];

    // Patterns for detecting facts
    this.factPatterns = [
      /我是|我的|在(北京|上海|广州|深圳|杭州)|工作|住|有/,
      /是(一个|名|位)|担任|任职|从事/
    ];
  }

  /**
   * Analyze a message and extract learnable items
   */
  analyzeMessage(message, userId) {
    const extracted = [];

    // Extract preferences
    const preferences = this._extractPreferences(message);
    preferences.forEach(p => {
      extracted.push({
        userId,
        type: 'preference',
        content: p.text,
        metadata: {
          source: 'auto_learn',
          context: this._extractContext(message, 50),
          confidence: p.confidence,
          sentiment: p.sentiment,
          extractedAt: new Date().toISOString()
        }
      });
    });

    // Extract habits
    const habits = this._extractHabits(message);
    habits.forEach(h => {
      extracted.push({
        userId,
        type: 'habit',
        content: h.text,
        metadata: {
          source: 'auto_learn',
          context: this._extractContext(message, 50),
          confidence: h.confidence,
          extractedAt: new Date().toISOString()
        }
      });
    });

    // Extract facts
    const facts = this._extractFacts(message);
    facts.forEach(f => {
      extracted.push({
        userId,
        type: 'important_fact',
        content: f.text,
        metadata: {
          source: 'auto_learn',
          context: this._extractContext(message, 100),
          confidence: f.confidence,
          extractedAt: new Date().toISOString()
        }
      });
    });

    return extracted;
  }

  /**
   * Extract preferences from message
   */
  _extractPreferences(message) {
    const preferences = [];
    const sentences = message.split(/[。！？\n]/);

    sentences.forEach(sentence => {
      sentence = sentence.trim();
      if (sentence.length < 3) return;

      const hasPositive = this.preferencePatterns.positive[0].test(sentence);
      const hasNegative = this.preferencePatterns.positive[1].test(sentence);
      const hasIntense = this.preferencePatterns.intensity.some(p => p.test(sentence));

      if (hasPositive || hasNegative) {
        const preference = this._extractPreferenceText(sentence);
        if (preference && !this._isGenericStatement(preference)) {
          preferences.push({
            text: preference,
            sentiment: hasNegative ? 'negative' : 'positive',
            confidence: hasIntense ? 0.9 : 0.7
          });
        }
      }
    });

    return preferences;
  }

  /**
   * Extract habit text from a sentence
   */
  _extractHabitText(sentence) {
    const match = sentence.match(/每天|经常|总是|通常|习惯|规律|定时|固定/);
    if (match) {
      const idx = match.index;
      const before = sentence.substring(0, idx + match[0].length).trim();
      const after = sentence.substring(idx).trim();
      
      const combined = `${before}${after}`.substring(0, 40).trim();
      return combined.length > 5 ? combined : null;
    }
    return null;
  }

  /**
   * Extract preference text from a sentence
   */
  _extractPreferenceText(sentence) {
    const prefKeywords = ['喜欢', '爱', '偏好', '想', '中意', '钟爱', '欣赏'];
    
    for (const keyword of prefKeywords) {
      const idx = sentence.indexOf(keyword);
      if (idx !== -1) {
        const before = sentence.substring(0, idx).trim();
        const after = sentence.substring(idx).trim();
        
        let extracted = after.substring(0, Math.min(20, after.length)).trim();
        
        if (extracted.length < 2 && before.length > 0) {
          const beforeWords = before.split(/\s+/);
          extracted = beforeWords.slice(-3).join('') + keyword;
        }
        
        extracted = extracted.replace(/[，。！？、]/g, '').trim();
        
        if (extracted.length > 1 && extracted.length < 50) {
          return extracted;
        }
      }
    }
    return null;
  }

  /**
   * Extract habits from message
   */
  _extractHabits(message) {
    const habits = [];
    const sentences = message.split(/[。！？\n]/);

    sentences.forEach(sentence => {
      const hasHabitKeyword = this.habitPatterns.some(p => p.test(sentence));
      
      if (hasHabitKeyword) {
        const habit = this._extractHabitText(sentence);
        if (habit && !this._isGenericStatement(habit)) {
          habits.push({
            text: habit,
            confidence: 0.75
          });
        }
      }
    });

    return habits;
  }

  /**
   * Extract facts from message
   */
  _extractFacts(message) {
    const facts = [];
    const sentences = message.split(/[。！？\n]/);

    sentences.forEach(sentence => {
      const hasFactKeyword = this.factPatterns.some(p => p.test(sentence));
      
      if (hasFactKeyword) {
        const fact = this._extractFactText(sentence);
        if (fact && this._isLikelyFact(fact)) {
          facts.push({
            text: fact,
            confidence: 0.65
          });
        }
      }
    });

    return facts;
  }

  /**
   * Extract fact text from a sentence
   */
  _extractFactText(sentence) {
    const cleaned = sentence
      .replace(/^[我你他她它]/, '')
      .replace(/是的|对的|没错/gi, '')
      .trim();

    if (cleaned.length > 5 && cleaned.length < 100) {
      return cleaned;
    }
    return null;
  }

  /**
   * Extract surrounding context
   */
  _extractContext(message, length) {
    const maxLength = Math.min(length, message.length);
    return message.substring(0, maxLength).trim() + (message.length > maxLength ? '...' : '');
  }

  /**
   * Check if statement is too generic
   */
  _isGenericStatement(text) {
    const genericPatterns = [
      /你好|谢谢|再见|是的|对的|没错|^.{1,2}$/
    ];

    return genericPatterns.some(p => p.test(text.toLowerCase()));
  }

  /**
   * Check if text is likely a fact
   */
  _isLikelyFact(text) {
    const factualPatterns = [
      /我是|我在|我有|我住|我工作/,
      /在(北京|上海|广州|深圳|杭州)/,
      /是一个|是一名|是一位/
    ];

    return factualPatterns.some(p => p.test(text));
  }

  /**
   * Analyze conversation for patterns
   */
  analyzeConversation(messages, userId) {
    const patterns = {
      topics: new Set(),
      keywords: new Set(),
      suggestedTypes: []
    };

    messages.forEach(msg => {
      this._extractTopics(msg.content).forEach(t => patterns.topics.add(t));
      this._extractKeywords(msg.content).forEach(k => patterns.keywords.add(k));
    });

    if (patterns.keywords.size > 0) {
      patterns.suggestedTypes.push({ type: 'context', reason: 'Multiple topics discussed' });
    }

    return {
      topics: Array.from(patterns.topics),
      keywords: Array.from(patterns.keywords),
      suggestedTypes: patterns.suggestedTypes
    };
  }

  /**
   * Extract topics from text
   */
  _extractTopics(text) {
    const topics = [];
    const topicPatterns = [/关于(.+?)的/gi, /讨论(.+?)[，。]/g];

    topicPatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) {
        matches.forEach(m => {
          const topic = m.replace(/(关于|讨论|：)/g, '').trim();
          if (topic.length > 2 && topic.length < 20) {
            topics.push(topic);
          }
        });
      }
    });
    return topics;
  }

  /**
   * Extract keywords from text
   */
  _extractKeywords(text) {
    const keywords = [];
    const stopWords = ['的', '了', '是', '在', '我', '你', '他', '她', '它', '和', '与', '及', '等'];

    const words = text.split(/[\s,，。！？]/);
    words.forEach(word => {
      const cleaned = word.trim().toLowerCase();
      if (cleaned.length > 1 && !stopWords.includes(cleaned)) {
        keywords.push(cleaned);
      }
    });
    return keywords;
  }
}

module.exports = { AutoLearn };
