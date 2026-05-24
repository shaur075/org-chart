import React, { useState, useEffect, useRef } from 'react';
import {
  BarChart2, MessageSquare, Ticket, FileText, Settings,
  Lock, TrendingUp, Users, CheckCircle, Clock, AlertCircle,
  Send, Upload, Eye, EyeOff, ChevronDown, ChevronRight,
  RefreshCw, Download, X,
} from 'lucide-react';
import {
  getConversations,
  getTickets,
  updateTicket,
  getPolicy,
  savePolicy,
  getApiKey,
  saveApiKey,
  getSettings,
  saveSettings,
  getAnalytics,
} from '../../utils/hrDataStore';
import { extractTextFromPDF } from '../../utils/pdfExtractor';

// ─── Lock Screen ──────────────────────────────────────────────────────────────

function LockScreen({ onUnlock }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const settings = getSettings();

  const tryUnlock = () => {
    if (pin === settings.hrAdminPin) {
      onUnlock();
    } else {
      setError('Incorrect PIN. Please try again.');
      setPin('');
    }
  };

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      height: 'calc(100vh - 180px)', minHeight: 400,
    }}>
      <div style={{
        background: 'white', borderRadius: 20, padding: 40, width: 340,
        boxShadow: '0 8px 40px rgba(0,0,0,0.1)', textAlign: 'center',
        border: '1px solid #e2e8f0',
      }}>
        <div style={{
          width: 60, height: 60, borderRadius: '50%',
          background: 'linear-gradient(135deg, #1e40af, #3b82f6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 20px',
        }}>
          <Lock size={28} color="white" />
        </div>
        <h2 style={{ margin: '0 0 6px', color: '#1e293b' }}>HR Cockpit</h2>
        <p style={{ margin: '0 0 24px', color: '#64748b', fontSize: 13 }}>Enter your admin PIN to continue</p>
        <input
          type="password"
          value={pin}
          onChange={e => setPin(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && tryUnlock()}
          placeholder="Enter PIN"
          maxLength={10}
          autoFocus
          style={{
            width: '100%', padding: '12px', borderRadius: 10, fontSize: 18,
            border: error ? '1.5px solid #ef4444' : '1.5px solid #e2e8f0',
            textAlign: 'center', letterSpacing: 6, outline: 'none',
            boxSizing: 'border-box', marginBottom: error ? 8 : 16,
          }}
        />
        {error && <p style={{ color: '#ef4444', fontSize: 12, margin: '0 0 12px' }}>{error}</p>}
        <button
          onClick={tryUnlock}
          style={{
            width: '100%', padding: '12px', borderRadius: 10, border: 'none',
            background: 'linear-gradient(135deg, #1e40af, #3b82f6)',
            color: 'white', fontWeight: 700, fontSize: 15, cursor: 'pointer',
          }}
        >
          Unlock
        </button>
        <p style={{ margin: '12px 0 0', color: '#94a3b8', fontSize: 11 }}>Default PIN: 1234 (change in Settings)</p>
      </div>
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, icon: Icon, color, subtitle }) {
  return (
    <div style={{
      background: 'white', borderRadius: 14, padding: '20px 22px',
      border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>{label}</div>
          <div style={{ fontSize: 30, fontWeight: 800, color: '#1e293b', lineHeight: 1 }}>{value ?? '—'}</div>
          {subtitle && <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>{subtitle}</div>}
        </div>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: `${color}18`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={22} color={color} />
        </div>
      </div>
    </div>
  );
}

// ─── Mini Bar Chart ───────────────────────────────────────────────────────────

function MiniBarChart({ data, valueKey, label, color = '#3b82f6' }) {
  const max = Math.max(...data.map(d => d[valueKey]), 1);
  return (
    <div>
      <div style={{ fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 12 }}>{label}</div>
      <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end', height: 80 }}>
        {data.map((d, i) => (
          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <div style={{ fontSize: 9, color: '#94a3b8' }}>{d[valueKey] || ''}</div>
            <div style={{
              width: '100%', background: color, borderRadius: '3px 3px 0 0',
              height: `${(d[valueKey] / max) * 60}px`, minHeight: d[valueKey] ? 4 : 0,
              transition: 'height 0.4s ease',
            }} />
            <div style={{ fontSize: 8, color: '#94a3b8', textAlign: 'center', lineHeight: 1.2 }}>
              {d.date?.split(',')[0]}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Topic Pills ──────────────────────────────────────────────────────────────

const TOPIC_COLORS = {
  'Leave & Time Off': '#3b82f6',
  'Salary & Compensation': '#10b981',
  'Benefits': '#8b5cf6',
  'Remote Work': '#f59e0b',
  'Performance': '#ec4899',
  'Code of Conduct': '#ef4444',
  'Grievance': '#f97316',
  'Termination': '#6b7280',
  'Working Hours': '#06b6d4',
  'General Policy': '#94a3b8',
};

function TopicBar({ topic, count, maxCount }) {
  const color = TOPIC_COLORS[topic] || '#94a3b8';
  const pct = maxCount > 0 ? (count / maxCount) * 100 : 0;
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: 12, color: '#475569' }}>{topic}</span>
        <span style={{ fontSize: 12, fontWeight: 700, color }}>{count}</span>
      </div>
      <div style={{ background: '#f1f5f9', borderRadius: 999, height: 6, overflow: 'hidden' }}>
        <div style={{ background: color, width: `${pct}%`, height: '100%', borderRadius: 999, transition: 'width 0.5s ease' }} />
      </div>
    </div>
  );
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────

function OverviewTab() {
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    setAnalytics(getAnalytics());
  }, []);

  if (!analytics) return null;

  const maxTopic = analytics.topTopics[0]?.count || 1;

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 24 }}>
        <StatCard label="Total Conversations" value={analytics.totalConversations} icon={MessageSquare} color="#3b82f6" subtitle="All time" />
        <StatCard label="Tickets Raised" value={analytics.totalTickets} icon={Ticket} color="#f59e0b" subtitle={`${analytics.openTickets} open`} />
        <StatCard label="Resolved Tickets" value={analytics.resolvedTickets} icon={CheckCircle} color="#10b981" subtitle={`${analytics.inProgressTickets} in progress`} />
        <StatCard
          label="Satisfaction Rate"
          value={analytics.satisfactionRate !== null ? `${analytics.satisfactionRate}%` : '—'}
          icon={TrendingUp} color="#8b5cf6"
          subtitle={analytics.ratedCount > 0 ? `${analytics.ratedCount} ratings` : 'No ratings yet'}
        />
        <StatCard label="Avg Messages/Chat" value={analytics.avgMessages} icon={Users} color="#ec4899" subtitle="Per conversation" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div style={{ background: 'white', borderRadius: 14, padding: 20, border: '1px solid #e2e8f0' }}>
          <MiniBarChart
            data={analytics.last7Days}
            valueKey="conversations"
            label="Conversations (last 7 days)"
            color="#3b82f6"
          />
        </div>
        <div style={{ background: 'white', borderRadius: 14, padding: 20, border: '1px solid #e2e8f0' }}>
          <MiniBarChart
            data={analytics.last7Days}
            valueKey="tickets"
            label="Tickets Raised (last 7 days)"
            color="#f59e0b"
          />
        </div>
        <div style={{ background: 'white', borderRadius: 14, padding: 20, border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 16 }}>Top Topics Asked</div>
          {analytics.topTopics.length === 0
            ? <p style={{ color: '#94a3b8', fontSize: 13 }}>No data yet</p>
            : analytics.topTopics.map(({ topic, count }) => (
              <TopicBar key={topic} topic={topic} count={count} maxCount={maxTopic} />
            ))
          }
        </div>
        <div style={{ background: 'white', borderRadius: 14, padding: 20, border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 16 }}>Ticket Status Breakdown</div>
          {[
            { label: 'Open', count: analytics.openTickets, color: '#ef4444' },
            { label: 'In Progress', count: analytics.inProgressTickets, color: '#f59e0b' },
            { label: 'Resolved', count: analytics.resolvedTickets, color: '#10b981' },
          ].map(({ label, count, color }) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: color }} />
                <span style={{ fontSize: 13, color: '#475569' }}>{label}</span>
              </div>
              <span style={{ fontSize: 14, fontWeight: 700, color }}>{count}</span>
            </div>
          ))}
          {analytics.totalTickets === 0 && <p style={{ color: '#94a3b8', fontSize: 13 }}>No tickets yet</p>}
        </div>
      </div>
    </div>
  );
}

// ─── Conversations Tab ────────────────────────────────────────────────────────

function ConversationsTab() {
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setConversations(getConversations());
  }, []);

  const filtered = conversations.filter(c =>
    c.employeeName.toLowerCase().includes(search.toLowerCase()) ||
    (c.tags || []).some(t => t.toLowerCase().includes(search.toLowerCase()))
  );

  const selectedConv = selected ? conversations.find(c => c.id === selected) : null;

  return (
    <div style={{ display: 'flex', gap: 20, height: 'calc(100vh - 280px)', minHeight: 400 }}>
      {/* List */}
      <div style={{ width: 300, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name or topic..."
          style={{
            padding: '9px 12px', borderRadius: 8, border: '1.5px solid #e2e8f0',
            fontSize: 13, outline: 'none', fontFamily: 'inherit',
          }}
        />
        <div style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filtered.length === 0 && (
            <p style={{ color: '#94a3b8', fontSize: 13, textAlign: 'center', marginTop: 20 }}>No conversations found</p>
          )}
          {filtered.map(c => (
            <div
              key={c.id}
              onClick={() => setSelected(c.id)}
              style={{
                padding: '12px 14px', borderRadius: 10, cursor: 'pointer',
                border: `1.5px solid ${selected === c.id ? '#3b82f6' : '#e2e8f0'}`,
                background: selected === c.id ? '#eff6ff' : 'white',
                transition: 'all 0.15s',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: '#1e293b' }}>{c.employeeName}</div>
                <div style={{ fontSize: 10, color: '#94a3b8' }}>
                  {new Date(c.lastMessageAt).toLocaleDateString()}
                </div>
              </div>
              <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {(c.tags || []).slice(0, 2).map(tag => (
                  <span key={tag} style={{
                    fontSize: 10, padding: '2px 7px', borderRadius: 999,
                    background: `${TOPIC_COLORS[tag] || '#94a3b8'}18`,
                    color: TOPIC_COLORS[tag] || '#94a3b8',
                  }}>{tag}</span>
                ))}
                {c.ticketRaised && (
                  <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 999, background: '#fef3c7', color: '#d97706' }}>
                    Ticket
                  </span>
                )}
                {c.satisfaction && (
                  <span style={{
                    fontSize: 10, padding: '2px 7px', borderRadius: 999,
                    background: c.satisfaction === 'satisfied' ? '#dcfce7' : '#fee2e2',
                    color: c.satisfaction === 'satisfied' ? '#16a34a' : '#dc2626',
                  }}>
                    {c.satisfaction === 'satisfied' ? '👍 Satisfied' : '👎 Unsatisfied'}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
                {c.messages.length} messages
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Detail */}
      <div style={{ flex: 1, background: 'white', borderRadius: 14, border: '1px solid #e2e8f0', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {!selectedConv ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#94a3b8' }}>
            <MessageSquare size={36} style={{ marginBottom: 12 }} />
            <p style={{ fontSize: 14 }}>Select a conversation to view</p>
          </div>
        ) : (
          <>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', background: '#f8fafc' }}>
              <div style={{ fontWeight: 700, fontSize: 15, color: '#1e293b' }}>{selectedConv.employeeName}</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                Started {new Date(selectedConv.startedAt).toLocaleString()} &bull; {selectedConv.messages.length} messages
              </div>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {selectedConv.messages.map(msg => (
                <div key={msg.id} style={{
                  display: 'flex', flexDirection: msg.role === 'employee' ? 'row-reverse' : 'row', gap: 10,
                }}>
                  <div style={{
                    maxWidth: '75%', padding: '10px 14px', borderRadius: 12,
                    background: msg.role === 'employee' ? '#2563eb' : '#f1f5f9',
                    color: msg.role === 'employee' ? 'white' : '#1e293b',
                    fontSize: 13, lineHeight: 1.6,
                  }}>
                    <div style={{ fontWeight: 600, fontSize: 11, marginBottom: 4, opacity: 0.7 }}>
                      {msg.role === 'employee' ? selectedConv.employeeName : 'HR Assistant'}
                    </div>
                    <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{msg.content}</p>
                    <div style={{ fontSize: 10, marginTop: 4, opacity: 0.6, textAlign: 'right' }}>
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Tickets Tab ──────────────────────────────────────────────────────────────

const STATUS_STYLES = {
  open: { bg: '#fee2e2', color: '#dc2626', label: 'Open' },
  'in-progress': { bg: '#fef3c7', color: '#d97706', label: 'In Progress' },
  resolved: { bg: '#dcfce7', color: '#16a34a', label: 'Resolved' },
};

const PRIORITY_STYLES = {
  low: { color: '#64748b', label: 'Low' },
  medium: { color: '#d97706', label: 'Medium' },
  high: { color: '#dc2626', label: 'High' },
};

function TicketCard({ ticket, onUpdate }) {
  const [expanded, setExpanded] = useState(false);
  const [response, setResponse] = useState(ticket.hrResponse || '');
  const [respondedBy, setRespondedBy] = useState('');
  const [saving, setSaving] = useState(false);

  const handleRespond = () => {
    setSaving(true);
    const updated = updateTicket(ticket.id, {
      hrResponse: response,
      hrRespondedBy: respondedBy || 'HR Team',
      hrRespondedAt: new Date().toISOString(),
      status: 'resolved',
    });
    onUpdate(updated);
    setSaving(false);
    setExpanded(false);
  };

  const statusStyle = STATUS_STYLES[ticket.status] || STATUS_STYLES.open;
  const priorityStyle = PRIORITY_STYLES[ticket.priority] || PRIORITY_STYLES.medium;

  return (
    <div style={{
      background: 'white', borderRadius: 12, border: '1px solid #e2e8f0',
      overflow: 'hidden', marginBottom: 12,
    }}>
      <div
        style={{
          padding: '14px 18px', cursor: 'pointer', display: 'flex',
          justifyContent: 'space-between', alignItems: 'center',
          borderLeft: `4px solid ${statusStyle.color}`,
        }}
        onClick={() => setExpanded(!expanded)}
      >
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 600, fontSize: 14, color: '#1e293b' }}>{ticket.subject}</span>
            <span style={{
              fontSize: 11, padding: '2px 8px', borderRadius: 999,
              background: statusStyle.bg, color: statusStyle.color, fontWeight: 600,
            }}>{statusStyle.label}</span>
            <span style={{ fontSize: 11, color: priorityStyle.color, fontWeight: 600 }}>
              {priorityStyle.label} priority
            </span>
          </div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
            From: <strong>{ticket.employeeName}</strong> &bull; {new Date(ticket.createdAt).toLocaleString()}
          </div>
        </div>
        {expanded ? <ChevronDown size={18} color="#94a3b8" /> : <ChevronRight size={18} color="#94a3b8" />}
      </div>

      {expanded && (
        <div style={{ padding: '14px 18px', borderTop: '1px solid #e2e8f0', background: '#f8fafc' }}>
          {ticket.description && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Employee's Description</div>
              <p style={{ fontSize: 13, color: '#1e293b', lineHeight: 1.6, margin: 0 }}>{ticket.description}</p>
            </div>
          )}

          {ticket.hrResponse && (
            <div style={{
              marginBottom: 16, padding: 14, borderRadius: 8,
              background: '#dcfce7', border: '1px solid #bbf7d0',
            }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#16a34a', marginBottom: 6 }}>
                HR Response — {ticket.hrRespondedBy || 'HR Team'} &bull; {ticket.hrRespondedAt && new Date(ticket.hrRespondedAt).toLocaleString()}
              </div>
              <p style={{ fontSize: 13, color: '#1e293b', lineHeight: 1.6, margin: 0 }}>{ticket.hrResponse}</p>
            </div>
          )}

          {ticket.status !== 'resolved' && (
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Your Response</div>
              <input
                value={respondedBy}
                onChange={e => setRespondedBy(e.target.value)}
                placeholder="Your name (e.g., Jane Smith, HR Manager)"
                style={{
                  width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #e2e8f0',
                  fontSize: 13, fontFamily: 'inherit', marginBottom: 8, boxSizing: 'border-box',
                }}
              />
              <textarea
                value={response}
                onChange={e => setResponse(e.target.value)}
                placeholder="Type your response to the employee here..."
                rows={4}
                style={{
                  width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0',
                  fontSize: 13, fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box',
                  marginBottom: 8,
                }}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={handleRespond}
                  disabled={!response.trim() || saving}
                  style={{
                    padding: '8px 16px', borderRadius: 8, border: 'none',
                    background: response.trim() ? '#2563eb' : '#cbd5e1',
                    color: 'white', fontWeight: 600, fontSize: 13, cursor: response.trim() ? 'pointer' : 'default',
                    display: 'flex', alignItems: 'center', gap: 6,
                  }}
                >
                  <Send size={14} /> Respond & Resolve
                </button>
                <button
                  onClick={() => {
                    updateTicket(ticket.id, { status: 'in-progress' });
                    onUpdate({ ...ticket, status: 'in-progress' });
                  }}
                  style={{
                    padding: '8px 16px', borderRadius: 8, border: '1px solid #e2e8f0',
                    background: 'white', color: '#64748b', fontSize: 13, cursor: 'pointer',
                  }}
                >
                  Mark In Progress
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TicketsTab() {
  const [tickets, setTickets] = useState([]);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    setTickets(getTickets());
  }, []);

  const filtered = tickets.filter(t => filter === 'all' || t.status === filter);

  const handleUpdate = (updated) => {
    setTickets(prev => prev.map(t => t.id === updated.id ? updated : t));
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {['all', 'open', 'in-progress', 'resolved'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              padding: '7px 14px', borderRadius: 8, border: 'none', cursor: 'pointer',
              fontWeight: 600, fontSize: 13,
              background: filter === f ? '#2563eb' : '#f1f5f9',
              color: filter === f ? 'white' : '#64748b',
            }}
          >
            {f === 'all' ? 'All' : f === 'in-progress' ? 'In Progress' : f.charAt(0).toUpperCase() + f.slice(1)}
            {' '}
            <span style={{
              fontSize: 11, background: filter === f ? 'rgba(255,255,255,0.3)' : '#e2e8f0',
              padding: '1px 6px', borderRadius: 999,
            }}>
              {tickets.filter(t => f === 'all' || t.status === f).length}
            </span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#94a3b8' }}>
          <Ticket size={36} style={{ marginBottom: 12 }} />
          <p>No tickets in this category</p>
        </div>
      ) : (
        filtered.map(ticket => (
          <TicketCard key={ticket.id} ticket={ticket} onUpdate={handleUpdate} />
        ))
      )}
    </div>
  );
}

// ─── Policy Tab ───────────────────────────────────────────────────────────────

function PolicyTab() {
  const [policy, setPolicy] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    const p = getPolicy();
    setPolicy(p);
    setEditContent(p.content);
  }, []);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    setUploadError('');
    setUploadSuccess('');

    try {
      let text = '';
      if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        text = await extractTextFromPDF(file);
      } else {
        text = await file.text();
      }

      const saved = savePolicy({ content: text, filename: file.name });
      setPolicy(saved);
      setEditContent(text);
      setUploadSuccess(`Policy updated from "${file.name}" (v${saved.version})`);
    } catch (err) {
      setUploadError('Failed to read the file. Please try a .pdf or .txt file.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSaveEdit = () => {
    const saved = savePolicy({ content: editContent, filename: policy?.filename });
    setPolicy(saved);
    setEditing(false);
    setUploadSuccess(`Policy saved (v${saved.version})`);
  };

  if (!policy) return null;

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: 20 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, color: '#64748b' }}>
            Current policy: <strong>{policy.filename}</strong> &bull; Version {policy.version} &bull; Updated {new Date(policy.uploadedAt).toLocaleString()}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            style={{
              padding: '8px 14px', borderRadius: 8, border: 'none',
              background: '#2563eb', color: 'white', fontWeight: 600, fontSize: 13,
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload PDF / TXT'}
          </button>
          <button
            onClick={() => setEditing(!editing)}
            style={{
              padding: '8px 14px', borderRadius: 8, border: '1px solid #e2e8f0',
              background: 'white', color: '#475569', fontWeight: 600, fontSize: 13, cursor: 'pointer',
            }}
          >
            {editing ? 'Cancel Edit' : 'Edit Policy'}
          </button>
          <input ref={fileRef} type="file" accept=".pdf,.txt,.doc" style={{ display: 'none' }} onChange={handleFileUpload} />
        </div>
      </div>

      {uploadSuccess && (
        <div style={{ padding: '10px 14px', borderRadius: 8, background: '#dcfce7', color: '#16a34a', fontSize: 13, marginBottom: 14, display: 'flex', justifyContent: 'space-between' }}>
          {uploadSuccess} <button onClick={() => setUploadSuccess('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#16a34a' }}><X size={14} /></button>
        </div>
      )}
      {uploadError && (
        <div style={{ padding: '10px 14px', borderRadius: 8, background: '#fee2e2', color: '#dc2626', fontSize: 13, marginBottom: 14 }}>
          {uploadError}
        </div>
      )}

      {editing ? (
        <div>
          <textarea
            value={editContent}
            onChange={e => setEditContent(e.target.value)}
            rows={30}
            style={{
              width: '100%', padding: '14px', borderRadius: 10, border: '1.5px solid #3b82f6',
              fontSize: 13, fontFamily: 'monospace', lineHeight: 1.7, resize: 'vertical',
              boxSizing: 'border-box',
            }}
          />
          <button
            onClick={handleSaveEdit}
            style={{
              marginTop: 12, padding: '10px 20px', borderRadius: 8, border: 'none',
              background: '#2563eb', color: 'white', fontWeight: 600, cursor: 'pointer',
            }}
          >
            Save Changes
          </button>
        </div>
      ) : (
        <div style={{
          background: 'white', borderRadius: 12, border: '1px solid #e2e8f0',
          padding: '20px 24px', maxHeight: '60vh', overflowY: 'auto',
        }}>
          <pre style={{ fontSize: 13, lineHeight: 1.8, whiteSpace: 'pre-wrap', fontFamily: 'inherit', color: '#1e293b', margin: 0 }}>
            {policy.content}
          </pre>
        </div>
      )}
    </div>
  );
}

// ─── Settings Tab ─────────────────────────────────────────────────────────────

function SettingsTab() {
  const [settings, setLocalSettings] = useState(getSettings());
  const [apiKey, setApiKey] = useState(getApiKey());
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    saveSettings(settings);
    saveApiKey(apiKey);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const field = (label, key, type = 'text', placeholder = '') => (
    <div style={{ marginBottom: 16 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>{label}</label>
      <input
        type={type}
        value={settings[key] || ''}
        onChange={e => setLocalSettings(s => ({ ...s, [key]: e.target.value }))}
        placeholder={placeholder}
        style={{
          width: '100%', padding: '10px 12px', borderRadius: 8, border: '1.5px solid #e2e8f0',
          fontSize: 14, fontFamily: 'inherit', boxSizing: 'border-box',
        }}
      />
    </div>
  );

  return (
    <div style={{ maxWidth: 520 }}>
      <div style={{ background: 'white', borderRadius: 14, padding: 24, border: '1px solid #e2e8f0', marginBottom: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#1e293b', marginBottom: 16 }}>General Settings</div>
        {field('Company Name', 'companyName', 'text', 'Your Company Name')}
        {field('Chatbot Name', 'chatbotName', 'text', 'e.g., HR Assistant')}
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
            Welcome Message
          </label>
          <textarea
            value={settings.welcomeMessage || ''}
            onChange={e => setLocalSettings(s => ({ ...s, welcomeMessage: e.target.value }))}
            rows={3}
            style={{
              width: '100%', padding: '10px 12px', borderRadius: 8, border: '1.5px solid #e2e8f0',
              fontSize: 14, fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box',
            }}
          />
        </div>
        {field('HR Admin PIN', 'hrAdminPin', 'password', 'Set your admin PIN')}
      </div>

      <div style={{ background: 'white', borderRadius: 14, padding: 24, border: '1px solid #e2e8f0', marginBottom: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#1e293b', marginBottom: 6 }}>Claude API Key</div>
        <p style={{ fontSize: 12, color: '#64748b', margin: '0 0 14px', lineHeight: 1.5 }}>
          The chatbot uses the Anthropic Claude API to generate intelligent, policy-based answers. Your API key is stored locally in your browser only.
        </p>
        <div style={{ position: 'relative' }}>
          <input
            type={showKey ? 'text' : 'password'}
            value={apiKey}
            onChange={e => setApiKey(e.target.value)}
            placeholder="sk-ant-..."
            style={{
              width: '100%', padding: '10px 40px 10px 12px', borderRadius: 8, border: '1.5px solid #e2e8f0',
              fontSize: 14, fontFamily: 'monospace', boxSizing: 'border-box',
            }}
          />
          <button
            onClick={() => setShowKey(!showKey)}
            style={{
              position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
              background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8',
            }}
          >
            {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      <button
        onClick={handleSave}
        style={{
          padding: '11px 24px', borderRadius: 10, border: 'none',
          background: saved ? '#10b981' : '#2563eb',
          color: 'white', fontWeight: 700, fontSize: 14, cursor: 'pointer',
          transition: 'background 0.3s',
        }}
      >
        {saved ? '✓ Settings Saved' : 'Save Settings'}
      </button>
    </div>
  );
}

// ─── Main HRCockpit ───────────────────────────────────────────────────────────

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart2 },
  { id: 'conversations', label: 'Conversations', icon: MessageSquare },
  { id: 'tickets', label: 'Tickets', icon: Ticket },
  { id: 'policy', label: 'Policy', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function HRCockpit() {
  const [unlocked, setUnlocked] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [refreshKey, setRefreshKey] = useState(0);

  if (!unlocked) {
    return <LockScreen onUnlock={() => setUnlocked(true)} />;
  }

  const ActiveComponent = {
    overview: OverviewTab,
    conversations: ConversationsTab,
    tickets: TicketsTab,
    policy: PolicyTab,
    settings: SettingsTab,
  }[activeTab];

  return (
    <div style={{ display: 'flex', gap: 0, height: 'calc(100vh - 180px)', minHeight: 500 }}>
      {/* Sidebar */}
      <div style={{
        width: 200, flexShrink: 0, background: 'white', borderRadius: '14px 0 0 14px',
        border: '1px solid #e2e8f0', padding: '20px 12px', display: 'flex', flexDirection: 'column',
      }}>
        <div style={{ fontWeight: 800, fontSize: 15, color: '#1e293b', paddingLeft: 8, marginBottom: 20 }}>
          HR Cockpit
        </div>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => { setActiveTab(id); setRefreshKey(k => k + 1); }}
            style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
              borderRadius: 8, border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left',
              fontFamily: 'inherit', fontSize: 13, fontWeight: activeTab === id ? 700 : 500,
              background: activeTab === id ? '#eff6ff' : 'transparent',
              color: activeTab === id ? '#2563eb' : '#64748b',
              marginBottom: 2, transition: 'all 0.15s',
            }}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <button
          onClick={() => setUnlocked(false)}
          style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px',
            borderRadius: 8, border: 'none', cursor: 'pointer', background: 'transparent',
            color: '#94a3b8', fontSize: 12, fontFamily: 'inherit',
          }}
        >
          <Lock size={14} /> Lock
        </button>
      </div>

      {/* Main */}
      <div style={{
        flex: 1, background: '#f8fafc', borderRadius: '0 14px 14px 0',
        border: '1px solid #e2e8f0', borderLeft: 'none',
        padding: '24px', overflowY: 'auto',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <h2 style={{ margin: 0, fontSize: 18, color: '#1e293b' }}>
            {TABS.find(t => t.id === activeTab)?.label}
          </h2>
          <button
            onClick={() => setRefreshKey(k => k + 1)}
            style={{
              background: 'none', border: '1px solid #e2e8f0', borderRadius: 8,
              padding: '6px 10px', cursor: 'pointer', color: '#64748b',
              display: 'flex', alignItems: 'center', gap: 4, fontSize: 12,
            }}
          >
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
        <ActiveComponent key={`${activeTab}-${refreshKey}`} />
      </div>
    </div>
  );
}
