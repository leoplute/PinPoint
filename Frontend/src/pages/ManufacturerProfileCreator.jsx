import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import NavBar from "../components/NavBar";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../contexts/AuthContext";

export default function ManufacturerProfileCreator() {
  const navigate = useNavigate();
  const { signup, user } = useAuth();
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [scrollDirection, setScrollDirection] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);

  const [formData, setFormData] = useState({
    // Page 1 - Account info (manufacturerName used as username too)
    manufacturerName: "",
    email: "",
    password: "",
    // Page 2 - Company info
    street: "",
    city: "",
    state: "",
    zip: "",
    phone: "",
    contactee: "",
    description: "",
    // Page 3 - Services
    services: [],
    // Page 4 - Product Categories
    productCategories: [],
    // Page 5 - Price Levels
    priceLevels: [],
    // Page 6 - MOQ
    minimums: [],
  });

  // Fetch services
  const { data: services = [] } = useQuery({
    queryKey: ["services"],
    queryFn: async () => {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/manufacturers/services`);
      if (!response.ok) throw new Error("Failed to fetch services");
      return response.json();
    },
  });

  // Fetch product categories
  const { data: productCategories = [] } = useQuery({
    queryKey: ["productCategories"],
    queryFn: async () => {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/manufacturers/product-categories`);
      if (!response.ok) throw new Error("Failed to fetch product categories");
      return response.json();
    },
  });

  // Fetch price levels
  const { data: priceLevels = [] } = useQuery({
    queryKey: ["priceLevels"],
    queryFn: async () => {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/manufacturers/prices`);
      if (!response.ok) throw new Error("Failed to fetch price levels");
      return response.json();
    },
  });

  // Fetch minimums (MOQ)
  const { data: minimums = [] } = useQuery({
    queryKey: ["minimums"],
    queryFn: async () => {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/manufacturers/minimums`);
      if (!response.ok) throw new Error("Failed to fetch minimums");
      return response.json();
    },
  });

  useEffect(() => {
    document.title = "Create Manufacturer Profile - PinPoint";
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setError(null);
  };

  const handleLogoSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/svg+xml"];
    if (!allowedTypes.includes(file.type)) {
      setError("Logo must be a JPEG, PNG, WebP, or SVG file");
      e.target.value = "";
      return;
    }

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleServiceToggle = (serviceId) => {
    setFormData((prev) => ({
      ...prev,
      services: prev.services.includes(serviceId)
        ? prev.services.filter((id) => id !== serviceId)
        : [...prev.services, serviceId],
    }));
    setError(null);
  };

  const handleProductCategoryToggle = (categoryId) => {
    setFormData((prev) => ({
      ...prev,
      productCategories: prev.productCategories.includes(categoryId)
        ? prev.productCategories.filter((id) => id !== categoryId)
        : [...prev.productCategories, categoryId],
    }));
    setError(null);
  };

  const handlePriceLevelToggle = (priceId) => {
    setFormData((prev) => ({
      ...prev,
      priceLevels: prev.priceLevels.includes(priceId)
        ? prev.priceLevels.filter((id) => id !== priceId)
        : [...prev.priceLevels, priceId],
    }));
    setError(null);
  };

  const handleMinimumToggle = (minimumId) => {
    setFormData((prev) => ({
      ...prev,
      minimums: prev.minimums.includes(minimumId)
        ? prev.minimums.filter((id) => id !== minimumId)
        : [...prev.minimums, minimumId],
    }));
    setError(null);
  };

  // Page 1: account credentials — manufacturerName doubles as username
  const validatePage1 = () => {
    if (!formData.manufacturerName.trim()) {
      setError("Manufacturer name is required");
      return false;
    }
    if (!formData.email.trim()) {
      setError("Email is required");
      return false;
    }
    if (!formData.password) {
      setError("Password is required");
      return false;
    }
    return true;
  };

  // Page 2: company info (manufacturerName already collected on page 1)
  const validatePage2 = () => {
    if (!formData.street.trim()) {
      setError("Street is required");
      return false;
    }
    if (!formData.city.trim()) {
      setError("City is required");
      return false;
    }
    if (!formData.state.trim()) {
      setError("State is required");
      return false;
    }
    if (!formData.zip.trim()) {
      setError("Zip code is required");
      return false;
    }
    if (!formData.phone.trim()) {
      setError("Phone number is required");
      return false;
    }
    if (!formData.contactee.trim()) {
      setError("Contactee name is required");
      return false;
    }
    if (!formData.description.trim()) {
      setError("Description is required");
      return false;
    }
    return true;
  };

  const validatePage3 = () => {
    if (formData.services.length === 0) {
      setError("Please select at least one service");
      return false;
    }
    return true;
  };

  const validatePage4 = () => {
    if (formData.productCategories.length === 0) {
      setError("Please select at least one product category");
      return false;
    }
    return true;
  };

  const validatePage5 = () => {
    if (formData.priceLevels.length === 0) {
      setError("Please select at least one price level");
      return false;
    }
    return true;
  };

  // Page 6: MOQ
  const validatePage6 = () => {
    if (formData.minimums.length === 0) {
      setError("Please select at least one MOQ option");
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (currentPage === 1 && validatePage1()) {
      setScrollDirection("next");
      setCurrentPage(2);
    } else if (currentPage === 2 && validatePage2()) {
      setScrollDirection("next");
      setCurrentPage(3);
    } else if (currentPage === 3 && validatePage3()) {
      setScrollDirection("next");
      setCurrentPage(4);
    } else if (currentPage === 4 && validatePage4()) {
      setScrollDirection("next");
      setCurrentPage(5);
    } else if (currentPage === 5 && validatePage5()) {
      setScrollDirection("next");
      setCurrentPage(6);
    }
  };

  const handlePrevious = () => {
    if (currentPage > 1) {
      setScrollDirection("previous");
      setCurrentPage(currentPage - 1);
      setError(null);
    }
  };

  useEffect(() => {
    if (scrollDirection === "next") {
      window.scrollTo(0, 0);
    } else if (scrollDirection === "previous") {
      window.scrollTo(0, document.body.scrollHeight);
    }
    setScrollDirection(null);
  }, [currentPage, scrollDirection]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validatePage6()) return;

    setLoading(true);
    setError(null);

    try {
      // manufacturerName is used as both the username and manufacturer_name
      const signupResult = await signup(formData.manufacturerName, formData.email, formData.password);
      const createdUserId =
        signupResult?.session?.user?.id ??
        signupResult?.user?.id ??
        user?.id;

      if (!createdUserId) {
        throw new Error("User account was created, but the user ID was not ready yet. Please try again.");
      }

      // Call backend to create the manufacturer account
      const response = await fetch(`${import.meta.env.VITE_API_URL}/manufacturers/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: createdUserId,
          username: formData.manufacturerName,
          email: formData.email,
          password: formData.password,
          manufacturer_name: formData.manufacturerName,
          street: formData.street,
          city: formData.city,
          state: formData.state,
          zip: formData.zip,
          phone: formData.phone,
          manufacturer_email: formData.email,
          contactee: formData.contactee,
          description: formData.description,
          services: formData.services,
          product_categories: formData.productCategories,
          price_levels: formData.priceLevels,
          minimums: formData.minimums,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Failed to create manufacturer profile");
      }

      const responseData = await response.json();

      // Logo upload in its own try/catch — profile already created, logo is optional
      if (logoFile) {
        try {
          const extension = logoFile.name.split(".").pop();
          const logoFormData = new FormData();
          logoFormData.append("file", logoFile);
          logoFormData.append("manufacturer_id", responseData.manufacturer_id);
          logoFormData.append("extension", extension);
          logoFormData.append("user_id", createdUserId);

          const logoResponse = await fetch(`${import.meta.env.VITE_API_URL}/manufacturers/upload-logo`, {
            method: "POST",
            body: logoFormData,
          });

          if (!logoResponse.ok) {
            console.error("Logo upload failed:", await logoResponse.json());
          }
        } catch (logoErr) {
          console.error("Logo upload error:", logoErr);
        }
      }

      navigate("/profile");
    } catch (err) {
      setError(err.message || "An error occurred while creating your profile");
      window.scrollTo(0, 0);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex w-screen min-h-screen bg-[#F7F7F7] p-6 gap-6 max-md:flex-col max-md:p-4 max-md:gap-4">
      <aside className="w-45 max-md:w-full">
        <NavBar />
      </aside>

      <div className="flex-1 p-8 max-md:p-4 flex items-center justify-center">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-1">
              Create Manufacturer Profile
            </h2>
            <p className="text-gray-600 mb-6 text-sm">
              Page {currentPage} of 6
            </p>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">

              {/* Page 1 - Account Info: manufacturer name doubles as username */}
              {currentPage === 1 && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Manufacturer Name
                    </label>
                    <input
                      type="text"
                      name="manufacturerName"
                      value={formData.manufacturerName}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                      required
                    />
                  </div>
                </>
              )}

              {/* Page 2 - Company Info (manufacturerName already on page 1) */}
              {currentPage === 2 && (
                <>
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">Address</h3>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Street
                      </label>
                      <input
                        type="text"
                        name="street"
                        value={formData.street}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        State
                      </label>
                      <input
                        type="text"
                        name="state"
                        value={formData.state}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Zip Code
                      </label>
                      <input
                        type="text"
                        name="zip"
                        value={formData.zip}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Contactee
                    </label>
                    <input
                      type="text"
                      name="contactee"
                      value={formData.contactee}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      rows="4"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                      required
                    />
                  </div>

                  {/* Logo upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Company Logo <span className="text-gray-400">(optional)</span>
                    </label>
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp,image/svg+xml"
                      onChange={handleLogoSelect}
                      className="w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-sm file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200"
                    />
                    {logoPreview && (
                      <img
                        src={logoPreview}
                        alt="Logo preview"
                        className="mt-2 h-20 w-20 object-contain rounded border border-gray-200"
                      />
                    )}
                  </div>
                </>
              )}

              {/* Page 3 - Services */}
              {currentPage === 3 && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      Which services do you provide?
                    </label>
                    <div className="border border-gray-300 rounded-lg p-4 max-h-80 overflow-y-auto bg-white">
                      {services.length > 0 ? (
                        services.map((service) => (
                          <label
                            key={service.service_id}
                            className="flex items-center gap-2 mb-3 cursor-pointer hover:bg-gray-50 p-2 rounded"
                          >
                            <input
                              type="checkbox"
                              checked={formData.services.includes(service.service_id)}
                              onChange={() => handleServiceToggle(service.service_id)}
                              className="w-4 h-4 accent-blue-500"
                            />
                            <span className="text-sm text-gray-700">
                              {service.service_name}
                            </span>
                          </label>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500">Loading services...</p>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Page 4 - Product Categories */}
              {currentPage === 4 && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      Which product categories do you support?
                    </label>
                    <div className="border border-gray-300 rounded-lg p-4 max-h-80 overflow-y-auto bg-white">
                      {productCategories.length > 0 ? (
                        productCategories.map((category) => (
                          <label
                            key={category.product_category_id}
                            className="flex items-center gap-2 mb-3 cursor-pointer hover:bg-gray-50 p-2 rounded"
                          >
                            <input
                              type="checkbox"
                              checked={formData.productCategories.includes(
                                category.product_category_id
                              )}
                              onChange={() =>
                                handleProductCategoryToggle(category.product_category_id)
                              }
                              className="w-4 h-4 accent-blue-500"
                            />
                            <span className="text-sm text-gray-700">
                              {category.category_name}
                            </span>
                          </label>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500">Loading product categories...</p>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Page 5 - Price Levels */}
              {currentPage === 5 && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      Which price levels do you offer?
                    </label>
                    <div className="border border-gray-300 rounded-lg p-4 bg-white">
                      {priceLevels.length > 0 ? (
                        priceLevels.map((price) => (
                          <label
                            key={price.price_id}
                            className="flex items-center gap-2 mb-3 cursor-pointer hover:bg-gray-50 p-2 rounded"
                          >
                            <input
                              type="checkbox"
                              checked={formData.priceLevels.includes(price.price_id)}
                              onChange={() => handlePriceLevelToggle(price.price_id)}
                              className="w-4 h-4 accent-blue-500"
                            />
                            <span className="text-sm text-gray-700">
                              {price.price_level}
                            </span>
                          </label>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500">Loading price levels...</p>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Page 6 - MOQ */}
              {currentPage === 6 && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      Which MOQ (Minimum Order Quantity) options do you support?
                    </label>
                    <div className="border border-gray-300 rounded-lg p-4 bg-white">
                      {minimums.length > 0 ? (
                        minimums.map((minimum) => (
                          <label
                            key={minimum.minimum_id}
                            className="flex items-center gap-2 mb-3 cursor-pointer hover:bg-gray-50 p-2 rounded"
                          >
                            <input
                              type="checkbox"
                              checked={formData.minimums.includes(minimum.minimum_id)}
                              onChange={() => handleMinimumToggle(minimum.minimum_id)}
                              className="w-4 h-4 accent-blue-500"
                            />
                            <span className="text-sm text-gray-700">
                              {minimum.minimum_range}
                            </span>
                          </label>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500">Loading MOQ options...</p>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Navigation Buttons */}
              <div className="flex gap-3 pt-4">
                {currentPage > 1 && (
                  <button
                    type="button"
                    onClick={handlePrevious}
                    className="flex-1 bg-gray-300 text-gray-700 py-2 rounded font-semibold hover:bg-gray-400 transition"
                  >
                    Previous
                  </button>
                )}
                {currentPage < 6 && (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="flex-1 bg-black text-white py-2 rounded font-semibold hover:text-blue-500 transition"
                  >
                    Next
                  </button>
                )}
                {currentPage === 6 && (
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-black text-white py-2 rounded font-semibold hover:text-blue-500 transition disabled:opacity-50"
                  >
                    {loading ? "Submitting..." : "Submit"}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}