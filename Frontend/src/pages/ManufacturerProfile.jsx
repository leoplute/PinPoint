import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import NavBar from "../components/NavBar";
import ManufacturerProducts from "../components/ManufacturerProducts";
import ManufacturerCategories from "../components/ManufacturerCategories";
import ManufacturerServices from "../components/ManufacturerServices";
import ManufacturerMinimums from "../components/ManufacturerMinimums";
import ManufacturerReviews from "../components/ManufacturerReviews";

function InfoRow({ label, value }) {
  const resolved =
    value === null ||
    value === undefined ||
    value === "" ||
    value === "NULL" ||
    value === "EMPTY"
      ? "Not provided yet"
      : value;
  return (
    <div className="space-y-1">
      <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
      <p className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-800 break-words">
        {resolved}
      </p>
    </div>
  );
}

export default function ManufacturerProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { authHeaders, user } = useAuth();
  const [manufacturer, setManufacturer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSaved, setIsSaved] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const MOBILE_DESC_LIMIT = 150;

  useEffect(() => {
    let isActive = true;

    async function fetchManufacturer() {
      setLoading(true);
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/manufacturers/${id}`);
        if (!response.ok) {
          setError("We couldn't find that manufacturer yet");
          setManufacturer(null);
          throw new Error("Failed to fetch manufacturers");
        }
        const data = await response.json();
        if (!isActive) return;
        setManufacturer(data);
        setError("");
      } catch (err) {
        if (isActive) setError("Unable to load manufacturer right now.");
      } finally {
        if (isActive) setLoading(false);
      }
    }

    async function fetchSaveStatus() {
      if (!authHeaders) return;
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/manufacturers/${id}/save_status`, {
          headers: authHeaders,
        });
        const data = await res.json();
        if (isActive) setIsSaved(data.saved);
      } catch (err) {
        console.error("Failed to fetch save status:", err);
      }
    }

    fetchManufacturer();
    fetchSaveStatus();
    return () => { isActive = false; };
  }, [id]);

  const ratingDisplay =
    manufacturer && manufacturer.rating
      ? Number(manufacturer.rating).toFixed(1)
      : "No rating yet";

  const isOwnProfile = user && manufacturer && manufacturer.user_id === user.id;

  function handleRequestQuote() {
    if (!manufacturer) return;
    navigate("/request-quote", {
      state: {
        manufacturer: {
          id: manufacturer.manufacturer_id,
          name: manufacturer.name,
        },
      },
    });
  }

  async function handleToggleSave() {
    if (!authHeaders) return navigate("/login");
    setSaveLoading(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/manufacturers/${id}/save`, {
        method: "POST",
        headers: authHeaders,
      });
      const data = await res.json();
      setIsSaved(data.saved);
    } catch (err) {
      console.error("Failed to toggle save:", err);
    } finally {
      setSaveLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full bg-[#F3F4F6] md:p-6 md:gap-6">
      {/* Desktop sidebar */}
      <aside className="hidden md:block w-45">
        <NavBar />
      </aside>

      {/* Mobile navbar */}
      <div className="md:hidden">
        <NavBar />
      </div>

      {/* Main content */}
      <div className="flex-1 min-w-0 md:rounded-3xl bg-white md:p-10 md:shadow-sm space-y-4 md:space-y-6 p-4 pb-24">

        {/* ── MOBILE top bar: Back on left, star save btn on right ── */}
        <div className="flex items-center justify-between md:hidden">
          <button
            onClick={() => navigate(-1)}
            className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 transition"
          >
            ← Back
          </button>
          {user && !isOwnProfile && (
            <button
              onClick={handleToggleSave}
              disabled={saveLoading}
              className={`text-2xl transition ${isSaved ? "text-yellow-400" : "text-gray-300"}`}
            >
              {isSaved ? "★" : "☆"}
            </button>
          )}
        </div>

        {/* ── DESKTOP top bar: Back + label ── */}
        <div className="hidden md:flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 transition"
            >
              ← Back
            </button>
            <p className="text-xs uppercase tracking-[0.25em] text-gray-400">
              Manufacturer profile
            </p>
          </div>
        </div>

        {loading && <p className="text-sm text-gray-600">Loading manufacturer...</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}

        {!loading && !error && manufacturer && (
          <div className="space-y-4 md:space-y-6">

            {/* ── DESKTOP: name + all 3 buttons in original layout ── */}
            <div className="hidden md:flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-3xl font-semibold text-gray-900">
                {manufacturer.name || "Untitled manufacturer"}
              </h1>
              {!isOwnProfile && (
                <div className="flex flex-wrap gap-2">
                  <button
                    className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-black transition"
                    onClick={handleRequestQuote}
                  >
                    Request a quote
                  </button>
                  <button
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition"
                    onClick={() => navigate(`/ratings/${manufacturer.manufacturer_id}`)}
                  >
                    Add Rating
                  </button>
                  {user && (
                    <button
                      onClick={handleToggleSave}
                      disabled={saveLoading}
                      className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                        isSaved
                          ? "border-yellow-400 bg-yellow-50 text-yellow-700 hover:bg-yellow-100"
                          : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      {isSaved ? "★ Saved" : "☆ Save"}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* ── MOBILE: name only ── */}
            <h1 className="md:hidden text-xl font-semibold text-gray-900 break-words">
              {manufacturer.name || "Untitled manufacturer"}
            </h1>

            {/* Stars + rating + mobile Add Rating btn inline */}
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <span className="flex items-center gap-1 text-[#FFC043] text-lg">
                {"★".repeat(Math.max(0, Math.round(Number(manufacturer.rating) || 0))).padEnd(5, "☆")}
              </span>
              <span>{ratingDisplay}</span>
              {!isOwnProfile && (
                <button
                  className="md:hidden ml-auto rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 transition"
                  onClick={() => navigate(`/ratings/${manufacturer.manufacturer_id}`)}
                >
                  Add Rating
                </button>
              )}
            </div>

            {/* ── MOBILE: Request a quote full width ── */}
            {!isOwnProfile && (
              <button
                className="md:hidden w-full rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-black transition"
                onClick={handleRequestQuote}
              >
                Request a quote
              </button>
            )}

            {/* Info grid — 1 col on mobile, 2 on desktop */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
              <InfoRow label="Location" value={manufacturer.location} />
              <InfoRow label="Address" value={manufacturer.address} />
              <InfoRow label="Phone" value={manufacturer.phone} />
              <InfoRow label="Email" value={manufacturer.email} />
              <InfoRow label="Contact" value={manufacturer.contactee} />
              <InfoRow label="Price Range" value={manufacturer.price_range} />
            </div>

            {/* Description */}
            <div>
              <p className="text-xs uppercase tracking-wide text-gray-500 mb-1">Description</p>
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 min-h-[80px] break-words">
                {(() => {
                  const desc = manufacturer.description &&
                    manufacturer.description !== "NULL" &&
                    manufacturer.description !== ""
                      ? manufacturer.description
                      : "No description available yet.";

                  const isLong = desc.length > MOBILE_DESC_LIMIT;

                  return (
                    <>
                      {/* Mobile: truncate if long */}
                      <span className="md:hidden">
                        {isLong && !showFullDesc ? desc.slice(0, MOBILE_DESC_LIMIT) + "..." : desc}
                      </span>
                      {/* Desktop: always full */}
                      <span className="hidden md:inline">{desc}</span>
                      {/* Toggle button — mobile only, only if long */}
                      {isLong && (
                        <button
                          className="md:hidden block mt-2 text-xs text-blue-600 hover:underline"
                          onClick={() => setShowFullDesc(prev => !prev)}
                        >
                          {showFullDesc ? "Show less" : "Show more"}
                        </button>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>

            <ManufacturerProducts manufacturerId={id} />
            <ManufacturerCategories manufacturerId={id} />
            <ManufacturerServices manufacturerId={id} />
            <ManufacturerMinimums manufacturerId={id} />
            <ManufacturerReviews manufacturerId={id} />
          </div>
        )}
      </div>
    </div>
  );
}