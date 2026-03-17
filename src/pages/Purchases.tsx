import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Download, Filter, FileText, ChevronDown } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { ConfirmModal } from '../components/ConfirmModal';
import { getCollection, setCollection, generateId } from '../lib/storage';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function Purchases() {
  const [purchases, setPurchases] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: '' });
  
  const [initialFormData, setInitialFormData] = useState<any>(null);
  const [unsavedModal, setUnsavedModal] = useState(false);
  const [noteModal, setNoteModal] = useState({ isOpen: false, text: '' });
  const [showExportMenu, setShowExportMenu] = useState(false);
  
  // Filters
  const [filterMaterial, setFilterMaterial] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterVendor, setFilterVendor] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [formData, setFormData] = useState({ 
    date: new Date().toISOString().split('T')[0], 
    materialId: '', 
    vendorId: '', 
    quantity: '' as number | '', 
    unit: 'Kg', 
    pricePerUnit: '' as number | '', 
    remarks: '' 
  });

  useEffect(() => {
    setPurchases(getCollection('purchases'));
    setMaterials(getCollection('materials'));
    setVendors(getCollection('vendors'));
    setCategories(getCollection('categories'));
  }, []);

  const handleOpenModal = (purchase?: any) => {
    const data = purchase ? {
      date: purchase.date || new Date().toISOString().split('T')[0],
      materialId: purchase.materialId || '',
      vendorId: purchase.vendorId || '',
      quantity: purchase.quantity || '',
      unit: purchase.unit || 'Kg',
      pricePerUnit: purchase.pricePerUnit || '',
      remarks: purchase.remarks || ''
    } : { 
      date: new Date().toISOString().split('T')[0], 
      materialId: '', 
      vendorId: '', 
      quantity: '' as number | '', 
      unit: 'Kg', 
      pricePerUnit: '' as number | '', 
      remarks: '' 
    };
    setEditingId(purchase ? purchase.id : null);
    setFormData(data);
    setInitialFormData(data);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    if (JSON.stringify(formData) !== JSON.stringify(initialFormData)) {
      setUnsavedModal(true);
    } else {
      setIsModalOpen(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (unsavedModal) {
          setUnsavedModal(false);
        } else if (deleteModal.isOpen) {
          setDeleteModal({ isOpen: false, id: '' });
        } else if (noteModal.isOpen) {
          setNoteModal({ isOpen: false, text: '' });
        } else if (isModalOpen) {
          handleCloseModal();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [unsavedModal, deleteModal.isOpen, noteModal.isOpen, isModalOpen, formData, initialFormData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const totalAmount = Number(formData.quantity || 0) * Number(formData.pricePerUnit || 0);
      const data = {
        ...formData,
        quantity: Number(formData.quantity),
        pricePerUnit: Number(formData.pricePerUnit || 0),
        totalAmount,
        updatedAt: new Date().toISOString()
      };

      let newPurchases;
      if (editingId) {
        newPurchases = purchases.map(p => p.id === editingId ? { ...p, ...data } : p);
      } else {
        newPurchases = [...purchases, { ...data, id: generateId(), createdAt: new Date().toISOString() }];
      }
      setPurchases(newPurchases);
      setCollection('purchases', newPurchases);
      setIsModalOpen(false);
    } catch (error) {
      console.error(error);
    }
  };

  const confirmDelete = async () => {
    try {
      const newPurchases = purchases.filter(p => p.id !== deleteModal.id);
      setPurchases(newPurchases);
      setCollection('purchases', newPurchases);
      setDeleteModal({ isOpen: false, id: '' });
    } catch (error) {
      console.error(error);
    }
  };

  const getMaterialName = (id: string) => materials.find(m => m.id === id)?.name || '';
  const getVendorName = (id: string) => vendors.find(v => v.id === id)?.name || '';

  const getExportData = () => {
    return filteredPurchases.map(p => ({
      'Date': format(new Date(p.date), 'dd/MM/yyyy'),
      'Material': getMaterialName(p.materialId),
      'Vendor': getVendorName(p.vendorId),
      'Quantity': p.quantity,
      'Unit': p.unit,
      'Price Per Unit': p.pricePerUnit,
      'Total Amount': p.totalAmount,
      'Remarks': p.remarks || ''
    }));
  };

  const exportToCSV = () => {
    const data = getExportData();
    const headers = Object.keys(data[0] || {});
    const csvContent = [
      headers.join(','),
      ...data.map(row => Object.values(row).map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `purchases_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShowExportMenu(false);
  };

  const exportToXLS = () => {
    const data = getExportData();
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Purchases");
    XLSX.writeFile(workbook, `purchases_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
    setShowExportMenu(false);
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    const data = getExportData();
    const headers = [Object.keys(data[0] || {})];
    const body = data.map(row => Object.values(row));

    doc.text("Purchase Ledger", 14, 15);
    autoTable(doc, {
      head: headers,
      body: body,
      startY: 20,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [220, 38, 38] } // Red-600
    });
    doc.save(`purchases_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    setShowExportMenu(false);
  };

  const filteredPurchases = purchases.filter(p => {
    const material = materials.find(m => m.id === p.materialId);
    const matchMaterial = filterMaterial ? p.materialId === filterMaterial : true;
    const matchCategory = filterCategory ? material?.category === filterCategory : true;
    const matchVendor = filterVendor ? p.vendorId === filterVendor : true;
    const matchMonth = filterMonth ? p.date.substring(0, 7) === filterMonth : true;
    return matchMaterial && matchCategory && matchVendor && matchMonth;
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Group by month
  const groupedPurchases = filteredPurchases.reduce((acc: any[], p) => {
    const month = format(new Date(p.date), 'MMMM yyyy');
    const lastGroup = acc[acc.length - 1];
    if (lastGroup && lastGroup.month === month) {
      lastGroup.items.push(p);
      lastGroup.total += Number(p.totalAmount || 0);
    } else {
      acc.push({ month, items: [p], total: Number(p.totalAmount || 0) });
    }
    return acc;
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Purchases (Ledger)</h2>
        <div className="flex space-x-3">
          <div className="relative">
            <button 
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-lg flex items-center space-x-2 border border-slate-200 dark:border-slate-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Export</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showExportMenu ? 'rotate-180' : ''}`} />
            </button>
            
            {showExportMenu && (
              <div className="absolute right-0 mt-2 w-40 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 z-50 overflow-hidden">
                <button onClick={exportToCSV} className="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors border-b border-slate-100 dark:border-slate-700">CSV Format</button>
                <button onClick={exportToXLS} className="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors border-b border-slate-100 dark:border-slate-700">Excel (XLSX)</button>
                <button onClick={exportToPDF} className="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">PDF Document</button>
              </div>
            )}
          </div>
          
          <button onClick={() => handleOpenModal()} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors">
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Purchase</span>
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Filter by Month</label>
          <DatePicker 
            selected={filterMonth ? parseISO(`${filterMonth}-01`) : null} 
            onChange={(date: Date | null) => setFilterMonth(date ? format(date, 'yyyy-MM') : '')} 
            dateFormat="MM/yyyy"
            showMonthYearPicker
            placeholderText="All Months"
            className="w-full p-2 text-sm border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500" 
            wrapperClassName="w-full"
            isClearable
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Filter by Category</label>
          <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className="w-full p-2 text-sm border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500">
            <option value="">All Categories</option>
            {[...categories].sort((a, b) => a.name.localeCompare(b.name)).map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Filter by Material</label>
          <select value={filterMaterial} onChange={e => setFilterMaterial(e.target.value)} className="w-full p-2 text-sm border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500">
            <option value="">All Materials</option>
            {[...materials].sort((a, b) => a.name.localeCompare(b.name)).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Filter by Vendor</label>
          <select value={filterVendor} onChange={e => setFilterVendor(e.target.value)} className="w-full p-2 text-sm border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500">
            <option value="">All Vendors</option>
            {[...vendors].sort((a, b) => a.name.localeCompare(b.name)).map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {groupedPurchases.map((group: any, groupIdx: number) => (
                <React.Fragment key={group.month}>
                  {/* Spacer row for better separation between months */}
                  {groupIdx > 0 && (
                    <tr className="h-8 bg-slate-50/50 dark:bg-slate-900/20">
                      <td colSpan={8}></td>
                    </tr>
                  )}
                  {/* Month Name and Summary Row */}
                  <tr className="bg-slate-200/70 dark:bg-slate-700 font-bold border-y border-slate-300 dark:border-slate-600">
                    <td className="px-6 py-3 text-slate-800 dark:text-slate-100 uppercase tracking-wider text-xs font-black">
                      {group.month}
                    </td>
                    <td className="px-6 py-3 text-slate-600 dark:text-slate-400 text-xs">
                      {group.items.length} {group.items.length === 1 ? 'Entry' : 'Entries'}
                    </td>
                    <td colSpan={3} className="px-6 py-3"></td>
                    <td className="px-6 py-3 text-red-700 dark:text-red-400 text-base">
                      ₹{group.total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td colSpan={2} className="px-6 py-3"></td>
                  </tr>
                  {/* Sub-header for each month group */}
                  <tr className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                    <th className="px-6 py-2 font-medium text-xs uppercase tracking-wider">Date</th>
                    <th className="px-6 py-2 font-medium text-xs uppercase tracking-wider">Material</th>
                    <th className="px-6 py-2 font-medium text-xs uppercase tracking-wider">Vendor</th>
                    <th className="px-6 py-2 font-medium text-xs uppercase tracking-wider">Qty</th>
                    <th className="px-6 py-2 font-medium text-xs uppercase tracking-wider">Price/Unit</th>
                    <th className="px-6 py-2 font-medium text-xs uppercase tracking-wider">Total</th>
                    <th className="px-6 py-2 font-medium text-xs uppercase tracking-wider text-center">Notes</th>
                    <th className="px-6 py-2 font-medium text-xs uppercase tracking-wider text-right">Actions</th>
                  </tr>
                  {group.items.map((purchase: any) => (
                    <tr key={purchase.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{format(new Date(purchase.date), 'dd/MM/yyyy')}</td>
                      <td className="px-6 py-4 font-medium">{getMaterialName(purchase.materialId)}</td>
                      <td className="px-6 py-4">{getVendorName(purchase.vendorId)}</td>
                      <td className="px-6 py-4">{purchase.quantity} {purchase.unit}</td>
                      <td className="px-6 py-4">₹{purchase.pricePerUnit}</td>
                      <td className="px-6 py-4 font-bold text-slate-900 dark:text-slate-100">₹{purchase.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      <td className="px-6 py-4 text-center">
                        {purchase.remarks ? (
                          <button onClick={() => setNoteModal({ isOpen: true, text: purchase.remarks })} className="text-slate-500 hover:text-red-600 transition-colors p-1 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20" title="View Note">
                            <FileText className="w-5 h-5 inline-block" />
                          </button>
                        ) : ''}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => handleOpenModal(purchase)} className="text-slate-400 hover:text-blue-600 mr-3 transition-colors p-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeleteModal({ isOpen: true, id: purchase.id })} className="text-slate-400 hover:text-red-600 transition-colors p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
              {filteredPurchases.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-slate-500">No purchases found. Add one to get started.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">{editingId ? 'Edit Purchase Entry' : 'Add Purchase Entry'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Date</label>
                  <DatePicker 
                    selected={formData.date ? parseISO(formData.date) : new Date()} 
                    onChange={(date: Date | null) => setFormData({...formData, date: date ? format(date, 'yyyy-MM-dd') : ''})} 
                    dateFormat="dd/MM/yyyy"
                    className="w-full p-2 border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500" 
                    wrapperClassName="w-full"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Material</label>
                  <select required value={formData.materialId} onChange={e => {
                    const material = materials.find(m => m.id === e.target.value);
                    setFormData({...formData, materialId: e.target.value, unit: material?.unit || 'Kg', pricePerUnit: material?.defaultPricePerUnit || 0});
                  }} className="w-full p-2 border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500">
                    <option value="">Select Material</option>
                    {materials.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Vendor</label>
                  <select required value={formData.vendorId} onChange={e => setFormData({...formData, vendorId: e.target.value})} className="w-full p-2 border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500">
                    <option value="">Select Vendor</option>
                    {vendors.filter(v => !formData.materialId || v.availableMaterials?.includes(formData.materialId)).map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-sm font-medium mb-1">Quantity</label>
                    <input required type="number" min="0.01" step="0.01" value={formData.quantity} onChange={e => setFormData({...formData, quantity: e.target.value ? Number(e.target.value) : ''})} className="w-full p-2 border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Unit</label>
                    <select value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})} className="w-full p-2 border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500">
                      <option value="Kg">Kg</option>
                      <option value="Ltr">Ltr</option>
                      <option value="Pcs">Pcs</option>
                      <option value="Gm">Gm</option>
                      <option value="Ml">Ml</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Price/Unit (₹)</label>
                  <input type="number" min="0" step="0.01" value={formData.pricePerUnit} onChange={e => setFormData({...formData, pricePerUnit: e.target.value ? Number(e.target.value) : ''})} className="w-full p-2 border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Total Amount (₹)</label>
                  <input readOnly type="number" value={(Number(formData.quantity || 0) * Number(formData.pricePerUnit || 0)).toFixed(2)} className="w-full p-2 border rounded bg-slate-100 dark:bg-slate-800 dark:border-slate-700 font-semibold text-slate-500 focus:ring-red-500 focus:border-red-500" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium mb-1">Notes/Remarks</label>
                  <textarea value={formData.remarks} onChange={e => setFormData({...formData, remarks: e.target.value})} className="w-full p-2 border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500" rows={2} />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button type="button" onClick={handleCloseModal} className="px-4 py-2 bg-slate-700 text-white hover:bg-slate-800 dark:bg-slate-600 dark:hover:bg-slate-500 rounded transition-colors">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors">{editingId ? 'Update Purchase' : 'Save Purchase'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {noteModal.isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl w-full max-w-md shadow-xl border border-slate-200 dark:border-slate-700">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold flex items-center space-x-2">
                <FileText className="w-5 h-5 text-red-600" />
                <span>Note / Remarks</span>
              </h3>
              <button onClick={() => setNoteModal({ isOpen: false, text: '' })} className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">✕</button>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
              <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                {noteModal.text}
              </p>
            </div>
            <div className="mt-6 flex justify-end">
              <button 
                onClick={() => setNoteModal({ isOpen: false, text: '' })}
                className="px-6 py-2 bg-slate-700 text-white hover:bg-slate-800 dark:bg-slate-600 dark:hover:bg-slate-500 rounded-lg transition-colors font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={unsavedModal}
        title="Unsaved Changes"
        message="You have unsaved changes. Are you sure you want to cancel? Your changes will be lost."
        confirmText="Yes, Cancel"
        onConfirm={() => { setUnsavedModal(false); setIsModalOpen(false); }}
        onCancel={() => setUnsavedModal(false)}
      />

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete Purchase"
        message="Are you sure you want to delete this purchase record? This action cannot be undone."
        onConfirm={confirmDelete}
        onCancel={() => setDeleteModal({ isOpen: false, id: '' })}
      />
    </div>
  );
}
