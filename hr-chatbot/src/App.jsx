import React, { useState } from 'react';
import { MessageSquare, BarChart2, Shield } from 'lucide-react';
import ChatbotWidget from './components/HRChatbot/ChatbotWidget';
import HRCockpit from './components/HRCockpit/HRCockpit';
import { getSettings } from './utils/hrDataStore';

export default function App() {
  const [view, setView] = useState('chat');
  const settings = getSettings();

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #e0e7ff 0%, #f0f4f8 40%, #e0f2fe 100%)',
      display: 'flex', flexDirection: 'column',
    }}>
      <nav style={{
        background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(12px)',
        borderBottom: '1px solid #e2e8f0',
        padding: '0 24px', height: 58,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        position: 'sticky', top: 0, zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 9,
            background: 'linear-gradient(135deg,#1e40af,#3b82f6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18,
          }}>🤝</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, color: '#1e293b', lineHeight: 1 }}>
              {settings.companyName}
            </div>
            <div style={{ fontSize: 11, color: '#64748b' }}>HR Policy Assistant</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {[
            { id: 'chat', label: 'HR Chatbot', icon: MessageSquare },
            { id: 'cockpit', label: 'HR Cockpit', icon: BarChart2 },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setView(id)}
              style={{
                padding: '7px 14px', borderRadius: 8, border: 'none', cursor: 'pointer',
                fontFamily: 'inherit', fontWeight: 700, fontSize: 13,
                display: 'flex', alignItems: 'center', gap: 6,
                background: view === id ? '#2563eb' : 'rgba(0,0,0,0.05)',
                color: view === id ? 'white' : '#64748b',
                transition: 'all .15s',
              }}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
      </nav>
      <main style={{
        flex: 1, padding: '28px 24px',
        maxWidth: view === 'cockpit' ? 1320 : 760,
        width: '100%', margin: '0 auto',
        display: 'flex', flexDirection: 'column',
      }}>
        {view === 'chat' && (
          <div style={{ flex: 1, height: 'calc(100vh - 130px)', minHeight: 520 }}>
            <ChatbotWidget />
          </div>
        )}
        {view === 'cockpit' && (
          <div style={{ flex: 1, height: 'calc(100vh - 130px)', minHeight: 520 }}>
            <HRCockpit />
          </div>
        )}
      </main>
      <footer style={{ textAlign: 'center', padding: '12px 0', fontSize: 11, color: '#94a3b8', borderTop: '1px solid #e2e8f0', background: 'rgba(255,255,255,0.6)' }}>
        <Shield size={10} style={{ verticalAlign: 'middle', marginRight: 4 }} />
        All conversations are private. Powered by Anthropic Claude.
      </footer>
    </div>
  );
}
