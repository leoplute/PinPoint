import { useNavigate } from "react-router-dom";
import { supabase } from "../API/supabaseClient";
import { useMemo } from "react";

export default function ManufacturerCard({
  manufacturer_id,
  name,
  location,
  rating,
  logo_extension,
}) {
  const navigate = useNavigate();

  const imageUrl = useMemo(() => {
    if (!manufacturer_id || !logo_extension) return null;
    const { data } = supabase.storage
      .from('manufacturer-logos')
      .getPublicUrl(`${manufacturer_id}.${logo_extension}`);
    return data.publicUrl;
  }, [manufacturer_id, logo_extension]);

  function handleViewProfile() {
    if (!manufacturer_id) return;
    navigate(`/manufacturers/${manufacturer_id}`);
  }

  return (
    <article className="rounded-2xl bg-white border border-[#E6E6E6]
                        shadow-[0_4px_12px_rgba(0,0,0,0.05)]
                        overflow-hidden hover:shadow-[0_6px_14px_rgba(0,0,0,0.08)]
                        transition-shadow cursor-pointer">

      <div className="p-3 md:p-5 space-y-2 md:space-y-3">
        {/* Stars */}
        <div className="flex text-[#FFC043] gap-[2px] text-sm md:text-base">
          {"★".repeat(Math.floor(rating))}
          {"☆".repeat(5 - Math.floor(rating))}
        </div>

        {/* Image area — shorter on mobile */}
        <div className="w-full h-20 md:h-40 bg-white flex items-center justify-center text-xs md:text-sm text-gray-500">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={`${name} logo`}
              className="w-full h-full object-contain p-2 md:p-4"
            />
          ) : (
            "Images Placeholder"
          )}
        </div>

        {/* Name */}
        <h2 className="text-sm md:text-lg font-medium text-[#2A2A2A] leading-tight">{name}</h2>
        {/* Location */}
        <p className="text-xs md:text-sm text-[#7A7A7A]">{location}</p>

        <button
          onClick={handleViewProfile}
          className="w-full rounded-md bg-[#141414] py-1.5 md:py-2 text-xs md:text-sm text-white
                     hover:bg-black transition disabled:opacity-60 disabled:cursor-not-allowed"
          disabled={!manufacturer_id}
        >
          View Profile
        </button>
      </div>
    </article>
  );
}