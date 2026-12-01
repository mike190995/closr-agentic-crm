import React, { useState } from 'react';
import { 
  Home, 
  MessageSquare, 
  Settings, 
  CreditCard, 
  Compass, 
  Users, 
  ArrowRight,
  ArrowRightCircle,
  Zap,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Smartphone,
  Lock,
  Mail,
  Menu,
  X,
  LogOut
} from 'lucide-react';

import { CommandCenter } from './components/CommandCenter';
import { TheHunt } from './components/TheHunt';
import { Queue } from './components/Queue';
import { Inbox } from './components/Inbox';
import { BrainPlaybook } from './components/BrainPlaybook';
import { Billing } from './components/Billing';
import { SimulatorDrawer } from './components/SimulatorDrawer';
import { Contacts } from './components/Contacts';

const WaitlistPage = ({ onBack, onSubmit }: { onBack: () => void, onSubmit: (data: any) => void }) => {
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({ business: '', name: '', email: '', industry: 'Logistics' });
  const handleWaitlistSubmit = (e: React.FormEvent) => { 
    e.preventDefault(); 
    onSubmit(formData); 
    setSubmitted(true); 
  };

  if (submitted) {
    return (
      <div className="w-full h-full min-h-screen bg-[#060b16] flex items-center justify-center p-4 relative overflow-hidden text-center">
        <div className="w-full max-w-md relative z-10 bg-[#1c263d]/60 backdrop-blur-3xl border border-white/5 p-10 rounded-[2.5rem] shadow-2xl">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center text-emerald-400">
              <CheckCircle2 size={48} />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-white mb-4">You're on the list!</h2>
          <p className="text-slate-400 mb-8 leading-relaxed">
            We've received your request for <strong>{formData.business}</strong>. Our Caribbean onboarding team will reach out within 24 hours.
          </p>
          <button 
            onClick={onBack} 
            className="w-full bg-slate-800 text-white font-bold py-4 rounded-2xl hover:bg-slate-700 transition-all cursor-pointer"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-screen bg-[#060b16] flex items-center justify-center p-4 relative overflow-hidden">
      <div className="w-full max-w-[420px] relative z-10">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Request Early Access</h1>
          <p className="text-slate-400 mt-2 text-sm">Join Closr to automate Caribbean B2B sales hunting & closing.</p>
        </div>
        <div className="bg-[#1c263d]/60 backdrop-blur-3xl border border-white/5 p-8 rounded-[2.5rem] shadow-2xl">
          <form onSubmit={handleWaitlistSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 ml-1">Business Name</label>
              <input 
                required 
                type="text" 
                placeholder="e.g. Demerara Freight & Logistics" 
                value={formData.business} 
                onChange={(e) => setFormData({...formData, business: e.target.value})} 
                className="w-full bg-[#0d1526] border border-white/5 text-white px-5 py-4 rounded-2xl focus:ring-2 focus:ring-[#14b8a6] outline-none transition-all placeholder:text-slate-600 text-sm" 
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 ml-1">Your Name</label>
              <input 
                required 
                type="text" 
                placeholder="e.g. Marcus Persaud" 
                value={formData.name} 
                onChange={(e) => setFormData({...formData, name: e.target.value})} 
                className="w-full bg-[#0d1526] border border-white/5 text-white px-5 py-4 rounded-2xl focus:ring-2 focus:ring-[#14b8a6] outline-none transition-all placeholder:text-slate-600 text-sm" 
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 ml-1">Business Email</label>
              <input 
                required 
                type="email" 
                placeholder="name@business.gy" 
                value={formData.email} 
                onChange={(e) => setFormData({...formData, email: e.target.value})} 
                className="w-full bg-[#0d1526] border border-white/5 text-white px-5 py-4 rounded-2xl focus:ring-2 focus:ring-[#14b8a6] outline-none transition-all placeholder:text-slate-600 text-sm" 
              />
            </div>
            <button 
              type="submit" 
              className="w-full bg-gradient-to-r from-[#14b8a6] to-[#3a7bd5] text-white font-black py-4 rounded-2xl shadow-lg hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 mt-4 cursor-pointer"
            >
              Submit Request <ArrowRight size={18} />
            </button>
          </form>
          <div className="mt-8 text-center">
            <button 
              onClick={onBack} 
              className="text-slate-400 text-xs hover:text-white transition-colors flex items-center justify-center gap-2 mx-auto cursor-pointer"
            >
              Already have an account? <span className="font-bold text-teal-400">Log in</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const LoginPage = ({ onLogin, onJoinWaitlist }: { onLogin: (email: string) => void, onJoinWaitlist: () => void }) => {
  const [email, setEmail] = useState('');
  return (
    <div className="w-full h-full min-h-screen bg-[#060b16] flex flex-col lg:flex-row relative overflow-hidden lg:h-screen">
      <div className="w-full lg:w-[460px] xl:w-[500px] h-full z-10 bg-[#060b16] lg:bg-[#060b16]/90 lg:backdrop-blur-xl flex flex-col items-center justify-center p-6 lg:p-10 relative border-r border-white/5 overflow-y-auto">
        <div className="w-full max-w-[360px] relative z-20 py-8">
          <div className="text-center mb-8 flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-400 to-blue-600 shadow-[0_0_30px_rgba(20,184,166,0.3)] mb-4 flex items-center justify-center text-white font-black text-2xl">C</div>
            <h1 className="text-3xl font-black text-white tracking-tighter mb-1">Closr.</h1>
            <p className="text-[#14b8a6] font-bold text-[10px] tracking-[0.2em] uppercase opacity-80">Autonomous Growth & Sales Engine</p>
          </div>
          <div className="space-y-5">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Business Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                <input 
                  type="email" 
                  placeholder="name@business.tt" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  className="w-full bg-[#0d1526] border border-white/5 text-white pl-12 pr-4 py-3.5 rounded-2xl focus:ring-2 focus:ring-[#14b8a6] outline-none transition-all placeholder:text-slate-600 text-sm" 
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                <input 
                  type="password" 
                  placeholder="••••••••" 
                  defaultValue="demo123" 
                  className="w-full bg-[#0d1526] border border-white/5 text-white pl-12 pr-4 py-3.5 rounded-2xl focus:ring-2 focus:ring-[#14b8a6] outline-none transition-all placeholder:text-slate-600 text-sm" 
                />
              </div>
            </div>
            <button 
              onClick={() => onLogin(email || 'demo@islandcommercial.tt')} 
              className="w-full h-14 bg-gradient-to-r from-[#14b8a6] to-[#3a7bd5] text-white font-black text-base rounded-2xl shadow-[0_10px_25px_rgba(20,184,166,0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 group cursor-pointer"
            >
              Enter Command Center <ArrowRightCircle size={20} />
            </button>
            <button 
              onClick={() => onLogin('admin@closr.tt')} 
              className="w-full h-12 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-semibold text-xs rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck size={16} className="text-teal-400" /> Demo as Super Admin
            </button>
          </div>
          <div className="mt-8 pt-6 border-t border-white/5 text-center">
            <p className="text-slate-400 font-medium text-xs">
              New Caribbean business? <button onClick={onJoinWaitlist} className="text-white font-black hover:text-[#14b8a6] transition-colors ml-1 underline decoration-teal-500/30 underline-offset-4 cursor-pointer">Request Early Access</button>
            </p>
          </div>
        </div>
      </div>
      <div className="hidden lg:flex flex-1 relative items-center justify-center p-12 xl:p-20 overflow-hidden bg-gradient-to-br from-[#0a1226] to-[#040812]">
        <div className="relative z-10 max-w-xl xl:max-w-2xl text-left">
          <div className="mb-6 inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl">
            <Sparkles className="text-[#14b8a6]" size={18} />
            <span className="text-white font-bold text-xs tracking-wide">Autonomous Outbound Hunting + WhatsApp Closing</span>
          </div>
          <h2 className="text-4xl xl:text-6xl font-black text-white leading-[1.15] tracking-tight mb-6">
            Your AI Sales Team in a Box for the <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#14b8a6] to-[#00d2ff]">Caribbean</span>.
          </h2>
          <p className="text-base xl:text-lg text-slate-300 leading-relaxed mb-8 font-medium">
            Discover local B2B leads across Trinidad & Guyana, approve personalized WhatsApp outreach in a 10-minute daily HITL queue, and let Gemini 3.7 handle objections and close deals into your calendar.
          </p>
          <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-6 text-slate-300">
            <div><p className="text-2xl font-black text-teal-400">100%</p><p className="text-xs text-slate-400 font-medium mt-1">Meta Compliant</p></div>
            <div><p className="text-2xl font-black text-blue-400">&lt; 10 mins</p><p className="text-xs text-slate-400 font-medium mt-1">Approval Queue</p></div>
            <div><p className="text-2xl font-black text-purple-400">Local</p><p className="text-xs text-slate-400 font-medium mt-1">Caribbean Vernacular</p></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export function App() {
  const [view, setView] = useState<'login' | 'waitlist' | 'dashboard'>('login');
  const [activeTab, setActiveTab] = useState<'dashboard' | 'hunt' | 'queue' | 'inbox' | 'brain' | 'billing' | 'contacts'>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);

  const [tenant, setTenant] = useState({
    business_name: 'Island Commercial & Freight Ltd',
    tier: 'growth',
    usage: { current_month_count: 85, limit: 2500 },
    config: {
      tone: 'balanced' as const,
      kill_switch_active: false,
      daily_outbound_limit: 50
    }
  });

  const [leads, setLeads] = useState<any[]>([
    {
      lead_id: 'lead-1',
      business_name: 'Demerara Commercial Logistics Inc.',
      contact_name: 'Rohan Persaud',
      phone: '+592 225 9182',
      email: 'rohan.persaud@demeraralogistics.gy',
      location: 'Georgetown, Guyana',
      industry: 'Logistics & Freight',
      source: 'Google Places',
      drafted_message: 'Good morning Rohan, hope you are having a productive week at Demerara Commercial Logistics. Reaching out from Island Commercial regarding 20% savings on scheduled container shipments. Would you be open to a quick 10-minute chat this Thursday? Reply STOP to opt out.',
      status: 'discovered',
      created_at: '25 mins ago'
    },
    {
      lead_id: 'lead-2',
      business_name: 'Point Lisas Industrial Supplies Ltd',
      contact_name: 'Sheldon Maharaj',
      phone: '+1 868 636 4921',
      email: 'sheldon@plisupplies.tt',
      location: 'Point Lisas, Trinidad',
      industry: 'Energy & Heavy Supply',
      source: 'Google Places',
      drafted_message: 'Good day Sheldon, hope all is well with Point Lisas Industrial Supplies. Reaching out regarding our specialized industrial freight corridor between Trinidad & Guyana. Would you be open to reviewing our 2026 tariff schedule? Reply STOP to opt out.',
      status: 'discovered',
      created_at: '1 hour ago'
    },
    {
      lead_id: 'lead-3',
      business_name: 'Atlantic Maritime & Spares Ltd',
      contact_name: 'Anand Ramotar',
      phone: '+592 226 4410',
      email: 'anand@atlanticmaritime.gy',
      location: 'Georgetown, Guyana',
      industry: 'Logistics & Freight',
      source: 'Google Places',
      drafted_message: 'Morning Anand, hope things going smooth with Atlantic Maritime. Reaching out regarding corporate container rates. Would Thursday 2pm work for a brief call? Reply STOP to opt out.',
      status: 'discovered',
      created_at: '2 hours ago'
    }
  ]);

  const [conversations, setConversations] = useState<any[]>([
    {
      id: 'conv-1',
      lead_name: 'Marcus Singh',
      business_name: 'Singh Heavy Equipment & Spares',
      phone: '+1 868 671 2291',
      needs_human_intervention: false,
      status: 'active',
      sentiment: 'warm',
      messages: [
        { sender: 'agent', text: 'Good morning Marcus! Reaching out on behalf of Island Commercial & Freight regarding container shipping discounts. Would you be open to a 10-minute call this week?', timestamp: 'Yesterday 10:15 AM' },
        { sender: 'prospect', text: 'Morning. How much do you charge for 40ft containers from Point Lisas to Georgetown?', timestamp: 'Yesterday 11:30 AM' },
        { sender: 'agent', text: 'For 40ft high-cube containers on the Point Lisas to Georgetown route, our standard rate is USD $2,400 per container, but for 3+ shipments we discount to $2,050 including port documentation. Would Thursday 2pm work to confirm slots?', timestamp: 'Yesterday 11:32 AM' },
        { sender: 'prospect', text: 'That sounds competitive. Does that include customs clearance at Demerara port?', timestamp: '10 mins ago' }
      ]
    },
    {
      id: 'conv-2',
      lead_name: 'Karen Boodram',
      business_name: 'Caribbean Wholesale Importers',
      phone: '+1 868 645 8820',
      needs_human_intervention: true,
      status: 'active',
      sentiment: 'skeptical',
      messages: [
        { sender: 'agent', text: 'Good morning Karen, reaching out from Island Commercial regarding consolidated food cargo shipments.', timestamp: 'Aug 28 2:00 PM' },
        { sender: 'prospect', text: 'Is this an automated bot? I only speak with managing directors directly.', timestamp: 'Aug 28 2:15 PM' },
        { sender: 'agent', text: 'Understood Ms. Boodram! I am the AI sales coordinator for Island Commercial. I have flagged this for our Managing Director to call you directly.', timestamp: 'Aug 28 2:16 PM' }
      ]
    }
  ]);

  if (view === 'login') {
    return (
      <LoginPage 
        onLogin={(_email) => {
          setView('dashboard');
        }} 
        onJoinWaitlist={() => setView('waitlist')} 
      />
    );
  }

  if (view === 'waitlist') {
    return (
      <WaitlistPage 
        onBack={() => setView('login')} 
        onSubmit={() => setView('login')} 
      />
    );
  }

  // Handlers
  const handleCampaignComplete = (newLeads: any[]) => {
    if (newLeads && newLeads.length > 0) {
      setLeads(prev => [...newLeads, ...prev]);
    }
    setActiveTab('queue');
  };

  const handleApproveLead = (leadId: string, editedMessage: string) => {
    setLeads(prev => prev.map(l => l.lead_id === leadId ? { ...l, status: 'approved', drafted_message: editedMessage } : l));
    fetch(`/api/hunter/leads/${leadId}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ editedMessage })
    }).catch(() => {});
  };

  const handleBatchApprove = () => {
    const pendingIds = leads.filter(l => l.status === 'discovered').map(l => l.lead_id);
    setLeads(prev => prev.map(l => l.status === 'discovered' ? { ...l, status: 'approved' } : l));
    fetch('/api/hunter/leads/batch-approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leadIds: pendingIds })
    }).catch(() => {});
  };

  const handleRejectLead = (leadId: string) => {
    setLeads(prev => prev.map(l => l.lead_id === leadId ? { ...l, status: 'rejected' } : l));
    fetch(`/api/hunter/leads/${leadId}/reject`, { method: 'POST' }).catch(() => {});
  };

  const handleDNCLead = (leadId: string) => {
    setLeads(prev => prev.map(l => l.lead_id === leadId ? { ...l, status: 'dnc' } : l));
    fetch(`/api/hunter/leads/${leadId}/dnc`, { method: 'POST' }).catch(() => {});
  };

  const handleTakeover = (convId: string, replyText: string) => {
    setConversations(prev => prev.map(c => {
      if (c.id === convId) {
        return {
          ...c,
          status: 'human_takeover',
          needs_human_intervention: false,
          messages: [
            ...c.messages,
            { sender: 'human', text: replyText, timestamp: 'Just now' }
          ]
        };
      }
      return c;
    }));

    fetch(`/api/conversations/${convId}/takeover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply: replyText })
    }).catch(() => {});
  };

  const pendingCount = leads.filter(l => l.status === 'discovered').length;

  return (
    <div className="w-screen h-screen bg-[#f8fafc] font-sans text-slate-800 flex relative overflow-hidden">
      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 w-64 bg-[#0a1120] text-white flex flex-col shadow-2xl z-30 transition-transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="p-6 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center font-black text-white text-lg shadow-md">
              C
            </div>
            <div>
              <span className="text-xl font-black tracking-tight block">Closr.</span>
              <span className="text-[10px] text-teal-400 font-bold uppercase tracking-widest">Caribbean AI</span>
            </div>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden text-slate-400 cursor-pointer">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-1.5 mt-4 overflow-y-auto">
          <NavItem 
            icon={<Home size={18} />} 
            label="Command Center" 
            isActive={activeTab === 'dashboard'} 
            onClick={() => { setActiveTab('dashboard'); setIsSidebarOpen(false); }} 
          />
          <NavItem 
            icon={<Compass size={18} />} 
            label="The Hunt" 
            badge="Scout"
            isActive={activeTab === 'hunt'} 
            onClick={() => { setActiveTab('hunt'); setIsSidebarOpen(false); }} 
          />
          <NavItem 
            icon={<ShieldCheck size={18} />} 
            label="Approval Queue" 
            count={pendingCount}
            isActive={activeTab === 'queue'} 
            onClick={() => { setActiveTab('queue'); setIsSidebarOpen(false); }} 
          />
          <NavItem 
            icon={<MessageSquare size={18} />} 
            label="Lead Inbox" 
            count={conversations.length}
            isActive={activeTab === 'inbox'} 
            onClick={() => { setActiveTab('inbox'); setIsSidebarOpen(false); }} 
          />
          <NavItem 
            icon={<Users size={18} />} 
            label="Contacts Directory" 
            isActive={activeTab === 'contacts'} 
            onClick={() => { setActiveTab('contacts'); setIsSidebarOpen(false); }} 
          />
          <NavItem 
            icon={<Settings size={18} />} 
            label="Agent Brain & Tone" 
            isActive={activeTab === 'brain'} 
            onClick={() => { setActiveTab('brain'); setIsSidebarOpen(false); }} 
          />
          <NavItem 
            icon={<CreditCard size={18} />} 
            label="Usage & Plans" 
            isActive={activeTab === 'billing'} 
            onClick={() => { setActiveTab('billing'); setIsSidebarOpen(false); }} 
          />
        </nav>

        {/* Live Simulator Drawer Quick Launch Button */}
        <div className="p-4 border-t border-white/10">
          <button
            onClick={() => setIsSimulatorOpen(true)}
            className="w-full bg-gradient-to-r from-teal-500/20 to-blue-500/20 hover:from-teal-500/30 hover:to-blue-500/30 border border-teal-500/30 text-teal-300 px-4 py-3 rounded-2xl text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Zap size={16} className="text-amber-400" /> WhatsApp Simulator
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto flex flex-col h-screen">
        {/* Top Navbar */}
        <header className="bg-white border-b border-slate-200 px-8 py-4 flex justify-between items-center sticky top-0 z-10 shadow-2xs">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 text-slate-500 cursor-pointer">
              <Menu size={22} />
            </button>
            <div>
              <h1 className="text-lg font-black text-slate-900 capitalize">
                {activeTab === 'dashboard' && 'Command Center Overview'}
                {activeTab === 'hunt' && 'The Hunt: Outbound Lead Scraper'}
                {activeTab === 'queue' && '10-Minute Daily HITL Dispatch Queue'}
                {activeTab === 'inbox' && 'Live Inbound WhatsApp Inbox'}
                {activeTab === 'brain' && 'Agent Brain & Playbook Tuning'}
                {activeTab === 'billing' && 'Subscription & Message Quotas'}
                {activeTab === 'contacts' && 'B2B Regional Contacts Directory'}
              </h1>
              <p className="text-[11px] text-slate-400 font-medium">
                {tenant.business_name} • Caribbean Region
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSimulatorOpen(true)}
              className="hidden sm:flex bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2 rounded-xl text-xs font-bold items-center gap-1.5 transition-all cursor-pointer"
            >
              <Smartphone size={14} /> Open Live Simulator
            </button>
            <button 
              onClick={() => setView('login')} 
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1.5 px-3 py-2 rounded-xl hover:bg-slate-100 transition-all cursor-pointer"
            >
              <LogOut size={14} /> Sign out
            </button>
          </div>
        </header>

        {/* Tab Body */}
        <div className="p-8 flex-1">
          {activeTab === 'dashboard' && (
            <CommandCenter 
              tenant={tenant}
              pendingCount={pendingCount}
              activeChatsCount={conversations.length}
              onNavigate={(tab) => setActiveTab(tab)}
              onOpenSimulator={() => setIsSimulatorOpen(true)}
            />
          )}

          {activeTab === 'hunt' && (
            <TheHunt 
              tenant={tenant}
              onCampaignComplete={handleCampaignComplete}
            />
          )}

          {activeTab === 'queue' && (
            <Queue 
              leads={leads}
              onApprove={handleApproveLead}
              onBatchApprove={handleBatchApprove}
              onReject={handleRejectLead}
              onDNC={handleDNCLead}
              dailyDispatchedCount={14}
              dailyLimit={tenant.config.daily_outbound_limit || 50}
            />
          )}

          {activeTab === 'inbox' && (
            <Inbox 
              conversations={conversations}
              onTakeover={handleTakeover}
            />
          )}

          {activeTab === 'brain' && (
            <BrainPlaybook 
              tenant={tenant}
              onUpdateConfig={(cfg) => setTenant(prev => ({ ...prev, config: { ...prev.config, ...cfg } }))}
              onToggleKillSwitch={(active) => setTenant(prev => ({ ...prev, config: { ...prev.config, kill_switch_active: active } }))}
            />
          )}

          {activeTab === 'billing' && (
            <Billing 
              tenant={tenant}
              onUpgradeTier={(t) => setTenant(prev => ({ ...prev, tier: t }))}
            />
          )}

          {activeTab === 'contacts' && (
            <Contacts tenantId="t-101" />
          )}
        </div>
      </main>

      {/* Live WhatsApp Simulator Drawer */}
      <SimulatorDrawer 
        isOpen={isSimulatorOpen}
        onClose={() => setIsSimulatorOpen(false)}
        tenant={tenant}
      />
    </div>
  );
}

function NavItem({ icon, label, isActive, onClick, count, badge }: { 
  icon: React.ReactNode, 
  label: string, 
  isActive: boolean, 
  onClick: () => void,
  count?: number,
  badge?: string
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
        isActive 
          ? 'bg-gradient-to-r from-teal-500 to-teal-600 text-white shadow-md' 
          : 'text-slate-400 hover:text-white hover:bg-white/5'
      }`}
    >
      <div className="flex items-center gap-3">
        <span className={isActive ? 'text-white' : 'text-slate-400'}>{icon}</span>
        <span>{label}</span>
      </div>
      {count !== undefined && count > 0 && (
        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
          isActive ? 'bg-white text-teal-700' : 'bg-white/10 text-slate-300'
        }`}>
          {count}
        </span>
      )}
      {badge && (
        <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-teal-400/20 text-teal-300">
          {badge}
        </span>
      )}
    </button>
  );
}

export default App;
