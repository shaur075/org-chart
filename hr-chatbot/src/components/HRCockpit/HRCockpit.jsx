import React, { useState, useEffect, useRef } from 'react';
import { BarChart2, MessageSquare, Ticket, FileText, Settings, Lock, TrendingUp, CheckCircle, Send, Upload, Eye, EyeOff, ChevronDown, ChevronRight, RefreshCw, X } from 'lucide-react';
import { getConversations, getTickets, updateTicket, getPolicy, savePolicy, getApiKey, saveApiKey, getSettings, saveSettings, getAnalytics, TOPIC_COLORS } from '../../utils/hrDataStore';
import { extractTextFromPDF } from '../../utils/pdfExtractor';

function LockScreen({ onUnlock }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const tryUnlock = () => { if (pin === getSettings().hrAdminPin) { onUnlock(); } else { setError('Incorrect PIN.'); setPin(''); } };
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100%' }}>
      <div style={{ background:'white', borderRadius:20, padding:40, width:320, boxShadow:'0 8px 40px rgba(0,0,0,.1)', textAlign:'center', border:'1px solid #e2e8f0' }}>
        <div style={{ width:60, height:60, borderRadius:'50%', background:'linear-gradient(135deg,#1e40af,#3b82f6)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 20px' }}><Lock size={28} color="white" /></div>
        <h2 style={{ margin:'0 0 6px' }}>HR Cockpit</h2>
        <p style={{ margin:'0 0 24px', color:'var(--muted)', fontSize:13 }}>Enter your admin PIN</p>
        <input type="password" value={pin} onChange={e => setPin(e.target.value)} onKeyDown={e => e.key==='Enter' && tryUnlock()} placeholder="PIN" maxLength={10} autoFocus style={{ width:'100%', padding:12, borderRadius:10, fontSize:20, border:`1.5px solid ${error?'#ef4444':'#e2e8f0'}`, textAlign:'center', letterSpacing:8, outline:'none', boxSizing:'border-box', marginBottom: error ? 8 : 16 }} />
        {error && <p style={{ color:'#ef4444', fontSize:12, margin:'0 0 12px' }}>{error}</p>}
        <button onClick={tryUnlock} style={{ width:'100%', padding:12, borderRadius:10, border:'none', background:'linear-gradient(135deg,#1e40af,#3b82f6)', color:'white', fontWeight:700, fontSize:15, cursor:'pointer' }}>Unlock</button>
        <p style={{ margin:'12px 0 0', color:'var(--subtle)', fontSize:11 }}>Default PIN: 1234 (change in Settings)</p>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color, sub }) {
  return (
    <div style={{ background:'white', borderRadius:14, padding:'18px 20px', border:'1px solid #e2e8f0', boxShadow:'0 2px 8px rgba(0,0,0,.04)' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
        <div>
          <div style={{ fontSize:12, color:'var(--muted)', marginBottom:4 }}>{label}</div>
          <div style={{ fontSize:28, fontWeight:800, lineHeight:1 }}>{value ?? '—'}</div>
          {sub && <div style={{ fontSize:11, color:'var(--subtle)', marginTop:4 }}>{sub}</div>}
        </div>
        <div style={{ width:42, height:42, borderRadius:12, background:`${color}18`, display:'flex', alignItems:'center', justifyContent:'center' }}><Icon size={20} color={color} /></div>
      </div>
    </div>
  );
}

function BarChart({ data, valueKey, label, color }) {
  const max = Math.max(...data.map(d => d[valueKey]), 1);
  return (
    <div>
      <div style={{ fontSize:12, fontWeight:600, color:'var(--muted)', marginBottom:12 }}>{label}</div>
      <div style={{ display:'flex', gap:5, alignItems:'flex-end', height:72 }}>
        {data.map((d,i) => (
          <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:3 }}>
            <div style={{ fontSize:9, color:'var(--subtle)' }}>{d[valueKey]||''}</div>
            <div style={{ width:'100%', background:color, borderRadius:'3px 3px 0 0', height:`${(d[valueKey]/max)*52}px`, minHeight: d[valueKey]?4:0, transition:'height .4s' }} />
            <div style={{ fontSize:8, color:'var(--subtle)', textAlign:'center', lineHeight:1.2 }}>{d.date?.split(',')[0]}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function OverviewTab() {
  const [a, setA] = useState(null);
  useEffect(() => { setA(getAnalytics()); }, []);
  if (!a) return null;
  const maxTopic = a.topTopics[0]?.count || 1;
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:18 }}>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:14 }}>
        <StatCard label="Conversations" value={a.totalConversations} icon={MessageSquare} color="#3b82f6" sub="All time" />
        <StatCard label="Tickets Raised" value={a.totalTickets} icon={Ticket} color="#f59e0b" sub={`${a.openTickets} open`} />
        <StatCard label="Resolved" value={a.resolvedTickets} icon={CheckCircle} color="#10b981" sub={`${a.inProgressTickets} in progress`} />
        <StatCard label="Satisfaction" value={a.satisfactionRate !== null ? `${a.satisfactionRate}%` : '—'} icon={TrendingUp} color="#8b5cf6" sub={a.rated ? `${a.rated} ratings` : 'No ratings yet'} />
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
        <div style={{ background:'white', borderRadius:14, padding:18, border:'1px solid #e2e8f0' }}><BarChart data={a.last7Days} valueKey="conversations" label="Conversations — last 7 days" color="#3b82f6" /></div>
        <div style={{ background:'white', borderRadius:14, padding:18, border:'1px solid #e2e8f0' }}><BarChart data={a.last7Days} valueKey="tickets" label="Tickets — last 7 days" color="#f59e0b" /></div>
        <div style={{ background:'white', borderRadius:14, padding:18, border:'1px solid #e2e8f0' }}>
          <div style={{ fontSize:12, fontWeight:600, color:'var(--muted)', marginBottom:14 }}>Top Topics Asked</div>
          {a.topTopics.length===0 ? <p style={{ color:'var(--subtle)', fontSize:13 }}>No data yet</p> : a.topTopics.map(({ topic, count, color }) => (
            <div key={topic} style={{ marginBottom:10 }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:3 }}><span style={{ fontSize:12, color:'var(--muted)' }}>{topic}</span><span style={{ fontSize:12, fontWeight:700, color }}>{count}</span></div>
              <div style={{ background:'#f1f5f9', borderRadius:999, height:5 }}><div style={{ background:color, width:`${(count/maxTopic)*100}%`, height:'100%', borderRadius:999 }} /></div>
            </div>
          ))}
        </div>
        <div style={{ background:'white', borderRadius:14, padding:18, border:'1px solid #e2e8f0' }}>
          <div style={{ fontSize:12, fontWeight:600, color:'var(--muted)', marginBottom:14 }}>Ticket Status</div>
          {[['Open',a.openTickets,'#ef4444'],['In Progress',a.inProgressTickets,'#f59e0b'],['Resolved',a.resolvedTickets,'#10b981']].map(([l,v,c]) => (
            <div key={l} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}><div style={{ width:9, height:9, borderRadius:'50%', background:c }} /><span style={{ fontSize:13, color:'var(--muted)' }}>{l}</span></div>
              <span style={{ fontSize:14, fontWeight:700, color:c }}>{v}</span>
            </div>
          ))}
          {a.totalTickets===0 && <p style={{ color:'var(--subtle)', fontSize:13 }}>No tickets yet</p>}
        </div>
      </div>
    </div>
  );
}

function ConversationsTab() {
  const [convs, setConvs] = useState([]);
  const [sel, setSel] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => { setConvs(getConversations()); }, []);
  const filtered = convs.filter(c => c.employeeName.toLowerCase().includes(q.toLowerCase()) || (c.tags||[]).some(t => t.toLowerCase().includes(q.toLowerCase())));
  const selConv = sel ? convs.find(c => c.id === sel) : null;
  return (
    <div style={{ display:'flex', gap:16, height:'100%', minHeight:0 }}>
      <div style={{ width:280, flexShrink:0, display:'flex', flexDirection:'column', gap:10, minHeight:0 }}>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name or topic…" style={{ padding:'8px 12px', borderRadius:8, border:'1.5px solid #e2e8f0', fontSize:13, outline:'none', flexShrink:0 }} />
        <div style={{ overflowY:'auto', flex:1, display:'flex', flexDirection:'column', gap:8 }}>
          {filtered.length===0 && <p style={{ color:'var(--subtle)', fontSize:13, textAlign:'center', marginTop:20 }}>No conversations found</p>}
          {filtered.map(c => (
            <div key={c.id} onClick={() => setSel(c.id)} style={{ padding:'11px 13px', borderRadius:10, cursor:'pointer', border:`1.5px solid ${sel===c.id?'#3b82f6':'#e2e8f0'}`, background: sel===c.id?'#eff6ff':'white' }}>
              <div style={{ display:'flex', justifyContent:'space-between' }}><span style={{ fontWeight:600, fontSize:13 }}>{c.employeeName}</span><span style={{ fontSize:10, color:'var(--subtle)' }}>{new Date(c.lastMessageAt).toLocaleDateString()}</span></div>
              <div style={{ marginTop:4, display:'flex', flexWrap:'wrap', gap:3 }}>
                {(c.tags||[]).slice(0,2).map(t => <span key={t} style={{ fontSize:10, padding:'2px 7px', borderRadius:999, background:`${TOPIC_COLORS[t]||'#94a3b8'}18`, color:TOPIC_COLORS[t]||'#94a3b8' }}>{t}</span>)}
                {c.ticketRaised && <span style={{ fontSize:10, padding:'2px 7px', borderRadius:999, background:'#fef3c7', color:'#d97706' }}>Ticket</span>}
                {c.satisfaction && <span style={{ fontSize:10, padding:'2px 7px', borderRadius:999, background: c.satisfaction==='satisfied'?'#dcfce7':'#fee2e2', color: c.satisfaction==='satisfied'?'#16a34a':'#dc2626' }}>{c.satisfaction==='satisfied'?'👍':'👎'}</span>}
              </div>
              <div style={{ fontSize:11, color:'var(--subtle)', marginTop:3 }}>{c.messages.length} messages</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ flex:1, background:'white', borderRadius:14, border:'1px solid #e2e8f0', overflow:'hidden', display:'flex', flexDirection:'column', minHeight:0 }}>
        {!selConv ? (
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'100%', color:'var(--subtle)' }}><MessageSquare size={32} style={{ marginBottom:10 }} /><p style={{ fontSize:14 }}>Select a conversation to view</p></div>
        ) : (
          <>
            <div style={{ padding:'14px 18px', borderBottom:'1px solid #e2e8f0', background:'#f8fafc', flexShrink:0 }}>
              <div style={{ fontWeight:700, fontSize:14 }}>{selConv.employeeName}</div>
              <div style={{ fontSize:12, color:'var(--muted)', marginTop:2 }}>{new Date(selConv.startedAt).toLocaleString()} · {selConv.messages.length} messages</div>
            </div>
            <div style={{ flex:1, overflowY:'auto', padding:'16px 18px', display:'flex', flexDirection:'column', gap:10 }}>
              {selConv.messages.map(msg => (
                <div key={msg.id} style={{ display:'flex', flexDirection: msg.role==='employee'?'row-reverse':'row', gap:8 }}>
                  <div style={{ maxWidth:'75%', padding:'10px 14px', borderRadius:12, background: msg.role==='employee'?'#2563eb':'#f1f5f9', color: msg.role==='employee'?'white':'var(--text)', fontSize:13, lineHeight:1.6 }}>
                    <div style={{ fontWeight:600, fontSize:10, marginBottom:3, opacity:.7 }}>{msg.role==='employee'?selConv.employeeName:'HR Assistant'}</div>
                    <p style={{ margin:0, whiteSpace:'pre-wrap' }}>{msg.content}</p>
                    <div style={{ fontSize:10, marginTop:3, opacity:.6, textAlign:'right' }}>{new Date(msg.timestamp).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</div>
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

const ST = { open:['#fee2e2','#dc2626','Open'], 'in-progress':['#fef3c7','#d97706','In Progress'], resolved:['#dcfce7','#16a34a','Resolved'] };
const PR = { low:'#64748b', medium:'#d97706', high:'#dc2626' };

function TicketCard({ ticket, onUpdate }) {
  const [open, setOpen] = useState(false);
  const [resp, setResp] = useState(ticket.hrResponse || '');
  const [by, setBy] = useState('');
  const [bg,tc,label] = ST[ticket.status] || ST.open;
  const resolve = () => { const u = updateTicket(ticket.id, { hrResponse:resp, hrRespondedBy: by||'HR Team', hrRespondedAt: new Date().toISOString(), status:'resolved' }); onUpdate(u); setOpen(false); };
  return (
    <div style={{ background:'white', borderRadius:12, border:'1px solid #e2e8f0', overflow:'hidden', marginBottom:10 }}>
      <div onClick={() => setOpen(!open)} style={{ padding:'13px 16px', cursor:'pointer', display:'flex', justifyContent:'space-between', alignItems:'center', borderLeft:`4px solid ${tc}` }}>
        <div style={{ flex:1 }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
            <span style={{ fontWeight:600, fontSize:13 }}>{ticket.subject}</span>
            <span style={{ fontSize:11, padding:'2px 8px', borderRadius:999, background:bg, color:tc, fontWeight:600 }}>{label}</span>
            <span style={{ fontSize:11, color:PR[ticket.priority], fontWeight:600 }}>{ticket.priority} priority</span>
          </div>
          <div style={{ fontSize:12, color:'var(--muted)', marginTop:3 }}>From <strong>{ticket.employeeName}</strong> · {new Date(ticket.createdAt).toLocaleString()}</div>
        </div>
        {open ? <ChevronDown size={16} color="var(--subtle)" /> : <ChevronRight size={16} color="var(--subtle)" />}
      </div>
      {open && (
        <div style={{ padding:'13px 16px', borderTop:'1px solid #e2e8f0', background:'#f8fafc' }}>
          {ticket.description && <div style={{ marginBottom:14 }}><div style={{ fontSize:11, fontWeight:600, color:'var(--muted)', marginBottom:5 }}>Employee Description</div><p style={{ fontSize:13, lineHeight:1.6, margin:0 }}>{ticket.description}</p></div>}
          {ticket.hrResponse && <div style={{ marginBottom:14, padding:12, borderRadius:8, background:'#dcfce7', border:'1px solid #bbf7d0' }}><div style={{ fontSize:11, fontWeight:600, color:'#16a34a', marginBottom:4 }}>HR Response — {ticket.hrRespondedBy} · {ticket.hrRespondedAt && new Date(ticket.hrRespondedAt).toLocaleString()}</div><p style={{ fontSize:13, lineHeight:1.6, margin:0 }}>{ticket.hrResponse}</p></div>}
          {ticket.status !== 'resolved' && (
            <div>
              <input value={by} onChange={e => setBy(e.target.value)} placeholder="Your name (e.g. Jane, HR Manager)" style={{ width:'100%', padding:'8px 10px', borderRadius:8, border:'1px solid #e2e8f0', fontSize:13, fontFamily:'inherit', marginBottom:8, boxSizing:'border-box' }} />
              <textarea value={resp} onChange={e => setResp(e.target.value)} placeholder="Type your response to the employee…" rows={4} style={{ width:'100%', padding:'9px 10px', borderRadius:8, border:'1px solid #e2e8f0', fontSize:13, fontFamily:'inherit', resize:'vertical', boxSizing:'border-box', marginBottom:8 }} />
              <div style={{ display:'flex', gap:8 }}>
                <button onClick={resolve} disabled={!resp.trim()} style={{ padding:'8px 14px', borderRadius:8, border:'none', background: resp.trim()?'#2563eb':'#cbd5e1', color:'white', fontWeight:600, fontSize:13, cursor: resp.trim()?'pointer':'default', display:'flex', alignItems:'center', gap:5 }}><Send size={13} /> Respond & Resolve</button>
                <button onClick={() => { updateTicket(ticket.id,{status:'in-progress'}); onUpdate({...ticket,status:'in-progress'}); }} style={{ padding:'8px 14px', borderRadius:8, border:'1px solid #e2e8f0', background:'white', color:'var(--muted)', fontSize:13, cursor:'pointer' }}>Mark In Progress</button>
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
  useEffect(() => { setTickets(getTickets()); }, []);
  const filtered = tickets.filter(t => filter==='all' || t.status===filter);
  const onUpdate = u => setTickets(prev => prev.map(t => t.id===u.id ? u : t));
  return (
    <div>
      <div style={{ display:'flex', gap:6, marginBottom:18, flexWrap:'wrap' }}>
        {['all','open','in-progress','resolved'].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{ padding:'6px 14px', borderRadius:8, border:'none', cursor:'pointer', fontWeight:600, fontSize:12, background: filter===f?'#2563eb':'#f1f5f9', color: filter===f?'white':'var(--muted)' }}>
            {f==='all'?'All':f==='in-progress'?'In Progress':f[0].toUpperCase()+f.slice(1)}{' '}
            <span style={{ fontSize:10, background: filter===f?'rgba(255,255,255,.25)':'#e2e8f0', padding:'1px 5px', borderRadius:999 }}>{tickets.filter(t => f==='all'||t.status===f).length}</span>
          </button>
        ))}
      </div>
      {filtered.length===0 ? <div style={{ textAlign:'center', padding:50, color:'var(--subtle)' }}><Ticket size={32} style={{ marginBottom:10 }} /><p>No tickets in this category</p></div> : filtered.map(t => <TicketCard key={t.id} ticket={t} onUpdate={onUpdate} />)}
    </div>
  );
}

function PolicyTab() {
  const [policy, setPolicy] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState({ text:'', type:'' });
  const fileRef = useRef(null);
  useEffect(() => { const p = getPolicy(); setPolicy(p); setDraft(p.content); }, []);
  const upload = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    setUploading(true); setMsg({ text:'', type:'' });
    try {
      const text = file.name.endsWith('.pdf') ? await extractTextFromPDF(file) : await file.text();
      const saved = savePolicy({ content:text, filename:file.name });
      setPolicy(saved); setDraft(text);
      setMsg({ text:`Policy updated from "${file.name}" (v${saved.version})`, type:'success' });
    } catch { setMsg({ text:'Failed to read the file. Please try a .pdf or .txt file.', type:'error' }); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value=''; }
  };
  const saveEdit = () => { const saved = savePolicy({ content:draft, filename:policy?.filename }); setPolicy(saved); setEditing(false); setMsg({ text:`Policy saved (v${saved.version})`, type:'success' }); };
  if (!policy) return null;
  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:10, marginBottom:16 }}>
        <div style={{ fontSize:13, color:'var(--muted)' }}><strong>{policy.filename}</strong> · Version {policy.version} · {new Date(policy.uploadedAt).toLocaleString()}</div>
        <div style={{ display:'flex', gap:8 }}>
          <button onClick={() => fileRef.current?.click()} disabled={uploading} style={{ padding:'8px 14px', borderRadius:8, border:'none', background:'#2563eb', color:'white', fontWeight:600, fontSize:13, cursor:'pointer', display:'flex', alignItems:'center', gap:5 }}><Upload size={13} /> {uploading?'Reading…':'Upload PDF / TXT'}</button>
          <button onClick={() => setEditing(!editing)} style={{ padding:'8px 14px', borderRadius:8, border:'1px solid #e2e8f0', background:'white', color:'var(--muted)', fontWeight:600, fontSize:13, cursor:'pointer' }}>{editing?'Cancel':'Edit Policy'}</button>
          <input ref={fileRef} type="file" accept=".pdf,.txt" style={{ display:'none' }} onChange={upload} />
        </div>
      </div>
      {msg.text && <div style={{ padding:'9px 13px', borderRadius:8, fontSize:13, marginBottom:12, display:'flex', justifyContent:'space-between', background: msg.type==='success'?'#dcfce7':'#fee2e2', color: msg.type==='success'?'#16a34a':'#dc2626' }}>{msg.text}<button onClick={() => setMsg({text:'',type:''})} style={{ background:'none', border:'none', cursor:'pointer', color:'inherit' }}><X size={13} /></button></div>}
      {editing ? (
        <div>
          <textarea value={draft} onChange={e => setDraft(e.target.value)} rows={28} style={{ width:'100%', padding:14, borderRadius:10, border:'1.5px solid #3b82f6', fontSize:13, fontFamily:'monospace', lineHeight:1.7, resize:'vertical', boxSizing:'border-box' }} />
          <button onClick={saveEdit} style={{ marginTop:10, padding:'9px 18px', borderRadius:8, border:'none', background:'#2563eb', color:'white', fontWeight:600, cursor:'pointer' }}>Save Changes</button>
        </div>
      ) : (
        <div style={{ background:'white', borderRadius:12, border:'1px solid #e2e8f0', padding:'18px 22px', maxHeight:'58vh', overflowY:'auto' }}>
          <pre style={{ fontSize:13, lineHeight:1.8, whiteSpace:'pre-wrap', fontFamily:'inherit', margin:0 }}>{policy.content}</pre>
        </div>
      )}
    </div>
  );
}

function SettingsTab() {
  const [st, setSt] = useState(getSettings());
  const [apiKey, setApiKey] = useState(getApiKey());
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const save = () => { saveSettings(st); saveApiKey(apiKey); setSaved(true); setTimeout(() => setSaved(false), 3000); };
  const field = (label, key, type='text') => (
    <div style={{ marginBottom:14 }}>
      <label style={{ fontSize:12, fontWeight:600, color:'#475569', display:'block', marginBottom:4 }}>{label}</label>
      <input type={type} value={st[key]||''} onChange={e => setSt(x => ({...x,[key]:e.target.value}))} style={{ width:'100%', padding:'9px 11px', borderRadius:8, border:'1.5px solid #e2e8f0', fontSize:14, fontFamily:'inherit', boxSizing:'border-box' }} />
    </div>
  );
  return (
    <div style={{ maxWidth:500 }}>
      <div style={{ background:'white', borderRadius:14, padding:22, border:'1px solid #e2e8f0', marginBottom:16 }}>
        <div style={{ fontSize:13, fontWeight:700, marginBottom:14 }}>General</div>
        {field('Company Name','companyName')}
        {field('Chatbot Name','chatbotName')}
        <div style={{ marginBottom:14 }}>
          <label style={{ fontSize:12, fontWeight:600, color:'#475569', display:'block', marginBottom:4 }}>Welcome Message</label>
          <textarea value={st.welcomeMessage||''} onChange={e => setSt(x => ({...x,welcomeMessage:e.target.value}))} rows={3} style={{ width:'100%', padding:'9px 11px', borderRadius:8, border:'1.5px solid #e2e8f0', fontSize:14, fontFamily:'inherit', resize:'vertical', boxSizing:'border-box' }} />
        </div>
        {field('HR Admin PIN','hrAdminPin','password')}
      </div>
      <div style={{ background:'white', borderRadius:14, padding:22, border:'1px solid #e2e8f0', marginBottom:16 }}>
        <div style={{ fontSize:13, fontWeight:700, marginBottom:6 }}>Claude API Key</div>
        <p style={{ fontSize:12, color:'var(--muted)', margin:'0 0 12px', lineHeight:1.5 }}>Powers the chatbot intelligence. Stored in your browser only. Get your key at <strong>console.anthropic.com</strong>.</p>
        <div style={{ position:'relative' }}>
          <input type={showKey?'text':'password'} value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="sk-ant-…" style={{ width:'100%', padding:'9px 38px 9px 11px', borderRadius:8, border:'1.5px solid #e2e8f0', fontSize:14, fontFamily:'monospace', boxSizing:'border-box' }} />
          <button onClick={() => setShowKey(!showKey)} style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'var(--subtle)' }}>{showKey ? <EyeOff size={15} /> : <Eye size={15} />}</button>
        </div>
      </div>
      <button onClick={save} style={{ padding:'10px 22px', borderRadius:10, border:'none', background: saved?'#10b981':'#2563eb', color:'white', fontWeight:700, fontSize:14, cursor:'pointer', transition:'background .3s' }}>{saved?'✓ Saved':'Save Settings'}</button>
    </div>
  );
}

const TABS = [
  { id:'overview', label:'Overview', icon:BarChart2 },
  { id:'conversations', label:'Conversations', icon:MessageSquare },
  { id:'tickets', label:'Tickets', icon:Ticket },
  { id:'policy', label:'Policy', icon:FileText },
  { id:'settings', label:'Settings', icon:Settings },
];
const COMPONENTS = { overview:OverviewTab, conversations:ConversationsTab, tickets:TicketsTab, policy:PolicyTab, settings:SettingsTab };

export default function HRCockpit() {
  const [unlocked, setUnlocked] = useState(false);
  const [tab, setTab] = useState('overview');
  const [rev, setRev] = useState(0);
  return (
    <div style={{ display:'flex', height:'100%', minHeight:0 }}>
      {!unlocked ? <LockScreen onUnlock={() => setUnlocked(true)} /> : (
        <>
          <div style={{ width:188, flexShrink:0, background:'white', borderRadius:'14px 0 0 14px', border:'1px solid #e2e8f0', padding:'18px 10px', display:'flex', flexDirection:'column' }}>
            <div style={{ fontWeight:800, fontSize:14, paddingLeft:8, marginBottom:18 }}>HR Cockpit</div>
            {TABS.map(({ id, label, icon:Icon }) => (
              <button key={id} onClick={() => { setTab(id); setRev(r => r+1); }} style={{ display:'flex', alignItems:'center', gap:9, padding:'9px 10px', borderRadius:8, border:'none', cursor:'pointer', width:'100%', textAlign:'left', fontFamily:'inherit', fontSize:13, marginBottom:2, fontWeight: tab===id?700:500, background: tab===id?'#eff6ff':'transparent', color: tab===id?'#2563eb':'var(--muted)' }}>
                <Icon size={15} />{label}
              </button>
            ))}
            <div style={{ flex:1 }} />
            <button onClick={() => setUnlocked(false)} style={{ display:'flex', alignItems:'center', gap:6, padding:'7px 10px', borderRadius:8, border:'none', cursor:'pointer', background:'transparent', color:'var(--subtle)', fontSize:12, fontFamily:'inherit' }}><Lock size={13} /> Lock</button>
          </div>
          <div style={{ flex:1, background:'#f8fafc', borderRadius:'0 14px 14px 0', border:'1px solid #e2e8f0', borderLeft:'none', padding:22, overflowY:'auto', display:'flex', flexDirection:'column', minHeight:0 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:18, flexShrink:0 }}>
              <h2 style={{ margin:0, fontSize:17 }}>{TABS.find(t => t.id===tab)?.label}</h2>
              <button onClick={() => setRev(r => r+1)} style={{ background:'none', border:'1px solid #e2e8f0', borderRadius:8, padding:'5px 10px', cursor:'pointer', color:'var(--muted)', display:'flex', alignItems:'center', gap:4, fontSize:12 }}><RefreshCw size={12} /> Refresh</button>
            </div>
            {React.createElement(COMPONENTS[tab], { key:`${tab}-${rev}` })}
          </div>
        </>
      )}
    </div>
  );
}
