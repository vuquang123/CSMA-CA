import React, { useState, useEffect } from 'react';
import { Play, Square, RefreshCw, BarChart2, Maximize2, Minimize2, Activity, Zap } from 'lucide-react';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import SequenceDiagram from './components/SequenceDiagram';

const DIFS_DURATION = 3;
const SIFS_DURATION = 1;
const DATA_DURATION = 6;
const ACK_DURATION = 2;
const CW_MIN = 8;
const CW_MAX = 64;
const PACKET_GEN_PROB = 0.015;

const App = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [tickSpeed, setTickSpeed] = useState(100);
  const [scenario, setScenario] = useState(5);
  const [ticks, setTicks] = useState(0);
  const [showSequenceDiagram, setShowSequenceDiagram] = useState(false);

  const [channel, setChannel] = useState({
    status: 'IDLE',
    timer: 0,
    activeNodes: [],
    payload: '',
  });

  const [nodes, setNodes] = useState([]);

  const [stats, setStats] = useState({
    totalSuccess: 0,
    totalCollisions: 0,
    verifiedHistory: [],
    throughputData: [],
    collisionRateData: [],
    backoffData: { [CW_MIN]: 0 },
  });
  const [isCompact, setIsCompact] = useState(false);

  useEffect(() => {
    resetSimulation(scenario);
  }, [scenario]);

  const resetSimulation = (numNodes) => {
    setIsRunning(false);
    setTicks(0);
    setChannel({ status: 'IDLE', timer: 0, activeNodes: [], payload: '' });
    setStats({
      totalSuccess: 0,
      totalCollisions: 0,
      verifiedHistory: [],
      throughputData: [],
      collisionRateData: [],
      backoffData: { [CW_MIN]: 0 },
    });

    const initialNodes = Array.from({ length: numNodes }, (_, i) => ({
      id: i + 1,
      state: 'IDLE',
      timer: 0,
      cw: CW_MIN,
      successCount: 0,
      collisionCount: 0,
      nextSeq: 1,
      pendingPacket: null,
      isFrozen: false,
      timeline: [],
    }));
    setNodes(initialNodes);
  };

  useEffect(() => {
    let interval;
    if (isRunning) {
      interval = setInterval(() => {
        setTicks(prevTick => {
          const currentTick = prevTick + 1;

          setChannel(prevChannel => {
            let nextChannel = { ...prevChannel, activeNodes: [...prevChannel.activeNodes] };

            setNodes(prevNodes => {
              let nextNodes = prevNodes.map(n => ({
                ...n,
                pendingPacket: n.pendingPacket ? { ...n.pendingPacket } : null,
              }));

              let historyUpdates = [];
              let collisionCountIncrease = 0;
              let successCountIncrease = 0;
              let newBackoffs = {};

              // 1. KÊNH TRUYỀN
              if (nextChannel.timer > 0) {
                nextChannel.timer--;

                if (nextChannel.timer === 0) {
                  if (nextChannel.status === 'DATA') {
                    nextChannel.status = 'SIFS';
                    nextChannel.timer = SIFS_DURATION;
                  } else if (nextChannel.status === 'SIFS') {
                    nextChannel.status = 'ACK';
                    nextChannel.timer = ACK_DURATION;
                  } else if (nextChannel.status === 'ACK') {
                    nextChannel.status = 'IDLE';
                    const senderId = nextChannel.activeNodes[0];
                    const senderIdx = nextNodes.findIndex(n => n.id === senderId);

                    if (senderIdx !== -1) {
                      const pkt = nextNodes[senderIdx].pendingPacket;
                      if (pkt) {
                        historyUpdates.push({
                          id: `PKT_${pkt.id}`,
                          source: `Nút ${senderId}`,
                          dest: 'AP',
                          status: 'SUCCESS',
                          sentData: pkt.payload,
                          receivedData: pkt.payload,
                          isCorrupted: false,
                          retryCount: pkt.retryCount,
                          cw: nextNodes[senderIdx].cw,
                          latency: currentTick - pkt.genTick,
                        });
                        successCountIncrease++;
                      }

                      nextNodes[senderIdx].state = 'IDLE';
                      nextNodes[senderIdx].cw = CW_MIN;
                      nextNodes[senderIdx].successCount++;
                      nextNodes[senderIdx].pendingPacket = null;
                    }
                    nextChannel.activeNodes = [];
                    nextChannel.payload = '';
                  } else if (nextChannel.status === 'COLLISION') {
                    nextChannel.status = 'IDLE';

                    let involvedNodeNames = [];
                    let cws = [];
                    let maxRetry = 0;

                    nextChannel.activeNodes.forEach(nodeId => {
                      const idx = nextNodes.findIndex(n => n.id === nodeId);
                      if (idx !== -1) {
                        involvedNodeNames.push(`Nút ${nodeId}`);
                        cws.push(nextNodes[idx].cw);
                        maxRetry = Math.max(maxRetry, nextNodes[idx].pendingPacket?.retryCount || 0);

                        if (nextNodes[idx].pendingPacket) {
                          nextNodes[idx].pendingPacket.retryCount++;
                        }
                        
                        nextNodes[idx].cw = Math.min(nextNodes[idx].cw * 2, CW_MAX);
                        nextNodes[idx].state = 'DIFS';
                        nextNodes[idx].timer = DIFS_DURATION;
                        nextNodes[idx].collisionCount++;
                        collisionCountIncrease++;
                      }
                    });

                    historyUpdates.push({
                      id: `COL_${currentTick}`,
                      source: involvedNodeNames.join(", "),
                      dest: 'AP',
                      status: 'COLLISION',
                      sentData: 'Multi-sync',
                      receivedData: '0x' + Math.floor(Math.random()*256).toString(16).toUpperCase().padStart(2, '0') + ' (ERR)',
                      isCorrupted: true,
                      retryCount: maxRetry,
                      cw: cws.join(", "),
                      latency: '--',
                    });

                    nextChannel.activeNodes = [];
                    nextChannel.payload = '';
                  }
                }
              }

              // 2. CÁC NÚT MẠNG
              let nodesAttemptingTx = [];

              nextNodes = nextNodes.map(node => {
                let n = { ...node };

                if (nextChannel.activeNodes.includes(n.id) &&
                   (nextChannel.status === 'DATA' || nextChannel.status === 'SIFS' || nextChannel.status === 'ACK' || nextChannel.status === 'COLLISION')) {
                  return n;
                }

                if (n.state === 'IDLE') {
                  if (Math.random() < PACKET_GEN_PROB) {
                    const payload = Math.floor(Math.random()*0xFFFF).toString(16).toUpperCase().padStart(4, '0');
                    n.pendingPacket = { id: Math.random().toString(36).substr(2, 5).toUpperCase(), seq: n.nextSeq, genTick: currentTick, retryCount: 0, payload: `0x${payload}` };
                    n.nextSeq++;
                    n.state = 'DIFS';
                    n.timer = DIFS_DURATION;
                  }
                }
                else if (n.state === 'DIFS') {
                  if (nextChannel.status === 'IDLE') {
                    n.timer--;
                    if (n.timer <= 0) {
                      n.state = 'BACKOFF';
                      n.timer = Math.floor(Math.random() * n.cw);
                      newBackoffs[n.cw] = (newBackoffs[n.cw] || 0) + 1;
                    }
                  } else {
                    n.timer = DIFS_DURATION;
                  }
                }
                else if (n.state === 'BACKOFF') {
                  if (nextChannel.status === 'IDLE') {
                    n.timer--;
                    if (n.timer < 0) {
                      nodesAttemptingTx.push(n.id);
                    }
                  }
                }
                else if (n.state === 'TX') {
                  if (nextChannel.status === 'IDLE' && !nextChannel.activeNodes.includes(n.id)) {
                    n.state = 'IDLE';
                    n.pendingPacket = null;
                  }
                }
                return n;
              });

              // 3. XỬ LÝ TRUYỀN DỮ LIỆU GÂY RA BỞI MULTIPLE NODES
              if (nextChannel.status === 'IDLE' && nodesAttemptingTx.length > 0) {
                if (nodesAttemptingTx.length === 1) {
                  const txNodeId = nodesAttemptingTx[0];
                  const idx = nextNodes.findIndex(n => n.id === txNodeId);
                  if (idx !== -1 && nextNodes[idx].pendingPacket) {
                    nextNodes[idx].state = 'TX';
                    nextChannel.status = 'DATA';
                    nextChannel.timer = DATA_DURATION;
                    nextChannel.activeNodes = [txNodeId];
                  }
                } else {
                  nodesAttemptingTx.forEach(txNodeId => {
                    const idx = nextNodes.findIndex(n => n.id === txNodeId);
                    if (idx !== -1) {
                      nextNodes[idx].state = 'TX';
                    }
                  });
                  nextChannel.status = 'COLLISION';
                  nextChannel.timer = DATA_DURATION;
                  nextChannel.activeNodes = nodesAttemptingTx;
                }
              }

              // 4. CẬP NHẬT TIMELINE CHO SEQUENCE DIAGRAM
              nextNodes.forEach(n => {
                let vState = n.state;
                if (n.state === 'BACKOFF' && nextChannel.status !== 'IDLE') {
                  vState = 'FREEZE';
                  n.isFrozen = true;
                } else {
                  n.isFrozen = false;
                }
                
                if (nextChannel.activeNodes.includes(n.id)) {
                  if (nextChannel.status === 'COLLISION') vState = 'COLLISION';
                  else if (nextChannel.status === 'SIFS' || nextChannel.status === 'ACK') vState = 'WAITING_ACK';
                  else vState = 'TX'; // DATA
                } else if (nodesAttemptingTx.includes(n.id)) {
                   // Vừa mới bước sang TX trong tick này
                   vState = nextChannel.status === 'COLLISION' ? 'COLLISION' : 'TX';
                }

                const lastLen = n.timeline.length;
                if (lastLen > 0 && n.timeline[lastLen - 1].type === vState) {
                   n.timeline[lastLen - 1].toTick = currentTick;
                } else {
                   n.timeline.push({ type: vState, fromTick: currentTick - 1, toTick: currentTick });
                   if (n.timeline.length > 200) n.timeline.shift(); // Max events per node
                }
              });

              // 5. CẬP NHẬT STATS THỐNG KÊ
              setStats(s => {
                let nextStats = { ...s };
                const curTotalSuccess = s.totalSuccess + successCountIncrease;
                const curTotalCollisions = s.totalCollisions + (collisionCountIncrease > 0 ? 1 : 0); // Va chạm tính là 1 sự kiện

                if (historyUpdates.length > 0 || successCountIncrease > 0 || collisionCountIncrease > 0) {
                  nextStats.totalSuccess = curTotalSuccess;
                  nextStats.totalCollisions = curTotalCollisions;
                  nextStats.verifiedHistory = [...historyUpdates, ...s.verifiedHistory].slice(0, 15);
                }

                // Update Backoff Chart
                if (Object.keys(newBackoffs).length > 0) {
                  Object.keys(newBackoffs).forEach(cw => {
                    nextStats.backoffData[cw] = (nextStats.backoffData[cw] || 0) + newBackoffs[cw];
                  });
                }

                // Update Dashboard metrics every tick to be smooth
                nextStats.throughputData = [...s.throughputData, { tick: currentTick, successes: curTotalSuccess }].slice(-100);
                
                const totalTx = curTotalSuccess + curTotalCollisions;
                const rate = totalTx === 0 ? 0 : (curTotalCollisions / totalTx * 100).toFixed(1);
                nextStats.collisionRateData = [...s.collisionRateData, { tick: currentTick, rate: Number(rate) }].slice(-100);

                return nextStats;
              });

              return nextNodes;
            });

            return nextChannel;
          });

          return currentTick;
        });
      }, tickSpeed);
    }
    return () => clearInterval(interval);
  }, [isRunning, tickSpeed]);

  const getChannelInfo = () => {
    switch(channel.status) {
      case 'IDLE': return { label: 'Kênh rảnh (IDLE)', color: 'text-slate-400 bg-slate-100', icon: '📡', desc: 'Môi trường truyền dẫn đang sẵn sàng.' };
      case 'DATA': return { label: 'Đang truyền DATA', color: 'text-teal-700 bg-teal-100', icon: '🚀', desc: `Nút ${channel.activeNodes[0]} đang truyền tải khung dữ liệu.` };
      case 'SIFS': return { label: 'Khoảng nghỉ SIFS', color: 'text-amber-700 bg-amber-100 border-amber-200', icon: '⏱', desc: 'Chờ phản hồi xác thực từ Access Point.' };
      case 'ACK': return { label: 'Truyền ACK', color: 'text-indigo-700 bg-indigo-100', icon: '✅', desc: 'Access Point đang phản hồi xác nhận gói tin.' };
      case 'COLLISION': return { label: 'VA CHẠM (COLLISION)', color: 'text-rose-700 bg-rose-100 animate-pulse border-rose-300', icon: '💥', desc: 'Nhiều nút cùng phát tín hiệu gây nhiễu.' };
      default: return { label: 'N/A', color: 'bg-white', icon: '', desc: '' };
    }
  };

  const channelInfo = getChannelInfo();

  const getStateColor = (state, isFrozen) => {
    if (isFrozen) return 'bg-sky-100 border-sky-300 text-sky-700 opacity-80'; // Freeze effect ❄️
    switch(state) {
      case 'IDLE': return 'bg-gray-50 border-gray-200 text-gray-400';
      case 'DIFS': return 'bg-amber-100 border-amber-300 text-amber-800';
      case 'BACKOFF': return 'bg-orange-100 border-orange-300 text-orange-800';
      case 'TX': return 'bg-teal-500 border-teal-600 text-white shadow-md';
      case 'COLLISION': return 'bg-rose-500 border-rose-600 text-white shadow-md';
      case 'WAITING_ACK': return 'bg-indigo-100 border-indigo-300 text-indigo-800';
      default: return 'bg-white border-gray-100';
    }
  };

  const collisionRate = stats.totalSuccess + stats.totalCollisions === 0 
    ? 0 
    : ((stats.totalCollisions / (stats.totalSuccess + stats.totalCollisions)) * 100).toFixed(1);

  return (
    <div className="h-screen bg-slate-50 pt-2 p-4 font-sans overflow-hidden">
      <div className="max-w-full mx-auto space-y-2 px-1 md:px-2">
        
        {/* HEADER & CONTROLS - COMPACTED */}
        <div className="bg-white p-3 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-center gap-3">
          <div className="flex items-center gap-3">
            <Activity className="text-blue-600 hidden md:block" size={20} />
            <div>
              <h1 className="text-lg font-black text-slate-800 tracking-tight leading-tight">Mô phỏng CSMA/CA</h1>
              <p className="text-[10px] text-slate-500 font-medium">Báo cáo Đồ án Truyền thông Dữ liệu</p>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-sm font-semibold text-slate-700">Kịch bản:</label>
              <select 
                value={scenario}
                onChange={(e) => setScenario(Number(e.target.value))}
                className="border border-slate-300 outline-none rounded-lg p-1 bg-slate-50 focus:ring-2 focus:ring-blue-500 text-[11px] font-bold"
                disabled={isRunning}
              >
                <option value={5}>5 Nút</option>
                <option value={10}>10 Nút</option>
                <option value={20}>20 Nút</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <label className="text-[11px] font-bold text-slate-600">Tốc độ:</label>
              <input 
                type="range" min="10" max="500" step="10" 
                value={510 - tickSpeed} 
                onChange={(e) => setTickSpeed(510 - Number(e.target.value))}
                className="w-16 h-1.5 accent-blue-600 cursor-pointer"
              />
            </div>

            <button 
              onClick={() => setIsRunning(!isRunning)}
              className={`px-3 py-1.5 rounded-lg font-bold text-[11px] text-white transition-all flex items-center gap-1.5 shadow-sm 
                ${isRunning ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'}`}
            >
              {isRunning ? <Square size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" />}
              {isRunning ? 'Dừng' : 'Bắt đầu'}
            </button>
            <button 
              onClick={() => resetSimulation(scenario)}
              className="p-1.5 rounded-lg text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
              title="Reset"
            >
              <RefreshCw size={14} />
            </button>
            <button
              onClick={() => setShowSequenceDiagram(true)}
              className="px-3 py-1.5 rounded-lg font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition-all flex items-center gap-1.5 text-[11px] shadow-sm"
              disabled={ticks === 0}
            >
              <BarChart2 size={12} /> Sequence
            </button>
          </div>
        </div>

        {/* ROW 1: NODES (LEFT) & STATS (RIGHT) */}
        <div className="grid grid-cols-1 xl:grid-cols-10 gap-3">
          {/* ZONE 2: NODES VISUALIZATION (70%) */}
          <div className="xl:col-span-7">
            <div className={`bg-white ${isCompact ? 'p-2' : 'p-3'} rounded-2xl shadow-sm border border-slate-200 h-full`}>
              <div className="flex justify-between items-center mb-2 px-1">
                <h2 className="text-[10px] font-black uppercase text-slate-500 flex items-center gap-2">
                   <Activity size={14} className="text-blue-500" />
                   DIỄN BIẾN MẠNG (Real-time Flow)
                </h2>
                {isCompact && (
                   <div className="flex gap-3 text-[9px] font-bold text-slate-400">
                      <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span> IDLE</span>
                      <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-teal-500"></span> TX</span>
                      <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span> COL</span>
                   </div>
                )}
              </div>

              <div 
                className="grid gap-0.5" 
                style={{ gridTemplateColumns: 'repeat(20, minmax(0, 1fr))' }}
              >
                {nodes.map(node => (
                  <div key={node.id} className={`rounded transition-all duration-300 relative border flex flex-col items-center justify-center overflow-hidden
                    ${isCompact ? 'p-0 h-10' : 'p-0.5 min-h-[60px]'} 
                    ${getStateColor(node.state, node.isFrozen)}`}>
                    
                    {node.isFrozen && (
                      <div className={`absolute ${isCompact ? '-top-1 -right-1 w-3.5 h-3.5 text-[7px]' : '-top-1.5 -right-1.5 w-5 h-5 text-[10px]'} bg-sky-200 text-sky-800 rounded-full flex items-center justify-center shadow-sm animate-pulse`}>
                        ❄️
                      </div>
                    )}

                    <div className={`${isCompact ? 'text-[7px]' : 'text-[8px]'} font-black opacity-90 truncate w-full text-center`}>
                       {node.id}
                    </div>
                    
                    {!isCompact && (
                      <div className="text-[9px] font-black uppercase tracking-wider bg-white bg-opacity-30 px-1.5 py-0 rounded-full mb-1 shadow-sm">
                        {node.state}
                      </div>
                    )}
                    
                    <div className={`w-full bg-white bg-opacity-70 rounded shadow-inner ${isCompact ? 'p-0.5' : 'p-1'}`}>
                      <div className="text-[8px] font-bold flex justify-between leading-tight">
                         <span className="opacity-60">T:</span>
                         <span>{(node.state === 'DIFS' || node.state === 'BACKOFF') ? node.timer : '-'}</span>
                      </div>
                      {!isCompact && (
                        <div className="text-[8px] font-bold flex justify-between leading-tight mt-0.5">
                           <span className="opacity-60">C:</span>
                           <span>{node.cw}</span>
                        </div>
                      )}
                    </div>
                    
                    {!isCompact && (
                      <div className="mt-1 text-[9px] flex justify-between w-full px-1 font-black">
                        <span className="text-teal-700">✓ {node.successCount}</span>
                        <span className="text-rose-700">✗ {node.collisionCount}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* INTEGRATED THE WIRE (PHYSICAL MEDIUM) */}
              <div className="mt-4 pt-3 border-t border-slate-100 relative">
                <div className="flex justify-between items-center mb-3 px-1">
                   <h3 className="text-[9px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2">
                     <Zap size={12} className={channel.status !== 'IDLE' ? 'text-amber-500' : 'text-slate-300'} />
                     Môi trường truyền dẫn (Physical Medium)
                   </h3>
                   <span className={`px-2 py-0.5 text-[8px] rounded-full font-black tracking-widest border transition-all ${channelInfo.color}`}>
                     {channelInfo.icon} {channelInfo.label}
                   </span>
                </div>
                
                <div className="relative h-4 flex items-center px-1">
                   <div className={`absolute left-1 right-1 h-[2px] rounded-full transition-all duration-500
                     ${channel.status === 'IDLE' ? 'bg-slate-200 wire-idle-pulse' : 
                       channel.status === 'COLLISION' ? 'bg-rose-500 wire-collision-pulse h-[3px] shadow-[0_0_10px_#f43f5e]' : 
                       'bg-teal-500 h-[3px] shadow-[0_0_8px_#14b8a6]'}`}>
                   </div>
                   
                   {channel.status === 'TRANSMITTING' && (
                     <div className="absolute left-1 right-1 h-[3px] overflow-hidden rounded-full">
                        <div className="w-20 h-full wire-tx-spark"></div>
                     </div>
                   )}

                   <div className="absolute inset-x-1 -bottom-2 flex justify-between text-[7px] font-black text-slate-300 uppercase tracking-tighter">
                      <span>Start (Tx)</span>
                      <span className="opacity-40">Medium Signal Pulse Monitoring</span>
                      <span>End (Rx)</span>
                   </div>
                </div>
              </div>
            </div>
          </div>

          {/* ZONE 1: DASHBOARD STATS (30%) - 2x2 GRID */}
          <div className="xl:col-span-3">
            <div className="grid grid-cols-2 gap-2 h-full">
              <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-200 text-center flex flex-col justify-center">
                <div className="text-[9px] text-slate-500 font-black uppercase tracking-wider">Ticks</div>
                <div className="text-xl font-black text-slate-800">{ticks}</div>
              </div>
              <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-200 text-center flex flex-col justify-center">
                <div className="text-[9px] text-teal-600 font-black uppercase tracking-wider">Success</div>
                <div className="text-xl font-black text-teal-600">{stats.totalSuccess}</div>
              </div>
              <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-200 text-center flex flex-col justify-center">
                <div className="text-[9px] text-rose-600 font-black uppercase tracking-wider">Collisions</div>
                <div className="text-xl font-black text-rose-600">{stats.totalCollisions}</div>
              </div>
              <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-200 text-center flex flex-col justify-center">
                <div className="text-[9px] text-amber-600 font-black uppercase tracking-wider">Rate</div>
                <div className="text-xl font-black text-amber-600">{collisionRate}%</div>
              </div>
            </div>
          </div>
        </div>

        {/* ROW 3: ANALYTICS (Charts) */}
        <div className="bg-white p-2 rounded-xl shadow-sm border border-slate-200">
           <AnalyticsDashboard 
              throughputData={stats.throughputData}
              collisionRateData={stats.collisionRateData}
              backoffData={stats.backoffData}
              isCompact={true}
           />
        </div>

        {/* ROW 4: DATA COMPARISON TABLE */}
        <div className="w-full">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
            <div className={`p-2 border-b border-slate-200 bg-slate-50 flex justify-between items-center`}>
              <h2 className="text-[10px] font-black uppercase text-slate-500">Đối chiếu Dữ liệu Gửi & Nhận</h2>
              <div className="flex gap-2">
                <span className="text-[9px] font-bold text-slate-400 bg-slate-200 px-2 py-0.5 rounded">Packet Evidence</span>
              </div>
            </div>
            <div className={`overflow-y-auto overflow-x-auto ${isCompact ? 'max-h-[150px]' : 'max-h-[300px]'}`}>
              <table className={`w-full text-left whitespace-nowrap relative ${isCompact ? 'text-[10px]' : 'text-xs'}`}>
                <thead className="sticky top-0 bg-white shadow-sm z-10">
                  <tr className="bg-white border-b border-slate-100 text-[9px] font-black tracking-wider text-slate-400 uppercase">
                    <th className="px-4 py-2">ID</th>
                    <th className="px-3 py-2 text-center">Tick</th>
                    <th className="px-3 py-2">Bên Gửi</th>
                    <th className="px-3 py-2 bg-blue-50/30">Dữ liệu Gửi</th>
                    <th className="px-3 py-2 bg-teal-50/30">Dữ liệu Nhận</th>
                    <th className="px-3 py-2 text-center">Trạng thái</th>
                    <th className="px-3 py-2 text-center">Kiểm tra</th>
                    <th className="px-3 py-2 text-right">Retry</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.verifiedHistory.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="px-5 py-6 text-center text-slate-400 font-medium">
                        Đang chờ truyền tín hiệu...
                      </td>
                    </tr>
                  ) : (
                    stats.verifiedHistory.map((item, idx) => (
                      <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-1.5 font-mono text-[9px] text-slate-400">{item.id}</td>
                        <td className="px-3 py-1.5 text-center text-slate-400 font-mono text-[10px]">{item.id.includes('COL_') ? item.id.split('_')[1] : '--'}</td>
                        <td className="px-3 py-1.5 font-bold text-slate-700 max-w-[120px] truncate">{item.source}</td>
                        <td className="px-3 py-1.5 bg-blue-50/20 font-mono text-blue-700 font-bold">{item.sentData}</td>
                        <td className={`px-3 py-1.5 bg-teal-50/20 font-mono font-bold ${item.isCorrupted ? 'text-rose-600' : 'text-teal-700'}`}>
                          {item.receivedData}
                        </td>
                        <td className="px-3 py-1.5 text-center">
                          <span className={`px-1.5 py-0 rounded text-[8px] font-black uppercase tracking-wider ${
                            item.status === 'SUCCESS' ? 'bg-teal-100 text-teal-700' : 'bg-rose-100 text-rose-700'
                          }`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="px-3 py-1.5 text-center">
                          {item.isCorrupted ? (
                            <div className="flex items-center justify-center gap-1 text-rose-600 font-bold text-[10px]">
                              <span className="w-4 h-4 bg-rose-100 rounded-full flex items-center justify-center font-bold">✕</span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center gap-1 text-teal-600 font-bold text-[10px]">
                              <span className="w-4 h-4 bg-teal-100 rounded-full flex items-center justify-center font-bold">✓</span>
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-1.5 text-right text-amber-600 font-bold">{item.retryCount}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* SEQUENCE DIAGRAM MODAL */}
        {showSequenceDiagram && (
           <SequenceDiagram 
             nodes={nodes} 
             ticks={ticks} 
             onClose={() => setShowSequenceDiagram(false)} 
           />
        )}

      </div>
    </div>
  );
};

export default App;
