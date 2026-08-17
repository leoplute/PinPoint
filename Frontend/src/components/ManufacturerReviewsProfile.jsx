// ManufacturerReviewsProfile.jsx  (NEW FILE)
import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

const ManufacturerReviewsProfile = ({ manufacturerId }) => {
  const { authHeaders, authLoading } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const REVIEWS_PER_PAGE = 4;

  useEffect(() => {
    if (!manufacturerId || authLoading) return;
    const fetchReviews = async () => {
      try {
        // reuses the existing public endpoint — no auth needed
        const res = await fetch(
          `${import.meta.env.VITE_API_URL}/reviews/manufacturer/${manufacturerId}`
        );
        const data = await res.json();
        setReviews(data.reviews ?? []);
      } catch (err) {
        console.error('Failed to fetch manufacturer reviews:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReviews();
  }, [manufacturerId, authLoading]);

  if (loading) return <div className="p-4">Loading reviews...</div>;

  const indexOfLast = currentPage * REVIEWS_PER_PAGE;
  const indexOfFirst = indexOfLast - REVIEWS_PER_PAGE;
  const currentReviews = reviews.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.ceil(reviews.length / REVIEWS_PER_PAGE);

  return (
    <div className="p-4 border border-gray-300 rounded mt-4 mb-4">
      <h2 className="text-xl font-bold mb-4">Reviews Received ({reviews.length})</h2>

      {reviews.length === 0 ? (
        <p className="text-gray-500">No reviews yet</p>
      ) : (
        <>
          <div className="space-y-3">
            {currentReviews.map((review) => (
              <div key={review.id} className="border border-gray-200 p-3 rounded">
                <div className="flex justify-between items-start mb-2 gap-2">
                  <h3 className="text-base md:text-lg font-semibold text-gray-900 leading-tight">
                    {review.user_name}
                  </h3>
                  <span className="text-xs text-gray-400 whitespace-nowrap">
                    {new Date(review.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center mb-2">
                  <span className="text-yellow-500 text-sm">
                    {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                  </span>
                </div>
                <p className="text-sm text-gray-500">{review.message}</p>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-4">
              <button
                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 border rounded disabled:opacity-50 text-sm"
              >Prev</button>
              <span className="px-3 py-1 text-sm">{currentPage} / {totalPages}</span>
              <button
                onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 border rounded disabled:opacity-50 text-sm"
              >Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ManufacturerReviewsProfile;