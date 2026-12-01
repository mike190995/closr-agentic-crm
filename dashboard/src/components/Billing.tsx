import React, { useState } from 'react';
import { Check } from 'lucide-react';

interface BillingProps {
  tenant: any;
  onUpgradeTier: (tier: 'starter' | 'growth' | 'corporate') => void;
}

export const Billing: React.FC<BillingProps> = ({ tenant, onUpgradeTier }) => {
  const [currentTier, setCurrentTier] = useState<'starter' | 'growth' | 'corporate'>(
    tenant.tier || 'growth'
  );
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSelectTier = (tier: 'starter' | 'growth' | 'corporate') => {
    setCurrentTier(tier);
    onUpgradeTier(tier);
    setSuccessMsg(`Plan upgraded to ${tier.toUpperCase()}!`);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const usagePercent = Math.min(100, Math.round((85 / (currentTier === 'starter' ? 500 : currentTier === 'growth' ? 2500 : 10000)) * 100));

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Current Usage Overview Card */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600 bg-teal-50 px-3 py-1 rounded-full">
              Current Subscription
            </span>
            <h2 className="text-2xl font-black text-slate-800 mt-2 capitalize">{currentTier} Tier</h2>
            <p className="text-xs text-slate-500">Autonomous WhatsApp Sales & Outbound Growth</p>
          </div>

          <div className="text-right">
            <span className="text-3xl font-black text-slate-900">
              ${currentTier === 'starter' ? '99' : currentTier === 'growth' ? '299' : '899'}
            </span>
            <span className="text-xs text-slate-400 font-medium"> / month (USD)</span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-bold text-slate-700">
            <span>Monthly WhatsApp SDR Dispatches</span>
            <span>85 / {currentTier === 'starter' ? '500' : currentTier === 'growth' ? '2,500' : 'Unlimited'} used</span>
          </div>
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-teal-400 to-blue-500 rounded-full transition-all duration-500"
              style={{ width: `${usagePercent}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-400">Monthly quota resets on the 1st of next month.</p>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-800 flex items-center gap-2">
          <Check size={16} className="text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* 3 Caribbean Pricing Tiers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Tier 1: Starter */}
        <div className={`bg-white rounded-3xl p-6 border-2 flex flex-col justify-between transition-all ${
          currentTier === 'starter' ? 'border-teal-500 shadow-lg' : 'border-slate-200'
        }`}>
          <div>
            <h3 className="text-lg font-black text-slate-800">Starter</h3>
            <p className="text-xs text-slate-500 mt-1">For single-location SMBs & independent brokers.</p>
            <div className="my-4">
              <span className="text-3xl font-black text-slate-900">$99</span>
              <span className="text-xs text-slate-400"> /mo</span>
            </div>
            <ul className="space-y-2 text-xs text-slate-600">
              <li className="flex items-center gap-2"><Check size={14} className="text-teal-600" /> 500 AI WhatsApp msgs/mo</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-teal-600" /> 1 WhatsApp Phone Number</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-teal-600" /> Basic Regional Hunter (50 leads/mo)</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-teal-600" /> Standard Objection Playbook</li>
            </ul>
          </div>

          <button
            onClick={() => handleSelectTier('starter')}
            className={`w-full mt-6 py-3 rounded-2xl font-black text-xs transition-all cursor-pointer ${
              currentTier === 'starter' 
                ? 'bg-slate-100 text-slate-700' 
                : 'bg-teal-600 hover:bg-teal-700 text-white'
            }`}
          >
            {currentTier === 'starter' ? 'Active Plan' : 'Select Starter'}
          </button>
        </div>

        {/* Tier 2: Growth */}
        <div className={`bg-white rounded-3xl p-6 border-2 flex flex-col justify-between relative transition-all ${
          currentTier === 'growth' ? 'border-teal-500 shadow-xl ring-2 ring-teal-500/20' : 'border-slate-200'
        }`}>
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-teal-600 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full shadow-md">
            Most Popular
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-800">Growth</h3>
            <p className="text-xs text-slate-500 mt-1">For scaling B2B distributors, suppliers & logistics.</p>
            <div className="my-4">
              <span className="text-3xl font-black text-slate-900">$299</span>
              <span className="text-xs text-slate-400"> /mo</span>
            </div>
            <ul className="space-y-2 text-xs text-slate-600">
              <li className="flex items-center gap-2"><Check size={14} className="text-teal-600" /> 2,500 AI WhatsApp msgs/mo</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-teal-600" /> 2 WhatsApp Phone Numbers</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-teal-600" /> Active Lead Hunter (300 leads/mo)</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-teal-600" /> 10-Min Daily HITL Dispatch Queue</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-teal-600" /> Custom Dialect Tuning & RAG</li>
            </ul>
          </div>

          <button
            onClick={() => handleSelectTier('growth')}
            className={`w-full mt-6 py-3 rounded-2xl font-black text-xs transition-all cursor-pointer ${
              currentTier === 'growth' 
                ? 'bg-teal-50 text-teal-800 border border-teal-200' 
                : 'bg-teal-600 hover:bg-teal-700 text-white'
            }`}
          >
            {currentTier === 'growth' ? 'Active Plan' : 'Select Growth'}
          </button>
        </div>

        {/* Tier 3: Corporate */}
        <div className={`bg-white rounded-3xl p-6 border-2 flex flex-col justify-between transition-all ${
          currentTier === 'corporate' ? 'border-teal-500 shadow-lg' : 'border-slate-200'
        }`}>
          <div>
            <h3 className="text-lg font-black text-slate-800">Corporate</h3>
            <p className="text-xs text-slate-500 mt-1">For enterprise conglomerates & regional operations.</p>
            <div className="my-4">
              <span className="text-3xl font-black text-slate-900">$899</span>
              <span className="text-xs text-slate-400"> /mo</span>
            </div>
            <ul className="space-y-2 text-xs text-slate-600">
              <li className="flex items-center gap-2"><Check size={14} className="text-teal-600" /> Unlimited AI Messages</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-teal-600" /> Dedicated Meta WABA & Numbers</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-teal-600" /> Full Automated Google Places Hunter</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-teal-600" /> Multi-Agent Human Intervention Alerts</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-teal-600" /> Dedicated Account Engineer & SLA</li>
            </ul>
          </div>

          <button
            onClick={() => handleSelectTier('corporate')}
            className={`w-full mt-6 py-3 rounded-2xl font-black text-xs transition-all cursor-pointer ${
              currentTier === 'corporate' 
                ? 'bg-slate-100 text-slate-700' 
                : 'bg-teal-600 hover:bg-teal-700 text-white'
            }`}
          >
            {currentTier === 'corporate' ? 'Active Plan' : 'Select Corporate'}
          </button>
        </div>
      </div>
    </div>
  );
};
