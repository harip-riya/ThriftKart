import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";
import { toast } from "react-hot-toast";

const IMG_BASE = "http://127.0.0.1:8000";

function normaliseProduct(p) {
  return {
    ...p,
    price: Number(p.price),
    seller_id: p.seller_id || p.sellerId || "",
    // Treat any truthy is_sold, or status === "sold" / "Sold", as sold
    is_sold: !!(p.is_sold || String(p.status || "").toLowerCase() === "sold"),
  };
}

function StarRating({ value, onChange }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange && onChange(star)}
          className={`text-2xl transition ${star <= value ? "text-yellow-400" : "text-gray-300"} ${onChange ? "hover:text-yellow-400 cursor-pointer" : "cursor-default"
            }`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

// ── Offer Modal — now actually calls the API ─────────────────────────────────
function OfferModal({ product, onClose, dark }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [amount, setAmount] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSend = async () => {
    if (!amount || isNaN(amount) || parseInt(amount) <= 0) return;
    if (!user) { navigate("/login"); return; }
    setLoading(true);
    setError("");
    try {
      await API.post("/offers", {
        product_id: product.id,
        product_title: product.title,
        seller_id: product.seller_id,
        buyer_email: user.email,
        buyer_name: user.name,
        amount: parseInt(amount),
        listed_price: product.price,
      });
      setSent(true);
    } catch (err) {
      console.error("Offer failed", err);
      setError("Failed to send offer. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-4"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className={`rounded-2xl p-6 w-full max-w-sm shadow-2xl ${dark ? "bg-gray-800" : "bg-white"}`}
        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
      >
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
            <p className="text-sm text-gray-400 mb-1">
              Listed price: <span className="text-teal-500 font-semibold">₹{product.price.toLocaleString()}</span>
            </p>
            <p className="text-xs text-gray-400 mb-5">Enter your offer. The seller can accept or decline.</p>
            <div className="relative mb-4">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-semibold">₹</span>
              <input
                type="number"
                placeholder="Enter your offer"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={`w-full pl-8 pr-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition ${dark ? "bg-gray-700 border-gray-600 text-white" : "border-gray-200 text-gray-800"
                  }`}
              />
            </div>
            {amount && !isNaN(amount) && parseInt(amount) < product.price && (
              <p className="text-xs text-indigo-500 mb-3">
                💡 ₹{(product.price - parseInt(amount)).toLocaleString()} below listed price
              </p>
            )}
            {error && <p className="text-xs text-red-500 mb-3">{error}</p>}
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className={`flex-1 py-3 rounded-xl border text-sm font-semibold transition ${dark ? "border-gray-600 text-gray-300" : "border-gray-200 text-gray-600"
                  }`}
              >
                Cancel
              </button>
              <button
                onClick={handleSend}
                disabled={!amount || isNaN(amount) || parseInt(amount) <= 0 || loading}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white py-3 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2"
              >
                {loading
                  ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Sending...</>
                  : "Send Offer"
                }
              </button>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

// ── Report Modal — calls the backend ────────────────────────────────────────
function ReportModal({ onClose, sellerId, dark }) {
  const reasons = ["Fake listing", "Wrong category", "Spam / Duplicate", "Inappropriate content", "Suspected scam", "Other"];
  const [selected, setSelected] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!selected || !sellerId) return;
    setLoading(true);
    setError("");
    try {
      const usersRes = await API.get("/admin/users");
      const seller = usersRes.data.find((u) => u.email === sellerId);
      if (!seller) {
        setError("Could not find seller. Please try again.");
        setLoading(false);
        return;
      }
      await API.post(`/admin/users/${seller._id}/report`, { reason: selected });
      setSent(true);
    } catch (err) {
      console.error("Report failed", err);
      setError("Failed to submit report. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-4"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className={`rounded-2xl p-6 w-full max-w-sm shadow-2xl ${dark ? "bg-gray-800" : "bg-white"}`}
        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
      >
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
                <button
                  key={r}
                  onClick={() => setSelected(r)}
                  className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm transition ${selected === r
                    ? "border-red-400 bg-red-50 text-red-600"
                    : dark
                      ? "border-gray-600 text-gray-300"
                      : "border-gray-200 text-gray-700 hover:border-gray-300"
                    }`}
                >
                  {r}
                </button>
              ))}
            </div>
            {error && <p className="text-xs text-red-500 mb-3">{error}</p>}
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className={`flex-1 py-3 rounded-xl border text-sm font-semibold ${dark ? "border-gray-600 text-gray-300" : "border-gray-200 text-gray-600"
                  }`}
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={!selected || loading}
                className="flex-1 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white py-3 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2"
              >
                {loading
                  ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Submitting...</>
                  : "Submit Report"
                }
              </button>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

function SellerTrustBadge({ sellerStats }) {
  if (!sellerStats) return null;
  if (sellerStats.is_banned)
    return <span className="text-[10px] bg-rose-100 text-rose-600 border border-rose-200 px-2 py-0.5 rounded-full font-bold">🚫 Banned</span>;
  if (sellerStats.trusted_badge)
    return <span className="text-[10px] bg-indigo-100 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full font-bold">🏅 Trusted Seller</span>;
  return null;
}

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    user, addToCart, addToWishlist, removeFromWishlist,
    isWishlisted, darkMode, addRecentlyViewed, togglePriceAlert, hasPriceAlert,
  } = useAuth();
  const dk = darkMode;

  const [product, setProduct] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [sellerStats, setSellerStats] = useState(null);
  const [offerModal, setOfferModal] = useState(false);
  const [reportModal, setReportModal] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [pendingOffers, setPendingOffers] = useState([]);
  const [offerLoading, setOfferLoading] = useState({});

  useEffect(() => {
    const load = async () => {
      try {
        const res = await API.get(`/products/${id}`);
        const p = normaliseProduct(res.data);
        setProduct(p);
        addRecentlyViewed(p);

        try {
          const rRes = await API.get(`/reviews/${p.seller_id}`);
          setReviews(rRes.data);
        } catch { }

        try {
          const sRes = await API.get("/products", { params: { category: p.category } });
          setSimilar(sRes.data.filter((x) => String(x.id) !== String(id)).map(normaliseProduct));
        } catch { }

        if (p.seller_id) {
          try {
            const uRes = await API.get(`/users/${p.seller_id}`);
            setSellerStats(uRes.data);
          } catch { }
        }

        // Fetch pending offers for this product if viewing as the seller
        if (user?.email === p.seller_id) {
          try {
            const oRes = await API.get(`/offers/user/${encodeURIComponent(p.seller_id)}`);
            const productOffers = (oRes.data || []).filter(
              (o) => o.product_id === id && o.status === "pending"
            );
            setPendingOffers(productOffers);
          } catch { }
        }
      } catch { }
    };
    load();
  }, [id, user?.email]);

  const handleAddToCart = () => {
    if (!user) { navigate("/login"); return; }
    addToCart(product);
    toast.success("Added to Cart!");
  };

  const handleWishlist = () => {
    if (!user) { navigate("/login"); return; }
    if (isWishlisted(product.id)) {
      removeFromWishlist(product.id);
      toast.success("Removed from Wishlist");
    } else {
      addToWishlist(product);
      toast.success("Added to Wishlist!");
    }
  };

  const handleBuyNow = async () => {
    if (!user) { navigate("/login"); return; }
    if (buyingNow) return;
    setBuyingNow(true);
    try {
      await addToCart(product);
      navigate("/checkout");
    } catch {
      toast.error("Couldn't add to cart. Please try again.");
      setBuyingNow(false);
    }
  };

  const handlePriceAlert = async () => {
    if (!user) { navigate("/login"); return; }
    const alreadyOn = hasPriceAlert(product.id);
    togglePriceAlert(product);                          // optimistic local toggle
    if (!alreadyOn) {
      // Turning ON — persist to backend and notify the seller
      try {
        await API.post("/price-alerts", {
          product_id: product.id,
          product_title: product.title,
          seller_id: product.seller_id,
          buyer_email: user.email,
          buyer_name: user.name,
          price: product.price,
        });
        toast.success("Price alert on! The seller has been notified.");
      } catch {
        toast.success("Price alert enabled!");
      }
    } else {
      // Turning OFF — remove quietly
      try {
        await API.delete(`/price-alerts/${product.id}`, { params: { buyer_email: user.email } });
      } catch { /* silent */ }
      toast.success("Price alert disabled.");
    }
  };

  const handleOfferRespond = async (offerId, status) => {
    setOfferLoading((prev) => ({ ...prev, [offerId]: true }));
    try {
      await API.patch(`/offers/${offerId}/respond`, {
        status,
        seller_email: user.email,
      });
      setPendingOffers((prev) => prev.filter((o) => o.id !== offerId));
      toast.success(status === "accepted" ? "Offer accepted! Buyer notified." : "Offer declined.");
    } catch {
      toast.error("Failed to respond. Please try again.");
    } finally {
      setOfferLoading((prev) => ({ ...prev, [offerId]: false }));
    }
  };

  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length).toFixed(1)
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

  // Derived flags — drive all conditional rendering
  const isSold = product.is_sold;
  const isOwnListing = user?.email === product?.seller_id;

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${dk ? "bg-mesh" : "bg-mesh-light"}`}>
      <AnimatePresence>
        {offerModal && <OfferModal product={product} onClose={() => setOfferModal(false)} dark={dk} />}
        {reportModal && (
          <ReportModal
            onClose={() => setReportModal(false)}
            sellerId={product?.seller_id}
            dark={dk}
          />
        )}
      </AnimatePresence>

      <Navbar showBack />

      <div className="max-w-7xl mx-auto px-6 pt-24 pb-16">
        <motion.div
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12"
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
        >
          {/* LEFT — Image */}
          <div className="lg:col-span-5">
            <div
              className={`w-full rounded-3xl border shadow-sm overflow-hidden flex items-center justify-center sticky top-24 relative ${dk ? "bg-gray-800/60 border-gray-700" : "bg-white border-gray-100"
                }`}
              style={{ aspectRatio: "1/1" }}
            >
              {product.image_url
                ? <img src={`${IMG_BASE}${product.image_url}`} alt={product.title} className={`w-full h-full object-contain p-4 ${isSold ? "opacity-50" : ""}`} />
                : <span className={`text-9xl ${isSold ? "opacity-50" : ""}`}>{product.img || "📦"}</span>}
              {/* SOLD overlay on image */}
              {isSold && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="bg-gray-900/70 text-white text-2xl font-black px-8 py-3 rounded-2xl tracking-widest rotate-[-15deg] border-4 border-white/20 shadow-2xl">
                    SOLD
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* MIDDLE — Info */}
          <div className="lg:col-span-4 flex flex-col text-left">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xs bg-teal-50 text-teal-600 px-3 py-1 rounded-full border border-teal-100 font-medium">{product.condition}</span>
              {isSold && (
                <span className="text-xs bg-gray-100 text-gray-500 px-3 py-1 rounded-full border border-gray-200 font-bold">🔒 Sold</span>
              )}
              <button onClick={() => setReportModal(true)} className="ml-auto text-xs text-gray-400 hover:text-red-400 transition">🚩 Report</button>
            </div>

            <h1 className={`text-xl font-bold mb-1 ${dk ? "text-white" : "text-gray-900"}`}>{product.title}</h1>

            {/* Star rating shown directly under title only when the item is sold */}
            {isSold && reviews.length > 0 && (
              <div className="flex items-center gap-2 mb-2">
                <StarRating value={Math.round(parseFloat(avgRating))} />
                <span className={`text-sm ${dk ? "text-gray-400" : "text-gray-500"}`}>{avgRating} ({reviews.length} reviews)</span>
              </div>
            )}

            {/* For available items show review count only when reviews exist */}
            {!isSold && reviews.length > 0 && (
              <p className={`text-sm mb-3 ${dk ? "text-gray-400" : "text-gray-500"}`}>
                {avgRating} ⭐ · {reviews.length} reviews
              </p>
            )}

            <div className={`border-t border-b py-3 mb-4 ${dk ? "border-gray-700" : "border-gray-200"}`}>
              <p className={`text-2xl font-bold ${isSold ? "text-gray-400" : "text-teal-500"}`}>
                ₹{product.price.toLocaleString()}
              </p>
              <p className={`text-xs mt-1 ${dk ? "text-gray-400" : "text-gray-500"}`}>
                {isSold ? "This item has already been sold" : "Inclusive of all taxes"}
              </p>
            </div>

            {/* Specs */}
            <div className="mb-5">
              <h3 className={`text-sm font-bold mb-3 ${dk ? "text-white" : "text-gray-800"}`}>Product Details</h3>
              <table className="w-full text-sm">
                <tbody>
                  {[["Category", product.category], ["Condition", product.condition], ["Location", product.location], ["Listed", product.listed]].map(([label, val]) => (
                    <tr key={label} className={`border-b ${dk ? "border-gray-700/50" : "border-gray-100"}`}>
                      <td className={`py-2.5 pr-4 font-medium ${dk ? "text-gray-400" : "text-gray-500"}`}>{label}</td>
                      <td className={`py-2.5 ${dk ? "text-gray-200" : "text-gray-800"}`}>{val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mb-6">
              <h3 className={`text-sm font-bold mb-2 ${dk ? "text-white" : "text-gray-800"}`}>About this item</h3>
              <p className={`text-sm leading-relaxed ${dk ? "text-gray-300" : "text-gray-600"}`}>{product.description}</p>
            </div>

            {/* Seller Card */}
            {!isOwnListing && (
              <div className={`w-full rounded-2xl p-5 relative overflow-hidden backdrop-blur-md border shadow-lg text-left ${dk ? "bg-gray-800/80 border-gray-700 shadow-black/30" : "bg-white/90 border-gray-100 shadow-gray-200/50"
                }`}>
                <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-teal-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20" />
                <div className="flex items-center justify-between mb-3 relative z-10">
                  <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">Seller</p>
                  <button onClick={() => navigate(`/profile?email=${product.seller_id}`)} className="text-indigo-500 font-medium text-xs hover:text-indigo-600 transition">View Profile →</button>
                </div>
                <div className="flex items-center gap-3 relative z-10">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-teal-400 to-indigo-500 flex items-center justify-center text-white font-bold text-lg shadow-md border-2 border-white">
                    {product.seller?.[0] || "S"}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className={`font-bold text-sm ${dk ? "text-white" : "text-gray-900"}`}>{product.seller}</p>
                      <SellerTrustBadge sellerStats={sellerStats} />
                    </div>
                    {sellerStats ? (
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">👍 {sellerStats.trust_score} trustworthy</span>
                        {sellerStats.untrusty_score > 0 && (
                          <span className="text-xs font-medium text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-100">👎 {sellerStats.untrusty_score} untrustworthy</span>
                        )}
                        {(sellerStats.warning_count || 0) > 0 && (
                          <span className="text-xs font-medium text-orange-600 bg-orange-50 px-2 py-0.5 rounded border border-orange-100">⚠️ {sellerStats.warning_count} warnings</span>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400 mt-1">Loading seller info...</p>
                    )}
                  </div>
                </div>
                <p className="mt-3 pt-3 border-t border-gray-100/50 text-xs text-gray-400 relative z-10 text-center">
                  💡 You can rate this seller's trustworthiness after completing a purchase
                </p>
              </div>
            )}
          </div>

          {/* RIGHT — Buy Box */}
          <div className="lg:col-span-3">
            <div className={`rounded-2xl border shadow-lg p-5 sticky top-24 space-y-3 ${dk ? "bg-gray-800/80 border-gray-700" : "bg-white border-gray-100"}`}>
              <p className={`text-2xl font-bold ${isSold ? "text-gray-400" : "text-teal-500"}`}>
                ₹{product.price.toLocaleString()}
              </p>
              <p className={`text-xs ${dk ? "text-gray-400" : "text-gray-500"}`}>📍 {product.location}</p>

              {/* Stock / Sold status badge */}
              {isSold ? (
                <div className={`text-xs flex items-center gap-2 py-2 px-3 rounded-lg ${dk ? "bg-gray-700 text-gray-400" : "bg-gray-100 text-gray-500"}`}>
                  <span>🔒</span><span>Sold · No longer available</span>
                </div>
              ) : (
                <div className={`text-xs flex items-center gap-2 py-2 px-3 rounded-lg ${dk ? "bg-emerald-900/20 text-emerald-400" : "bg-emerald-50 text-emerald-600"}`}>
                  <span>✅</span><span>In Stock · Available</span>
                </div>
              )}

              {/* ── SELLER'S OWN LISTING ── */}
              {isOwnListing ? (
                <div className="space-y-3">
                  {/* Quick actions */}
                  <button onClick={() => navigate("/my-listings")} className="w-full bg-teal-500 hover:bg-teal-400 text-white py-3 rounded-xl font-semibold text-sm transition shadow-md shadow-teal-500/20">✏️ Edit Listing</button>
                  <button onClick={() => navigate("/inbox")} className={`w-full py-3 rounded-xl font-semibold text-sm transition border ${dk ? "border-indigo-500 text-indigo-400 hover:bg-indigo-500/10" : "border-indigo-200 text-indigo-600 hover:bg-indigo-50"}`}>💬 Messages</button>

                  {/* Pending Offers Panel */}
                  {pendingOffers.length > 0 && (
                    <div className={`rounded-2xl border overflow-hidden ${dk ? "border-indigo-500/30 bg-indigo-900/10" : "border-indigo-100 bg-indigo-50/50"}`}>
                      <div className={`px-4 py-2.5 border-b flex items-center gap-2 ${dk ? "border-indigo-500/20 bg-indigo-900/20" : "border-indigo-100 bg-indigo-50"}`}>
                        <span className="text-base">💰</span>
                        <p className={`text-xs font-bold uppercase tracking-wider ${dk ? "text-indigo-300" : "text-indigo-700"}`}>
                          Pending Offers ({pendingOffers.length})
                        </p>
                      </div>
                      <div className="divide-y divide-indigo-100/30">
                        {pendingOffers.map((offer) => (
                          <div key={offer.id} className="px-4 py-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className={`text-sm font-bold ${dk ? "text-white" : "text-gray-800"}`}>₹{offer.amount?.toLocaleString()}</p>
                                <p className="text-[11px] text-gray-400">by {offer.buyer_name}</p>
                              </div>
                              {offer.listed_price > 0 && (
                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${offer.amount >= offer.listed_price
                                  ? "bg-green-100 text-green-600"
                                  : "bg-orange-100 text-orange-600"
                                  }`}>
                                  {offer.amount >= offer.listed_price ? "Full price" : `₹${(offer.listed_price - offer.amount).toLocaleString()} below`}
                                </span>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleOfferRespond(offer.id, "accepted")}
                                disabled={offerLoading[offer.id]}
                                className="flex-1 bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1"
                              >
                                {offerLoading[offer.id]
                                  ? <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                  : "✓ Accept"
                                }
                              </button>
                              <button
                                onClick={() => handleOfferRespond(offer.id, "declined")}
                                disabled={offerLoading[offer.id]}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold transition border ${dk ? "border-red-500/40 text-red-400 hover:bg-red-500/10" : "border-red-200 text-red-500 hover:bg-red-50"}`}
                              >
                                ✕ Decline
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {pendingOffers.length === 0 && (
                    <div className={`rounded-xl px-4 py-3 text-center border ${dk ? "border-gray-700 bg-gray-800/40" : "border-gray-100 bg-gray-50"}`}>
                      <p className="text-xs text-gray-400">No pending offers right now.</p>
                    </div>
                  )}
                </div>

              ) : isSold ? (
                /* ── SOLD — show only wishlist + similar nudge ── */
                <>
                  <div className={`rounded-xl p-4 text-center text-sm ${dk ? "bg-gray-700/50 text-gray-300" : "bg-gray-50 text-gray-500"}`}>
                    <p className="font-semibold mb-1">This item has been sold</p>
                    <p className="text-xs">Check similar listings below or add to wishlist to track the seller.</p>
                  </div>
                  <button
                    onClick={handleWishlist}
                    className={`w-full py-2.5 rounded-xl text-sm font-medium transition border ${isWishlisted(product.id)
                      ? "border-red-300 text-red-500 bg-red-50"
                      : dk ? "border-gray-600 text-gray-400" : "border-gray-200 text-gray-500 hover:border-red-300"
                      }`}
                  >
                    {isWishlisted(product.id) ? "♥ Wishlisted" : "♡ Save to Wishlist"}
                  </button>
                </>

              ) : (
                /* ── AVAILABLE — full buy box ── */
                <>
                  <button
                    onClick={handleAddToCart}
                    className="w-full bg-teal-500 hover:bg-teal-400 text-white py-3 rounded-xl font-semibold text-sm transition shadow-md shadow-teal-500/20"
                  >
                    🛒 Add to Cart
                  </button>

                  <button
                    onClick={handleBuyNow}
                    disabled={buyingNow}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-70 text-white py-3 rounded-xl font-semibold text-sm transition shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2"
                  >
                    {buyingNow
                      ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Adding...</>
                      : "Buy Now"
                    }
                  </button>

                  <button
                    onClick={() => { if (!user) { navigate("/login"); return; } setOfferModal(true); }}
                    className={`w-full py-2.5 rounded-xl font-semibold text-sm transition border ${dk ? "border-indigo-500 text-indigo-400" : "border-indigo-200 text-indigo-600 hover:bg-indigo-50"}`}
                  >
                    💰 Make an Offer
                  </button>

                  <button
                    onClick={() => {
                      if (!user) { navigate("/login"); return; }
                      navigate(`/chat?seller=${product.seller_id}&buyer=${user.email}&product=${product.id}`);
                    }}
                    className={`w-full py-2.5 rounded-xl font-semibold text-sm transition border ${dk ? "border-gray-600 text-gray-300" : "border-gray-200 text-gray-700 hover:bg-teal-50"}`}
                  >
                    💬 Contact Seller
                  </button>

                  <div className={`border-t pt-3 flex gap-2 ${dk ? "border-gray-700" : "border-gray-100"}`}>
                    <button
                      onClick={handleWishlist}
                      className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition border ${isWishlisted(product.id)
                        ? "border-red-300 text-red-500 bg-red-50"
                        : dk ? "border-gray-600 text-gray-400" : "border-gray-200 text-gray-500 hover:border-red-300"
                        }`}
                    >
                      {isWishlisted(product.id) ? "♥ Wishlisted" : "♡ Add to Wishlist"}
                    </button>
                    {/* Price Alert — hidden for sold items; shown here inside the available block */}
                    <button
                      onClick={handlePriceAlert}
                      className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition border ${hasPriceAlert(product.id)
                        ? "border-yellow-400 bg-yellow-50 text-yellow-600"
                        : dk ? "border-gray-600 text-gray-400" : "border-gray-200 text-gray-500 hover:border-yellow-400"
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

        {/* Similar Listings */}
        {similar.length > 0 && (
          <div className="mb-12">
            <h2 className={`text-xl font-bold mb-5 ${dk ? "text-white" : "text-gray-800"}`}>Similar Listings</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {similar.map((p) => (
                <motion.div
                  key={p.id}
                  onClick={() => navigate(`/product/${p.id}`)}
                  className={`rounded-2xl border shadow-sm cursor-pointer hover:shadow-md hover:-translate-y-1 transition-all overflow-hidden ${dk ? "bg-gray-800/60 border-gray-700" : "bg-white border-gray-100"
                    }`}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                >
                  <div className="h-32 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center overflow-hidden relative">
                    {p.image_url
                      ? <img src={`${IMG_BASE}${p.image_url}`} alt={p.title} className={`w-full h-full object-cover ${p.is_sold ? "opacity-50" : ""}`} />
                      : <span className={`text-5xl ${p.is_sold ? "opacity-50" : ""}`}>{p.img || "📦"}</span>}
                    {p.is_sold && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="bg-gray-900/60 text-white text-xs font-black px-3 py-1 rounded-lg tracking-widest">SOLD</span>
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className={`text-sm font-semibold truncate ${dk ? "text-white" : "text-gray-800"}`}>{p.title}</p>
                    <p className={`font-bold text-sm ${p.is_sold ? "text-gray-400" : "text-teal-500"}`}>₹{p.price.toLocaleString()}</p>
                    <p className="text-xs text-gray-400 mt-0.5">📍 {p.location}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Reviews section — hidden for seller's own listing */}
        {!isOwnListing && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <h2 className={`text-xl font-bold ${dk ? "text-white" : "text-gray-800"}`}>
                Reviews ({reviews.length})
                {reviews.length > 0 && <span className="ml-2 text-sm font-normal text-gray-400">· avg {avgRating} ⭐</span>}
              </h2>
            </div>

            {user && (
              <div className={`mb-4 px-4 py-3 rounded-xl text-xs font-medium flex items-center gap-2 ${dk ? "bg-indigo-900/20 text-indigo-300 border border-indigo-800" : "bg-indigo-50 text-indigo-600 border border-indigo-100"
                }`}>
                🔒 Seller trust ratings are only available after you buy this product. Go to{" "}
                <span className="underline cursor-pointer mx-1" onClick={() => navigate("/orders")}>My Orders</span>{" "}
                to review once received.
              </div>
            )}

            <div className="space-y-4">
              {reviews.length === 0 ? (
                <div className={`text-center py-10 rounded-2xl border ${dk ? "bg-gray-800/30 border-gray-700" : "bg-gray-50 border-gray-100"}`}>
                  <p className="text-gray-400 text-sm">No reviews yet for this seller.</p>
                </div>
              ) : (
                reviews.map((review) => (
                  <motion.div
                    key={review.id}
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className={`rounded-2xl border shadow-sm p-5 ${dk ? "bg-gray-800/60 border-gray-700" : "bg-white border-gray-100"}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm">
                          {review.user?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <p className={`font-semibold text-sm ${dk ? "text-white" : "text-gray-800"}`}>{review.user}</p>
                          {review.is_trustworthy === true && (
                            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">👍 Trustworthy</span>
                          )}
                          {review.is_trustworthy === false && (
                            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-100">👎 Untrustworthy</span>
                          )}
                        </div>
                      </div>
                      <span className="text-xs text-gray-400">{review.date}</span>
                    </div>
                    <StarRating value={review.rating} />
                    <p className={`text-sm mt-2 ${dk ? "text-gray-300" : "text-gray-600"}`}>{review.comment}</p>
                    {review.image_url && (
                      <img src={`${IMG_BASE}${review.image_url}`} alt="Review" className="mt-3 h-24 w-24 object-cover rounded-xl border border-gray-200" />
                    )}
                  </motion.div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}