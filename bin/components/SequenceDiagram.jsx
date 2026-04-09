import React from 'react';
import { X } from 'lucide-react';

const SequenceDiagram = ({ nodes, ticks, onClose }) => {
  // We only show the last 60 ticks for a readable timeline
  const DISPLAY_TICKS = 60;
  const startTick = Math.max(0, ticks - DISPLAY_TICKS);

  const getStateColor = (type) => {
    switch (type) {
      case 'IDLE': return 'bg-gray-100 border-gray-200';
      case 'DIFS': return 'bg-amber-200 border-amber-300 text-amber-800';
      case 'BACKOFF': return 'bg-orange-300 border-orange-400 text-orange-900';
      case 'FREEZE': return 'bg-sky-100 border-sky-300 text-sky-700 strip-pattern'; // ❄️
      case 'TX': return 'bg-teal-500 border-teal-600 text-white';
      case 'WAITING_ACK': return 'bg-indigo-300 border-indigo-400 text-indigo-800';
      case 'COLLISION': return 'bg-rose-500 border-rose-600 text-white';
      case 'SUCCESS': return 'bg-green-500 border-green-600 text-white';
      default: return 'bg-gray-100 bg-opacity-50 border-transparent';
    }
  };

  const getLabel = (type) => {
    if (type === 'FREEZE') return '❄️';
    if (type === 'BACKOFF') return 'BO';
    if (type === 'WAITING_ACK') return 'W_ACK';
    return type;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 p-4 font-sans">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* HEADER */}
        <div className="flex justify-between items-center p-4 border-b border-gray-200 bg-gray-50">
          <div>
            <h2 className="text-xl font-bold text-gray-800">Lược đồ Sequence (Timeline)</h2>
            <p className="text-sm text-gray-500">Hiển thị {DISPLAY_TICKS} Ticks gần nhất (Tick {startTick} - {ticks})</p>
          </div>
          <button onClick={onClose} className="p-2 bg-gray-200 hover:bg-red-500 hover:text-white rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* TIMELINE GRID */}
        <div className="flex-1 overflow-x-auto overflow-y-auto p-6 bg-gray-50">
          <div className="min-w-[800px] border border-gray-200 rounded-lg bg-white p-4">
            
            {/* Axis Header */}
            <div className="flex mb-4 relative" style={{ marginLeft: '80px' }}>
              {Array.from({ length: DISPLAY_TICKS + 1 }).map((_, i) => {
                const tickVal = startTick + i;
                if (tickVal % 5 === 0 || i === DISPLAY_TICKS) {
                  return (
                    <div key={i} className="absolute text-[10px] text-gray-400 -translate-x-1/2" style={{ left: `${(i / DISPLAY_TICKS) * 100}%` }}>
                      {tickVal}
                    </div>
                  );
                }
                return null;
              })}
            </div>

            {/* Node Rows */}
            <div className="space-y-4">
              {nodes.map(node => (
                <div key={node.id} className="flex items-center h-10 border-t border-gray-100 pt-2 relative">
                  <div className="w-20 font-bold text-sm text-gray-700 flex-shrink-0">
                    Nút {node.id}
                  </div>
                  
                  <div className="flex-1 h-full relative bg-gray-50 rounded border border-gray-100">
                    {/* Grid lines */}
                    {Array.from({ length: Math.floor(DISPLAY_TICKS / 5) }).map((_, i) => (
                      <div key={i} className="absolute top-0 bottom-0 border-l border-gray-200" style={{ left: `${(i * 5 / DISPLAY_TICKS) * 100}%` }}></div>
                    ))}

                    {/* Timeline Blocks */}
                    {node.timeline
                      .filter(segment => segment.toTick >= startTick && segment.fromTick <= ticks)
                      .map((segment, idx) => {
                        const from = Math.max(startTick, segment.fromTick);
                        const to = Math.min(ticks, segment.toTick);
                        if (from >= to) return null; // block width 0

                        const left = ((from - startTick) / DISPLAY_TICKS) * 100;
                        const width = ((to - from) / DISPLAY_TICKS) * 100;

                        return (
                          <div 
                            key={idx}
                            title={`${segment.type} (Tick ${from} - ${to})`}
                            className={`absolute top-0 bottom-0 border border-opacity-50 flex items-center justify-center text-[10px] font-bold overflow-hidden whitespace-nowrap px-1 ${getStateColor(segment.type)}`}
                            style={{ left: `${left}%`, width: `${width}%` }}
                          >
                            {width > 3 ? getLabel(segment.type) : ''}
                          </div>
                        );
                      })
                    }
                  </div>
                </div>
              ))}
            </div>
            
          </div>
        </div>

        {/* LEGEND */}
        <div className="p-4 bg-white border-t border-gray-200 text-xs flex flex-wrap gap-4 justify-center text-gray-600">
          <span className="flex items-center"><span className="w-4 h-4 mr-2 bg-amber-200 border border-amber-300"></span> DIFS</span>
          <span className="flex items-center"><span className="w-4 h-4 mr-2 bg-orange-300 border border-orange-400"></span> Backoff</span>
          <span className="flex items-center"><span className="w-4 h-4 mr-2 bg-sky-100 border border-sky-300"></span> Bị Đóng băng (Freeze)</span>
          <span className="flex items-center"><span className="w-4 h-4 mr-2 bg-teal-500 border border-teal-600"></span> DATA / TX</span>
          <span className="flex items-center"><span className="w-4 h-4 mr-2 bg-indigo-300 border border-indigo-400"></span> Chờ ACK</span>
          <span className="flex items-center"><span className="w-4 h-4 mr-2 bg-rose-500 border border-rose-600"></span> Va chạm</span>
        </div>
      </div>
    </div>
  );
};

export default SequenceDiagram;
