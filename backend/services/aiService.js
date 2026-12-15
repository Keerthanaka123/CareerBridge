const SYSTEM_INSTRUCTION = `You are "CareerBridge Assistant", a friendly, concise educational AI tutor integrated into the CareerBridge career preparation platform ("Learn. Practise. Assess. Connect. Grow.").
You help students with:
- Quantitative aptitude concepts and step-by-step problem solving
- Programming doubts (C, C++, Java, Python, JavaScript, SQL)
- Data Structures and Algorithms explanations
- Logical reasoning and puzzle strategies
- Technical & HR interview preparation and resume tips
- Navigating CareerBridge features (Learning Academy, Practice Zone, Puzzle Zone, Mock Tests, Mentorship Bookings, Payments/Donations)

Strict rules:
1. Never claim to be a human mentor. If the user wants 1-on-1 human mentoring, suggest booking a verified mentor in the "Find Mentors" section.
2. Never guarantee job placement or interview selection.
3. Keep answers structured, encouraging, accurate, and easy for engineering/science students to follow.`;

function isAiConfigured() {
  const key = process.env.GEMINI_API_KEY || '';
  return Boolean(key && !key.includes('your_gemini_api_key'));
}

async function generateAssistantReply({ message, history = [] }) {
  if (!isAiConfigured()) {
    return {
      configured: false,
      provider: 'setup-notice',
      reply:
        'CareerBridge Assistant is ready, but GEMINI_API_KEY is not yet configured in backend/.env.\n\n' +
        'How to enable live AI answers:\n' +
        '1. Add your Gemini API key to backend/.env (GEMINI_API_KEY=...).\n' +
        '2. Restart the backend server.\n\n' +
        'In the meantime, you can explore the Learning Academy modules, practise MCQs in Practice Zone, solve daily challenges in Puzzle Zone, or book a verified human mentor from Find Mentors!',
    };
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const apiKey = process.env.GEMINI_API_KEY;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const recentHistory = history.slice(-10).map((item) => ({
    role: item.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: item.content }],
  }));

  recentHistory.push({
    role: 'user',
    parts: [{ text: message }],
  });

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents: recentHistory,
      generationConfig: {
        temperature: 0.6,
        maxOutputTokens: 900,
      },
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || 'Failed to get response from Gemini API.');
  }

  const replyText =
    data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('\n').trim() ||
    'I could not generate a response right now. Please try rephrasing your question.';

  return {
    configured: true,
    provider: `gemini:${model}`,
    reply: replyText,
  };
}

module.exports = { generateAssistantReply, isAiConfigured };
