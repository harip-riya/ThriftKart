import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";
import { toast } from "react-hot-toast";

const IMG_BASE = "http://127.0.0.1:8000";

// ── Normalise a product coming from the backend ──────────────────────────────
// Ensures price is always a number and seller_id is always present in the
// object we store in cart — so placeOrder can always trace the seller.
function normaliseProduct(p) {
  return {
    ...p,
    price: Number(p.price),
    seller_id: p.seller_id || p.sellerId || "",   // handle both naming conventions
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
            <p className="text-sm text-gray-400 mb-1">Listed price: <span className="text-teal-500 font-semibold">₹{product.price.toLocaleString()}</span></p>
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
                  className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm transition ${selected === r ? "border-red-400 bg-red-50 text-red-600" : dark ? "border-gray-600 text-gray-300" : "border-gray-200 text-gray-700 hover:border-gray-300"
                    }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <button onClick={onClose} className={`flex-1 py-3 rounded-xl border text-sm font-semibold ${dark ? "border-gray-600 text-gray-300" : "border-gray-200 text-gray-600"}`}>Cancel</button>
              <button onClick={() => selected && setSent(true)} disabled={!selected} className="flex-1 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white py-3 rounded-xl text-sm font-semibold transition">Submit Report</button>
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
  const [buyingNow, setBuyingNow] = useState(false);   // ← loading guard for Buy Now

  useEffect(() => {
    const load = async () => {
      try {
        const res = await API.get(`/products/${id}`);
        const p = normaliseProduct(res.data);          // ← always normalise
        setProduct(p);
        addRecentlyViewed(p);

        // reviews for this seller
        try {
          const rRes = await API.get(`/reviews/${p.seller_id}`);
          setReviews(rRes.data);
        } catch { }

        // similar listings
        try {
          const sRes = await API.get("/products", { params: { category: p.category } });
          setSimilar(sRes.data.filter((x) => String(x.id) !== String(id)).map(normaliseProduct));
        } catch { }

        // seller trust info
        if (p.seller_id) {
          try {
            const uRes = await API.get(`/users/${p.seller_id}`);
            setSellerStats(uRes.data);
          } catch { }
        }
      } catch { }
    };
    load();
  }, [id]);

  // ── Cart helpers — always pass the normalised product so seller_id is included ──

  const handleAddToCart = () => {
    if (!user) { navigate("/login"); return; }
    addToCart(product);           // product is already normalised (has seller_id + numeric price)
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

  /**
   * Buy Now — add to cart THEN navigate.
   * We use a local state flag so the button shows a spinner and can't be
   * double-tapped. addToCart is awaited (it returns a promise) so the item
   * is definitely in the cart before we navigate to /checkout.
   */
  const handleBuyNow = async () => {
    if (!user) { navigate("/login"); return; }
    if (buyingNow) return;
    setBuyingNow(true);
    try {
      await addToCart(product);   // wait for cart update before navigating
      navigate("/checkout");
    } catch {
      toast.error("Couldn't add to cart. Please try again.");
      setBuyingNow(false);
    }
  };

  const handlePriceAlert = () => {
    if (!user) { navigate("/login"); return; }
    togglePriceAlert(product);
    toast.success(hasPriceAlert(product.id) ? "Price alert disabled" : "Price alert enabled!");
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
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
        >
          {/* LEFT — Image */}
          <div className="lg:col-span-5">
            <div
              className={`w-full rounded-3xl border shadow-sm overflow-hidden flex items-center justify-center sticky top-24 ${dk ? "bg-gray-800/60 border-gray-700" : "bg-white border-gray-100"
                }`}
              style={{ aspectRatio: "1/1" }}
            >
              {product.image_url
                ? <img src={`${IMG_BASE}${product.image_url}`} alt={product.title} className="w-full h-full object-contain p-4" />
                : <span className="text-9xl">{product.img || "📦"}</span>}
            </div>
          </div>

          {/* MIDDLE — Info */}
          <div className="lg:col-span-4 flex flex-col text-left">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xs bg-teal-50 text-teal-600 px-3 py-1 rounded-full border border-teal-100 font-medium">{product.condition}</span>
              <button onClick={() => setReportModal(true)} className="ml-auto text-xs text-gray-400 hover:text-red-400 transition">🚩 Report</button>
            </div>

            <h1 className={`text-xl font-bold mb-2 ${dk ? "text-white" : "text-gray-900"}`}>{product.title}</h1>

            <div className="flex items-center gap-2 mb-3">
              <StarRating value={Math.round(parseFloat(avgRating))} />
              <span className={`text-sm ${dk ? "text-gray-400" : "text-gray-500"}`}>{avgRating} ({reviews.length} reviews)</span>
            </div>

            <div className={`border-t border-b py-3 mb-4 ${dk ? "border-gray-700" : "border-gray-200"}`}>
              <p className="text-2xl font-bold text-teal-500">₹{product.price.toLocaleString()}</p>
              <p className={`text-xs mt-1 ${dk ? "text-gray-400" : "text-gray-500"}`}>Inclusive of all taxes</p>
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
            {user?.email !== product?.seller_id && (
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
              <p className="text-2xl font-bold text-teal-500">₹{product.price.toLocaleString()}</p>
              <p className={`text-xs ${dk ? "text-gray-400" : "text-gray-500"}`}>📍 {product.location}</p>
              <div className={`text-xs flex items-center gap-2 py-2 px-3 rounded-lg ${dk ? "bg-emerald-900/20 text-emerald-400" : "bg-emerald-50 text-emerald-600"}`}>
                <span>✅</span><span>In Stock · Available</span>
              </div>

              {user?.email === product?.seller_id ? (
                <>
                  <button onClick={() => navigate("/my-listings")} className="w-full bg-teal-500 hover:bg-teal-400 text-white py-3 rounded-xl font-semibold text-sm transition">✏️ Edit Listing</button>
                  <button onClick={() => navigate("/inbox")} className={`w-full py-3 rounded-xl font-semibold text-sm transition border ${dk ? "border-indigo-500 text-indigo-400" : "border-indigo-200 text-indigo-600 hover:bg-indigo-50"}`}>💬 Messages</button>
                  <button
                    onClick={async () => {
                      try { await API.patch(`/products/${product.id}`, { status: "sold" }); toast.success("Marked as Sold!"); }
                      catch { toast.error("Failed."); }
                    }}
                    className={`w-full py-3 rounded-xl font-semibold text-sm transition border ${dk ? "border-gray-600 text-gray-400" : "border-gray-200 text-gray-500 hover:bg-gray-50"}`}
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
                    disabled={buyingNow}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-70 text-white py-3 rounded-xl font-semibold text-sm transition shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2"
                  >
                    {buyingNow
                      ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Adding...</>
                      : "Buy Now"
                    }
                  </button>

                  <button onClick={() => setOfferModal(true)} className={`w-full py-2.5 rounded-xl font-semibold text-sm transition border ${dk ? "border-indigo-500 text-indigo-400" : "border-indigo-200 text-indigo-600 hover:bg-indigo-50"}`}>
                    💰 Make an Offer
                  </button>
                  <button
                    onClick={() => navigate(`/chat?seller=${product.seller_id}&buyer=${user?.email}&product=${product.id}`)}
                    className={`w-full py-2.5 rounded-xl font-semibold text-sm transition border ${dk ? "border-gray-600 text-gray-300" : "border-gray-200 text-gray-700 hover:bg-teal-50"}`}
                  >
                    💬 Contact Seller
                  </button>

                  <div className={`border-t pt-3 flex gap-2 ${dk ? "border-gray-700" : "border-gray-100"}`}>
                    <button
                      onClick={handleWishlist}
                      className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition border ${isWishlisted(product.id) ? "border-red-300 text-red-500 bg-red-50" : dk ? "border-gray-600 text-gray-400" : "border-gray-200 text-gray-500 hover:border-red-300"
                        }`}
                    >
                      {isWishlisted(product.id) ? "♥ Wishlisted" : "♡ Add to Wishlist"}
                    </button>
                    <button
                      onClick={handlePriceAlert}
                      className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition border ${hasPriceAlert(product.id) ? "border-yellow-400 bg-yellow-50 text-yellow-600" : dk ? "border-gray-600 text-gray-400" : "border-gray-200 text-gray-500 hover:border-yellow-400"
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
                  className={`rounded-2xl border shadow-sm cursor-pointer hover:shadow-md hover:-translate-y-1 transition-all overflow-hidden ${dk ? "bg-gray-800/60 border-gray-700" : "bg-white border-gray-100"}`}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                >
                  <div className="h-32 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center overflow-hidden">
                    {p.image_url ? <img src={`${IMG_BASE}${p.image_url}`} alt={p.title} className="w-full h-full object-cover" /> : <span className="text-5xl">{p.img || "📦"}</span>}
                  </div>
                  <div className="p-3">
                    <p className={`text-sm font-semibold truncate ${dk ? "text-white" : "text-gray-800"}`}>{p.title}</p>
                    <p className="text-teal-500 font-bold text-sm">₹{p.price.toLocaleString()}</p>
                    <p className="text-xs text-gray-400 mt-0.5">📍 {p.location}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Reviews section */}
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
      </div>
    </div>
  );
}