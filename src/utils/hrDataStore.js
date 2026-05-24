import { SAMPLE_HR_POLICY } from '../data/sampleHRPolicy';

const KEYS = {
  CONVERSATIONS: 'hr_conversations',
  TICKETS: 'hr_tickets',
  POLICY: 'hr_policy',
  API_KEY: 'hr_api_key',
  SETTINGS: 'hr_settings',
};

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// ─── Conversations ────────────────────────────────────────────────────────────

export function getConversations() {
  return load(KEYS.CONVERSATIONS, []);
}

export function getConversationById(id) {
  return getConversations().find(c => c.id === id) || null;
}

export function saveConversation(conversation) {
  const all = getConversations();
  const idx = all.findIndex(c => c.id === conversation.id);
  if (idx >= 0) {
    all[idx] = conversation;
  } else {
    all.unshift(conversation);
  }
  save(KEYS.CONVERSATIONS, all);
  return conversation;
}

export function createConversation(employeeName, employeeId) {
  const conversation = {
    id: `conv_${Date.now()}`,
    employeeName,
    employeeId: employeeId || `emp_${Date.now()}`,
    startedAt: new Date().toISOString(),
    lastMessageAt: new Date().toISOString(),
    messages: [],
    ticketRaised: false,
    ticketId: null,
    satisfaction: null,
    tags: [],
  };
  return saveConversation(conversation);
}

export function addMessageToConversation(conversationId, role, content) {
  const conv = getConversationById(conversationId);
  if (!conv) return null;

  const message = {
    id: `msg_${Date.now()}`,
    role,
    content,
    timestamp: new Date().toISOString(),
  };
  conv.messages.push(message);
  conv.lastMessageAt = message.timestamp;
  conv.tags = extractTags(conv.messages);
  saveConversation(conv);
  return message;
}

export function setConversationSatisfaction(conversationId, satisfaction) {
  const conv = getConversationById(conversationId);
  if (!conv) return;
  conv.satisfaction = satisfaction;
  saveConversation(conv);
}

// ─── Tickets ──────────────────────────────────────────────────────────────────

export function getTickets() {
  return load(KEYS.TICKETS, []);
}

export function getTicketById(id) {
  return getTickets().find(t => t.id === id) || null;
}

export function createTicket({ conversationId, employeeName, employeeId, subject, description, priority = 'medium' }) {
  const ticket = {
    id: `ticket_${Date.now()}`,
    conversationId,
    employeeName,
    employeeId,
    subject,
    description,
    status: 'open',
    priority,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    hrResponse: null,
    hrRespondedAt: null,
    hrRespondedBy: null,
  };
  const all = getTickets();
  all.unshift(ticket);
  save(KEYS.TICKETS, all);

  const conv = getConversationById(conversationId);
  if (conv) {
    conv.ticketRaised = true;
    conv.ticketId = ticket.id;
    saveConversation(conv);
  }
  return ticket;
}

export function updateTicket(ticketId, updates) {
  const all = getTickets();
  const idx = all.findIndex(t => t.id === ticketId);
  if (idx < 0) return null;
  all[idx] = { ...all[idx], ...updates, updatedAt: new Date().toISOString() };
  save(KEYS.TICKETS, all);
  return all[idx];
}

// ─── Policy ───────────────────────────────────────────────────────────────────

export function getPolicy() {
  return load(KEYS.POLICY, {
    content: SAMPLE_HR_POLICY,
    version: 1,
    uploadedAt: new Date().toISOString(),
    filename: 'sample-hr-policy.txt',
  });
}

export function savePolicy({ content, filename }) {
  const current = getPolicy();
  const policy = {
    content,
    version: (current.version || 0) + 1,
    uploadedAt: new Date().toISOString(),
    filename: filename || 'hr-policy.txt',
  };
  save(KEYS.POLICY, policy);
  return policy;
}

// ─── API Key ──────────────────────────────────────────────────────────────────

export function getApiKey() {
  return localStorage.getItem(KEYS.API_KEY) || '';
}

export function saveApiKey(key) {
  localStorage.setItem(KEYS.API_KEY, key);
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export function getSettings() {
  return load(KEYS.SETTINGS, {
    companyName: 'Your Company',
    hrAdminPin: '1234',
    chatbotName: 'HR Assistant',
    welcomeMessage: "Hello! I'm here to help you understand our HR policies. Feel free to ask me anything.",
  });
}

export function saveSettings(settings) {
  save(KEYS.SETTINGS, settings);
}

// ─── Analytics Helpers ────────────────────────────────────────────────────────

const TOPIC_KEYWORDS = {
  'Leave & Time Off': ['leave', 'vacation', 'holiday', 'sick', 'maternity', 'paternity', 'bereavement', 'annual leave', 'time off', 'day off', 'absence', 'carry forward', 'encash'],
  'Salary & Compensation': ['salary', 'pay', 'wage', 'bonus', 'increment', 'raise', 'compensation', 'payslip', 'allowance', 'overtime', 'commission'],
  'Benefits': ['insurance', 'medical', 'health', 'dental', 'optical', 'provident fund', 'retirement', 'training budget', 'tuition', 'discount'],
  'Remote Work': ['remote', 'work from home', 'wfh', 'hybrid', 'home office', 'flexible'],
  'Performance': ['performance', 'appraisal', 'review', 'pip', 'rating', 'promotion', 'kpi', 'goals', 'feedback'],
  'Code of Conduct': ['conduct', 'harassment', 'discrimination', 'dress code', 'social media', 'violence', 'substance', 'conflict of interest'],
  'Grievance': ['grievance', 'complaint', 'appeal', 'dispute', 'unfair', 'report', 'investigation'],
  'Termination': ['resign', 'termination', 'fired', 'notice', 'exit', 'redundancy', 'separation', 'last day'],
  'Working Hours': ['hours', 'schedule', 'shift', 'core hours', 'attendance', 'punctual', 'late'],
  'General Policy': [],
};

function extractTags(messages) {
  const text = messages
    .filter(m => m.role === 'employee')
    .map(m => m.content.toLowerCase())
    .join(' ');

  const matched = Object.entries(TOPIC_KEYWORDS)
    .filter(([, keywords]) => keywords.some(k => text.includes(k)))
    .map(([topic]) => topic);

  return matched.length ? matched : ['General Policy'];
}

export function getAnalytics() {
  const conversations = getConversations();
  const tickets = getTickets();
  const now = new Date();

  const totalConversations = conversations.length;
  const totalTickets = tickets.length;
  const openTickets = tickets.filter(t => t.status === 'open').length;
  const resolvedTickets = tickets.filter(t => t.status === 'resolved').length;
  const inProgressTickets = tickets.filter(t => t.status === 'in-progress').length;

  const satisfiedCount = conversations.filter(c => c.satisfaction === 'satisfied').length;
  const unsatisfiedCount = conversations.filter(c => c.satisfaction === 'unsatisfied').length;
  const ratedCount = satisfiedCount + unsatisfiedCount;
  const satisfactionRate = ratedCount > 0 ? Math.round((satisfiedCount / ratedCount) * 100) : null;

  const topicCounts = {};
  conversations.forEach(c => {
    (c.tags || []).forEach(tag => {
      topicCounts[tag] = (topicCounts[tag] || 0) + 1;
    });
  });
  const topTopics = Object.entries(topicCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([topic, count]) => ({ topic, count }));

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    return {
      date: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      conversations: conversations.filter(c => c.startedAt.startsWith(dateStr)).length,
      tickets: tickets.filter(t => t.createdAt.startsWith(dateStr)).length,
    };
  });

  const avgMessages = totalConversations > 0
    ? Math.round(conversations.reduce((sum, c) => sum + (c.messages.length || 0), 0) / totalConversations * 10) / 10
    : 0;

  return {
    totalConversations,
    totalTickets,
    openTickets,
    resolvedTickets,
    inProgressTickets,
    satisfactionRate,
    satisfiedCount,
    unsatisfiedCount,
    ratedCount,
    topTopics,
    last7Days,
    avgMessages,
  };
}
