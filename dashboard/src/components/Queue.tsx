import React, { useState } from 'react';
import { 
  Send, 
  Check, 
  Ban, 
  Edit3, 
  Trash2, 
  Clock, 
  ShieldCheck, 
  CheckCircle2
} from 'lucide-react';

interface OutboundLead {
  lead_id: string;
  business_name: string;
  contact_name: string;
  phone: string;
  email?: string;
  location: string;
  industry: string;
  source: string;
  drafted_message: string;
  status: 'discovered' | 'approved' | 'rejected' | 'dispatched' | 'dnc';
  created_at: string;
}

interface QueueProps {
  leads: OutboundLead[];
  onApprove: (leadId: string, editedMessage: string) => void;
  onBatchApprove: () => void;
  onReject: (leadId: string) => void;
  onDNC: (leadId: string) => void;
  dailyDispatchedCount?: number;
  dailyLimit?: number;
}

export const Queue: React.FC<QueueProps> = ({
  leads,
  onApprove,
  onBatchApprove,
  onReject,
  onDNC,
  dailyDispatchedCount = 14,
  dailyLimit = 50
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<string>('');
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const pendingLeads = leads.filter(l => l.status === 'discovered');

  const handleStartEdit = (lead: OutboundLead) => {
    setEditingId(lead.lead_id);
    setEditDraft(lead.drafted_message);
  };

  const handleSaveAndApprove = (lead: OutboundLead) => {
    onApprove(lead.lead_id, editDraft || lead.drafted_message);
    setEditingId(null);
    setActionSuccess(`Approved & Dispatched outreach to ${lead.business_name}!`);
    setTimeout(() => setActionSuccess(null), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header Info & Rate Limiter Bar */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-slate-800">10-Minute Daily HITL Dispatch Queue</h2>
            <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-0.5 rounded-full">
              {pendingLeads.length} Pending Approval
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Review, calibrate copy, and approve AI-generated WhatsApp outreach before sending.
          </p>
        </div>

        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="bg-slate-50 px-4 py-2 rounded-2xl border border-slate-200 text-right">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <ShieldCheck size={14} className="text-teal-600" />
              <span>Warm-up Throttling</span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              {dailyDispatchedCount} / {dailyLimit} sent today
            </p>
          </div>

          {pendingLeads.length > 0 && (
            <button
              onClick={() => {
                onBatchApprove();
                setActionSuccess(`Batch approved ${pendingLeads.length} leads!`);
                setTimeout(() => setActionSuccess(null), 3000);
              }}
              className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-black px-4 py-3 rounded-2xl shadow-md transition-all flex items-center gap-2 cursor-pointer shrink-0"
            >
              <CheckCircle2 size={16} /> Batch Approve All ({pendingLeads.length})
            </button>
          )}
        </div>
      </div>

      {actionSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-800 flex items-center gap-2">
          <Check size={16} className="text-emerald-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Leads List */}
      {pendingLeads.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-dashed border-slate-300 text-center space-y-3">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 mx-auto">
            <CheckCircle2 size={32} />
          </div>
          <h3 className="text-lg font-bold text-slate-800">Dispatch Queue is Empty!</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            All discovered leads have been approved or processed. Launch a new campaign under <strong>The Hunt</strong> to scout more B2B accounts.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {pendingLeads.map((lead) => (
            <div 
              key={lead.lead_id}
              className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4 hover:border-slate-300 transition-all"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black text-slate-900">{lead.business_name}</h3>
                    <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider">
                      {lead.industry}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Contact: <strong className="text-slate-700">{lead.contact_name}</strong> • {lead.phone} • {lead.location}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 self-end sm:self-auto">
                  <span className="text-[10px] text-slate-400 flex items-center gap-1">
                    <Clock size={12} /> {lead.created_at}
                  </span>
                </div>
              </div>

              {/* Draft Outreach Editor / Preview */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 flex items-center gap-1">
                    <Send size={12} /> WhatsApp Template Copy (Personalized)
                  </span>
                  {editingId !== lead.lead_id && (
                    <button 
                      onClick={() => handleStartEdit(lead)}
                      className="text-slate-500 hover:text-slate-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 size={12} /> Edit Copy
                    </button>
                  )}
                </div>

                {editingId === lead.lead_id ? (
                  <div className="space-y-3">
                    <textarea 
                      rows={3}
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      className="w-full bg-white border border-slate-300 p-3 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-teal-500 outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button 
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700 font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button 
                        onClick={() => handleSaveAndApprove(lead)}
                        className="px-3 py-1.5 bg-teal-600 text-white rounded-xl text-xs font-bold hover:bg-teal-700 cursor-pointer"
                      >
                        Save & Approve
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-700 leading-relaxed italic bg-white p-3 rounded-xl border border-slate-100">
                    "{lead.drafted_message}"
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => onDNC(lead.lead_id)}
                    className="text-red-500 hover:text-red-700 text-xs font-semibold px-3 py-2 rounded-xl hover:bg-red-50 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Ban size={14} /> Add to DNC
                  </button>
                  <button 
                    onClick={() => onReject(lead.lead_id)}
                    className="text-slate-400 hover:text-slate-600 text-xs font-semibold px-3 py-2 rounded-xl hover:bg-slate-100 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 size={14} /> Dismiss
                  </button>
                </div>

                <button 
                  onClick={() => handleSaveAndApprove(lead)}
                  className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-sm hover:shadow transition-all flex items-center gap-2 cursor-pointer ml-auto"
                >
                  <Check size={14} /> Approve & Dispatch WhatsApp
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
