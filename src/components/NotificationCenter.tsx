/**
 * Notification Center Component
 * Real-time notifications for admin users
 */
import { useState, useEffect } from 'react';
import { 
  FaBell, FaTimes, FaCheck, FaExclamationTriangle, FaInfoCircle,
  FaCheckCircle, FaTrash, FaClock
} from 'react-icons/fa';

interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  actionUrl?: string;
  actionLabel?: string;
}

export default function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: '1',
      type: 'warning',
      title: 'Low Room Inventory',
      message: 'Only 3 rooms remaining for next weekend. Consider increasing rates.',
      timestamp: '5 minutes ago',
      read: false,
      actionUrl: '/admin/rooms',
      actionLabel: 'View Rooms'
    },
    {
      id: '2',
      type: 'info',
      title: 'New Booking Received',
      message: 'Booking #BK-2458 for Deluxe Suite from John Smith',
      timestamp: '15 minutes ago',
      read: false,
      actionUrl: '/admin/bookings',
      actionLabel: 'View Booking'
    },
    {
      id: '3',
      type: 'success',
      title: 'Backup Completed',
      message: 'Daily system backup completed successfully (2.4 MB)',
      timestamp: '1 hour ago',
      read: true
    },
    {
      id: '4',
      type: 'error',
      title: 'Payment Failed',
      message: 'Payment for booking #BK-2445 was declined. Guest notified.',
      timestamp: '2 hours ago',
      read: false,
      actionUrl: '/admin/bookings',
      actionLabel: 'View Details'
    },
    {
      id: '5',
      type: 'info',
      title: 'Staff Shift Change',
      message: 'Ahmed Yilma requested shift swap for tomorrow',
      timestamp: '3 hours ago',
      read: true,
      actionUrl: '/admin/hr-shifts',
      actionLabel: 'Approve'
    },
    {
      id: '6',
      type: 'warning',
      title: 'System Update Available',
      message: 'New version 2.1.0 is available with security updates',
      timestamp: '5 hours ago',
      read: true
    },
  ]);

  const [filterType, setFilterType] = useState<'all' | 'unread'>('all');

  const unreadCount = notifications.filter(n => !n.read).length;

  const iconMap = {
    info: { icon: FaInfoCircle, color: 'text-blue-500', bg: 'bg-blue-50' },
    success: { icon: FaCheckCircle, color: 'text-green-500', bg: 'bg-green-50' },
    warning: { icon: FaExclamationTriangle, color: 'text-yellow-500', bg: 'bg-yellow-50' },
    error: { icon: FaExclamationTriangle, color: 'text-red-500', bg: 'bg-red-50' },
  };

  const filteredNotifications = filterType === 'all' 
    ? notifications 
    : notifications.filter(n => !n.read);

  const markAsRead = (id: string) => {
    setNotifications(notifications.map(n => 
      n.id === id ? { ...n, read: true } : n
    ));
  };

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })));
  };

  const deleteNotification = (id: string) => {
    setNotifications(notifications.filter(n => n.id !== id));
  };

  const clearAll = () => {
    if (confirm('Are you sure you want to clear all notifications?')) {
      setNotifications([]);
    }
  };

  return (
    <div className="relative">
      {/* Notification Bell */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-full transition-colors"
      >
        <FaBell className="text-xl" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center font-bold animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Panel */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
          />

          {/* Panel */}
          <div className="absolute right-0 top-full mt-2 w-96 max-w-[calc(100vw-2rem)] bg-white shadow-2xl border border-gray-200 z-50 max-h-[600px] flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div>
                <h3 className="font-primary text-lg">Notifications</h3>
                <p className="text-xs text-gray-500">
                  {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <FaTimes />
              </button>
            </div>

            {/* Filter Tabs */}
            <div className="flex border-b border-gray-100">
              <button
                onClick={() => setFilterType('all')}
                className={`flex-1 px-4 py-3 text-sm font-medium transition-colors
                  ${filterType === 'all' 
                    ? 'text-accent border-b-2 border-accent bg-accent/5' 
                    : 'text-gray-600 hover:bg-gray-50'}`}
              >
                All ({notifications.length})
              </button>
              <button
                onClick={() => setFilterType('unread')}
                className={`flex-1 px-4 py-3 text-sm font-medium transition-colors
                  ${filterType === 'unread' 
                    ? 'text-accent border-b-2 border-accent bg-accent/5' 
                    : 'text-gray-600 hover:bg-gray-50'}`}
              >
                Unread ({unreadCount})
              </button>
            </div>

            {/* Actions */}
            {filteredNotifications.length > 0 && (
              <div className="p-3 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                <button
                  onClick={markAllAsRead}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                >
                  <FaCheck /> Mark all as read
                </button>
                <button
                  onClick={clearAll}
                  className="text-xs text-red-600 hover:text-red-700 font-medium flex items-center gap-1"
                >
                  <FaTrash /> Clear all
                </button>
              </div>
            )}

            {/* Notifications List */}
            <div className="flex-1 overflow-y-auto">
              {filteredNotifications.length === 0 ? (
                <div className="p-8 text-center">
                  <FaBell className="text-4xl text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">No notifications</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {filteredNotifications.map((notification) => {
                    const { icon: Icon, color, bg } = iconMap[notification.type];
                    return (
                      <div
                        key={notification.id}
                        className={`p-4 hover:bg-gray-50 transition-colors cursor-pointer relative
                          ${!notification.read ? 'bg-blue-50/30' : ''}`}
                        onClick={() => markAsRead(notification.id)}
                      >
                        {/* Unread Indicator */}
                        {!notification.read && (
                          <div className="absolute left-0 top-0 bottom-0 w-1 bg-accent" />
                        )}

                        <div className="flex gap-3">
                          {/* Icon */}
                          <div className={`w-10 h-10 rounded-full ${bg} flex items-center justify-center shrink-0`}>
                            <Icon className={color} />
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <h4 className="font-semibold text-sm text-gray-900">
                                {notification.title}
                              </h4>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteNotification(notification.id);
                                }}
                                className="text-gray-400 hover:text-red-500 transition-colors shrink-0"
                              >
                                <FaTimes className="text-xs" />
                              </button>
                            </div>

                            <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                              {notification.message}
                            </p>

                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs text-gray-400 flex items-center gap-1">
                                <FaClock className="text-[10px]" />
                                {notification.timestamp}
                              </span>

                              {notification.actionUrl && (
                                <a
                                  href={notification.actionUrl}
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-xs text-accent hover:text-accent/80 font-medium"
                                >
                                  {notification.actionLabel}
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-gray-100 bg-gray-50">
              <a
                href="/admin/notifications"
                className="block text-center text-sm text-accent hover:text-accent/80 font-medium"
                onClick={() => setIsOpen(false)}
              >
                View All Notifications
              </a>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
