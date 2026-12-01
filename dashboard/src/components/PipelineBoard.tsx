import React, { useState, useEffect } from 'react';
import { 
  Briefcase, 
  MapPin, 
  ChevronLeft, 
  ChevronRight, 
  User, 
  MessageSquare,
  TrendingUp,
  Tag
} from 'lucide-react';

export type PipelineStage = 'scouted' | 'contacted' | 'negotiating' | 'meeting_booked' | 'closed';

interface Lead {
  lead_id: string;
  business_name: string;
  contact_name: string;
  phone: string;
  email: string;
  location: string;
  industry: string;
  pipeline_stage?: PipelineStage;
  tags?: string[];
  sentiment_score?: number;
}

interface PipelineBoardProps {
  tenantId: string;
  onSelectLead: (leadId: string) => void;
  refreshTrigger: number;
}

const STAGES: { key: PipelineStage; label: string; color: string }[] = [
  { key: 'scouted', label: 'Scouted', color: 'bg-blue-50 border-blue-200 text-blue-800' },
  { key: 'contacted', label: 'Contacted', color: 'bg-purple-50 border-purple-200 text-purple-800' },
  { key: 'negotiating', label: 'Negotiating', color: 'bg-amber-50 border-yellow-200 text-amber-800' },
  { key: 'meeting_booked', label: 'Meeting Booked', color: 'bg-emerald-50 border-emerald-200 text-emerald-800' },
  { key: 'closed', label: 'Closed', color: 'bg-rose-50 border-rose-200 text-rose-800' },
];

export const PipelineBoard: React.FC<PipelineBoardProps> = ({ tenantId, onSelectLead, refreshTrigger }) => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/leads?tenant_id=${tenantId}`);
      if (!res.ok) throw new Error('Failed to fetch pipeline leads');
      const data = await res.json();
      
      // Seed pipeline stages if missing for fallback
      const mapped = data.map((lead: any, index: number) => {
        if (!lead.pipeline_stage) {
          // Spread staging across columns for nice default look
          const stages: PipelineStage[] = ['scouted', 'contacted', 'negotiating', 'meeting_booked', 'closed'];
          lead.pipeline_stage = stages[index % stages.length];
        }
        return lead;
      });
      setLeads(mapped);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [tenantId, refreshTrigger]);

  const updateStage = async (leadId: string, newStage: PipelineStage) => {
    // Optimistic update
    setLeads(prev => prev.map(l => l.lead_id === leadId ? { ...l, pipeline_stage: newStage } : l));

    try {
      const res = await fetch(`/api/leads/${leadId}/pipeline?tenant_id=${tenantId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: newStage })
      });
      if (!res.ok) throw new Error('Failed to update stage');
    } catch (err) {
      console.error(err);
      fetchLeads(); // rollback on error
    }
  };

  // HTML5 Drag and Drop handlers
  const handleDragStart = (e: React.DragEvent, leadId: string) => {
    e.dataTransfer.setData('text/plain', leadId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetStage: PipelineStage) => {
    e.preventDefault();
    const leadId = e.dataTransfer.getData('text/plain');
    if (leadId) {
      updateStage(leadId, targetStage);
    }
  };

  const moveStageLeft = (lead: Lead) => {
    const currentIndex = STAGES.findIndex(s => s.key === lead.pipeline_stage);
    if (currentIndex > 0) {
      updateStage(lead.lead_id, STAGES[currentIndex - 1].key);
    }
  };

  const moveStageRight = (lead: Lead) => {
    const currentIndex = STAGES.findIndex(s => s.key === lead.pipeline_stage);
    if (currentIndex < STAGES.length - 1) {
      updateStage(lead.lead_id, STAGES[currentIndex + 1].key);
    }
  };

  if (loading && leads.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 text-red-700 p-4 rounded-lg text-sm">
        Failed to load pipeline: {error}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto pb-4">
      <div className="grid grid-cols-5 gap-4 min-w-[1000px] h-[calc(100vh-220px)]">
        {STAGES.map((col) => {
          const colLeads = leads.filter(l => l.pipeline_stage === col.key);

          return (
            <div 
              key={col.key} 
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.key)}
              className="flex flex-col bg-gray-50 rounded-xl border border-gray-200 h-full overflow-hidden"
            >
              {/* Column Header */}
              <div className="flex justify-between items-center px-4 py-3 bg-white border-b border-gray-200">
                <span className="font-semibold text-sm text-gray-700">{col.label}</span>
                <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-gray-100 text-gray-600">
                  {colLeads.length}
                </span>
              </div>

              {/* Column Body / Cards Container */}
              <div className="flex-1 p-3 space-y-3 overflow-y-auto max-h-[calc(100vh-270px)]">
                {colLeads.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-24 border-2 border-dashed border-gray-200 rounded-lg text-xs text-gray-400 p-4 text-center">
                    Drag leads here
                  </div>
                ) : (
                  colLeads.map((lead) => (
                    <div
                      key={lead.lead_id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, lead.lead_id)}
                      className="group bg-white p-3.5 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-all cursor-grab active:cursor-grabbing hover:border-indigo-200"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h4 
                          onClick={() => onSelectLead(lead.lead_id)}
                          className="font-semibold text-sm text-gray-900 hover:text-indigo-600 cursor-pointer line-clamp-1 flex-1"
                        >
                          {lead.business_name}
                        </h4>
                      </div>

                      {/* Contact & Meta info */}
                      <div className="space-y-1.5 text-xs text-gray-500 mb-3">
                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-gray-400" />
                          <span>{lead.contact_name}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-gray-400" />
                          <span>{lead.location}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5 text-gray-400" />
                          <span className="line-clamp-1">{lead.industry}</span>
                        </div>
                      </div>

                      {/* Sentiment & Tags */}
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        {lead.sentiment_score !== undefined && (
                          <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium ${
                            lead.sentiment_score > 0.3 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                              : lead.sentiment_score < -0.3
                                ? 'bg-red-50 text-red-700 border border-red-100'
                                : 'bg-gray-50 text-gray-600 border border-gray-100'
                          }`}>
                            <TrendingUp className="w-2.5 h-2.5" />
                            {lead.sentiment_score > 0.3 ? 'Hot' : lead.sentiment_score < -0.3 ? 'Cold' : 'Warm'}
                          </span>
                        )}

                        {lead.tags && lead.tags.slice(0, 2).map((tag, idx) => (
                          <span key={idx} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-medium">
                            <Tag className="w-2.5 h-2.5" />
                            {tag}
                          </span>
                        ))}
                      </div>

                      {/* Card Actions Footer */}
                      <div className="flex justify-between items-center pt-2.5 border-t border-gray-100 mt-2">
                        <button
                          onClick={() => onSelectLead(lead.lead_id)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-600 hover:text-indigo-600 transition-colors"
                        >
                          <MessageSquare className="w-3 h-3" />
                          View Profile
                        </button>

                        <div className="flex gap-1.5 opacity-40 group-hover:opacity-100 transition-opacity">
                          <button
                            disabled={col.key === 'scouted'}
                            onClick={() => moveStageLeft(lead)}
                            className="p-1 rounded hover:bg-gray-100 text-gray-600 disabled:opacity-30 disabled:hover:bg-transparent"
                            title="Move Left"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            disabled={col.key === 'closed'}
                            onClick={() => moveStageRight(lead)}
                            className="p-1 rounded hover:bg-gray-100 text-gray-600 disabled:opacity-30 disabled:hover:bg-transparent"
                            title="Move Right"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
