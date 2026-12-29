/**
 * Advanced Analytics Dashboard for Admin
 * Real-time metrics, charts, and business intelligence
 */
import { useState, useEffect } from 'react';
import { 
  FaChartLine, FaUsers, FaBed, FaDollarSign, FaCalendarAlt,
  FaArrowUp, FaArrowDown, FaChartPie, FaChartBar, FaDownload,
  FaClock, FaPercentage, FaStar, FaUtensils
} from 'react-icons/fa';

interface MetricCard {
  title: string;
  value: string | number;
  change: number;
  icon: any;
  color: string;
  trend: 'up' | 'down';
}

interface ChartData {
  label: string;
  value: number;
  color?: string;
}

export default function AdminAnalyticsDashboard() {
  const [timeRange, setTimeRange] = useState<'today' | 'week' | 'month' | 'year'>('month');
  const [loading, setLoading] = useState(false);

  // Mock data - replace with real API calls
  const metrics: MetricCard[] = [
    { 
      title: 'Total Revenue', 
      value: '2,458,500 ETB', 
      change: 12.5, 
      icon: FaDollarSign, 
      color: 'bg-green-500',
      trend: 'up'
    },
    { 
      title: 'Occupancy Rate', 
      value: '87.5%', 
      change: 5.2, 
      icon: FaBed, 
      color: 'bg-blue-500',
      trend: 'up'
    },
    { 
      title: 'Guest Satisfaction', 
      value: '4.8/5.0', 
      change: 0.3, 
      icon: FaStar, 
      color: 'bg-yellow-500',
      trend: 'up'
    },
    { 
      title: 'Active Bookings', 
      value: 156, 
      change: -3.2, 
      icon: FaCalendarAlt, 
      color: 'bg-purple-500',
      trend: 'down'
    },
    { 
      title: 'Total Guests', 
      value: 1243, 
      change: 8.7, 
      icon: FaUsers, 
      color: 'bg-indigo-500',
      trend: 'up'
    },
    { 
      title: 'Avg. Stay Duration', 
      value: '3.5 days', 
      change: 0.5, 
      icon: FaClock, 
      color: 'bg-pink-500',
      trend: 'up'
    },
    { 
      title: 'Restaurant Revenue', 
      value: '485,200 ETB', 
      change: 15.3, 
      icon: FaUtensils, 
      color: 'bg-orange-500',
      trend: 'up'
    },
    { 
      title: 'Repeat Guests', 
      value: '42%', 
      change: 7.1, 
      icon: FaPercentage, 
      color: 'bg-teal-500',
      trend: 'up'
    },
  ];

  // Monthly revenue data
  const monthlyRevenue: ChartData[] = [
    { label: 'Jan', value: 185000 },
    { label: 'Feb', value: 198000 },
    { label: 'Mar', value: 225000 },
    { label: 'Apr', value: 242000 },
    { label: 'May', value: 268000 },
    { label: 'Jun', value: 289000 },
    { label: 'Jul', value: 312000 },
    { label: 'Aug', value: 298000 },
    { label: 'Sep', value: 275000 },
    { label: 'Oct', value: 285000 },
    { label: 'Nov', value: 302000 },
    { label: 'Dec', value: 325000 },
  ];

  // Room type distribution
  const roomTypeData: ChartData[] = [
    { label: 'Deluxe Suite', value: 35, color: '#C4A962' },
    { label: 'Executive Room', value: 28, color: '#3B82F6' },
    { label: 'Standard Room', value: 42, color: '#10B981' },
    { label: 'Presidential Suite', value: 12, color: '#8B5CF6' },
    { label: 'Family Room', value: 25, color: '#F59E0B' },
  ];

  // Booking sources
  const bookingSources: ChartData[] = [
    { label: 'Direct Website', value: 45, color: '#059669' },
    { label: 'Booking.com', value: 25, color: '#0284C7' },
    { label: 'Walk-in', value: 15, color: '#DC2626' },
    { label: 'Phone', value: 10, color: '#7C3AED' },
    { label: 'Email', value: 5, color: '#F59E0B' },
  ];

  const maxRevenue = Math.max(...monthlyRevenue.map(d => d.value));

  const exportReport = () => {
    setLoading(true);
    setTimeout(() => {
      alert('Report exported successfully! (Demo)');
      setLoading(false);
    }, 1000);
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="font-primary text-3xl mb-1">Analytics Dashboard</h2>
          <p className="text-gray-400 text-sm">
            Comprehensive business intelligence and performance metrics
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Time Range Selector */}
          <div className="flex bg-white shadow-sm">
            {(['today', 'week', 'month', 'year'] as const).map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-4 py-2 text-xs font-tertiary uppercase tracking-[2px] transition-colors
                  ${timeRange === range 
                    ? 'bg-accent text-white' 
                    : 'text-gray-500 hover:bg-gray-50'}`}
              >
                {range}
              </button>
            ))}
          </div>

          {/* Export Button */}
          <button
            onClick={exportReport}
            disabled={loading}
            className="flex items-center gap-2 bg-accent text-white px-6 py-2 
              hover:bg-accent/90 transition-colors text-sm font-tertiary uppercase tracking-[2px]
              disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FaDownload /> {loading ? 'Exporting...' : 'Export'}
          </button>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {metrics.map((metric) => (
          <div key={metric.title} className="bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className={`w-12 h-12 ${metric.color} rounded-lg flex items-center justify-center text-white`}>
                <metric.icon className="text-xl" />
              </div>
              <div className={`flex items-center gap-1 text-xs font-medium
                ${metric.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                {metric.trend === 'up' ? <FaArrowUp /> : <FaArrowDown />}
                {Math.abs(metric.change)}%
              </div>
            </div>
            <p className="font-primary text-2xl text-gray-800 mb-1">{metric.value}</p>
            <p className="text-xs font-tertiary uppercase tracking-[2px] text-gray-400">
              {metric.title}
            </p>
          </div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        {/* Revenue Trend Chart */}
        <div className="bg-white shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-primary text-xl mb-1">Revenue Trend</h3>
              <p className="text-xs text-gray-400 font-tertiary uppercase tracking-[2px]">
                Monthly performance
              </p>
            </div>
            <FaChartLine className="text-accent text-2xl" />
          </div>
          
          <div className="space-y-3">
            {monthlyRevenue.map((data, idx) => (
              <div key={data.label}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-gray-500 font-medium">{data.label}</span>
                  <span className="text-gray-700 font-semibold">
                    {data.value.toLocaleString()} ETB
                  </span>
                </div>
                <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-accent h-full rounded-full transition-all duration-500"
                    style={{ width: `${(data.value / maxRevenue) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Room Type Distribution */}
        <div className="bg-white shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-primary text-xl mb-1">Room Type Distribution</h3>
              <p className="text-xs text-gray-400 font-tertiary uppercase tracking-[2px]">
                Booking breakdown
              </p>
            </div>
            <FaChartPie className="text-accent text-2xl" />
          </div>

          <div className="space-y-4">
            {roomTypeData.map((data) => (
              <div key={data.label}>
                <div className="flex items-center justify-between text-sm mb-2">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: data.color }}
                    />
                    <span className="text-gray-700">{data.label}</span>
                  </div>
                  <span className="font-semibold text-gray-800">{data.value}%</span>
                </div>
                <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-500"
                    style={{ 
                      width: `${data.value}%`,
                      backgroundColor: data.color
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Booking Sources & Performance */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Booking Sources */}
        <div className="bg-white shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-primary text-xl mb-1">Booking Sources</h3>
              <p className="text-xs text-gray-400 font-tertiary uppercase tracking-[2px]">
                Channel distribution
              </p>
            </div>
            <FaChartBar className="text-accent text-2xl" />
          </div>

          <div className="space-y-3">
            {bookingSources.map((source) => (
              <div key={source.label} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-2 h-2 rounded-full" 
                    style={{ backgroundColor: source.color }}
                  />
                  <span className="text-sm text-gray-700">{source.label}</span>
                </div>
                <span className="text-sm font-semibold text-gray-800">{source.value}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Performing Rooms */}
        <div className="bg-white shadow-sm p-6">
          <div className="mb-6">
            <h3 className="font-primary text-xl mb-1">Top Performing Rooms</h3>
            <p className="text-xs text-gray-400 font-tertiary uppercase tracking-[2px]">
              Highest revenue generators
            </p>
          </div>

          <div className="space-y-3">
            {[
              { room: 'Presidential Suite', revenue: 285000, bookings: 42 },
              { room: 'Deluxe Suite 401', revenue: 198000, bookings: 68 },
              { room: 'Executive Room 302', revenue: 145000, bookings: 89 },
              { room: 'Deluxe Suite 502', revenue: 132000, bookings: 54 },
              { room: 'Family Room 201', revenue: 98000, bookings: 72 },
            ].map((item, idx) => (
              <div key={item.room} className="flex items-center gap-3 p-3 bg-gray-50 rounded">
                <div className="w-8 h-8 rounded-full bg-accent text-white flex items-center justify-center font-bold text-sm">
                  {idx + 1}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-800">{item.room}</p>
                  <p className="text-xs text-gray-500">{item.bookings} bookings</p>
                </div>
                <p className="text-sm font-semibold text-accent">
                  {item.revenue.toLocaleString()} ETB
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Guest Demographics */}
        <div className="bg-white shadow-sm p-6">
          <div className="mb-6">
            <h3 className="font-primary text-xl mb-1">Guest Demographics</h3>
            <p className="text-xs text-gray-400 font-tertiary uppercase tracking-[2px]">
              Visitor analysis
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-xs text-gray-500 mb-2 font-tertiary uppercase tracking-[1px]">
                Guest Origin
              </p>
              <div className="space-y-2">
                {[
                  { country: 'Ethiopia', percentage: 45 },
                  { country: 'USA', percentage: 18 },
                  { country: 'UK', percentage: 12 },
                  { country: 'Germany', percentage: 10 },
                  { country: 'Others', percentage: 15 },
                ].map((item) => (
                  <div key={item.country} className="flex items-center justify-between text-sm">
                    <span className="text-gray-700">{item.country}</span>
                    <span className="font-semibold text-gray-800">{item.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4">
              <p className="text-xs text-gray-500 mb-2 font-tertiary uppercase tracking-[1px]">
                Age Groups
              </p>
              <div className="space-y-2">
                {[
                  { age: '18-25', percentage: 15 },
                  { age: '26-35', percentage: 38 },
                  { age: '36-50', percentage: 32 },
                  { age: '51+', percentage: 15 },
                ].map((item) => (
                  <div key={item.age} className="flex items-center justify-between text-sm">
                    <span className="text-gray-700">{item.age}</span>
                    <span className="font-semibold text-gray-800">{item.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
