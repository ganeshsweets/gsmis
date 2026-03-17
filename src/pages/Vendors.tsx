import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, FileText } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { getCollection, setCollection, generateId } from '../lib/storage';

export function Vendors() {
  const [vendors, setVendors] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '', contactNumber: '', notes: '', availableMaterials: [] as string[] });
  const [initialFormData, setInitialFormData] = useState<any>(null);
  const [unsavedModal, setUnsavedModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: '' });
  const [noteModal, setNoteModal] = useState({ isOpen: false, text: '' });

  useEffect(() => {
    setVendors(getCollection('vendors'));
    setMaterials(getCollection('materials'));
    setCategories(getCollection('categories'));
  }, []);

  const handleOpenModal = (vendor?: any) => {
    const data = vendor ? {
      name: vendor.name || '',
      contactNumber: vendor.contactNumber || '',
      notes: vendor.notes || '',
      availableMaterials: vendor.availableMaterials || []
    } : { name: '', contactNumber: '', notes: '', availableMaterials: [] };
    setEditingId(vendor ? vendor.id : null);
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
        } else if (isModalOpen) {
          handleCloseModal();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [unsavedModal, deleteModal.isOpen, isModalOpen, formData, initialFormData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        updatedAt: new Date().toISOString()
      };

      let newVendors;
      if (editingId) {
        newVendors = vendors.map(v => v.id === editingId ? { ...v, ...data } : v);
      } else {
        newVendors = [...vendors, { ...data, id: generateId(), createdAt: new Date().toISOString() }];
      }
      setVendors(newVendors);
      setCollection('vendors', newVendors);
      setIsModalOpen(false);
    } catch (error) {
      console.error(error);
    }
  };

  const confirmDelete = async () => {
    try {
      const newVendors = vendors.filter(v => v.id !== deleteModal.id);
      setVendors(newVendors);
      setCollection('vendors', newVendors);
      setDeleteModal({ isOpen: false, id: '' });
    } catch (error) {
      console.error(error);
    }
  };

  const toggleMaterial = (materialId: string) => {
    setFormData(prev => {
      const isSelected = prev.availableMaterials.includes(materialId);
      if (isSelected) {
        return { ...prev, availableMaterials: prev.availableMaterials.filter(id => id !== materialId) };
      } else {
        return { ...prev, availableMaterials: [...prev.availableMaterials, materialId] };
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-baseline space-x-3">
          <h2 className="text-xl font-semibold">Vendors</h2>
          <span className="text-sm font-medium text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
            {vendors.length} {vendors.length === 1 ? 'Vendor' : 'Vendors'}
          </span>
        </div>
        <button onClick={() => handleOpenModal()} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors">
          <Plus className="w-4 h-4" />
          <span>Add Vendor</span>
        </button>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3 font-medium">Name</th>
                <th className="px-6 py-3 font-medium">Contact</th>
                <th className="px-6 py-3 font-medium">Materials Supplied</th>
                <th className="px-6 py-3 font-medium">Notes/Remarks</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {vendors.map(vendor => (
                <tr key={vendor.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-6 py-4 font-medium">{vendor.name}</td>
                  <td className="px-6 py-4">{vendor.contactNumber || ''}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      {vendor.availableMaterials
                        ?.map((mId: string) => materials.find(m => m.id === mId)?.name)
                        .filter(Boolean)
                        .sort((a: string, b: string) => a.localeCompare(b))
                        .slice(0, 3)
                        .map((mName: string, idx: number) => (
                          <span key={idx} className="px-2 py-1 bg-slate-100 dark:bg-slate-700 text-xs rounded-md">{mName}</span>
                        ))
                      }
                      {vendor.availableMaterials?.length > 3 && (
                        <span className="px-2 py-1 bg-slate-100 dark:bg-slate-700 text-xs rounded-md">+{vendor.availableMaterials.length - 3} more</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    {vendor.notes ? (
                      <button 
                        onClick={() => setNoteModal({ isOpen: true, text: vendor.notes })}
                        className="text-slate-500 hover:text-red-600 transition-colors p-1 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20"
                        title="View Note"
                      >
                        <FileText className="w-5 h-5 inline-block" />
                      </button>
                    ) : ''}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => handleOpenModal(vendor)} className="text-slate-500 hover:text-red-600 mr-3 transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => setDeleteModal({ isOpen: true, id: vendor.id })} className="text-slate-500 hover:text-red-600 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {vendors.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">No vendors found. Add one to get started.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">{editingId ? 'Edit Vendor' : 'Add New Vendor'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-2 border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Contact Number (Optional)</label>
                <input type="text" value={formData.contactNumber} onChange={e => setFormData({...formData, contactNumber: e.target.value})} className="w-full p-2 border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500" />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Available Materials</label>
                <div className="max-h-60 overflow-y-auto border rounded dark:border-slate-700 p-4 space-y-4 bg-slate-50 dark:bg-slate-900/50">
                  {[...categories].sort((a, b) => a.name.localeCompare(b.name)).map(category => {
                    const categoryMaterials = materials.filter(m => m.category === category.name).sort((a, b) => a.name.localeCompare(b.name));
                    if (categoryMaterials.length === 0) return null;
                    return (
                      <div key={category.id} className="space-y-2">
                        <h4 className="font-semibold text-sm text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-1">{category.name}</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {categoryMaterials.map(material => (
                            <label key={material.id} className="flex items-center space-x-2 cursor-pointer">
                              <input 
                                type="checkbox" 
                                checked={formData.availableMaterials.includes(material.id)}
                                onChange={() => toggleMaterial(material.id)}
                                className="rounded border-slate-300 text-red-600 focus:ring-red-500"
                              />
                              <span className="text-sm">{material.name}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  {materials.length === 0 && (
                    <div className="text-sm text-slate-500 italic p-2">No materials found in inventory.</div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Notes/Remarks</label>
                <textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full p-2 border rounded dark:bg-slate-900 dark:border-slate-700 focus:ring-red-500 focus:border-red-500" rows={3} />
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button type="button" onClick={handleCloseModal} className="px-4 py-2 bg-slate-700 text-white hover:bg-slate-800 dark:bg-slate-600 dark:hover:bg-slate-500 rounded transition-colors">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors">{editingId ? 'Update' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={unsavedModal}
        title="Unsaved Changes"
        message="You have unsaved changes. Are you sure you want to cancel? Your changes will be lost."
        confirmText="Yes, Cancel"
        onConfirm={() => {
          setIsModalOpen(false);
          setUnsavedModal(false);
        }}
        onCancel={() => setUnsavedModal(false)}
      />

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete Vendor"
        message="Are you sure you want to delete this vendor? This action cannot be undone."
        onConfirm={confirmDelete}
        onCancel={() => setDeleteModal({ isOpen: false, id: '' })}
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
