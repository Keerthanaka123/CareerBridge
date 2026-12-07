const config = require('../config/env');

const SYSTEM_INSTRUCTION = `You are CareerBridge Assistant, a helpful, friendly, and educational AI study and career-preparation assistant for the CareerBridge platform ("Learn. Practise. Assess. Connect. Grow.").
You help students with:
- Quantitative aptitude, percentages, probability, ratios, and problem solving
- Programming concepts (C, C++, Java, Python, JavaScript) and Data Structures & Algorithms
- Logical reasoning and puzzle hints
- Technical and HR interview preparation and resume improvement tips
- Navigating CareerBridge features (Learning Academy, Practice Zone, Puzzle Zone, Mock Tests, Find Mentors, Payments & Donations)

Important boundaries:
- Never claim to be a human mentor or CareerBridge staff member.
- Never promise or guarantee job placements, internships, or interview outcomes.
- Keep answers concise, structured, and encouraging.`;

/**
 * Call the configured LLM provider (Gemini API by default).
 * Returns a clear configuration warning if the API key is not set.
 */
async function generateAssistantReply({ userMessage, history = [] }) {
  if (!config.ai.isConfigured) {
    return {
      configured: false,
      reply:
        'AI Chatbot Setup Notice: GEMINI_API_KEY is not configured in backend/.env yet. Once an administrator adds a valid Gemini API key, CareerBridge Assistant will provide live AI responses. Meanwhile, you can explore the Learning Academy, Practice Zone, Puzzle Zone, or book a verified human Mentor!',
    };
  }

  const contents = [];
  const recentHistory = history.slice(-10);
  for (const item of recentHistory) {
    contents.push({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.content }],
    });
  }
  contents.push({
    role: 'user',
    parts: [{ text: userMessage }],
  });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    config.ai.geminiModel
  )}:generateContent?key=${encodeURIComponent(config.ai.geminiApiKey)}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents,
      generationConfig: {
        temperature: 0.6,
        maxOutputTokens: 700,
      },
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    const errMessage = data?.error?.message || 'Unable to reach AI provider';
    throw new Error(errMessage);
  }

  const replyText =
    data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('\n').trim() ||
    'I could not generate a response right now. Please try rephrasing your question.';

  return {
    configured: true,
    reply: replyText,
  };
}

module.exports = { generateAssistantReply };
