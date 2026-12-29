import { useState, useEffect, useRef, useCallback } from 'react';
import * as api from '../../api';
import type { ApiPackage } from '../../api';
import { useBooking } from '../../context/BookingContext';
import {
  FaPlus, FaEdit, FaTrash, FaSpinner, FaSave,
  FaImage, FaUpload, FaTimesCircle, FaTimes,
  FaTag, FaToggleOn, FaToggleOff, FaStar, FaLock,
} from 'react-icons/fa';

interface PackageForm {
  title:            string;
  subtitle:         string;
  description:      string;
  badge:            string;
  badge_type:       'percent' | 'exclusive' | 'free_night' | 'custom';
  original_price:   string;
  discounted_price: string;
  is_active:        boolean;
  order:            string;
}

const BLANK: PackageForm = {
  title: '', subtitle: '', description: '',
  badge: '', badge_type: 'custom',
  original_price: '', discounted_price: '',
  is_active: true, order: '0',
};

const BADGE_PRESETS = [
  { label: '20% OFF',     value: '20% OFF',     type: 'percent'    as const },
  { label: '25% OFF',     value: '25% OFF',     type: 'percent'    as const },
  { label: 'EXCLUSIVE',   value: 'EXCLUSIVE',   type: 'exclusive'  as const },
  { label: '1 NIGHT FREE',value: '1 NIGHT FREE',type: 'free_night' as const },
  { label: 'SALE',        value: 'SALE',        type: 'custom'     as const },
];

function buildPreview(file: File): string {
  return URL.createObjectURL(file);
}

export default function AdminPackages() {
  const { currentAdmin, rolePermissionsDb, rolePermsLoaded } = useBooking();

  // Admin always has full access; other roles need packages.manage permission
  const canManage = currentAdmin?.role === 'admin' ||
    (rolePermsLoaded && (rolePermissionsDb[currentAdmin?.role ?? ''] ?? []).includes('packages.manage'));

  const [packages,   setPackages]   = useState<ApiPackage[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [loadError,  setLoadError]  = useState<string | null>(null);

  const loadPackages = useCallback(() => {
    setLoading(true); setLoadError(null);
    api.fetchAdminPackages()
      .then(setPackages)
      .catch(err => {
        const e = err as { status?: number; body?: { detail?: string } | string };
        const detail = typeof e?.body === 'string' ? e.body : e?.body?.detail;
        setLoadError(detail ?? 'Network error — is the backend running?');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadPackages(); }, [loadPackages]);

  // ── Modal state ─────────────────────────────────────────────────────────────
  const [modalOpen, setModalOpen] = useState(false);
  const [editId,    setEditId]    = useState<number | null>(null);
  const [form,      setForm]      = useState<PackageForm>(BLANK);
  const [saving,    setSaving]    = useState(false);
  const [saveErr,   setSaveErr]   = useState<string | null>(null);

  const [imageFile,    setImageFile]    = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const imgRef = useRef<HTMLInputElement>(null);

  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openAdd = () => {
    setEditId(null); setForm(BLANK); setSaveErr(null);
    setImageFile(null); setImagePreview('');
    setModalOpen(true);
  };

  const openEdit = (pkg: ApiPackage) => {
    setEditId(pkg.id);
    setForm({
      title:            pkg.title,
      subtitle:         pkg.subtitle,
      description:      pkg.description,
      badge:            pkg.badge,
      badge_type:       pkg.badge_type,
      original_price:   pkg.original_price ?? '',
      discounted_price: pkg.discounted_price ?? '',
      is_active:        pkg.is_active,
      order:            String(pkg.order),
    });
    setSaveErr(null);
    setImageFile(null);
    setImagePreview(pkg.image_url || '');
    setModalOpen(true);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (imagePreview.startsWith('blob:')) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(buildPreview(file));
  };

  const handleSave = async () => {
    if (!form.title.trim()) { setSaveErr('Title is required.'); return; }
    setSaving(true); setSaveErr(null);
    try {
      const fd = new FormData();
      fd.append('title',            form.title.trim());
      fd.append('subtitle',         form.subtitle.trim());
      fd.append('description',      form.description.trim());
      fd.append('badge',            form.badge.trim());
      fd.append('badge_type',       form.badge_type);
      fd.append('original_price',   form.original_price   || '');
      fd.append('discounted_price', form.discounted_price || '');
      fd.append('is_active',        String(form.is_active));
      fd.append('order',            form.order || '0');
      if (imageFile) fd.append('image', imageFile);

      if (editId !== null) {
        await api.updateAdminPackage(editId, fd);
      } else {
        await api.createAdminPackage(fd);
      }
      loadPackages();
      setModalOpen(false);
    } catch (err: unknown) {
      const e = err as { body?: Record<string, unknown> };
      const msg = Object.values(e?.body ?? {}).flat().join(' ') || 'Save failed.';
      setSaveErr(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeleting(true);
    try {
      await api.deleteAdminPackage(id);
      loadPackages();
    } catch {
      alert('Could not delete package.');
    } finally {
      setDeleting(false); setDeleteId(null);
    }
  };

  const inp = 'w-full border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:border-accent transition-colors';
  const lbl = 'block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-500 mb-1';

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-primary text-3xl mb-1">Special Offers &amp; Packages</h2>
          <p className="text-gray-400 text-sm">{packages.length} package{packages.length !== 1 ? 's' : ''} · {packages.filter(p => p.is_active).length} active</p>
        </div>
        {canManage && (
          <button onClick={openAdd} className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl shadow-sm transition-all shrink-0">
            <FaPlus className="text-xs" /> Add Package
          </button>
        )}
      </div>

      {/* Read-only notice */}
      {!canManage && (
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl px-4 py-3 text-sm mb-6">
          <FaLock className="shrink-0 text-amber-400" />
          <span>You have <strong>view-only</strong> access to packages. Contact an administrator to enable editing.</span>
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center py-20 text-gray-400 gap-3">
          <FaSpinner className="animate-spin text-accent text-xl" />
          <span className="font-tertiary uppercase tracking-[3px] text-sm">Loading packages…</span>
        </div>
      )}
      {!loading && loadError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-5 py-4 mb-6 text-sm">
          <b>Could not load packages:</b> {loadError}
          <button onClick={loadPackages} className="ml-4 underline">Retry</button>
        </div>
      )}
      {!loading && !loadError && packages.length === 0 && (
        <div className="text-center py-20 text-gray-400">
          <FaTag className="text-4xl mx-auto mb-4 text-gray-200" />
          <p className="font-tertiary uppercase tracking-[3px] text-sm mb-2">No packages yet</p>
          <p className="text-xs">Click <b>Add Package</b> to create your first special offer.</p>
        </div>
      )}

      {/* Package cards */}
      {!loading && (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
          {packages.map(pkg => (
            <div key={pkg.id} className={`bg-white shadow-sm overflow-hidden border-t-4 ${pkg.is_active ? 'border-accent' : 'border-gray-200'}`}>
              {/* Image */}
              <div className="relative h-44 bg-[#f3f0eb]">
                {pkg.image_url ? (
                  <img
                    src={pkg.image_url}
                    alt={pkg.title}
                    className="w-full h-full object-cover"
                    onError={e => { e.currentTarget.style.display='none'; }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300">
                    <FaImage className="text-5xl" />
                  </div>
                )}
                {pkg.badge && (
                  <div className="absolute top-3 right-3 bg-accent px-3 py-1">
                    <span className="font-tertiary uppercase tracking-[2px] text-[10px] text-white font-semibold">
                      {pkg.badge}
                    </span>
                  </div>
                )}
                <div className={`absolute top-3 left-3 text-[9px] font-tertiary uppercase tracking-[2px] px-2.5 py-1
                  ${pkg.is_active ? 'bg-green-500 text-white' : 'bg-gray-400 text-white'}`}>
                  {pkg.is_active ? 'Active' : 'Hidden'}
                </div>
              </div>

              {/* Content */}
              <div className="p-5">
                {pkg.subtitle && (
                  <p className="font-tertiary uppercase tracking-[3px] text-[10px] text-accent mb-1">{pkg.subtitle}</p>
                )}
                <h3 className="font-primary text-xl mb-2">{pkg.title}</h3>
                <p className="text-gray-400 text-xs leading-relaxed mb-3 line-clamp-2">{pkg.description}</p>

                {/* Pricing */}
                {(pkg.original_price || pkg.discounted_price) && (
                  <div className="flex items-baseline gap-2 mb-4">
                    {pkg.discounted_price && (
                      <span className="text-accent font-semibold text-lg">${pkg.discounted_price}<span className="text-gray-400 text-xs font-tertiary">/night</span></span>
                    )}
                    {pkg.original_price && pkg.discounted_price && (
                      <span className="text-gray-300 text-sm line-through">${pkg.original_price}</span>
                    )}
                    {pkg.original_price && !pkg.discounted_price && (
                      <span className="text-accent font-semibold text-lg">${pkg.original_price}<span className="text-gray-400 text-xs font-tertiary">/night</span></span>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between text-[10px] font-tertiary text-gray-400 uppercase tracking-[1px] mb-4">
                  <span>Order: #{pkg.order}</span>
                  <span>ID: #{pkg.id}</span>
                </div>

                <div className="flex gap-2">
                  {canManage ? (
                    <>
                      <button onClick={() => openEdit(pkg)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 text-[10px] font-tertiary uppercase tracking-[2px] bg-accent/10 text-accent border border-accent/20 hover:bg-accent hover:text-white transition-colors">
                        <FaEdit className="text-[9px]" /> Edit
                      </button>
                      <button onClick={() => setDeleteId(pkg.id)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 text-[10px] font-tertiary uppercase tracking-[2px] bg-red-50 text-red-500 border border-red-100 hover:bg-red-500 hover:text-white transition-colors">
                        <FaTrash className="text-[9px]" /> Delete
                      </button>
                    </>
                  ) : (
                    <div className="flex-1 flex items-center justify-center gap-1.5 py-2 text-[10px] font-tertiary uppercase tracking-[2px] bg-gray-50 text-gray-400 border border-gray-200 cursor-not-allowed">
                      <FaLock className="text-[9px]" /> View Only
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Add / Edit Modal ────────────────────────────────────────────────── */}
      {modalOpen && (
        <div className="fixed inset-0 z-[200] bg-black/50 backdrop-blur-sm flex items-center justify-center px-4 py-8 overflow-y-auto">
          <div className="bg-white w-full max-w-2xl shadow-2xl flex flex-col my-auto">

            {/* Header */}
            <div className="flex items-center justify-between px-8 pt-7 pb-4 border-b border-gray-100">
              <h3 className="font-primary text-2xl">{editId ? 'Edit Package' : 'Add New Package'}</h3>
              <button onClick={() => setModalOpen(false)} className="text-gray-300 hover:text-gray-600 transition-colors">
                <FaTimesCircle className="text-xl" />
              </button>
            </div>

            {/* Body */}
            <div className="px-8 py-6 space-y-5 overflow-y-auto max-h-[75vh]">

              {/* Title + Subtitle */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={lbl}>Title *</label>
                  <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                    placeholder="e.g. Honeymoon Package" className={inp} />
                </div>
                <div>
                  <label className={lbl}>Subtitle / Tag</label>
                  <input value={form.subtitle} onChange={e => setForm(f => ({ ...f, subtitle: e.target.value }))}
                    placeholder="e.g. Celebrate Your Moment" className={inp} />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className={lbl}>Description</label>
                <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  rows={3} placeholder="Describe what's included…" className={`${inp} resize-none`} />
              </div>

              {/* Badge */}
              <div>
                <label className={lbl}>Badge Label</label>
                <div className="flex gap-2 mb-2 flex-wrap">
                  {BADGE_PRESETS.map(p => (
                    <button key={p.value} type="button"
                      onClick={() => setForm(f => ({ ...f, badge: p.value, badge_type: p.type }))}
                      className={`text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-1.5 border transition-colors
                        ${form.badge === p.value ? 'bg-accent text-white border-accent' : 'border-gray-200 text-gray-500 hover:border-accent hover:text-accent'}`}>
                      {p.label}
                    </button>
                  ))}
                </div>
                <input value={form.badge} onChange={e => setForm(f => ({ ...f, badge: e.target.value }))}
                  placeholder="Or type custom badge…" className={inp} />
              </div>

              {/* Pricing */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={lbl}>Original Price (USD/night)</label>
                  <input type="number" min="0" step="0.01" value={form.original_price}
                    onChange={e => setForm(f => ({ ...f, original_price: e.target.value }))}
                    placeholder="e.g. 150" className={inp} />
                </div>
                <div>
                  <label className={lbl}>Discounted Price (USD/night)</label>
                  <input type="number" min="0" step="0.01" value={form.discounted_price}
                    onChange={e => setForm(f => ({ ...f, discounted_price: e.target.value }))}
                    placeholder="e.g. 120" className={inp} />
                </div>
              </div>

              {/* Image upload */}
              <div>
                <label className={lbl}>Package Image</label>
                <div
                  className="relative h-40 border-2 border-dashed border-gray-200 hover:border-accent cursor-pointer overflow-hidden transition-colors group"
                  onClick={() => imgRef.current?.click()}
                >
                  {imagePreview
                    ? <img src={imagePreview} alt="" className="w-full h-full object-cover" />
                    : <div className="flex flex-col items-center justify-center h-full gap-2 text-gray-300 group-hover:text-accent transition-colors">
                        <FaImage className="text-3xl" />
                        <span className="text-[10px] font-tertiary uppercase tracking-[1px]">Click to upload image</span>
                      </div>
                  }
                  <div className="absolute bottom-2 right-2 bg-accent text-white text-[9px] font-tertiary px-2 py-0.5 flex items-center gap-1 opacity-80 group-hover:opacity-100">
                    <FaUpload className="text-[8px]" /> {imagePreview ? 'Change' : 'Upload'}
                  </div>
                </div>
                <input ref={imgRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
              </div>

              {/* Order + Active */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={lbl}>Display Order</label>
                  <input type="number" min="0" value={form.order}
                    onChange={e => setForm(f => ({ ...f, order: e.target.value }))}
                    className={inp} />
                  <p className="text-[10px] text-gray-400 mt-1">Lower number appears first</p>
                </div>
                <div className="flex flex-col justify-center">
                  <label className={lbl}>Visibility</label>
                  <button type="button"
                    onClick={() => setForm(f => ({ ...f, is_active: !f.is_active }))}
                    className="flex items-center gap-3 mt-1">
                    {form.is_active
                      ? <FaToggleOn className="text-2xl text-green-500" />
                      : <FaToggleOff className="text-2xl text-gray-300" />}
                    <span className="text-sm text-gray-600">
                      {form.is_active ? 'Visible on home page' : 'Hidden from guests'}
                    </span>
                  </button>
                </div>
              </div>

              {saveErr && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 text-sm flex items-start gap-2">
                  <FaTimes className="mt-0.5 flex-none" />
                  {saveErr}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-8 py-5 border-t border-gray-100 flex items-center justify-between">
              <button onClick={() => setModalOpen(false)}
                className="font-tertiary uppercase tracking-[2px] text-xs text-gray-400 hover:text-gray-600 transition-colors">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving}
                className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white font-tertiary uppercase tracking-[2px] text-xs px-6 py-2.5 rounded-xl shadow-sm transition-all shrink-0 disabled:opacity-60">
                {saving ? <FaSpinner className="animate-spin text-xs" /> : <FaSave className="text-xs" />}
                {saving ? 'Saving…' : editId ? 'Update Package' : 'Create Package'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete confirm ──────────────────────────────────────────────────── */}
      {deleteId !== null && (
        <div className="fixed inset-0 z-[300] bg-black/50 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="bg-white max-w-sm w-full p-8 shadow-2xl text-center">
            <FaTrash className="text-red-400 text-3xl mx-auto mb-4" />
            <h3 className="font-primary text-xl mb-2">Delete Package?</h3>
            <p className="text-gray-400 text-sm mb-6">This will permanently remove the package from the home page.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)}
                className="flex-1 py-2.5 border border-gray-200 text-gray-500 text-sm font-tertiary uppercase tracking-[2px] hover:bg-gray-50 transition-colors">
                Cancel
              </button>
              <button onClick={() => handleDelete(deleteId)} disabled={deleting}
                className="flex-1 py-2.5 bg-red-500 text-white text-sm font-tertiary uppercase tracking-[2px] hover:bg-red-600 transition-colors disabled:opacity-60">
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
