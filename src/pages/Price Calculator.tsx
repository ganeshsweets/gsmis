import React, { useState } from 'react';
import { Calculator as CalcIcon, ArrowRightLeft } from 'lucide-react';

export function Calculator() {
  const [pricePerKg, setPricePerKg] = useState<number | ''>('');
  
  // Mode 1: Budget to Qty
  const [budget, setBudget] = useState<number | ''>('');
  
  // Mode 2: Qty to Price
  const [quantity, setQuantity] = useState<number | ''>('');

  const calculateQty = () => {
    if (pricePerKg && budget) {
      return ((Number(budget) / Number(pricePerKg)) * 1000).toFixed(0);
    }
    return '0';
  };

  const calculatePrice = () => {
    if (pricePerKg && quantity) {
      return ((Number(pricePerKg) / 1000) * Number(quantity)).toFixed(2);
    }
    return '0';
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center space-x-3 mb-8">
        <div className="p-3 bg-red-100 dark:bg-red-900/50 rounded-xl text-red-600 dark:text-red-400">
          <CalcIcon className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-bold">Weight Price Calculator</h2>
      </div>

      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
        <label className="block text-sm font-medium mb-2 text-slate-500 dark:text-slate-400">Base Price (per Kg)</label>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">₹</span>
          <input 
            type="number" 
            value={pricePerKg} 
            onChange={e => setPricePerKg(e.target.value ? Number(e.target.value) : '')}
            className="w-full pl-8 p-4 text-2xl font-semibold border rounded-xl dark:bg-slate-900 dark:border-slate-700 focus:ring-2 focus:ring-red-500 outline-none transition-all"
            placeholder="0.00"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Budget to Qty */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            Budget <ArrowRightLeft className="w-4 h-4 mx-2 text-slate-400" /> Quantity
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-slate-500">Customer Budget (₹)</label>
              <input 
                type="number" 
                value={budget} 
                onChange={e => setBudget(e.target.value ? Number(e.target.value) : '')}
                className="w-full p-3 border rounded-lg dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500"
                placeholder="e.g. 100"
              />
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-lg text-center">
              <div className="text-sm text-slate-500 mb-1">Give Quantity</div>
              <div className="text-3xl font-bold text-red-600 dark:text-red-400">{calculateQty()} <span className="text-lg font-medium">gm</span></div>
            </div>
          </div>
        </div>

        {/* Qty to Price */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            Quantity <ArrowRightLeft className="w-4 h-4 mx-2 text-slate-400" /> Price
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-slate-500">Requested Quantity (gm)</label>
              <input 
                type="number" 
                value={quantity} 
                onChange={e => setQuantity(e.target.value ? Number(e.target.value) : '')}
                className="w-full p-3 border rounded-lg dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500"
                placeholder="e.g. 250"
              />
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-lg text-center">
              <div className="text-sm text-slate-500 mb-1">Charge Amount</div>
              <div className="text-3xl font-bold text-emerald-600 dark:text-emerald-400"><span className="text-lg font-medium">₹</span>{calculatePrice()}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
