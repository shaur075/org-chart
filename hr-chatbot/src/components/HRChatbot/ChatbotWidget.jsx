import React, { useState, useRef, useEffect } from 'react';
import { Send, ThumbsUp, ThumbsDown, Ticket, RefreshCw } from 'lucide-react';
import { sendChatMessage } from '../../utils/hrChatService';
import { getPolicy, getApiKey, getSettings, createConversation, addMessage, createTicket, setConversationSatisfaction } from '../../utils/hrDataStore';

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 16 }}>
      <div style={s.avatar}>🤝</div>
      <div style={{ ...s.bubble, ...s.botBubble, padding: '12px 16px' }}>
        <style>{`@keyframes dot{0%,80%,100%{transform:translateY(0)}40%{transform:translateY(-6px)}}`}</style>
        <div style={{ display: 'flex', gap: 4 }}>
          {[0,1,2].map(i => <span key={i} style={{ width:7, height:7, borderRadius:'50%', background:'#94a3b8', display:'inline-block', animation:`dot 1.2s ${i*0.15}s infinite` }} />)}
        </div>
      </div>
    </div>
  );
}

function Avatar({ name }) {
  if (name) return <div style={{ ...s.avatar, background:'var(--blue)', color:'white', fontSize:13, fontWeight:700, flexShrink:0 }}>{name[0].toUpperCase()}</div>;
  return <div style={{ ...s.avatar, fontSize:18 }}>🤝</div>;
}

function Bubble({ msg, isLast, ticketRaised, onRaiseTicket }) {
  const isBot = msg.role === 'bot';
  return (
    <div style={{ animation:'fadeIn .3s ease', marginBottom:16 }}>
      <div style={{ display:'flex', flexDirection: isBot ? 'row' : 'row-reverse', gap:8, alignItems:'flex-end' }}>
        {isBot ? <Avatar /> : <Avatar name={msg.employeeName || 'E'} />}
        <div style={{ maxWidth:'75%' }}>
          <div style={{ ...s.bubble, ...(isBot ? s.botBubble : s.empBubble) }}>
            <p style={{ margin:0, lineHeight:1.6, whiteSpace:'pre-wrap' }}>{msg.content}</p>
          </div>
          <div style={{ fontSize:11, color:'#94a3b8', marginTop:3, textAlign: isBot ? 'left' : 'right' }}>
            {new Date(msg.timestamp).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}
          </div>
          {isBot && isLast && onRaiseTicket && (
            <button onClick={onRaiseTicket} disabled={ticketRaised} style={{ marginTop:6, fontSize:12, padding:'4px 10px', borderRadius:6, border:'1px solid #e2e8f0', background: ticketRaised ? '#f1f5f9' : 'white', color: ticketRaised ? '#94a3b8' : 'var(--blue)', cursor: ticketRaised ? 'default' : 'pointer', display:'inline-flex', alignItems:'center', gap:4 }}>
              <Ticket size={12} />{ticketRaised ? 'Ticket already raised' : 'Not satisfied? Raise a ticket'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function TicketModal({ onSubmit, onCancel, lastQuestion }) {
  const [subject, setSubject] = useState(lastQuestion?.slice(0,100) || '');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  return (
    <div style={s.modalOverlay}>
      <div style={s.modal}>
        <h3 style={{ margin:'0 0 4px', fontSize:18 }}>Raise a Support Ticket</h3>
        <p style={{ margin:'0 0 20px', color:'var(--muted)', fontSize:13, lineHeight:1.5 }}>Our HR team will personally review your query and respond directly.</p>
        <label style={s.label}>Subject *</label>
        <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Brief description" style={s.input} />
        <label style={s.label}>Additional context (optional)</label>
        <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Any extra details..." rows={4} style={{ ...s.input, resize:'vertical' }} />
        <label style={s.label}>Priority</label>
        <select value={priority} onChange={e => setPriority(e.target.value)} style={s.input}>
          <option value="low">Low — Convenient when possible</option>
          <option value="medium">Medium — Need this within a few days</option>
          <option value="high">High — Urgent / time-sensitive</option>
        </select>
        <div style={{ display:'flex', gap:8, marginTop:20 }}>
          <button onClick={() => subject.trim() && onSubmit({ subject, description, priority })} style={{ flex:1, padding:'10px 0', borderRadius:8, border:'none', fontWeight:700, background: subject.trim() ? 'var(--blue)' : '#cbd5e1', color:'white', cursor: subject.trim() ? 'pointer' : 'default' }}>Submit Ticket</button>
          <button onClick={onCancel} style={{ padding:'10px 18px', borderRadius:8, border:'1px solid #e2e8f0', background:'white', cursor:'pointer', color:'var(--muted)' }}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

function WelcomeScreen({ onStart, settings }) {
  const [name, setName] = useState('');
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'100%', padding:32, textAlign:'center' }}>
      <div style={{ fontSize:60, marginBottom:16 }}>🤝</div>
      <h2 style={{ color:'var(--text)', margin:'0 0 8px', fontSize:22 }}>{settings.chatbotName}</h2>
      <p style={{ color:'var(--muted)', margin:'0 0 32px', lineHeight:1.6, maxWidth:340, fontSize:14 }}>{settings.welcomeMessage}</p>
      <div style={{ width:'100%', maxWidth:320 }}>
        <label style={{ ...s.label, textAlign:'left', display:'block' }}>Your name</label>
        <input value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && name.trim() && onStart(name.trim())} placeholder="Enter your name to get started" style={{ ...s.input, marginBottom:12 }} autoFocus />
        <button onClick={() => name.trim() && onStart(name.trim())} disabled={!name.trim()} style={{ width:'100%', padding:'12px 0', borderRadius:10, border:'none', background: name.trim() ? 'var(--blue)' : '#cbd5e1', color:'white', fontWeight:700, fontSize:15, cursor: name.trim() ? 'pointer' : 'default', transition:'background .2s' }}>Start Chat</button>
      </div>
    </div>
  );
}

export default function ChatbotWidget() {
  const [phase, setPhase] = useState('welcome');
  const [employeeName, setEmployeeName] = useState('');
  const [convId, setConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showTicket, setShowTicket] = useState(false);
  const [ticketRaised, setTicketRaised] = useState(false);
  const [satisfaction, setSatisfaction] = useState(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const settings = getSettings();
  const apiKey = getApiKey();
  const policy = getPolicy();

  useEffect(() => { endRef.current?.scrollIntoView({ behavior:'smooth' }); }, [messages, loading]);

  const start = (name) => {
    setEmployeeName(name);
    const conv = createConversation(name);
    setConvId(conv.id);
    const greeting = { id:'msg_greeting', role:'bot', content:`Hello ${name}! 👋 Great to have you here. I'm ready to help with any HR policy questions you have. What's on your mind?`, timestamp: new Date().toISOString() };
    setMessages([greeting]);
    addMessage(conv.id, 'bot', greeting.content);
    setPhase('chat');
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');
    const empMsg = { id:`msg_${Date.now()}`, role:'employee', content:text, timestamp: new Date().toISOString(), employeeName };
    const next = [...messages, empMsg];
    setMessages(next);
    addMessage(convId, 'employee', text);
    setLoading(true);
    try {
      const reply = await sendChatMessage({ messages: next.map(m => ({ role:m.role, content:m.content })), policy:policy.content, apiKey, companyName:settings.companyName, chatbotName:settings.chatbotName });
      const botMsg = { id:`msg_${Date.now()+1}`, role:'bot', content:reply, timestamp: new Date().toISOString() };
      setMessages(prev => [...prev, botMsg]);
      addMessage(convId, 'bot', reply);
    } catch (err) {
      const texts = { NO_API_KEY: "I'm not yet configured — the HR team hasn't set up the API key. Please raise a ticket and HR will help you directly.", INVALID_API_KEY: "There's a configuration issue on my end. Please raise a ticket so HR can assist you.", RATE_LIMIT: "I'm handling a lot of queries right now! Please try again in a moment." };
      setMessages(prev => [...prev, { id:`err_${Date.now()}`, role:'bot', content: texts[err.message] || "I ran into a technical issue. Please try again or raise a ticket.", timestamp: new Date().toISOString() }]);
    } finally { setLoading(false); }
  };

  const submitTicket = ({ subject, description, priority }) => {
    const lastQ = [...messages].reverse().find(m => m.role === 'employee')?.content || '';
    createTicket({ conversationId:convId, employeeName, subject: subject || lastQ, description, priority });
    setTicketRaised(true); setShowTicket(false);
    const confirm = { id:`confirm_${Date.now()}`, role:'bot', content:`Your ticket has been submitted! Our HR team will review your query and get back to you personally. Is there anything else I can help you with, ${employeeName}?`, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, confirm]);
    addMessage(convId, 'bot', confirm.content);
  };

  const rate = (rating) => {
    setSatisfaction(rating);
    setConversationSatisfaction(convId, rating);
    if (rating === 'unsatisfied' && !ticketRaised) setShowTicket(true);
  };

  const reset = () => { setPhase('welcome'); setEmployeeName(''); setConvId(null); setMessages([]); setInput(''); setTicketRaised(false); setSatisfaction(null); };
  const hasBotReply = messages.some(m => m.role === 'bot' && m.id !== 'msg_greeting');
  const lastQ = [...messages].reverse().find(m => m.role === 'employee')?.content;

  return (
    <div style={s.container}>
      <style>{`@keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }`}</style>
      <div style={s.header}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ ...s.avatar, fontSize:18 }}>🤝</div>
          <div>
            <div style={{ fontWeight:700, color:'white', fontSize:15 }}>{settings.chatbotName}</div>
            <div style={{ fontSize:11, color:'rgba(255,255,255,0.7)', display:'flex', alignItems:'center', gap:4 }}>
              <span style={{ width:7, height:7, borderRadius:'50%', background:'#4ade80', display:'inline-block' }} />
              Online · {settings.companyName} HR Policy
            </div>
          </div>
        </div>
        {phase === 'chat' && <button onClick={reset} style={{ background:'rgba(255,255,255,.15)', border:'none', borderRadius:8, padding:'6px 8px', cursor:'pointer' }}><RefreshCw size={16} color="white" /></button>}
      </div>
      <div style={s.body}>
        {phase === 'welcome' ? <WelcomeScreen onStart={start} settings={settings} /> : (
          <div style={s.messages}>
            {messages.map((msg, i) => <Bubble key={msg.id} msg={msg} isLast={i === messages.length-1 && hasBotReply} ticketRaised={ticketRaised} onRaiseTicket={msg.role === 'bot' && i === messages.length-1 && hasBotReply ? () => setShowTicket(true) : null} />)}
            {loading && <TypingDots />}
            <div ref={endRef} />
          </div>
        )}
        {showTicket && <TicketModal onSubmit={submitTicket} onCancel={() => setShowTicket(false)} lastQuestion={lastQ} />}
      </div>
      {phase === 'chat' && hasBotReply && !loading && (
        <div style={{ padding:'9px 16px', background:'white', borderTop:'1px solid #e2e8f0', display:'flex', alignItems:'center', gap:8, fontSize:13, color:'var(--muted)', flexShrink:0 }}>
          {satisfaction ? (satisfaction === 'satisfied' ? <><ThumbsUp size={13} color="var(--green)" /> Thanks for your feedback!</> : <><ThumbsDown size={13} color="var(--red)" /> We're sorry — your ticket has been noted.</>) : (<><span>Was this helpful?</span><button onClick={() => rate('satisfied')} style={{ ...s.rateBtn, color:'var(--green)' }}><ThumbsUp size={13} /> Yes</button><button onClick={() => rate('unsatisfied')} style={{ ...s.rateBtn, color:'var(--red)' }}><ThumbsDown size={13} /> No</button></>)}
        </div>
      )}
      {phase === 'chat' && (
        <div style={s.inputArea}>
          <input ref={inputRef} value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()} placeholder="Ask a question about HR policy..." style={s.textInput} disabled={loading} />
          <button onClick={send} disabled={!input.trim() || loading} style={{ ...s.sendBtn, background: input.trim() && !loading ? 'var(--blue)' : '#cbd5e1' }}><Send size={16} color="white" /></button>
        </div>
      )}
    </div>
  );
}

const s = {
  container: { display:'flex', flexDirection:'column', height:'100%', background:'#f8fafc', borderRadius:16, overflow:'hidden', boxShadow:'0 4px 24px rgba(0,0,0,.08)', border:'1px solid #e2e8f0', position:'relative' },
  header: { background:'linear-gradient(135deg,#1e40af 0%,#3b82f6 100%)', padding:'14px 18px', display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 },
  body: { flex:1, overflow:'hidden', position:'relative', display:'flex', flexDirection:'column' },
  messages: { flex:1, overflowY:'auto', padding:'20px 16px' },
  avatar: { width:36, height:36, borderRadius:'50%', background:'rgba(255,255,255,.2)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 },
  bubble: { padding:'12px 16px', borderRadius:16, fontSize:14, lineHeight:1.6, wordBreak:'break-word' },
  botBubble: { background:'white', border:'1px solid #e2e8f0', borderBottomLeftRadius:4, color:'var(--text)', boxShadow:'0 1px 4px rgba(0,0,0,.06)' },
  empBubble: { background:'linear-gradient(135deg,#2563eb,#1d4ed8)', color:'white', borderBottomRightRadius:4 },
  inputArea: { padding:'12px 14px', background:'white', borderTop:'1px solid #e2e8f0', display:'flex', gap:8, alignItems:'center', flexShrink:0 },
  textInput: { flex:1, padding:'10px 14px', borderRadius:24, border:'1.5px solid #e2e8f0', outline:'none', fontSize:14, background:'#f8fafc' },
  sendBtn: { width:40, height:40, borderRadius:'50%', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, transition:'background .2s' },
  label: { fontSize:12, fontWeight:600, color:'#475569', marginBottom:4, display:'block' },
  input: { width:'100%', padding:'10px 12px', borderRadius:8, border:'1.5px solid #e2e8f0', outline:'none', fontSize:14, marginBottom:14, boxSizing:'border-box' },
  rateBtn: { display:'flex', alignItems:'center', gap:4, padding:'4px 10px', borderRadius:6, border:'1px solid #e2e8f0', background:'white', cursor:'pointer', fontSize:12 },
  modalOverlay: { position:'absolute', inset:0, background:'rgba(15,23,42,.5)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:10, backdropFilter:'blur(2px)' },
  modal: { background:'white', borderRadius:16, padding:28, width:'90%', maxWidth:460, boxShadow:'0 20px 60px rgba(0,0,0,.2)' },
};
