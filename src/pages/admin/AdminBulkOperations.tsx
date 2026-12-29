/**
 * Bulk Operations Module
 * Perform batch actions on bookings, guests, rooms, and other entities
 */
import { useState } from 'react';
import {
  FaCheckSquare, FaSquare, FaTrash, FaEdit, FaEnvelope, FaFileExport,
  FaCheck, FaTimes, FaExclamationTriangle, FaUsers, FaBed, FaCalendarCheck
} from 'react-icons/fa';

interface BulkItem {
  id: string;
  type: 'booking' | 'guest' | 'room';
  title: string;
  subtitle: string;
  status: string;
  statusColor: string;
}

type BulkAction = 'delete' | 'update-status' | 'send-email' | 'export' | 'cancel';

export default function AdminBulkOperations() {
  const [activeTab, setActiveTab] = useState<'bookings' | 'guests' | 'rooms'>('bookings');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [selectedAction, setSelectedAction] = useState<BulkAction | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  // Mock data
  const mockBookings: BulkItem[] = [
    { id: 'BK001', type: 'booking', title: 'John Doe - Deluxe Suite', subtitle: 'Check-in: 2026-07-20 | 3 nights', status: 'pending', statusColor: 'yellow' },
    { id: 'BK002', type: 'booking', title: 'Jane Smith - Standard Room', subtitle: 'Check-in: 2026-07-21 | 2 nights', status: 'confirmed', statusColor: 'green' },
    { id: 'BK003', type: 'booking', title: 'Bob Wilson - Executive Suite', subtitle: 'Check-in: 2026-07-19 | 5 nights', status: 'pending', statusColor: 'yellow' },
    { id: 'BK004', type: 'booking', title: 'Alice Brown - Deluxe Room', subtitle: 'Check-in: 2026-07-22 | 1 night', status: 'confirmed', statusColor: 'green' },
    { id: 'BK005', type: 'booking', title: 'Charlie Davis - Standard Suite', subtitle: 'Check-in: 2026-07-23 | 4 nights', status: 'pending', statusColor: 'yellow' },
  ];

  const mockGuests: BulkItem[] = [
    { id: 'G001', type: 'guest', title: 'John Doe', subtitle: 'john.doe@email.com | +251912345678', status: 'active', statusColor: 'green' },
    { id: 'G002', type: 'guest', title: 'Jane Smith', subtitle: 'jane.smith@email.com | +251923456789', status: 'active', statusColor: 'green' },
    { id: 'G003', type: 'guest', title: 'Bob Wilson', subtitle: 'bob.wilson@email.com | +251934567890', status: 'inactive', statusColor: 'gray' },
  ];

  const mockRooms: BulkItem[] = [
    { id: 'R101', type: 'room', title: 'Deluxe Suite - 101', subtitle: 'Floor 1 | 2 Beds | 45 m²', status: 'available', statusColor: 'green' },
    { id: 'R102', type: 'room', title: 'Standard Room - 102', subtitle: 'Floor 1 | 1 Bed | 30 m²', status: 'occupied', statusColor: 'blue' },
    { id: 'R201', type: 'room', title: 'Executive Suite - 201', subtitle: 'Floor 2 | 2 Beds | 60 m²', status: 'maintenance', statusColor: 'red' },
  ];

  const getCurrentItems = (): BulkItem[] => {
    switch (activeTab) {
      case 'bookings': return mockBookings;
      case 'guests': return mockGuests;
      case 'rooms': return mockRooms;
      default: return [];
    }
  };

  const items = getCurrentItems();
  const allSelected = items.length > 0 && selectedItems.length === items.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedItems([]);
    } else {
      setSelectedItems(items.map(item => item.id));
    }
  };

  const toggleItem = (id: string) => {
    setSelectedItems(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleActionSelect = (action: BulkAction) => {
    if (selectedItems.length === 0) {
      alert('Please select at least one item');
      return;
    }
    setSelectedAction(action);
    setShowConfirmDialog(true);
  };

  const executeAction = async () => {
    setIsProcessing(true);
    setShowConfirmDialog(false);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));

    const actionLabels: Record<BulkAction, string> = {
      delete: 'deleted',
      'update-status': 'updated',
      'send-email': 'sent emails to',
      export: 'exported',
      cancel: 'cancelled'
    };

    alert(`Successfully ${actionLabels[selectedAction!]} ${selectedItems.length} item(s)!`);
    
    setSelectedItems([]);
    setSelectedAction(null);
    setIsProcessing(false);
  };

  const getActionIcon = (action: BulkAction) => {
    switch (action) {
      case 'delete': return FaTrash;
      case 'update-status': return FaEdit;
      case 'send-email': return FaEnvelope;
      case 'export': return FaFileExport;
      case 'cancel': return FaTimes;
    }
  };

  const getActionColor = (action: BulkAction) => {
    switch (action) {
      case 'delete': return 'bg-red-500 hover:bg-red-600';
      case 'cancel': return 'bg-orange-500 hover:bg-orange-600';
      case 'update-status': return 'bg-blue-500 hover:bg-blue-600';
      case 'send-email': return 'bg-green-500 hover:bg-green-600';
      case 'export': return 'bg-purple-500 hover:bg-purple-600';
    }
  };

  const bulkActions: { action: BulkAction; label: string; tabs: typeof activeTab[] }[] = [
    { action: 'update-status', label: 'Update Status', tabs: ['bookings', 'guests', 'rooms'] },
    { action: 'send-email', label: 'Send Email', tabs: ['bookings', 'guests'] },
    { action: 'export', label: 'Export Selected', tabs: ['bookings', 'guests', 'rooms'] },
    { action: 'cancel', label: 'Cancel Bookings', tabs: ['bookings'] },
    { action: 'delete', label: 'Delete Selected', tabs: ['bookings', 'guests', 'rooms'] },
  ];

  const availableActions = bulkActions.filter(a => a.tabs.includes(activeTab));

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h2 className="font-primary text-3xl mb-1">Bulk Operations</h2>
        <p className="text-gray-400 text-sm">
          Perform batch actions on multiple items at once
        </p>
      </div>

      {/* Tabs */}
      <div className="bg-white shadow-sm mb-6">
        <div className="flex border-b border-gray-200">
          {[
            { key: 'bookings', label: 'Bookings', icon: FaCalendarCheck, count: mockBookings.length },
            { key: 'guests', label: 'Guests', icon: FaUsers, count: mockGuests.length },
            { key: 'rooms', label: 'Rooms', icon: FaBed, count: mockRooms.length },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => {
                setActiveTab(tab.key as typeof activeTab);
                setSelectedItems([]);
              }}
              className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors relative
                ${activeTab === tab.key
                  ? 'text-accent border-b-2 border-accent'
                  : 'text-gray-500 hover:text-gray-700'}`}
            >
              <tab.icon />
              {tab.label}
              <span className={`ml-1 px-2 py-0.5 rounded-full text-xs
                ${activeTab === tab.key ? 'bg-accent/10 text-accent' : 'bg-gray-100 text-gray-600'}`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Selection Summary & Actions */}
      <div className="bg-white shadow-sm p-6 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={toggleSelectAll}
              className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-accent transition-colors"
            >
              {allSelected ? <FaCheckSquare className="text-accent" /> : <FaSquare className="text-gray-400" />}
              {allSelected ? 'Deselect All' : 'Select All'}
            </button>
            <div className="h-6 w-px bg-gray-300" />
            <p className="text-sm text-gray-600">
              <span className="font-semibold text-accent">{selectedItems.length}</span> of{' '}
              <span className="font-semibold">{items.length}</span> selected
            </p>
          </div>

          {selectedItems.length > 0 && (
            <div className="flex items-center gap-2">
              {availableActions.map(({ action, label }) => {
                const Icon = getActionIcon(action);
                const colorClass = getActionColor(action);
                return (
                  <button
                    key={action}
                    onClick={() => handleActionSelect(action)}
                    disabled={isProcessing}
                    className={`flex items-center gap-2 px-4 py-2 text-white text-sm ${colorClass}
                      transition-colors disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <Icon />
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Items List */}
      <div className="bg-white shadow-sm">
        <div className="divide-y divide-gray-100">
          {items.map(item => {
            const isSelected = selectedItems.includes(item.id);
            return (
              <div
                key={item.id}
                onClick={() => toggleItem(item.id)}
                className={`flex items-center gap-4 p-5 cursor-pointer transition-colors
                  ${isSelected ? 'bg-accent/5 border-l-4 border-accent' : 'hover:bg-gray-50'}`}
              >
                <div className="shrink-0">
                  {isSelected ? (
                    <FaCheckSquare className="text-accent text-xl" />
                  ) : (
                    <FaSquare className="text-gray-300 text-xl" />
                  )}
                </div>

                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 mb-1">{item.title}</h4>
                  <p className="text-sm text-gray-500">{item.subtitle}</p>
                </div>

                <div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium uppercase tracking-wider
                    ${item.statusColor === 'green' ? 'bg-green-100 text-green-700' :
                      item.statusColor === 'yellow' ? 'bg-yellow-100 text-yellow-700' :
                      item.statusColor === 'blue' ? 'bg-blue-100 text-blue-700' :
                      item.statusColor === 'red' ? 'bg-red-100 text-red-700' :
                      'bg-gray-100 text-gray-700'}`}>
                    {item.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {items.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-400">No items found</p>
          </div>
        )}
      </div>

      {/* Confirmation Dialog */}
      {showConfirmDialog && selectedAction && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                <FaExclamationTriangle className="text-orange-600 text-xl" />
              </div>
              <div>
                <h3 className="font-primary text-xl mb-2">Confirm Action</h3>
                <p className="text-gray-600 text-sm">
                  You are about to perform a bulk action on{' '}
                  <span className="font-semibold text-accent">{selectedItems.length}</span> item(s).
                  This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="bg-gray-50 p-4 rounded mb-6">
              <p className="text-sm text-gray-700">
                <span className="font-semibold">Action:</span>{' '}
                {bulkActions.find(a => a.action === selectedAction)?.label}
              </p>
              <p className="text-sm text-gray-700 mt-1">
                <span className="font-semibold">Items:</span> {selectedItems.length} {activeTab}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowConfirmDialog(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <FaTimes className="inline mr-2" />
                Cancel
              </button>
              <button
                onClick={executeAction}
                className="flex-1 px-4 py-2 bg-accent text-white hover:bg-accent/90 transition-colors"
              >
                <FaCheck className="inline mr-2" />
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Processing Overlay */}
      {isProcessing && (
        <div className="fixed inset-0 bg-gray-900/70 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-8 text-center">
            <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-lg font-medium text-gray-900">Processing...</p>
            <p className="text-sm text-gray-500 mt-1">Please wait while we process your request</p>
          </div>
        </div>
      )}
    </div>
  );
}
