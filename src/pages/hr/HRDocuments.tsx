/**
 * HRDocuments — Employee-centric Document Manager
 * Sidebar: employee list → click employee → see type-folders
 * Click folder → see files with full actions
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { useHR } from '../../context/HRContext';
import * as api from '../../api';
import type { ApiDocument } from '../../api';
import {
  FaFilePdf, FaFileWord, FaFileExcel, FaFileImage, FaFileAlt,
  FaFileArchive, FaFileCode, FaSearch, FaDownload, FaTrash,
  FaEdit, FaTh, FaList, FaUpload, FaCopy, FaShareAlt,
  FaArrowRight, FaTimes, FaEllipsisV, FaRegCheckSquare,
  FaRegSquare, FaUsers, FaCheck, FaFolder, FaFolderOpen,
  FaTags, FaInfoCircle, FaChevronLeft, FaChevronRight, FaPlus,
} from 'react-icons/fa';

// ── Doc type definitions ──────────────────────────────────────────────────────
const DOC_TYPES = [
  { key: 'contract',    label: 'Contracts',    tabC: '#93c5fd', bodyC: '#dbeafe', textC: '#1d4ed8', badge: 'bg-blue-100 text-blue-700',    folder: 'text-blue-500'    },
  { key: 'id',          label: 'ID & Permits', tabC: '#c4b5fd', bodyC: '#ede9fe', textC: '#6d28d9', badge: 'bg-purple-100 text-purple-700', folder: 'text-purple-500'  },
  { key: 'cv',          label: 'CVs / Resumes',tabC: '#6ee7b7', bodyC: '#d1fae5', textC: '#065f46', badge: 'bg-emerald-100 text-emerald-700',folder: 'text-emerald-500'},
  { key: 'certificate', label: 'Certificates', tabC: '#fcd34d', bodyC: '#fef3c7', textC: '#92400e', badge: 'bg-amber-100 text-amber-700',   folder: 'text-amber-500'   },
  { key: 'other',       label: 'Other Files',  tabC: '#d1d5db', bodyC: '#f3f4f6', textC: '#374151', badge: 'bg-gray-100 text-gray-600',     folder: 'text-gray-400'    },
];

// ── Utilities ─────────────────────────────────────────────────────────────────
const fmtSize = (b?: number | null) =>
  !b ? '-' : b < 1024 ? b + ' B' : b < 1048576 ? (b/1024).toFixed(1)+' KB' : (b/1048576).toFixed(1)+' MB';
const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' });
const initials = (n: string) =>
  n.split(' ').map(w => w[0]).slice(0,2).join('').toUpperCase();

function FileIcon({ ext, size='text-2xl' }: { ext: string; size?: string }) {
  const e = (ext ?? '').toLowerCase();
  if (e === 'pdf')                                                   return <FaFilePdf     className={`${size} text-red-500`}    />;
  if (e === 'doc'  || e === 'docx')                                  return <FaFileWord    className={`${size} text-blue-500`}   />;
  if (e === 'xls'  || e === 'xlsx')                                  return <FaFileExcel   className={`${size} text-green-600`}  />;
  if (['jpg','jpeg','png','gif','webp','svg'].includes(e))           return <FaFileImage   className={`${size} text-purple-500`} />;
  if (['zip','rar','7z','tar','gz'].includes(e))                     return <FaFileArchive className={`${size} text-orange-500`} />;
  if (['js','ts','tsx','jsx','py','json','html','css'].includes(e))  return <FaFileCode    className={`${size} text-indigo-500`} />;
  return <FaFileAlt className={`${size} text-gray-400`} />;
}

// Beautiful SVG folder card
function FolderCard({ tabC, bodyC, textC, count }: { tabC:string; bodyC:string; textC:string; count:number }) {
  return (
    <svg viewBox="0 0 120 90" className="w-full" xmlns="http://www.w3.org/2000/svg">
      <rect x="4"  y="12" width="52" height="12" rx="6" fill={tabC}  />
      <rect x="4"  y="20" width="112" height="64" rx="10" fill={bodyC} />
      <text x="60" y="62" textAnchor="middle" fontSize="28" fontWeight="bold" fill={textC} opacity="0.4">{count}</text>
    </svg>
  );
}

const inp  = 'w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent bg-white';
const btnP = 'flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl hover:bg-accent-hover transition-colors';
const btnS = 'flex items-center gap-2 border border-gray-200 text-gray-600 font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:border-gray-400 transition-colors';

// ── Modal ─────────────────────────────────────────────────────────────────────
function Modal({ title, onClose, children, width='max-w-md' }: {
  title: string; onClose: () => void; children: React.ReactNode; width?: string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative bg-white rounded-2xl shadow-2xl w-full ${width} overflow-hidden max-h-[90vh] flex flex-col`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <h3 className="font-primary text-lg text-gray-900">{title}</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 text-gray-400">
            <FaTimes />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

// ── Context menu ──────────────────────────────────────────────────────────────
function CtxMenu({ x, y, doc, onClose, onAction }: {
  x: number; y: number; doc: ApiDocument;
  onClose: () => void; onAction: (a: string, d: ApiDocument) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [onClose]);
  const items = [
    { icon: <FaDownload   />, label: 'Download',  act: 'download'             },
    { icon: <FaEdit       />, label: 'Rename',    act: 'rename'               },
    { icon: <FaCopy       />, label: 'Copy',      act: 'copy'                 },
    { icon: <FaArrowRight />, label: 'Move to',   act: 'move'                 },
    { icon: <FaShareAlt   />, label: 'Share',     act: 'share'                },
    { icon: <FaTags       />, label: 'Edit Tags', act: 'tags'                 },
    { icon: <FaInfoCircle />, label: 'Details',   act: 'detail'               },
    { icon: <FaTrash      />, label: 'Delete',    act: 'delete', danger: true },
  ];
  return (
    <div ref={ref} className="fixed z-[100] bg-white rounded-2xl shadow-2xl border border-gray-100 py-2 w-44 text-sm"
      style={{ top: y, left: x }}>
      {items.map(item => (
        <button key={item.act} onClick={() => { onAction(item.act, doc); onClose(); }}
          className={`w-full flex items-center gap-2.5 px-4 py-2 hover:bg-gray-50 text-left transition-colors ${
            (item as any).danger ? 'text-red-500 hover:bg-red-50' : 'text-gray-700'}`}>
          <span className="text-[10px] opacity-60">{item.icon}</span>
          {item.label}
        </button>
      ))}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
export default function HRDocuments() {
  const { employees } = useHR();
  const activeEmps = employees.filter(e => e.status === 'active');

  const [docs,    setDocs]    = useState<ApiDocument[]>([]);
  const [loading, setLoading] = useState(true);

  // Navigation: null = overview, number = employee selected, + selType = inside folder
  const [selEmpId, setSelEmpId] = useState<number | null>(null);
  const [selType,  setSelType]  = useState<string | null>(null);

  const [empSearch, setEmpSearch] = useState('');
  const [docSearch, setDocSearch] = useState('');
  const [view,      setView]      = useState<'grid'|'list'>('grid');
  const [selected,  setSelected]  = useState<Set<number>>(new Set());
  const [ctx,       setCtx]       = useState<{ x: number; y: number; doc: ApiDocument } | null>(null);

  // Modals
  const [showUpload, setShowUpload] = useState(false);
  const [renameDoc,  setRenameDoc]  = useState<ApiDocument | null>(null);
  const [moveDoc,    setMoveDoc]    = useState<ApiDocument | null>(null);
  const [shareDoc,   setShareDoc]   = useState<ApiDocument | null>(null);
  const [tagsDoc,    setTagsDoc]    = useState<ApiDocument | null>(null);
  const [detailDoc,  setDetailDoc]  = useState<ApiDocument | null>(null);
  const [previewDoc, setPreviewDoc] = useState<ApiDocument | null>(null);

  // Upload form
  const [upEmp,     setUpEmp]     = useState(0);
  const [upType,    setUpType]    = useState('other');
  const [upName,    setUpName]    = useState('');
  const [upDesc,    setUpDesc]    = useState('');
  const [upTags,    setUpTags]    = useState('');
  const [upFile,    setUpFile]    = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Edit state
  const [rnValue,   setRnValue]   = useState('');
  const [shareEmps, setShareEmps] = useState<Set<number>>(new Set());
  const [tagList,   setTagList]   = useState<string[]>([]);
  const [tagInput,  setTagInput]  = useState('');

  // Load
  const loadDocs = useCallback(async () => {
    setLoading(true);
    try { setDocs(await api.fetchDocuments()); } catch {}
    finally { setLoading(false); }
  }, []);
  useEffect(() => { loadDocs(); }, [loadDocs]);

  // Derived
  const selEmp    = activeEmps.find(e => e.id === selEmpId) ?? null;
  const empDocs   = selEmpId ? docs.filter(d => d.employee_id === selEmpId) : [];
  const folderDocs = empDocs.filter(d =>
    d.doc_type === selType &&
    (!docSearch || d.name.toLowerCase().includes(docSearch.toLowerCase()))
  );
  const typeCount     = (key: string) => empDocs.filter(d => d.doc_type === key).length;
  const empDocCount   = (eid: number) => docs.filter(d => d.employee_id === eid).length;
  const filteredEmps  = activeEmps.filter(e =>
    !empSearch ||
    e.name.toLowerCase().includes(empSearch.toLowerCase()) ||
    (e.departmentName ?? '').toLowerCase().includes(empSearch.toLowerCase())
  );
  const currentType = DOC_TYPES.find(t => t.key === selType);

  // Selection
  const toggleSel = (id: number) =>
    setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const selAll = () =>
    setSelected(selected.size === folderDocs.length ? new Set() : new Set(folderDocs.map(d => d.id)));

  // Actions
  const handleAction = async (act: string, doc: ApiDocument) => {
    if (act === 'preview')  { setPreviewDoc(doc); return; }
    if (act === 'download') { window.open(doc.file_url, '_blank'); return; }
    if (act === 'rename')   { setRenameDoc(doc); setRnValue(doc.name); return; }
    if (act === 'detail')   { setDetailDoc(doc); return; }
    if (act === 'copy')     { try { const nd = await api.copyDocument(doc.id); setDocs(p => [nd, ...p]); } catch {}; return; }
    if (act === 'move')     { setMoveDoc(doc); return; }
    if (act === 'share')    { setShareDoc(doc); setShareEmps(new Set(doc.shared_with ?? [])); return; }
    if (act === 'tags')     { setTagsDoc(doc); setTagList(doc.tags ?? []); return; }
    if (act === 'delete') {
      if (!confirm(`Delete "${doc.name}"?`)) return;
      try { await api.deleteDocument(doc.id); setDocs(p => p.filter(d => d.id !== doc.id)); } catch {}
    }
  };

  const doUpload = async () => {
    if (!upFile || !upEmp) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', upFile); fd.append('employee_id', String(upEmp));
      fd.append('doc_type', upType); fd.append('name', upName || upFile.name);
      fd.append('description', upDesc);
      fd.append('tags', JSON.stringify(upTags.split(',').map(t => t.trim()).filter(Boolean)));
      const nd = await api.uploadDocument(fd);
      setDocs(p => [nd, ...p]);
      setShowUpload(false); setUpFile(null); setUpName(''); setUpDesc(''); setUpTags('');
      setSelEmpId(upEmp); setSelType(upType);
    } catch {}
    setUploading(false);
  };

  const doRename = async () => {
    if (!renameDoc || !rnValue.trim()) return;
    try { const ud = await api.patchDocument(renameDoc.id, { name: rnValue.trim() }); setDocs(p => p.map(d => d.id === ud.id ? ud : d)); } catch {}
    setRenameDoc(null);
  };

  const doMove = async (docType: string) => {
    if (!moveDoc) return;
    try { const ud = await api.patchDocument(moveDoc.id, { doc_type: docType }); setDocs(p => p.map(d => d.id === ud.id ? ud : d)); } catch {}
    setMoveDoc(null);
  };

  const doShare = async () => {
    if (!shareDoc) return;
    try { const ud = await api.shareDocument(shareDoc.id, Array.from(shareEmps), shareEmps.size > 0); setDocs(p => p.map(d => d.id === ud.id ? ud : d)); } catch {}
    setShareDoc(null);
  };

  const doSaveTags = async () => {
    if (!tagsDoc) return;
    try { const ud = await api.patchDocument(tagsDoc.id, { tags: tagList }); setDocs(p => p.map(d => d.id === ud.id ? ud : d)); } catch {}
    setTagsDoc(null);
  };

  const doBulkDelete = async () => {
    if (!selected.size || !confirm(`Delete ${selected.size} files?`)) return;
    try { await api.bulkDeleteDocuments(Array.from(selected)); setDocs(p => p.filter(d => !selected.has(d.id))); setSelected(new Set()); } catch {}
  };

  const openUpload = () => {
    if (selEmpId) setUpEmp(selEmpId);
    if (selType)  setUpType(selType);
    setShowUpload(true);
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col -m-6 lg:-m-8" style={{ height: 'calc(100vh - 64px)' }}>

      {/* Header */}
      <div className="shrink-0 px-6 lg:px-8 py-5 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">HR Module</p>
            <div className="flex items-center gap-2 flex-wrap">
              {selEmpId && (
                <button onClick={() => { setSelEmpId(null); setSelType(null); }}
                  className="text-gray-400 hover:text-accent transition-colors">
                  <FaChevronLeft className="text-sm" />
                </button>
              )}
              <h1 className="font-primary text-2xl text-gray-900 flex items-center gap-2 flex-wrap">
                {!selEmpId ? (
                  <span>Document Manager</span>
                ) : !selType ? (
                  <>
                    <button onClick={() => setSelEmpId(null)} className="text-gray-400 hover:text-accent text-xl">Documents</button>
                    <FaChevronRight className="text-sm text-gray-300" />
                    <span>{selEmp?.name}</span>
                  </>
                ) : (
                  <>
                    <button onClick={() => setSelEmpId(null)} className="text-gray-400 hover:text-accent text-xl">Documents</button>
                    <FaChevronRight className="text-sm text-gray-300" />
                    <button onClick={() => setSelType(null)} className="text-gray-400 hover:text-accent text-xl">{selEmp?.name}</button>
                    <FaChevronRight className="text-sm text-gray-300" />
                    <span className={currentType?.folder}>{currentType?.label}</span>
                  </>
                )}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-wrap shrink-0">
            {[
              { l: 'Total Files', v: docs.length,        c: 'text-gray-800'    },
              { l: 'Employees',   v: activeEmps.length,  c: 'text-accent'      },
              { l: 'This Month',  v: docs.filter(d => d.uploaded_at.slice(0,7) === new Date().toISOString().slice(0,7)).length, c: 'text-emerald-600' },
            ].map(s => (
              <div key={s.l} className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2">
                <p className={`font-primary text-xl ${s.c}`}>{s.v}</p>
                <p className="text-gray-400 text-[9px] font-tertiary uppercase tracking-[1px]">{s.l}</p>
              </div>
            ))}
            <button onClick={openUpload} className={btnP}><FaUpload /> Upload File</button>
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">

        {/* Sidebar */}
        <div className="w-60 shrink-0 bg-white border-r border-gray-100 flex flex-col overflow-hidden">
          <div className="p-3 border-b border-gray-100">
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[10px]" />
              <input value={empSearch} onChange={e => setEmpSearch(e.target.value)}
                placeholder="Search employees..."
                className="pl-8 py-2 pr-3 border border-gray-200 rounded-xl text-xs w-full focus:outline-none focus:border-accent bg-gray-50" />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto py-2 px-1 space-y-0.5">
            {/* All documents */}
            <button onClick={() => { setSelEmpId(null); setSelType(null); setSelected(new Set()); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-all ${!selEmpId ? 'bg-accent/10 text-accent font-semibold' : 'hover:bg-gray-50 text-gray-700'}`}>
              <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                <FaFolder className="text-gray-400 text-xs" />
              </div>
              <div className="flex-1 text-left min-w-0">
                <p className="text-xs font-semibold truncate">All Documents</p>
                <p className="text-[10px] text-gray-400">{docs.length} files</p>
              </div>
            </button>

            <p className="px-3 pt-3 pb-1 text-[9px] font-tertiary uppercase tracking-[2px] text-gray-400">Employees</p>

            {filteredEmps.map(emp => {
              const count   = empDocCount(emp.id);
              const isAct   = selEmpId === emp.id;
              return (
                <button key={emp.id}
                  onClick={() => { setSelEmpId(emp.id); setSelType(null); setSelected(new Set()); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-all ${isAct ? 'bg-accent/10 text-accent' : 'hover:bg-gray-50 text-gray-700'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 overflow-hidden ${isAct ? 'bg-accent text-white' : 'bg-gray-100 text-gray-500'}`}>
                    {emp.photo
                      ? <img src={emp.photo} alt="" className="w-full h-full object-cover" />
                      : initials(emp.name)}
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <p className={`text-xs font-medium truncate ${isAct ? 'text-accent' : 'text-gray-800'}`}>{emp.name}</p>
                    <p className="text-[10px] text-gray-400 truncate">{emp.departmentName}</p>
                  </div>
                  {count > 0 && (
                    <span className={`text-[9px] rounded-full px-1.5 py-0.5 shrink-0 font-tertiary ${isAct ? 'bg-accent text-white' : 'bg-gray-100 text-gray-500'}`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
            {filteredEmps.length === 0 && (
              <p className="px-3 py-4 text-xs text-gray-400 italic">No employees found</p>
            )}
          </div>
        </div>

        {/* Main area */}
        <div className="flex-1 flex flex-col min-w-0 bg-gray-50 overflow-hidden">

          {/* ── View A: Overview (no employee selected) ───────────────── */}
          {!selEmpId && (
            <div className="flex-1 overflow-y-auto p-6">
              {loading ? (
                <div className="flex items-center justify-center py-32">
                  <div className="w-10 h-10 border-4 border-accent/30 border-t-accent rounded-full animate-spin" />
                </div>
              ) : (
                <>
                  <p className="text-sm text-gray-500 mb-5">Select an employee to browse their documents by type.</p>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {activeEmps.map(emp => {
                      const count = empDocCount(emp.id);
                      const breakdown = DOC_TYPES.map(t => ({
                        ...t, cnt: docs.filter(d => d.employee_id === emp.id && d.doc_type === t.key).length
                      }));
                      return (
                        <button key={emp.id} onClick={() => setSelEmpId(emp.id)}
                          className="bg-white rounded-2xl border-2 border-gray-100 hover:border-accent hover:shadow-xl p-5 text-left transition-all group">
                          <div className="flex items-center gap-3 mb-4">
                            <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center text-accent text-base font-bold shrink-0 overflow-hidden">
                              {emp.photo
                                ? <img src={emp.photo} alt="" className="w-full h-full object-cover rounded-2xl" />
                                : initials(emp.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-gray-800 truncate text-sm">{emp.name}</p>
                              <p className="text-xs text-gray-400 truncate">{emp.departmentName}</p>
                            </div>
                          </div>
                          {/* Type bar */}
                          <div className="grid grid-cols-5 gap-1 mb-3">
                            {breakdown.map(t => (
                              <div key={t.key} className="rounded-lg p-1.5 text-center bg-gray-50">
                                <p className={`text-sm font-bold ${t.cnt > 0 ? 'text-gray-700' : 'text-gray-300'}`}>{t.cnt}</p>
                                <p className="text-[8px] text-gray-400 truncate">{t.label.split(' ')[0]}</p>
                              </div>
                            ))}
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-500">{count} file{count !== 1 ? 's' : ''}</span>
                            <span className="text-[10px] font-tertiary uppercase tracking-[1px] text-accent opacity-0 group-hover:opacity-100 transition-opacity">Open →</span>
                          </div>
                        </button>
                      );
                    })}
                    <button onClick={() => setShowUpload(true)}
                      className="bg-white rounded-2xl border-2 border-dashed border-gray-200 hover:border-accent p-5 flex flex-col items-center justify-center gap-2 text-gray-300 hover:text-accent transition-all">
                      <FaPlus className="text-2xl" />
                      <p className="text-xs font-tertiary uppercase tracking-[1px]">Upload File</p>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ── View B: Employee folder cards (employee selected, no type) ── */}
          {selEmpId && !selType && (
            <div className="flex-1 overflow-y-auto p-6">
              {/* Banner */}
              <div className="bg-white rounded-2xl border border-gray-100 p-5 mb-6 flex items-center gap-5 shadow-sm">
                <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center text-accent text-xl font-bold shrink-0 overflow-hidden">
                  {selEmp?.photo
                    ? <img src={selEmp.photo} alt="" className="w-full h-full object-cover rounded-2xl" />
                    : initials(selEmp?.name ?? '')}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-primary text-2xl text-gray-900">{selEmp?.name}</p>
                  <p className="text-sm text-gray-500">{selEmp?.departmentName} · {selEmp?.employeeId}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{empDocs.length} document{empDocs.length !== 1 ? 's' : ''} total</p>
                </div>
                <button onClick={openUpload} className={btnP}><FaPlus /> Add Document</button>
              </div>

              {/* Folder cards grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
                {DOC_TYPES.map(t => {
                  const count  = typeCount(t.key);
                  const recent = empDocs
                    .filter(d => d.doc_type === t.key)
                    .sort((a, b) => new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime())[0];
                  return (
                    <button key={t.key} onClick={() => setSelType(t.key)}
                      className="bg-white rounded-2xl border-2 border-gray-100 hover:border-current hover:shadow-xl transition-all group text-left overflow-hidden">
                      <div className="px-4 pt-4 pb-2">
                        <FolderCard tabC={t.tabC} bodyC={t.bodyC} textC={t.textC} count={count} />
                      </div>
                      <div className="px-4 pb-4">
                        <p className={`font-semibold text-sm mb-0.5 ${t.folder}`}>{t.label}</p>
                        <p className="text-xs text-gray-400">{count} file{count !== 1 ? 's' : ''}</p>
                        {recent
                          ? <p className="text-[10px] text-gray-300 mt-1 truncate">Last: {fmtDate(recent.uploaded_at)}</p>
                          : <p className="text-[10px] text-gray-300 mt-1">Empty — click to add</p>}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Recent files */}
              {empDocs.length > 0 && (
                <div className="mt-8">
                  <p className="font-primary text-lg text-gray-800 mb-3">Recent Files</p>
                  <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
                    {empDocs
                      .sort((a, b) => new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime())
                      .slice(0, 5)
                      .map((doc, i) => {
                        const t = DOC_TYPES.find(x => x.key === doc.doc_type);
                        return (
                          <div key={doc.id}
                            className={`flex items-center gap-4 px-5 py-3 hover:bg-gray-50 transition-colors cursor-pointer ${i > 0 ? 'border-t border-gray-50' : ''}`}
                            onClick={() => setSelType(doc.doc_type)}>
                            <FileIcon ext={doc.file_extension} size="text-xl" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-800 truncate">{doc.name}</p>
                              <p className="text-xs text-gray-400">{fmtDate(doc.uploaded_at)} · {fmtSize(doc.file_size)}</p>
                            </div>
                            <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full ${t?.badge ?? 'bg-gray-100 text-gray-500'}`}>
                              {t?.label}
                            </span>
                            <div className="flex items-center gap-1">
                              <button onClick={e => { e.stopPropagation(); window.open(doc.file_url, '_blank'); }}
                                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-accent">
                                <FaDownload className="text-xs" />
                              </button>
                              <button onClick={e => { e.stopPropagation(); handleAction('delete', doc); }}
                                className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500">
                                <FaTrash className="text-xs" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {empDocs.length === 0 && (
                <div className="mt-12 flex flex-col items-center justify-center text-center">
                  <FaFolderOpen className="text-6xl text-gray-200 mb-4" />
                  <p className="text-gray-500 text-lg font-primary">No documents yet</p>
                  <p className="text-gray-400 text-sm mt-1 mb-4">Upload the first document for {selEmp?.name}</p>
                  <button onClick={openUpload} className={btnP}><FaUpload /> Upload Document</button>
                </div>
              )}
            </div>
          )}

          {/* ── View C: Files inside a type folder ───────────────────── */}
          {selEmpId && selType && (
            <>
              {/* Toolbar */}
              <div className="shrink-0 bg-white border-b border-gray-100 px-5 py-3 flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-1">
                  {currentType && (
                    <span className={`flex items-center gap-1.5 text-sm font-semibold ${currentType.folder}`}>
                      <FaFolderOpen /> {currentType.label}
                      <span className="text-gray-400 font-normal text-xs ml-1">({folderDocs.length} files)</span>
                    </span>
                  )}
                </div>
                <div className="relative">
                  <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[10px]" />
                  <input value={docSearch} onChange={e => setDocSearch(e.target.value)} placeholder="Search..."
                    className="pl-8 pr-7 py-2 border border-gray-200 rounded-xl text-xs w-40 focus:outline-none focus:border-accent bg-white" />
                  {docSearch && (
                    <button onClick={() => setDocSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400">
                      <FaTimes className="text-[10px]" />
                    </button>
                  )}
                </div>
                <div className="flex bg-gray-100 rounded-xl p-0.5">
                  <button onClick={() => setView('grid')} className={`p-2 rounded-xl transition-all ${view === 'grid' ? 'bg-white shadow text-accent' : 'text-gray-400 hover:text-gray-600'}`}>
                    <FaTh className="text-sm" />
                  </button>
                  <button onClick={() => setView('list')} className={`p-2 rounded-xl transition-all ${view === 'list' ? 'bg-white shadow text-accent' : 'text-gray-400 hover:text-gray-600'}`}>
                    <FaList className="text-sm" />
                  </button>
                </div>
                <button onClick={openUpload} className={btnP}><FaPlus /> Add File</button>
              </div>

              {/* Bulk action bar */}
              {selected.size > 0 && (
                <div className="shrink-0 bg-accent text-white px-5 py-2.5 flex items-center gap-4">
                  <span className="font-semibold text-xs">{selected.size} selected</span>
                  <button onClick={selAll} className="text-xs underline opacity-80">
                    {selected.size === folderDocs.length ? 'Deselect all' : 'Select all'}
                  </button>
                  <div className="ml-auto flex items-center gap-2">
                    <button onClick={doBulkDelete}
                      className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-xl text-xs transition-colors">
                      <FaTrash className="text-[10px]" /> Delete
                    </button>
                    <button onClick={() => setSelected(new Set())}
                      className="w-7 h-7 rounded-full hover:bg-white/20 flex items-center justify-center">
                      <FaTimes />
                    </button>
                  </div>
                </div>
              )}

              {/* Files */}
              <div className="flex-1 overflow-y-auto p-5">
                {folderDocs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-24 text-center">
                    {currentType && (
                      <div className="w-32 mx-auto mb-4 opacity-60">
                        <FolderCard tabC={currentType.tabC} bodyC={currentType.bodyC} textC={currentType.textC} count={0} />
                      </div>
                    )}
                    <p className="text-gray-500 text-lg font-primary">No {currentType?.label} yet</p>
                    <p className="text-gray-400 text-sm mt-1 mb-4">for {selEmp?.name}</p>
                    <button onClick={openUpload} className={btnP}><FaUpload /> Upload</button>
                  </div>
                ) : view === 'grid' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
                    {folderDocs.map(doc => {
                      const isSel = selected.has(doc.id);
                      return (
                        <div key={doc.id}
                          onContextMenu={e => { e.preventDefault(); setCtx({ x: e.clientX, y: e.clientY, doc }); }}
                          className={`group relative bg-white rounded-2xl border-2 p-4 cursor-pointer hover:shadow-lg transition-all ${isSel ? 'border-accent bg-accent/5' : 'border-gray-100 hover:border-gray-200'}`}>
                          <button onClick={e => { e.stopPropagation(); toggleSel(doc.id); }}
                            className="absolute top-2.5 left-2.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                            {isSel ? <FaRegCheckSquare className="text-accent text-base" /> : <FaRegSquare className="text-gray-300 text-base" />}
                          </button>
                          <button onClick={e => { e.stopPropagation(); setCtx({ x: e.clientX, y: e.clientY, doc }); }}
                            className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity z-10 w-6 h-6 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400">
                            <FaEllipsisV className="text-xs" />
                          </button>
                          <div className="flex flex-col items-center gap-2 pt-2" onClick={() => setDetailDoc(doc)}>
                            <div className="relative">
                              <FileIcon ext={doc.file_extension} size="text-4xl" />
                              {doc.is_shared && <FaUsers className="absolute -bottom-0.5 -right-0.5 text-[10px] text-blue-400 bg-white rounded-full" />}
                            </div>
                            <div className="w-full text-center">
                              <p className="text-xs font-semibold text-gray-800 truncate" title={doc.name}>{doc.name}</p>
                              <p className="text-[10px] text-gray-400">{fmtDate(doc.uploaded_at)}</p>
                            </div>
                            <div className="w-full flex items-center justify-between">
                              <span className="text-[9px] text-gray-400 uppercase font-tertiary">{doc.file_extension || 'file'}</span>
                              <span className="text-[9px] text-gray-400">{fmtSize(doc.file_size)}</span>
                            </div>
                            {(doc.tags ?? []).length > 0 && (
                              <div className="flex gap-1 flex-wrap w-full">
                                {doc.tags.slice(0, 2).map(t => (
                                  <span key={t} className="text-[8px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">{t}</span>
                                ))}
                                {doc.tags.length > 2 && (
                                  <span className="text-[8px] bg-gray-100 text-gray-400 px-1 rounded-full">+{doc.tags.length - 2}</span>
                                )}
                              </div>
                            )}
                          </div>
                          <div className="absolute inset-x-2 bottom-2 flex justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {[
                              { act: 'download', icon: <FaDownload />, cls: '' },
                              { act: 'rename',   icon: <FaEdit     />, cls: '' },
                              { act: 'copy',     icon: <FaCopy     />, cls: '' },
                              { act: 'delete',   icon: <FaTrash    />, cls: 'hover:text-red-500 hover:border-red-200' },
                            ].map(a => (
                              <button key={a.act} onClick={e => { e.stopPropagation(); handleAction(a.act, doc); }}
                                className={`w-7 h-7 bg-white border border-gray-200 rounded-xl flex items-center justify-center text-gray-500 hover:text-accent hover:border-accent shadow-sm transition-colors ${a.cls}`}>
                                <span className="text-[10px]">{a.icon}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                    {/* Upload shortcut */}
                    <button onClick={openUpload}
                      className="bg-white rounded-2xl border-2 border-dashed border-gray-200 hover:border-accent p-4 flex flex-col items-center justify-center gap-2 text-gray-300 hover:text-accent transition-all">
                      <FaPlus className="text-3xl" />
                      <p className="text-[10px] font-tertiary uppercase tracking-[1px]">Add File</p>
                    </button>
                  </div>
                ) : (
                  /* LIST VIEW */
                  <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 border-b border-gray-100">
                        <tr>
                          <th className="px-4 py-3 w-8">
                            <button onClick={selAll}>
                              {selected.size === folderDocs.length && folderDocs.length > 0
                                ? <FaRegCheckSquare className="text-accent" />
                                : <FaRegSquare className="text-gray-400" />}
                            </button>
                          </th>
                          {['Name', 'Size', 'Date', 'Tags', 'Actions'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[9px] font-tertiary uppercase tracking-[2px] text-gray-400">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {folderDocs.map(doc => (
                          <tr key={doc.id}
                            onContextMenu={e => { e.preventDefault(); setCtx({ x: e.clientX, y: e.clientY, doc }); }}
                            className={`border-b border-gray-50 hover:bg-gray-50 transition-colors ${selected.has(doc.id) ? 'bg-accent/5' : ''}`}>
                            <td className="px-4 py-3">
                              <button onClick={() => toggleSel(doc.id)}>
                                {selected.has(doc.id) ? <FaRegCheckSquare className="text-accent" /> : <FaRegSquare className="text-gray-300" />}
                              </button>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setDetailDoc(doc)}>
                                <FileIcon ext={doc.file_extension} size="text-xl" />
                                <div className="min-w-0">
                                  <p className="font-medium text-gray-800 truncate max-w-[220px]" title={doc.name}>{doc.name}</p>
                                  {doc.description && <p className="text-[10px] text-gray-400 truncate max-w-[220px]">{doc.description}</p>}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{fmtSize(doc.file_size)}</td>
                            <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{fmtDate(doc.uploaded_at)}</td>
                            <td className="px-4 py-3">
                              {(doc.tags ?? []).length > 0
                                ? <div className="flex gap-1 flex-wrap">{doc.tags.slice(0, 3).map(t => <span key={t} className="text-[8px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">{t}</span>)}</div>
                                : <span className="text-gray-300 text-xs">-</span>}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1">
                                <button onClick={() => window.open(doc.file_url, '_blank')} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-accent"><FaDownload className="text-xs" /></button>
                                <button onClick={() => handleAction('rename',  doc)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-accent"><FaEdit      className="text-xs" /></button>
                                <button onClick={() => handleAction('copy',    doc)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-accent"><FaCopy      className="text-xs" /></button>
                                <button onClick={() => handleAction('share',   doc)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-blue-500"><FaShareAlt className="text-xs" /></button>
                                <button onClick={() => handleAction('delete',  doc)} className="p-1.5 rounded-lg hover:bg-red-50  text-gray-400 hover:text-red-500"><FaTrash    className="text-xs" /></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

        </div>
      </div>

      {/* Context menu */}
      {ctx && <CtxMenu x={ctx.x} y={ctx.y} doc={ctx.doc} onClose={() => setCtx(null)} onAction={handleAction} />}

      {/* Upload modal */}
      {showUpload && (
        <Modal title="Upload Document" onClose={() => setShowUpload(false)} width="max-w-lg">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Employee *</label>
                <select value={upEmp} onChange={e => setUpEmp(Number(e.target.value))} className={inp}>
                  <option value={0}>Select employee</option>
                  {activeEmps.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Document Type</label>
                <select value={upType} onChange={e => setUpType(e.target.value)} className={inp}>
                  {DOC_TYPES.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Display Name</label>
              <input value={upName} onChange={e => setUpName(e.target.value)} placeholder={upFile?.name ?? 'optional'} className={inp} />
            </div>
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Description</label>
              <textarea value={upDesc} onChange={e => setUpDesc(e.target.value)} rows={2} className={inp} />
            </div>
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Tags (comma separated)</label>
              <input value={upTags} onChange={e => setUpTags(e.target.value)} placeholder="2026, original, signed" className={inp} />
            </div>
            <div>
              <label className="block text-xs font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">File *</label>
              <div onClick={() => fileRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${upFile ? 'border-accent bg-accent/5' : 'border-gray-200 hover:border-accent hover:bg-gray-50'}`}>
                <input ref={fileRef} type="file" className="hidden" onChange={e => { if (e.target.files?.[0]) setUpFile(e.target.files[0]); }} />
                {upFile ? (
                  <div className="flex items-center justify-center gap-3">
                    <FileIcon ext={upFile.name.split('.').pop() ?? ''} size="text-2xl" />
                    <div className="text-left">
                      <p className="text-sm font-medium text-gray-800">{upFile.name}</p>
                      <p className="text-xs text-gray-400">{fmtSize(upFile.size)}</p>
                    </div>
                    <button onClick={e => { e.stopPropagation(); setUpFile(null); }} className="ml-2 text-gray-400 hover:text-red-500"><FaTimes /></button>
                  </div>
                ) : (
                  <div>
                    <FaUpload className="text-3xl text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">Click to browse</p>
                    <p className="text-xs text-gray-400 mt-0.5">PDF, Word, Excel, Images, ZIP...</p>
                  </div>
                )}
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={doUpload} disabled={!upFile || !upEmp || uploading}
                className={`flex-1 ${btnP} justify-center disabled:opacity-40`}>
                {uploading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <FaUpload />}
                {uploading ? 'Uploading...' : 'Upload'}
              </button>
              <button onClick={() => setShowUpload(false)} className={btnS}>Cancel</button>
            </div>
          </div>
        </Modal>
      )}

      {/* Rename */}
      {renameDoc && (
        <Modal title="Rename Document" onClose={() => setRenameDoc(null)}>
          <div className="space-y-4">
            <input value={rnValue} onChange={e => setRnValue(e.target.value)} onKeyDown={e => e.key === 'Enter' && doRename()} className={inp} autoFocus />
            <div className="flex gap-3">
              <button onClick={doRename} className={`flex-1 ${btnP} justify-center`}>Save</button>
              <button onClick={() => setRenameDoc(null)} className={btnS}>Cancel</button>
            </div>
          </div>
        </Modal>
      )}

      {/* Move to type */}
      {moveDoc && (
        <Modal title={`Move: ${moveDoc.name}`} onClose={() => setMoveDoc(null)}>
          <div className="space-y-2">
            <p className="text-xs text-gray-500 mb-3">Move to a different document type folder:</p>
            {DOC_TYPES.filter(t => t.key !== moveDoc.doc_type).map(t => (
              <button key={t.key} onClick={() => doMove(t.key)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-200 hover:border-accent hover:bg-accent/5 transition-all">
                <div className="w-8 h-8 shrink-0">
                  <FolderCard tabC={t.tabC} bodyC={t.bodyC} textC={t.textC} count={0} />
                </div>
                <span className={`text-sm font-medium ${t.folder}`}>{t.label}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}

      {/* Share */}
      {shareDoc && (
        <Modal title={`Share: ${shareDoc.name}`} onClose={() => setShareDoc(null)} width="max-w-lg">
          <div className="space-y-3">
            <p className="text-xs text-gray-500">Select employees who can access this file:</p>
            <div className="max-h-60 overflow-y-auto space-y-1.5">
              {activeEmps.map(emp => {
                const isSel = shareEmps.has(emp.id);
                return (
                  <button key={emp.id}
                    onClick={() => setShareEmps(s => { const n = new Set(s); n.has(emp.id) ? n.delete(emp.id) : n.add(emp.id); return n; })}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border-2 transition-all ${isSel ? 'border-accent bg-accent/5' : 'border-gray-100 hover:border-gray-200'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${isSel ? 'bg-accent text-white' : 'bg-gray-100 text-gray-500'}`}>
                      {initials(emp.name)}
                    </div>
                    <div className="text-left min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{emp.name}</p>
                      <p className="text-xs text-gray-400 truncate">{emp.departmentName}</p>
                    </div>
                    {isSel && <FaCheck className="ml-auto text-accent text-xs shrink-0" />}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={doShare} className={`flex-1 ${btnP} justify-center`}>
                <FaShareAlt /> Share with {shareEmps.size} employee{shareEmps.size !== 1 ? 's' : ''}
              </button>
              <button onClick={() => setShareDoc(null)} className={btnS}>Cancel</button>
            </div>
          </div>
        </Modal>
      )}

      {/* Tags */}
      {tagsDoc && (
        <Modal title={`Tags: ${tagsDoc.name}`} onClose={() => setTagsDoc(null)}>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 min-h-[40px] p-3 border border-gray-200 rounded-xl bg-gray-50">
              {tagList.map(t => (
                <span key={t} className="flex items-center gap-1 bg-accent/10 text-accent text-xs px-2.5 py-1 rounded-full">
                  {t}
                  <button onClick={() => setTagList(l => l.filter(x => x !== t))} className="hover:text-red-500 ml-0.5">
                    <FaTimes className="text-[9px]" />
                  </button>
                </span>
              ))}
              {tagList.length === 0 && <span className="text-xs text-gray-400">No tags yet</span>}
            </div>
            <div className="flex gap-2">
              <input value={tagInput} onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => { if ((e.key === 'Enter' || e.key === ',') && tagInput.trim()) { e.preventDefault(); setTagList(l => [...new Set([...l, tagInput.trim()])]); setTagInput(''); } }}
                placeholder="Type and press Enter" className={`${inp} flex-1`} />
              <button onClick={() => { if (tagInput.trim()) { setTagList(l => [...new Set([...l, tagInput.trim()])]); setTagInput(''); } }} className={btnP}>Add</button>
            </div>
            <div className="flex gap-3">
              <button onClick={doSaveTags} className={`flex-1 ${btnP} justify-center`}>Save Tags</button>
              <button onClick={() => setTagsDoc(null)} className={btnS}>Cancel</button>
            </div>
          </div>
        </Modal>
      )}

      {/* Detail */}
      {detailDoc && (
        <Modal title="Document Details" onClose={() => setDetailDoc(null)} width="max-w-lg">
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <FileIcon ext={detailDoc.file_extension} size="text-5xl" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-800 text-lg truncate">{detailDoc.name}</p>
                <p className="text-sm text-gray-500">{detailDoc.employee_name} · {detailDoc.department}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { l: 'Type',    v: DOC_TYPES.find(t => t.key === detailDoc.doc_type)?.label ?? detailDoc.doc_type },
                { l: 'Size',    v: fmtSize(detailDoc.file_size) },
                { l: 'Uploaded',v: fmtDate(detailDoc.uploaded_at) },
                { l: 'Shared',  v: detailDoc.is_shared ? `Yes (${detailDoc.shared_with?.length ?? 0})` : 'No' },
              ].map(r => (
                <div key={r.l} className="bg-gray-50 rounded-xl px-3 py-2">
                  <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400 mb-0.5">{r.l}</p>
                  <p className="font-medium text-gray-700 truncate">{r.v}</p>
                </div>
              ))}
            </div>
            {detailDoc.description && (
              <div>
                <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400 mb-1">Description</p>
                <p className="text-sm text-gray-600">{detailDoc.description}</p>
              </div>
            )}
            {(detailDoc.tags ?? []).length > 0 && (
              <div>
                <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400 mb-1">Tags</p>
                <div className="flex flex-wrap gap-1.5">
                  {detailDoc.tags.map(t => <span key={t} className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{t}</span>)}
                </div>
              </div>
            )}
            <div className="flex gap-3 pt-2">
              <button onClick={() => window.open(detailDoc.file_url, '_blank')} className={`flex-1 ${btnP} justify-center`}>
                <FaDownload /> Download
              </button>
              <button onClick={() => { setDetailDoc(null); handleAction('rename', detailDoc); }} className={btnS}>
                <FaEdit /> Rename
              </button>
              <button onClick={() => { setDetailDoc(null); handleAction('delete', detailDoc); }}
                className="flex items-center gap-1.5 border border-red-200 text-red-500 font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-red-50 transition-colors">
                <FaTrash />
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Preview */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80" onClick={() => setPreviewDoc(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
              <div className="flex items-center gap-3">
                <FileIcon ext={previewDoc.file_extension} size="text-xl" />
                <div>
                  <p className="font-medium text-gray-800">{previewDoc.name}</p>
                  <p className="text-xs text-gray-400">{previewDoc.employee_name} · {fmtSize(previewDoc.file_size)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => window.open(previewDoc.file_url, '_blank')} className={btnP}><FaDownload /> Download</button>
                <button onClick={() => setPreviewDoc(null)} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 text-gray-400"><FaTimes /></button>
              </div>
            </div>
            <div className="flex-1 overflow-hidden">
              {['jpg','jpeg','png','gif','webp','svg'].includes(previewDoc.file_extension)
                ? <img src={previewDoc.file_url} alt={previewDoc.name} className="w-full h-full object-contain" />
                : previewDoc.file_extension === 'pdf'
                ? <iframe src={previewDoc.file_url} className="w-full h-full" title={previewDoc.name} />
                : (
                  <div className="flex flex-col items-center justify-center h-full py-16">
                    <FileIcon ext={previewDoc.file_extension} size="text-6xl" />
                    <p className="text-gray-500 mt-4">Preview not available</p>
                    <button onClick={() => window.open(previewDoc.file_url, '_blank')} className={`mt-4 ${btnP}`}>
                      <FaDownload /> Download to view
                    </button>
                  </div>
                )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
