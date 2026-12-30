import React from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { GroupBuy } from '../types';
import { formatNgn } from '../data/demoData';
import { useRouter } from '../context/RouterContext';

export function GroupBuyCard({ item }: { item: GroupBuy }) {
  const { navigate } = useRouter();
  const pct = Math.min(100, Math.round((item.committedQty / Math.max(1, item.targetQty)) * 100));

  return (
    <article className="bg-white border border-[#E6E1D3] rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[16/10] bg-[#ECE8DA] overflow-hidden">
        <img
          src={item.imageUrl}
          alt={item.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#52635A] mb-1">
          <span>{item.category}</span>
          {item.isDemoData && (
            <span className="text-amber-800 font-semibold">DEMO DATA</span>
          )}
        </div>

        <h3 className="text-base font-bold text-[#18231D] leading-snug mb-1.5">
          {item.title}
        </h3>

        <div className="flex items-baseline gap-2 mb-3 tabular-nums">
          <span className="text-lg font-extrabold text-[#123B2A]">
            {formatNgn(item.unitPriceNgn)}
          </span>
          {item.marketPriceNgn > item.unitPriceNgn && (
            <span className="text-xs text-[#6B7A72] line-through">
              {formatNgn(item.marketPriceNgn)}
            </span>
          )}
        </div>

        {/* Group progress */}
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs text-[#52635A] mb-1.5 tabular-nums">
            <span className="font-medium text-[#2F8F4E]">{pct}% filled</span>
            <span>
              {item.committedQty}/{item.targetQty} units
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#ECE8DA] overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div
              className="h-full rounded-full bg-[#2F8F4E]"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="space-y-1.5 text-xs text-[#52635A] mb-4 mt-auto">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#2F8F4E] shrink-0" />
            <span className="truncate">Ends: {item.closingDate}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#2F8F4E] shrink-0" />
            <span className="truncate">{item.hubName}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/group-buy/${item.id}`)}
          className="w-full py-2.5 px-4 rounded-full bg-[#123B2A] text-white text-sm font-semibold hover:bg-[#2F8F4E] transition-colors cursor-pointer"
        >
          Join Group
        </button>
      </div>
    </article>
  );
}
