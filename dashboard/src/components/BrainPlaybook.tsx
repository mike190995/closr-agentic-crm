import React, { useState } from 'react';
import { 
  Sliders, 
  PowerOff, 
  Upload, 
  Check, 
  FileText
} from 'lucide-react';

interface BrainPlaybookProps {
  tenant: any;
  onUpdateConfig: (newConfig: any) => void;
  onToggleKillSwitch: (active: boolean) => void;
}

export const BrainPlaybook: React.FC<BrainPlaybookProps> = ({
  tenant,
  onUpdateConfig,
  onToggleKillSwitch
}) => {
  const [tone, setTone] = useState<'corporate' | 'balanced' | 'friendly'>(tenant.config?.tone || 'balanced');
  const [killSwitch, setKillSwitch] = useState<boolean>(tenant.config?.kill_switch_active || false);
  const [faqTopic, setFaqTopic] = useState('');
  const [faqContent, setFaqContent] = useState('');
  const [knowledgeList, setKnowledgeList] = useState([
    { title: 'Standard Pricing & Volume Discounts', category: 'pricing', date: '2026-08-28' },
    { title: 'Guyana & Trinidad Delivery Timelines', category: 'logistics', date: '2026-08-25' },
    { title: 'Customs & Port Handling FAQs', category: 'operations', date: '2026-08-20' }
  ]);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const handleToneChange = (newTone: 'corporate' | 'balanced' | 'friendly') => {
    setTone(newTone);
    onUpdateConfig({ tone: newTone });
    setSaveSuccess(`Agent persona set to ${newTone.toUpperCase()}`);
    setTimeout(() => setSaveSuccess(null), 2500);
  };

  const handleKillSwitchToggle = () => {
    const nextState = !killSwitch;
    setKillSwitch(nextState);
    onToggleKillSwitch(nextState);
  };

  const handleAddKnowledge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqTopic.trim() || !faqContent.trim()) return;

    fetch('/api/knowledge/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: faqTopic,
        content: faqContent,
        category: 'faq'
      })
    }).catch(() => {});

    setKnowledgeList([
      { title: faqTopic, category: 'faq', date: 'Just now' },
      ...knowledgeList
    ]);
    setFaqTopic('');
    setFaqContent('');
    setSaveSuccess('Knowledge base trained with new FAQs!');
    setTimeout(() => setSaveSuccess(null), 2500);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Emergency Kill Switch Banner */}
      <div className={`p-6 rounded-3xl border transition-all ${
        killSwitch 
          ? 'bg-red-500 text-white border-red-600 shadow-xl' 
          : 'bg-white text-slate-800 border-slate-200 shadow-sm'
      }`}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold ${
              killSwitch ? 'bg-red-600 text-white' : 'bg-red-50 text-red-600'
            }`}>
              <PowerOff size={24} />
            </div>
            <div>
              <h3 className="text-lg font-black tracking-tight">Master Emergency Kill Switch</h3>
              <p className={`text-xs ${killSwitch ? 'text-red-100' : 'text-slate-500'}`}>
                Instantly pauses all outbound WhatsApp dispatches and sets inbound SDR responses to manual mode.
              </p>
            </div>
          </div>

          <button
            onClick={handleKillSwitchToggle}
            className={`px-6 py-3 rounded-2xl font-black text-xs transition-all shadow-md cursor-pointer ${
              killSwitch 
                ? 'bg-white text-red-600 hover:bg-red-50' 
                : 'bg-red-600 text-white hover:bg-red-700'
            }`}
          >
            {killSwitch ? 'DEACTIVATE KILL SWITCH' : 'ACTIVATE KILL SWITCH'}
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-800 flex items-center gap-2">
          <Check size={16} className="text-emerald-600 shrink-0" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {/* Tone & Regional Vernacular Calibration */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
            <Sliders size={20} />
          </div>
          <div>
            <h3 className="text-xl font-black text-slate-800">Persona & Dialect Calibration</h3>
            <p className="text-xs text-slate-500">Tune how Closr's AI SDR addresses Caribbean decision-makers on WhatsApp.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Option 1: Corporate */}
          <div 
            onClick={() => handleToneChange('corporate')}
            className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${
              tone === 'corporate' 
                ? 'border-teal-500 bg-teal-50/50 shadow-sm' 
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-black text-slate-800">Formal Corporate</span>
              {tone === 'corporate' && <Check size={16} className="text-teal-600" />}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Polished Queen's English. Ideal for banking, multinational tenders, energy executives, and official quotes.
            </p>
            <div className="mt-3 p-2 bg-white rounded-xl border border-slate-100 text-[11px] text-slate-600 italic">
              "Good afternoon Mr. Persaud, following up on our corporate freight agreement..."
            </div>
          </div>

          {/* Option 2: Balanced Regional */}
          <div 
            onClick={() => handleToneChange('balanced')}
            className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${
              tone === 'balanced' 
                ? 'border-teal-500 bg-teal-50/50 shadow-sm' 
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-black text-slate-800">Balanced Regional (Recommended)</span>
              {tone === 'balanced' && <Check size={16} className="text-teal-600" />}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Warm, respectful Caribbean business greetings ("Morning Marcus", "Hope the week treating you well"). High conversion rate.
            </p>
            <div className="mt-3 p-2 bg-white rounded-xl border border-slate-100 text-[11px] text-slate-600 italic">
              "Morning Marcus, trust things good with you. Reaching out about those container shipments..."
            </div>
          </div>

          {/* Option 3: Friendly / Local */}
          <div 
            onClick={() => handleToneChange('friendly')}
            className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${
              tone === 'friendly' 
                ? 'border-teal-500 bg-teal-50/50 shadow-sm' 
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-black text-slate-800">Friendly & Conversational</span>
              {tone === 'friendly' && <Check size={16} className="text-teal-600" />}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Approachable, relational, fast-moving. Great for local retail, contractors, and SMB merchants.
            </p>
            <div className="mt-3 p-2 bg-white rounded-xl border border-slate-100 text-[11px] text-slate-600 italic">
              "Hey Marcus! Hope you having a solid week man. Got a quick deal for you on container rates..."
            </div>
          </div>
        </div>
      </div>

      {/* RAG Knowledge Base Trainer */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Upload size={20} />
          </div>
          <div>
            <h3 className="text-xl font-black text-slate-800">Knowledge Base & Objection Training</h3>
            <p className="text-xs text-slate-500">Add price sheets, FAQs, and company policies for Gemini 3.7 tool retrieval.</p>
          </div>
        </div>

        <form onSubmit={handleAddKnowledge} className="space-y-4 bg-slate-50 p-6 rounded-2xl border border-slate-200">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Document / FAQ Title</label>
            <input 
              type="text" 
              placeholder="e.g. 2026 Commercial Container Pricing & Port Demurrage Policy"
              value={faqTopic}
              onChange={(e) => setFaqTopic(e.target.value)}
              className="w-full bg-white border border-slate-200 px-4 py-3 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Content / Q&A Details</label>
            <textarea 
              rows={4}
              placeholder="e.g. For shipments over 5 containers, we offer 15% discount. Port clearance at Port of Spain is included in all Gold packages."
              value={faqContent}
              onChange={(e) => setFaqContent(e.target.value)}
              className="w-full bg-white border border-slate-200 p-4 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer"
            >
              <Upload size={14} /> Train Agent Brain
            </button>
          </div>
        </form>

        {/* List of Loaded Docs */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Active Brain Knowledge ({knowledgeList.length})</h4>
          {knowledgeList.map((doc, idx) => (
            <div key={idx} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-100">
              <div className="flex items-center gap-2.5">
                <FileText size={16} className="text-teal-600" />
                <span className="text-xs font-bold text-slate-700">{doc.title}</span>
              </div>
              <span className="text-[10px] text-slate-400 font-medium">{doc.date}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
