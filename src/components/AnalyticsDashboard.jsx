import React from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, BarChart, Bar
} from 'recharts';

const AnalyticsDashboard = ({ 
  throughputData = [], 
  collisionRateData = [], 
  backoffData = {}, 
  isCompact = false, 
  isAnalysis = false, 
  comparisonData = [], 
  packetSize = 2000,
  strategies = []
}) => {
  const formattedBackoff = backoffData ? Object.entries(backoffData)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([cw, count]) => ({
      name: `CW ${cw}`,
      count: count
    })) : [];

  if (isAnalysis) {
    return (
      <div className="w-full h-full bg-white rounded-lg">
        <h3 className="text-sm font-black text-slate-700 mb-4 px-2 flex items-center justify-between">
          <span>CSMA/CA with Random Backoff (Packet Size: {packetSize})</span>
          <div className="flex gap-4">
             {[1,2,3,4,5].map(id => (
                <div key={id} className="flex items-center gap-1.5">
                   <div className={`w-3 h-0.5 rounded-full`} style={{ backgroundColor: ['#0072BD', '#D95319', '#EDB120', '#7E2F8E', '#77AC30'][id-1] }}></div>
                   <span className="text-[10px] font-bold text-slate-500">{strategies && strategies[id-1] ? strategies[id-1].name : `Strategy ${id}`}</span>
                </div>
             ))}
          </div>
        </h3>
        <ResponsiveContainer width="100%" height="90%">
          <LineChart data={comparisonData} margin={{ top: 20, right: 30, left: 30, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={true} horizontal={true} stroke="#e2e8f0" />
            <XAxis 
              dataKey="n" 
              type="number"
              domain={[0, 200]}
              fontSize={11} 
              stroke="#000" 
              tick={{ fill: '#000' }}
              label={{ value: 'Number of Nodes (N)', position: 'insideBottom', offset: -25, fontSize: 12, fontWeight: 600, fill: '#000' }}
            />
            <YAxis 
              fontSize={11} 
              stroke="#000"
              tick={{ fill: '#000' }}
              domain={[(dataMin) => Math.floor(dataMin * 20) / 20, 1]}
              tickCount={7}
              tickFormatter={(val) => val.toFixed(2)}
              label={{ value: 'Network Utilization', angle: -90, position: 'insideLeft', offset: 10, fontSize: 12, fontWeight: 600, fill: '#000' }}
            />
            <Tooltip 
              contentStyle={{ borderRadius: '0px', fontSize: '11px', border: '1px solid #ccc', fontWeight: 'bold' }}
              labelFormatter={(n) => `N = ${n}`}
            />
            <Line type="linear" dataKey="strat1" name={strategies && strategies[0] ? strategies[0].name : "Strategy 1"} stroke="#0072BD" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            <Line type="linear" dataKey="strat2" name={strategies && strategies[1] ? strategies[1].name : "Strategy 2"} stroke="#D95319" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            <Line type="linear" dataKey="strat3" name={strategies && strategies[2] ? strategies[2].name : "Strategy 3"} stroke="#EDB120" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            <Line type="linear" dataKey="strat4" name={strategies && strategies[3] ? strategies[3].name : "Strategy 4"} stroke="#7E2F8E" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            <Line type="linear" dataKey="strat5" name={strategies && strategies[4] ? strategies[4].name : "Strategy 5"} stroke="#77AC30" strokeWidth={1.5} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  const chartHeight = isCompact ? "h-60" : "h-50";

  return (
    <div className={`grid gap-1 ${isCompact ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-1'}`}>
      
      {/* 1. Throughput Chart (Line) */}
      <div className="bg-white p-1 rounded-lg shadow-sm border border-gray-100">
        <h3 className="text-xs font-bold text-gray-700 mb-1 px-1 flex items-center justify-between">
          <span>Throughput (Băng thông)</span>
          {!isCompact && <span className="text-[10px] bg-teal-100 text-teal-800 px-2 py-0.5 rounded">Mbps</span>}
        </h3>
        <div className={`${chartHeight} w-full`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={throughputData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
              <XAxis 
                dataKey="tick" 
                fontSize={9} 
                stroke="#9CA3AF" 
                minTickGap={28}
                interval="preserveStartEnd"
                label={{ value: 'Thời gian (Ticks)', position: 'insideBottom', offset: -10, fontSize: 10, fontWeight: 'bold' }}
              />
              <YAxis 
                allowDecimals={true} 
                fontSize={9} 
                stroke="#9CA3AF"
                label={{ value: 'Goodput (Mbps)', angle: -90, position: 'insideLeft', offset: 0, fontSize: 9, fontWeight: 'bold' }}
              />
              <Tooltip 
                contentStyle={{ borderRadius: '8px', fontSize: '10px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                formatter={(value) => [`${Number(value).toFixed(3)} Mbps`, 'Goodput']}
              />
              <Line type="monotone" dataKey="goodputMbps" stroke="#0D9488" strokeWidth={2} dot={false} isAnimationActive={false} />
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
            <AreaChart data={collisionRateData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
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
                minTickGap={28}
                interval="preserveStartEnd"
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
