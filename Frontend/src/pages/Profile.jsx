// Profile.jsx
import { useState, useRef, useEffect } from "react";
import NavBar from "../components/NavBar";
import LoginForm from "../components/LoginForm";
import { useAuth } from "../contexts/AuthContext"
import UserReviews from "../components/UserReviews";
import SavedDesignsProfile from "../components/SavedDesignsProfile";
import SavedManufacturers from "../components/SavedManufacturersProfile";
import ManufacturerReviewsProfile from "../components/ManufacturerReviewsProfile";
import ManufacturerSavedByProfile from "../components/ManufacturerSavedByProfile";

export default function Profile() {

  useEffect(() => {
    document.title = "Profile - PinPoint";
  }, []);
  
  const { user, logout, refreshUser, authHeaders, authLoading } = useAuth()

  const [selectedFile, setSelectedFile] = useState(null)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const fileInputRef = useRef(null)

  function handleUpdatePfpBtnClicked(){
    fileInputRef.current.click()
  }

  function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setShowConfirmDialog(true);
    }
  }

  function handleCancelUpload() {
    setSelectedFile(null);
    setShowConfirmDialog(false);
    fileInputRef.current.value = '';
  }

  async function handleConfirmUpload() {
    if (!selectedFile) return;

    setShowConfirmDialog(false);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/updatePFP`, {
        method: "POST",
        headers: authHeaders, 
        body: formData
      });

      if(!response.ok){
        const data = await response.json();
        alert("Failed to update profile picture: " + data.error);
      }

      await refreshUser()
      
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to upload image");
    } finally {
      setSelectedFile(null);
      fileInputRef.current.value = '';
    }
  }

  async function logoutUser(e) {
    e.preventDefault()

    try{
      await logout()
    } catch (error) {
      console.error(error.message || "Logout error")
    }
  }

  return (
    <div className="flex w-screen min-h-screen bg-[#F7F7F7] p-6 gap-6 md:flex-row flex-col md:p-6 p-4 gap-4 pb-24 md:pb-6">
      <aside className="hidden md:block w-45">
        <NavBar />
      </aside>

      <div className="md:hidden">
        <NavBar />
      </div>
      
      <div className="flex-1 md:p-8 p-2">
        {authLoading && !user ? (
          <div className="flex h-full min-h-[320px] items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50 text-sm text-gray-600">
            Restoring session...
          </div>
        ) : user ? (
          <div>

            {/* Profile Header Section */}
            <div className="flex items-center justify-between mb-2">
              
              {/* Left: avatar + name/email */}
              <div className="flex items-center gap-3 md:gap-6 min-w-0">
                
                {/* Desktop: Avatar + Update button stacked */}
                <div className="hidden md:flex flex-col items-center gap-1">
                  <img 
                    src={user.pfp_url} 
                    alt="Profile"
                    className="md:w-24 md:h-24 rounded-full object-cover border border-blue-500"
                  />
                  <button
                    onClick={handleUpdatePfpBtnClicked}
                    className="w-24 bg-gray-200 text-gray-700 py-1 text-xs rounded-lg hover:bg-gray-300 transition border border-black"
                  >
                    Update
                  </button>
                </div>

                {/* Mobile: just avatar inline with name */}
                <img 
                  src={user.pfp_url} 
                  alt="Profile"
                  className="md:hidden w-14 h-14 rounded-full object-cover border border-blue-500 flex-shrink-0"
                />
                
                {/* Name + email */}
                <div className="min-w-0">
                  <p className="text-base sm:text-lg md:text-5xl font-bold mb-0.5 leading-tight">
                    Welcome, {user.username || 'User'}
                  </p>
                  <p className="text-xs md:text-sm text-gray-500">{user.email}</p>
                </div>
              </div>

              {/* Desktop Logout */}
              <button 
                onClick={logoutUser}
                className="hidden md:block bg-red-500 text-white md:px-6 md:py-2 rounded-lg hover:bg-red-600 transition border border-black"
              >
                Log Out
              </button>
            </div>

            {/* Mobile: Update PFP + Logout row */}
            <div className="flex md:hidden gap-2 mb-2">
              <button
                onClick={handleUpdatePfpBtnClicked}
                className="flex-1 bg-gray-200 text-gray-700 py-0.5 text-[10px] rounded-lg hover:bg-gray-300 transition border border-black"
              >
                Update PFP
              </button>
              <button 
                onClick={logoutUser}
                className="flex-1 bg-red-500 text-white py-0.5 text-[10px] rounded-lg hover:bg-red-600 transition border border-black"
              >
                Log Out
              </button>
            </div>

            <hr className="border-t border-gray-400 mb-2 mx-2" />
            
            {user.role === 'manufacturer' ? (
              <>
                <SavedDesignsProfile userId={user.id} />
                <ManufacturerReviewsProfile manufacturerId={user.manufacturer_id} />
                <ManufacturerSavedByProfile manufacturerId={user.manufacturer_id} />
              </>
            ) : (
              <>
                <SavedDesignsProfile userId={user.id} />
                <SavedManufacturers />
                <UserReviews userId={user.id} />
              </>
            )}

            {showConfirmDialog && (
              <div className="fixed inset-0 bg-gray bg-opacity-10 flex items-center justify-center z-50">
                <div className="bg-white rounded-xl p-6 shadow-xl max-w-sm w-full mx-4">
                  <h3 className="text-lg font-semibold mb-2">Update Profile Picture?</h3>
                  <p className="text-sm text-gray-500 mb-4">{selectedFile?.name}</p>
                  <div className="flex gap-3 justify-end">
                    <button
                      onClick={handleCancelUpload}
                      className="px-4 py-2 rounded-lg bg-gray-200 text-gray-700 hover:bg-gray-300 transition text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleConfirmUpload}
                      className="px-4 py-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600 transition text-sm"
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              </div>
            )}

            <input 
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept="image/jpeg,image/png,image/webp"
              style={{ display: 'none' }}
            />
          </div>
        ) : (
          <LoginForm/>
        )}
      </div>
    </div>
  );
}