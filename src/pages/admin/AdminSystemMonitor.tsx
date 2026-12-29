import { useState, useEffect } from 'react';
import {
  FaServer, FaDatabase, FaChartLine, FaExclamationTriangle,
  FaCheckCircle, FaClock, FaUsers, FaShoppingCart, FaBed,
  FaUtensils, FaUserClock, FaSync, FaDownload, FaBell,
} from 'react-icons/fa';

interface SystemMetrics {
  cpu: number;
  memory: number;
  disk: number;
  activeUsers: number;
  todayBookings: number;
  todayRevenue: number;
  pendingOrders: number;
  roomsOccupied: number;
  staffOnline: number;
}

interface SystemStatus {
  api: 'healthy' | 'degraded' | 'down';
  database: 'healthy' | 'degraded' | 'down';
  email: 'healthy' | 'degraded' | 'down';
  payment: 'healthy' | 'degraded' | 'down';
  sms: 'healthy' | 'degraded' | 'down';
}

interface RecentActivity {
  id: number;
  type: 'booking' | 'checkin' | 'checkout' | 'order' | 'payment' | 'user';
  description: string;
  timestamp: string;
  user: string;
  status: 'success' | 'warning' | 'error';
}

export default function AdminSystemMonitor() {
  const [metrics, setMetrics] = useState<SystemMetrics>({
    cpu: 45,
    memory: 62,
    disk: 38,
    activeUsers: 24,
    todayBookings: 15,
    todayRevenue: 45250,
    pendingOrders: 8,
    roomsOccupied: 67,
    staffOnline: 12,
  });

  const [status, setStatus] = useState<SystemStatus>({
    api: 'healthy',
    database: 'healthy',
    email: 'healthy',
    payment: 'healthy',
    sms: 'degraded',
  });

  const [activities, setActivities] = useState<RecentActivity[]>([
    {
      id: 1,
      type: 'booking',
      description: 'New booking #BK1234 created',
      timestamp: '2 minutes ago',
      user: 'receptionist@hotel.com',
      status: 'success',
    },
    {
      id: 2,
      type: 'checkin',
      description: 'Guest checked in to Room 305',
      timestamp: '15 minutes ago',
      user: 'frontdesk@hotel.com',
      status: 'success',
    },
    {
      id: 3,
      type: 'order',
      description: 'Restaurant order #RO456 placed',
      timestamp: '23 minutes ago',
      user: 'waiter@hotel.com',
      status: 'success',
    },
    {
      id: 4,
      type: 'payment',
      description: 'Payment processing failed - retry',
      timestamp: '1 hour ago',
      user: 'system',
      status: 'warning',
    },
    {
      id: 5,
      type: 'user',
      description: 'New staff account created',
      timestamp: '2 hours ago',
      user: 'admin@hotel.com',
      status: 'success',
    },
  ]);

  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  // Simulate data refresh
  useEffect(() => {
    if (!autoRefresh) return;
    
    const interval = setInterval(() => {
      setMetrics(prev => ({
        ...prev,
        cpu: Math.max(20, Math.min(90, prev.cpu + (Math.random() - 0.5) * 10)),
        memory: Math.max(30, Math.min(95, prev.memory + (Math.random() - 0.5) * 8)),
        activeUsers: Math.max(0, prev.activeUsers + Math.floor(Math.random() * 3 - 1)),
      }));
      setLastRefresh(new Date());
    }, 5000);

    return () => clearInterval(interval);
  }, [autoRefresh]);

  const refreshData = () => {
    setLastRefresh(new Date());
    // In production, fetch from API
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-600 bg-green-50';
      case 'degraded': return 'text-yellow-600 bg-yellow-50';
      case 'down': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <FaCheckCircle className="text-green-600" />;
      case 'degraded': return <FaExclamationTriangle className="text-yellow-600" />;
      case 'down': return <FaExclamationTriangle className="text-red-600" />;
      default: return null;
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'booking': return <FaBed className="text-blue-600" />;
      case 'checkin': return <FaCheckCircle className="text-green-600" />;
      case 'checkout': return <FaClock className="text-gray-600" />;
      case 'order': return <FaUtensils className="text-orange-600" />;
      case 'payment': return <FaShoppingCart className="text-purple-600" />;
      case 'user': return <FaUsers className="text-indigo-600" />;
      default: return null;
    }
  };

  const MetricCard = ({ 
    label, 
    value, 
    suffix = '', 
    icon: Icon, 
    color = 'accent' 
  }: { 
    label: string; 
    value: number | string; 
    suffix?: string;
    icon: any;
    color?: string;
  }) => (
    <div className="bg-white p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 rounded-full bg-${color}/10 flex items-center justify-center`}>
          <Icon className={`text-${color} text-xl`} />
        </div>
      </div>
      <p className="text-2xl font-primary font-bold mb-1">
        {value}{suffix}
      </p>
      <p className="text-sm text-gray-500 font-tertiary uppercase tracking-[2px]">{label}</p>
    </div>
  );

  const ProgressBar = ({ label, value, color = 'accent' }: { label: string; value: number; color?: string }) => (
    <div>
      <div className="flex justify-between mb-2">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-sm text-gray-500">{value}%</span>
      </div>
      <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
        <div 
          className={`bg-${color} h-full transition-all duration-500`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="font-primary text-3xl mb-1">System Monitor</h2>
          <p className="text-gray-400 text-sm">
            Real-time system health, metrics, and activity monitoring
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-tertiary uppercase tracking-[2px] border transition-colors ${
              autoRefresh 
                ? 'border-accent text-accent bg-accent/5' 
                : 'border-gray-300 text-gray-600 hover:border-gray-400'
            }`}
          >
            <FaSync className={autoRefresh ? 'animate-spin' : ''} />
            {autoRefresh ? 'Auto Refresh ON' : 'Auto Refresh OFF'}
          </button>
          <button
            onClick={refreshData}
            className="flex items-center gap-2 px-4 py-2.5 text-xs font-tertiary uppercase tracking-[2px] bg-accent text-white hover:bg-accent-hover transition-colors"
          >
            <FaSync /> Refresh Now
          </button>
        </div>
      </div>

      {/* Last Refresh Time */}
      <div className="bg-blue-50 border border-blue-200 px-4 py-2 mb-6 flex items-center gap-2 text-sm text-blue-800">
        <FaClock />
        <span>Last updated: {lastRefresh.toLocaleTimeString()}</span>
      </div>

      {/* System Status */}
      <div className="bg-white shadow-sm p-6 mb-6">
        <h3 className="font-primary text-xl mb-4 flex items-center gap-2">
          <FaServer /> System Status
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Object.entries(status).map(([key, value]) => (
            <div 
              key={key}
              className={`p-4 rounded border ${getStatusColor(value)}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium capitalize">{key}</span>
                {getStatusIcon(value)}
              </div>
              <p className="text-xs uppercase tracking-wide font-bold">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Resource Usage */}
      <div className="bg-white shadow-sm p-6 mb-6">
        <h3 className="font-primary text-xl mb-4 flex items-center gap-2">
          <FaChartLine /> Resource Usage
        </h3>
        <div className="space-y-4">
          <ProgressBar label="CPU Usage" value={metrics.cpu} color="blue-500" />
          <ProgressBar label="Memory Usage" value={metrics.memory} color="purple-500" />
          <ProgressBar label="Disk Usage" value={metrics.disk} color="green-500" />
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
        <MetricCard 
          label="Active Users"
          value={metrics.activeUsers}
          icon={FaUsers}
          color="blue-500"
        />
        <MetricCard 
          label="Today's Bookings"
          value={metrics.todayBookings}
          icon={FaBed}
          color="green-500"
        />
        <MetricCard 
          label="Today's Revenue"
          value={metrics.todayRevenue.toLocaleString()}
          suffix=" ETB"
          icon={FaShoppingCart}
          color="purple-500"
        />
        <MetricCard 
          label="Pending Orders"
          value={metrics.pendingOrders}
          icon={FaUtensils}
          color="orange-500"
        />
        <MetricCard 
          label="Rooms Occupied"
          value={`${metrics.roomsOccupied}%`}
          icon={FaBed}
          color="indigo-500"
        />
        <MetricCard 
          label="Staff Online"
          value={metrics.staffOnline}
          icon={FaUserClock}
          color="teal-500"
        />
      </div>

      {/* Recent Activity */}
      <div className="bg-white shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-primary text-xl flex items-center gap-2">
            <FaBell /> Recent Activity
          </h3>
          <button className="text-sm text-accent hover:underline">View All</button>
        </div>
        <div className="space-y-3">
          {activities.map(activity => (
            <div 
              key={activity.id}
              className="flex items-start gap-4 p-4 border border-gray-100 hover:bg-gray-50 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                {getActivityIcon(activity.type)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{activity.description}</p>
                <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                  <span>{activity.user}</span>
                  <span>•</span>
                  <span>{activity.timestamp}</span>
                </div>
              </div>
              <div>
                <span className={`inline-block px-2 py-1 text-xs rounded ${
                  activity.status === 'success' ? 'bg-green-100 text-green-700' :
                  activity.status === 'warning' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  {activity.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Export Section */}
      <div className="mt-6 bg-gray-50 border border-gray-200 p-6">
        <h3 className="font-primary text-lg mb-4">Export System Logs</h3>
        <div className="flex flex-wrap gap-3">
          <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-300 text-sm hover:bg-gray-50 transition-colors">
            <FaDownload /> Export Activity Log
          </button>
          <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-300 text-sm hover:bg-gray-50 transition-colors">
            <FaDownload /> Export System Metrics
          </button>
          <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-300 text-sm hover:bg-gray-50 transition-colors">
            <FaDownload /> Export Error Log
          </button>
        </div>
      </div>
    </div>
  );
}
