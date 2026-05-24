import { SAMPLE_HR_POLICY } from '../data/sampleHRPolicy';

const K = {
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

function persist(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getSettings() {
  return load(K.SETTINGS, {
    companyName: 'Your Company',
    hrAdminPin: '1234',
    chatbotName: 'HR Assistant',
    welcomeMessage: "Hello! I'm your HR Assistant. I'm here to help you understand our HR policies — no question is too small. What would you like to know?",
  });
}
export function saveSettings(s) { persist(K.SETTINGS, s); }

export function getApiKey() { return localStorage.getItem(K.API_KEY) || ''; }
export function saveApiKey(key) { localStorage.setItem(K.API_KEY, key); }

export function getPolicy() {
  return load(K.POLICY, {
    content: SAMPLE_HR_POLICY,
    version: 1,
    uploadedAt: new Date().toISOString(),
    filename: 'sample-hr-policy.txt',
  });
}
export function savePolicy({ content, filename }) {
  const current = getPolicy();
  const policy = { content, version: (current.version || 0) + 1, uploadedAt: new Date().toISOString(), filename: filename || 'hr-policy.txt' };
  persist(K.POLICY, policy);
  return policy;
}

export function getConversations() { return load(K.CONVERSATIONS, []); }
export function getConversationById(id) { return getConversations().find(c => c.id === id) || null; }

function extractTags(messages) {
  const text = messages.filter(m => m.role === 'employee').map(m => m.content.toLowerCase()).join(' ');
  const map = {
    'Leave & Time Off': ['leave', 'vacation', 'holiday', 'sick', 'maternity', 'paternity', 'bereavement', 'time off', 'absence'],
    'Salary & Pay': ['salary', 'pay', 'payslip', 'bonus', 'increment', 'raise', 'compensation', 'overtime'],
    'Benefits': ['insurance', 'medical', 'dental', 'optical', 'provident', 'retirement', 'training budget'],
    'Remote Work': ['remote', 'work from home', 'wfh', 'hybrid', 'home office'],
    'Performance': ['performance', 'appraisal', 'review', 'pip', 'rating', 'promotion'],
    'Code of Conduct': ['conduct', 'harassment', 'discrimination', 'dress code', 'social media'],
    'Grievance': ['grievance', 'complaint', 'appeal', 'dispute'],
    'Termination': ['resign', 'termination', 'fired', 'notice', 'exit', 'redundancy'],
    'Working Hours': ['hours', 'schedule', 'core hours', 'attendance', 'late'],
  };
  const matched = Object.entries(map).filter(([, kws]) => kws.some(k => text.includes(k))).map(([t]) => t);
  return matched.length ? matched : ['General Policy'];
}

export function createConversation(employeeName) {
  const conv = { id: `conv_${Date.now()}`, employeeName, startedAt: new Date().toISOString(), lastMessageAt: new Date().toISOString(), messages: [], ticketRaised: false, ticketId: null, satisfaction: null, tags: [] };
  const all = getConversations();
  all.unshift(conv);
  persist(K.CONVERSATIONS, all);
  return conv;
}

export function addMessage(conversationId, role, content) {
  const all = getConversations();
  const idx = all.findIndex(c => c.id === conversationId);
  if (idx < 0) return null;
  const msg = { id: `msg_${Date.now()}`, role, content, timestamp: new Date().toISOString() };
  all[idx].messages.push(msg);
  all[idx].lastMessageAt = msg.timestamp;
  all[idx].tags = extractTags(all[idx].messages);
  persist(K.CONVERSATIONS, all);
  return msg;
}

export function setConversationSatisfaction(conversationId, satisfaction) {
  const all = getConversations();
  const idx = all.findIndex(c => c.id === conversationId);
  if (idx < 0) return;
  all[idx].satisfaction = satisfaction;
  persist(K.CONVERSATIONS, all);
}

export function markConversationTicket(conversationId, ticketId) {
  const all = getConversations();
  const idx = all.findIndex(c => c.id === conversationId);
  if (idx < 0) return;
  all[idx].ticketRaised = true;
  all[idx].ticketId = ticketId;
  persist(K.CONVERSATIONS, all);
}

export function getTickets() { return load(K.TICKETS, []); }

export function createTicket({ conversationId, employeeName, subject, description, priority = 'medium' }) {
  const ticket = { id: `ticket_${Date.now()}`, conversationId, employeeName, subject, description, status: 'open', priority, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), hrResponse: null, hrRespondedAt: null, hrRespondedBy: null };
  const all = getTickets();
  all.unshift(ticket);
  persist(K.TICKETS, all);
  markConversationTicket(conversationId, ticket.id);
  return ticket;
}

export function updateTicket(ticketId, updates) {
  const all = getTickets();
  const idx = all.findIndex(t => t.id === ticketId);
  if (idx < 0) return null;
  all[idx] = { ...all[idx], ...updates, updatedAt: new Date().toISOString() };
  persist(K.TICKETS, all);
  return all[idx];
}

const TOPIC_COLORS = {
  'Leave & Time Off': '#3b82f6', 'Salary & Pay': '#10b981', 'Benefits': '#8b5cf6',
  'Remote Work': '#f59e0b', 'Performance': '#ec4899', 'Code of Conduct': '#ef4444',
  'Grievance': '#f97316', 'Termination': '#6b7280', 'Working Hours': '#06b6d4', 'General Policy': '#94a3b8',
};
export { TOPIC_COLORS };

export function getAnalytics() {
  const conversations = getConversations();
  const tickets = getTickets();
  const now = new Date();
  const totalConversations = conversations.length;
  const totalTickets = tickets.length;
  const openTickets = tickets.filter(t => t.status === 'open').length;
  const resolvedTickets = tickets.filter(t => t.status === 'resolved').length;
  const inProgressTickets = tickets.filter(t => t.status === 'in-progress').length;
  const satisfied = conversations.filter(c => c.satisfaction === 'satisfied').length;
  const unsatisfied = conversations.filter(c => c.satisfaction === 'unsatisfied').length;
  const rated = satisfied + unsatisfied;
  const satisfactionRate = rated > 0 ? Math.round((satisfied / rated) * 100) : null;
  const topicCounts = {};
  conversations.forEach(c => (c.tags || []).forEach(t => { topicCounts[t] = (topicCounts[t] || 0) + 1; }));
  const topTopics = Object.entries(topicCounts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([topic, count]) => ({ topic, count, color: TOPIC_COLORS[topic] || '#94a3b8' }));
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now); d.setDate(d.getDate() - (6 - i));
    const ds = d.toISOString().split('T')[0];
    return { date: d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' }), conversations: conversations.filter(c => c.startedAt.startsWith(ds)).length, tickets: tickets.filter(t => t.createdAt.startsWith(ds)).length };
  });
  const avgMessages = totalConversations > 0 ? Math.round(conversations.reduce((s, c) => s + (c.messages.length || 0), 0) / totalConversations * 10) / 10 : 0;
  return { totalConversations, totalTickets, openTickets, resolvedTickets, inProgressTickets, satisfied, unsatisfied, rated, satisfactionRate, topTopics, last7Days, avgMessages };
}
