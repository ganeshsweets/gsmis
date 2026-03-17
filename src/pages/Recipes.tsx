import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, Info, ArrowRight, ChefHat, Calculator, Scale, Package, ClipboardList, Trash, ChevronUp, ChevronDown, Download, Copy, FileText, Check } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { getCollection, setCollection, generateId } from '../lib/storage';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function Recipes() {
  const [recipes, setRecipes] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: '' });
  const [costingModal, setCostingModal] = useState<{ isOpen: boolean; recipe: any | null }>({ isOpen: false, recipe: null });
  const [ingredientsModal, setIngredientsModal] = useState<{ isOpen: boolean; recipe: any | null }>({ isOpen: false, recipe: null });
  const [additionalMaterialsModal, setAdditionalMaterialsModal] = useState<{ isOpen: boolean; recipe: any | null }>({ isOpen: false, recipe: null });
  const [processModal, setProcessModal] = useState<{ isOpen: boolean; recipe: any | null }>({ isOpen: false, recipe: null });
  const [bulkCalculatorModal, setBulkCalculatorModal] = useState<{ isOpen: boolean; recipeId: string; desiredYield: number }>({ isOpen: false, recipeId: '', desiredYield: 0 });
  const [formData, setFormData] = useState({ 
    name: '', 
    expectedYield: 1, 
    ingredients: [] as { materialId: string, quantity: number }[],
    additionalMaterials: [] as string[],
    steps: [] as string[]
  });
  const [initialFormData, setInitialFormData] = useState<any>(null);
  const [unsavedModal, setUnsavedModal] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [isDownloadMenuOpen, setIsDownloadMenuOpen] = useState(false);

  const copyToClipboard = (recipe: any) => {
    const text = `Recipe: ${recipe.name}\n\nPreparation Steps:\n${(recipe.steps || []).map((s: string, i: number) => `${i + 1}. ${s}`).join('\n')}`;
    navigator.clipboard.writeText(text);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const downloadAsTXT = (recipe: any) => {
    const text = `Recipe: ${recipe.name}\n\nPreparation Steps:\n${(recipe.steps || []).map((s: string, i: number) => `${i + 1}. ${s}`).join('\n')}`;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${recipe.name}_SOP.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadAsPDF = (recipe: any) => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text(`Recipe: ${recipe.name}`, 14, 22);
    doc.setFontSize(12);
    doc.text('Preparation Process (SOP)', 14, 32);
    
    const steps = (recipe.steps || []).map((s: string, i: number) => [i + 1, s]);
    
    autoTable(doc, {
      startY: 40,
      head: [['Step', 'Description']],
      body: steps,
      theme: 'striped',
      headStyles: { fillColor: [16, 185, 129] }, // Emerald-500
    });
    
    doc.save(`${recipe.name}_SOP.pdf`);
  };

  useEffect(() => {
    setRecipes(getCollection('recipes'));
    setMaterials(getCollection('materials'));
  }, []);

  const handleOpenModal = (recipe?: any) => {
    const data = recipe ? {
      name: recipe.name || '',
      expectedYield: recipe.expectedYield || 1,
      ingredients: recipe.ingredients || [],
      additionalMaterials: recipe.additionalMaterials || [],
      steps: recipe.steps || []
    } : { name: '', expectedYield: 1, ingredients: [], additionalMaterials: [], steps: [] };
    setEditingId(recipe ? recipe.id : null);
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
        if (isDownloadMenuOpen) {
          setIsDownloadMenuOpen(false);
        } else if (unsavedModal) {
          setUnsavedModal(false);
        } else if (deleteModal.isOpen) {
          setDeleteModal({ isOpen: false, id: '' });
        } else if (costingModal.isOpen) {
          setCostingModal({ isOpen: false, recipe: null });
        } else if (ingredientsModal.isOpen) {
          setIngredientsModal({ isOpen: false, recipe: null });
        } else if (additionalMaterialsModal.isOpen) {
          setAdditionalMaterialsModal({ isOpen: false, recipe: null });
        } else if (processModal.isOpen) {
          setProcessModal({ isOpen: false, recipe: null });
        } else if (bulkCalculatorModal.isOpen) {
          setBulkCalculatorModal({ isOpen: false, recipeId: '', desiredYield: 0 });
        } else if (isModalOpen) {
          handleCloseModal();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [unsavedModal, deleteModal.isOpen, costingModal.isOpen, ingredientsModal.isOpen, isModalOpen, formData, initialFormData, isDownloadMenuOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let newRecipes;
      if (editingId) {
        newRecipes = recipes.map(r => r.id === editingId ? { ...r, ...formData, updatedAt: new Date().toISOString() } : r);
      } else {
        newRecipes = [...recipes, {
          ...formData,
          id: generateId(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }];
      }
      setRecipes(newRecipes);
      setCollection('recipes', newRecipes);
      setIsModalOpen(false);
      setFormData({ name: '', expectedYield: 1, ingredients: [], additionalMaterials: [], steps: [] });
    } catch (error) {
      console.error(error);
    }
  };

  const confirmDelete = () => {
    const newRecipes = recipes.filter(r => r.id !== deleteModal.id);
    setRecipes(newRecipes);
    setCollection('recipes', newRecipes);
    setDeleteModal({ isOpen: false, id: '' });
  };

  const calculateCost = (ingredients: any[]) => {
    return ingredients.reduce((total, ing) => {
      const material = materials.find(m => m.id === ing.materialId);
      if (material) {
        return total + (material.defaultPricePerUnit * ing.quantity);
      }
      return total;
    }, 0);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Recipes & Costing</h2>
        <div className="flex space-x-3">
          <button 
            onClick={() => setBulkCalculatorModal({ isOpen: true, recipeId: recipes[0]?.id || '', desiredYield: recipes[0]?.expectedYield || 0 })} 
            className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-lg flex items-center space-x-2 border border-slate-200 dark:border-slate-700 transition-colors"
          >
            <Calculator className="w-4 h-4 text-red-500" />
            <span>Bulk Calculator</span>
          </button>
          <button onClick={handleOpenModal} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors">
            <Plus className="w-4 h-4" />
            <span>Add Recipe</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {recipes.map(recipe => (
          <div key={recipe.id} className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col">
            <div className="h-2 bg-red-500 w-full"></div>
            <div className="p-6 flex-1 flex flex-col">
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">{recipe.name}</h3>
                <div className="flex space-x-2">
                  <button onClick={() => handleOpenModal(recipe)} className="text-slate-400 hover:text-red-600 transition-colors"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => setDeleteModal({ isOpen: true, id: recipe.id })} className="text-slate-400 hover:text-red-600 transition-colors"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              
              <div className="text-slate-500 dark:text-slate-400 mb-6">
                Yields: {recipe.expectedYield} units
              </div>
              
              <div className="grid grid-cols-2 gap-3 mb-6">
                <button 
                  onClick={() => setIngredientsModal({ isOpen: true, recipe })}
                  className="flex flex-col items-center justify-center p-3 bg-slate-50 dark:bg-slate-900/50 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-red-200 dark:hover:border-red-500/30 transition-all group cursor-pointer"
                >
                  <Info className="w-5 h-5 text-red-500 mb-1 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{recipe.ingredients.length}</span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">Ingredients</span>
                </button>
                
                <button 
                  onClick={() => setAdditionalMaterialsModal({ isOpen: true, recipe })}
                  className="flex flex-col items-center justify-center p-3 bg-slate-50 dark:bg-slate-900/50 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-200 dark:hover:border-blue-500/30 transition-all group cursor-pointer"
                >
                  <Package className="w-5 h-5 text-blue-500 mb-1 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{recipe.additionalMaterials?.length || 0}</span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">Materials</span>
                </button>
              </div>

              <div className="mb-6">
                <button 
                  onClick={() => setProcessModal({ isOpen: true, recipe })}
                  className="w-full inline-flex items-center justify-center space-x-2 px-3 py-2.5 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 rounded-xl text-sm font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30 transition-colors cursor-pointer"
                >
                  <ClipboardList className="w-4 h-4" />
                  <span>View Process</span>
                </button>
              </div>
              
              <div className="mt-auto pt-4 flex items-center">
                <button 
                  onClick={() => setCostingModal({ isOpen: true, recipe })}
                  className="w-full py-2.5 px-4 bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/30 rounded-xl font-medium flex items-center justify-center space-x-2 transition-colors group"
                >
                  <span>View Costing</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          </div>
        ))}
        {recipes.length === 0 && (
          <div className="col-span-full text-center py-12 text-slate-500">
            No recipes found. Create one to see dynamic costing.
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 p-6 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-700 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">{editingId ? 'Edit Recipe' : 'Create New Recipe'}</h3>
              <button onClick={handleCloseModal} className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">Recipe Name / Product</label>
                  <input 
                    required 
                    type="text" 
                    placeholder="e.g. Kaju Katli"
                    value={formData.name} 
                    onChange={e => setFormData({...formData, name: e.target.value})} 
                    className="w-full p-3 bg-transparent border border-slate-300 dark:border-slate-600 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">Expected Yield (Units/Kg)</label>
                  <input 
                    required 
                    type="number" 
                    min="0.01"
                    step="0.01"
                    value={formData.expectedYield || ''} 
                    onChange={e => setFormData({...formData, expectedYield: Number(e.target.value)})} 
                    className="w-full p-3 bg-transparent border border-slate-300 dark:border-slate-600 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all" 
                  />
                </div>
              </div>
              
              <div className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-5">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white"> List of Ingredients</h4>
                  <button 
                    type="button" 
                    onClick={() => setFormData({...formData, ingredients: [...formData.ingredients, { materialId: '', quantity: 0 }]})} 
                    className="text-sm text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 px-4 py-2 rounded-xl flex items-center transition-colors font-medium"
                  >
                    <Plus className="w-4 h-4 mr-2" /> Add Ingredient
                  </button>
                </div>
                
                <div className="space-y-3">
                  {formData.ingredients.length > 0 && (
                    <div className="flex space-x-4 px-1">
                      <div className="flex-1 text-sm font-medium text-slate-500 dark:text-slate-400">Material</div>
                      <div className="w-24 text-sm font-medium text-slate-500 dark:text-slate-400">Qty</div>
                      <div className="w-8"></div>
                    </div>
                  )}
                  {formData.ingredients.map((ing, idx) => (
                    <div key={idx} className="flex space-x-4 items-center">
                      <select 
                        required 
                        value={ing.materialId} 
                        onChange={e => {
                          const newIngs = [...formData.ingredients];
                          newIngs[idx].materialId = e.target.value;
                          setFormData({...formData, ingredients: newIngs});
                        }} 
                        className="flex-1 p-3 bg-transparent border border-slate-300 dark:border-slate-600 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all appearance-none"
                      >
                        <option value="" className="dark:bg-slate-800">Select Material</option>
                        {[...materials].sort((a, b) => a.name.localeCompare(b.name)).map(m => <option key={m.id} value={m.id} className="dark:bg-slate-800">{m.name} ({m.unit})</option>)}
                      </select>
                      <input 
                        required 
                        type="number" 
                        min="0" 
                        step="0.01" 
                        value={ing.quantity || ''} 
                        onChange={e => {
                          const newIngs = [...formData.ingredients];
                          newIngs[idx].quantity = Number(e.target.value);
                          setFormData({...formData, ingredients: newIngs});
                        }} 
                        className="w-24 p-3 bg-transparent border border-slate-300 dark:border-slate-600 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all" 
                      />
                      <button 
                        type="button" 
                        onClick={() => {
                          const newIngs = formData.ingredients.filter((_, i) => i !== idx);
                          setFormData({...formData, ingredients: newIngs});
                        }} 
                        className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
                  {formData.ingredients.length === 0 && (
                    <div className="text-center py-6 text-slate-500 text-sm">
                      No ingredients added yet. Click "Add Ingredient" to start.
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-5">
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="text-lg font-bold text-slate-900 dark:text-white flex items-center">
                      <Package className="w-5 h-5 mr-2 text-blue-500" />
                      Additional Materials
                    </h4>
                    <button 
                      type="button" 
                      onClick={() => setFormData({...formData, additionalMaterials: [...formData.additionalMaterials, '']})} 
                      className="p-1.5 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-3">
                    {formData.additionalMaterials.map((item, idx) => (
                      <div key={idx} className="flex space-x-2">
                        <input 
                          type="text" 
                          placeholder="e.g. Stove, Crockery"
                          value={item} 
                          onChange={e => {
                            const newItems = [...formData.additionalMaterials];
                            newItems[idx] = e.target.value;
                            setFormData({...formData, additionalMaterials: newItems});
                          }} 
                          className="flex-1 p-2.5 bg-transparent border border-slate-300 dark:border-slate-600 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all" 
                        />
                        <button 
                          type="button" 
                          onClick={() => {
                            const newItems = formData.additionalMaterials.filter((_, i) => i !== idx);
                            setFormData({...formData, additionalMaterials: newItems});
                          }} 
                          className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                        >
                          <Trash className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    {formData.additionalMaterials.length === 0 && (
                      <p className="text-center py-4 text-slate-500 text-xs italic">No additional materials added.</p>
                    )}
                  </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-5">
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="text-lg font-bold text-slate-900 dark:text-white flex items-center">
                      <ClipboardList className="w-5 h-5 mr-2 text-emerald-500" />
                      Preparation Steps
                    </h4>
                    <button 
                      type="button" 
                      onClick={() => setFormData({...formData, steps: [...formData.steps, '']})} 
                      className="p-1.5 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-3">
                    {formData.steps.map((step, idx) => (
                      <div key={idx} className="flex space-x-2 items-start group">
                        <div className="flex flex-col space-y-1 mt-1">
                          <button 
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              const newSteps = [...formData.steps];
                              [newSteps[idx], newSteps[idx - 1]] = [newSteps[idx - 1], newSteps[idx]];
                              setFormData({...formData, steps: newSteps});
                            }}
                            className="p-0.5 text-slate-400 hover:text-emerald-500 disabled:opacity-0 transition-colors"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </button>
                          <span className="text-[10px] font-bold text-slate-400 text-center">#{idx + 1}</span>
                          <button 
                            type="button"
                            disabled={idx === formData.steps.length - 1}
                            onClick={() => {
                              const newSteps = [...formData.steps];
                              [newSteps[idx], newSteps[idx + 1]] = [newSteps[idx + 1], newSteps[idx]];
                              setFormData({...formData, steps: newSteps});
                            }}
                            className="p-0.5 text-slate-400 hover:text-emerald-500 disabled:opacity-0 transition-colors"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                        </div>
                        <textarea 
                          placeholder={`Step ${idx + 1} details...`}
                          value={step} 
                          onChange={e => {
                            const newSteps = [...formData.steps];
                            newSteps[idx] = e.target.value;
                            setFormData({...formData, steps: newSteps});
                          }} 
                          rows={2}
                          className="flex-1 p-2.5 bg-transparent border border-slate-300 dark:border-slate-600 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all text-sm" 
                        />
                        <button 
                          type="button" 
                          onClick={() => {
                            const newSteps = formData.steps.filter((_, i) => i !== idx);
                            setFormData({...formData, steps: newSteps});
                          }} 
                          className="p-2 text-slate-400 hover:text-red-500 transition-colors mt-1 opacity-0 group-hover:opacity-100"
                        >
                          <Trash className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    {formData.steps.length === 0 && (
                      <p className="text-center py-4 text-slate-500 text-xs italic">No steps defined yet.</p>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end space-x-4 mt-8">
                <button 
                  type="button" 
                  onClick={handleCloseModal} 
                  className="px-6 py-2.5 bg-slate-700 text-white hover:bg-slate-800 dark:bg-slate-600 dark:hover:bg-slate-500 rounded-xl transition-colors font-medium"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-colors font-medium shadow-lg shadow-red-500/20"
                >
                  {editingId ? 'Update Recipe' : 'Save Recipe'}
                </button>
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
        title="Delete Recipe"
        message="Are you sure you want to delete this recipe? This action cannot be undone."
        onConfirm={confirmDelete}
        onCancel={() => setDeleteModal({ isOpen: false, id: '' })}
      />

      {costingModal.isOpen && costingModal.recipe && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-[#1c1917] text-slate-900 dark:text-slate-100 p-6 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center space-x-3">
                <ChefHat className="w-6 h-6 text-red-500" />
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{costingModal.recipe.name} Costing</h3>
              </div>
              <button onClick={() => setCostingModal({ isOpen: false, recipe: null })} className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors p-2 border border-slate-200 dark:border-slate-700 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="bg-slate-50 dark:bg-[#292524] p-5 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Total Yield</div>
                <div className="text-2xl font-bold">{costingModal.recipe.expectedYield} units</div>
              </div>
              <div className="bg-slate-50 dark:bg-[#292524] p-5 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Total Cost</div>
                <div className="text-2xl font-bold text-red-600 dark:text-red-500">₹{calculateCost(costingModal.recipe.ingredients).toFixed(2)}</div>
              </div>
              <div className="bg-red-500 p-5 rounded-xl text-white shadow-lg shadow-red-500/20">
                <div className="text-xs font-semibold text-red-100 uppercase tracking-wider mb-2">Cost Per Unit</div>
                <div className="text-2xl font-bold">₹{(calculateCost(costingModal.recipe.ingredients) / costingModal.recipe.expectedYield).toFixed(2)}</div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="pb-3 font-medium">Ingredient</th>
                    <th className="pb-3 font-medium text-center">Required</th>
                    <th className="pb-3 font-medium text-center">Current Rate</th>
                    <th className="pb-3 font-medium text-right">Line Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/50">
                  {costingModal.recipe.ingredients.map((ing: any, idx: number) => {
                    const material = materials.find(m => m.id === ing.materialId);
                    const lineCost = (material?.defaultPricePerUnit || 0) * ing.quantity;
                    return (
                      <tr key={idx}>
                        <td className="py-4 font-medium">{material?.name || 'Unknown'}</td>
                        <td className="py-4 text-center">{ing.quantity} {material?.unit}</td>
                        <td className="py-4 text-center text-slate-500">₹{material?.defaultPricePerUnit || 0}</td>
                        <td className="py-4 text-right font-medium">₹{lineCost.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {ingredientsModal.isOpen && ingredientsModal.recipe && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 p-6 rounded-2xl w-full max-w-sm max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-700 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Ingredients</h3>
              <button onClick={() => setIngredientsModal({ isOpen: false, recipe: null })} className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <ul className="space-y-2 mb-6">
              {[...ingredientsModal.recipe.ingredients]
                .sort((a, b) => {
                  const matA = materials.find(m => m.id === a.materialId)?.name || '';
                  const matB = materials.find(m => m.id === b.materialId)?.name || '';
                  return matA.localeCompare(matB);
                })
                .map((ing: any, idx: number) => {
                  const material = materials.find(m => m.id === ing.materialId);
                  return (
                    <li key={idx} className="flex items-center space-x-2 text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-lg border border-slate-100 dark:border-slate-800">
                      <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
                      <span className="font-medium">{material?.name || 'Unknown'}</span>
                    </li>
                  );
                })}
            </ul>

            <button 
              onClick={() => setIngredientsModal({ isOpen: false, recipe: null })}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl transition-colors font-medium"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {additionalMaterialsModal.isOpen && additionalMaterialsModal.recipe && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 p-6 rounded-2xl w-full max-w-sm max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-700 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center">
                <Package className="w-5 h-5 mr-2 text-blue-500" />
                Additional Materials
              </h3>
              <button onClick={() => setAdditionalMaterialsModal({ isOpen: false, recipe: null })} className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <ul className="space-y-2 mb-6">
              {[...(additionalMaterialsModal.recipe.additionalMaterials || [])]
                .sort((a, b) => a.localeCompare(b))
                .map((item: string, idx: number) => (
                  <li key={idx} className="flex items-center space-x-2 text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-lg border border-slate-100 dark:border-slate-800">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                    <span className="font-medium">{item}</span>
                  </li>
                ))}
              {(!additionalMaterialsModal.recipe.additionalMaterials || additionalMaterialsModal.recipe.additionalMaterials.length === 0) && (
                <li className="text-center py-4 text-slate-500 italic text-sm">No additional materials listed.</li>
              )}
            </ul>

            <button 
              onClick={() => setAdditionalMaterialsModal({ isOpen: false, recipe: null })}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl transition-colors font-medium"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {processModal.isOpen && processModal.recipe && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 p-6 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-700 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center">
                <ClipboardList className="w-6 h-6 mr-2 text-emerald-500" />
                Preparation Process
              </h3>
              <div className="flex items-center space-x-2">
                <button 
                  onClick={() => copyToClipboard(processModal.recipe)} 
                  className="text-slate-500 hover:text-emerald-600 transition-colors p-2 border border-slate-200 dark:border-slate-700 rounded-full" 
                  title="Copy to Clipboard"
                >
                  {copySuccess ? <Check className="w-5 h-5 text-emerald-500" /> : <Copy className="w-5 h-5" />}
                </button>
                
                <div className="relative">
                  <button 
                    onClick={() => setIsDownloadMenuOpen(!isDownloadMenuOpen)} 
                    className="text-slate-500 hover:text-blue-600 transition-colors p-2 border border-slate-200 dark:border-slate-700 rounded-full" 
                    title="Download Options"
                  >
                    <Download className="w-5 h-5" />
                  </button>
                  
                  {isDownloadMenuOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-2 z-[60]">
                      <button 
                        onClick={() => {
                          downloadAsTXT(processModal.recipe);
                          setIsDownloadMenuOpen(false);
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center space-x-2"
                      >
                        <FileText className="w-4 h-4 text-blue-500" />
                        <span>Download as TXT</span>
                      </button>
                      <button 
                        onClick={() => {
                          downloadAsPDF(processModal.recipe);
                          setIsDownloadMenuOpen(false);
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center space-x-2"
                      >
                        <Download className="w-4 h-4 text-red-500" />
                        <span>Download as PDF</span>
                      </button>
                    </div>
                  )}
                </div>

                <button 
                  onClick={() => {
                    setProcessModal({ isOpen: false, recipe: null });
                    setIsDownloadMenuOpen(false);
                  }} 
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors p-2 border border-slate-200 dark:border-slate-700 rounded-full"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            <div className="space-y-6 mb-8">
              <div className="flex items-center space-x-2 text-slate-500 dark:text-slate-400 text-sm border-b border-slate-100 dark:border-slate-700 pb-2">
                <ChefHat className="w-4 h-4" />
                <span>Recipe: <span className="font-semibold text-slate-900 dark:text-white">{processModal.recipe.name}</span></span>
              </div>

              <div className="space-y-4">
                {(processModal.recipe.steps || []).map((step: string, idx: number) => (
                  <div key={idx} className="flex space-x-4 group">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-sm border border-emerald-200 dark:border-emerald-500/30">
                      {idx + 1}
                    </div>
                    <div className="flex-1 pt-1">
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {step}
                      </p>
                    </div>
                  </div>
                ))}
                {(!processModal.recipe.steps || processModal.recipe.steps.length === 0) && (
                  <div className="text-center py-12 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                    <ClipboardList className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                    <p className="text-slate-500 italic">No preparation steps defined for this recipe.</p>
                  </div>
                )}
              </div>
            </div>

            <button 
              onClick={() => setProcessModal({ isOpen: false, recipe: null })}
              className="w-full py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl transition-colors font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Bulk Calculator Modal */}
      {bulkCalculatorModal.isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-[#1c1917] text-slate-900 dark:text-slate-100 p-6 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center space-x-3">
                <Calculator className="w-6 h-6 text-red-500" />
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Bulk Calculator</h3>
              </div>
              <div className="flex items-center space-x-2">
                <button onClick={() => window.print()} className="text-slate-500 hover:text-red-600 transition-colors p-2 border border-slate-200 dark:border-slate-700 rounded-full" title="Print Calculation">
                  <Download className="w-5 h-5" />
                </button>
                <button onClick={() => setBulkCalculatorModal({ isOpen: false, recipeId: '', desiredYield: 0 })} className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors p-2 border border-slate-200 dark:border-slate-700 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div>
                <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">Select Recipe</label>
                <select 
                  value={bulkCalculatorModal.recipeId} 
                  onChange={e => {
                    const recipe = recipes.find(r => r.id === e.target.value);
                    setBulkCalculatorModal({
                      ...bulkCalculatorModal,
                      recipeId: e.target.value,
                      desiredYield: recipe?.expectedYield || 0
                    });
                  }}
                  className="w-full p-3 bg-transparent border border-slate-300 dark:border-slate-600 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all appearance-none"
                >
                  <option value="" className="dark:bg-slate-800">Choose a recipe...</option>
                  {recipes.map(r => <option key={r.id} value={r.id} className="dark:bg-slate-800">{r.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">Desired Total Yield (Units/Kg)</label>
                <div className="relative">
                  <input 
                    type="number" 
                    min="0.01"
                    step="0.01"
                    value={bulkCalculatorModal.desiredYield || ''} 
                    onChange={e => setBulkCalculatorModal({...bulkCalculatorModal, desiredYield: Number(e.target.value)})} 
                    className="w-full p-3 bg-transparent border border-slate-300 dark:border-slate-600 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all" 
                  />
                  <Scale className="absolute right-3 top-3.5 w-5 h-5 text-slate-400" />
                </div>
              </div>
            </div>

            {bulkCalculatorModal.recipeId && bulkCalculatorModal.desiredYield > 0 ? (
              <div className="space-y-6">
                <div className="bg-red-500 p-5 rounded-xl text-white shadow-lg shadow-red-500/20 flex justify-between items-center">
                  <div>
                    <div className="text-xs font-semibold text-red-100 uppercase tracking-wider mb-1">Calculating for</div>
                    <div className="text-xl font-bold">{recipes.find(r => r.id === bulkCalculatorModal.recipeId)?.name}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-semibold text-red-100 uppercase tracking-wider mb-1">Target Yield</div>
                    <div className="text-xl font-bold">{bulkCalculatorModal.desiredYield} Units/Kg</div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="pb-3 font-medium">Ingredient</th>
                        <th className="pb-3 font-medium text-center">Original Qty</th>
                        <th className="pb-3 font-medium text-right">Required Qty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800/50">
                      {recipes.find(r => r.id === bulkCalculatorModal.recipeId)?.ingredients.map((ing: any, idx: number) => {
                        const recipe = recipes.find(r => r.id === bulkCalculatorModal.recipeId);
                        const material = materials.find(m => m.id === ing.materialId);
                        const requiredQty = (ing.quantity / recipe.expectedYield) * bulkCalculatorModal.desiredYield;
                        return (
                          <tr key={idx}>
                            <td className="py-4 font-medium">{material?.name || 'Unknown'}</td>
                            <td className="py-4 text-center text-slate-500">{ing.quantity} {material?.unit}</td>
                            <td className="py-4 text-right font-bold text-red-600 dark:text-red-500">
                              {requiredQty.toFixed(3)} {material?.unit}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 bg-slate-50 dark:bg-[#292524] rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
                <Calculator className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                <p className="text-slate-500 dark:text-slate-400">Select a recipe and enter desired yield to see required ingredients.</p>
              </div>
            )}

            <div className="mt-8 flex justify-end">
              <button 
                onClick={() => setBulkCalculatorModal({ isOpen: false, recipeId: '', desiredYield: 0 })}
                className="px-6 py-2.5 bg-slate-700 text-white hover:bg-slate-800 dark:bg-slate-600 dark:hover:bg-slate-500 rounded-xl transition-colors font-medium"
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
