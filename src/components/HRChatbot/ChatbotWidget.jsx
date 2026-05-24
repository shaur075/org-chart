import React, { useState, useRef, useEffect } from 'react';
import { Send, ThumbsUp, ThumbsDown, Ticket, RefreshCw, ChevronDown } from 'lucide-react';
import { sendChatMessage } from '../../utils/hrChatService';
import {
  getPolicy,
  getApiKey,
  getSettings,
  createConversation,
  addMessageToConversation,
  createTicket,
  setConversationSatisfaction,
} from '../../utils/hrDataStore';

const BOT_AVATAR = '🤝';

function TypingIndicator() {
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 16 }}>
      <div style={styles.avatarCircle}>{BOT_AVATAR}</div>
      <div style={{ ...styles.bubble, ...styles.botBubble, padding: '12px 16px' }}>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          {[0, 1, 2].map(i => (
            <span key={i} style={{
              width: 7, height: 7, borderRadius: '50%', background: '#94a3b8',
              animation: 'bounce 1.2s infinite',
              animationDelay: `${i * 0.2}s`,
            }} />
          ))}
        </div>
      </div>
    </div>
  );
}

function Message({ msg, onRaiseTicket, ticketAlreadyRaised }) {
  const isBot = msg.role === 'bot';

  return (
    <div style={{
      display: 'flex',
      flexDirection: isBot ? 'row' : 'row-reverse',
      gap: 8,
      alignItems: 'flex-end',
      marginBottom: 16,
    }}>
      {isBot && <div style={styles.avatarCircle}>{BOT_AVATAR}</div>}
      <div style={{ maxWidth: '75%' }}>
        <div style={{ ...styles.bubble, ...(isBot ? styles.botBubble : styles.empBubble) }}>
          <p style={{ margin: 0, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{msg.content}</p>
        </div>
        <div style={{
          fontSize: 11, color: '#94a3b8', marginTop: 4,
          textAlign: isBot ? 'left' : 'right', paddingLeft: isBot ? 4 : 0,
        }}>
          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
        {isBot && onRaiseTicket && (
          <button
            onClick={onRaiseTicket}
            disabled={ticketAlreadyRaised}
            style={{
              marginTop: 6, fontSize: 12, padding: '4px 10px', borderRadius: 6,
              border: '1px solid #e2e8f0', background: ticketAlreadyRaised ? '#f1f5f9' : 'white',
              color: ticketAlreadyRaised ? '#94a3b8' : '#2563eb',
              cursor: ticketAlreadyRaised ? 'default' : 'pointer',
              display: 'flex', alignItems: 'center', gap: 4,
            }}
          >
            <Ticket size={12} />
            {ticketAlreadyRaised ? 'Ticket already raised' : "Not satisfied? Raise a ticket"}
          </button>
        )}
      </div>
      {!isBot && (
        <div style={{ ...styles.avatarCircle, background: '#2563eb', color: 'white', fontSize: 13, fontWeight: 700 }}>
          {msg.employeeName?.[0]?.toUpperCase() || 'E'}
        </div>
      )}
    </div>
  );
}

function TicketForm({ onSubmit, onCancel, employeeName, lastQuestion }) {
  const [subject, setSubject] = useState(lastQuestion ? lastQuestion.slice(0, 100) : '');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');

  return (
    <div style={{
      position: 'absolute', inset: 0, background: 'rgba(15,23,42,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10,
      backdropFilter: 'blur(2px)',
    }}>
      <div style={{
        background: 'white', borderRadius: 16, padding: 28, width: '90%', maxWidth: 480,
        boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
      }}>
        <h3 style={{ margin: '0 0 4px', color: '#1e293b', fontSize: 18 }}>Raise a Support Ticket</h3>
        <p style={{ margin: '0 0 20px', color: '#64748b', fontSize: 13 }}>
          Our HR team will review your query and get back to you personally.
        </p>

        <label style={styles.label}>Subject *</label>
        <input
          value={subject}
          onChange={e => setSubject(e.target.value)}
          placeholder="Brief description of your query"
          style={styles.input}
        />

        <label style={styles.label}>Additional context (optional)</label>
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Any additional details that would help HR understand your situation..."
          rows={4}
          style={{ ...styles.input, resize: 'vertical' }}
        />

        <label style={styles.label}>Priority</label>
        <select value={priority} onChange={e => setPriority(e.target.value)} style={styles.input}>
          <option value="low">Low – I'd like clarification when convenient</option>
          <option value="medium">Medium – I need this answered within a few days</option>
          <option value="high">High – This is time-sensitive or urgent</option>
        </select>

        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <button
            onClick={() => onSubmit({ subject, description, priority })}
            disabled={!subject.trim()}
            style={{
              flex: 1, padding: '10px 0', borderRadius: 8, border: 'none',
              background: subject.trim() ? '#2563eb' : '#cbd5e1',
              color: 'white', fontWeight: 600, cursor: subject.trim() ? 'pointer' : 'default',
            }}
          >
            Submit Ticket
          </button>
          <button onClick={onCancel} style={{
            padding: '10px 20px', borderRadius: 8, border: '1px solid #e2e8f0',
            background: 'white', cursor: 'pointer', color: '#64748b',
          }}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function WelcomeScreen({ onStart, settings }) {
  const [name, setName] = useState('');

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      height: '100%', padding: 32, textAlign: 'center',
    }}>
      <div style={{ fontSize: 56, marginBottom: 16 }}>🤝</div>
      <h2 style={{ color: '#1e293b', margin: '0 0 8px', fontSize: 22 }}>
        {settings.chatbotName}
      </h2>
      <p style={{ color: '#64748b', margin: '0 0 32px', lineHeight: 1.6, maxWidth: 340 }}>
        {settings.welcomeMessage}
      </p>
      <div style={{ width: '100%', maxWidth: 320 }}>
        <label style={{ ...styles.label, textAlign: 'left', display: 'block' }}>
          Your name
        </label>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && name.trim() && onStart(name.trim())}
          placeholder="Enter your name to get started"
          style={{ ...styles.input, marginBottom: 12 }}
          autoFocus
        />
        <button
          onClick={() => name.trim() && onStart(name.trim())}
          disabled={!name.trim()}
          style={{
            width: '100%', padding: '12px 0', borderRadius: 10, border: 'none',
            background: name.trim() ? '#2563eb' : '#cbd5e1',
            color: 'white', fontWeight: 600, fontSize: 15,
            cursor: name.trim() ? 'pointer' : 'default',
            transition: 'background 0.2s',
          }}
        >
          Start Chat
        </button>
      </div>
    </div>
  );
}

function SatisfactionBar({ onRate, satisfaction }) {
  if (satisfaction) {
    return (
      <div style={{
        padding: '10px 16px', background: '#f8fafc', borderTop: '1px solid #e2e8f0',
        display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#64748b',
      }}>
        {satisfaction === 'satisfied'
          ? <><ThumbsUp size={14} color="#16a34a" /> Thanks for your feedback!</>
          : <><ThumbsDown size={14} color="#dc2626" /> We're sorry we couldn't fully help. Your ticket has been noted.</>
        }
      </div>
    );
  }
  return (
    <div style={{
      padding: '10px 16px', background: '#f8fafc', borderTop: '1px solid #e2e8f0',
      display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#64748b',
    }}>
      <span>Was this helpful?</span>
      <button onClick={() => onRate('satisfied')} style={styles.rateBtn}>
        <ThumbsUp size={14} /> Yes
      </button>
      <button onClick={() => onRate('unsatisfied')} style={{ ...styles.rateBtn, color: '#dc2626' }}>
        <ThumbsDown size={14} /> No
      </button>
    </div>
  );
}

export default function ChatbotWidget() {
  const [phase, setPhase] = useState('welcome');
  const [employeeName, setEmployeeName] = useState('');
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showTicketForm, setShowTicketForm] = useState(false);
  const [ticketRaised, setTicketRaised] = useState(false);
  const [satisfaction, setSatisfaction] = useState(null);
  const [ticketTargetMessageId, setTicketTargetMessageId] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const settings = getSettings();
  const apiKey = getApiKey();
  const policy = getPolicy();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleStart = (name) => {
    setEmployeeName(name);
    const conv = createConversation(name);
    setConversationId(conv.id);
    setPhase('chat');

    const greeting = {
      id: `msg_greeting`,
      role: 'bot',
      content: `Hello ${name}! 👋 I'm so glad you reached out. I'm here to help you understand our HR policies — no question is too small. What's on your mind today?`,
      timestamp: new Date().toISOString(),
    };
    setMessages([greeting]);
    addMessageToConversation(conv.id, 'bot', greeting.content);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isLoading) return;
    setInput('');
    setError('');

    const empMsg = {
      id: `msg_${Date.now()}`,
      role: 'employee',
      content: text,
      timestamp: new Date().toISOString(),
      employeeName,
    };
    const newMessages = [...messages, empMsg];
    setMessages(newMessages);
    addMessageToConversation(conversationId, 'employee', text);
    setIsLoading(true);

    try {
      if (!apiKey) {
        throw new Error('NO_API_KEY');
      }

      const chatHistory = newMessages.filter(m => m.role === 'employee' || m.role === 'bot').map(m => ({
        role: m.role,
        content: m.content,
      }));

      const reply = await sendChatMessage({
        messages: chatHistory,
        policy: policy.content,
        apiKey,
        companyName: settings.companyName,
        chatbotName: settings.chatbotName,
      });

      const botMsg = {
        id: `msg_${Date.now() + 1}`,
        role: 'bot',
        content: reply,
        timestamp: new Date().toISOString(),
        isLastBotMessage: true,
      };
      setMessages(prev => [...prev, botMsg]);
      addMessageToConversation(conversationId, 'bot', reply);
      setTicketTargetMessageId(botMsg.id);
    } catch (err) {
      let userMessage = '';
      if (err.message === 'NO_API_KEY') {
        userMessage = "I'm not able to answer right now — the HR chatbot hasn't been configured with an API key yet. Please contact HR directly or raise a ticket.";
      } else if (err.message === 'INVALID_API_KEY') {
        userMessage = "There seems to be a configuration issue on my end. Please contact HR directly for now.";
      } else if (err.message === 'RATE_LIMIT') {
        userMessage = "I'm a bit overwhelmed with requests right now. Please try again in a moment!";
      } else {
        userMessage = "I ran into a technical issue. Please try again, or raise a ticket if the problem persists.";
      }
      const errMsg = {
        id: `msg_err_${Date.now()}`,
        role: 'bot',
        content: userMessage,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRaiseTicket = (messageId) => {
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'employee');
    setShowTicketForm(true);
    setTicketTargetMessageId(messageId);
  };

  const handleTicketSubmit = ({ subject, description, priority }) => {
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'employee');
    createTicket({
      conversationId,
      employeeName,
      employeeId: `emp_${employeeName.replace(/\s+/g, '_').toLowerCase()}`,
      subject: subject || lastUserMsg?.content || 'HR Policy Query',
      description,
      priority,
    });
    setTicketRaised(true);
    setShowTicketForm(false);

    const confirmMsg = {
      id: `msg_ticket_${Date.now()}`,
      role: 'bot',
      content: `Your ticket has been submitted — our HR team will personally review your query and get back to you. You're in good hands, ${employeeName}! Is there anything else I can help you with in the meantime?`,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, confirmMsg]);
    addMessageToConversation(conversationId, 'bot', confirmMsg.content);
  };

  const handleRate = (rating) => {
    setSatisfaction(rating);
    setConversationSatisfaction(conversationId, rating);
    if (rating === 'unsatisfied' && !ticketRaised) {
      setShowTicketForm(true);
    }
  };

  const handleNewChat = () => {
    setPhase('welcome');
    setEmployeeName('');
    setConversationId(null);
    setMessages([]);
    setInput('');
    setError('');
    setTicketRaised(false);
    setSatisfaction(null);
    setTicketTargetMessageId(null);
  };

  const hasReplied = messages.some(m => m.role === 'bot' && m.id !== 'msg_greeting');

  return (
    <div style={styles.container}>
      <style>{`
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-6px); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Header */}
      <div style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={styles.avatarCircle}>{BOT_AVATAR}</div>
          <div>
            <div style={{ fontWeight: 700, color: 'white', fontSize: 15 }}>{settings.chatbotName}</div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#4ade80', display: 'inline-block' }} />
              Online &bull; Based on {settings.companyName} HR Policy
            </div>
          </div>
        </div>
        {phase === 'chat' && (
          <button onClick={handleNewChat} title="New conversation" style={styles.iconBtn}>
            <RefreshCw size={16} color="white" />
          </button>
        )}
      </div>

      {/* Body */}
      <div style={styles.body}>
        {phase === 'welcome' ? (
          <WelcomeScreen onStart={handleStart} settings={settings} />
        ) : (
          <>
            <div style={styles.messages}>
              {messages.map((msg, idx) => (
                <div key={msg.id} style={{ animation: 'fadeIn 0.3s ease' }}>
                  <Message
                    msg={msg}
                    onRaiseTicket={
                      msg.role === 'bot' && idx === messages.length - 1 && !ticketRaised && hasReplied
                        ? () => handleRaiseTicket(msg.id)
                        : null
                    }
                    ticketAlreadyRaised={ticketRaised}
                  />
                </div>
              ))}
              {isLoading && <TypingIndicator />}
              <div ref={messagesEndRef} />
            </div>

            {showTicketForm && (
              <TicketForm
                onSubmit={handleTicketSubmit}
                onCancel={() => setShowTicketForm(false)}
                employeeName={employeeName}
                lastQuestion={[...messages].reverse().find(m => m.role === 'employee')?.content}
              />
            )}
          </>
        )}
      </div>

      {/* Satisfaction bar */}
      {phase === 'chat' && hasReplied && !isLoading && (
        <SatisfactionBar onRate={handleRate} satisfaction={satisfaction} />
      )}

      {/* Input area */}
      {phase === 'chat' && (
        <div style={styles.inputArea}>
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder="Ask a question about HR policy..."
            style={styles.textInput}
            disabled={isLoading}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            style={{
              ...styles.sendBtn,
              background: input.trim() && !isLoading ? '#2563eb' : '#cbd5e1',
            }}
          >
            <Send size={16} color="white" />
          </button>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    display: 'flex', flexDirection: 'column',
    height: 'calc(100vh - 180px)',
    minHeight: 500,
    background: '#f8fafc',
    borderRadius: 16,
    overflow: 'hidden',
    boxShadow: '0 4px 24px rgba(0,0,0,0.10)',
    position: 'relative',
    border: '1px solid #e2e8f0',
  },
  header: {
    background: 'linear-gradient(135deg, #1e40af 0%, #3b82f6 100%)',
    padding: '14px 18px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexShrink: 0,
  },
  body: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
  },
  messages: {
    flex: 1,
    overflowY: 'auto',
    padding: '20px 16px',
    display: 'flex',
    flexDirection: 'column',
  },
  avatarCircle: {
    width: 36, height: 36, borderRadius: '50%',
    background: 'rgba(255,255,255,0.2)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 18, flexShrink: 0,
  },
  bubble: {
    padding: '12px 16px',
    borderRadius: 16,
    fontSize: 14,
    lineHeight: 1.6,
    wordBreak: 'break-word',
  },
  botBubble: {
    background: 'white',
    border: '1px solid #e2e8f0',
    borderBottomLeftRadius: 4,
    color: '#1e293b',
    boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
  },
  empBubble: {
    background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
    color: 'white',
    borderBottomRightRadius: 4,
  },
  inputArea: {
    padding: '12px 14px',
    background: 'white',
    borderTop: '1px solid #e2e8f0',
    display: 'flex',
    gap: 8,
    alignItems: 'center',
    flexShrink: 0,
  },
  textInput: {
    flex: 1, padding: '10px 14px', borderRadius: 24,
    border: '1.5px solid #e2e8f0', outline: 'none',
    fontSize: 14, fontFamily: 'inherit',
    background: '#f8fafc',
    transition: 'border-color 0.2s',
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: '50%',
    border: 'none', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0, transition: 'background 0.2s',
  },
  iconBtn: {
    background: 'rgba(255,255,255,0.15)', border: 'none',
    borderRadius: 8, padding: '6px 8px', cursor: 'pointer',
    display: 'flex', alignItems: 'center',
  },
  label: { fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4, display: 'block' },
  input: {
    width: '100%', padding: '10px 12px', borderRadius: 8,
    border: '1.5px solid #e2e8f0', outline: 'none',
    fontSize: 14, fontFamily: 'inherit', marginBottom: 14,
    boxSizing: 'border-box',
  },
  rateBtn: {
    display: 'flex', alignItems: 'center', gap: 4,
    padding: '4px 10px', borderRadius: 6, border: '1px solid #e2e8f0',
    background: 'white', cursor: 'pointer', fontSize: 12, color: '#16a34a',
  },
};
