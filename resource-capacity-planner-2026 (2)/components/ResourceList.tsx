
import React, { useState, useRef } from 'react';
import { Resource } from '../types';

interface ResourceListProps {
  resources: Resource[];
  setResources: React.Dispatch<React.SetStateAction<Resource[]>>;
}

const ResourceList: React.FC<ResourceListProps> = ({ resources, setResources }) => {
  const [modalMode, setModalMode] = useState<'add' | 'edit' | null>(null);
  const [editingResource, setEditingResource] = useState<Resource | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState('');
  const [billRate, setBillRate] = useState<number>(0);
  const [avatar, setAvatar] = useState<string>('');

  const openAddModal = () => {
    setName('');
    setRole('');
    setDepartment('Engineering');
    setBillRate(0);
    setAvatar('https://ui-avatars.com/api/?name=User&background=6366f1&color=fff'); // Placeholder
    setModalMode('add');
    setEditingResource(null);
  };

  const openEditModal = (res: Resource) => {
    setEditingResource(res);
    setName(res.name);
    setRole(res.role);
    setDepartment(res.department || 'Engineering');
    setBillRate(res.billRate || 0);
    setAvatar(res.avatar);
    setModalMode('edit');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("File is too large. Please select an image under 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatar(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    if (!name) return;

    if (modalMode === 'add') {
      const newRes: Resource = {
        id: Math.random().toString(36).substr(2, 9),
        name,
        role: role || 'Developer',
        department: department || 'General',
        avatar: avatar || `https://picsum.photos/seed/${Math.random()}/100`,
        billRate: Number(billRate) || 0
      };
      setResources([...resources, newRes]);
    } else if (modalMode === 'edit' && editingResource) {
      setResources(resources.map(r => 
        r.id === editingResource.id 
          ? { ...r, name, role, department, billRate: Number(billRate) || 0, avatar } 
          : r
      ));
    }
    
    closeModal();
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingResource(null);
  };

  const removeResource = (id: string) => {
    if (confirm('Are you sure you want to remove this team member? This will delete all their planned capacity data.')) {
      setResources(resources.filter(r => r.id !== id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-800 text-lg">Team Roster</h3>
          <p className="text-sm text-slate-500">Manage profiles, headshots, and resource details.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={openAddModal}
            className="h-12 bg-indigo-600 text-white px-6 rounded-2xl text-sm font-bold flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
          >
            <i className="fa-solid fa-user-plus"></i> Add Member
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {resources.map(res => (
          <div key={res.id} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 group relative hover:border-indigo-300 transition-all overflow-hidden flex flex-col">
            <div className="absolute top-0 right-0 p-3 bg-slate-50 rounded-bl-2xl border-l border-b border-slate-100 group-hover:bg-indigo-50/50 transition-colors">
              <span className="text-[10px] font-black text-slate-400 uppercase block tracking-widest text-right">Bill Rate</span>
              <span className="text-xs font-black text-indigo-600">{res.billRate || 0} AED</span>
            </div>

            <div className="flex items-center gap-4 mb-5">
              <div className="relative shrink-0">
                <img src={res.avatar} className="w-16 h-16 rounded-2xl border-2 border-slate-50 shadow-sm object-cover" alt={res.name} />
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full"></div>
              </div>
              <div className="overflow-hidden">
                <h4 className="font-bold text-slate-800 leading-tight pr-12 truncate">{res.name}</h4>
                <p className="text-sm text-indigo-600 font-semibold truncate">{res.role}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider">{res.department}</span>
                </div>
              </div>
            </div>

            <div className="mt-auto flex items-center justify-between">
               <div className="flex gap-1 text-[10px] text-amber-400">
                <i className="fa-solid fa-star"></i>
                <i className="fa-solid fa-star"></i>
                <i className="fa-solid fa-star"></i>
                <i className="fa-solid fa-star"></i>
                <i className="fa-solid fa-star-half-stroke"></i>
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                <button 
                  onClick={() => openEditModal(res)}
                  className="p-2 text-slate-400 hover:text-indigo-600 bg-slate-50 rounded-lg transition-colors"
                  title="Edit Profile"
                >
                  <i className="fa-solid fa-pen-to-square"></i>
                </button>
                <button 
                  onClick={() => removeResource(res.id)}
                  className="p-2 text-slate-400 hover:text-red-500 bg-slate-50 rounded-lg transition-colors"
                  title="Remove Member"
                >
                  <i className="fa-solid fa-trash-can"></i>
                </button>
              </div>
            </div>
          </div>
        ))}
        {resources.length === 0 && (
          <div className="col-span-full py-20 bg-white rounded-[2.5rem] border border-slate-200 border-dashed text-center">
            <i className="fa-solid fa-users-slash text-4xl text-slate-200 mb-4"></i>
            <p className="text-slate-500 font-medium">No team members found.</p>
          </div>
        )}
      </div>

      {modalMode && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl animate-in zoom-in duration-200 overflow-y-auto max-h-[90vh]">
            <div className="text-center mb-8">
              <h3 className="text-xl font-bold text-slate-800 mb-6">
                {modalMode === 'add' ? 'Add New Team Member' : 'Edit Member Profile'}
              </h3>
              
              <div className="relative inline-block group">
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-24 h-24 rounded-full border-4 border-slate-50 shadow-md cursor-pointer overflow-hidden relative"
                >
                  <img src={avatar} className="w-full h-full object-cover" alt="Preview" />
                  <div className="absolute inset-0 bg-slate-900/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <i className="fa-solid fa-camera text-white text-xl"></i>
                  </div>
                </div>
                <button 
                   onClick={() => fileInputRef.current?.click()}
                   className="absolute bottom-0 right-0 bg-indigo-600 text-white w-8 h-8 rounded-full border-2 border-white flex items-center justify-center shadow-lg hover:bg-indigo-700"
                >
                  <i className="fa-solid fa-plus text-[10px]"></i>
                </button>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  className="hidden" 
                  accept="image/*"
                />
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-3">Upload Photo</p>
              </div>
            </div>
            
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Full Name</label>
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                  placeholder="e.g. Rahul Sharma"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Professional Role</label>
                  <input 
                    type="text" 
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    placeholder="e.g. Dev"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Bill Rate (AED/hr)</label>
                  <input 
                    type="number" 
                    value={billRate}
                    onChange={(e) => setBillRate(parseInt(e.target.value) || 0)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-indigo-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Department</label>
                <select 
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium cursor-pointer"
                >
                  <option value="Engineering">Engineering</option>
                  <option value="Design">Design</option>
                  <option value="Product">Product</option>
                  <option value="QA">QA</option>
                  <option value="Cloud">Cloud/DevOps</option>
                  <option value="PMO">PMO</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button onClick={closeModal} className="flex-1 px-4 py-3 text-slate-600 font-bold hover:bg-slate-100 rounded-xl transition-colors">Cancel</button>
                <button onClick={handleSave} disabled={!name} className="flex-1 px-4 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 disabled:opacity-50">
                  {modalMode === 'add' ? 'Create Profile' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResourceList;
