import React, { useState } from 'react';
import { 
  Send, 
  AlertCircle, 
  Bot, 
  User, 
  ShieldAlert, 
  Calendar,
  Columns,
  MessageSquare
} from 'lucide-react';
import { PipelineBoard } from './PipelineBoard';
import { ContactProfileDrawer } from './ContactProfileDrawer';

interface ChatMessage {
  sender: 'prospect' | 'agent' | 'human';
  text: string;
  timestamp: string;
}

interface Conversation {
  id: string;
  lead_name: string;
  business_name: string;
  phone: string;
  needs_human_intervention: boolean;
  status: 'active' | 'human_takeover' | 'scheduled' | 'closed';
  messages: ChatMessage[];
  sentiment?: 'warm' | 'neutral' | 'skeptical' | 'ready_to_close';
}

interface InboxProps {
  conversations: Conversation[];
  onTakeover: (conversationId: string, replyText: string) => void;
}

export const Inbox: React.FC<InboxProps> = ({ conversations, onTakeover }) => {
  const [selectedId, setSelectedId] = useState<string>(conversations[0]?.id || 'conv-1');
  const [replyText, setReplyText] = useState('');
  
  // Custom states for visual pipeline toggle & rich contact drawers
  const [viewMode, setViewMode] = useState<'chat' | 'pipeline'>('chat');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  const currentConv = conversations.find(c => c.id === selectedId) || conversations[0];

  const handleSendTakeover = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !currentConv) return;
    onTakeover(currentConv.id, replyText);
    setReplyText('');
  };

  const handleSelectLeadFromPipeline = (leadId: string) => {
    setSelectedLeadId(leadId);
  };

  const handleRefreshData = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="flex flex-col gap-4 h-[calc(100vh-140px)]">
      
      {/* Tab Selector / View Mode Toggle */}
      <div className="flex justify-between items-center bg-slate-100 p-1.5 rounded-2xl w-fit self-start">
        <button
          onClick={() => setViewMode('chat')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
            viewMode === 'chat' 
              ? 'bg-white text-slate-800 shadow-sm' 
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <MessageSquare size={14} />
          <span>Chat Conversations</span>
        </button>
        <button
          onClick={() => setViewMode('pipeline')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
            viewMode === 'pipeline' 
              ? 'bg-white text-slate-800 shadow-sm' 
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Columns size={14} />
          <span>Visual Kanban Pipeline</span>
        </button>
      </div>

      {viewMode === 'chat' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
          {/* Left List of Conversations */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-800">Active Conversations</h3>
                <p className="text-[11px] text-slate-400">Live WhatsApp prospect interactions</p>
              </div>
              <span className="text-xs font-bold bg-teal-50 text-teal-700 px-2.5 py-1 rounded-full">
                {conversations.length} Active
              </span>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {conversations.map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => {
                    setSelectedId(conv.id);
                    setSelectedLeadId(conv.id); // Clicking matches lead details id
                  }}
                  className={`p-4 cursor-pointer transition-all hover:bg-slate-50 ${
                    selectedId === conv.id ? 'bg-teal-50/50 border-l-4 border-teal-500' : ''
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-xs font-bold text-slate-800 truncate">{conv.business_name}</span>
                    <span className="text-[10px] text-slate-400">
                      {conv.messages[conv.messages.length - 1]?.timestamp || 'Now'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 font-medium truncate">{conv.lead_name}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-1">
                    {conv.messages[conv.messages.length - 1]?.text || 'No messages yet'}
                  </p>

                  <div className="flex items-center gap-2 mt-2">
                    {conv.needs_human_intervention && (
                      <span className="bg-red-100 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <AlertCircle size={10} /> Human Needed
                      </span>
                    )}
                    {conv.status === 'human_takeover' && (
                      <span className="bg-purple-100 text-purple-700 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <User size={10} /> Human Takeover
                      </span>
                    )}
                    {conv.status === 'scheduled' && (
                      <span className="bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Calendar size={10} /> Meeting Booked
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Detailed Chat & Takeover Window */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
            {currentConv ? (
              <>
                {/* Header */}
                <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                  <div>
                    <h3 className="text-base font-black text-slate-800">{currentConv.business_name}</h3>
                    <p className="text-xs text-slate-500 font-medium">
                      {currentConv.lead_name} • {currentConv.phone}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => setSelectedLeadId(currentConv.id)}
                      className="px-3 py-1 bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-xs font-bold rounded-xl transition-all"
                    >
                      View Full Profile
                    </button>
                    {currentConv.needs_human_intervention && (
                      <div className="px-3 py-1 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs font-bold flex items-center gap-1.5">
                        <ShieldAlert size={14} className="text-amber-600" />
                        <span>Bot alerted manager</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Message Stream */}
                <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-[#f8fafc]">
                  {currentConv.messages.map((msg, idx) => {
                    const isProspect = msg.sender === 'prospect';
                    const isHuman = msg.sender === 'human';
                    return (
                      <div 
                        key={idx}
                        className={`flex flex-col ${isProspect ? 'items-start' : 'items-end'}`}
                      >
                        <div className="flex items-center gap-1.5 mb-1 px-1">
                          {isProspect ? (
                            <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                              <User size={10} /> {currentConv.lead_name}
                            </span>
                          ) : isHuman ? (
                            <span className="text-[10px] font-bold text-purple-600 flex items-center gap-1">
                              <User size={10} /> You (Human Takeover)
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-teal-600 flex items-center gap-1">
                              <Bot size={10} /> Closr AI (SDR)
                            </span>
                          )}
                          <span className="text-[9px] text-slate-400">{msg.timestamp}</span>
                        </div>

                        <div 
                          className={`max-w-[80%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-sm ${
                            isProspect 
                              ? 'bg-white text-slate-800 border border-slate-200 rounded-tl-sm'
                              : isHuman
                              ? 'bg-purple-600 text-white rounded-tr-sm'
                              : 'bg-teal-600 text-white rounded-tr-sm'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Live Takeover Bar */}
                <div className="p-4 bg-white border-t border-slate-100">
                  <form onSubmit={handleSendTakeover} className="flex gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Type a direct WhatsApp reply (takes over from AI SDR)..."
                      className="flex-1 bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-teal-500 outline-none"
                    />
                    <button
                      type="submit"
                      className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm"
                    >
                      <Send size={14} /> Send & Take Over
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center p-8 text-center text-slate-400">
                Select a conversation from the left to view transcripts.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 bg-white rounded-3xl border border-slate-200 shadow-sm p-5 overflow-hidden">
          <PipelineBoard 
            tenantId="t-101" 
            onSelectLead={handleSelectLeadFromPipeline} 
            refreshTrigger={refreshTrigger}
          />
        </div>
      )}

      {/* Side-panel drawer for enriched profiles */}
      {selectedLeadId && (
        <ContactProfileDrawer 
          leadId={selectedLeadId}
          tenantId="t-101"
          onClose={() => setSelectedLeadId(null)}
          onRefreshParent={handleRefreshData}
        />
      )}

    </div>
  );
};
