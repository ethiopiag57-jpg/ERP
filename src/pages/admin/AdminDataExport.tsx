/**
 * Advanced Data Export & Reporting Module
 * Export data in multiple formats with custom filters
 */
import { useState } from 'react';
import { 
  FaDownload, FaFileExcel, FaFilePdf, FaFileCsv, FaDatabase,
  FaCalendarAlt, FaFilter, FaCheckCircle, FaClock
} from 'react-icons/fa';

interface ExportOption {
  id: string;
  name: string;
  description: string;
  icon: any;
  format: 'excel' | 'pdf' | 'csv' | 'json';
  dataType: string;
}

export default function AdminDataExport() {
  const [selectedExports, setSelectedExports] = useState<string[]>([]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  const exportOptions: ExportOption[] = [
    {
      id: 'bookings',
      name: 'Bookings Report',
      description: 'All bookings with guest details, payment status, and dates',
      icon: FaCalendarAlt,
      format: 'excel',
      dataType: 'bookings'
    },
    {
      id: 'guests',
      name: 'Guest Database',
      description: 'Complete guest information including contact details and history',
      icon: FaDatabase,
      format: 'excel',
      dataType: 'guests'
    },
    {
      id: 'revenue',
      name: 'Revenue Report',
      description: 'Financial summary with revenue breakdown by room type and service',
      icon: FaFileExcel,
      format: 'excel',
      dataType: 'revenue'
    },
    {
      id: 'occupancy',
      name: 'Occupancy Analysis',
      description: 'Room occupancy rates, trends, and forecasts',
      icon: FaFileCsv,
      format: 'csv',
      dataType: 'occupancy'
    },
    {
      id: 'staff',
      name: 'Staff Report',
      description: 'Employee data, attendance, and performance metrics',
      icon: FaDatabase,
      format: 'excel',
      dataType: 'staff'
    },
    {
      id: 'restaurant',
      name: 'Restaurant Sales',
      description: 'Restaurant orders, menu performance, and sales data',
      icon: FaFileExcel,
      format: 'excel',
      dataType: 'restaurant'
    },
    {
      id: 'audit',
      name: 'Audit Logs',
      description: 'Complete system activity logs and user actions',
      icon: FaFileCsv,
      format: 'csv',
      dataType: 'audit'
    },
    {
      id: 'financial',
      name: 'Financial Statement',
      description: 'Comprehensive financial report with P&L, balance sheet',
      icon: FaFilePdf,
      format: 'pdf',
      dataType: 'financial'
    },
  ];

  const toggleExport = (id: string) => {
    setSelectedExports(prev =>
      prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id]
    );
  };

  const handleExport = async () => {
    if (selectedExports.length === 0) {
      alert('Please select at least one report to export');
      return;
    }

    setIsExporting(true);
    setExportProgress(0);

    // Simulate export process
    for (let i = 0; i <= 100; i += 10) {
      await new Promise(resolve => setTimeout(resolve, 200));
      setExportProgress(i);
    }

    // Create mock files
    selectedExports.forEach(exportId => {
      const option = exportOptions.find(o => o.id === exportId);
      if (option) {
        const blob = new Blob([`Mock ${option.name} data`], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${option.name}_${new Date().toISOString().split('T')[0]}.${option.format}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    });

    setIsExporting(false);
    setExportProgress(0);
    alert(`Successfully exported ${selectedExports.length} report(s)!`);
  };

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'excel': return FaFileExcel;
      case 'pdf': return FaFilePdf;
      case 'csv': return FaFileCsv;
      default: return FaDatabase;
    }
  };

  const getFormatColor = (format: string) => {
    switch (format) {
      case 'excel': return 'text-green-600';
      case 'pdf': return 'text-red-600';
      case 'csv': return 'text-blue-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h2 className="font-primary text-3xl mb-1">Data Export & Reports</h2>
        <p className="text-gray-400 text-sm">
          Export comprehensive reports and data in multiple formats
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white shadow-sm p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <FaFilter className="text-accent" />
          <h3 className="font-primary text-xl">Export Filters</h3>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              From Date
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 focus:outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              To Date
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 focus:outline-none focus:border-accent"
            />
          </div>
        </div>

        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
          <p className="text-sm text-blue-700">
            💡 <strong>Tip:</strong> Leave date fields empty to export all available data
          </p>
        </div>
      </div>

      {/* Export Options */}
      <div className="bg-white shadow-sm p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <FaDatabase className="text-accent" />
            <h3 className="font-primary text-xl">Select Reports</h3>
          </div>
          <span className="text-sm text-gray-500">
            {selectedExports.length} selected
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {exportOptions.map((option) => {
            const FormatIcon = getFormatIcon(option.format);
            const isSelected = selectedExports.includes(option.id);

            return (
              <div
                key={option.id}
                onClick={() => toggleExport(option.id)}
                className={`p-5 border-2 rounded-lg cursor-pointer transition-all hover:shadow-md
                  ${isSelected 
                    ? 'border-accent bg-accent/5' 
                    : 'border-gray-200 hover:border-accent/50'}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center
                      ${isSelected ? 'bg-accent/20' : ''}`}>
                      <option.icon className={`text-xl ${isSelected ? 'text-accent' : 'text-gray-600'}`} />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-1">{option.name}</h4>
                      <p className="text-xs text-gray-500">{option.description}</p>
                    </div>
                  </div>
                  {isSelected && (
                    <FaCheckCircle className="text-accent text-xl shrink-0" />
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <div className="flex items-center gap-2">
                    <FormatIcon className={`text-sm ${getFormatColor(option.format)}`} />
                    <span className="text-xs font-medium text-gray-600 uppercase">
                      {option.format}
                    </span>
                  </div>
                  <span className="text-xs text-gray-400">{option.dataType}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Export Progress */}
      {isExporting && (
        <div className="bg-white shadow-sm p-6 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <FaClock className="text-accent animate-spin" />
            <h3 className="font-primary text-xl">Exporting Reports...</h3>
          </div>
          <div className="w-full bg-gray-200 h-3 rounded-full overflow-hidden">
            <div 
              className="bg-accent h-full transition-all duration-300 rounded-full"
              style={{ width: `${exportProgress}%` }}
            />
          </div>
          <p className="text-sm text-gray-500 mt-2 text-center">{exportProgress}%</p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-between bg-white shadow-sm p-6">
        <div>
          <p className="text-sm text-gray-600">
            {selectedExports.length} report(s) selected
          </p>
          {dateFrom && dateTo && (
            <p className="text-xs text-gray-400 mt-1">
              Date range: {dateFrom} to {dateTo}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setSelectedExports([])}
            className="px-6 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            disabled={selectedExports.length === 0}
          >
            Clear Selection
          </button>
          <button
            onClick={() => setSelectedExports(exportOptions.map(o => o.id))}
            className="px-6 py-2 border border-accent text-accent hover:bg-accent/10 transition-colors"
          >
            Select All
          </button>
          <button
            onClick={handleExport}
            disabled={selectedExports.length === 0 || isExporting}
            className="flex items-center gap-2 bg-accent text-white px-8 py-2 hover:bg-accent/90 
              transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FaDownload />
            {isExporting ? 'Exporting...' : 'Export Reports'}
          </button>
        </div>
      </div>

      {/* Export History */}
      <div className="mt-6 bg-white shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="font-primary text-xl">Recent Exports</h3>
        </div>
        <div className="p-6">
          <div className="space-y-3">
            {[
              { name: 'Bookings Report', date: '2026-07-18 14:30', format: 'excel', size: '2.4 MB' },
              { name: 'Revenue Report', date: '2026-07-17 16:20', format: 'excel', size: '1.8 MB' },
              { name: 'Guest Database', date: '2026-07-17 10:15', format: 'csv', size: '850 KB' },
            ].map((exp, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 rounded hover:bg-gray-100 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded bg-white flex items-center justify-center">
                    {exp.format === 'excel' ? <FaFileExcel className="text-green-600" /> : <FaFileCsv className="text-blue-600" />}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{exp.name}</p>
                    <p className="text-xs text-gray-500">{exp.date}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-500">{exp.size}</span>
                  <button className="text-accent hover:text-accent/80 transition-colors">
                    <FaDownload />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
