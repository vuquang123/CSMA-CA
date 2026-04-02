import React from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, BarChart, Bar
} from 'recharts';

const AnalyticsDashboard = ({ throughputData, collisionRateData, backoffData, isCompact = false }) => {
  // Format Backoff Dictionary to Array for Recharts
  const formattedBackoff = Object.entries(backoffData)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([cw, count]) => ({
      name: `CW ${cw}`,
      count: count
    }));

  const chartHeight = isCompact ? "h-60" : "h-50";

  return (
    <div className={`grid gap-1 ${isCompact ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-1'}`}>
      
      {/* 1. Throughput Chart (Line) */}
      <div className="bg-white p-1 rounded-lg shadow-sm border border-gray-100">
        <h3 className="text-xs font-bold text-gray-700 mb-1 px-1 flex items-center justify-between">
          <span>Throughput (Băng thông)</span>
          {!isCompact && <span className="text-[10px] bg-teal-100 text-teal-800 px-2 py-0.5 rounded">Gói/s</span>}
        </h3>
        <div className={`${chartHeight} w-full`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={throughputData.slice(-50)} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
              <XAxis 
                dataKey="tick" 
                fontSize={9} 
                stroke="#9CA3AF" 
                label={{ value: 'Thời gian (Ticks)', position: 'insideBottom', offset: -10, fontSize: 10, fontWeight: 'bold' }}
              />
              <YAxis 
                allowDecimals={false} 
                fontSize={9} 
                stroke="#9CA3AF"
                label={{ value: 'Số gói thành công', angle: -90, position: 'insideLeft', offset: 0, fontSize: 9, fontWeight: 'bold' }}
              />
              <Tooltip 
                contentStyle={{ borderRadius: '8px', fontSize: '10px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Line type="monotone" dataKey="successes" stroke="#0D9488" strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Collision Rate Chart (Area) */}
      <div className="bg-white p-1 rounded-lg shadow-sm border border-gray-100">
        <h3 className="text-xs font-bold text-gray-700 mb-1 px-1 flex items-center justify-between">
          <span>Collision Rate (Tỷ lệ và chạm)</span>
          {!isCompact && <span className="text-[10px] bg-rose-100 text-rose-800 px-2 py-0.5 rounded">% Lỗi</span>}
        </h3>
        <div className={`${chartHeight} w-full`}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={collisionRateData.slice(-50)} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
              <defs>
                <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#E11D48" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#E11D48" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
              <XAxis 
                dataKey="tick" 
                fontSize={9} 
                stroke="#9CA3AF"
                label={{ value: 'Thời gian (Ticks)', position: 'insideBottom', offset: -10, fontSize: 10, fontWeight: 'bold' }}
              />
              <YAxis 
                fontSize={9} 
                stroke="#9CA3AF" 
                domain={[0, 100]}
                label={{ value: 'Tỷ lệ (%)', angle: -90, position: 'insideLeft', offset: 10, fontSize: 9, fontWeight: 'bold' }}
              />
              <Tooltip 
                contentStyle={{ borderRadius: '8px', fontSize: '10px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Area type="monotone" dataKey="rate" stroke="#E11D48" fill="url(#colorRate)" strokeWidth={2} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Backoff Distribution (Bar) */}
      <div className="bg-white p-1 rounded-lg shadow-sm border border-gray-100">
        <h3 className="text-xs font-bold text-gray-700 mb-1 px-1 flex items-center justify-between">
          <span>Backoff Dist (Phân phối lùi)</span>
          {!isCompact && <span className="text-[10px] bg-orange-100 text-orange-800 px-2 py-0.5 rounded">Tần suất</span>}
        </h3>
        <div className={`${chartHeight} w-full`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={formattedBackoff} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
              <XAxis 
                dataKey="name" 
                fontSize={9} 
                stroke="#9CA3AF"
                label={{ value: 'Giá trị CW', position: 'insideBottom', offset: -10, fontSize: 10, fontWeight: 'bold' }}
              />
              <YAxis 
                allowDecimals={false} 
                fontSize={9} 
                stroke="#9CA3AF"
                label={{ value: 'Tần suất', angle: -90, position: 'insideLeft', offset: 0, fontSize: 9, fontWeight: 'bold' }}
              />
              <Tooltip cursor={{ fill: '#F9FAFB' }} contentStyle={{ borderRadius: '8px', fontSize: '10px' }} />
              <Bar dataKey="count" fill="#F59E0B" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
};

export default AnalyticsDashboard;
