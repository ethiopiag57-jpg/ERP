/**
 * Data Import Module
 * Import data from external sources (Excel, CSV, JSON)
 */
import { useState, useRef } from 'react';
import {
  FaUpload, FaFileExcel, FaFileCsv, FaDatabase, FaCheckCircle,
  FaExclamationTriangle, FaTimes, FaDownload, FaEye, FaCloudUploadAlt
} from 'react-icons/fa';

interface ImportTemplate {
  id: string;
  name: string;
  description: string;
  format: string;
  icon: any;
  fields: string[];
  sampleFile: string;
}

interface ImportResult {
  success: boolean;
  recordsProcessed: number;
  recordsImported: number;
  recordsFailed: number;
  errors: string[];
}

export default function AdminDataImport() {
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const importTemplates: ImportTemplate[] = [
    {
      id: 'bookings',
      name: 'Bookings Import',
      description: 'Import booking records with guest details, dates, and room assignments',
      format: 'Excel, CSV',
      icon: FaFileExcel,
      fields: ['Guest Name', 'Email', 'Phone', 'Room Type', 'Check-in Date', 'Check-out Date', 'Total Price', 'Payment Status'],
      sampleFile: 'bookings_template.xlsx'
    },
    {
      id: 'guests',
      name: 'Guest Database',
      description: 'Import guest profiles with contact information and preferences',
      format: 'Excel, CSV',
      icon: FaDatabase,
      fields: ['Name', 'Email', 'Phone', 'Country', 'ID Type', 'ID Number', 'Preferences', 'VIP Status'],
      sampleFile: 'guests_template.xlsx'
    },
    {
      id: 'rooms',
      name: 'Room Inventory',
      description: 'Import room details, pricing, and availability',
      format: 'Excel, CSV',
      icon: FaFileCsv,
      fields: ['Room Number', 'Room Type', 'Floor', 'Size', 'Price', 'Max Guests', 'Amenities', 'Status'],
      sampleFile: 'rooms_template.csv'
    },
    {
      id: 'staff',
      name: 'Staff Records',
      description: 'Import employee information and access credentials',
      format: 'Excel, CSV',
      icon: FaDatabase,
      fields: ['Name', 'Email', 'Phone', 'Role', 'Department', 'Hire Date', 'Salary', 'Status'],
      sampleFile: 'staff_template.xlsx'
    },
    {
      id: 'restaurant',
      name: 'Menu Items',
      description: 'Import restaurant menu with pricing and categories',
      format: 'Excel, CSV, JSON',
      icon: FaFileExcel,
      fields: ['Name', 'Category', 'Description', 'Price', 'Ingredients', 'Allergens', 'Availability'],
      sampleFile: 'menu_template.xlsx'
    },
  ];

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplate(templateId);
    setUploadedFile(null);
    setImportResult(null);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadedFile(e.target.files[0]);
      setImportResult(null);
    }
  };

  const handleImport = async () => {
    if (!uploadedFile || !selectedTemplate) return;

    setIsUploading(true);
    setUploadProgress(0);

    // Simulate upload progress
    for (let i = 0; i <= 100; i += 10) {
      await new Promise(resolve => setTimeout(resolve, 200));
      setUploadProgress(i);
    }

    // Simulate import result
    const mockResult: ImportResult = {
      success: true,
      recordsProcessed: 150,
      recordsImported: 145,
      recordsFailed: 5,
      errors: [
        'Row 23: Invalid email format',
        'Row 45: Missing required field "Check-in Date"',
        'Row 78: Room number already exists',
        'Row 92: Invalid phone number format',
        'Row 134: Date format incorrect'
      ]
    };

    setImportResult(mockResult);
    setIsUploading(false);
    setUploadProgress(0);
  };

  const downloadTemplate = (templateId: string) => {
    const template = importTemplates.find(t => t.id === templateId);
    if (template) {
      alert(`Downloading ${template.sampleFile}...`);
      // In production, trigger actual file download
    }
  };

  const selectedTemplateData = importTemplates.find(t => t.id === selectedTemplate);

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h2 className="font-primary text-3xl mb-1">Data Import</h2>
        <p className="text-gray-400 text-sm">
          Import data from external files to populate your database
        </p>
      </div>

      {/* Instructions */}
      <div className="bg-blue-50 border border-blue-200 p-5 rounded-lg mb-6">
        <h3 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
          <FaExclamationTriangle />
          Important Instructions
        </h3>
        <ul className="text-sm text-blue-800 space-y-1 ml-6 list-disc">
          <li>Download the template file for your data type</li>
          <li>Fill in your data following the exact column structure</li>
          <li>Ensure all required fields are populated</li>
          <li>Use the correct date format (YYYY-MM-DD)</li>
          <li>Review your data before importing to avoid errors</li>
          <li>Backup your existing data before importing large datasets</li>
        </ul>
      </div>

      {/* Template Selection */}
      <div className="bg-white shadow-sm p-6 mb-6">
        <h3 className="font-primary text-xl mb-4">1. Select Import Template</h3>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {importTemplates.map(template => (
            <div
              key={template.id}
              onClick={() => handleTemplateSelect(template.id)}
              className={`p-5 border-2 rounded-lg cursor-pointer transition-all hover:shadow-md
                ${selectedTemplate === template.id
                  ? 'border-accent bg-accent/5'
                  : 'border-gray-200 hover:border-accent/50'}`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center
                  ${selectedTemplate === template.id ? 'bg-accent/20' : 'bg-gray-100'}`}>
                  <template.icon className={`text-2xl ${selectedTemplate === template.id ? 'text-accent' : 'text-gray-600'}`} />
                </div>
                {selectedTemplate === template.id && (
                  <FaCheckCircle className="text-accent text-xl" />
                )}
              </div>
              <h4 className="font-semibold text-gray-900 mb-1">{template.name}</h4>
              <p className="text-xs text-gray-500 mb-3">{template.description}</p>
              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <span className="text-xs text-gray-600">{template.format}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    downloadTemplate(template.id);
                  }}
                  className="text-xs text-accent hover:underline flex items-center gap-1"
                >
                  <FaDownload /> Template
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Template Details */}
      {selectedTemplateData && (
        <div className="bg-white shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-primary text-xl">2. Template Fields</h3>
            <button
              onClick={() => downloadTemplate(selectedTemplateData.id)}
              className="flex items-center gap-2 px-4 py-2 bg-accent text-white hover:bg-accent/90 transition-colors"
            >
              <FaDownload />
              Download Template
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {selectedTemplateData.fields.map((field, idx) => (
              <div key={idx} className="flex items-center gap-2 p-3 bg-gray-50 rounded">
                <FaCheckCircle className="text-green-500 text-sm shrink-0" />
                <span className="text-sm text-gray-700">{field}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* File Upload */}
      {selectedTemplate && (
        <div className="bg-white shadow-sm p-6 mb-6">
          <h3 className="font-primary text-xl mb-4">3. Upload Your File</h3>
          
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv,.json"
            onChange={handleFileSelect}
            className="hidden"
          />

          {!uploadedFile ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center cursor-pointer
                hover:border-accent hover:bg-accent/5 transition-all"
            >
              <FaCloudUploadAlt className="text-6xl text-gray-300 mx-auto mb-4" />
              <p className="text-lg font-medium text-gray-700 mb-1">Click to upload or drag and drop</p>
              <p className="text-sm text-gray-500">Excel (.xlsx, .xls), CSV (.csv), or JSON (.json)</p>
              <p className="text-xs text-gray-400 mt-2">Maximum file size: 10 MB</p>
            </div>
          ) : (
            <div className="border-2 border-accent rounded-lg p-6 bg-accent/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-lg bg-accent/20 flex items-center justify-center">
                    <FaFileExcel className="text-2xl text-accent" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{uploadedFile.name}</p>
                    <p className="text-sm text-gray-500">
                      {(uploadedFile.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowPreview(true)}
                    className="flex items-center gap-2 px-4 py-2 border border-accent text-accent hover:bg-accent/10 transition-colors"
                  >
                    <FaEye />
                    Preview
                  </button>
                  <button
                    onClick={() => setUploadedFile(null)}
                    className="flex items-center gap-2 px-4 py-2 border border-red-500 text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <FaTimes />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Import Button */}
      {uploadedFile && selectedTemplate && !importResult && (
        <div className="bg-white shadow-sm p-6 mb-6">
          <h3 className="font-primary text-xl mb-4">4. Import Data</h3>
          <button
            onClick={handleImport}
            disabled={isUploading}
            className="w-full flex items-center justify-center gap-3 bg-accent text-white px-8 py-4 text-lg
              hover:bg-accent/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FaUpload />
            {isUploading ? 'Importing...' : 'Start Import'}
          </button>

          {isUploading && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Processing...</span>
                <span className="text-sm font-semibold text-accent">{uploadProgress}%</span>
              </div>
              <div className="w-full bg-gray-200 h-3 rounded-full overflow-hidden">
                <div
                  className="bg-accent h-full transition-all duration-300 rounded-full"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Import Results */}
      {importResult && (
        <div className="bg-white shadow-sm p-6">
          <h3 className="font-primary text-xl mb-4">Import Results</h3>
          
          <div className="grid md:grid-cols-3 gap-4 mb-6">
            <div className="p-5 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-3xl font-bold text-blue-600 mb-1">{importResult.recordsProcessed}</p>
              <p className="text-sm text-blue-700">Records Processed</p>
            </div>
            <div className="p-5 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-3xl font-bold text-green-600 mb-1">{importResult.recordsImported}</p>
              <p className="text-sm text-green-700">Successfully Imported</p>
            </div>
            <div className="p-5 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-3xl font-bold text-red-600 mb-1">{importResult.recordsFailed}</p>
              <p className="text-sm text-red-700">Failed Records</p>
            </div>
          </div>

          {importResult.errors.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <FaExclamationTriangle className="text-orange-500" />
                Errors & Warnings
              </h4>
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 max-h-60 overflow-y-auto">
                <ul className="space-y-2">
                  {importResult.errors.map((error, idx) => (
                    <li key={idx} className="text-sm text-red-700 flex items-start gap-2">
                      <FaTimes className="text-red-500 mt-0.5 shrink-0" />
                      {error}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="mt-6 flex items-center gap-3">
            <button
              onClick={() => {
                setUploadedFile(null);
                setImportResult(null);
                setSelectedTemplate(null);
              }}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Import Another File
            </button>
            <button
              onClick={() => alert('Downloading error report...')}
              className="flex-1 px-6 py-3 bg-accent text-white hover:bg-accent/90 transition-colors"
            >
              <FaDownload className="inline mr-2" />
              Download Error Report
            </button>
          </div>
        </div>
      )}

      {/* Import History */}
      <div className="mt-6 bg-white shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="font-primary text-xl">Recent Imports</h3>
        </div>
        <div className="divide-y divide-gray-100">
          {[
            { type: 'Bookings', date: '2026-07-18 15:30', records: 150, success: 145, failed: 5, user: 'Admin' },
            { type: 'Guest Database', date: '2026-07-17 10:20', records: 200, success: 200, failed: 0, user: 'Admin' },
            { type: 'Room Inventory', date: '2026-07-16 14:15', records: 50, success: 48, failed: 2, user: 'Manager' },
          ].map((imp, idx) => (
            <div key={idx} className="p-5 hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <h4 className="font-semibold text-gray-900">{imp.type}</h4>
                    <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full">
                      {((imp.success / imp.records) * 100).toFixed(0)}% Success
                    </span>
                  </div>
                  <p className="text-sm text-gray-500">{imp.date} · By {imp.user}</p>
                </div>
                <div className="flex items-center gap-6 text-center">
                  <div>
                    <p className="text-lg font-bold text-blue-600">{imp.records}</p>
                    <p className="text-xs text-gray-500">Processed</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-green-600">{imp.success}</p>
                    <p className="text-xs text-gray-500">Success</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-red-600">{imp.failed}</p>
                    <p className="text-xs text-gray-500">Failed</p>
                  </div>
                  <button className="text-accent hover:text-accent/80 transition-colors">
                    <FaDownload />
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
