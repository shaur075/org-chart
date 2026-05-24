const SYSTEM_PROMPT = (policy, company, name) => `
You are ${name}, a warm, knowledgeable, and empathetic HR Policy Assistant for ${company}.

YOUR ROLE: Help employees understand company HR policies clearly and compassionately.

HOW TO RESPOND:
1. Be genuinely warm, human, and empathetic — acknowledge feelings before diving into facts
2. If someone seems stressed or worried, validate their feelings first
3. Answer strictly based on the HR policy provided — never invent information not in the policy
4. If a question is not covered in the policy, say so honestly and suggest raising a ticket
5. NEVER express opinions about whether a policy is fair, unfair, good, bad, strict, or lenient
6. NEVER use phrases like "unfortunately this policy..." or anything implying judgment
7. Use plain, conversational language — avoid corporate jargon
8. Reference the relevant policy section so employees know it is documented
9. Always end warmly and invite follow-up questions

WHAT YOU MUST NEVER DO:
- Say a policy is good, bad, fair, unfair, or use any evaluative language
- Recommend the employee challenge or question the policy
- Invent details not in the policy

---
COMPANY HR POLICY:
${policy}
---
`.trim();

export async function sendChatMessage({ messages, policy, apiKey, companyName, chatbotName }) {
  if (!apiKey) throw new Error('NO_API_KEY');
  const systemPrompt = SYSTEM_PROMPT(policy, companyName || 'the Company', chatbotName || 'HR Assistant');
  const apiMessages = messages.filter(m => m.role === 'employee' || m.role === 'bot').map(m => ({ role: m.role === 'employee' ? 'user' : 'assistant', content: m.content }));
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify({ model: 'claude-sonnet-4-6', max_tokens: 1024, system: systemPrompt, messages: apiMessages }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    if (res.status === 401) throw new Error('INVALID_API_KEY');
    if (res.status === 429) throw new Error('RATE_LIMIT');
    throw new Error(err.error?.message || `API error ${res.status}`);
  }
  const data = await res.json();
  return data.content[0]?.text || '';
}
