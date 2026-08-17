import { useEffect, useMemo, useState } from "react";
import ManufacturerCard from "./ManufacturerCard";

const sortModes = ["alphabetical", "rating-desc", "rating-asc"];
const PAGE_SIZE = 18;

export default function CompanyList({ searchTerm = "", filters = {} }) {
  const [sortMode, setSortMode] = useState(sortModes[0]);
  const [manufacturers, setManufacturers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  function handleSortChange(event) {
    setSortMode(event.target.value);
    setCurrentPage(1);
  }

  useEffect(() => {
    let isActive = true;
    async function fetchManufacturers() {
      setLoading(true);
      try {
        const params = new URLSearchParams();

        if(filters.location) params.append("location", filters.location)
        if(filters.priceLevels && filters.priceLevels.length > 0) {
          filters.priceLevels.forEach(priceLevel => params.append("priceLevel", priceLevel))
        }
        if(filters.productCategories && filters.productCategories.length > 0) {
          filters.productCategories.forEach(category => params.append("productCategory", category))
        }
        if(filters.services && filters.services.length > 0) {
          filters.services.forEach(service => params.append("services", service))
        }
        if(filters.moq) params.append("moq", filters.moq)
        if(filters.minRating) params.append("rating", filters.minRating)

        const queryString = params.toString();
        const url = queryString
          ? `${import.meta.env.VITE_API_URL}/manufacturers?${queryString}`
          : `${import.meta.env.VITE_API_URL}/manufacturers`;

        const response = await fetch(url);
        if (!response.ok) throw new Error("Failed to fetch manufacturers");
        const data = await response.json();
        if (isActive) {
          setManufacturers(data);
          setError("");
        }
      } catch (err) {
        if (isActive) setError("Unable to load manufacturers right now.");
      } finally {
        if (isActive) setLoading(false);
      }
    }
    fetchManufacturers();
    return () => { isActive = false; };
  }, [filters, searchTerm]);

  const filteredManufacturers = useMemo(() => {
    if(!searchTerm.trim()) return manufacturers;
    return manufacturers.filter((m) =>
      m.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [manufacturers, searchTerm]);

  const sortedManufacturers = useMemo(() => {
    const list = [...filteredManufacturers];
    if (sortMode === "rating-desc") {
      return list.sort((a, b) => (Number(b.rating ?? 0) || 0) - (Number(a.rating ?? 0) || 0));
    }
    if (sortMode === "rating-asc") {
      return list.sort((a, b) => (Number(a.rating ?? 0) || 0) - (Number(b.rating ?? 0) || 0));
    }
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredManufacturers, sortMode]);

  const totalPages = Math.max(1, Math.ceil(sortedManufacturers.length / PAGE_SIZE));

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const pagedManufacturers = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return sortedManufacturers.slice(start, start + PAGE_SIZE);
  }, [sortedManufacturers, currentPage]);

  const paginationItems = useMemo(() => {
    const items = [];
    if (totalPages <= 6) {
      for (let page = 1; page <= totalPages; page += 1) items.push(page);
      return items;
    }
    items.push(1);
    if (currentPage > 3) items.push("ellipsis");
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    for (let page = start; page <= end; page += 1) items.push(page);
    if (currentPage < totalPages - 2) items.push("ellipsis");
    items.push(totalPages);
    return items;
  }, [currentPage, totalPages]);

  return (
    <section className="flex-1 px-1 py-2 space-y-3 md:px-10 md:py-12 md:space-y-8">
      <header className="mb-2 md:mb-10">
        <p className="text-[10px] md:text-xs uppercase tracking-[0.35em] text-gray-400">
          PinPoint
        </p>
        <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
          <p className="text-3xl font-light text-gray-900 md:text-5xl">
            Browse manufacturers
          </p>
          <label className="flex items-center gap-2 text-xs md:text-sm text-[#2A2A2A]">
            Sort:
            <select
              value={sortMode}
              onChange={handleSortChange}
              className="rounded-md border border-[#E6E6E6] bg-white px-2 py-1 md:px-3 md:py-2 text-xs md:text-sm shadow-[0_2px_8px_rgba(0,0,0,0.05)] hover:shadow-[0_3px_10px_rgba(0,0,0,0.08)] transition focus:outline-none"
            >
              <option value="alphabetical">Alphabetical (A→Z)</option>
              <option value="rating-desc">Rating (High→Low)</option>
              <option value="rating-asc">Rating (Low→High)</option>
            </select>
          </label>
        </div>
        <p className="mt-1 md:mt-3 text-[10px] md:text-sm text-gray-500">
          Showing {sortedManufacturers.length} manufacturer{sortedManufacturers.length !== 1 ? 's' : ''} • Page {currentPage} of {totalPages}
        </p>
      </header>

      {loading && <div className="text-xs md:text-sm text-gray-500">Loading manufacturers...</div>}
      {error && <div className="text-xs md:text-sm text-red-500">{error}</div>}

      {!loading && !error && sortedManufacturers.length === 0 && (
        <div className="text-xs md:text-sm text-gray-500">No manufacturers found matching "{searchTerm}"</div>
      )}

      <div data-testid="manufacturer-grid" className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-6">
        {pagedManufacturers.map((m) => (
          <ManufacturerCard
            key={m.manufacturer_id || m.name}
            {...m}
            rating={m.rating ?? 0}
          />
        ))}
      </div>

      {totalPages > 1 && (
        <nav className="flex items-center justify-center gap-1 md:gap-2 pt-4 md:pt-6">
          {paginationItems.map((item, index) =>
            item === "ellipsis" ? (
              <span key={`ellipsis-${index}`} className="px-1 md:px-2 text-gray-400">…</span>
            ) : (
              <button
                key={`page-${item}`}
                type="button"
                onClick={() => setCurrentPage(item)}
                className={`min-w-[28px] md:min-w-[36px] rounded-lg px-2 md:px-3 py-1 md:py-2 text-xs md:text-sm font-medium transition ${
                  item === currentPage
                    ? "bg-gray-900 text-white"
                    : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-100"
                }`}
              >
                {item}
              </button>
            )
          )}
        </nav>
      )}
    </section>
  );
}