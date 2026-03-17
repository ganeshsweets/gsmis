import React, { useState, useEffect } from 'react';
import { getCollection } from '../lib/storage';
import { format } from 'date-fns';

export function Dashboard() {
  const [purchases, setPurchases] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);

  useEffect(() => {
    setPurchases(getCollection('purchases'));
    setMaterials(getCollection('materials'));
    setVendors(getCollection('vendors'));
  }, []);

  // Calculate stats
  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
  
  const thisMonthPurchases = purchases.filter(p => p.date.startsWith(currentMonth));
  const totalExpenses = thisMonthPurchases.reduce((sum, p) => sum + (p.totalAmount || 0), 0);

  // Top Vendor
  const vendorTotals = thisMonthPurchases.reduce((acc, p) => {
    acc[p.vendorId] = (acc[p.vendorId] || 0) + (p.totalAmount || 0);
    return acc;
  }, {} as Record<string, number>);
  
  let topVendorId = '';
  let maxVendorTotal = 0;
  Object.entries(vendorTotals).forEach(([vid, total]) => {
    const t = total as number;
    if (t > maxVendorTotal) {
      maxVendorTotal = t;
      topVendorId = vid;
    }
  });
  const topVendorName = vendors.find(v => v.id === topVendorId)?.name || '-';

  // Most Purchased Item
  const materialTotals = thisMonthPurchases.reduce((acc, p) => {
    acc[p.materialId] = (acc[p.materialId] || 0) + (p.totalAmount || 0);
    return acc;
  }, {} as Record<string, number>);

  let topMaterialId = '';
  let maxMaterialTotal = 0;
  Object.entries(materialTotals).forEach(([mid, total]) => {
    const t = total as number;
    if (t > maxMaterialTotal) {
      maxMaterialTotal = t;
      topMaterialId = mid;
    }
  });
  const topMaterialName = materials.find(m => m.id === topMaterialId)?.name || '-';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium">Total Expenses (This Month)</h3>
          <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">₹{totalExpenses.toFixed(2)}</p>
        </div>
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium">Top Vendor (This Month)</h3>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-2">{topVendorName}</p>
        </div>
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium">Most Purchased Item</h3>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-2">{topMaterialName}</p>
        </div>
      </div>
      
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <h2 className="text-lg font-semibold mb-4">Recent Purchases</h2>
        {purchases.length === 0 ? (
          <div className="text-slate-500 dark:text-slate-400 text-sm text-center py-8">
            No purchases yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2 font-medium">Date</th>
                  <th className="px-4 py-2 font-medium">Material</th>
                  <th className="px-4 py-2 font-medium">Vendor</th>
                  <th className="px-4 py-2 font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {purchases.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5).map(p => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">{format(new Date(p.date), 'dd/MM/yyyy')}</td>
                    <td className="px-4 py-3">{materials.find(m => m.id === p.materialId)?.name || 'Unknown'}</td>
                    <td className="px-4 py-3">{vendors.find(v => v.id === p.vendorId)?.name || 'Unknown'}</td>
                    <td className="px-4 py-3 font-medium">₹{p.totalAmount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
