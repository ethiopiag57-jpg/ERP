import { useState, useEffect, useCallback } from 'react';
import {
  FaPlus, FaEdit, FaTrash, FaSpinner, FaSave, FaTimes,
  FaAward, FaStar, FaRegNewspaper, FaMedal, FaCertificate,
  FaToggleOn, FaToggleOff, FaLock,
} from 'react-icons/fa';
import * as api from '../../api';
import type { ApiPressAward } from '../../api';
import { useBooking } from '../../context/BookingContext';

// ── icon map ─────────────────────────────────────────────────────────────────
const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  FaAward:        FaAward,
  FaStar:         FaStar,
  FaRegNewspaper: FaRegNewspaper,
  FaMedal:        FaMedal,
  FaCertificate:  FaCertificate,
};

const ICON_OPTIONS = [
  { value: 'FaAward',        label: 'Award Trophy'  },
  { value: 'FaStar',         label: 'Star'          },
  { value: 'FaRegNewspaper', label: 'Newspaper'     },
  { value: 'FaMedal',        label: 'Medal'         },
  { value: 'FaCertificate',  label: 'Certificate'   },
];

const COLOR_OPTIONS = [
  { value: 'text-yellow-500',  label: 'Gold',     cls: 'bg-yellow-400'  },
  { value: 'text-accent',      label: 'Accent',   cls: 'bg-[#a37d4c]'  },
  { value: 'text-blue-500',    label: 'Blue',     cls: 'bg-blue-500'   },
  { value: 'text-green-500',   label: 'Green',    cls: 'bg-green-500'  },
  { value: 'text-emerald-500', label: 'Emerald',  cls: 'bg-emerald-500'},
  { value: 'text-red-400',     label: 'Red',      cls: 'bg-red-400'    },
  { value: 'text-purple-500',  label: 'Purple',   cls: 'bg-purple-500' },
];

interface AwardForm {
  item_type: 'award' | 'press';
  year:      string;
  title:     string;
  body:      string;
  quote:     string;
  icon:      string;
  color:     string;
  is_active: boolean;
  order:     string;
}

const BLANK: AwardForm = {
  item_type: 'award', year: '', title: '', body: '', quote: '',
  icon: 'FaAward', color: 'text-yellow-500', is_active: true, order: '0',
};

export default function AdminPressAwards() {
  const { currentAdmin, rolePermissionsDb, rolePermsLoaded } = useBooking();

  // Admin always has full access; other roles need press_awards.manage permission
  const canManage = currentAdmin?.role === 'admin' ||
    (rolePermsLoaded && (rolePermissionsDb[currentAdmin?.role ?? ''] ?? []).includes('press_awards.manage'));

  const [items,     setItems]     = useState<ApiPressAward[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [loadErr,   setLoadErr]   = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId,    setEditId]    = useState<number | null>(null);
  const [form,      setForm]      = useState<AwardForm>(BLANK);
  const [saving,    setSaving]    = useState(false);
  const [saveErr,   setSaveErr]   = useState<string | null>(null);
  const [deleteId,  setDeleteId]  = useState<number | null>(null);
  const [deleting,  setDeleting]  = useState(false);
  const [activeTab, setActiveTab] = useState<'award' | 'press' | 'all'>('all');

  const load = useCallback(() => {
    setLoading(true); setLoadErr(null);
    api.fetchAdminPressAwards()
      .then(setItems)
      .catch(() => setLoadErr('Could not load items. Check backend connection.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => {
    setEditId(null);
    setForm(BLANK);
    setSaveErr(null);
    setModalOpen(true);
  };

  const openEdit = (item: ApiPressAward) => {
    setEditId(item.id);
    setForm({
      item_type: item.item_type,
      year:      item.year,
      title:     item.title,
      body:      item.body,
      quote:     item.quote,
      icon:      item.icon,
      color:     item.color,
      is_active: item.is_active,
      order:     String(item.order),
    });
    setSaveErr(null);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) { setSaveErr('Title is required.'); return; }
    if (!form.body.trim())  { setSaveErr('Body / publication is required.'); return; }
    setSaving(true); setSaveErr(null);
    try {
      const payload: Partial<ApiPressAward> = {
        item_type: form.item_type,
        year:      form.year.trim(),
        title:     form.title.trim(),
        body:      form.body.trim(),
        quote:     form.quote.trim(),
        icon:      form.icon,
        color:     form.color,
        is_active: form.is_active,
        order:     Number(form.order) || 0,
      };
      if (editId) {
        const updated = await api.updatePressAward(editId, payload);
        setItems(prev => prev.map(i => i.id === editId ? updated : i));
      } else {
        const created = await api.createPressAward(payload);
        setItems(prev => [...prev, created]);
      }
      setModalOpen(false);
    } catch (err: any) {
      const detail = typeof err?.body === 'string' ? err.body : err?.body?.detail;
      setSaveErr(detail ?? 'Save failed. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this entry? This cannot be undone.')) return;
    setDeleteId(id); setDeleting(true);
    try {
      await api.deletePressAward(id);
      setItems(prev => prev.filter(i => i.id !== id));
    } catch {
      alert('Delete failed.');
    } finally {
      setDeleteId(null); setDeleting(false);
    }
  };

  const toggleActive = async (item: ApiPressAward) => {
    try {
      const updated = await api.updatePressAward(item.id, { is_active: !item.is_active });
      setItems(prev => prev.map(i => i.id === item.id ? updated : i));
    } catch {}
  };

  const visibleItems = activeTab === 'all'
    ? items
    : items.filter(i => i.item_type === activeTab);

  const inp = 'w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition';

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="font-primary text-3xl mb-1">Press &amp; Awards</h2>
          <p className="text-gray-400 text-sm">
            Manage the Recognition section on your homepage — awards, certifications, and press mentions.
          </p>
        </div>
        {canManage && (
          <button onClick={openAdd}
            className="flex items-center gap-2 px-6 py-3 bg-accent text-white font-tertiary uppercase tracking-[3px] text-xs hover:bg-accent-hover transition">
            <FaPlus className="text-xs" /> Add New
          </button>
        )}
      </div>

      {/* Read-only notice */}
      {!canManage && (
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl px-4 py-3 text-sm mb-6">
          <FaLock className="shrink-0 text-amber-400" />
          <span>You have <strong>view-only</strong> access to Press &amp; Awards. Contact an administrator to enable editing.</span>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 w-fit">
        {(['all', 'award', 'press'] as const).map(t => (
          <button key={t} onClick={() => setActiveTab(t)}
            className={`px-5 py-2.5 text-xs font-tertiary uppercase tracking-[2px] transition-all
              ${activeTab === t ? 'bg-white shadow-sm text-accent' : 'text-gray-400 hover:text-gray-600'}`}>
            {t === 'all' ? 'All' : t === 'award' ? 'Awards' : 'Press'}
          </button>
        ))}
      </div>

      {/* Load error */}
      {loadErr && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-sm mb-6">{loadErr}</div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <FaSpinner className="animate-spin text-accent text-3xl" />
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="text-center py-20 text-gray-300">
          <FaAward className="text-5xl mx-auto mb-4" />
          <p className="font-tertiary uppercase tracking-[3px] text-sm">No entries yet</p>
          {canManage && (
            <button onClick={openAdd}
              className="mt-4 flex items-center gap-2 px-5 py-2.5 border border-accent text-accent hover:bg-accent hover:text-white transition text-xs font-tertiary uppercase tracking-[2px] mx-auto">
              <FaPlus /> Add First Entry
            </button>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleItems.map(item => {
            const Icon = ICON_MAP[item.icon] ?? FaAward;
            return (
              <div key={item.id}
                className={`bg-white border transition-all duration-200 p-5
                  ${item.is_active ? 'border-gray-100 hover:border-accent/30 hover:shadow-sm' : 'border-gray-100 opacity-50'}`}>

                <div className="flex items-start gap-4 mb-4">
                  {/* Icon */}
                  <div className={`w-11 h-11 border border-gray-100 flex items-center justify-center shrink-0 ${item.color}`}>
                    <Icon className="text-lg" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`text-[9px] font-tertiary uppercase tracking-[2px] px-1.5 py-0.5
                        ${item.item_type === 'award' ? 'bg-yellow-50 text-yellow-600' : 'bg-blue-50 text-blue-600'}`}>
                        {item.item_type}
                      </span>
                      {item.year && (
                        <span className="text-[10px] font-tertiary text-accent">{item.year}</span>
                      )}
                    </div>
                    <p className="font-primary text-sm leading-snug">{item.title}</p>
                    <p className="text-gray-400 text-xs mt-0.5">{item.body}</p>
                    {item.quote && (
                      <p className="text-gray-400 text-[11px] italic mt-1.5 line-clamp-2">"{item.quote}"</p>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                  <div className="flex items-center gap-1 text-[10px] font-tertiary text-gray-400">
                    <span>Order: {item.order}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {canManage ? (
                      <>
                        {/* Toggle active */}
                        <button onClick={() => toggleActive(item)}
                          title={item.is_active ? 'Deactivate' : 'Activate'}
                          className={`text-lg transition-colors ${item.is_active ? 'text-green-500 hover:text-green-600' : 'text-gray-300 hover:text-green-400'}`}>
                          {item.is_active ? <FaToggleOn /> : <FaToggleOff />}
                        </button>
                        <button onClick={() => openEdit(item)}
                          className="w-8 h-8 border border-gray-200 flex items-center justify-center text-gray-400 hover:text-accent hover:border-accent transition text-sm">
                          <FaEdit />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          disabled={deleting && deleteId === item.id}
                          className="w-8 h-8 border border-gray-200 flex items-center justify-center text-gray-400 hover:text-red-500 hover:border-red-300 transition text-sm disabled:opacity-50">
                          {deleting && deleteId === item.id
                            ? <FaSpinner className="animate-spin text-xs" />
                            : <FaTrash className="text-xs" />}
                        </button>
                      </>
                    ) : (
                      <span className="flex items-center gap-1 text-[10px] font-tertiary text-gray-300 uppercase tracking-[1px]">
                        <FaLock className="text-[9px]" /> View only
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Add / Edit Modal ─────────────────────────────────────────────── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="font-primary text-xl">{editId ? 'Edit Entry' : 'Add Entry'}</h3>
              <button onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition text-lg">
                <FaTimes />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Type toggle */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Type</label>
                <div className="flex gap-2">
                  {(['award', 'press'] as const).map(t => (
                    <button key={t} type="button"
                      onClick={() => setForm(f => ({ ...f, item_type: t }))}
                      className={`flex-1 py-2 text-xs font-tertiary uppercase tracking-[2px] border transition
                        ${form.item_type === t ? 'bg-accent text-white border-accent' : 'border-gray-200 text-gray-400 hover:border-accent/40'}`}>
                      {t === 'award' ? <><FaAward className="inline mr-1.5" />Award</> : <><FaRegNewspaper className="inline mr-1.5" />Press</>}
                    </button>
                  ))}
                </div>
              </div>

              {/* Year */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Year</label>
                <input value={form.year} onChange={e => setForm(f => ({ ...f, year: e.target.value }))}
                  placeholder="e.g. 2024" className={inp} />
              </div>

              {/* Title */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                  {form.item_type === 'award' ? 'Award Title *' : 'Outlet / Publication *'}
                </label>
                <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder={form.item_type === 'award' ? 'Best Luxury Hotel' : 'CNN Travel'}
                  className={inp} />
              </div>

              {/* Body */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                  {form.item_type === 'award' ? 'Awarding Body *' : 'Tagline / Category *'}
                </label>
                <input value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))}
                  placeholder={form.item_type === 'award' ? 'Ethiopian Hospitality Awards' : 'Travel & Lifestyle'}
                  className={inp} />
              </div>

              {/* Quote (press only) */}
              {form.item_type === 'press' && (
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Press Quote</label>
                  <textarea
                    value={form.quote}
                    onChange={e => setForm(f => ({ ...f, quote: e.target.value }))}
                    rows={3}
                    placeholder={`"One of Africa's finest properties…"`}
                    className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition resize-none"
                  />
                </div>
              )}

              {/* Icon */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Icon</label>
                <div className="flex gap-2 flex-wrap">
                  {ICON_OPTIONS.map(({ value, label }) => {
                    const Ic = ICON_MAP[value] ?? FaAward;
                    return (
                      <button key={value} type="button"
                        title={label}
                        onClick={() => setForm(f => ({ ...f, icon: value }))}
                        className={`w-10 h-10 border flex items-center justify-center transition text-base
                          ${form.icon === value ? 'border-accent bg-accent/10 text-accent' : 'border-gray-200 text-gray-400 hover:border-accent/40'}`}>
                        <Ic />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Color */}
              <div>
                <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Icon Color</label>
                <div className="flex gap-2 flex-wrap">
                  {COLOR_OPTIONS.map(({ value, label, cls }) => (
                    <button key={value} type="button" title={label}
                      onClick={() => setForm(f => ({ ...f, color: value }))}
                      className={`w-7 h-7 rounded-full transition-all ${cls}
                        ${form.color === value ? 'ring-2 ring-offset-1 ring-gray-400 scale-110' : 'opacity-70 hover:opacity-100'}`}
                    />
                  ))}
                </div>
              </div>

              {/* Order + Active */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Display Order</label>
                  <input type="number" min={0} value={form.order}
                    onChange={e => setForm(f => ({ ...f, order: e.target.value }))}
                    className={inp} />
                </div>
                <div className="flex items-end pb-0.5">
                  <div className="flex items-center justify-between w-full p-3 bg-gray-50 border border-gray-200">
                    <span className="text-xs font-tertiary uppercase tracking-[1px] text-gray-500">Active</span>
                    <button type="button"
                      onClick={() => setForm(f => ({ ...f, is_active: !f.is_active }))}
                      className={`relative w-10 h-5 rounded-full transition-colors ${form.is_active ? 'bg-accent' : 'bg-gray-300'}`}>
                      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${form.is_active ? 'translate-x-5' : ''}`} />
                    </button>
                  </div>
                </div>
              </div>

              {saveErr && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm">{saveErr}</div>
              )}
            </div>

            {/* Modal footer */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100">
              <button onClick={() => setModalOpen(false)}
                className="px-5 py-2.5 border border-gray-200 text-gray-500 hover:border-gray-300 font-tertiary uppercase tracking-[2px] text-xs transition">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving}
                className="flex items-center gap-2 px-6 py-2.5 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs hover:bg-accent-hover transition disabled:opacity-50">
                {saving ? <FaSpinner className="animate-spin" /> : <FaSave />}
                {saving ? 'Saving…' : editId ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
