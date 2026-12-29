/**
 * AdminEmployeeAttributes — Admin-side configuration to add custom employee
 * attributes/fields after deployment, without modifying the codebase.
 *
 * Attributes are stored in localStorage (and synced to backend when available).
 * Each attribute has: name, label, type, required, options (for select), section.
 */
import { useState, useEffect } from 'react';
import {
  FaPlus, FaEdit, FaTrash, FaSave, FaTimes, FaToggleOn, FaToggleOff,
  FaCheckCircle, FaExclamationTriangle, FaList, FaHashtag, FaAlignLeft,
  FaCalendarAlt, FaToggleOff as FaBool, FaLayerGroup, FaSync, FaInfoCircle,
} from 'react-icons/fa';

// ── Types ──────────────────────────────────────────────────────────────────────
export interface CustomAttribute {
  id: string;
  name: string;         // snake_case key, e.g. "passport_number"
  label: string;        // Display label, e.g. "Passport Number"
  type: 'text' | 'number' | 'date' | 'select' | 'boolean' | 'textarea';
  section: 'personal' | 'contact' | 'employment' | 'payroll' | 'banking' | 'other';
  required: boolean;
  options: string[];    // For select type
  placeholder: string;
  isActive: boolean;
  createdAt: string;
  description: string;
}

const STORAGE_KEY = 'hr_custom_attributes';
const SECTION_LABELS: Record<CustomAttribute['section'], string> = {
  personal:   'Personal Info',
  contact:    'Contact',
  employment: 'Employment',
  payroll:    'Payroll',
  banking:    'Banking',
  other:      'Other',
};
const TYPE_ICONS: Record<CustomAttribute['type'], React.ElementType> = {
  text:     FaAlignLeft,
  number:   FaHashtag,
  date:     FaCalendarAlt,
  select:   FaList,
  boolean:  FaBool,
  textarea: FaAlignLeft,
};
const TYPE_COLORS: Record<CustomAttribute['type'], string> = {
  text:     'bg-blue-100 text-blue-700',
  number:   'bg-purple-100 text-purple-700',
  date:     'bg-orange-100 text-orange-700',
  select:   'bg-green-100 text-green-700',
  boolean:  'bg-pink-100 text-pink-700',
  textarea: 'bg-indigo-100 text-indigo-700',
};

function loadAttrs(): CustomAttribute[] {
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    return s ? JSON.parse(s) : [];
  } catch { return []; }
}
function saveAttrs(attrs: CustomAttribute[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(attrs));
}

const EMPTY_FORM: Omit<CustomAttribute, 'id' | 'createdAt'> = {
  name: '', label: '', type: 'text', section: 'other',
  required: false, options: [], placeholder: '', isActive: true, description: '',
};

const iCls = 'w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition-all bg-white';
const eCls = 'w-full border-2 border-red-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none bg-red-50';


function FR({ label, children, error }: { label: string; children: React.ReactNode; error?: string }) {
  return (
    <div>
      <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">{label}</label>
      {children}
      {error && <p className="text-xs text-red-600 mt-1 flex items-center gap-1"><FaExclamationTriangle className="text-[9px]" />{error}</p>}
    </div>
  );
}

export default function AdminEmployeeAttributes() {
  const [attrs,   setAttrs]   = useState<CustomAttribute[]>(loadAttrs);
  const [showForm,setShowForm]= useState(false);
  const [editId,  setEditId]  = useState<string|null>(null);
  const [form,    setForm]    = useState(EMPTY_FORM);
  const [errors,  setErrors]  = useState<Record<string,string>>({});
  const [optInput,setOptInput]= useState('');
  const [saved,   setSaved]   = useState(false);
  const [filter,  setFilter]  = useState<'all'|CustomAttribute['section']>('all');

  useEffect(() => { saveAttrs(attrs); }, [attrs]);

  const set = (k: string, v: unknown) => {
    setForm(p => ({ ...p, [k]: v }));
    setErrors(p => ({ ...p, [k]: '' }));
  };

  const validate = () => {
    const e: Record<string,string> = {};
    if (!form.name.trim()) e.name = 'Field name required';
    if (!/^[a-z_][a-z0-9_]*$/.test(form.name.trim())) e.name = 'Use snake_case: letters, numbers, underscores only';
    if (!form.label.trim()) e.label = 'Display label required';
    if (form.type === 'select' && form.options.length === 0) e.options = 'Add at least one option for select type';
    // Check duplicate name (exclude current edit)
    const dup = attrs.find(a => a.name === form.name.trim() && a.id !== editId);
    if (dup) e.name = 'An attribute with this name already exists';
    return e;
  };

  const handleSave = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    if (editId) {
      setAttrs(prev => prev.map(a => a.id === editId ? { ...a, ...form, name: form.name.trim(), label: form.label.trim() } : a));
    } else {
      const newAttr: CustomAttribute = {
        ...form, name: form.name.trim(), label: form.label.trim(),
        id: `attr_${Date.now()}`, createdAt: new Date().toISOString(),
      };
      setAttrs(prev => [...prev, newAttr]);
    }
    setSaved(true); setTimeout(() => setSaved(false), 2000);
    setShowForm(false); setEditId(null); setForm(EMPTY_FORM); setErrors({}); setOptInput('');
  };

  const openEdit = (a: CustomAttribute) => {
    setForm({ name:a.name, label:a.label, type:a.type, section:a.section,
              required:a.required, options:a.options, placeholder:a.placeholder,
              isActive:a.isActive, description:a.description });
    setEditId(a.id); setErrors({}); setOptInput(''); setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (!confirm('Delete this attribute? This will remove it from all employee forms.')) return;
    setAttrs(prev => prev.filter(a => a.id !== id));
  };

  const toggleActive = (id: string) =>
    setAttrs(prev => prev.map(a => a.id === id ? { ...a, isActive: !a.isActive } : a));

  const addOption = () => {
    const o = optInput.trim();
    if (!o || form.options.includes(o)) return;
    set('options', [...form.options, o]); setOptInput('');
  };

  const removeOption = (o: string) => set('options', form.options.filter(x => x !== o));

  const filtered = filter === 'all' ? attrs : attrs.filter(a => a.section === filter);

  return (
    <div className="flex flex-col -m-6 lg:-m-8 min-h-full">
      {/* Header */}
      <div className="shrink-0 px-6 lg:px-8 py-5 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">Admin Configuration</p>
            <h1 className="font-primary text-3xl text-gray-900">Employee Custom Attributes</h1>
            <p className="text-sm text-gray-400 mt-1">Add new employee fields after deployment — no code changes required</p>
          </div>
          <button onClick={() => { setForm(EMPTY_FORM); setEditId(null); setErrors({}); setOptInput(''); setShowForm(true); }}
            className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent/90 transition-colors shadow-lg">
            <FaPlus /> Add Attribute
          </button>
        </div>

        {/* Stats strip */}
        <div className="flex gap-3 mt-4 flex-wrap">
          {[
            { label:'Total', value: attrs.length, color:'text-gray-800' },
            { label:'Active', value: attrs.filter(a=>a.isActive).length, color:'text-emerald-600' },
            { label:'Required', value: attrs.filter(a=>a.required).length, color:'text-red-500' },
            { label:'Select Fields', value: attrs.filter(a=>a.type==='select').length, color:'text-blue-600' },
          ].map(s => (
            <div key={s.label} className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-center">
              <p className={`font-primary text-xl ${s.color}`}>{s.value}</p>
              <p className="text-gray-400 text-[10px] font-tertiary uppercase tracking-[1px]">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 p-5 lg:p-6 bg-gray-50">
        {/* Info banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-5 py-4 mb-5 flex items-start gap-3">
          <FaInfoCircle className="text-blue-400 mt-0.5 shrink-0" />
          <div className="text-sm text-blue-800">
            <strong>How it works:</strong> Custom attributes appear in the employee registration and edit forms under the selected section.
            They are stored per-employee in the database (JSON field) and visible in employee detail views.
            Use this to add hospital details, driver's license, accommodation info, or any field specific to your hotel's needs.
          </div>
        </div>

        {/* Section filter */}
        <div className="flex flex-wrap gap-2 mb-5">
          {(['all', 'personal', 'contact', 'employment', 'payroll', 'banking', 'other'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-xl text-xs font-tertiary uppercase tracking-[1.5px] transition-colors
                ${filter===f ? 'bg-accent text-white shadow-sm' : 'bg-white border border-gray-200 text-gray-500 hover:border-accent/40'}`}>
              {f === 'all' ? 'All' : SECTION_LABELS[f]}
            </button>
          ))}
        </div>

        {/* Attribute list */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 bg-white rounded-2xl border-2 border-dashed border-gray-200">
            <FaLayerGroup className="text-accent text-4xl opacity-30" />
            <p className="text-gray-500 font-medium">No custom attributes yet</p>
            <p className="text-gray-400 text-sm">Click "Add Attribute" to create your first custom field</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full text-sm">
              <thead><tr className="bg-gray-50">
                {['Label','Field Name','Type','Section','Required','Status','Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 text-left whitespace-nowrap">{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {filtered.map(a => {
                  const Icon = TYPE_ICONS[a.type];
                  return (
                    <tr key={a.id} className={`border-t border-gray-50 hover:bg-gray-50/50 ${!a.isActive ? 'opacity-50' : ''}`}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{a.label}</p>
                        {a.description && <p className="text-xs text-gray-400 truncate max-w-[200px]">{a.description}</p>}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">{a.name}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full ${TYPE_COLORS[a.type]}`}>
                          <Icon className="text-[9px]" />{a.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">{SECTION_LABELS[a.section]}</td>
                      <td className="px-4 py-3">
                        {a.required
                          ? <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-tertiary uppercase tracking-[1px]">Yes</span>
                          : <span className="text-gray-300 text-xs">No</span>}
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => toggleActive(a.id)}
                          className={`text-xl transition-colors ${a.isActive ? 'text-emerald-500 hover:text-emerald-600' : 'text-gray-300 hover:text-gray-400'}`}>
                          {a.isActive ? <FaToggleOn /> : <FaToggleOff />}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5">
                          <button onClick={() => openEdit(a)}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-accent hover:bg-accent/10 transition-colors">
                            <FaEdit className="text-xs" />
                          </button>
                          <button onClick={() => handleDelete(a.id)}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors">
                            <FaTrash className="text-xs" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>


      {/* Add/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4" style={{background:'rgba(15,23,42,0.6)'}}>
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <h3 className="font-semibold text-lg text-gray-900">{editId ? 'Edit Attribute' : 'New Custom Attribute'}</h3>
              <button onClick={() => setShowForm(false)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors">
                <FaTimes className="text-xs" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FR label="Display Label *" error={errors.label}>
                  <input autoFocus value={form.label} onChange={e=>{set('label',e.target.value);if(!editId)set('name',e.target.value.toLowerCase().replace(/\s+/g,'_').replace(/[^a-z0-9_]/g,''));}}
                    className={errors.label?eCls:iCls} placeholder="e.g. Passport Number" />
                </FR>
                <FR label="Field Name (key) *" error={errors.name}>
                  <input value={form.name} onChange={e=>set('name',e.target.value)}
                    className={`${errors.name?eCls:iCls} font-mono text-xs`} placeholder="passport_number" />
                </FR>
              </div>
              <FR label="Description / Hint">
                <input value={form.description} onChange={e=>set('description',e.target.value)} className={iCls} placeholder="Short description shown as helper text" />
              </FR>
              <div className="grid grid-cols-2 gap-4">
                <FR label="Field Type">
                  <select value={form.type} onChange={e=>set('type',e.target.value)} className={iCls}>
                    <option value="text">Text</option>
                    <option value="number">Number</option>
                    <option value="date">Date</option>
                    <option value="select">Select (dropdown)</option>
                    <option value="boolean">Yes/No (boolean)</option>
                    <option value="textarea">Textarea</option>
                  </select>
                </FR>
                <FR label="Section">
                  <select value={form.section} onChange={e=>set('section',e.target.value)} className={iCls}>
                    {(Object.entries(SECTION_LABELS) as [CustomAttribute['section'],string][]).map(([k,v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </FR>
              </div>
              {form.type !== 'boolean' && (
                <FR label="Placeholder">
                  <input value={form.placeholder} onChange={e=>set('placeholder',e.target.value)} className={iCls} placeholder="Placeholder text shown inside the field" />
                </FR>
              )}
              {form.type === 'select' && (
                <FR label="Options *" error={errors.options}>
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input value={optInput} onChange={e=>setOptInput(e.target.value)}
                        onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addOption();}}}
                        className={iCls} placeholder="Type option, press Enter" />
                      <button type="button" onClick={addOption}
                        className="px-4 py-2.5 rounded-xl bg-accent text-white text-xs font-tertiary uppercase tracking-[1.5px] hover:bg-accent/90 shrink-0">
                        Add
                      </button>
                    </div>
                    {form.options.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {form.options.map(o => (
                          <span key={o} className="flex items-center gap-1.5 bg-accent/10 text-accent text-xs px-3 py-1 rounded-full">
                            {o}
                            <button onClick={()=>removeOption(o)} className="text-accent/60 hover:text-red-500 transition-colors"><FaTimes className="text-[9px]" /></button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </FR>
              )}
              <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-gray-800">Required Field</p>
                  <p className="text-xs text-gray-400">Cannot save employee without filling this</p>
                </div>
                <button type="button" onClick={() => set('required', !form.required)}
                  className={`relative w-12 h-6 rounded-full transition-all focus:outline-none ${form.required ? 'bg-accent' : 'bg-gray-200 hover:bg-gray-300'}`}>
                  <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${form.required ? 'translate-x-6' : ''}`} />
                </button>
              </div>
              <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-gray-800">Active</p>
                  <p className="text-xs text-gray-400">Show this field in forms</p>
                </div>
                <button type="button" onClick={() => set('isActive', !form.isActive)}
                  className={`relative w-12 h-6 rounded-full transition-all focus:outline-none ${form.isActive ? 'bg-accent' : 'bg-gray-200 hover:bg-gray-300'}`}>
                  <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${form.isActive ? 'translate-x-6' : ''}`} />
                </button>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
              <button onClick={handleSave}
                className="flex-1 flex items-center justify-center gap-2 bg-accent text-white py-3 rounded-xl text-sm font-semibold hover:bg-accent/90 transition-colors">
                <FaSave className="text-xs" /> {editId ? 'Update' : 'Create'} Attribute
              </button>
              <button onClick={() => setShowForm(false)} className="flex-1 border border-gray-200 text-gray-600 py-3 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {saved && (
        <div className="fixed bottom-6 right-6 z-[400] flex items-center gap-3 bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-xl text-sm font-medium">
          <FaCheckCircle className="text-lg" /> Attribute saved successfully
        </div>
      )}
    </div>
  );
}
