// ManufacturerSavedByProfile.jsx  (NEW FILE)
import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

const ManufacturerSavedByProfile = ({ manufacturerId }) => {
  const { authHeaders, authLoading } = useAuth();
  const [users, setUsers] = useState([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const USERS_PER_PAGE = 6;

  useEffect(() => {
    if (!manufacturerId || authLoading || !authHeaders?.Authorization) return;
    const fetchSavedBy = async () => {
      try {
        const res = await fetch(
          `${import.meta.env.VITE_API_URL}/manufacturers/${manufacturerId}/saved_by`,
          { headers: authHeaders }
        );
        if (!res.ok) return; // 403 if not their own manufacturer — silently skip
        const data = await res.json();
        setUsers(data.users ?? []);
        setCount(data.count ?? 0);
      } catch (err) {
        console.error('Failed to fetch saved-by users:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSavedBy();
  }, [manufacturerId, authHeaders, authLoading]);

  if (loading) return <div className="p-4">Loading...</div>;

  const indexOfLast = currentPage * USERS_PER_PAGE;
  const indexOfFirst = indexOfLast - USERS_PER_PAGE;
  const currentUsers = users.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.ceil(users.length / USERS_PER_PAGE);

  return (
    <div className="p-4 border border-gray-300 rounded mt-4 mb-4">
      <h2 className="text-xl font-bold mb-4">Saved By ({count})</h2>

      {users.length === 0 ? (
        <p className="text-gray-500">No one has saved your profile yet</p>
      ) : (
        <>
          <div className="space-y-2">
            {currentUsers.map((u) => (
              <div key={u.user_id} className="flex items-center gap-3 border border-gray-200 p-3 rounded">
                <img
                  src={u.profile_pic_url || '/default-pfp.png'}
                  alt={u.name}
                  className="w-8 h-8 rounded-full object-cover border border-gray-300 flex-shrink-0"
                />
                <span className="text-sm font-medium text-gray-800">{u.name || 'Unnamed user'}</span>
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

export default ManufacturerSavedByProfile;