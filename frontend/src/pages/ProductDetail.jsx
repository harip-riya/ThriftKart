import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";

const mockReviews = [
  { id: 1, user: "Kiran P.", rating: 5, comment: "Great seller! Product exactly as described. Fast response.", date: "12 Jan 2025" },
  { id: 2, user: "Meera S.", rating: 4, comment: "Good condition, minor scratches but acceptable. Happy with the deal.", date: "8 Jan 2025" },
];

const IMG_BASE = "http://127.0.0.1:8000";

function StarRating({ value, onChange }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button key={star} type="button" onClick={() => onChange && onChange(star)}
          className={`text-2xl transition ${star <= value ? "text-yellow-400" : "text-gray-300"} ${onChange ? "hover:text-yellow-400 cursor-pointer" : "cursor-default"}`}>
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
    if (!user) { navigate("/login"); return; }
    makeOffer(product.id, product.title, parseInt(amount), user.name);
    setSent(true);
  };

  return (
    <motion.div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-4"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className={`rounded-2xl p-6 w-full max-w-sm shadow-2xl ${dark ? "bg-gray-800" : "bg-white"}`}
        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} onClick={(e) => e.stopPropagation()}>
        {sent ? (
          <div className="text-center py-4">
            <p className="text-4xl mb-3">🎉</p>
            <p className={`font-bold text-lg mb-1 ${dark ? "text-white" : "text-gray-800"}`}>Offer Sent!</p>
            <p className="text-sm text-gray-400 mb-4">The seller will respond shortly.</p>
            <button onClick={onClose} className="bg-teal-500 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-teal-400 transition">Done</button>
          </div>
        ) : (
          <>
            <h3 className={`text-lg font-bold mb-1 ${dark ? "text-white" : "text-gray-800"}`}>Make an Offer</h3>
            <p className="text-sm text-gray-400 mb-1">Listed price: <span className="text-teal-500 font-semibold">₹{Number(product.price).toLocaleString()}</span></p>
            <p className="text-xs text-gray-400 mb-5">Enter your offer. The seller can accept or decline.</p>
            <div className="relative mb-4">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-semibold">₹</span>
              <input type="number" placeholder="Enter your offer" value={amount} onChange={(e) => setAmount(e.target.value)}
                className={`w-full pl-8 pr-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition ${dark ? "bg-gray-700 border-gray-600 text-white" : "border-gray-200 text-gray-800"}`} />
            </div>
            {amount && !isNaN(amount) && parseInt(amount) < product.price && (
              <p className="text-xs text-indigo-500 mb-3">💡 ₹{(product.price - parseInt(amount)).toLocaleString()} below listed price</p>
            )}
            <div className="flex gap-3">
              <button onClick={onClose} className={`flex-1 py-3 rounded-xl border text-sm font-semibold transition ${dark ? "border-gray-600 text-gray-300" : "border-gray-200 text-gray-600"}`}>Cancel</button>
              <button onClick={handleSend} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl text-sm font-semibold transition">Send Offer</button>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

function ReportModal({ onClose, dark }) {
  const reasons = ["Fake listing", "Wrong category", "Spam / Duplicate", "Inappropriate content", "Suspected scam", "Other"];
  const [selected, setSelected] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <motion.div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-4"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className={`rounded-2xl p-6 w-full max-w-sm shadow-2xl ${dark ? "bg-gray-800" : "bg-white"}`}
        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} onClick={(e) => e.stopPropagation()}>
        {sent ? (
          <div className="text-center py-4">
            <p className="text-4xl mb-3">✅</p>
            <p className={`font-bold text-lg mb-1 ${dark ? "text-white" : "text-gray-800"}`}>Report Submitted</p>
            <p className="text-sm text-gray-400 mb-4">Thanks for helping keep ThriftKart safe.</p>
            <button onClick={onClose} className="bg-teal-500 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-teal-400 transition">Done</button>
          </div>
        ) : (
          <>
            <h3 className={`text-lg font-bold mb-1 ${dark ? "text-white" : "text-gray-800"}`}>Report Listing</h3>
            <p className="text-sm text-gray-400 mb-4">Why are you reporting this listing?</p>
            <div className="space-y-2 mb-5">
              {reasons.map((r) => (
                <button key={r} onClick={() => setSelected(r)}
                  className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm transition ${selected === r ? "border-red-400 bg-red-50 text-red-600" : dark ? "border-gray-600 text-gray-300 hover:border-gray-500" : "border-gray-200 text-gray-700 hover:border-gray-300"}`}>
                  {r}
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <button onClick={onClose} className={`flex-1 py-3 rounded-xl border text-sm font-semibold ${dark ? "border-gray-600 text-gray-300" : "border-gray-200 text-gray-600"}`}>Cancel</button>
              <button onClick={() => selected && setSent(true)} disabled={!selected}
                className="flex-1 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white py-3 rounded-xl text-sm font-semibold transition">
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
  const { user, addToCart, addToWishlist, removeFromWishlist, isWishlisted, darkMode, addRecentlyViewed, togglePriceAlert, hasPriceAlert } = useAuth();
  const dk = darkMode;

  const [product, setProduct] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [addedToCart, setAddedToCart] = useState(false);
  const [reviews, setReviews] = useState(mockReviews);
  const [newReview, setNewReview] = useState({ rating: 0, comment: "" });
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [offerModal, setOfferModal] = useState(false);
  const [reportModal, setReportModal] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await API.get(`/products/${id}`);
        setProduct(res.data);
        addRecentlyViewed(res.data);
        const simRes = await API.get("/products", { params: { category: res.data.category } });
        setSimilar(simRes.data.filter((p) => p.id !== id));
      } catch {}
    };
    load();
  }, [id]);

  const handleAddToCart = () => {
    if (!user) { navigate("/login"); return; }
    addToCart(product); setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  };

  const handleWishlist = () => {
    if (!user) { navigate("/login"); return; }
    isWishlisted(product.id) ? removeFromWishlist(product.id) : addToWishlist(product);
  };

  const handleBuyNow = () => {
    if (!user) { navigate("/login"); return; }
    addToCart(product); navigate("/checkout");
  };

  const handlePriceAlert = () => {
    if (!user) { navigate("/login"); return; }
    togglePriceAlert(product);
  };

  const submitReview = () => {
    if (!newReview.rating || !newReview.comment.trim()) return;
    setReviews((prev) => [{ id: Date.now(), user: user?.name || "You", rating: newReview.rating, comment: newReview.comment, date: new Date().toLocaleDateString("en-IN") }, ...prev]);
    setNewReview({ rating: 0, comment: "" });
    setShowReviewForm(false);
  };

  const avgRating = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : "—";

  if (!product) return (
    <div className={`min-h-screen flex items-center justify-center ${dk ? "bg-gray-900" : "bg-gray-50"}`}>
      <div className="text-center text-gray-400">
        <div className="text-5xl mb-3 animate-bounce">📦</div>
        <p>Loading product...</p>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${dk ? "bg-gray-900" : "bg-gray-50"}`}>
      <AnimatePresence>
        {offerModal && <OfferModal product={product} onClose={() => setOfferModal(false)} dark={dk} />}
        {reportModal && <ReportModal onClose={() => setReportModal(false)} dark={dk} />}
      </AnimatePresence>

      <Navbar showBack />

      <div className="max-w-5xl mx-auto px-6 pt-24 pb-16">
        <motion.div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-12" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>

          {/* Image */}
          <div className={`rounded-2xl border shadow-sm h-96 overflow-hidden flex items-center justify-center ${dk ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100"}`}>
            {product.image_url ? (
              <img src={`${IMG_BASE}${product.image_url}`} alt={product.title} className="w-full h-full object-cover" />
            ) : (
              <span className="text-9xl">{product.img || "📦"}</span>
            )}
          </div>

          {/* Details */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs bg-teal-50 text-teal-600 px-3 py-1 rounded-full border border-teal-100 font-medium">{product.condition}</span>
              <button onClick={() => setReportModal(true)} className="text-xs text-gray-400 hover:text-red-400 transition">🚩 Report</button>
            </div>

            <h1 className={`text-2xl font-bold mt-2 mb-1 ${dk ? "text-white" : "text-gray-900"}`}>{product.title}</h1>
            <p className="text-3xl font-bold text-teal-500 mb-1">₹{Number(product.price).toLocaleString()}</p>

            <div className="flex items-center gap-2 mb-4">
              <StarRating value={Math.round(parseFloat(avgRating))} />
              <span className={`text-sm ${dk ? "text-gray-400" : "text-gray-500"}`}>{avgRating} ({reviews.length} reviews)</span>
            </div>

            <div className={`flex gap-4 text-sm mb-4 ${dk ? "text-gray-400" : "text-gray-500"}`}>
              <span>📍 {product.location}</span>
              <span>🏷️ {product.category}</span>
              <span>🕐 {product.listed}</span>
            </div>

            <p className={`text-sm leading-relaxed mb-6 ${dk ? "text-gray-300" : "text-gray-600"}`}>{product.description}</p>

            {/* Seller */}
            <div className={`rounded-2xl p-4 border mb-6 ${dk ? "bg-gray-800 border-gray-700" : "bg-gray-50 border-gray-100"}`}>
              <p className="text-xs text-gray-400 uppercase font-semibold mb-2">Seller</p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center text-teal-600 font-bold">
                    {product.seller?.[0] || "S"}
                  </div>
                  <div>
                    <p className={`font-semibold text-sm ${dk ? "text-white" : "text-gray-800"}`}>{product.seller}</p>
                    <p className="text-xs text-gray-400">⭐ {product.sellerRating} · Usually replies in 1hr</p>
                  </div>
                </div>
                <button onClick={() => navigate("/profile")} className="text-teal-500 text-xs hover:underline">View Profile</button>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-3">
              <div className="flex gap-3">
                <button onClick={handleAddToCart} className="flex-1 bg-teal-500 hover:bg-teal-400 text-white py-3 rounded-xl font-semibold text-sm transition shadow-md shadow-teal-100">
                  {addedToCart ? "✓ Added to Cart" : "🛒 Add to Cart"}
                </button>
                <button onClick={handleWishlist} className={`px-4 py-3 rounded-xl border transition text-lg ${isWishlisted(product.id) ? "border-red-300 text-red-500 bg-red-50" : dk ? "border-gray-600 text-gray-400 hover:border-red-400" : "border-gray-200 text-gray-400 hover:border-red-300 hover:text-red-400"}`}>
                  {isWishlisted(product.id) ? "♥" : "♡"}
                </button>
              </div>
              <button onClick={handleBuyNow} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-semibold text-sm transition shadow-md shadow-indigo-100">
                ⚡ Buy Now
              </button>
              <button onClick={() => setOfferModal(true)} className={`w-full py-3 rounded-xl font-semibold text-sm transition border ${dk ? "border-indigo-500 text-indigo-400 hover:bg-indigo-900/30" : "border-indigo-200 text-indigo-600 hover:bg-indigo-50"}`}>
                💰 Make an Offer
              </button>
              <div className="flex gap-3">
                <button onClick={() => navigate("/chat")} className={`flex-1 py-3 rounded-xl font-semibold text-sm transition border ${dk ? "border-gray-600 text-gray-300 hover:bg-gray-800" : "border-gray-200 text-gray-700 hover:border-teal-400 hover:bg-teal-50"}`}>
                  💬 Contact Seller
                </button>
                <button onClick={handlePriceAlert} className={`flex-1 py-3 rounded-xl font-semibold text-sm transition border ${hasPriceAlert(product.id) ? "border-yellow-400 bg-yellow-50 text-yellow-600" : dk ? "border-gray-600 text-gray-300 hover:bg-gray-800" : "border-gray-200 text-gray-700 hover:border-yellow-400 hover:bg-yellow-50"}`}>
                  {hasPriceAlert(product.id) ? "🔔 Alert On" : "🔕 Price Alert"}
                </button>
              </div>
              <button className={`w-full border border-dashed py-3 rounded-xl text-sm transition ${dk ? "border-gray-600 text-gray-500 hover:border-indigo-500 hover:text-indigo-400" : "border-gray-300 text-gray-400 hover:border-indigo-300 hover:text-indigo-400"}`}>
                🔄 Exchange (Coming Soon)
              </button>
            </div>
          </div>
        </motion.div>

        {/* SIMILAR LISTINGS */}
        {similar.length > 0 && (
          <div className="mb-12">
            <h2 className={`text-xl font-bold mb-5 ${dk ? "text-white" : "text-gray-800"}`}>Similar Listings</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {similar.map((p) => (
                <motion.div key={p.id} onClick={() => navigate(`/product/${p.id}`)}
                  className={`rounded-2xl border shadow-sm cursor-pointer hover:shadow-md hover:-translate-y-1 transition-all overflow-hidden ${dk ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100"}`}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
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
              <button onClick={() => setShowReviewForm(!showReviewForm)} className="text-sm text-teal-500 border border-teal-200 px-4 py-2 rounded-xl hover:bg-teal-50 transition">
                {showReviewForm ? "Cancel" : "+ Write a Review"}
              </button>
            )}
          </div>

          {showReviewForm && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
              className={`rounded-2xl border shadow-sm p-5 mb-5 ${dk ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100"}`}>
              <p className={`text-sm font-semibold mb-3 ${dk ? "text-white" : "text-gray-700"}`}>Your Rating</p>
              <StarRating value={newReview.rating} onChange={(r) => setNewReview({ ...newReview, rating: r })} />
              <textarea rows={3} placeholder="Share your experience..."
                value={newReview.comment} onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                className={`w-full mt-3 px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition resize-none ${dk ? "bg-gray-700 border-gray-600 text-white" : "border-gray-200"}`} />
              <button onClick={submitReview} className="mt-3 bg-teal-500 hover:bg-teal-400 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition">Submit Review</button>
            </motion.div>
          )}

          <div className="space-y-4">
            {reviews.map((review) => (
              <motion.div key={review.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className={`rounded-2xl border shadow-sm p-5 ${dk ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100"}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm">{review.user[0]}</div>
                    <p className={`font-semibold text-sm ${dk ? "text-white" : "text-gray-800"}`}>{review.user}</p>
                  </div>
                  <span className="text-xs text-gray-400">{review.date}</span>
                </div>
                <StarRating value={review.rating} />
                <p className={`text-sm mt-2 ${dk ? "text-gray-300" : "text-gray-600"}`}>{review.comment}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
