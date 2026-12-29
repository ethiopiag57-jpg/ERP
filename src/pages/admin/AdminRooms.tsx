import { useState, useEffect, useRef, useCallback } from 'react';
import { useBooking } from '../../context/BookingContext';
import * as api from '../../api';
import type { ApiRoom, ApiFacility, PhysicalRoom } from '../../api';
import {
  FaCheck, FaTimes, FaPlus, FaEdit, FaTrash, FaSpinner, FaSave,
  FaImage, FaUpload, FaTimesCircle, FaChevronLeft, FaChevronRight,
  FaBed, FaDollarSign, FaListUl, FaImages, FaChevronDown, FaChevronUp,
  FaDoorOpen, FaWrench, FaBan, FaUserAlt,
} from 'react-icons/fa';
import NumField from '../../components/NumField';

// ── Status badge helpers ──────────────────────────────────────────────────────
function unitStatusBadge(unit: PhysicalRoom) {
  if (unit.is_occupied) return { label: 'Occupied', cls: 'bg-blue-100 text-blue-700' };
  if (unit.status === 'available')      return { label: 'Available',      cls: 'bg-green-100 text-green-700' };
  if (unit.status === 'maintenance')    return { label: 'Maintenance',    cls: 'bg-orange-100 text-orange-700' };
  if (unit.status === 'out_of_service') return { label: 'Out of Service', cls: 'bg-red-100 text-red-700' };
  return { label: unit.status, cls: 'bg-gray-100 text-gray-500' };
}

// ── PhysicalUnitsPanel ────────────────────────────────────────────────────────
interface PhysicalUnitsPanelProps {
  roomTypeId:   number;
  roomTypeName: string;
}

function PhysicalUnitsPanel({ roomTypeId, roomTypeName }: PhysicalUnitsPanelProps) {
  const [units,   setUnits]   = useState<PhysicalRoom[]>([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  // Add form
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ room_number: '', floor: '', status: 'available' as PhysicalRoom['status'], notes: '' });
  const [addSaving, setAddSaving] = useState(false);
  const [addErr,    setAddErr]    = useState<string | null>(null);

  // Edit state: id → form
  const [editId,   setEditId]   = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ room_number: '', floor: '', status: 'available' as PhysicalRoom['status'], notes: '' });
  const [editSaving, setEditSaving] = useState(false);
  const [editErr,    setEditErr]    = useState<string | null>(null);

  // Delete
  const [deleteId,  setDeleteId]  = useState<number | null>(null);
  const [deleting,  setDeleting]  = useState(false);

  const load = useCallback(() => {
    setLoading(true); setError(null);
    api.fetchPhysicalUnits(roomTypeId)
      .then(setUnits)
      .catch(err => {
        const e = err as { body?: { detail?: string } | string };
        const detail = typeof e?.body === 'string' ? e.body : (e?.body as { detail?: string })?.detail;
        setError(detail ?? 'Failed to load units.');
      })
      .finally(() => setLoading(false));
  }, [roomTypeId]);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async () => {
    if (!addForm.room_number.trim()) { setAddErr('Room number is required.'); return; }
    setAddSaving(true); setAddErr(null);
    try {
      const unit = await api.createPhysicalUnit({
        room_type:   roomTypeId,
        room_number: addForm.room_number.trim(),
        floor:       addForm.floor ? Number(addForm.floor) : null,
        status:      addForm.status,
        notes:       addForm.notes.trim(),
      });
      setUnits(prev => [...prev, unit]);
      setAddForm({ room_number: '', floor: '', status: 'available', notes: '' });
      setShowAdd(false);
    } catch (err) {
      const e = err as { body?: Record<string, unknown> };
      setAddErr(Object.values(e?.body ?? {}).flat().join(' ') || 'Save failed.');
    } finally {
      setAddSaving(false);
    }
  };

  const openEdit = (unit: PhysicalRoom) => {
    setEditId(unit.id);
    setEditForm({
      room_number: unit.room_number,
      floor:       unit.floor !== null ? String(unit.floor) : '',
      status:      unit.status,
      notes:       unit.notes,
    });
    setEditErr(null);
  };

  const handleEdit = async () => {
    if (!editId || !editForm.room_number.trim()) { setEditErr('Room number is required.'); return; }
    setEditSaving(true); setEditErr(null);
    try {
      const updated = await api.updatePhysicalUnit(editId, {
        room_number: editForm.room_number.trim(),
        floor:       editForm.floor ? Number(editForm.floor) : null,
        status:      editForm.status,
        notes:       editForm.notes.trim(),
      });
      setUnits(prev => prev.map(u => u.id === editId ? updated : u));
      setEditId(null);
    } catch (err) {
      const e = err as { body?: Record<string, unknown> };
      setEditErr(Object.values(e?.body ?? {}).flat().join(' ') || 'Update failed.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeleting(true);
    try {
      await api.deletePhysicalUnit(id);
      setUnits(prev => prev.filter(u => u.id !== id));
    } catch (err) {
      const e = err as { body?: { detail?: string } | string };
      const detail = typeof e?.body === 'string' ? e.body : (e?.body as { detail?: string })?.detail;
      alert(detail ?? 'Could not delete unit — it may have an active checked-in guest.');
    } finally {
      setDeleting(false); setDeleteId(null);
    }
  };

  const inpCls = 'w-full border border-gray-200 px-2.5 py-1.5 text-xs focus:outline-none focus:border-accent transition-colors';
  const lblCls = 'block text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mb-1';
  const statusIcon = (u: PhysicalRoom) => {
    if (u.is_occupied)               return <FaUserAlt className="text-blue-500 text-[9px]" />;
    if (u.status === 'available')    return <FaDoorOpen className="text-green-500 text-[9px]" />;
    if (u.status === 'maintenance')  return <FaWrench className="text-orange-400 text-[9px]" />;
    return <FaBan className="text-red-400 text-[9px]" />;
  };

  return (
    <div className="border-t border-gray-100 bg-gray-50/60 px-4 pt-3 pb-4">
      {/* Header row */}
      <div className="flex items-center justify-between mb-3">
        <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-500">
          Physical Units · {roomTypeName}
        </p>
        <button
          onClick={() => { setShowAdd(a => !a); setAddErr(null); }}
          className="flex items-center gap-1 text-[9px] font-tertiary uppercase tracking-[1.5px] text-accent border border-accent/30 px-2.5 py-1 hover:bg-accent hover:text-white transition-colors"
        >
          <FaPlus className="text-[8px]" /> Add Unit
        </button>
      </div>

      {/* Loading / error */}
      {loading && (
        <div className="flex items-center gap-2 py-3 text-gray-400">
          <FaSpinner className="animate-spin text-accent text-xs" />
          <span className="text-[10px] font-tertiary">Loading units…</span>
        </div>
      )}
      {!loading && error && (
        <div className="text-xs text-red-500 bg-red-50 border border-red-100 px-3 py-2 mb-2">
          {error} <button onClick={load} className="underline ml-2">Retry</button>
        </div>
      )}

      {/* Add form */}
      {showAdd && !loading && (
        <div className="bg-white border border-accent/20 px-3 py-3 mb-3 space-y-2">
          <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-accent mb-2">New Unit</p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={lblCls}>Room Number *</label>
              <input value={addForm.room_number} onChange={e => setAddForm(f => ({ ...f, room_number: e.target.value }))}
                placeholder="e.g. 101" className={inpCls} />
            </div>
            <div>
              <label className={lblCls}>Floor</label>
              <input type="number" value={addForm.floor} onChange={e => setAddForm(f => ({ ...f, floor: e.target.value }))}
                placeholder="e.g. 1" className={inpCls} />
            </div>
          </div>
          <div>
            <label className={lblCls}>Status</label>
            <select value={addForm.status} onChange={e => setAddForm(f => ({ ...f, status: e.target.value as PhysicalRoom['status'] }))} className={inpCls}>
              <option value="available">Available</option>
              <option value="maintenance">Maintenance</option>
              <option value="out_of_service">Out of Service</option>
            </select>
          </div>
          <div>
            <label className={lblCls}>Notes</label>
            <input value={addForm.notes} onChange={e => setAddForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Optional notes…" className={inpCls} />
          </div>
          {addErr && <p className="text-[10px] text-red-500">{addErr}</p>}
          <div className="flex gap-2 pt-1">
            <button onClick={handleAdd} disabled={addSaving}
              className="flex items-center gap-1.5 bg-accent text-white font-tertiary uppercase tracking-[1.5px] text-[9px] px-3 py-1.5 hover:bg-accent-hover transition-colors disabled:opacity-60">
              {addSaving ? <FaSpinner className="animate-spin text-[8px]" /> : <FaCheck className="text-[8px]" />}
              Save
            </button>
            <button onClick={() => { setShowAdd(false); setAddErr(null); }}
              className="text-[9px] font-tertiary uppercase tracking-[1.5px] border border-gray-200 px-3 py-1.5 text-gray-400 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Unit list */}
      {!loading && units.length === 0 && !showAdd && (
        <p className="text-[10px] text-gray-300 font-tertiary py-2">No physical units defined yet.</p>
      )}

      {!loading && units.length > 0 && (
        <div className="space-y-1.5">
          {units.map(unit => {
            const badge  = unitStatusBadge(unit);
            const isEdit = editId === unit.id;

            if (isEdit) {
              return (
                <div key={unit.id} className="bg-white border border-accent/20 px-3 py-2.5 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={lblCls}>Room Number *</label>
                      <input value={editForm.room_number} onChange={e => setEditForm(f => ({ ...f, room_number: e.target.value }))} className={inpCls} />
                    </div>
                    <div>
                      <label className={lblCls}>Floor</label>
                      <input type="number" value={editForm.floor} onChange={e => setEditForm(f => ({ ...f, floor: e.target.value }))} className={inpCls} />
                    </div>
                  </div>
                  <div>
                    <label className={lblCls}>Status</label>
                    <select value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as PhysicalRoom['status'] }))} className={inpCls}>
                      <option value="available">Available</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="out_of_service">Out of Service</option>
                    </select>
                  </div>
                  <div>
                    <label className={lblCls}>Notes</label>
                    <input value={editForm.notes} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} className={inpCls} />
                  </div>
                  {editErr && <p className="text-[10px] text-red-500">{editErr}</p>}
                  <div className="flex gap-2 pt-1">
                    <button onClick={handleEdit} disabled={editSaving}
                      className="flex items-center gap-1.5 bg-accent text-white font-tertiary uppercase tracking-[1.5px] text-[9px] px-3 py-1.5 hover:bg-accent-hover transition-colors disabled:opacity-60">
                      {editSaving ? <FaSpinner className="animate-spin text-[8px]" /> : <FaSave className="text-[8px]" />}
                      Save
                    </button>
                    <button onClick={() => { setEditId(null); setEditErr(null); }}
                      className="text-[9px] font-tertiary uppercase tracking-[1.5px] border border-gray-200 px-3 py-1.5 text-gray-400 hover:bg-gray-50 transition-colors">
                      Cancel
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div key={unit.id} className="flex items-start gap-3 bg-white border border-gray-100 px-3 py-2.5 hover:border-gray-200 transition-colors group">
                {/* Status icon */}
                <div className="mt-0.5">{statusIcon(unit)}</div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-tertiary text-xs font-semibold text-gray-700">Room {unit.room_number}</span>
                    {unit.floor !== null && (
                      <span className="text-[9px] text-gray-400">Floor {unit.floor}</span>
                    )}
                    <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                  {unit.is_occupied && unit.current_guest && (
                    <p className="text-[10px] text-blue-600 mt-0.5">
                      {unit.current_guest.guest_name} · {unit.current_guest.check_in} → {unit.current_guest.check_out}
                    </p>
                  )}
                  {unit.notes && (
                    <p className="text-[10px] text-gray-400 mt-0.5 italic truncate">{unit.notes}</p>
                  )}
                </div>

                {/* Actions — show on hover */}
                <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(unit)}
                    className="p-1.5 text-accent border border-accent/20 hover:bg-accent hover:text-white transition-colors">
                    <FaEdit className="text-[9px]" />
                  </button>
                  <button onClick={() => setDeleteId(unit.id)}
                    className="p-1.5 text-red-400 border border-red-100 hover:bg-red-500 hover:text-white transition-colors">
                    <FaTrash className="text-[9px]" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete confirm inline */}
      {deleteId !== null && (
        <div className="mt-2 bg-red-50 border border-red-200 px-3 py-2.5 flex items-center justify-between">
          <p className="text-xs text-red-700">Delete this unit permanently?</p>
          <div className="flex gap-2">
            <button onClick={() => handleDelete(deleteId)} disabled={deleting}
              className="flex items-center gap-1 bg-red-500 text-white text-[9px] font-tertiary uppercase tracking-[1.5px] px-3 py-1.5 hover:bg-red-600 transition-colors disabled:opacity-60">
              {deleting ? <FaSpinner className="animate-spin text-[8px]" /> : <FaTrash className="text-[8px]" />}
              Delete
            </button>
            <button onClick={() => setDeleteId(null)}
              className="text-[9px] font-tertiary uppercase tracking-[1.5px] border border-gray-200 px-3 py-1.5 text-gray-500 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface RoomForm {
  name:         string;
  description:  string;
  size:         string;
  max_person:   string;
  price:        string;
  tier:         'standard' | 'premium';
  is_available: boolean;
  quantity:     string;
  facility_ids: number[];
}

const BLANK: RoomForm = {
  name: '', description: '', size: '', max_person: '',
  price: '', tier: 'standard', is_available: true, quantity: '1',
  facility_ids: [],
};

// ── Image preview helper ──────────────────────────────────────────────────────
function buildPreview(file: File): string {
  return URL.createObjectURL(file);
}

export default function AdminRooms() {
  const { bookings } = useBooking();
  const today = new Date().toISOString().split('T')[0];

  const [rooms,        setRooms]        = useState<ApiRoom[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [roomsError,   setRoomsError]   = useState<string | null>(null);
  const [facilities,   setFacilities]   = useState<ApiFacility[]>([]);
  // Which room cards have their Units panel open
  const [expandedUnits, setExpandedUnits] = useState<Set<number>>(new Set());
  const toggleUnits = (roomId: number) =>
    setExpandedUnits(prev => {
      const next = new Set(prev);
      next.has(roomId) ? next.delete(roomId) : next.add(roomId);
      return next;
    });

  const loadRooms = useCallback(() => {
    setRoomsLoading(true); setRoomsError(null);
    api.fetchAdminRooms()
      .then(d => setRooms(Array.isArray(d) ? d : []))
      .catch(err => {
        const e = err as { status?: number; body?: { detail?: string } | string };
        const detail = typeof e?.body === 'string' ? e.body : e?.body?.detail;
        const msg = detail
          ?? (e?.status === 401 ? 'Session expired — please log out and log back in.'
          : e?.status ? `HTTP ${e.status} — check backend logs.`
          : 'Network error — is the backend running?');
        setRoomsError(msg);
        setRooms([]);
      })
      .finally(() => setRoomsLoading(false));
  }, []);

  useEffect(() => {
    loadRooms();
    api.fetchFacilities().then(setFacilities).catch(() => {});
  }, []);
  // ── All physical units — for room grid ──────────────────────────────────────
  const [allUnits,     setAllUnits]     = useState<PhysicalRoom[]>([]);
  const [unitsLoading, setUnitsLoading] = useState(true);
  const [unitsError,   setUnitsError]   = useState<string | null>(null);

  useEffect(() => {
    setUnitsLoading(true);
    api.fetchPhysicalUnits()
      .then(units => { setAllUnits(units); setUnitsLoading(false); })
      .catch(err => {
        const e = err as { body?: { detail?: string } | string };
        const detail = typeof e?.body === 'string' ? e.body : (e?.body as { detail?: string } | undefined)?.detail;
        setUnitsError(detail ?? 'Could not load room units.');
        setUnitsLoading(false);
      });
  }, []);


  // ── Modal state ─────────────────────────────────────────────────────────────
  const [modalOpen, setModalOpen] = useState(false);
  const [editId,    setEditId]    = useState<number | null>(null);
  const [form,      setForm]      = useState<RoomForm>(BLANK);
  const [saving,    setSaving]    = useState(false);
  const [saveErr,   setSaveErr]   = useState<string | null>(null);

  // ── Image state ─────────────────────────────────────────────────────────────
  const [imageFile,   setImageFile]   = useState<File | null>(null);
  const [imageLgFile, setImageLgFile] = useState<File | null>(null);
  const [imagePreview,   setImagePreview]   = useState<string>('');
  const [imageLgPreview, setImageLgPreview] = useState<string>('');

  // Gallery: existing images from DB + new files to upload
  const [existingGallery,  setExistingGallery]  = useState<{ id: number; image: string }[]>([]);
  const [newGalleryFiles,  setNewGalleryFiles]  = useState<File[]>([]);
  const [newGalleryPreviews, setNewGalleryPreviews] = useState<string[]>([]);
  const [deletingGalleryId, setDeletingGalleryId] = useState<number | null>(null);

  const imgRef   = useRef<HTMLInputElement>(null);
  const imgLgRef = useRef<HTMLInputElement>(null);
  const galRef   = useRef<HTMLInputElement>(null);

  // ── Modal tab ───────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState(0);

  // ── Delete confirm ───────────────────────────────────────────────────────────
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openAdd = () => {
    setEditId(null); setForm(BLANK); setSaveErr(null); setActiveTab(0);
    setImageFile(null); setImageLgFile(null);
    setImagePreview(''); setImageLgPreview('');
    setExistingGallery([]); setNewGalleryFiles([]); setNewGalleryPreviews([]);
    setModalOpen(true);
  };

  const openEdit = (room: ApiRoom) => {
    setEditId(room.id);
    setForm({
      name:         room.name,
      description:  room.description ?? '',
      size:         String(room.size),
      max_person:   String(room.max_person),
      price:        String(room.price),
      tier:         room.tier ?? 'standard',
      is_available: room.is_available,
      quantity:     String(room.quantity ?? 1),
      facility_ids: room.facilities.map(f => f.id),
    });
    setSaveErr(null); setActiveTab(0);
    setImageFile(null); setImageLgFile(null);
    setImagePreview(room.image || room.image_lg || '');
    setImageLgPreview(room.image_lg || room.image || '');
    setExistingGallery(room.images ?? []);
    setNewGalleryFiles([]); setNewGalleryPreviews([]);
    setModalOpen(true);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'thumb' | 'lg') => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Revoke previous preview URL to avoid memory leak
    if (type === 'thumb' && imagePreview.startsWith('blob:')) URL.revokeObjectURL(imagePreview);
    if (type === 'lg'    && imageLgPreview.startsWith('blob:')) URL.revokeObjectURL(imageLgPreview);
    const url = buildPreview(file);
    if (type === 'thumb') { setImageFile(file); setImagePreview(url); }
    else                  { setImageLgFile(file); setImageLgPreview(url); }
  };

  const handleGalleryAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setNewGalleryFiles(prev => [...prev, ...files]);
    setNewGalleryPreviews(prev => [...prev, ...files.map(buildPreview)]);
    e.target.value = '';
  };

  const removeNewGallery = (idx: number) => {
    // Revoke blob URL to free memory
    if (newGalleryPreviews[idx]?.startsWith('blob:')) URL.revokeObjectURL(newGalleryPreviews[idx]);
    setNewGalleryFiles(prev => prev.filter((_, i) => i !== idx));
    setNewGalleryPreviews(prev => prev.filter((_, i) => i !== idx));
  };

  const deleteExistingGallery = async (imageId: number) => {
    setDeletingGalleryId(imageId);
    try {
      await api.deleteRoomGalleryImage(imageId);
      setExistingGallery(prev => prev.filter(img => img.id !== imageId));
    } catch { /* silently ignore */ }
    finally { setDeletingGalleryId(null); }
  };

  const toggleFacility = (id: number) => {
    setForm(f => ({
      ...f,
      facility_ids: f.facility_ids.includes(id)
        ? f.facility_ids.filter(x => x !== id)
        : [...f.facility_ids, id],
    }));
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.price || !form.size || !form.max_person) {
      setSaveErr('Name, price, size and max guests are required.'); return;
    }
    setSaving(true); setSaveErr(null);
    try {
      // Build FormData so we can attach images alongside JSON fields
      const fd = new FormData();
      fd.append('name',         form.name.trim());
      fd.append('description',  form.description.trim());
      fd.append('size',         form.size);
      fd.append('max_person',   form.max_person);
      fd.append('price',        form.price);
      fd.append('tier',         form.tier);
      fd.append('is_available', String(form.is_available));
      fd.append('quantity',     form.quantity || '1');
      form.facility_ids.forEach(id => fd.append('facility_ids', String(id)));
      if (imageFile)   fd.append('image',    imageFile);
      if (imageLgFile) fd.append('image_lg', imageLgFile);
      // Only append image fields when a new file was actually selected

      let room: ApiRoom;
      if (editId !== null) {
        room = await api.updateAdminRoom(editId, fd);
      } else {
        room = await api.createAdminRoom(fd);
      }

      // Upload any new gallery images
      if (newGalleryFiles.length > 0) {
        await api.addRoomGalleryImages(room.id, newGalleryFiles);
      }

      loadRooms();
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
      await api.deleteAdminRoom(id);
      loadRooms();
    } catch {
      alert('Could not delete room — it may have existing bookings.');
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
          <h2 className="font-primary text-3xl mb-1">Rooms Management</h2>
          <p className="text-gray-400 text-sm">{rooms.length} room types · live occupancy</p>
        </div>
        <button onClick={openAdd} className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl shadow-sm transition-all shrink-0">
          <FaPlus className="text-xs" /> Add Room
        </button>
      </div>

      {roomsLoading && (
        <div className="flex items-center justify-center py-20 text-gray-400 gap-3">
          <FaSpinner className="animate-spin text-accent text-xl" />
          <span className="font-tertiary uppercase tracking-[3px] text-sm">Loading rooms…</span>
        </div>
      )}
      {!roomsLoading && roomsError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-5 py-4 mb-6 text-sm">
          <b>Could not load rooms:</b> {roomsError}
          <button onClick={loadRooms} className="ml-4 underline">Retry</button>
        </div>
      )}
      {!roomsLoading && !roomsError && rooms.length === 0 && (
        <div className="text-center py-20 text-gray-400">
          <p className="font-tertiary uppercase tracking-[3px] text-sm mb-3">No rooms found</p>
          <p className="text-xs">Click <b>Add Room</b> to create the first room.</p>
        </div>
      )}

      {/* Room cards */}
      {!roomsLoading && (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
          {rooms.map(room => {
            const active = bookings.filter(b =>
              b.roomId === room.id &&
              (b.status === 'confirmed' || b.status === 'checked-in') &&
              b.checkIn <= today && b.checkOut > today
            );
            const isOccupied = active.length > 0;
            const upcoming   = bookings.filter(b =>
              b.roomId === room.id &&
              (b.status === 'confirmed' || b.status === 'pending') &&
              b.checkIn > today
            ).length;
            const revenue = bookings
              .filter(b => b.roomId === room.id && b.paymentStatus === 'paid')
              .reduce((s, b) => s + b.totalPrice, 0);

            // Collect all images for the card thumbnail strip
            const allImages = [
              room.image_lg || room.image,
              ...(room.images ?? []).map(i => i.image),
            ].filter(Boolean) as string[];

            // Fallback placeholder shown when an image URL is missing or 404
            const imgFallback = (e: React.SyntheticEvent<HTMLImageElement>) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'%3E%3Crect width='400' height='300' fill='%23f3f0eb'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='14' fill='%23b8a99a'%3ENo Image%3C/text%3E%3C/svg%3E";
            };

            return (
              <div key={room.id} className="bg-white shadow-sm overflow-hidden">
                {/* Image strip */}
                <div className="relative h-44">
                  {allImages[0]
                    ? <img src={allImages[0]} alt={room.name} onError={imgFallback} className="w-full h-full object-cover" />
                    : <div className="w-full h-full bg-[#f3f0eb] flex items-center justify-center text-[#b8a99a] font-tertiary text-xs uppercase tracking-widest"><FaImage className="mr-2" />No Image</div>
                  }
                  {/* Mini gallery thumbnails */}
                  {allImages.length > 1 && (
                    <div className="absolute bottom-2 left-2 flex gap-1">
                      {allImages.slice(1, 5).map((src, i) => (
                        <img key={i} src={src} alt="" onError={imgFallback} className="w-10 h-10 object-cover border-2 border-white shadow" />
                      ))}
                      {allImages.length > 5 && (
                        <div className="w-10 h-10 bg-black/60 border-2 border-white shadow flex items-center justify-center text-white text-[9px] font-tertiary">
                          +{allImages.length - 5}
                        </div>
                      )}
                    </div>
                  )}
                  <div className={`absolute top-3 right-3 text-[10px] font-tertiary uppercase tracking-[2px] px-3 py-1
                    ${isOccupied ? 'bg-red-500 text-white' : room.is_available ? 'bg-green-500 text-white' : 'bg-gray-400 text-white'}`}>
                    {isOccupied ? 'Occupied' : room.is_available ? 'Available' : 'Hidden'}
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-primary text-xl">{room.name}</h3>
                      <p className="text-gray-400 text-xs font-tertiary uppercase tracking-[2px]">
                        #{room.id} · {room.size}m² · {room.tier}
                      </p>
                    </div>
                    <p className="text-accent font-semibold text-lg">
                      ${room.price}<span className="text-gray-400 text-xs font-tertiary">/night</span>
                    </p>
                  </div>

                  <div className="grid grid-cols-4 gap-2 mb-4">
                    {[
                      { v: room.max_person, l: 'Max',      c: 'text-accent' },
                      { v: room.quantity,   l: 'Units',    c: 'text-purple-500' },
                      { v: upcoming,        l: 'Upcoming', c: 'text-blue-500' },
                      { v: revenue > 0 ? `$${(revenue/1000).toFixed(1)}k` : '$0', l: 'Revenue', c: 'text-green-500' },
                    ].map(({ v, l, c }) => (
                      <div key={l} className="text-center bg-gray-50 py-2">
                        <p className={`font-primary text-lg ${c}`}>{v}</p>
                        <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">{l}</p>
                      </div>
                    ))}
                  </div>

                  {isOccupied && active[0] && (
                    <div className="bg-red-50 px-3 py-2 text-xs text-red-600 mb-3">
                      <b>Now:</b> {active[0].guestName} · Out: {active[0].checkOut}
                    </div>
                  )}

                  {room.facilities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {room.facilities.slice(0, 5).map(f => (
                        <span key={f.id} className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 font-tertiary">{f.name}</span>
                      ))}
                      {room.facilities.length > 5 && (
                        <span className="text-[10px] bg-accent/10 text-accent px-2 py-0.5 font-tertiary">+{room.facilities.length - 5}</span>
                      )}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button onClick={() => openEdit(room)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 text-[10px] font-tertiary uppercase tracking-[2px] bg-accent/10 text-accent border border-accent/20 hover:bg-accent hover:text-white transition-colors">
                      <FaEdit className="text-[9px]" /> Edit
                    </button>
                    <button onClick={() => setDeleteId(room.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 text-[10px] font-tertiary uppercase tracking-[2px] bg-red-50 text-red-500 border border-red-100 hover:bg-red-500 hover:text-white transition-colors">
                      <FaTrash className="text-[9px]" /> Delete
                    </button>
                  </div>
                </div>

                {/* ── Physical Units Panel ────────────────────────────────── */}
                {expandedUnits.has(room.id) && (
                  <PhysicalUnitsPanel roomTypeId={room.id} roomTypeName={room.name} />
                )}

                {/* Units toggle footer */}
                <button
                  onClick={() => toggleUnits(room.id)}
                  className="w-full flex items-center justify-center gap-2 py-2 text-[9px] font-tertiary uppercase tracking-[2px] border-t border-gray-100 text-gray-400 hover:text-accent hover:bg-accent/5 transition-colors"
                >
                  <FaBed className="text-[9px]" />
                  {expandedUnits.has(room.id) ? (
                    <><FaChevronUp className="text-[8px]" /> Hide Units</>
                  ) : (
                    <><FaChevronDown className="text-[8px]" /> Manage Units ({room.quantity})</>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}


      {/* ── Room Analytics Section ──────────────────────────────────────── */}
      {!roomsLoading && rooms.length > 0 && (() => {
        // Compute per-room stats
        const stats = rooms.map(room => {
          const occupied = bookings.filter(b =>
            b.roomId === room.id &&
            (b.status === 'checked-in') &&
            b.checkIn <= today && b.checkOut > today
          ).length;
          const confirmed = bookings.filter(b =>
            b.roomId === room.id && b.status === 'confirmed' && b.checkIn > today
          ).length;
          const revenue = bookings
            .filter(b => b.roomId === room.id && b.paymentStatus === 'paid')
            .reduce((s, b) => s + b.totalPrice, 0);
          const totalBookings = bookings.filter(b => b.roomId === room.id).length;
          return { room, occupied, confirmed, revenue, totalBookings };
        });

        const totalRooms    = rooms.reduce((s, r) => s + r.quantity, 0);
        const totalOccupied = stats.reduce((s, r) => s + r.occupied, 0);
        const totalRevenue  = stats.reduce((s, r) => s + r.revenue, 0);
        const occupancyPct  = totalRooms > 0 ? Math.round((totalOccupied / totalRooms) * 100) : 0;

        const BAR_COLORS = [
          '#6366f1','#0ea5e9','#f59e0b','#10b981','#ec4899','#8b5cf6','#f97316','#14b8a6',
        ];

        const maxRevenue = Math.max(...stats.map(s => s.revenue), 1);
        const maxQty     = Math.max(...rooms.map(r => r.quantity), 1);

        return (
          <div className="mt-10 space-y-6">

            {/* Section header */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-gray-100" />
              <p className="text-[10px] font-bold uppercase tracking-[4px] text-gray-400 whitespace-nowrap">Room Analytics</p>
              <div className="flex-1 h-px bg-gray-100" />
            </div>

            {/* KPI strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Total Rooms',   value: totalRooms,          sub: rooms.length + ' types',          color: 'text-accent' },
                { label: 'Occupied Now',  value: totalOccupied,       sub: occupancyPct + '% occupancy',     color: 'text-blue-600' },
                { label: 'Available',     value: totalRooms - totalOccupied, sub: 'rooms free',              color: 'text-green-600' },
                { label: 'Total Revenue', value: '$' + Math.round(totalRevenue / 1000) + 'k', sub: 'paid bookings', color: 'text-emerald-600' },
              ].map(k => (
                <div key={k.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                  <p className={'font-primary text-3xl leading-none mb-1 ' + k.color}>{k.value}</p>
                  <p className="text-[10px] font-bold uppercase tracking-[2px] text-gray-700">{k.label}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">{k.sub}</p>
                </div>
              ))}
            </div>

            {/* Two charts side by side */}
            <div className="grid lg:grid-cols-2 gap-6">

              {/* ── Bar chart: Revenue by room type ── */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <p className="text-[10px] font-bold uppercase tracking-[2px] text-gray-400 mb-4">Revenue by Room Type</p>
                <div className="space-y-3">
                  {stats.sort((a, b) => b.revenue - a.revenue).map((s, i) => {
                    const pct = maxRevenue > 0 ? (s.revenue / maxRevenue) * 100 : 0;
                    return (
                      <div key={s.room.id}>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }} />
                            <span className="text-xs font-semibold text-gray-700 truncate max-w-[140px]">{s.room.name}</span>
                          </div>
                          <span className="text-xs font-bold text-gray-700"></span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-500"
                            style={{ width: pct + '%', backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ── Donut chart: Room quantity distribution ── */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <p className="text-[10px] font-bold uppercase tracking-[2px] text-gray-400 mb-4">Room Inventory Distribution</p>
                <div className="flex items-center gap-6">
                  {/* SVG donut */}
                  <div className="shrink-0 relative w-32 h-32">
                    <svg viewBox="0 0 36 36" className="w-32 h-32 -rotate-90">
                      {(() => {
                        let offset = 0;
                        const total = rooms.reduce((s, r) => s + r.quantity, 0);
                        return rooms.map((room, i) => {
                          const pct  = (room.quantity / total) * 100;
                          const dash = (pct / 100) * 100;
                          const el = (
                            <circle key={room.id}
                              cx="18" cy="18" r="15.9"
                              fill="none"
                              stroke={BAR_COLORS[i % BAR_COLORS.length]}
                              strokeWidth="3.5"
                              strokeDasharray={dash + ' ' + (100 - dash)}
                              strokeDashoffset={-offset}
                            />
                          );
                          offset += dash;
                          return el;
                        });
                      })()}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <p className="font-primary text-2xl font-bold text-gray-800 leading-none">{totalRooms}</p>
                      <p className="text-[9px] text-gray-400 uppercase tracking-[1px]">Rooms</p>
                    </div>
                  </div>
                  {/* Legend */}
                  <div className="flex-1 space-y-2">
                    {rooms.map((room, i) => (
                      <div key={room.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }} />
                          <span className="text-xs text-gray-600 truncate max-w-[120px]">{room.name}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-bold text-gray-700">{room.quantity}</span>
                          <span className="text-[9px] text-gray-400">({Math.round((room.quantity / totalRooms) * 100)}%)</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Occupancy progress bar */}
                <div className="mt-5 pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[10px] font-bold uppercase tracking-[2px] text-gray-400">Current Occupancy</p>
                    <p className="text-sm font-bold text-accent">{occupancyPct}%</p>
                  </div>
                  <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-accent rounded-full transition-all duration-700" style={{ width: occupancyPct + '%' }} />
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1">{totalOccupied} of {totalRooms} rooms occupied</p>
                </div>
              </div>
            </div>

            {/* Category list table */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100">
                <p className="text-[10px] font-bold uppercase tracking-[2px] text-gray-400">Room Category Summary</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100 text-left">
                      {['Category','Price/Night','Rooms','Max Guests','Size','In-House','Upcoming','Revenue','Availability'].map(h => (
                        <th key={h} className="px-4 py-3 text-[10px] font-bold uppercase tracking-[1.5px] text-gray-400 whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {stats.map((s, i) => {
                      const available = s.room.quantity - s.occupied;
                      const availPct  = s.room.quantity > 0 ? Math.round((available / s.room.quantity) * 100) : 0;
                      return (
                        <tr key={s.room.id} className={'border-t border-gray-50 hover:bg-gray-50/60 transition-colors ' + (i%2===0?'':'bg-gray-50/30')}>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }} />
                              <span className="font-semibold text-gray-800">{s.room.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-semibold text-accent"></td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-gray-800">{s.room.quantity}</span>
                              <div className="w-12 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                <div className="h-full rounded-full" style={{ width: (s.room.quantity / maxQty * 100) + '%', backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }} />
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-600">{s.room.max_person} guests</td>
                          <td className="px-4 py-3 text-gray-600">{s.room.size} m²</td>
                          <td className="px-4 py-3">
                            <span className={'text-[10px] font-bold px-2 py-1 rounded-full ' + (s.occupied > 0 ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-400')}>{s.occupied}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={'text-[10px] font-bold px-2 py-1 rounded-full ' + (s.confirmed > 0 ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-400')}>{s.confirmed}</span>
                          </td>
                          <td className="px-4 py-3 font-semibold text-gray-700"></td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-2 bg-gray-100 rounded-full overflow-hidden">
                                <div className="h-full rounded-full transition-all"
                                  style={{ width: availPct + '%', backgroundColor: availPct > 50 ? '#10b981' : availPct > 20 ? '#f59e0b' : '#ef4444' }} />
                              </div>
                              <span className={'text-[10px] font-bold ' + (availPct > 50 ? 'text-green-600' : availPct > 20 ? 'text-amber-600' : 'text-red-500')}>{available}/{s.room.quantity}</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-gray-50 border-t-2 border-gray-200">
                      <td className="px-4 py-3 font-bold text-gray-800 text-xs uppercase tracking-wider" colSpan={2}>Total</td>
                      <td className="px-4 py-3 font-bold text-gray-800">{totalRooms}</td>
                      <td className="px-4 py-3" />
                      <td className="px-4 py-3" />
                      <td className="px-4 py-3 font-bold text-blue-700">{totalOccupied}</td>
                      <td className="px-4 py-3 font-bold text-amber-700">{stats.reduce((s,r)=>s+r.confirmed,0)}</td>
                      <td className="px-4 py-3 font-bold text-accent"></td>
                      <td className="px-4 py-3 font-bold text-green-700">{totalRooms - totalOccupied} free</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>


            {/* ── Individual Room Grid — real data from API ── */}
            {(() => {
              // physicalUnits is loaded at AdminRooms component level (see useEffect below)
              return (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[2px] text-gray-400">All Rooms — Individual Status</p>
                      <p className="text-[9px] text-gray-400 mt-0.5">Live from database · click any room to change status</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className="text-[10px] text-gray-400">{allUnits.length} rooms</p>
                      {unitsLoading && <div className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin" />}
                    </div>
                  </div>
                  {unitsError && (
                    <div className="px-5 py-3 text-xs text-red-500 bg-red-50 border-b border-red-100">{unitsError}</div>
                  )}
                  <div className="p-5 space-y-6">
                    {allUnits.length === 0 && !unitsLoading && (
                      <p className="text-center text-xs text-gray-300 py-8 font-tertiary uppercase tracking-[3px]">No physical rooms found</p>
                    )}
                    {(() => {
                      // Group units by floor, then by room type within each floor
                      const BAR_COLORS: Record<number, string> = {
                        1: '#6366f1', 2: '#0ea5e9', 3: '#f59e0b',
                        4: '#10b981', 5: '#ec4899', 6: '#8b5cf6',
                        7: '#f97316', 8: '#14b8a6',
                      };

                      const byFloor: Record<number, PhysicalRoom[]> = {};
                      allUnits.forEach(u => {
                        const f = u.floor ?? 0;
                        if (!byFloor[f]) byFloor[f] = [];
                        byFloor[f].push(u);
                      });

                      return Object.entries(byFloor)
                        .sort(([a],[b]) => Number(a) - Number(b))
                        .map(([floorStr, units]) => {
                          const floorNum = Number(floorStr);
                          const color = BAR_COLORS[floorNum] ?? '#6b7280';
                          const sortedUnits = [...units].sort((a,b) => a.room_number.localeCompare(b.room_number, undefined, { numeric: true }));
                          const firstUnit = sortedUnits[0];
                          const typeName = rooms.find(r => r.id === firstUnit?.room_type)?.name ?? 'Room';

                          return (
                            <div key={floorStr}>
                              {/* Floor header */}
                              <div className="flex items-center gap-3 mb-3">
                                <div className="w-16 shrink-0 text-center">
                                  <p className="text-[9px] font-bold uppercase tracking-[2px] text-gray-400">Floor</p>
                                  <p className="text-2xl font-primary font-bold leading-none" style={{ color }}>{floorNum || '?'}</p>
                                </div>
                                <div className="flex-1 h-px" style={{ backgroundColor: color + '40' }} />
                                <div className="shrink-0 text-right">
                                  <p className="text-[10px] font-bold text-gray-700">{typeName}</p>
                                  <p className="text-[9px] text-gray-400">{sortedUnits.length} rooms</p>
                                </div>
                              </div>

                              {/* Room badges */}
                              <div className="flex flex-wrap gap-2 ml-16">
                                {sortedUnits.map(u => {
                                  const isCheckedIn = u.is_occupied;
                                  const isBooked = !isCheckedIn && bookings.some(b =>
                                    b.roomId === u.room_type &&
                                    b.status === 'confirmed' &&
                                    b.checkIn > today
                                  );
                                  const isMaint = u.status === 'maintenance';
                                  const isOOS   = u.status === 'out_of_service';

                                  let bgColor = '#f9fafb';
                                  let txtColor = '#9ca3af';
                                  let borderColor = '#e5e7eb';
                                  let label = 'Free';

                                  if (isCheckedIn)  { bgColor = color; txtColor = '#fff'; borderColor = color; label = 'In'; }
                                  else if (isBooked){ bgColor = color + '30'; txtColor = color; borderColor = color + '80'; label = 'Bkd'; }
                                  else if (isMaint) { bgColor = '#fef3c7'; txtColor = '#d97706'; borderColor = '#fcd34d'; label = 'Mnt'; }
                                  else if (isOOS)   { bgColor = '#fee2e2'; txtColor = '#dc2626'; borderColor = '#fca5a5'; label = 'OOS'; }

                                  const tooltip = typeName + ' ' + u.room_number +
                                    (isCheckedIn ? ' — Occupied' : isBooked ? ' — Booked' : isMaint ? ' — Maintenance' : isOOS ? ' — Out of Service' : ' — Available');

                                  return (
                                    <button
                                      key={u.id}
                                      title={tooltip}
                                      onClick={() => {
                                        // Cycle status: available -> maintenance -> available
                                        if (!isCheckedIn) {
                                          const next = u.status === 'available' ? 'maintenance' : u.status === 'maintenance' ? 'out_of_service' : 'available';
                                          api.updatePhysicalUnit(u.id, { status: next })
                                            .then(() => setAllUnits(prev => prev.map(x => x.id === u.id ? { ...x, status: next } : x)))
                                            .catch(() => {});
                                        }
                                      }}
                                      className="w-12 h-12 rounded-xl flex flex-col items-center justify-center transition-all hover:scale-110 border-2 focus:outline-none"
                                      style={{ backgroundColor: bgColor, color: txtColor, borderColor }}
                                    >
                                      <span className="text-[13px] font-bold leading-none">{u.room_number}</span>
                                      <span className="text-[7px] uppercase tracking-[0.5px] mt-0.5 opacity-80">{label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        });
                    })()}

                    {/* Legend */}
                    <div className="flex flex-wrap gap-4 pt-4 border-t border-gray-100 text-[10px]">
                      {[
                        { label: 'Occupied',    bg: '#6366f1', color: '#fff',     border: '#6366f1', text: 'In'  },
                        { label: 'Booked',      bg: '#6366f130', color: '#6366f1', border: '#6366f180', text: 'Bkd' },
                        { label: 'Available',   bg: '#f9fafb', color: '#9ca3af',   border: '#e5e7eb', text: 'Free' },
                        { label: 'Maintenance', bg: '#fef3c7', color: '#d97706',   border: '#fcd34d', text: 'Mnt' },
                        { label: 'Out of Service', bg: '#fee2e2', color: '#dc2626', border: '#fca5a5', text: 'OOS' },
                      ].map(l => (
                        <div key={l.label} className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg border-2 flex items-center justify-center text-[9px] font-bold"
                            style={{ backgroundColor: l.bg, color: l.color, borderColor: l.border }}>
                            {l.text}
                          </div>
                          <span className="text-gray-500 font-medium">{l.label}</span>
                        </div>
                      ))}
                      <p className="text-gray-300 text-[9px] ml-auto self-center">Click available/maintenance rooms to cycle status</p>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        );
      })()}

      {/* ── Add / Edit Modal — tabbed ───────────────────────────────────────── */}
      {modalOpen && (() => {
        const TABS = [
          { label: 'Basic Info',   icon: FaBed },
          { label: 'Pricing',      icon: FaDollarSign },
          { label: 'Images',       icon: FaImages },
          { label: 'Facilities',   icon: FaListUl },
        ];

        // per-tab validation so Next is gated
        const tab0ok = form.name.trim().length > 0;
        const tab1ok = !!form.price && !!form.size && !!form.max_person;
        const canNext = activeTab === 0 ? tab0ok : activeTab === 1 ? tab1ok : true;
        const isLast  = activeTab === TABS.length - 1;

        return (
          <div className="fixed inset-0 z-[200] bg-black/50 backdrop-blur-sm flex items-center justify-center px-4 py-8 overflow-y-auto">
            <div className="bg-white w-full max-w-2xl shadow-2xl flex flex-col">

              {/* ── Modal header ──────────────────────────────────────────── */}
              <div className="flex items-center justify-between px-8 pt-7 pb-4 border-b border-gray-100">
                <div>
                  <h3 className="font-primary text-2xl">
                    {editId ? 'Edit Room' : 'Add New Room'}
                  </h3>
                  <p className="text-xs text-gray-400 font-tertiary uppercase tracking-[2px] mt-0.5">
                    Step {activeTab + 1} of {TABS.length} — {TABS[activeTab].label}
                  </p>
                </div>
                <button onClick={() => setModalOpen(false)} className="text-gray-300 hover:text-gray-600 transition-colors">
                  <FaTimesCircle className="text-xl" />
                </button>
              </div>

              {/* ── Tab strip ─────────────────────────────────────────────── */}
              <div className="flex border-b border-gray-100 px-8">
                {TABS.map((t, i) => {
                  const Icon = t.icon;
                  const done = i < activeTab;
                  const active = i === activeTab;
                  return (
                    <button
                      key={t.label}
                      type="button"
                      onClick={() => setActiveTab(i)}
                      className={`flex items-center gap-2 px-4 py-3 text-[11px] font-tertiary uppercase tracking-[1.5px] border-b-2 transition-colors
                        ${active  ? 'border-accent text-accent'
                        : done   ? 'border-green-400 text-green-500'
                        :          'border-transparent text-gray-400 hover:text-gray-600'}`}
                    >
                      {done
                        ? <FaCheck className="text-green-500 text-[9px]" />
                        : <Icon className="text-[10px]" />}
                      <span className="hidden sm:inline">{t.label}</span>
                      <span className="sm:hidden">{i + 1}</span>
                    </button>
                  );
                })}
              </div>

              {/* ── Tab content ───────────────────────────────────────────── */}
              <div className="px-8 py-6 space-y-5 flex-1">

                {/* TAB 0 — Basic Info */}
                {activeTab === 0 && (
                  <>
                    <div>
                      <label className={lbl}>Room Name *</label>
                      <input
                        value={form.name}
                        onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                        placeholder="e.g. Deluxe Suite"
                        className={inp}
                      />
                    </div>
                    <div>
                      <label className={lbl}>Description</label>
                      <textarea
                        value={form.description}
                        onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                        rows={4}
                        placeholder="Describe the room…"
                        className={`${inp} resize-none`}
                      />
                    </div>
                    {/* Availability toggle */}
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setForm(f => ({ ...f, is_available: !f.is_available }))}
                        className={`w-11 h-6 rounded-full transition-colors flex items-center px-1 ${form.is_available ? 'bg-green-500' : 'bg-gray-300'}`}
                      >
                        <span className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${form.is_available ? 'translate-x-5' : 'translate-x-0'}`} />
                      </button>
                      <span className="text-sm text-gray-600">
                        {form.is_available ? 'Visible & available for booking' : 'Hidden from guests'}
                      </span>
                    </div>
                  </>
                )}

                {/* TAB 1 — Pricing & Details */}
                {activeTab === 1 && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className={lbl}>Price (USD / night) *</label>
                        <NumField
                          id="room-price"
                          label="Price (USD / night) *"
                          value={form.price}
                          onChange={v => setForm(f => ({ ...f, price: v }))}
                          suffix="USD"
                          min={1}
                        />
                      </div>
                      <div>
                        <label className={lbl}>Room Size (m²) *</label>
                        <NumField
                          id="room-size"
                          label="Room Size (m²) *"
                          value={form.size}
                          onChange={v => setForm(f => ({ ...f, size: v }))}
                          suffix="m²"
                          min={1}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className={lbl}>Max Guests *</label>
                        <NumField
                          id="room-max-person"
                          label="Max Guests *"
                          value={form.max_person}
                          onChange={v => setForm(f => ({ ...f, max_person: v }))}
                          min={1}
                        />
                      </div>
                      <div>
                        <label className={lbl}>Tier</label>
                        <select
                          value={form.tier}
                          onChange={e => setForm(f => ({ ...f, tier: e.target.value as 'standard' | 'premium' }))}
                          className={inp}
                        >
                          <option value="standard">Standard</option>
                          <option value="premium">Premium</option>
                        </select>
                      </div>
                      <div>
                        <label className={lbl}>Units (quantity)</label>
                        <NumField
                          id="room-quantity"
                          label="Units (quantity)"
                          value={form.quantity}
                          onChange={v => setForm(f => ({ ...f, quantity: v }))}
                          min={1}
                        />
                      </div>
                    </div>

                    {/* Live price preview */}
                    {form.price && (
                      <div className="bg-accent/5 border border-accent/20 px-4 py-3 flex items-center justify-between">
                        <span className="text-xs text-gray-500 font-tertiary uppercase tracking-[1px]">Price per night</span>
                        <span className="font-primary text-2xl text-accent">${form.price}</span>
                      </div>
                    )}
                  </>
                )}

                {/* TAB 2 — Images */}
                {activeTab === 2 && (
                  <>
                    {/* Thumbnail + Large side by side */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className={lbl}>Thumbnail Image</label>
                        <div
                          className="relative h-36 border-2 border-dashed border-gray-200 hover:border-accent cursor-pointer overflow-hidden transition-colors group"
                          onClick={() => imgRef.current?.click()}
                        >
                          {imagePreview
                            ? <img src={imagePreview} alt="" className="w-full h-full object-cover" />
                            : <div className="flex flex-col items-center justify-center h-full gap-2 text-gray-300 group-hover:text-accent transition-colors">
                                <FaImage className="text-3xl" />
                                <span className="text-[10px] font-tertiary uppercase tracking-[1px]">Click to upload</span>
                              </div>
                          }
                          <div className="absolute bottom-1.5 right-1.5 bg-accent text-white text-[9px] font-tertiary px-2 py-0.5 flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                            <FaUpload className="text-[8px]" /> Change
                          </div>
                        </div>
                        <input ref={imgRef} type="file" accept="image/*" className="hidden" onChange={e => handleImageChange(e, 'thumb')} />
                        <p className="text-[10px] text-gray-400 mt-1">Used in room cards &amp; thumbnails</p>
                      </div>

                      <div>
                        <label className={lbl}>Hero / Large Image</label>
                        <div
                          className="relative h-36 border-2 border-dashed border-gray-200 hover:border-accent cursor-pointer overflow-hidden transition-colors group"
                          onClick={() => imgLgRef.current?.click()}
                        >
                          {imageLgPreview
                            ? <img src={imageLgPreview} alt="" className="w-full h-full object-cover" />
                            : <div className="flex flex-col items-center justify-center h-full gap-2 text-gray-300 group-hover:text-accent transition-colors">
                                <FaImage className="text-3xl" />
                                <span className="text-[10px] font-tertiary uppercase tracking-[1px]">Click to upload</span>
                              </div>
                          }
                          <div className="absolute bottom-1.5 right-1.5 bg-accent text-white text-[9px] font-tertiary px-2 py-0.5 flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                            <FaUpload className="text-[8px]" /> Change
                          </div>
                        </div>
                        <input ref={imgLgRef} type="file" accept="image/*" className="hidden" onChange={e => handleImageChange(e, 'lg')} />
                        <p className="text-[10px] text-gray-400 mt-1">Used in the room detail hero</p>
                      </div>
                    </div>

                    {/* Gallery */}
                    <div>
                      <label className={lbl}>Gallery Images</label>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {existingGallery.map(img => (
                          <div key={img.id} className="relative w-20 h-20 group">
                            <img src={img.image} alt="" className="w-full h-full object-cover border border-gray-200" />
                            <button
                              type="button"
                              onClick={() => deleteExistingGallery(img.id)}
                              className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-[9px] opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              {deletingGalleryId === img.id ? <FaSpinner className="animate-spin" /> : <FaTimes />}
                            </button>
                          </div>
                        ))}
                        {newGalleryPreviews.map((src, i) => (
                          <div key={`new-${i}`} className="relative w-20 h-20 group">
                            <img src={src} alt="" className="w-full h-full object-cover border-2 border-accent/50" />
                            <button
                              type="button"
                              onClick={() => removeNewGallery(i)}
                              className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-[9px]"
                            >
                              <FaTimes />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => galRef.current?.click()}
                          className="w-20 h-20 border-2 border-dashed border-gray-200 hover:border-accent flex flex-col items-center justify-center gap-1 text-gray-300 hover:text-accent transition-colors"
                        >
                          <FaPlus className="text-lg" />
                          <span className="text-[9px] font-tertiary uppercase">Add</span>
                        </button>
                      </div>
                      <input ref={galRef} type="file" accept="image/*" multiple className="hidden" onChange={handleGalleryAdd} />
                      <p className="text-[10px] text-gray-400">Hover saved image to remove it. Blue border = pending upload.</p>
                    </div>
                  </>
                )}

                {/* TAB 3 — Facilities */}
                {activeTab === 3 && (
                  <>
                    {facilities.length === 0 ? (
                      <div className="text-center py-10 text-gray-400">
                        <FaListUl className="text-2xl mx-auto mb-3 opacity-30" />
                        <p className="text-sm">No facilities configured yet.</p>
                        <p className="text-xs mt-1">Add facilities from the settings panel first.</p>
                      </div>
                    ) : (
                      <>
                        <p className="text-xs text-gray-400">
                          {form.facility_ids.length} of {facilities.length} selected
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {facilities.map(f => {
                            const on = form.facility_ids.includes(f.id);
                            return (
                              <button
                                key={f.id}
                                type="button"
                                onClick={() => toggleFacility(f.id)}
                                className={`flex items-center gap-2.5 px-3 py-2.5 border text-left transition-all
                                  ${on
                                    ? 'bg-accent/10 border-accent text-accent'
                                    : 'border-gray-200 text-gray-500 hover:border-accent/50 hover:text-gray-700'
                                  }`}
                              >
                                <span className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${on ? 'bg-accent border-accent' : 'border-gray-300'}`}>
                                  {on && <FaCheck className="text-white text-[8px]" />}
                                </span>
                                <span className="text-[11px] font-tertiary uppercase tracking-[1px]">{f.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </>
                )}

                {saveErr && (
                  <p className="text-red-500 text-xs bg-red-50 border border-red-200 px-3 py-2">
                    {saveErr}
                  </p>
                )}
              </div>

              {/* ── Footer nav ────────────────────────────────────────────── */}
              <div className="flex items-center justify-between px-8 pb-7 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setActiveTab(t => t - 1)}
                  disabled={activeTab === 0}
                  className="flex items-center gap-2 px-5 py-2.5 text-[11px] font-tertiary uppercase tracking-[2px] border border-gray-200 text-gray-500 hover:border-gray-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <FaChevronLeft className="text-[9px]" /> Back
                </button>

                <div className="flex gap-1.5">
                  {TABS.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveTab(i)}
                      className={`w-2 h-2 rounded-full transition-colors ${i === activeTab ? 'bg-accent' : i < activeTab ? 'bg-green-400' : 'bg-gray-200'}`}
                    />
                  ))}
                </div>

                {isLast ? (
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white rounded-xl px-6 py-2.5 text-[11px] font-tertiary uppercase tracking-[2px] shadow-sm transition-all shrink-0 disabled:opacity-60"
                  >
                    {saving ? <FaSpinner className="animate-spin text-xs" /> : <FaSave className="text-xs" />}
                    {saving ? 'Saving…' : editId ? 'Save Changes' : 'Create Room'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!canNext) {
                        setSaveErr(
                          activeTab === 0 ? 'Room name is required.'
                          : 'Price, size and max guests are required.'
                        );
                        return;
                      }
                      setSaveErr(null);
                      setActiveTab(t => t + 1);
                    }}
                    className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white rounded-xl px-6 py-2.5 text-[11px] font-tertiary uppercase tracking-[2px] shadow-sm transition-all shrink-0"
                  >
                    Next <FaChevronRight className="text-[9px]" />
                  </button>
                )}
              </div>

            </div>
          </div>
        );
      })()}

      {/* ── Delete Confirm ──────────────────────────────────────────────────── */}
      {deleteId !== null && (
        <div className="fixed inset-0 z-[200] bg-black/50 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="bg-white max-w-sm w-full p-8 shadow-2xl text-center">
            <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
              <FaTrash className="text-red-500 text-xl" />
            </div>
            <h3 className="font-primary text-xl mb-2">Delete Room?</h3>
            <p className="text-gray-500 text-sm mb-6">This permanently removes the room. Rooms with existing bookings cannot be deleted.</p>
            <div className="flex gap-3">
              <button onClick={() => handleDelete(deleteId)} disabled={deleting}
                className="flex-1 btn btn-primary bg-red-500 border-red-500 hover:bg-red-600 py-2.5 flex items-center justify-center gap-2 disabled:opacity-60">
                {deleting ? <FaSpinner className="animate-spin" /> : <FaTrash />}
                {deleting ? 'Deleting…' : 'Yes, Delete'}
              </button>
              <button onClick={() => setDeleteId(null)} className="flex-1 btn btn-secondary py-2.5">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Summary footer */}
      <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Rooms',  value: rooms.length, color: 'text-accent' },
          { label: 'Occupied Now', value: rooms.filter(r => bookings.some(b => b.roomId === r.id && (b.status === 'confirmed' || b.status === 'checked-in') && b.checkIn <= today && b.checkOut > today)).length, color: 'text-red-500' },
          { label: 'Available',    value: rooms.filter(r => r.is_available).length, color: 'text-green-500' },
          { label: 'Upcoming',     value: bookings.filter(b => (b.status === 'confirmed' || b.status === 'pending') && b.checkIn > today).length, color: 'text-blue-500' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white p-5 shadow-sm text-center">
            <p className={`font-primary text-3xl ${color}`}>{value}</p>
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mt-1">{label}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-4 mt-4 text-xs font-tertiary uppercase tracking-[2px] text-gray-400">
        <div className="flex items-center gap-1.5"><FaCheck className="text-green-500 text-[9px]" /> Available</div>
        <div className="flex items-center gap-1.5"><FaTimes className="text-red-500 text-[9px]" /> Occupied</div>
      </div>
    </div>
  );
}
