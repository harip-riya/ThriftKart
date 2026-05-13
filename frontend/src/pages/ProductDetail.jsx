import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";
import { toast } from "react-hot-toast";

const mockReviews = [
  {
    id: 1,
    user: "Kiran P.",
    rating: 5,
    comment: "Great seller! Product exactly as described. Fast response.",
    date: "12 Jan 2025",
  },
  {
    id: 2,
    user: "Meera S.",
    rating: 4,
    comment: "Good condition, minor scratches but acceptable. Happy with the deal.",
    date: "8 Jan 2025",
  },
];

const IMG_BASE = "http://127.0.0.1:8000";

function StarRating({ value, onChange }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange && onChange(star)}
          className={`text-2xl transition ${
            star <= value ? "text-yellow-400" : "text-gray-300"
          } ${onChange ? "hover:text-yellow-400 cursor-pointer" : "cursor-default"}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function OfferModal({ product, onClose, dark }) {
  const { user, makeOffer } = useAuth();
  const navigate = useNavigate();
  const [amount, setAmount] = useState("");
  const [sent, setSent] = useState(false);

  const handleSend = () => {
    if (!amount || isNaN(amount)) return;
    if (!user) {
      navigate("/login");
      return;
    }
    makeOffer(product.id, product.title, parseInt(amount), user.name);
    setSent(true);
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className={`rounded-2xl p-6 w-full max-w-sm shadow-2xl ${dark ? "bg-gray-800" : "bg-white"}`}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
      >
        {sent ? (
          <div className="text-center py-4">
            <p className="text-4xl mb-3">🎉</p>
            <p className={`font-bold text-lg mb-1 ${dark ? "text-white" : "text-gray-800"}`}>Offer Sent!</p>
            <p className="text-sm text-gray-400 mb-4">The seller will respond shortly.</p>
            <button
              onClick={onClose}
              className="bg-teal-500 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-teal-400 transition"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <h3 className={`text-lg font-bold mb-1 ${dark ? "text-white" : "text-gray-800"}`}>Make an Offer</h3>
            <p className="text-sm text-gray-400 mb-1">
              Listed price: <span className="text-teal-500 font-semibold">₹{Number(product.price).toLocaleString()}</span>
            </p>
            <p className="text-xs text-gray-400 mb-5">Enter your offer. The seller can accept or decline.</p>
            <div className="relative mb-4">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-semibold">₹</span>
              <input
                type="number"
                placeholder="Enter your offer"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={`w-full pl-8 pr-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition ${
                  dark ? "bg-gray-700 border-gray-600 text-white" : "border-gray-200 text-gray-800"
                }`}
              />
            </div>
            {amount && !isNaN(amount) && parseInt(amount) < product.price && (
              <p className="text-xs text-indigo-500 mb-3">
                💡 ₹{(product.price - parseInt(amount)).toLocaleString()} below listed price
              </p>
            )}
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className={`flex-1 py-3 rounded-xl border text-sm font-semibold transition ${
                  dark ? "border-gray-600 text-gray-300" : "border-gray-200 text-gray-600"
                }`}
              >
                Cancel
              </button>
              <button
                onClick={handleSend}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl text-sm font-semibold transition"
              >
                Send Offer
              </button>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

function ReportModal({ onClose, dark }) {
  const reasons = [
    "Fake listing",
    "Wrong category",
    "Spam / Duplicate",
    "Inappropriate content",
    "Suspected scam",
    "Other",
  ];
  const [selected, setSelected] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className={`rounded-2xl p-6 w-full max-w-sm shadow-2xl ${dark ? "bg-gray-800" : "bg-white"}`}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
      >
        {sent ? (
          <div className="text-center py-4">
            <p className="text-4xl mb-3">✅</p>
            <p className={`font-bold text-lg mb-1 ${dark ? "text-white" : "text-gray-800"}`}>Report Submitted</p>
            <p className="text-sm text-gray-400 mb-4">Thanks for helping keep ThriftKart safe.</p>
            <button
              onClick={onClose}
              className="bg-teal-500 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-teal-400 transition"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <h3 className={`text-lg font-bold mb-1 ${dark ? "text-white" : "text-gray-800"}`}>Report Listing</h3>
            <p className="text-sm text-gray-400 mb-4">Why are you reporting this listing?</p>
            <div className="space-y-2 mb-5">
              {reasons.map((r) => (
                <button
                  key={r}
                  onClick={() => setSelected(r)}
                  className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm transition ${
                    selected === r
                      ? "border-red-400 bg-red-50 text-red-600"
                      : dark
                      ? "border-gray-600 text-gray-300 hover:border-gray-500"
                      : "border-gray-200 text-gray-700 hover:border-gray-300"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className={`flex-1 py-3 rounded-xl border text-sm font-semibold ${
                  dark ? "border-gray-600 text-gray-300" : "border-gray-200 text-gray-600"
                }`}
              >
                Cancel
              </button>
              <button
                onClick={() => selected && setSent(true)}
                disabled={!selected}
                className="flex-1 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white py-3 rounded-xl text-sm font-semibold transition"
              >
                Submit Report
              </button>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    user,
    addToCart,
    addToWishlist,
    removeFromWishlist,
    isWishlisted,
    darkMode,
    addRecentlyViewed,
    togglePriceAlert,
    hasPriceAlert,
  } = useAuth();
  const dk = darkMode;

  const [product, setProduct] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [reviews, setReviews] = useState(mockReviews);
  const [newReview, setNewReview] = useState({ rating: 0, comment: "", image_url: "" });
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [offerModal, setOfferModal] = useState(false);
  const [reportModal, setReportModal] = useState(false);
  const [sellerStats, setSellerStats] = useState(null);
  const [ratingLoading, setRatingLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await API.get(`/products/${id}`);
        setProduct(res.data);
        addRecentlyViewed(res.data);
        const simRes = await API.get("/products", { params: { category: res.data.category } });
        setSimilar(simRes.data.filter((p) => p.id !== id));
        // Fetch seller stats
        if (res.data.seller_id) {
          try {
            const sRes = await API.get(`/users/${res.data.seller_id}`);
            setSellerStats(sRes.data);
          } catch (e) {
            console.error("Could not fetch seller stats", e);
          }
        }
      } catch {}
    };
    load();
  }, [id]);

  const handleRateSeller = async (type) => {
    if (!user) {
      navigate("/login");
      return;
    }
    if (!sellerStats) return;
    setRatingLoading(true);
    try {
      if (type === "untrusty") {
        const res = await API.post("/admin/report-seller", { seller_id: product.seller_id });
        if (res.data.msg) {
          toast.success(res.data.msg);
          // Refresh stats
          const sRes = await API.get(`/users/${product.seller_id}`);
          setSellerStats(sRes.data);
        }
      } else {
        // Use existing review endpoint for trusted votes
        const res = await API.post(`/users/${sellerStats.id}/review`, {
          rating_type: type,
          reviewer_id: user.user_id || user.email,
        });
        if (res.data.error) {
          toast.error(res.data.error);
        } else {
          setSellerStats((prev) => ({
            ...prev,
            trust_score: prev.trust_score + 1,
          }));
          toast.success("Voted as Trustworthy!");
        }
      }
    } catch (e) {
      toast.error("Action failed.");
    } finally {
      setRatingLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (!user) {
      navigate("/login");
      return;
    }
    addToCart(product);
    toast.success("Added to Cart!");
  };

  const handleWishlist = () => {
    if (!user) {
      navigate("/login");
      return;
    }
    if (isWishlisted(product.id)) {
      removeFromWishlist(product.id);
      toast.success("Removed from Wishlist");
    } else {
      addToWishlist(product);
      toast.success("Added to Wishlist!");
    }
  };

  const handleBuyNow = () => {
    if (!user) {
      navigate("/login");
      return;
    }
    addToCart(product);
    navigate("/checkout");
  };

  const handlePriceAlert = () => {
    if (!user) {
      navigate("/login");
      return;
    }
    togglePriceAlert(product);
    if (hasPriceAlert(product.id)) {
      toast.success("Price alert disabled");
    } else {
      toast.success("Price alert enabled! We'll notify you if it drops.");
    }
  };

  const submitReview = () => {
    if (!newReview.rating || !newReview.comment.trim()) return;
    setReviews((prev) => [
      {
        id: Date.now(),
        user: user?.name || "You",
        rating: newReview.rating,
        comment: newReview.comment,
        date: new Date().toLocaleDateString("en-IN"),
        image_url: newReview.image_url,
      },
      ...prev,
    ]);
    setNewReview({ rating: 0, comment: "", image_url: "" });
    setShowReviewForm(false);
    toast.success("Product review submitted!");
  };

  const handleReviewImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingImage(true);
    const formData = new FormData();
    formData.append("image", file);
    try {
      const res = await API.post("/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (res.data.image_url) {
        setNewReview((prev) => ({ ...prev, image_url: res.data.image_url }));
        toast.success("Image uploaded successfully");
      } else {
        toast.error("Upload failed");
      }
    } catch {
      toast.error("Error uploading image");
    } finally {
      setUploadingImage(false);
    }
  };

  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : "—";

  if (!product)
    return (
      <div className={`min-h-screen flex items-center justify-center ${dk ? "bg-mesh" : "bg-mesh-light"}`}>
        <div className="text-center text-gray-400">
          <div className="text-5xl mb-3 animate-bounce">📦</div>
          <p>Loading product...</p>
        </div>
      </div>
    );

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${dk ? "bg-mesh" : "bg-mesh-light"}`}>
      <AnimatePresence>
        {offerModal && <OfferModal product={product} onClose={() => setOfferModal(false)} dark={dk} />}
        {reportModal && <ReportModal onClose={() => setReportModal(false)} dark={dk} />}
      </AnimatePresence>
      <Navbar showBack />
      <div className="max-w-7xl mx-auto px-6 pt-24 pb-16">
        <motion.div
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* LEFT — Image */}
          <div className="lg:col-span-5">
            <div
              className={`w-full rounded-3xl border shadow-sm overflow-hidden flex items-center justify-center sticky top-24 ${
                dk ? "bg-gray-800/60 border-gray-700" : "bg-white border-gray-100"
              }`}
              style={{ aspectRatio: "1/1" }}
            >
              {product.image_url ? (
                <img
                  src={`${IMG_BASE}${product.image_url}`}
                  alt={product.title}
                  className="w-full h-full object-contain p-4"
                />
              ) : (
                <span className="text-9xl">{product.img || "📦"}</span>
              )}
            </div>
          </div>
          {/* MIDDLE — Product Info & Specs */}
          <div className="lg:col-span-4 flex flex-col text-left">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xs bg-teal-50 text-teal-600 px-3 py-1 rounded-full border border-teal-100 font-medium">
                {product.condition}
              </span>
              <button
                onClick={() => setReportModal(true)}
                className="ml-auto text-xs text-gray-400 hover:text-red-400 transition"
              >
                🚩 Report
              </button>
            </div>
            <h1 className={`text-xl font-bold mb-2 ${dk ? "text-white" : "text-gray-900"}`}>{product.title}</h1>
            <div className="flex items-center gap-2 mb-3">
              <StarRating value={Math.round(parseFloat(avgRating))} />
              <span className={`text-sm ${dk ? "text-gray-400" : "text-gray-500"}`}>
                {avgRating} ({reviews.length} reviews)
              </span>
            </div>
            <div className={`border-t border-b py-3 mb-4 ${dk ? "border-gray-700" : "border-gray-200"}`}>
              <p className="text-2xl font-bold text-teal-500">₹{Number(product.price).toLocaleString()}</p>
              <p className={`text-xs mt-1 ${dk ? "text-gray-400" : "text-gray-500"}`}>Inclusive of all taxes</p>
            </div>
            {/* Specs Table */}
            <div className="mb-5">
              <h3 className={`text-sm font-bold mb-3 ${dk ? "text-white" : "text-gray-800"}`}>Product Details</h3>
              <table className="w-full text-sm">
                <tbody>
                  {[
                    ["Category", product.category],
                    ["Condition", product.condition],
                    ["Location", product.location],
                    ["Listed", product.listed],
                  ].map(([label, val]) => (
                    <tr key={label} className={`border-b ${dk ? "border-gray-700/50" : "border-gray-100"}`}>
                      <td className={`py-2.5 pr-4 font-medium ${dk ? "text-gray-400" : "text-gray-500"}`}>{label}</td>
                      <td className={`py-2.5 ${dk ? "text-gray-200" : "text-gray-800"}`}>{val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* About This Item */}
            <div className="mb-6">
              <h3 className={`text-sm font-bold mb-2 ${dk ? "text-white" : "text-gray-800"}`}>About this item</h3>
              <p className={`text-sm leading-relaxed ${dk ? "text-gray-300" : "text-gray-600"}`}>
                {product.description}
              </p>
            </div>
            {/* Seller Section */}
            {user?.email !== product?.seller_id && (
              <div
                className={`w-full rounded-2xl p-5 relative overflow-hidden backdrop-blur-md border shadow-lg text-left ${
                  dk ? "bg-gray-800/80 border-gray-700 shadow-black/30" : "bg-white/90 border-gray-100 shadow-gray-200/50"
                }`}
              >
                <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-teal-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20"></div>
                <div className="flex items-center justify-between mb-3 relative z-10">
                  <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">Seller</p>
                  <button
                    onClick={() => navigate(`/profile?email=${product.seller_id}`)}
                    className="text-indigo-500 font-medium text-xs hover:text-indigo-600 transition"
                  >
                    View Profile →
                  </button>
                </div>
                <div className="flex items-center gap-3 relative z-10">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-teal-400 to-indigo-500 flex items-center justify-center text-white font-bold text-lg shadow-md border-2 border-white">
                    {product.seller?.[0] || "S"}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className={`font-bold text-sm ${dk ? "text-white" : "text-gray-900"}`}>{product.seller}</p>
                      {sellerStats && sellerStats.trust_score >= 3 && sellerStats.untrusty_score < 2 && (
                        <span className="bg-blue-100 text-blue-600 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                            <path
                              fillRule="evenodd"
                              d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                              clipRule="evenodd"
                            ></path>
                          </svg>
                          Verified
                        </span>
                      )}
                    </div>
                    {sellerStats ? (
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                          👍 {sellerStats.trust_score}
                        </span>
                        {sellerStats.untrusty_score > 0 && (
                          <span className="text-xs font-medium text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-100">
                            👎 {sellerStats.untrusty_score}
                          </span>
                        )}
                        {sellerStats.is_banned && (
                          <span className="text-xs font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded uppercase">
                            Banned
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400 mt-1">⭐ {product.sellerRating} · Loading...</p>
                    )}
                  </div>
                </div>
                {user && user.user_id !== product.seller_id && (
                  <div className="mt-3 pt-3 border-t border-gray-100/50 relative z-10 flex gap-2">
                    <button
                      onClick={() => handleRateSeller("trusted")}
                      disabled={ratingLoading}
                      className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-bold transition disabled:opacity-50 ${
                        dk
                          ? "bg-emerald-900/30 text-emerald-400 border border-emerald-500/50"
                          : "text-emerald-700 bg-emerald-50 border border-emerald-200"
                      }`}
                    >
                      👍 Trustworthy
                    </button>
                    <button
                      onClick={() => handleRateSeller("untrusty")}
                      disabled={ratingLoading}
                      className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-bold transition disabled:opacity-50 ${
                        dk
                          ? "bg-rose-900/30 text-rose-400 border border-rose-500/50"
                          : "text-rose-700 bg-rose-50 border border-rose-200"
                      }`}
                    >
                      👎 Untrusty
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
          {/* RIGHT — Buy Box (sticky sidebar) */}
          <div className="lg:col-span-3">
            <div
              className={`rounded-2xl border shadow-lg p-5 sticky top-24 space-y-3 ${
                dk ? "bg-gray-800/80 border-gray-700" : "bg-white border-gray-100"
              }`}
            >
              <p className="text-2xl font-bold text-teal-500">₹{Number(product.price).toLocaleString()}</p>
              <p className={`text-xs ${dk ? "text-gray-400" : "text-gray-500"}`}>📍 {product.location}</p>
              <div
                className={`text-xs flex items-center gap-2 py-2 px-3 rounded-lg ${
                  dk ? "bg-emerald-900/20 text-emerald-400" : "bg-emerald-50 text-emerald-600"
                }`}
              >
                <span>✅</span> <span>In Stock · Available</span>
              </div>
              {user?.email === product?.seller_id ? (
                <>
                  <button
                    onClick={() => navigate(`/my-listings`)}
                    className="w-full bg-teal-500 hover:bg-teal-400 text-white py-3 rounded-xl font-semibold text-sm transition"
                  >
                    ✏️ Edit Listing
                  </button>
                  <button
                    onClick={() => navigate("/inbox")}
                    className={`w-full py-3 rounded-xl font-semibold text-sm transition border ${
                      dk ? "border-indigo-500 text-indigo-400" : "border-indigo-200 text-indigo-600 hover:bg-indigo-50"
                    }`}
                  >
                    💬 Messages
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await API.patch(`/products/${product.id}`, { status: "sold" });
                        toast.success("Marked as Sold!");
                      } catch {
                        toast.error("Failed.");
                      }
                    }}
                    className={`w-full py-3 rounded-xl font-semibold text-sm transition border ${
                      dk ? "border-gray-600 text-gray-400" : "border-gray-200 text-gray-500 hover:bg-gray-50"
                    }`}
                  >
                    ✅ Mark as Sold
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleAddToCart}
                    className="w-full bg-teal-500 hover:bg-teal-400 text-white py-3 rounded-xl font-semibold text-sm transition shadow-md shadow-teal-500/20"
                  >
                    🛒 Add to Cart
                  </button>
                  <button
                    onClick={handleBuyNow}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-semibold text-sm transition shadow-md shadow-indigo-500/20"
                  >
                    ⚡ Buy Now
                  </button>
                  <button
                    onClick={() => setOfferModal(true)}
                    className={`w-full py-2.5 rounded-xl font-semibold text-sm transition border ${
                      dk ? "border-indigo-500 text-indigo-400" : "border-indigo-200 text-indigo-600 hover:bg-indigo-50"
                    }`}
                  >
                    💰 Make an Offer
                  </button>
                  <button
                    onClick={() =>
                      navigate(`/chat?seller=${product.seller_id}&buyer=${user.email}&product=${product.id}`)
                    }
                    className={`w-full py-2.5 rounded-xl font-semibold text-sm transition border ${
                      dk ? "border-gray-600 text-gray-300" : "border-gray-200 text-gray-700 hover:bg-teal-50"
                    }`}
                  >
                    💬 Contact Seller
                  </button>
                  <div className={`border-t pt-3 flex gap-2 ${dk ? "border-gray-700" : "border-gray-100"}`}>
                    <button
                      onClick={handleWishlist}
                      className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition border ${
                        isWishlisted(product.id)
                          ? "border-red-300 text-red-500 bg-red-50"
                          : dk
                          ? "border-gray-600 text-gray-400"
                          : "border-gray-200 text-gray-500 hover:border-red-300"
                      }`}
                    >
                      {isWishlisted(product.id) ? "♥ Wishlisted" : "♡ Add to Wishlist"}
                    </button>
                    <button
                      onClick={handlePriceAlert}
                      className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition border ${
                        hasPriceAlert(product.id)
                          ? "border-yellow-400 bg-yellow-50 text-yellow-600"
                          : dk
                          ? "border-gray-600 text-gray-400"
                          : "border-gray-200 text-gray-500 hover:border-yellow-400"
                      }`}
                    >
                      {hasPriceAlert(product.id) ? "🔔 Alert On" : "🔕 Price Alert"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </motion.div>
        {similar.length > 0 && (
          <div className="mb-12">
            <h2 className={`text-xl font-bold mb-5 ${dk ? "text-white" : "text-gray-800"}`}>Similar Listings</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {similar.map((p) => (
                <motion.div
                  key={p.id}
                  onClick={() => navigate(`/product/${p.id}`)}
                  className={`rounded-2xl border shadow-sm cursor-pointer hover:shadow-md hover:-translate-y-1 transition-all overflow-hidden ${
                    dk ? "bg-gray-800/60 border-gray-700" : "bg-white border-gray-100"
                  }`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="h-32 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center overflow-hidden">
                    {p.image_url ? (
                      <img src={`${IMG_BASE}${p.image_url}`} alt={p.title} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-5xl">{p.img || "📦"}</span>
                    )}
                  </div>
                  <div className="p-3">
                    <p className={`text-sm font-semibold truncate ${dk ? "text-white" : "text-gray-800"}`}>{p.title}</p>
                    <p className="text-teal-500 font-bold text-sm">₹{Number(p.price).toLocaleString()}</p>
                    <p className="text-xs text-gray-400 mt-0.5">📍 {p.location}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
        {/* REVIEWS */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <h2 className={`text-xl font-bold ${dk ? "text-white" : "text-gray-800"}`}>Reviews ({reviews.length})</h2>
            {user && (
              <button
                onClick={() => setShowReviewForm(!showReviewForm)}
                className="text-sm text-teal-500 border border-teal-200 px-4 py-2 rounded-xl hover:bg-teal-50 transition"
              >
                {showReviewForm ? "Cancel" : "+ Write a Review"}
              </button>
            )}
          </div>
          {showReviewForm && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-2xl border shadow-sm p-5 mb-5 ${
                dk ? "bg-gray-800/60 border-gray-700" : "bg-white border-gray-100"
              }`}
            >
              <p className={`text-sm font-semibold mb-3 ${dk ? "text-white" : "text-gray-700"}`}>Your Rating</p>
              <StarRating value={newReview.rating} onChange={(r) => setNewReview({ ...newReview, rating: r })} />
              <textarea
                rows={3}
                placeholder="Share your experience..."
                value={newReview.comment}
                onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                className={`w-full mt-3 px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition resize-none ${
                  dk ? "bg-gray-700 border-gray-600 text-white" : "border-gray-200"
                }`}
              />
              {/* Image Upload for Review */}
              <div className="mt-3">
                {newReview.image_url ? (
                  <div className="relative inline-block">
                    <img
                      src={`http://127.0.0.1:8000${newReview.image_url}`}
                      alt="Review attachment"
                      className="h-20 w-20 object-cover rounded-xl border border-gray-200 shadow-sm"
                    />
                    <button
                      onClick={() => setNewReview({ ...newReview, image_url: "" })}
                      className="absolute -top-2 -right-2 bg-red-500 text-white w-5 h-5 rounded-full text-xs flex items-center justify-center hover:bg-red-600 transition"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <div>
                    <label
                      className={`cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition ${
                        dk ? "border-gray-600 text-gray-300 hover:bg-gray-700" : "border-gray-200 text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      <span>{uploadingImage ? "Uploading..." : "📷 Attach Image"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleReviewImageUpload}
                        className="hidden"
                        disabled={uploadingImage}
                      />
                    </label>
                  </div>
                )}
              </div>
              <button
                onClick={submitReview}
                className="mt-4 w-full bg-teal-500 hover:bg-teal-400 text-white px-6 py-3 rounded-xl text-sm font-semibold transition shadow-md shadow-teal-100"
              >
                Submit Review
              </button>
            </motion.div>
          )}
          <div className="space-y-4">
            {reviews.map((review) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`rounded-2xl border shadow-sm p-5 ${
                  dk ? "bg-gray-800/60 border-gray-700" : "bg-white border-gray-100"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm">
                      {review.user[0]}
                    </div>
                    <p className={`font-semibold text-sm ${dk ? "text-white" : "text-gray-800"}`}>{review.user}</p>
                  </div>
                  <span className="text-xs text-gray-400">{review.date}</span>
                </div>
                <StarRating value={review.rating} />
                <p className={`text-sm mt-3 ${dk ? "text-gray-300" : "text-gray-600"}`}>{review.comment}</p>
                {review.image_url && (
                  <img
                    src={`http://127.0.0.1:8000${review.image_url}`}
                    alt="Review attachment"
                    className="mt-3 h-24 w-24 object-cover rounded-xl border border-gray-200"
                  />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
