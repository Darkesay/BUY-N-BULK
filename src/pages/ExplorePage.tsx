import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { DEMO_CATEGORIES } from '../data/demoData';
import { useData } from '../context/DataContext';
import { GroupBuyCard } from '../components/GroupBuyCard';

export function ExplorePage() {
  const { groupBuys, hubs, loadingCatalog, usingDemoCatalog } = useData();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedHub, setSelectedHub] = useState('all');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'progress'>('default');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = groupBuys.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesHub = selectedHub === 'all' || item.hubId === selectedHub;
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.hubName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchesCat && matchesHub && matchesSearch;
    });

    const sorted = [...list];
    if (sortBy === 'price_asc') sorted.sort((a, b) => a.unitPriceNgn - b.unitPriceNgn);
    if (sortBy === 'price_desc') sorted.sort((a, b) => b.unitPriceNgn - a.unitPriceNgn);
    if (sortBy === 'progress') {
      sorted.sort((a, b) => b.committedQty / b.targetQty - a.committedQty / a.targetQty);
    }
    return sorted;
  }, [groupBuys, searchQuery, selectedCategory, selectedHub, sortBy]);

  return (
    <div className="bg-[#F8F5EA] min-h-[75vh] py-10">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold text-amber-800 mb-1.5">
            {usingDemoCatalog
              ? 'DEMO DATA · Illustrative prices, progress, and hubs (no real payments active)'
              : 'Live catalog · Payments disabled until provider configuration'}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#123B2A] mb-2">
            Explore Group Buys
          </h1>
          <p className="text-sm sm:text-base text-[#52635A] max-w-2xl">
            Search staple farm produce, filter by category or proposed collection hub, and compare unit terms before joining.
          </p>
        </div>

        {/* Search & filter controls */}
        <div className="bg-white border border-[#E6E1D3] rounded-2xl p-4 sm:p-5 mb-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-[#6B7A72] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <label htmlFor="market-search" className="sr-only">
                Search produce
              </label>
              <input
                id="market-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search rice, beans, garri, yam, or hub…"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#E2DDD0] text-sm text-[#18231D]"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="hub-filter" className="sr-only">
                Filter by collection hub
              </label>
              <select
                id="hub-filter"
                value={selectedHub}
                onChange={(e) => setSelectedHub(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#E2DDD0] text-sm text-[#18231D]"
              >
                <option value="all">All Collection Hubs</option>
                {hubs.map((hub) => (
                  <option key={hub.id} value={hub.id}>
                    {hub.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3 relative">
              <SlidersHorizontal className="w-4 h-4 text-[#6B7A72] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <label htmlFor="sort-select" className="sr-only">
                Sort group buys
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#E2DDD0] text-sm text-[#18231D]"
              >
                <option value="default">Sort: Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="progress">Progress: Highest Filled</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {DEMO_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.name;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#123B2A] text-white'
                      : 'bg-[#F8F5EA] text-[#52635A] hover:bg-[#ECE8DA] hover:text-[#123B2A]'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {loadingCatalog ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-96 bg-white border border-[#E6E1D3] rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-[#E6E1D3] rounded-2xl p-12 text-center">
            <h2 className="text-lg font-bold text-[#123B2A] mb-2">No matching group buys</h2>
            <p className="text-sm text-[#52635A] mb-5">
              Try clearing your search term or switching back to all categories and collection hubs.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setSelectedHub('all');
                setSortBy('default');
              }}
              className="px-5 py-2.5 rounded-full bg-[#123B2A] text-white text-sm font-semibold hover:bg-[#2F8F4E] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            <p className="text-xs text-[#52635A] mb-4 tabular-nums">
              Showing <strong className="text-[#123B2A]">{filtered.length}</strong> of {groupBuys.length} group purchase listings
              {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((item) => (
                <GroupBuyCard key={item.id} item={item} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
