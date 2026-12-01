import React, { useState } from 'react';
import { 
  X, 
  Send, 
  Sparkles
} from 'lucide-react';

interface SimulatorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  tenant: any;
}

interface Message {
  sender: 'user' | 'bot';
  text: string;
  time: string;
}

export const SimulatorDrawer: React.FC<SimulatorDrawerProps> = ({
  isOpen,
  onClose,
  tenant
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'bot',
      text: `Good morning Marcus! Reaching out on behalf of ${tenant.business_name || 'Island Commercial Group'}. We noticed your operations in Georgetown and wanted to share our preferred corporate container rates. Would Thursday 2pm work for a brief call?`,
      time: '10:00 AM'
    }
  ]);
  const [inputMsg, setInputMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || inputMsg;
    if (!text.trim() || isLoading) return;

    const userMessage: Message = {
      sender: 'user',
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMsg('');
    setIsLoading(true);

    try {
      const resp = await fetch('/api/simulator/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          tenantId: 'tenant-default',
          phone: '+18685551234'
        })
      });

      if (resp.ok) {
        const data = await resp.json();
        setMessages(prev => [
          ...prev,
          {
            sender: 'bot',
            text: data.reply || "Thanks for your response! Let's arrange a time to speak.",
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      } else {
        // Fallback response for offline sandbox
        setTimeout(() => {
          let botReply = "Understood Marcus! I have noted your preferences. What time suits you best this week?";
          if (text.toLowerCase().includes('stop') || text.toLowerCase().includes('unsubscribe')) {
            botReply = "You have been unsubscribed. You will not receive further automated outreach from Closr.";
          } else if (text.toLowerCase().includes('price') || text.toLowerCase().includes('cost') || text.toLowerCase().includes('expensive')) {
            botReply = "Understood on budget! For high-volume Caribbean routes, we offer tiered freight discounts starting at 15% off standard tariffs. Would you like me to send our 2026 rate schedule?";
          } else if (text.toLowerCase().includes('bot') || text.toLowerCase().includes('ai') || text.toLowerCase().includes('human')) {
            botReply = "I am Closr, an AI sales assistant for Island Commercial Group. I can answer logistics queries and connect you directly with our senior operations director.";
          }

          setMessages(prev => [
            ...prev,
            {
              sender: 'bot',
              text: botReply,
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }
          ]);
        }, 500);
      }
    } catch {
      setTimeout(() => {
        setMessages(prev => [
          ...prev,
          {
            sender: 'bot',
            text: "Thanks Marcus! I've noted that. Let me know if Thursday 2pm or Friday 10am works best for a call.",
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      }, 500);
    } finally {
      setIsLoading(false);
    }
  };

  const testPrompts = [
    { label: '💰 Price Objection', text: 'Your container shipping rates seem too expensive compared to local options.' },
    { label: '🤖 "Are you a bot?"', text: 'Is this an AI or a real person at the office?' },
    { label: '🎙️ Voice Note Request', text: 'Can you send me a voice note explaining how your customs clearance works?' },
    { label: '🛑 STOP (Opt-Out Test)', text: 'STOP messaging me, lose my number.' },
    { label: '📅 Book Meeting', text: 'Sure, Friday at 10am works for me.' }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="bg-[#075e54] text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-400 text-slate-900 font-black flex items-center justify-center">
              C
            </div>
            <div>
              <h3 className="font-bold text-sm">Closr AI SDR (Simulator)</h3>
              <p className="text-[10px] text-emerald-200">Meta Cloud API Live Sandbox</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-emerald-100 hover:text-white p-1 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Objection Test Buttons */}
        <div className="bg-slate-100 p-3 border-b border-slate-200">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1">
            <Sparkles size={12} className="text-teal-600" /> Test Caribbean Objection Handling:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {testPrompts.map((item, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(item.text)}
                className="text-[11px] bg-white border border-slate-200 hover:border-teal-500 text-slate-700 px-2.5 py-1 rounded-lg font-medium shadow-2xs transition-all cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* WhatsApp Chat Area */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#e5ddd5]">
          {messages.map((m, idx) => (
            <div 
              key={idx}
              className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div 
                className={`max-w-[82%] rounded-2xl p-3 text-xs shadow-xs ${
                  m.sender === 'user'
                    ? 'bg-[#dcf8c6] text-slate-800 rounded-tr-none'
                    : 'bg-white text-slate-800 rounded-tl-none'
                }`}
              >
                <p className="leading-relaxed">{m.text}</p>
                <span className="block text-[9px] text-slate-400 text-right mt-1">{m.time}</span>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex items-center gap-2 text-xs text-slate-500 italic bg-white/70 p-2 rounded-xl max-w-fit">
              <Sparkles size={12} className="animate-spin text-teal-600" /> Closr AI is typing...
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-3 bg-slate-100 border-t border-slate-200">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputMsg}
              onChange={(e) => setInputMsg(e.target.value)}
              placeholder="Type WhatsApp reply as prospect..."
              className="flex-1 bg-white border border-slate-300 px-4 py-2.5 rounded-full text-xs font-medium text-slate-800 focus:ring-2 focus:ring-teal-500 outline-none"
            />
            <button
              type="submit"
              disabled={isLoading}
              className="w-10 h-10 bg-[#075e54] text-white rounded-full flex items-center justify-center shadow hover:bg-[#064e46] transition-all cursor-pointer disabled:opacity-50"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
