/**
 * Menu Management — Premium redesign
 * Layout: sticky dark header · stat cards · category sidebar · item grid/list
 * Features: inline toggle · duplicate · bulk actions · slide-over form
 */
import { useState, useRef, useEffect } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import type { ApiCategory, ApiMenuItem } from '../../api';
import {
  FaPlus, FaEdit, FaTrash, FaCheck, FaTimes, FaSync, FaImage,
  FaCopy, FaList, FaTh, FaCheckSquare, FaFire,
  FaUtensils, FaBoxOpen, FaLayerGroup, FaSearch, FaExternalLinkAlt, FaStar, FaQrcode, FaDownload,
} from 'react-icons/fa';

// ── tiny helpers ──────────────────────────────────────────────────────────────
const inputCls =
  'w-full border border-gray-200 bg-white rounded-xl px-4 py-2.5 text-sm ' +
  'focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">{label}</label>
      {children}
    </div>
  );
}

// ── Slide-over shell ──────────────────────────────────────────────────────────
function SlideOver({ open, title, onClose, children }: {
  open: boolean; title: string; onClose: () => void; children: React.ReactNode;
}) {
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative ml-auto w-full max-w-xl h-full bg-white shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-7 py-5 border-b border-gray-100 bg-white sticky top-0 z-10">
          <h3 className="font-primary text-xl text-gray-900">{title}</h3>
          <button onClick={onClose} className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 transition-colors">
            <FaTimes />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

// ── Category Form ─────────────────────────────────────────────────────────────
function CategoryForm({ initial, onSave, onCancel }: {
  initial?: Partial<ApiCategory>;
  onSave: (d: Partial<ApiCategory>) => void;
  onCancel: () => void;
}) {
  const [name, setName]   = useState(initial?.name ?? '');
  const [desc, setDesc]   = useState(initial?.description ?? '');
  const [icon, setIcon]   = useState(initial?.icon ?? '');
  const [order, setOrder] = useState(initial?.order ?? 0);

  const QUICK_ICONS = ['🍳','🥗','🍖','🍰','☕','🥤','🍷','🍣','🌮','🍜'];

  return (
    <div className="p-7 space-y-6">
      <div className="grid grid-cols-2 gap-5">
        <Field label="Category Name *">
          <input value={name} onChange={e => setName(e.target.value)} className={inputCls} placeholder="e.g. Breakfast" />
        </Field>
        <Field label="Icon / Emoji">
          <input value={icon} onChange={e => setIcon(e.target.value)} className={inputCls} placeholder="☕" />
        </Field>
      </div>
      <div className="flex gap-2 flex-wrap">
        {QUICK_ICONS.map(ic => (
          <button key={ic} type="button" onClick={() => setIcon(ic)}
            className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center border-2 transition-all
              ${icon === ic ? 'border-accent bg-accent/10' : 'border-gray-100 hover:border-accent/40'}`}>
            {ic}
          </button>
        ))}
      </div>
      <Field label="Description">
        <input value={desc} onChange={e => setDesc(e.target.value)} className={inputCls} placeholder="Short description…" />
      </Field>
      <Field label="Display Order">
        <input type="number" value={order} min={0} onChange={e => setOrder(Number(e.target.value))} className={`${inputCls} w-28`} />
      </Field>
      <div className="flex gap-3 pt-2">
        <button onClick={() => onSave({ name, description: desc, icon, order })} disabled={!name.trim()}
          className="flex-1 flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs py-3 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-40">
          <FaCheck /> Save Category
        </button>
        <button onClick={onCancel}
          className="px-5 py-3 rounded-xl border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] hover:border-gray-400 transition-colors">
          Cancel
        </button>
      </div>
    </div>
  );
}

// ── Menu Item Form ────────────────────────────────────────────────────────────
function MenuItemForm({ initial, categories, onSave, onCancel }: {
  initial?: Partial<ApiMenuItem>; categories: ApiCategory[];
  onSave: (fd: FormData) => void; onCancel: () => void;
}) {
  const [name,      setName]      = useState(initial?.name ?? '');
  const [cat,       setCat]       = useState(initial?.category ?? (categories[0]?.id ?? 0));
  const [desc,      setDesc]      = useState(initial?.description ?? '');
  const [price,     setPrice]     = useState(initial?.price ?? '');
  const [status,    setStatus]    = useState<'available'|'out_of_stock'>(initial?.status ?? 'available');
  const [feat,      setFeat]      = useState(initial?.is_featured ?? false);
  const [calories,  setCalories]  = useState(initial?.calories != null ? String(initial.calories) : '');
  const [prepTime,  setPrepTime]  = useState(initial?.prep_time != null ? String(initial.prep_time) : '');
  const [spice,     setSpice]     = useState<ApiMenuItem['spice_level']>(initial?.spice_level ?? '');
  const [sortOrder, setSortOrder] = useState(initial?.sort_order != null ? String(initial.sort_order) : '0');
  const [activeTab, setActiveTab] = useState<'basic'|'details'>('basic');

  // Dietary tags
  const ALL_DIETARY = ['vegetarian','vegan','halal','gluten_free','dairy_free','nut_free'] as const;
  const [dietary, setDietary] = useState<Set<string>>(
    new Set((initial?.dietary_tags_list ?? []))
  );
  const toggleDietary = (t: string) =>
    setDietary(p => { const n = new Set(p); n.has(t) ? n.delete(t) : n.add(t); return n; });

  // Allergens
  const ALL_ALLERGENS = ['gluten','dairy','eggs','nuts','shellfish','soy','sesame','mustard'] as const;
  const [allergens, setAllergens] = useState<Set<string>>(
    new Set((initial?.allergens_list ?? []))
  );
  const toggleAllergen = (a: string) =>
    setAllergens(p => { const n = new Set(p); n.has(a) ? n.delete(a) : n.add(a); return n; });

  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string|null>(initial?.image_url ?? null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setPreview(URL.createObjectURL(f));
  };

  const submit = () => {
    const fd = new FormData();
    fd.append('name', name);
    fd.append('category', String(cat));
    fd.append('description', desc);
    fd.append('price', String(price));
    fd.append('status', status);
    fd.append('is_featured', String(feat));
    fd.append('sort_order', sortOrder);
    if (calories) fd.append('calories', calories);
    if (prepTime) fd.append('prep_time', prepTime);
    fd.append('spice_level', spice);
    fd.append('dietary_tags', Array.from(dietary).join(','));
    fd.append('allergens', Array.from(allergens).join(','));
    if (fileRef.current?.files?.[0]) fd.append('image', fileRef.current.files[0]);
    onSave(fd);
  };

  const SPICE_OPTIONS: { value: ApiMenuItem['spice_level']; label: string; color: string }[] = [
    { value: '',       label: 'None',       color: 'border-gray-200 text-gray-400' },
    { value: 'mild',   label: '🌶 Mild',    color: 'border-green-300 text-green-600'  },
    { value: 'medium', label: '🌶🌶 Med',  color: 'border-yellow-300 text-yellow-600' },
    { value: 'hot',    label: '🌶🌶🌶 Hot',color: 'border-orange-300 text-orange-600' },
    { value: 'extra',  label: '🔥 Extra',   color: 'border-red-400 text-red-600'      },
  ];

  const DIETARY_ICONS: Record<string, string> = {
    vegetarian: '🌿', vegan: '🥦', halal: '☪️',
    gluten_free: '🌾', dairy_free: '🥛', nut_free: '🥜',
  };
  const ALLERGEN_ICONS: Record<string, string> = {
    gluten: '🌾', dairy: '🧀', eggs: '🥚', nuts: '🥜',
    shellfish: '🦐', soy: '🫘', sesame: '🌰', mustard: '🟡',
  };

  return (
    <div className="flex flex-col h-full">
      {/* Image upload */}
      <div onClick={() => fileRef.current?.click()}
        className="relative w-full h-44 bg-gray-100 cursor-pointer group overflow-hidden shrink-0">
        {preview
          ? <><img src={preview} alt="preview" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <FaImage className="text-white text-2xl" />
                <span className="text-white text-sm font-tertiary uppercase tracking-[2px]">Change Photo</span>
              </div></>
          : <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-gray-300">
              <FaImage className="text-5xl" />
              <span className="text-xs font-tertiary uppercase tracking-[3px]">Click to upload photo</span>
            </div>}
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 px-7 pt-5 pb-0 shrink-0">
        {(['basic','details'] as const).map(t => (
          <button key={t} type="button" onClick={() => setActiveTab(t)}
            className={`flex-1 py-2 text-[10px] font-tertiary uppercase tracking-[2px] rounded-xl border-2 transition-all
              ${activeTab === t ? 'bg-accent text-white border-accent' : 'border-gray-200 text-gray-400 hover:border-accent/40'}`}>
            {t === 'basic' ? '📋 Basic Info' : '🔬 Details & Tags'}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-7 space-y-5">

        {/* ── BASIC TAB ── */}
        {activeTab === 'basic' && <>
          <Field label="Item Name *">
            <input value={name} onChange={e => setName(e.target.value)} className={inputCls} placeholder="e.g. Doro Wat" />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Category *">
              <select value={cat} onChange={e => setCat(Number(e.target.value))} className={inputCls}>
                {categories.map(c => <option key={c.id} value={c.id}>{c.icon ? `${c.icon} ` : ''}{c.name}</option>)}
              </select>
            </Field>
            <Field label="Price (USD) *">
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-semibold">$</span>
                <input type="number" step="0.01" min="0" value={price} onChange={e => setPrice(e.target.value)}
                  className={`${inputCls} pl-7`} placeholder="0.00" />
              </div>
            </Field>
          </div>

          <Field label="Description">
            <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={3}
              className={`${inputCls} resize-none`} placeholder="Short description of the dish…" />
          </Field>

          {/* Status */}
          <Field label="Availability">
            <div className="flex gap-3">
              {(['available','out_of_stock'] as const).map(s => (
                <button key={s} type="button" onClick={() => setStatus(s)}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-tertiary uppercase tracking-[2px] border-2 transition-all
                    ${status === s
                      ? s === 'available' ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-red-500 border-red-500 text-white'
                      : 'border-gray-200 text-gray-400 hover:border-gray-300'}`}>
                  {s === 'available' ? '✅ Available' : '❌ Out of Stock'}
                </button>
              ))}
            </div>
          </Field>

          {/* Featured */}
          <div className={`flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all
            ${feat ? 'bg-orange-50 border-orange-200' : 'bg-gray-50 border-gray-100'}`}
            onClick={() => setFeat(f => !f)}>
            <div className={`relative w-12 h-6 rounded-full transition-colors shrink-0 ${feat ? 'bg-orange-400' : 'bg-gray-300'}`}>
              <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ${feat ? 'left-7' : 'left-1'}`} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-gray-800">🔥 Featured Item</p>
              <p className="text-xs text-gray-400 mt-0.5">Highlighted on the digital menu</p>
            </div>
            {feat && <span className="text-[10px] font-tertiary uppercase tracking-[1px] text-orange-600 bg-orange-100 px-2 py-1 rounded-full">Active</span>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Sort Order">
              <input type="number" min={0} value={sortOrder} onChange={e => setSortOrder(e.target.value)} className={inputCls} placeholder="0" />
            </Field>
          </div>
        </>}

        {/* ── DETAILS TAB ── */}
        {activeTab === 'details' && <>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Calories (kcal)">
              <input type="number" min={0} value={calories} onChange={e => setCalories(e.target.value)}
                className={inputCls} placeholder="e.g. 450" />
            </Field>
            <Field label="Prep Time (mins)">
              <input type="number" min={0} value={prepTime} onChange={e => setPrepTime(e.target.value)}
                className={inputCls} placeholder="e.g. 20" />
            </Field>
          </div>

          {/* Spice level */}
          <Field label="Spice Level">
            <div className="flex gap-2 flex-wrap">
              {SPICE_OPTIONS.map(({ value, label, color }) => (
                <button key={value} type="button" onClick={() => setSpice(value)}
                  className={`flex-1 min-w-[4rem] py-2 rounded-xl text-xs font-tertiary uppercase tracking-[1px] border-2 transition-all
                    ${spice === value ? `${color} bg-current/10 font-bold scale-105 shadow` : `${color} opacity-60 hover:opacity-100`}
                    ${spice === value ? 'opacity-100' : ''}`}
                  style={spice === value ? { borderWidth: '2px' } : {}}>
                  {label}
                </button>
              ))}
            </div>
          </Field>

          {/* Dietary tags */}
          <Field label="Dietary Tags">
            <div className="flex flex-wrap gap-2">
              {ALL_DIETARY.map(tag => (
                <button key={tag} type="button" onClick={() => toggleDietary(tag)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-tertiary uppercase tracking-[1px] border-2 transition-all
                    ${dietary.has(tag) ? 'bg-green-500 border-green-500 text-white' : 'border-gray-200 text-gray-500 hover:border-green-300'}`}>
                  <span>{DIETARY_ICONS[tag]}</span>
                  {tag.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </Field>

          {/* Allergens */}
          <Field label="Contains Allergens">
            <div className="flex flex-wrap gap-2">
              {ALL_ALLERGENS.map(a => (
                <button key={a} type="button" onClick={() => toggleAllergen(a)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-tertiary uppercase tracking-[1px] border-2 transition-all
                    ${allergens.has(a) ? 'bg-red-500 border-red-500 text-white' : 'border-gray-200 text-gray-500 hover:border-red-300'}`}>
                  <span>{ALLERGEN_ICONS[a]}</span>
                  {a}
                </button>
              ))}
            </div>
            {allergens.size > 0 && (
              <p className="text-[10px] text-red-500 mt-2 font-tertiary uppercase tracking-[1px]">
                ⚠ Contains: {Array.from(allergens).join(', ')}
              </p>
            )}
          </Field>
        </>}

        <div className="flex gap-3 pt-2">
          <button onClick={submit} disabled={!name.trim() || !price}
            className="flex-1 flex items-center justify-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs py-3.5 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-40">
            <FaCheck /> {initial?.name ? 'Update Item' : 'Add to Menu'}
          </button>
          <button onClick={onCancel}
            className="px-5 rounded-xl border border-gray-200 text-gray-500 text-xs font-tertiary uppercase tracking-[2px] hover:border-gray-400 transition-colors">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Menu Item Detail Drawer ───────────────────────────────────────────────────
function ItemDetailView({ item, onClose, onEdit, onDupe, onDelete, onToggle, onToggleFeatured }: {
  item: ApiMenuItem;
  onClose: () => void;
  onEdit: () => void;
  onDupe: () => void;
  onDelete: () => void;
  onToggle: () => void;
  onToggleFeatured: () => void;
}) {
  const avail = item.status === 'available';
  return (
    <div className="flex flex-col h-full">
      {/* Hero Image */}
      <div className="relative h-60 bg-gray-100 shrink-0 overflow-hidden">
        {item.image_url
          ? <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
          : <div className="w-full h-full flex items-center justify-center flex-col gap-2 text-gray-300 bg-gradient-to-br from-gray-50 to-gray-100">
              <FaImage className="text-5xl" />
              <span className="text-xs font-medium uppercase tracking-wider">No Photo</span>
            </div>}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
        <div className="absolute top-4 left-4 flex items-center gap-2">
          <span className={`px-3 py-1 rounded-full text-[11px] font-semibold shadow-sm ${
            avail ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'
          }`}>
            {avail ? 'Available' : 'Sold Out'}
          </span>
          {item.is_featured && (
            <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-orange-500 text-white shadow-sm flex items-center gap-1">
              <FaStar className="text-[9px]" /> Featured
            </span>
          )}
        </div>
        <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
          <div>
            <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-amber-300 mb-1">
              {item.category_name}
            </span>
            <h2 className="font-primary text-2xl text-white leading-tight">{item.name}</h2>
          </div>
          <span className="bg-white text-gray-900 font-bold text-lg px-4 py-1.5 rounded-full shadow-lg shrink-0">
            ${item.price}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Description */}
        <div>
          <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Description</p>
          <p className="text-sm text-gray-600 leading-relaxed">
            {item.description?.trim() ? item.description : 'No description provided for this dish.'}
          </p>
        </div>

        {/* Key Specs Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-gray-50 rounded-2xl p-3.5 border border-gray-100">
            <p className="text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-400">Price</p>
            <p className="text-base font-bold text-gray-900 mt-1">${item.price}</p>
          </div>
          <div className="bg-gray-50 rounded-2xl p-3.5 border border-gray-100">
            <p className="text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-400">Prep Time</p>
            <p className="text-base font-bold text-gray-900 mt-1">{item.prep_time ? `${item.prep_time} min` : '—'}</p>
          </div>
          <div className="bg-gray-50 rounded-2xl p-3.5 border border-gray-100">
            <p className="text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-400">Calories</p>
            <p className="text-base font-bold text-gray-900 mt-1">{item.calories ? `${item.calories} kcal` : '—'}</p>
          </div>
          <div className="bg-gray-50 rounded-2xl p-3.5 border border-gray-100">
            <p className="text-[10px] font-tertiary uppercase tracking-[1.5px] text-gray-400">Spice Level</p>
            <p className="text-base font-bold text-gray-900 mt-1 capitalize">{item.spice_level || 'None'}</p>
          </div>
        </div>

        {/* Dietary Tags */}
        <div>
          <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Dietary Tags</p>
          {item.dietary_tags_list && item.dietary_tags_list.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {item.dietary_tags_list.map(t => (
                <span key={t} className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-xl">
                  {t === 'vegetarian' ? '🌿' : t === 'vegan' ? '🥦' : t === 'halal' ? '☪️' : t === 'gluten_free' ? '🌾' : t === 'dairy_free' ? '🥛' : '🥜'}{' '}
                  {t.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-400">No dietary tags set.</p>
          )}
        </div>

        {/* Allergens */}
        <div>
          <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Allergens</p>
          {item.allergens_list && item.allergens_list.length > 0 ? (
            <div className="bg-red-50 border border-red-100 rounded-2xl p-3.5 flex flex-wrap gap-2">
              {item.allergens_list.map(a => (
                <span key={a} className="text-xs font-semibold text-red-600 bg-white px-2.5 py-1 rounded-lg border border-red-100">
                  ⚠ {a}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-400">No allergens listed.</p>
          )}
        </div>

        {/* Quick Toggles */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button type="button" onClick={onToggle}
            className={`py-3 px-4 rounded-xl border text-xs font-semibold transition-all ${
              avail ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'
            }`}>
            {avail ? '✅ Available (Click to Pause)' : '❌ Sold Out (Click to Enable)'}
          </button>
          <button type="button" onClick={onToggleFeatured}
            className={`py-3 px-4 rounded-xl border text-xs font-semibold transition-all ${
              item.is_featured ? 'border-orange-200 bg-orange-50 text-orange-600 hover:bg-orange-100' : 'border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100'
            }`}>
            {item.is_featured ? '⭐ Featured (Click to Remove)' : '☆ Mark as Featured'}
          </button>
        </div>

        {/* Integrated Dish QR Code Card */}
        {(() => {
          const dishUrl = `${window.location.origin}/restaurant/display?item=${item.id}`;
          const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(dishUrl)}&margin=6`;
          return (
            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-200/80 flex items-center gap-4">
              <img src={qrImg} alt={`QR for ${item.name}`} className="w-20 h-20 rounded-xl bg-white p-1 border border-gray-200 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 flex items-center gap-1.5">
                  <FaQrcode className="text-accent" /> Dish QR Code
                </p>
                <p className="text-xs text-gray-600 mt-1">Scan to open <strong>{item.name}</strong> directly on the guest display menu.</p>
                <div className="flex flex-wrap gap-2 mt-2.5">
                  <button type="button" onClick={() => navigator.clipboard?.writeText(dishUrl)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-[11px] font-medium text-gray-700 hover:border-accent hover:text-accent transition-colors">
                    <FaCopy className="text-[10px]" /> Copy Link
                  </button>
                  <a href={qrImg} download={`dish-${item.id}-qr.png`} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-[11px] font-medium text-gray-700 hover:border-accent hover:text-accent transition-colors">
                    <FaDownload className="text-[10px]" /> QR Image
                  </a>
                  <a href={dishUrl} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-[11px] font-medium text-gray-700 hover:border-accent hover:text-accent transition-colors">
                    <FaExternalLinkAlt className="text-[10px]" /> Preview
                  </a>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Footer Actions */}
      <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/70 flex items-center gap-2.5 shrink-0">
        <button onClick={onEdit}
          className="flex-1 flex items-center justify-center gap-2 bg-accent text-white text-xs font-tertiary uppercase tracking-[2px] py-3 rounded-xl hover:bg-accent-hover transition-colors shadow-sm">
          <FaEdit /> Edit Dish
        </button>
        <button onClick={onDupe}
          className="px-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-600 hover:text-blue-600 hover:border-blue-200 text-xs font-semibold flex items-center gap-1.5 transition-colors">
          <FaCopy /> Copy
        </button>
        <button onClick={() => { onDelete(); onClose(); }}
          className="px-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-600 hover:text-red-600 hover:border-red-200 text-xs font-semibold flex items-center gap-1.5 transition-colors">
          <FaTrash />
        </button>
      </div>
    </div>
  );
}

// ── Category Sidebar Item ─────────────────────────────────────────────────────
function CatSideItem({ cat, active, onClick, onEdit, onDelete }: {
  cat: ApiCategory | null; active: boolean;
  onClick: () => void; onEdit?: () => void; onDelete?: () => void;
}) {
  return (
    <div className={`group flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl cursor-pointer transition-all
      ${active ? 'bg-gray-900 text-white shadow-sm' : 'hover:bg-gray-100/80 text-gray-600'}`}
      onClick={onClick}>
      <span className="text-base shrink-0">{cat ? (cat.icon || '🍽️') : '🍽️'}</span>
      <div className="flex-1 min-w-0">
        <p className={`text-xs font-semibold truncate ${active ? 'text-white' : 'text-gray-800'}`}>
          {cat ? cat.name : 'All Items'}
        </p>
      </div>
      {cat && (
        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
          active ? 'bg-white/15 text-white' : 'bg-gray-100 text-gray-500 group-hover:hidden'
        }`}>
          {cat.item_count}
        </span>
      )}
      {cat && !active && (
        <div className="hidden group-hover:flex gap-1 shrink-0">
          <button onClick={e => { e.stopPropagation(); onEdit?.(); }}
            className="w-6 h-6 rounded-lg flex items-center justify-center text-gray-400 hover:text-accent hover:bg-white transition-colors">
            <FaEdit className="text-[10px]" />
          </button>
          <button onClick={e => { e.stopPropagation(); if (confirm('Delete category?')) onDelete?.(); }}
            className="w-6 h-6 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-white transition-colors">
            <FaTrash className="text-[10px]" />
          </button>
        </div>
      )}
    </div>
  );
}

// ── Menu Item Card (Grid) ─────────────────────────────────────────────────────
function ItemCard({ item, selected, onSelect, onOpen, onEdit, onDelete, onToggle, onToggleFeatured, onDupe }: {
  item: ApiMenuItem; selected: boolean;
  onSelect: () => void; onOpen: () => void; onEdit: () => void; onDelete: () => void;
  onToggle: () => void; onToggleFeatured: () => void; onDupe: () => void;
}) {
  const avail = item.status === 'available';
  return (
    <div onClick={onOpen} className={`group relative bg-white rounded-2xl overflow-hidden border transition-all duration-300 flex flex-col cursor-pointer
      ${selected ? 'border-accent ring-2 ring-accent/20 shadow-md' : 'border-gray-200/70 shadow-sm hover:shadow-xl hover:-translate-y-0.5'}`}>

      {/* Checkbox */}
      <button onClick={e => { e.stopPropagation(); onSelect(); }}
        className={`absolute top-3 left-3 z-20 w-6 h-6 rounded-lg flex items-center justify-center shadow-sm transition-all
          ${selected ? 'bg-accent text-white opacity-100' : 'bg-white/90 backdrop-blur-sm text-gray-400 opacity-0 group-hover:opacity-100'}`}>
        <FaCheckSquare className="text-[11px]" />
      </button>

      {/* Image area */}
      <div className="relative h-36 bg-gray-100 overflow-hidden shrink-0">
        {item.image_url
          ? <img src={item.image_url} alt={item.name} className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${!avail ? 'grayscale opacity-75' : ''}`} />
          : <div className="w-full h-full flex items-center justify-center flex-col gap-2 text-gray-300 bg-gradient-to-br from-gray-50 to-gray-100">
              <FaImage className="text-4xl" /><span className="text-[10px] font-medium uppercase tracking-wider">No Photo</span>
            </div>}

        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />

        {/* Featured star */}
        <button
          type="button"
          onClick={e => { e.stopPropagation(); onToggleFeatured(); }}
          title={item.is_featured ? 'Remove from Featured' : 'Mark as Featured'}
          className={`absolute top-3 right-3 flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-full shadow-sm backdrop-blur-sm transition-all ${
            item.is_featured
              ? 'bg-orange-500 text-white'
              : 'bg-black/45 text-white/85 hover:bg-orange-500 hover:text-white opacity-0 group-hover:opacity-100'
          }`}
        >
          <FaStar className="text-[9px]" /> {item.is_featured ? 'Featured' : 'Feature'}
        </button>

        {/* Floating Price Pill */}
        <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-md text-gray-900 font-bold text-sm px-3 py-1 rounded-full shadow-md">
          ${item.price}
        </div>
      </div>

      {/* Card body */}
      <div className="p-3.5 flex flex-col gap-1.5 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h4 className="font-semibold text-gray-900 text-[15px] leading-snug line-clamp-1">{item.name}</h4>
          <span className="text-[10px] font-semibold text-accent bg-accent/10 px-2 py-0.5 rounded-full shrink-0">
            {item.category_name}
          </span>
        </div>

        {item.description && <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">{item.description}</p>}

        {/* Detail micro-badges */}
        {(item.spice_level || item.calories || item.prep_time) && (
          <div className="flex gap-1.5 flex-wrap pt-0.5">
            {item.spice_level && (
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-600">
                {item.spice_level === 'mild' ? '🌶 Mild' : item.spice_level === 'medium' ? '🌶🌶 Med' : item.spice_level === 'hot' ? '🌶🌶🌶 Hot' : '🔥 Extra'}
              </span>
            )}
            {item.calories && (
              <span className="text-[10px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">🔥 {item.calories} kcal</span>
            )}
            {item.prep_time && (
              <span className="text-[10px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">⏱ {item.prep_time} min</span>
            )}
          </div>
        )}

        {/* Dietary tags */}
        {item.dietary_tags_list && item.dietary_tags_list.length > 0 && (
          <div className="flex gap-1 flex-wrap">
            {item.dietary_tags_list.slice(0, 3).map(t => (
              <span key={t} className="text-[9px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full">
                {t === 'vegetarian' ? '🌿' : t === 'vegan' ? '🥦' : t === 'halal' ? '☪️' : t === 'gluten_free' ? '🌾' : t === 'dairy_free' ? '🥛' : '🥜'}
                {' '}{t.replace(/_/g, ' ')}
              </span>
            ))}
            {item.dietary_tags_list.length > 3 && (
              <span className="text-[9px] font-medium text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">+{item.dietary_tags_list.length - 3}</span>
            )}
          </div>
        )}

        {/* Allergen warning */}
        {item.allergens_list && item.allergens_list.length > 0 && (
          <p className="text-[10px] text-red-500 font-medium">
            ⚠ {item.allergens_list.join(', ')}
          </p>
        )}

        {/* Modern Footer: Toggle Switch + Quick Actions */}
        <div className="mt-auto pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
          <button type="button" onClick={e => { e.stopPropagation(); onToggle(); }} className="inline-flex items-center gap-2 group/sw">
            <span className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${avail ? 'bg-emerald-500 justify-end' : 'bg-gray-300 justify-start'}`}>
              <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
            </span>
            <span className={`text-[11px] font-semibold ${avail ? 'text-emerald-700' : 'text-gray-400'}`}>
              {avail ? 'Available' : 'Sold Out'}
            </span>
          </button>

          <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
            <button onClick={onDupe} title="Duplicate" className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors">
              <FaCopy className="text-xs" />
            </button>
            <button onClick={onEdit} title="Edit" className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-accent hover:bg-accent/10 transition-colors">
              <FaEdit className="text-xs" />
            </button>
            <button onClick={onDelete} title="Delete" className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors">
              <FaTrash className="text-xs" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Menu Item Row (List) ──────────────────────────────────────────────────────
function ItemRow({ item, selected, onSelect, onOpen, onEdit, onDelete, onToggle, onToggleFeatured, onDupe }: {
  item: ApiMenuItem; selected: boolean;
  onSelect: () => void; onOpen: () => void; onEdit: () => void; onDelete: () => void;
  onToggle: () => void; onToggleFeatured: () => void; onDupe: () => void;
}) {
  const avail = item.status === 'available';
  return (
    <div onClick={onOpen} className={`flex items-center gap-3 px-4 py-2 bg-white rounded-xl border transition-all hover:shadow-sm cursor-pointer
      ${selected ? 'border-accent ring-1 ring-accent/20' : 'border-gray-200/70 hover:border-gray-300'}`}>
      <button onClick={e => { e.stopPropagation(); onSelect(); }}
        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-all
          ${selected ? 'bg-accent border-accent text-white' : 'border-gray-300 hover:border-accent'}`}>
        {selected && <FaCheck className="text-[8px]" />}
      </button>
      <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-100 shrink-0">
        {item.image_url
          ? <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
          : <div className="w-full h-full flex items-center justify-center text-gray-300"><FaImage className="text-xs" /></div>}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-semibold text-xs text-gray-900 truncate">{item.name}</p>
          <span className="text-[9px] font-medium text-accent bg-accent/10 px-1.5 py-0.5 rounded-full shrink-0">{item.category_name}</span>
          {item.is_featured && <span className="text-[9px] font-medium bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded-full shrink-0">★ Featured</span>}
        </div>
        <div className="flex items-center gap-1.5 mt-0.5 overflow-hidden">
          {item.prep_time && <span className="text-[9px] text-gray-400 shrink-0">⏱ {item.prep_time}m</span>}
          {item.calories && <span className="text-[9px] text-gray-400 shrink-0">🔥 {item.calories} kcal</span>}
          {item.description && <p className="text-[11px] text-gray-400 truncate">{item.description}</p>}
        </div>
      </div>
      <span className="text-accent font-bold text-base shrink-0">${item.price}</span>
      <button onClick={e => { e.stopPropagation(); onToggle(); }}
        className={`flex items-center gap-1.5 text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-2 rounded-xl border-2 shrink-0 transition-all
          ${avail ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${avail ? 'bg-emerald-500' : 'bg-red-400'}`} />
        {avail ? 'Available' : 'Out of Stock'}
      </button>
      <div className="flex gap-1 shrink-0" onClick={e => e.stopPropagation()}>
        <button onClick={onToggleFeatured} title={item.is_featured ? 'Unfeature' : 'Feature'} className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${item.is_featured ? 'text-orange-500 bg-orange-50' : 'text-gray-300 hover:text-orange-500 hover:bg-orange-50'}`}><FaStar className="text-xs" /></button>
        <button onClick={onDupe} title="Duplicate" className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-colors"><FaCopy className="text-xs" /></button>
        <button onClick={onEdit} title="Edit" className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-accent hover:bg-accent/10 transition-colors"><FaEdit className="text-xs" /></button>
        <button onClick={onDelete} title="Delete" className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"><FaTrash className="text-xs" /></button>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function MenuManagement() {
  const { categories, menuItems, loading,
    loadCategories, loadMenuItems,
    saveCategory, removeCategory,
    saveMenuItem, removeMenuItem } = useRestaurant();

  const [catFilter,     setCatFilter]     = useState<number | ''>('');
  const [statusFilter,  setStatus]        = useState('');
  const [dietaryFilter, setDietaryFilter] = useState('');
  const [featuredOnly,  setFeaturedOnly]  = useState(false);
  const [sortBy,        setSortBy]        = useState<'default'|'name'|'price_asc'|'price_desc'>('default');
  const [search,        setSearch]        = useState('');
  const [viewMode,      setViewMode]      = useState<'grid'|'list'>('grid');
  const [selected,      setSelected]      = useState<Set<number>>(new Set());
  const [catPanel,      setCatPanel]      = useState(false);
  const [itemPanel,     setItemPanel]     = useState(false);
  const [editCat,       setEditCat]       = useState<ApiCategory|null>(null);
  const [editItem,      setEditItem]      = useState<ApiMenuItem|null>(null);
  const [detailItemId,  setDetailItemId]  = useState<number|null>(null);
  const detailItem = detailItemId != null ? menuItems.find(m => m.id === detailItemId) ?? null : null;

  useEffect(() => { loadCategories(); loadMenuItems(); }, []); // eslint-disable-line

  const filtered = menuItems
    .filter(i => {
      if (catFilter !== '' && i.category !== catFilter) return false;
      if (statusFilter && i.status !== statusFilter) return false;
      if (featuredOnly && !i.is_featured) return false;
      if (dietaryFilter && !(i.dietary_tags_list ?? []).includes(dietaryFilter)) return false;
      if (search && !i.name.toLowerCase().includes(search.toLowerCase()) &&
          !(i.description ?? '').toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'price_asc') return parseFloat(a.price) - parseFloat(b.price);
      if (sortBy === 'price_desc') return parseFloat(b.price) - parseFloat(a.price);
      return (a.sort_order ?? 0) - (b.sort_order ?? 0);
    });

  const toggleSelect = (id: number) => setSelected(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const selectAll    = () => setSelected(selected.size === filtered.length ? new Set() : new Set(filtered.map(i => i.id)));

  const doToggle = async (id: number, cur: ApiMenuItem['status']) => {
    const fd = new FormData(); fd.append('status', cur === 'available' ? 'out_of_stock' : 'available');
    await saveMenuItem(fd, id);
  };
  const doToggleFeatured = async (item: ApiMenuItem) => {
    const fd = new FormData(); fd.append('is_featured', String(!item.is_featured));
    await saveMenuItem(fd, item.id);
  };
  const doDupe = async (item: ApiMenuItem) => {
    const fd = new FormData();
    fd.append('name', `${item.name} (copy)`); fd.append('category', String(item.category));
    fd.append('description', item.description ?? ''); fd.append('price', String(item.price));
    fd.append('status', 'available'); fd.append('is_featured', 'false');
    await saveMenuItem(fd);
  };
  const bulkDelete = async () => {
    if (!confirm(`Delete ${selected.size} item(s)?`)) return;
    for (const id of selected) await removeMenuItem(id);
    setSelected(new Set());
  };
  const bulkStatus = async (s: ApiMenuItem['status']) => {
    for (const id of selected) { const fd = new FormData(); fd.append('status', s); await saveMenuItem(fd, id); }
    setSelected(new Set());
  };
  const saveCat  = async (d: Partial<ApiCategory>) => { await saveCategory(d, editCat?.id); setCatPanel(false); setEditCat(null); };
  const saveItem = async (fd: FormData) => { await saveMenuItem(fd, editItem?.id); setItemPanel(false); setEditItem(null); };

  const total    = menuItems.length;
  const availCnt = menuItems.filter(i => i.status === 'available').length;
  const oosCnt   = menuItems.filter(i => i.status === 'out_of_stock').length;
  const featCnt  = menuItems.filter(i => i.is_featured).length;

  return (
    <div className="flex flex-col space-y-4">

      {/* ── Unified Compact Header ── */}
      <div className="px-5 py-3 bg-white rounded-2xl border border-gray-200/80 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-primary text-2xl text-gray-900 leading-none">Menu Management</h1>

          {/* Inline segmented filter pills */}
          <div className="inline-flex flex-wrap items-center gap-1 bg-gray-100/90 p-1 rounded-xl">
            {[
              { label: 'All',          value: total,    dot: 'bg-gray-500',    active: statusFilter === '' && !featuredOnly, onClick: () => { setStatus(''); setFeaturedOnly(false); } },
              { label: 'Available',    value: availCnt, dot: 'bg-emerald-500', active: statusFilter === 'available',          onClick: () => { setStatus(statusFilter === 'available' ? '' : 'available'); setFeaturedOnly(false); } },
              { label: 'Out of Stock', value: oosCnt,   dot: 'bg-red-500',     active: statusFilter === 'out_of_stock',       onClick: () => { setStatus(statusFilter === 'out_of_stock' ? '' : 'out_of_stock'); setFeaturedOnly(false); } },
              { label: 'Featured',     value: featCnt,  dot: 'bg-orange-500',  active: featuredOnly,                          onClick: () => { setFeaturedOnly(v => !v); setStatus(''); } },
            ].map(({ label, value, dot, active, onClick }) => (
              <button key={label} type="button" onClick={onClick}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  active
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-800'
                }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                <span>{label}</span>
                <span className={`text-[11px] font-semibold px-1.5 py-0.2 rounded-md ${
                  active ? 'bg-gray-100 text-gray-900' : 'text-gray-400'
                }`}>{value}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a href="/restaurant/display" target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-1.5 border border-gray-200 text-gray-600 hover:border-accent hover:text-accent text-xs font-medium px-3 py-2 rounded-xl transition-colors">
            <FaExternalLinkAlt className="text-[10px]" /> Display Menu
          </a>
          <button onClick={() => { loadCategories(); loadMenuItems(); }} disabled={loading} title="Refresh"
            className="w-9 h-9 inline-flex items-center justify-center border border-gray-200 text-gray-500 hover:border-gray-300 hover:text-gray-800 rounded-xl transition-colors">
            <FaSync className={`text-xs ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button onClick={() => { setEditItem(null); setItemPanel(true); }}
            className="inline-flex items-center gap-1.5 bg-accent text-white font-semibold text-xs px-4 py-2 hover:bg-accent-hover transition-colors rounded-xl shadow-sm">
            <FaPlus className="text-[10px]" /> Add Item
          </button>
        </div>
      </div>

      {/* ── Body: sidebar + content ── */}
      <div className="flex flex-1 rounded-2xl border border-gray-200/80 bg-white shadow-sm overflow-hidden">

        {/* Category Sidebar */}
        <div className="w-56 xl:w-60 shrink-0 bg-white border-r border-gray-100 flex flex-col hidden lg:flex">
          <div className="px-4 pt-4 pb-2.5">
            <p className="text-[10px] font-tertiary uppercase tracking-[3px] text-gray-400">Categories</p>
          </div>
          <div className="px-3 space-y-1 flex-1 overflow-y-auto admin-scroll max-h-[65vh]">
            <CatSideItem cat={null} active={catFilter === ''} onClick={() => setCatFilter('')} />
            {categories.map(c => (
              <CatSideItem key={c.id} cat={c} active={catFilter === c.id}
                onClick={() => setCatFilter(catFilter === c.id ? '' : c.id)}
                onEdit={() => { setEditCat(c); setCatPanel(true); }}
                onDelete={() => removeCategory(c.id)} />
            ))}
          </div>
          <div className="p-3 border-t border-gray-100">
            <button onClick={() => { setEditCat(null); setCatPanel(true); }}
              className="w-full flex items-center justify-center gap-2 text-xs font-tertiary uppercase tracking-[2px] text-accent border-2 border-accent/30 hover:border-accent hover:bg-accent/5 py-2.5 rounded-xl transition-all">
              <FaPlus className="text-[10px]" /> Add Category
            </button>
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 flex flex-col min-w-0 bg-gray-50/50">

          {/* Toolbar */}
          <div className="shrink-0 px-5 py-3 bg-white border-b border-gray-100">
            <div className="flex items-center gap-3 flex-wrap">
              {/* Search */}
              <div className="relative flex-1 min-w-[180px]">
                <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300 text-xs" />
                <input value={search} onChange={e => setSearch(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-accent bg-white"
                  placeholder="Search menu items…" />
              </div>
              {/* Status filter */}
              <select value={statusFilter} onChange={e => setStatus(e.target.value)}
                className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent bg-white text-gray-600 shrink-0">
                <option value="">All Status</option>
                <option value="available">✅ Available</option>
                <option value="out_of_stock">❌ Out of Stock</option>
              </select>
              {/* Dietary filter */}
              <select value={dietaryFilter} onChange={e => setDietaryFilter(e.target.value)}
                className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent bg-white text-gray-600 shrink-0">
                <option value="">All Dietary</option>
                <option value="vegetarian">🌿 Vegetarian</option>
                <option value="vegan">🥦 Vegan</option>
                <option value="halal">☪️ Halal</option>
                <option value="gluten_free">🌾 Gluten-Free</option>
                <option value="dairy_free">🥛 Dairy-Free</option>
                <option value="nut_free">🥜 Nut-Free</option>
              </select>
              {/* Sort */}
              <select value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)}
                className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent bg-white text-gray-600 shrink-0">
                <option value="default">Sort: Default</option>
                <option value="name">Sort: Name (A–Z)</option>
                <option value="price_asc">Price: Low → High</option>
                <option value="price_desc">Price: High → Low</option>
              </select>
              {/* Mobile category chips */}
              <div className="flex gap-2 lg:hidden overflow-x-auto pb-0.5">
                <button onClick={() => setCatFilter('')}
                  className={`px-3 py-1.5 rounded-full text-xs font-tertiary uppercase tracking-[1px] border shrink-0 transition-all
                    ${catFilter === '' ? 'bg-accent text-white border-accent' : 'border-gray-200 text-gray-500'}`}>All</button>
                {categories.map(c => (
                  <button key={c.id} onClick={() => setCatFilter(catFilter === c.id ? '' : c.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-tertiary uppercase tracking-[1px] border shrink-0 transition-all
                      ${catFilter === c.id ? 'bg-accent text-white border-accent' : 'border-gray-200 text-gray-500'}`}>
                    {c.icon} {c.name}
                  </button>
                ))}
              </div>
              {/* View toggle */}
              <div className="flex gap-0.5 bg-gray-100 p-1 rounded-xl shrink-0 ml-auto">
                <button onClick={() => setViewMode('grid')}
                  className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-white shadow text-accent' : 'text-gray-400 hover:text-gray-600'}`}>
                  <FaTh className="text-sm" />
                </button>
                <button onClick={() => setViewMode('list')}
                  className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white shadow text-accent' : 'text-gray-400 hover:text-gray-600'}`}>
                  <FaList className="text-sm" />
                </button>
              </div>
            </div>
          </div>

          {/* Bulk actions bar — slides in when items selected */}
          {selected.size > 0 && (
            <div className="shrink-0 px-5 py-2.5 bg-accent/5 border-b border-accent/20 flex items-center gap-3 flex-wrap">
              <span className="text-xs font-tertiary uppercase tracking-[2px] text-accent">{selected.size} selected</span>
              <button onClick={() => bulkStatus('available')}
                className="text-xs font-tertiary uppercase tracking-[1px] px-3 py-1.5 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded-lg transition-colors">
                ✅ Set Available
              </button>
              <button onClick={() => bulkStatus('out_of_stock')}
                className="text-xs font-tertiary uppercase tracking-[1px] px-3 py-1.5 bg-red-100 text-red-600 hover:bg-red-200 rounded-lg transition-colors">
                ❌ Out of Stock
              </button>
              <button onClick={bulkDelete}
                className="text-xs font-tertiary uppercase tracking-[1px] px-3 py-1.5 bg-red-500 text-white hover:bg-red-600 rounded-lg transition-colors">
                <FaTrash className="inline mr-1 text-[9px]" /> Delete
              </button>
              <button onClick={() => setSelected(new Set())}
                className="ml-auto text-xs text-gray-400 hover:text-gray-700 font-tertiary uppercase tracking-[1px]">
                Clear
              </button>
            </div>
          )}

          {/* Items area */}
          <div className="flex-1 p-5">

            {/* Select-all row */}
            {filtered.length > 0 && (
              <div className="flex items-center gap-2 mb-4">
                <button onClick={selectAll}
                  className={`flex items-center gap-1.5 text-xs font-tertiary uppercase tracking-[1px] transition-colors
                    ${selected.size === filtered.length ? 'text-accent' : 'text-gray-400 hover:text-gray-700'}`}>
                  <FaCheckSquare />
                  {selected.size === filtered.length ? 'Deselect All' : 'Select All'}
                </button>
                <span className="text-gray-300 text-xs ml-2">{filtered.length} item{filtered.length !== 1 ? 's' : ''}</span>
              </div>
            )}

            {/* Empty state */}
            {filtered.length === 0 && (
              <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
                <span className="text-6xl">🍽️</span>
                <h3 className="font-primary text-xl text-gray-700">No items found</h3>
                <p className="text-gray-400 text-sm max-w-xs">
                  {search ? `No results for "${search}". Try a different search.` : 'Add your first menu item to get started.'}
                </p>
                {!search && (
                  <button onClick={() => { setEditItem(null); setItemPanel(true); }}
                    className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-6 py-3 rounded-xl hover:bg-accent-hover transition-colors mt-2">
                    <FaPlus /> Add First Item
                  </button>
                )}
              </div>
            )}

            {/* Grid view */}
            {filtered.length > 0 && viewMode === 'grid' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filtered.map(item => (
                  <ItemCard key={item.id} item={item} selected={selected.has(item.id)}
                    onSelect={() => toggleSelect(item.id)}
                    onOpen={() => setDetailItemId(item.id)}
                    onEdit={() => { setEditItem(item); setItemPanel(true); }}
                    onDelete={() => removeMenuItem(item.id)}
                    onToggle={() => doToggle(item.id, item.status)}
                    onToggleFeatured={() => doToggleFeatured(item)}
                    onDupe={() => doDupe(item)} />
                ))}
              </div>
            )}

            {/* List view */}
            {filtered.length > 0 && viewMode === 'list' && (
              <div className="space-y-1.5">
                {filtered.map(item => (
                  <ItemRow key={item.id} item={item} selected={selected.has(item.id)}
                    onSelect={() => toggleSelect(item.id)}
                    onOpen={() => setDetailItemId(item.id)}
                    onEdit={() => { setEditItem(item); setItemPanel(true); }}
                    onDelete={() => removeMenuItem(item.id)}
                    onToggle={() => doToggle(item.id, item.status)}
                    onToggleFeatured={() => doToggleFeatured(item)}
                    onDupe={() => doDupe(item)} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Slide-overs ── */}
      <SlideOver open={catPanel} title={editCat ? `Edit: ${editCat.name}` : 'New Category'}
        onClose={() => { setCatPanel(false); setEditCat(null); }}>
        <CategoryForm initial={editCat ?? undefined} onSave={saveCat}
          onCancel={() => { setCatPanel(false); setEditCat(null); }} />
      </SlideOver>

      <SlideOver open={itemPanel} title={editItem ? `Edit: ${editItem.name}` : 'New Menu Item'}
        onClose={() => { setItemPanel(false); setEditItem(null); }}>
        <MenuItemForm initial={editItem ?? undefined} categories={categories}
          onSave={saveItem} onCancel={() => { setItemPanel(false); setEditItem(null); }} />
      </SlideOver>

      <SlideOver open={!!detailItem} title={detailItem ? detailItem.name : 'Dish Details'}
        onClose={() => setDetailItemId(null)}>
        {detailItem && (
          <ItemDetailView
            item={detailItem}
            onClose={() => setDetailItemId(null)}
            onEdit={() => { setDetailItemId(null); setEditItem(detailItem); setItemPanel(true); }}
            onDupe={() => doDupe(detailItem)}
            onDelete={() => removeMenuItem(detailItem.id)}
            onToggle={() => doToggle(detailItem.id, detailItem.status)}
            onToggleFeatured={() => doToggleFeatured(detailItem)}
          />
        )}
      </SlideOver>
    </div>
  );
}
