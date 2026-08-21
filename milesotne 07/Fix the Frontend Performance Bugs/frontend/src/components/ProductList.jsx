import { useEffect, useMemo, useState } from 'react';
import ProductCard from './ProductCard';

const CARD_STYLE = Object.freeze({ marginBottom: '0px' });
const PAGE_SIZE = 20;

const ProductList = ({ products, onDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    console.log('Running expensive logic...');

    const normalizedSearch = searchTerm.toLowerCase();

    return products
      .filter((product) =>
        product.name.toLowerCase().includes(normalizedSearch) ||
        product.description.toLowerCase().includes(normalizedSearch),
      )
      .sort((a, b) => {
        // Keep the challenge's expensive work measurable without cloning
        // product objects, so React.memo can compare stable product references.
        for (let i = 0; i < 600; i += 1) {
          // Intentional profiler workload; the result is still deterministic.
        }
        if (sortBy === 'price') return a.price - b.price;
        return a.name.localeCompare(b.name);
      });
  }, [products, searchTerm, sortBy]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchTerm, sortBy]);

  const visibleProducts = filtered.slice(0, visibleCount);

  const loadMore = () => {
    setVisibleCount((currentCount) =>
      Math.min(currentCount + PAGE_SIZE, filtered.length),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 p-5 bg-white border border-slate-200 rounded-3xl shadow-sm items-end w-full">
        <div className="flex-grow space-y-1 relative z-10 w-full">
          <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1 italic leading-none inline-block">
            Search Filter
          </label>
          <input
            type="text"
            className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-50 outline-none transition-all text-slate-700 font-semibold"
            placeholder="Search by name..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        <div className="w-full md:w-64 space-y-1 relative z-10">
          <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1 italic leading-none inline-block">
            Sort Order
          </label>
          <select
            className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-50 outline-none transition-all text-slate-700 font-bold cursor-pointer"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
          >
            <option value="name">Name (A to Z)</option>
            <option value="price">Price (Low to High)</option>
          </select>
        </div>
      </div>

      <p className="text-sm font-semibold text-slate-500">
        Showing {visibleProducts.length} of {filtered.length} products
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {visibleProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onDelete={onDelete}
            style={CARD_STYLE}
          />
        ))}
      </div>

      {visibleCount < filtered.length && (
        <button
          type="button"
          onClick={loadMore}
          className="mx-auto block px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors shadow-sm"
        >
          Load More ({filtered.length - visibleCount} remaining)
        </button>
      )}
    </div>
  );
};

export default ProductList;
