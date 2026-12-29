/**
 * Strings Configuration Tab for AdminSettings
 * Manages email templates, SMS templates, push notifications, and support text
 */

import { FaSave, FaCheck, FaSpinner } from 'react-icons/fa';

interface StringConfig {
  hotel_description: string;
  welcome_message: string;
  checkout_message: string;
  booking_confirmation_subject: string;
  booking_confirmation_body: string;
  cancellation_email_subject: string;
  cancellation_email_body: string;
  check_in_email_subject: string;
  check_in_email_body: string;
  payment_receipt_subject: string;
  payment_receipt_body: string;
  booking_confirmation_sms: string;
  check_in_reminder_sms: string;
  checkout_reminder_sms: string;
  booking_push_title: string;
  booking_push_body: string;
  support_phone: string;
  support_email: string;
  support_hours: string;
  faq_intro_text: string;
  terms_of_service: string;
  privacy_policy: string;
  cancellation_policy: string;
  error_booking_failed: string;
  error_payment_failed: string;
  error_room_unavailable: string;
  success_booking_created: string;
  success_payment_processed: string;
}

interface Props {
  stringConfig: Partial<StringConfig>;
  setStringConfig: (config: Partial<StringConfig>) => void;
  saving: boolean;
  saved: boolean;
  onSave: () => void;
  error?: string;
}

export default function AdminSettingsStringsTab({
  stringConfig,
  setStringConfig,
  saving,
  saved,
  onSave,
  error,
}: Props) {
  const TextArea = ({ label, key: k, rows = 3, maxLength, showCount }: any) => {
    const value = (stringConfig as any)[k] || '';
    const isFull = maxLength && value.length >= maxLength;
    return (
      <div>
        <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5 flex items-center justify-between">
          <span>{label}</span>
          {showCount && <span className={`text-[9px] ${isFull ? 'text-red-500' : 'text-gray-400'}`}>{value.length}{maxLength ? `/${maxLength}` : ''}</span>}
        </label>
        <textarea
          value={value}
          onChange={e => setStringConfig({ ...stringConfig, [k]: e.target.value.slice(0, maxLength) })}
          rows={rows}
          maxLength={maxLength}
          className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition resize-none"
          placeholder={`Enter ${label.toLowerCase()}...`}
        />
      </div>
    );
  };

  const TextField = ({ label, key: k }: any) => (
    <div>
      <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">{label}</label>
      <input
        type="text"
        value={(stringConfig as any)[k] || ''}
        onChange={e => setStringConfig({ ...stringConfig, [k]: e.target.value })}
        className="w-full border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-accent transition"
      />
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Save button */}
      <div className="flex items-center justify-between p-4 bg-accent/5 border border-accent/20 rounded">
        <div>
          <p className="text-sm font-medium">All changes saved to database</p>
          <p className="text-[10px] text-gray-500 mt-1">Configuration updates are applied immediately</p>
        </div>
        <button
          onClick={onSave}
          disabled={saving}
          className={`flex items-center gap-2 px-6 py-3 font-tertiary uppercase tracking-[3px] text-xs text-white transition-all rounded
            ${saved ? 'bg-green-500' : 'bg-accent hover:bg-accent-hover'} ${saving ? 'opacity-60' : ''}`}
        >
          {saving ? (
            <><FaSpinner className="animate-spin text-sm" /> Saving...</>
          ) : saved ? (
            <><FaCheck className="text-sm" /> Saved!</>
          ) : (
            <><FaSave className="text-sm" /> Save All</>
          )}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded text-sm">{error}</div>
      )}

      {/* Hotel Branding */}
      <div className="space-y-4">
        <h3 className="font-primary text-lg border-b border-gray-100 pb-3">Hotel Branding Strings</h3>
        <TextArea label="Hotel Description" key="hotel_description" rows={4} />
        <TextArea label="Welcome Message" key="welcome_message" rows={3} />
        <TextArea label="Checkout Message" key="checkout_message" rows={3} />
      </div>

      {/* Email Templates */}
      <div className="space-y-4">
        <h3 className="font-primary text-lg border-b border-gray-100 pb-3">Email Templates</h3>
        <p className="text-[10px] text-gray-500">Use placeholders: {'{guest_name}'}, {'{booking_id}'}, {'{check_in}'}, {'{check_out}'}, etc.</p>

        <div className="grid sm:grid-cols-2 gap-5">
          <TextField label="Booking Confirmation - Subject" key="booking_confirmation_subject" />
          <TextField label="Cancellation - Subject" key="cancellation_email_subject" />
        </div>

        <TextArea label="Booking Confirmation - Body" key="booking_confirmation_body" rows={4} />
        <TextArea label="Cancellation - Body" key="cancellation_email_body" rows={4} />

        <div className="grid sm:grid-cols-2 gap-5">
          <TextField label="Check-In Email - Subject" key="check_in_email_subject" />
          <TextField label="Payment Receipt - Subject" key="payment_receipt_subject" />
        </div>

        <TextArea label="Check-In Email - Body" key="check_in_email_body" rows={4} />
        <TextArea label="Payment Receipt - Body" key="payment_receipt_body" rows={4} />
      </div>

      {/* SMS Templates */}
      <div className="space-y-4">
        <h3 className="font-primary text-lg border-b border-gray-100 pb-3">SMS Templates</h3>
        <p className="text-[10px] text-gray-500 mb-3">⚠️ Max 160 characters per message (SMS standard)</p>

        <TextArea label="Booking Confirmation SMS" key="booking_confirmation_sms" rows={2} maxLength={160} showCount />
        <TextArea label="Check-In Reminder SMS" key="check_in_reminder_sms" rows={2} maxLength={160} showCount />
        <TextArea label="Checkout Reminder SMS" key="checkout_reminder_sms" rows={2} maxLength={160} showCount />
      </div>

      {/* Push Notifications */}
      <div className="space-y-4">
        <h3 className="font-primary text-lg border-b border-gray-100 pb-3">Push Notifications</h3>

        <div className="grid sm:grid-cols-2 gap-5">
          <TextField label="Booking Push - Title" key="booking_push_title" />
        </div>
        <TextArea label="Booking Push - Body" key="booking_push_body" rows={2} />
      </div>

      {/* Support & Help */}
      <div className="space-y-4">
        <h3 className="font-primary text-lg border-b border-gray-100 pb-3">Support & Help</h3>

        <div className="grid sm:grid-cols-3 gap-5">
          <TextField label="Support Phone" key="support_phone" />
          <TextField label="Support Email" key="support_email" />
          <TextField label="Support Hours" key="support_hours" />
        </div>

        <TextArea label="FAQ Introduction Text" key="faq_intro_text" rows={3} />
      </div>

      {/* Legal */}
      <div className="space-y-4">
        <h3 className="font-primary text-lg border-b border-gray-100 pb-3">Legal & Policies</h3>

        <TextArea label="Terms of Service" key="terms_of_service" rows={4} />
        <TextArea label="Privacy Policy" key="privacy_policy" rows={4} />
        <TextArea label="Cancellation Policy" key="cancellation_policy" rows={3} />
      </div>

      {/* Error Messages */}
      <div className="space-y-4">
        <h3 className="font-primary text-lg border-b border-gray-100 pb-3">Error Messages</h3>

        <TextField label="Booking Failed" key="error_booking_failed" />
        <TextField label="Payment Failed" key="error_payment_failed" />
        <TextField label="Room Unavailable" key="error_room_unavailable" />
      </div>

      {/* Success Messages */}
      <div className="space-y-4">
        <h3 className="font-primary text-lg border-b border-gray-100 pb-3">Success Messages</h3>

        <TextField label="Booking Created" key="success_booking_created" />
        <TextField label="Payment Processed" key="success_payment_processed" />
      </div>

      {/* Save button at bottom */}
      <div className="flex gap-3 pt-6 border-t border-gray-100">
        <button
          onClick={onSave}
          disabled={saving}
          className={`flex items-center gap-2 px-8 py-3 font-tertiary uppercase tracking-[3px] text-xs text-white transition-all rounded
            ${saved ? 'bg-green-500' : 'bg-accent hover:bg-accent-hover'} ${saving ? 'opacity-60' : ''}`}
        >
          {saving ? (
            <><FaSpinner className="animate-spin text-sm" /> Saving...</>
          ) : saved ? (
            <><FaCheck className="text-sm" /> Saved!</>
          ) : (
            <><FaSave className="text-sm" /> Save Configuration</>
          )}
        </button>
        <p className="text-[10px] text-gray-500 flex items-center">All settings stored in database</p>
      </div>
    </div>
  );
}
