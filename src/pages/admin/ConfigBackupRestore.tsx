/**
 * Configuration Backup & Restore System
 * Allows admins to backup and restore all system configurations
 */
import { useState } from 'react';
import { 
  FaDownload, FaUpload, FaHistory, FaTrash, FaCheck, 
  FaClock, FaExclamationTriangle, FaServer, FaShieldAlt
} from 'react-icons/fa';

interface Backup {
  id: string;
  name: string;
  timestamp: string;
  size: string;
  type: 'manual' | 'automatic';
  configurations: string[];
  createdBy: string;
}

export default function ConfigBackupRestore() {
  const [backups, setBackups] = useState<Backup[]>([
    {
      id: '1',
      name: 'Full System Backup - Pre HR Update',
      timestamp: '2026-07-18 14:30:00',
      size: '2.4 MB',
      type: 'manual',
      configurations: ['System Settings', 'HR Config', 'Restaurant Config', 'Front Office Config'],
      createdBy: 'Admin User'
    },
    {
      id: '2',
      name: 'Automatic Daily Backup',
      timestamp: '2026-07-18 00:00:00',
      size: '2.3 MB',
      type: 'automatic',
      configurations: ['System Settings', 'HR Config', 'Restaurant Config', 'Front Office Config'],
      createdBy: 'System'
    },
    {
      id: '3',
      name: 'Full System Backup - Pre Restaurant Update',
      timestamp: '2026-07-17 16:45:00',
      size: '2.2 MB',
      type: 'manual',
      configurations: ['System Settings', 'HR Config', 'Restaurant Config'],
      createdBy: 'Admin User'
    },
  ]);

  const [selectedBackup, setSelectedBackup] = useState<string | null>(null);
  const [backupName, setBackupName] = useState('');
  const [selectedConfigs, setSelectedConfigs] = useState<string[]>([
    'System Settings',
    'HR Config',
    'Restaurant Config',
    'Front Office Config'
  ]);
  const [showCreateBackup, setShowCreateBackup] = useState(false);
  const [showRestoreModal, setShowRestoreModal] = useState(false);

  const configOptions = [
    'System Settings',
    'HR Configuration',
    'Restaurant Configuration',
    'Front Office Configuration',
    'Role Permissions',
    'User Accounts'
  ];

  const createBackup = () => {
    if (!backupName.trim()) {
      alert('Please enter a backup name');
      return;
    }

    const newBackup: Backup = {
      id: Date.now().toString(),
      name: backupName,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      size: '2.5 MB',
      type: 'manual',
      configurations: selectedConfigs,
      createdBy: 'Admin User'
    };

    setBackups([newBackup, ...backups]);
    setBackupName('');
    setShowCreateBackup(false);
    alert('Backup created successfully!');
  };

  const restoreBackup = () => {
    if (!selectedBackup) return;
    
    const backup = backups.find(b => b.id === selectedBackup);
    if (backup) {
      alert(`Restoring backup: ${backup.name}\n\nThis will restore:\n${backup.configurations.join('\n')}\n\nThis action cannot be undone!`);
      setShowRestoreModal(false);
      setSelectedBackup(null);
    }
  };

  const deleteBackup = (id: string) => {
    if (confirm('Are you sure you want to delete this backup? This action cannot be undone.')) {
      setBackups(backups.filter(b => b.id !== id));
      alert('Backup deleted successfully');
    }
  };

  const downloadBackup = (backup: Backup) => {
    // Create backup data
    const backupData = {
      metadata: {
        name: backup.name,
        timestamp: backup.timestamp,
        version: '1.0',
        hotel: 'Bloom Addis Hotel'
      },
      configurations: backup.configurations.map(config => ({
        name: config,
        data: {} // In production, this would contain actual config data
      }))
    };

    // Create and download file
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-${backup.id}-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="font-primary text-3xl mb-1">Backup & Restore</h2>
          <p className="text-gray-400 text-sm">
            Manage configuration backups and restore previous versions
          </p>
        </div>
        <button
          onClick={() => setShowCreateBackup(true)}
          className="flex items-center gap-2 bg-accent text-white px-6 py-3 hover:bg-accent/90 transition-colors"
        >
          <FaDownload /> Create Backup
        </button>
      </div>

      {/* Info Cards */}
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        <div className="bg-blue-50 border border-blue-200 p-5">
          <div className="flex items-start gap-3">
            <FaServer className="text-blue-600 text-xl shrink-0 mt-1" />
            <div>
              <h4 className="font-semibold text-blue-900 mb-1">Automated Backups</h4>
              <p className="text-sm text-blue-700">
                System automatically creates daily backups at midnight
              </p>
            </div>
          </div>
        </div>

        <div className="bg-green-50 border border-green-200 p-5">
          <div className="flex items-start gap-3">
            <FaShieldAlt className="text-green-600 text-xl shrink-0 mt-1" />
            <div>
              <h4 className="font-semibold text-green-900 mb-1">Secure Storage</h4>
              <p className="text-sm text-green-700">
                All backups are encrypted and stored securely
              </p>
            </div>
          </div>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 p-5">
          <div className="flex items-start gap-3">
            <FaExclamationTriangle className="text-yellow-600 text-xl shrink-0 mt-1" />
            <div>
              <h4 className="font-semibold text-yellow-900 mb-1">Restore Caution</h4>
              <p className="text-sm text-yellow-700">
                Restoring will overwrite current configurations
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Create Backup Modal */}
      {showCreateBackup && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100">
              <h3 className="font-primary text-2xl">Create New Backup</h3>
              <p className="text-sm text-gray-500 mt-1">
                Select configurations to include in the backup
              </p>
            </div>

            <div className="p-6 space-y-6">
              {/* Backup Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Backup Name *
                </label>
                <input
                  type="text"
                  value={backupName}
                  onChange={(e) => setBackupName(e.target.value)}
                  placeholder="e.g., Pre-Migration Backup"
                  className="w-full px-4 py-2 border border-gray-300 focus:outline-none focus:border-accent"
                />
              </div>

              {/* Configuration Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Configurations to Backup
                </label>
                <div className="space-y-2">
                  {configOptions.map((config) => (
                    <label key={config} className="flex items-center gap-3 p-3 bg-gray-50 hover:bg-gray-100 cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        checked={selectedConfigs.includes(config)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedConfigs([...selectedConfigs, config]);
                          } else {
                            setSelectedConfigs(selectedConfigs.filter(c => c !== config));
                          }
                        }}
                        className="w-4 h-4 text-accent"
                      />
                      <span className="text-sm text-gray-700">{config}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-100 flex items-center justify-end gap-3">
              <button
                onClick={() => setShowCreateBackup(false)}
                className="px-6 py-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={createBackup}
                disabled={!backupName.trim() || selectedConfigs.length === 0}
                className="flex items-center gap-2 bg-accent text-white px-6 py-2 hover:bg-accent/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FaCheck /> Create Backup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Restore Modal */}
      {showRestoreModal && selectedBackup && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full">
            <div className="p-6 border-b border-gray-100">
              <h3 className="font-primary text-2xl text-red-600 flex items-center gap-2">
                <FaExclamationTriangle /> Confirm Restore
              </h3>
            </div>

            <div className="p-6">
              <p className="text-gray-700 mb-4">
                Are you sure you want to restore this backup? This will overwrite your current configurations and cannot be undone.
              </p>
              <div className="bg-gray-50 p-4 rounded">
                <p className="text-sm font-medium text-gray-900 mb-2">
                  {backups.find(b => b.id === selectedBackup)?.name}
                </p>
                <p className="text-xs text-gray-500">
                  Created: {backups.find(b => b.id === selectedBackup)?.timestamp}
                </p>
              </div>
            </div>

            <div className="p-6 border-t border-gray-100 flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  setShowRestoreModal(false);
                  setSelectedBackup(null);
                }}
                className="px-6 py-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={restoreBackup}
                className="flex items-center gap-2 bg-red-600 text-white px-6 py-2 hover:bg-red-700 transition-colors"
              >
                <FaUpload /> Restore Backup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Backups List */}
      <div className="bg-white shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="font-primary text-xl">Available Backups</h3>
          <p className="text-xs text-gray-500 mt-1">
            {backups.length} backup{backups.length !== 1 ? 's' : ''} available
          </p>
        </div>

        <div className="divide-y divide-gray-100">
          {backups.map((backup) => (
            <div key={backup.id} className="p-6 hover:bg-gray-50 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h4 className="font-semibold text-gray-900">{backup.name}</h4>
                    <span className={`text-xs font-tertiary uppercase tracking-[1px] px-2 py-1
                      ${backup.type === 'manual' 
                        ? 'bg-blue-100 text-blue-700' 
                        : 'bg-green-100 text-green-700'}`}>
                      {backup.type}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-gray-500 mb-3">
                    <span className="flex items-center gap-1">
                      <FaClock /> {backup.timestamp}
                    </span>
                    <span>Size: {backup.size}</span>
                    <span>By: {backup.createdBy}</span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {backup.configurations.map((config) => (
                      <span key={config} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                        {config}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => downloadBackup(backup)}
                    className="p-2 text-blue-600 hover:bg-blue-50 transition-colors rounded"
                    title="Download"
                  >
                    <FaDownload />
                  </button>
                  <button
                    onClick={() => {
                      setSelectedBackup(backup.id);
                      setShowRestoreModal(true);
                    }}
                    className="p-2 text-green-600 hover:bg-green-50 transition-colors rounded"
                    title="Restore"
                  >
                    <FaUpload />
                  </button>
                  <button
                    onClick={() => deleteBackup(backup.id)}
                    className="p-2 text-red-600 hover:bg-red-50 transition-colors rounded"
                    title="Delete"
                  >
                    <FaTrash />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
