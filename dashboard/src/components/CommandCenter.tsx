import React from 'react';
import { 
  MessageSquare, 
  Calendar, 
  Compass, 
  ArrowRight, 
  Sparkles,
  Zap,
  Clock
} from 'lucide-react';

interface CommandCenterProps {
  tenant: any;
  pendingCount: number;
  activeChatsCount: number;
  onNavigate: (tab: 'hunt' | 'queue' | 'inbox' | 'brain' | 'billing') => void;
  onOpenSimulator: () => void;
}

export const CommandCenter: React.FC<CommandCenterProps> = ({
  tenant,
  pendingCount,
  activeChatsCount,
  onNavigate,
  onOpenSimulator
}) => {
  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#0d1b2a] via-[#1b263b] to-[#0f4c5c] rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-bold text-teal-300 mb-4">
            <Sparkles size={14} /> Autonomous Caribbean Growth Engine Active
          </div>
          <h2 className="text-3xl font-black tracking-tight mb-2">
            Welcome back, {tenant.business_name || 'Island Commercial Group'}.
          </h2>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed mb-6 font-medium">
            Your Dual-Engine AI Sales Team is scouting B2B leads across Trinidad & Guyana and qualifying prospects on WhatsApp in real time.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate('hunt')}
              className="bg-teal-500 hover:bg-teal-400 text-slate-900 font-black text-xs px-5 py-3 rounded-2xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <Compass size={16} /> Launch Outbound Hunt <ArrowRight size={14} />
            </button>
            <button
              onClick={onOpenSimulator}
              className="bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-5 py-3 rounded-2xl backdrop-blur-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <Zap size={16} className="text-amber-400" /> Test WhatsApp AI Simulator
            </button>
          </div>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div 
          onClick={() => onNavigate('hunt')}
          className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex justify-between items-start mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Discovered Leads</span>
            <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Compass size={20} />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-800">42</div>
          <p className="text-[11px] text-teal-600 font-semibold mt-1">Google Places & Registries</p>
        </div>

        {/* Metric 2 */}
        <div 
          onClick={() => onNavigate('queue')}
          className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex justify-between items-start mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Queue for Review</span>
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Clock size={20} />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-800">{pendingCount}</div>
          <p className="text-[11px] text-amber-600 font-semibold mt-1">&lt; 10 min daily review</p>
        </div>

        {/* Metric 3 */}
        <div 
          onClick={() => onNavigate('inbox')}
          className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex justify-between items-start mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Live Conversations</span>
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <MessageSquare size={20} />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-800">{activeChatsCount}</div>
          <p className="text-[11px] text-blue-600 font-semibold mt-1">Multi-turn SDR Active</p>
        </div>

        {/* Metric 4 */}
        <div 
          onClick={() => onNavigate('inbox')}
          className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex justify-between items-start mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Meetings Booked</span>
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Calendar size={20} />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-800">8</div>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1">Cal.com sync live</p>
        </div>
      </div>

      {/* Dual Engine Workflow Visualizer */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div>
          <h3 className="text-lg font-black text-slate-800">Autonomous Sales Flywheel</h3>
          <p className="text-xs text-slate-500">How Closr converts cold Caribbean markets into revenue without manual dialing.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative">
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
            <div className="w-8 h-8 rounded-xl bg-teal-600 text-white font-black text-xs flex items-center justify-center">1</div>
            <h4 className="text-xs font-bold text-slate-800">Hunter Discovery</h4>
            <p className="text-[11px] text-slate-500">Google Places API & regional business data identify verified prospects.</p>
          </div>

          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
            <div className="w-8 h-8 rounded-xl bg-teal-600 text-white font-black text-xs flex items-center justify-center">2</div>
            <h4 className="text-xs font-bold text-slate-800">10-Min HITL Queue</h4>
            <p className="text-[11px] text-slate-500">Manager reviews tailored WhatsApp copy with 1-click batch approval.</p>
          </div>

          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
            <div className="w-8 h-8 rounded-xl bg-teal-600 text-white font-black text-xs flex items-center justify-center">3</div>
            <h4 className="text-xs font-bold text-slate-800">Gemini 3.7 Inbound SDR</h4>
            <p className="text-[11px] text-slate-500">Answers price objections and queries using tenant RAG documents.</p>
          </div>

          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
            <div className="w-8 h-8 rounded-xl bg-teal-600 text-white font-black text-xs flex items-center justify-center">4</div>
            <h4 className="text-xs font-bold text-slate-800">Meeting & Takeover</h4>
            <p className="text-[11px] text-slate-500">Books calendar appointments or alerts sales director for live closing.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
