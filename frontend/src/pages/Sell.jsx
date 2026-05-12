import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";

const categories = ["Phones", "Laptops", "Tablets", "Cameras", "Audio", "Gaming", "Accessories", "TVs"];

export default function Sell() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("edit");

  const [form, setForm] = useState({ title: "", description: "", price: "", category: "", location: "", condition: "" });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) navigate("/login");
  }, [user]);

  useEffect(() => {
    if (editId) {
      API.get(`/products/${editId}`).then((res) => {
        const p = res.data;
        setForm({
          title: p.title,
          description: p.description,
          price: p.price,
          category: p.category,
          location: p.location,
          condition: p.condition,
        });
        if (p.image_url) setPreview(`http://127.0.0.1:8000${p.image_url}`);
      });
    }
  }, [editId]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) { setImage(file); setPreview(URL.createObjectURL(file)); }
  };

  const handleSubmit = async () => {
    if (!form.title || !form.price || !form.category) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("title", form.title);
      formData.append("description", form.description);
      formData.append("price", form.price);
      formData.append("category", form.category);
      formData.append("condition", form.condition);
      formData.append("location", form.location);
      formData.append("seller", user.name);
      formData.append("seller_id", user.email);
      if (image) formData.append("image", image);

      if (editId) {
        await API.put(`/products/${editId}`, formData, { headers: { "Content-Type": "multipart/form-data" } });
      } else {
        await API.post("/products", formData, { headers: { "Content-Type": "multipart/form-data" } });
      }
      setSubmitted(true);
    } catch {
      alert("Failed to save listing. Please try again.");
    }
    setLoading(false);
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center font-sans">
        <motion.div className="text-center" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            {editId ? "Listing Updated!" : "Listing Posted!"}
          </h2>
          <p className="text-gray-500 mb-6">
            {editId ? "Your listing has been updated." : "Your product is now live on ThriftKart."}
          </p>
          <button onClick={() => navigate("/my-listings")} className="bg-teal-500 text-white px-6 py-3 rounded-xl font-semibold hover:bg-teal-400 transition">
            My Listings
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <Navbar showBack />

      <div className="max-w-2xl mx-auto px-6 pt-24 pb-16">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">
            {editId ? "Edit Listing" : "List a Product"}
          </h1>
          <p className="text-gray-500 text-sm mb-8">Fill in the details to {editId ? "update" : "post"} your listing.</p>

          {user && !editId && (
            <div className="bg-teal-50 border border-teal-200 rounded-2xl px-5 py-4 mb-6 flex items-start gap-3">
              <span className="text-2xl">🎉</span>
              <div>
                <p className="font-semibold text-teal-800 text-sm">Welcome to ThriftKart, {user.name}!</p>
                <p className="text-teal-600 text-xs mt-0.5">You're all set as a seller. Post your first listing below and start selling!</p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
            {/* Image Upload */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Photos</label>
              <label className="border-2 border-dashed border-gray-200 rounded-xl h-40 flex flex-col items-center justify-center text-gray-400 hover:border-teal-400 transition cursor-pointer overflow-hidden">
                {preview ? (
                  <img src={preview} alt="preview" className="w-full h-full object-cover" />
                ) : (
                  <>
                    <span className="text-3xl mb-2">📷</span>
                    <span className="text-sm">Click to upload image</span>
                    <span className="text-xs text-gray-300 mt-1">JPG, PNG supported</span>
                  </>
                )}
                <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
              </label>
            </div>

            {/* Title */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Title</label>
              <input
                value={form.title}
                placeholder="e.g. iPhone 13 Pro 256GB"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition"
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Description</label>
              <textarea
                value={form.description}
                rows={3}
                placeholder="Describe the condition, accessories included, reason for selling..."
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition resize-none"
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            {/* Price + Condition */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Price (₹)</label>
                <input
                  value={form.price}
                  placeholder="e.g. 25000"
                  type="number"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition"
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Condition</label>
                <select
                  value={form.condition}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition bg-white"
                  onChange={(e) => setForm({ ...form, condition: e.target.value })}
                >
                  <option value="">Select</option>
                  <option>Like New</option>
                  <option>Good</option>
                  <option>Fair</option>
                  <option>Poor</option>
                </select>
              </div>
            </div>

            {/* Category + Location */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Category</label>
                <select
                  value={form.category}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition bg-white"
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  <option value="">Select</option>
                  {categories.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Location</label>
                <input
                  value={form.location}
                  placeholder="e.g. Mumbai"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition"
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>
            </div>

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-white py-3 rounded-xl font-semibold text-sm transition shadow-md shadow-teal-100"
            >
              {loading ? "Saving..." : editId ? "Update Listing" : "Post Listing"}
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}