import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, FolderOpen, FileText, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { getCollection, setCollection, generateId } from '../lib/storage';

export function Inventory() {
  const [materials, setMaterials] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  
  const [initialFormData, setInitialFormData] = useState<any>(null);
  const [initialCategoryName, setInitialCategoryName] = useState('');
  const [unsavedModal, setUnsavedModal] = useState({ isOpen: false, type: '' });
  
  const [formData, setFormData] = useState({ name: '', category: '', unit: 'Kg', defaultPricePerUnit: '' as number | '', vendorIds: [] as string[], remarks: '' });
  const [categoryName, setCategoryName] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [materialError, setMaterialError] = useState('');
  
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string; type: 'material' | 'category' }>({ isOpen: false, id: '', type: 'material' });
  const [noteModal, setNoteModal] = useState({ isOpen: false, text: '' });
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' | null }>({ key: 'name', direction: 'asc' });

  useEffect(() => {
    setMaterials(getCollection('materials'));
    setCategories(getCollection('categories'));
    setVendors(getCollection('vendors'));
  }, []);

  const handleOpenModal = (material?: any) => {
    const data = material ? {
      name: material.name || '',
      category: material.category || '',
      unit: material.unit || 'Kg',
      defaultPricePerUnit: material.defaultPricePerUnit || '',
      vendorIds: material.vendorIds || [],
      remarks: material.remarks || ''
    } : { name: '', category: '', unit: 'Kg', defaultPricePerUnit: '', vendorIds: [], remarks: '' };
    setEditingId(material ? material.id : null);
    setFormData(data);
    setInitialFormData(data);
    setMaterialError('');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    if (JSON.stringify(formData) !== JSON.stringify(initialFormData)) {
      setUnsavedModal({ isOpen: true, type: 'material' });
    } else {
      setIsModalOpen(false);
    }
  };

  const handleCloseCategoryModal = () => {
    if (categoryName.trim() !== '' && categoryName !== initialCategoryName) {
      setUnsavedModal({ isOpen: true, type: 'category' });
    } else {
      setIsCategoryModalOpen(false);
      setEditingCategoryId(null);
      setCategoryName('');
      setInitialCategoryName('');
      setCategoryError('');
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (unsavedModal.isOpen) {
          setUnsavedModal({ isOpen: false, type: '' });
        } else if (deleteModal.isOpen) {
          setDeleteModal({ isOpen: false, id: '', type: 'material' });
        } else if (isModalOpen) {
          handleCloseModal();
        } else if (isCategoryModalOpen) {
          handleCloseCategoryModal();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [unsavedModal.isOpen, deleteModal.isOpen, isModalOpen, isCategoryModalOpen, formData, initialFormData, categoryName, initialCategoryName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMaterialError('');
    
    const materialNameLower = formData.name.trim().toLowerCase();
    const isDuplicate = materials.some(m => m.name.trim().toLowerCase() === materialNameLower && m.id !== editingId);
    
    if (isDuplicate) {
      setMaterialError('Material with this name already exists.');
      return;
    }

    try {
      const data = {
        ...formData,
        defaultPricePerUnit: Number(formData.defaultPricePerUnit) || 0,
        updatedAt: new Date().toISOString()
      };

      let newMaterials;
      if (editingId) {
        newMaterials = materials.map(m => m.id === editingId ? { ...m, ...data } : m);
      } else {
        newMaterials = [...materials, { ...data, id: generateId(), createdAt: new Date().toISOString() }];
      }
      setMaterials(newMaterials);
      setCollection('materials', newMaterials);
      setIsModalOpen(false);
    } catch (error) {
      console.error(error);
    }
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCategoryError('');
    if (!categoryName.trim()) return;
    
    const categoryNameLower = categoryName.trim().toLowerCase();
    const isDuplicate = categories.some(c => c.name.trim().toLowerCase() === categoryNameLower && c.id !== editingCategoryId);
    
    if (isDuplicate) {
      setCategoryError('Category with this name already exists.');
      return;
    }
    
    try {
      let newCategories;
      if (editingCategoryId) {
        const oldCategory = categories.find(c => c.id === editingCategoryId);
        newCategories = categories.map(c => c.id === editingCategoryId ? { ...c, name: categoryName, updatedAt: new Date().toISOString() } : c);
        setEditingCategoryId(null);
        
        if (oldCategory && oldCategory.name !== categoryName) {
          const updatedMaterials = materials.map(m => m.category === oldCategory.name ? { ...m, category: categoryName } : m);
          setMaterials(updatedMaterials);
          setCollection('materials', updatedMaterials);
        }
      } else {
        newCategories = [...categories, { id: generateId(), name: categoryName, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
      }
      setCategories(newCategories);
      setCollection('categories', newCategories);
      setCategoryName('');
    } catch (error) {
      console.error(error);
    }
  };

  const confirmDelete = async () => {
    try {
      if (deleteModal.type === 'material') {
        const newMaterials = materials.filter(m => m.id !== deleteModal.id);
        setMaterials(newMaterials);
        setCollection('materials', newMaterials);
      } else {
        const deletedCategory = categories.find(c => c.id === deleteModal.id);
        const newCategories = categories.filter(c => c.id !== deleteModal.id);
        setCategories(newCategories);
        setCollection('categories', newCategories);
        
        if (deletedCategory) {
          const updatedMaterials = materials.map(m => m.category === deletedCategory.name ? { ...m, category: '' } : m);
          setMaterials(updatedMaterials);
          setCollection('materials', updatedMaterials);
        }
      }
      setDeleteModal({ isOpen: false, id: '', type: 'material' });
    } catch (error) {
      console.error(error);
    }
  };

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' | null = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    } else if (sortConfig.key === key && sortConfig.direction === 'desc') {
      direction = null;
    }
    setSortConfig({ key, direction });
  };

  const sortedMaterials = [...materials].sort((a, b) => {
    if (!sortConfig.direction) return 0;
    
    let aValue: any;
    let bValue: any;

    if (sortConfig.key === 'vendors') {
      aValue = (a.vendorIds || []).map((vId: string) => vendors.find(v => v.id === vId)?.name || '').sort().join(', ').toLowerCase();
      bValue = (b.vendorIds || []).map((vId: string) => vendors.find(v => v.id === vId)?.name || '').sort().join(', ').toLowerCase();
    } else {
      aValue = a[sortConfig.key];
      bValue = b[sortConfig.key];
      
      if (typeof aValue === 'string') aValue = aValue.toLowerCase();
      if (typeof bValue === 'string') bValue = bValue.toLowerCase();
    }

    if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  const getSortIcon = (key: string) => {
    if (sortConfig.key !== key || !sortConfig.direction) return <ArrowUpDown className="w-4 h-4" />;
    return sortConfig.direction === 'asc' ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-baseline space-x-3">
          <h2 className="text-xl font-semibold">Inventory</h2>
          <span className="text-sm font-medium text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
            {materials.length} {materials.length === 1 ? 'Material' : 'Materials'}
          </span>
        </div>
        <div className="flex space-x-3">
          <button onClick={() => setIsCategoryModalOpen(true)} className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-lg flex items-center space-x-2 border border-slate-200 dark:border-slate-700 transition-colors">
            <FolderOpen className="w-4 h-4" />
            <span className="hidden sm:inline">Categories</span>
          </button>
          <button onClick={() => handleOpenModal()} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors">
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Material</span>
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400">
              <tr>
                <th 
                  className="px-6 py-3 font-medium cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  onClick={() => handleSort('name')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Name</span>
                    {getSortIcon('name')}
                  </div>
                </th>
                <th 
                  className="px-6 py-3 font-medium cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-900/50 transition-colors"
                  onClick={() => handleSort('category')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Category</span>
                    {getSortIcon('category')}
                  </div>
                </th>
                <th 
                  className="px-6 py-3 font-medium cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-900/50 transition-colors"
                  onClick={() => handleSort('vendors')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Vendors</span>
                    {getSortIcon('vendors')}
                  </div>
                </th>
                <th className="px-6 py-3 font-medium">Unit</th>
                <th 
                  className="px-6 py-3 font-medium cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  onClick={() => handleSort('defaultPricePerUnit')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Price/Unit</span>
                    {getSortIcon('defaultPricePerUnit')}
                  </div>
                </th>
                <th className="px-6 py-3 font-medium text-center">Notes</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {sortedMaterials.map(material => (
                <tr key={material.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-6 py-4">{material.name}</td>
                  <td className="px-6 py-4">{material.category}</td>
                  <td className="px-6 py-4">
                    {material.vendorIds && material.vendorIds.length > 0 
                      ? material.vendorIds
                          .map((vid: string) => vendors.find(v => v.id === vid)?.name)
                          .filter(Boolean)
                          .sort((a: string, b: string) => a.localeCompare(b))
                          .join(', ')
                      : ''}
                  </td>
                  <td className="px-6 py-4">{material.unit}</td>
                  <td className="px-6 py-4">₹{material.defaultPricePerUnit}</td>
                  <td className="px-6 py-4 text-center">
                    {material.remarks ? (
                      <button 
                        onClick={() => setNoteModal({ isOpen: true, text: material.remarks })}
                        className="text-slate-500 hover:text-red-600 transition-colors p-1 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20"
                        title="View Note"
                      >
                        <FileText className="w-5 h-5 inline-block" />
                      </button>
                    ) : ''}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => handleOpenModal(material)} className="text-slate-500 hover:text-red-600 mr-3 transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => setDeleteModal({ isOpen: true, id: material.id, type: 'material' })} className="text-slate-500 hover:text-red-600 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {materials.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">No materials found. Add one to get started.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Material Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">{editingId ? 'Edit Material' : 'Add New Material'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-2 border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500" />
                {materialError && <p className="text-xs text-red-500 mt-1">{materialError}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select required value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="w-full p-2 border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500">
                  <option value="">Select Category</option>
                  {[...categories].sort((a, b) => a.name.localeCompare(b.name)).map(c => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
                {categories.length === 0 && (
                  <p className="text-xs text-red-500 mt-1">Please create a category first.</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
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
                <div>
                  <label className="block text-sm font-medium mb-1">Price/Unit (₹)</label>
                  <input required type="number" min="0" step="0.01" value={formData.defaultPricePerUnit} onChange={e => setFormData({...formData, defaultPricePerUnit: e.target.value ? Number(e.target.value) : ''})} className="w-full p-2 border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Available Vendors</label>
                <div className="max-h-40 overflow-y-auto border rounded dark:border-slate-700 p-2 space-y-2 bg-slate-50 dark:bg-slate-900/50">
                  {[...vendors].sort((a, b) => a.name.localeCompare(b.name)).map(vendor => (
                    <label key={vendor.id} className="flex items-center space-x-2 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={formData.vendorIds.includes(vendor.id)}
                        onChange={() => {
                          setFormData(prev => {
                            const isSelected = prev.vendorIds.includes(vendor.id);
                            if (isSelected) {
                              return { ...prev, vendorIds: prev.vendorIds.filter(id => id !== vendor.id) };
                            } else {
                              return { ...prev, vendorIds: [...prev.vendorIds, vendor.id] };
                            }
                          });
                        }}
                        className="rounded border-slate-300 text-red-600 focus:ring-red-500"
                      />
                      <span className="text-sm">{vendor.name}</span>
                    </label>
                  ))}
                  {vendors.length === 0 && (
                    <div className="text-sm text-slate-500 italic p-2">No vendors found.</div>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Notes/Remarks</label>
                <textarea 
                  value={formData.remarks} 
                  onChange={e => setFormData({...formData, remarks: e.target.value})} 
                  className="w-full p-2 border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500" 
                  rows={3}
                  placeholder="Add any additional notes here..."
                />
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button type="button" onClick={handleCloseModal} className="px-4 py-2 bg-slate-700 text-white hover:bg-slate-800 dark:bg-slate-600 dark:hover:bg-slate-500 rounded transition-colors">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors">{editingId ? 'Update' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Categories Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl w-full max-w-md max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Manage Categories</h3>
              <button onClick={handleCloseCategoryModal} className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">✕</button>
            </div>
            
            <form onSubmit={handleCategorySubmit} className="mb-6">
              <div className="flex space-x-2">
                <input 
                  type="text" 
                  placeholder="New Category Name" 
                  value={categoryName} 
                  onChange={e => { setCategoryName(e.target.value); setCategoryError(''); }} 
                  className="flex-1 p-2 border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500" 
                />
                <button type="submit" disabled={!categoryName.trim()} className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 transition-colors">
                  {editingCategoryId ? 'Update' : 'Add'}
                </button>
                {editingCategoryId && (
                  <button type="button" onClick={() => { setEditingCategoryId(null); setCategoryName(''); setInitialCategoryName(''); setCategoryError(''); }} className="px-3 py-2 bg-slate-700 text-white hover:bg-slate-800 dark:bg-slate-600 dark:hover:bg-slate-500 rounded transition-colors">
                    Cancel
                  </button>
                )}
              </div>
              {categoryError && <p className="text-xs text-red-500 mt-2">{categoryError}</p>}
            </form>

            <div className="flex-1 overflow-y-auto border rounded-lg dark:border-slate-700">
              <ul className="divide-y divide-slate-200 dark:divide-slate-700">
                {[...categories].sort((a, b) => a.name.localeCompare(b.name)).map(cat => (
                  <li key={cat.id} className="p-3 flex justify-between items-center hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <span>{cat.name}</span>
                    <div className="flex space-x-2">
                      <button onClick={() => { setEditingCategoryId(cat.id); setCategoryName(cat.name); setInitialCategoryName(cat.name); }} className="text-slate-500 hover:text-red-600 transition-colors">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => setDeleteModal({ isOpen: true, id: cat.id, type: 'category' })} className="text-slate-500 hover:text-red-600 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
                {categories.length === 0 && (
                  <li className="p-4 text-center text-slate-500 text-sm">No categories added yet.</li>
                )}
              </ul>
            </div>
            <div className="mt-4 flex justify-end">
              <button type="button" onClick={handleCloseCategoryModal} className="px-4 py-2 bg-slate-700 text-white hover:bg-slate-800 dark:bg-slate-600 dark:hover:bg-slate-500 rounded transition-colors">Close</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={unsavedModal.isOpen}
        title="Unsaved Changes"
        message="You have unsaved changes. Are you sure you want to cancel? Your changes will be lost."
        confirmText="Yes, Cancel"
        onConfirm={() => {
          if (unsavedModal.type === 'material') {
            setIsModalOpen(false);
          } else {
            setIsCategoryModalOpen(false);
            setEditingCategoryId(null);
            setCategoryName('');
            setInitialCategoryName('');
            setCategoryError('');
          }
          setUnsavedModal({ isOpen: false, type: '' });
        }}
        onCancel={() => setUnsavedModal({ isOpen: false, type: '' })}
      />

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title={`Delete ${deleteModal.type === 'material' ? 'Material' : 'Category'}`}
        message={`Are you sure you want to delete this ${deleteModal.type}? This action cannot be undone.`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteModal({ isOpen: false, id: '', type: 'material' })}
      />

      {/* Note View Modal */}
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
    </div>
  );
}
