import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Plus, 
  Search, 
  MapPin, 
  Building2, 
  Phone, 
  Mail, 
  Loader2
} from 'lucide-react';
import { ContactProfileDrawer } from './ContactProfileDrawer';

interface OutboundLead {
  lead_id: string;
  tenant_id: string;
  business_name: string;
  contact_name: string;
  phone: string;
  email: string;
  location: string;
  industry: string;
  source: string;
  created_at: string;
  role?: string;
  scraped_socials?: { linkedin?: string; facebook?: string; instagram?: string; website?: string };
  tags?: string[];
  notes?: string;
}

export const Contacts: React.FC<{ tenantId: string }> = ({ tenantId }) => {
  const [leads, setLeads] = useState<OutboundLead[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  
  // Modal State for Manual Creation
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formData, setFormData] = useState({
    contact_name: '',
    business_name: '',
    phone: '',
    email: '',
    location: '',
    industry: 'Logistics',
    role: 'Managing Director',
    website: '',
    linkedin: '',
    facebook: '',
    instagram: ''
  });

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/hunter/leads?tenant_id=${tenantId}`);
      if (res.ok) {
        const data = await res.json();
        // Sort newest first
        data.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        setLeads(data);
      }
    } catch (err) {
      console.error('Error fetching contacts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [tenantId]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAddManualLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.contact_name || !formData.business_name || !formData.phone) return;
    
    setSubmitting(true);
    try {
      const res = await fetch(`/api/leads/manual?tenant_id=${tenantId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        setIsModalOpen(false);
        // Reset form
        setFormData({
          contact_name: '',
          business_name: '',
          phone: '',
          email: '',
          location: '',
          industry: 'Logistics',
          role: 'Managing Director',
          website: '',
          linkedin: '',
          facebook: '',
          instagram: ''
        });
        await fetchLeads();
      }
    } catch (err) {
      console.error('Error adding manual contact:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredLeads = leads.filter(lead => {
    const s = searchTerm.toLowerCase();
    return (
      lead.contact_name.toLowerCase().includes(s) ||
      lead.business_name.toLowerCase().includes(s) ||
      lead.phone.toLowerCase().includes(s) ||
      lead.industry.toLowerCase().includes(s) ||
      lead.location.toLowerCase().includes(s)
    );
  });

  return (
    <div className="flex flex-col gap-6 h-[calc(100vh-140px)]">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <div className="relative flex-1 max-w-md w-full">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search contacts by name, company, region..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-teal-500 outline-none shadow-3xs"
          />
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-teal-600 hover:bg-teal-700 text-white px-5 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm self-stretch sm:self-auto justify-center"
        >
          <Plus size={16} /> Add Contact Manually
        </button>
      </div>

      {/* Grid of Contacts */}
      <div className="flex-1 overflow-y-auto min-h-0 bg-slate-50/50 rounded-3xl border border-slate-100 p-6">
        {loading ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
            <p className="text-xs font-semibold">Loading your regional contact directory...</p>
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 p-8 text-center">
            <Users size={48} className="text-slate-300 mb-3" />
            <h4 className="text-sm font-bold text-slate-700 mb-1">No Contacts Found</h4>
            <p className="text-xs max-w-sm">No contacts match your query. Add a contact manually or trigger a "Scout Campaign" in the Hunt tab to discover B2B leads.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLeads.map((lead) => {
              const isManual = lead.lead_id.startsWith('lead-manual-');
              return (
                <div
                  key={lead.lead_id}
                  onClick={() => setSelectedLeadId(lead.lead_id)}
                  className="bg-white rounded-2xl border border-slate-200 shadow-3xs p-5 hover:border-teal-500 hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    {/* Header */}
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <div>
                        <h4 className="text-sm font-black text-slate-800 leading-tight">{lead.contact_name}</h4>
                        <p className="text-[10px] text-slate-400 font-bold mt-0.5">{lead.role || 'Business Owner'}</p>
                      </div>
                      <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md ${
                        isManual 
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' 
                          : 'bg-teal-50 text-teal-700 border border-teal-100'
                      }`}>
                        {isManual ? 'Manual' : 'Scouted'}
                      </span>
                    </div>

                    {/* Metadata */}
                    <div className="space-y-2 mt-4">
                      <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                        <Building2 size={13} className="text-slate-400" />
                        <span className="truncate">{lead.business_name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                        <Phone size={13} className="text-slate-400" />
                        <span>{lead.phone}</span>
                      </div>
                      {lead.email && (
                        <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                          <Mail size={13} className="text-slate-400" />
                          <span className="truncate">{lead.email}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                        <MapPin size={13} className="text-slate-400" />
                        <span className="truncate">{lead.location}</span>
                      </div>
                    </div>
                  </div>

                  {/* Footer - Tags and Sentiment */}
                  <div className="mt-5 pt-3 border-t border-slate-100 flex justify-between items-center">
                    <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-1 rounded-full font-bold">
                      {lead.industry}
                    </span>
                    
                    <div className="flex gap-1">
                      {lead.tags && lead.tags.slice(0, 2).map((tag, idx) => (
                        <span key={idx} className="text-[9px] bg-amber-50 text-amber-700 font-black px-1.5 py-0.5 rounded border border-amber-100">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Slide-over Profile Details Panel */}
      {selectedLeadId && (
        <ContactProfileDrawer
          leadId={selectedLeadId}
          tenantId={tenantId}
          onClose={() => setSelectedLeadId(null)}
          onRefreshParent={fetchLeads}
        />
      )}

      {/* Creation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-[2rem] border border-slate-200 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-black text-slate-800">Add B2B Contact Manually</h3>
                <p className="text-[11px] text-slate-400">Save a custom contact to your CARICOM profile database</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-slate-50 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddManualLead} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">Contact Name *</label>
                  <input
                    required
                    type="text"
                    name="contact_name"
                    placeholder="e.g. Anil Rampersad"
                    value={formData.contact_name}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl focus:ring-2 focus:ring-teal-500 outline-none text-xs font-semibold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">Business Name *</label>
                  <input
                    required
                    type="text"
                    name="business_name"
                    placeholder="e.g. Trinidad Cold Storage"
                    value={formData.business_name}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl focus:ring-2 focus:ring-teal-500 outline-none text-xs font-semibold text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">WhatsApp Phone *</label>
                  <input
                    required
                    type="text"
                    name="phone"
                    placeholder="e.g. +18685552345"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl focus:ring-2 focus:ring-teal-500 outline-none text-xs font-semibold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">Email Address</label>
                  <input
                    type="email"
                    name="email"
                    placeholder="e.g. info@trinicold.tt"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl focus:ring-2 focus:ring-teal-500 outline-none text-xs font-semibold text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">Geography / Location</label>
                  <input
                    type="text"
                    name="location"
                    placeholder="e.g. Chaguanas, Trinidad"
                    value={formData.location}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl focus:ring-2 focus:ring-teal-500 outline-none text-xs font-semibold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">Industry</label>
                  <select
                    name="industry"
                    value={formData.industry}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl focus:ring-2 focus:ring-teal-500 outline-none text-xs font-bold text-slate-800"
                  >
                    <option value="Logistics">Logistics</option>
                    <option value="Food Processing">Food Processing</option>
                    <option value="Real Estate">Real Estate</option>
                    <option value="Insurance">Insurance</option>
                    <option value="Energy">Energy</option>
                    <option value="Retail">Retail</option>
                    <option value="Services">Services</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">Job Role / Title</label>
                  <input
                    type="text"
                    name="role"
                    placeholder="e.g. Operations Manager"
                    value={formData.role}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl focus:ring-2 focus:ring-teal-500 outline-none text-xs font-semibold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 ml-1">Website URL</label>
                  <input
                    type="text"
                    name="website"
                    placeholder="e.g. https://trinicold.tt"
                    value={formData.website}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl focus:ring-2 focus:ring-teal-500 outline-none text-xs font-semibold text-slate-800"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h4 className="text-xs font-black text-slate-700 mb-3">Scraped Social Profiles (Manual Enrichment)</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">LinkedIn</label>
                    <input
                      type="text"
                      name="linkedin"
                      placeholder="LinkedIn URL"
                      value={formData.linkedin}
                      onChange={handleInputChange}
                      className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none text-[11px] font-semibold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">Facebook</label>
                    <input
                      type="text"
                      name="facebook"
                      placeholder="Facebook URL"
                      value={formData.facebook}
                      onChange={handleInputChange}
                      className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none text-[11px] font-semibold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">Instagram</label>
                    <input
                      type="text"
                      name="instagram"
                      placeholder="Instagram URL"
                      value={formData.instagram}
                      onChange={handleInputChange}
                      className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none text-[11px] font-semibold text-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="border-t border-slate-100 pt-4 flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-3 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Contact</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
