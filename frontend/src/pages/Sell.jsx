import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";
import { ShieldCheck, AlertTriangle, FileText, X, CheckCircle2 } from "lucide-react";

const categories = ["Phones", "Laptops", "Tablets", "Cameras", "Audio", "Gaming", "Accessories", "TVs"];

export default function Sell() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("edit");

  const [form, setForm] = useState({
    title: "", description: "", price: "", category: "",
    location: "", condition: "", years_used: "",
  });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [gstBill, setGstBill] = useState(null);
  const [gstBillName, setGstBillName] = useState("");
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (!user) navigate("/login"); }, [user]);

  useEffect(() => {
    if (editId) {
      API.get(`/products/${editId}`).then((res) => {
        const p = res.data;
        setForm({
          title: p.title, description: p.description, price: p.price,
          category: p.category, location: p.location, condition: p.condition,
          years_used: p.years_used ?? "",
        });
        if (p.image_url) setPreview(`http://127.0.0.1:8000${p.image_url}`);
      });
    }
  }, [editId]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) { setImage(file); setPreview(URL.createObjectURL(file)); }
  };

  const handleBillChange = (e) => {
    const file = e.target.files[0];
    if (file) { setGstBill(file); setGstBillName(file.name); }
  };

  const handleRemoveBill = () => { setGstBill(null); setGstBillName(""); };

  const handleSubmit = async () => {
    if (!form.title || !form.price || !form.category) return;
    if (gstBill && !disclaimerAccepted) {
      alert("Please accept the document authenticity disclaimer before uploading.");
      return;
    }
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
      if (form.years_used !== "") formData.append("years_used", form.years_used);
      if (image) formData.append("image", image);
      if (gstBill) formData.append("gst_bill", gstBill);

      let res;
      if (editId) {
        res = await API.put(`/products/${editId}`, formData, { headers: { "Content-Type": "multipart/form-data" } });
      } else {
        res = await API.post("/products", formData, { headers: { "Content-Type": "multipart/form-data" } });
      }

      setVerificationResult(res.data?.verification ?? null);
      setSubmitted(true);
    } catch {
      alert("Failed to save listing. Please try again.");
    }
    setLoading(false);
  };

  if (submitted) {
    const flagged = verificationResult?.flagged;
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center font-sans p-6">
        <motion.div className="text-center max-w-md" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
          <div className="text-6xl mb-4">{flagged ? "⚠️" : "🎉"}</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            {editId ? "Listing Updated!" : "Listing Posted!"}
          </h2>

          {verificationResult && (
            <div className={`mt-4 mb-5 rounded-2xl p-5 text-left border ${flagged ? "bg-orange-50 border-orange-200" : "bg-emerald-50 border-emerald-200"}`}>
              <div className="flex items-center gap-2 mb-2 font-bold text-sm">
                {flagged
                  ? <><AlertTriangle size={16} className="text-orange-500" /><span className="text-orange-700">Condition Flagged for Review</span></>
                  : <><CheckCircle2 size={16} className="text-emerald-600" /><span className="text-emerald-700">Condition Verified ✅</span></>
                }
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                {flagged
                  ? verificationResult.reason || "Our system found a potential mismatch. An admin will review your listing."
                  : `Your listing condition matches the expected range for a ${verificationResult.age_years?.toFixed(1)}-year-old ${form.category}.`
                }
              </p>
            </div>
          )}

          <p className="text-gray-500 text-sm mb-6">
            {flagged
              ? "Your listing is live but under review. You may receive a notification from the admin."
              : (editId ? "Your listing has been updated." : "Your product is now live on ThriftKart.")}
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

            {/* ── YEARS USED ─────────────────────────────────────────── */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                How long have you used this? <span className="normal-case font-normal text-gray-400">(years)</span>
              </label>
              <input
                value={form.years_used}
                placeholder="e.g. 2 (leave blank if unsure)"
                type="number"
                min="0"
                step="0.5"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition"
                onChange={(e) => setForm({ ...form, years_used: e.target.value })}
              />
            </div>

            {/* ── GST BILL UPLOAD ─────────────────────────────────────── */}
            <div className="border-t border-gray-100 pt-5">
              <div className="flex items-center gap-2 mb-1">
                <ShieldCheck size={16} className="text-teal-500" />
                <label className="block text-xs font-semibold text-gray-700 uppercase">
                  Upload Tax Invoice / GST Bill
                  <span className="ml-2 text-[10px] font-normal text-teal-600 normal-case bg-teal-50 px-2 py-0.5 rounded-full border border-teal-100">
                    Boosts buyer trust
                  </span>
                </label>
              </div>
              <p className="text-xs text-gray-400 mb-3 ml-0.5">
                Optional but recommended. Our system extracts the purchase year and verifies your listed condition automatically.
              </p>

              {!gstBillName ? (
                <label className="border-2 border-dashed border-gray-200 rounded-xl h-24 flex flex-col items-center justify-center text-gray-400 hover:border-teal-400 transition cursor-pointer">
                  <FileText size={22} className="mb-1.5 text-gray-300" />
                  <span className="text-xs font-medium">Click to upload invoice</span>
                  <span className="text-[10px] text-gray-300 mt-0.5">JPG, PNG, PDF</span>
                  <input type="file" accept="image/*,.pdf" className="hidden" onChange={handleBillChange} />
                </label>
              ) : (
                <div className="flex items-center gap-3 px-4 py-3 bg-teal-50 border border-teal-200 rounded-xl">
                  <FileText size={18} className="text-teal-500 flex-shrink-0" />
                  <span className="text-xs font-medium text-teal-800 flex-1 truncate">{gstBillName}</span>
                  <button onClick={handleRemoveBill} className="text-gray-400 hover:text-rose-400 transition flex-shrink-0">
                    <X size={16} />
                  </button>
                </div>
              )}

              {/* Disclaimer — shown only when a bill is attached */}
              <AnimatePresence>
                {gstBillName && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                    className="mt-3 overflow-hidden"
                  >
                    <label className="flex items-start gap-3 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={disclaimerAccepted}
                        onChange={(e) => setDisclaimerAccepted(e.target.checked)}
                        className="mt-0.5 accent-teal-500 flex-shrink-0"
                      />
                      <p className="text-[11px] text-gray-500 leading-relaxed group-hover:text-gray-700 transition">
                        <span className="font-semibold text-gray-700">Authenticity Declaration: </span>
                        By uploading this document, I confirm it is a genuine purchase invoice and has not been altered.
                        Submitting false or edited documents may result in a{" "}
                        <span className="text-rose-500 font-semibold">permanent ban</span> from ThriftKart.
                      </p>
                    </label>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              onClick={handleSubmit}
              disabled={loading || (gstBill && !disclaimerAccepted)}
              className="w-full bg-teal-500 hover:bg-teal-400 disabled:opacity-60 disabled:cursor-not-allowed text-white py-3 rounded-xl font-semibold text-sm transition shadow-md shadow-teal-100 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  {gstBill ? "Verifying bill..." : "Saving..."}
                </>
              ) : (
                editId ? "Update Listing" : "Post Listing"
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}