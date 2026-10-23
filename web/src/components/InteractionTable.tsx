import React, { useState } from 'react';
import { InteractionRecord, highlightTargetElement } from 'inplens';
import { MousePointer, Search, Filter, AlertOctagon, Flame, Eye, Layers } from 'lucide-react';

interface InteractionTableProps {
  interactions: InteractionRecord[];
  selectedId?: string;
  onSelect: (interaction: InteractionRecord) => void;
}

export const InteractionTable: React.FC<InteractionTableProps> = ({
  interactions,
  selectedId,
  onSelect,
}) => {
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<'all' | 'poor' | 'needs-improvement' | 'good'>('all');

  const filtered = [...interactions]
    .reverse()
    .filter((item) => {
      if (filterCategory !== 'all' && item.category !== filterCategory) {
        return false;
      }
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchesTarget = item.target.toLowerCase().includes(query);
        const matchesType = item.type.toLowerCase().includes(query);
        const matchesReact = item.reactComponents?.some((c) => c.toLowerCase().includes(query));
        return matchesTarget || matchesType || matchesReact;
      }
      return true;
    });

  const handleHighlight = (e: React.MouseEvent, item: InteractionRecord) => {
    e.stopPropagation();
    highlightTargetElement(item.target, {
      category: item.category,
      label: `${item.type} (${item.breakdown.duration}ms)`,
      autoScroll: true,
      durationMs: 3000,
    });
  };

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <MousePointer className="w-4 h-4 text-cyan-400" />
            Recorded Interactions Log
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Every user click, keypress, and tap measured via Event Timing with React component attribution.
          </p>
        </div>

        {/* Filter & Search controls */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search target or React component..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-44 sm:w-56"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-1 text-xs">
            <Filter className="w-3 h-3 text-slate-500 ml-1 mr-0.5" />
            {(['all', 'poor', 'needs-improvement', 'good'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterCategory(cat)}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                  filterCategory === cat
                    ? 'bg-slate-800 text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat === 'all' ? 'All' : cat === 'needs-improvement' ? 'Needs Work' : cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-slate-950/40 border border-dashed border-slate-800 rounded-xl p-8 text-center text-slate-500 text-xs">
          No matching interactions recorded. Interact with buttons or controls on this page to log events.
        </div>
      ) : (
        <div className="border border-slate-800/80 rounded-xl overflow-hidden">
          <div className="overflow-x-auto max-h-[380px]">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px] tracking-wider sticky top-0 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Event</th>
                  <th className="py-2.5 px-3">Target &amp; React Component</th>
                  <th className="py-2.5 px-3">Latency</th>
                  <th className="py-2.5 px-3">Phase Breakdown</th>
                  <th className="py-2.5 px-3 text-right">Actions / Signals</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {filtered.map((item) => {
                  const isSelected = selectedId === item.id;
                  const categoryBadgeColor =
                    item.category === 'good'
                      ? 'text-emerald-400'
                      : item.category === 'needs-improvement'
                      ? 'text-amber-400'
                      : 'text-rose-400';

                  const reactComponent =
                    item.reactComponents && item.reactComponents.length > 0
                      ? item.reactComponents[item.reactComponents.length - 1]
                      : null;

                  return (
                    <tr
                      key={item.id}
                      onClick={() => onSelect(item)}
                      className={`cursor-pointer transition-colors hover:bg-slate-800/40 ${
                        isSelected ? 'bg-cyan-950/40 border-l-2 border-cyan-500' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 font-semibold text-slate-300">
                        {item.type}
                      </td>
                      <td className="py-2.5 px-3 max-w-[240px]">
                        <div className="truncate text-slate-300 font-semibold" title={item.target}>
                          {item.target}
                        </div>
                        {reactComponent ? (
                          <div className="flex items-center gap-1 text-[10px] text-cyan-400 font-sans truncate">
                            <Layers className="w-2.5 h-2.5" />
                            <span>&lt;{reactComponent}&gt;</span>
                          </div>
                        ) : item.breadcrumbs && item.breadcrumbs.length > 1 ? (
                          <div className="text-[10px] text-slate-500 truncate" title={item.breadcrumbs.join(' > ')}>
                            {item.breadcrumbs.slice(-2).join(' > ')}
                          </div>
                        ) : null}
                      </td>
                      <td className={`py-2.5 px-3 font-bold ${categoryBadgeColor}`}>
                        {item.breakdown.duration}ms
                      </td>
                      <td className="py-2.5 px-3 w-40">
                        <div className="flex h-2 w-full bg-slate-950 rounded-full overflow-hidden">
                          <div
                            className="bg-sky-500"
                            style={{ width: `${item.breakdown.inputDelayPercent}%` }}
                            title={`Input: ${item.breakdown.inputDelay}ms`}
                          />
                          <div
                            className="bg-violet-500"
                            style={{ width: `${item.breakdown.processingPercent}%` }}
                            title={`Proc: ${item.breakdown.processingDuration}ms`}
                          />
                          <div
                            className="bg-amber-500"
                            style={{ width: `${item.breakdown.presentationPercent}%` }}
                            title={`Pres: ${item.breakdown.presentationDelay}ms`}
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={(e) => handleHighlight(e, item)}
                            className="p-1 text-slate-400 hover:text-cyan-300 rounded hover:bg-slate-800 transition-colors"
                            title="Highlight Target Element in DOM"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {item.loafEntries.length > 0 && (
                            <span
                              className="px-1.5 py-0.5 rounded text-[10px] bg-orange-500/20 text-orange-400 border border-orange-500/30 flex items-center gap-1"
                              title="Long Animation Frame correlated"
                            >
                              <Flame className="w-2.5 h-2.5" />
                              LoAF
                            </span>
                          )}
                          {item.layoutThrashingCount > 0 && (
                            <span
                              className="px-1.5 py-0.5 rounded text-[10px] bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-1"
                              title={`${item.layoutThrashingCount} forced reflows during interaction`}
                            >
                              <AlertOctagon className="w-2.5 h-2.5" />
                              Reflow
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
