import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";

const categories = [
  { label: "Phones", icon: "📱" },
  { label: "Laptops", icon: "💻" },
  { label: "Tablets", icon: "📟" },
  { label: "Cameras", icon: "📷" },
  { label: "Audio", icon: "🎧" },
  { label: "Gaming", icon: "🎮" },
  { label: "Accessories", icon: "🔌" },
  { label: "TVs", icon: "📺" },
];

export const products = []; // kept for import compatibility

const floatingCards = [
  { title: "iPhone 14", price: "₹58k", icon: "📱", rotate: "-6deg", left: "5%", top: "5%" },
  { title: "MacBook Pro", price: "₹75k", icon: "💻", rotate: "5deg", left: "38%", top: "20%" },
  { title: "AirPods Pro", price: "₹12k", icon: "🎧", rotate: "-3deg", left: "20%", top: "52%" },
];

function CameraModal({ onClose, dark }) {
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
        <h3 className={`text-lg font-bold mb-1 ${dark ? "text-white" : "text-gray-800"}`}>Search by Image</h3>
        <p className="text-sm text-gray-400 mb-5">Find electronics using a photo</p>
        <div className="space-y-3">
          <button className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition text-sm font-medium ${dark ? "border-gray-600 text-gray-300 hover:border-teal-400 hover:bg-teal-900/20" : "border-gray-200 text-gray-700 hover:border-teal-400 hover:bg-teal-50"}`}>
            <span className="text-xl">📸</span> Use Camera
          </button>
          <button className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition text-sm font-medium ${dark ? "border-gray-600 text-gray-300 hover:border-teal-400 hover:bg-teal-900/20" : "border-gray-200 text-gray-700 hover:border-teal-400 hover:bg-teal-50"}`}>
            <span className="text-xl">🖼️</span> Upload from Gallery
          </button>
        </div>
        <button onClick={onClose} className="mt-4 w-full text-sm text-gray-400 hover:text-gray-600 transition">Cancel</button>
      </motion.div>
    </motion.div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { isWishlisted, addToWishlist, removeFromWishlist, user, darkMode, recentlyViewed, addRecentlyViewed } = useAuth();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [cameraModal, setCameraModal] = useState(false);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);

  const dk = darkMode;

  const fetchProducts = async (q = "", cat = "") => {
    setLoading(true);
    try {
      const res = await API.get("/products", { params: { search: q, category: cat === "All" ? "" : cat } });
      setFiltered(res.data);
    } catch {
      setFiltered([]);
    }
    setLoading(false);
  };

  useEffect(() => { fetchProducts(); }, []);
  useEffect(() => { fetchProducts(search, activeCategory); }, [search, activeCategory]);

  const toggleWishlist = (product, e) => {
    e.stopPropagation();
    if (!user) { navigate("/login"); return; }
    isWishlisted(product.id) ? removeFromWishlist(product.id) : addToWishlist(product);
  };

  const handleProductClick = (product) => {
    addRecentlyViewed(product);
    navigate(`/product/${product.id}`);
  };

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${dk ? "bg-gray-900" : "bg-gray-50"}`}>
      <AnimatePresence>{cameraModal && <CameraModal onClose={() => setCameraModal(false)} dark={dk} />}</AnimatePresence>
      <Navbar />

      {/* HERO */}
      <section className="bg-[#0f0f1a] pt-32 pb-24 px-6 relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-[300px] h-[300px] bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-12">
          <motion.div className="flex-1 text-center md:text-left" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <span className="inline-block bg-teal-500/10 text-teal-400 text-xs font-semibold px-3 py-1 rounded-full border border-teal-500/20 mb-4">
              🛒 India's Electronics Thrift Store
            </span>
            <h1 className="text-4xl md:text-5xl font-bold text-white leading-tight mb-4">
              Buy & Sell Used<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-indigo-400">Electronics</span>{" "}Smarter
            </h1>
            <p className="text-gray-400 text-base mb-8 max-w-md">
              Find great deals on pre-owned phones, laptops, cameras & more. Trusted by thousands of buyers and sellers.
            </p>

            <div className="flex items-center bg-white rounded-2xl shadow-lg overflow-hidden max-w-md mx-auto md:mx-0">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search for iPhone, MacBook, PS5..."
                className="flex-1 px-5 py-4 text-sm text-gray-700 outline-none"
              />
              <button onClick={() => setCameraModal(true)} className="px-4 py-4 text-gray-400 hover:text-teal-500 transition border-r border-gray-100" title="Search by image">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>
              <button className="bg-teal-500 hover:bg-teal-400 text-white px-6 py-4 text-sm font-semibold transition">Search</button>
            </div>

            <div className="flex gap-6 mt-6 justify-center md:justify-start text-sm text-gray-400">
              <span>✅ 10,000+ Listings</span>
              <span>🔒 Safe & Trusted</span>
              <span>⚡ Free to Join</span>
            </div>
          </motion.div>

          <motion.div className="flex-1 relative h-72 hidden md:block" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, delay: 0.2 }}>
            {floatingCards.map((card, i) => (
              <motion.div
                key={i}
                className="absolute bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 w-44 shadow-xl"
                style={{ rotate: card.rotate, left: card.left, top: card.top }}
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 3 + i * 0.8, repeat: Infinity, ease: "easeInOut" }}
              >
                <div className="text-3xl mb-2">{card.icon}</div>
                <p className="text-white text-sm font-semibold">{card.title}</p>
                <p className="text-teal-400 text-sm font-bold">{card.price}</p>
                <span className="text-xs text-gray-400 mt-1 block">Like New</span>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className={`text-2xl font-bold ${dk ? "text-white" : "text-gray-900"}`}>Browse by Category</h2>
          <div className="flex gap-2">
            <button className={`w-8 h-8 rounded-full flex items-center justify-center transition ${dk ? "bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white" : "bg-white text-gray-400 border border-gray-200 hover:bg-gray-50 hover:text-gray-600"}`}>←</button>
            <button className={`w-8 h-8 rounded-full flex items-center justify-center transition ${dk ? "bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white" : "bg-white text-gray-400 border border-gray-200 hover:bg-gray-50 hover:text-gray-600"}`}>→</button>
          </div>
        </div>
        
        <div className="flex gap-4 overflow-x-auto pb-6 scrollbar-hide snap-x">
          <button
            onClick={() => setActiveCategory("All")}
            className={`shrink-0 w-32 h-36 rounded-[24px] flex flex-col items-center justify-center gap-3 transition-all duration-300 snap-center relative overflow-hidden group ${
              activeCategory === "All"
                ? "bg-gradient-to-br from-indigo-500 to-teal-400 text-white shadow-lg shadow-teal-500/30 scale-105 border-0"
                : dk
                ? "bg-gray-800/80 border border-gray-700 text-gray-300 hover:bg-gray-750 hover:border-teal-500/50 hover:shadow-[0_0_20px_rgba(20,184,166,0.15)]"
                : "bg-white border border-gray-100 text-gray-600 hover:border-teal-400 hover:shadow-xl hover:shadow-teal-100/50"
            }`}
          >
            {activeCategory === "All" && <div className="absolute inset-0 bg-white/20 mix-blend-overlay"></div>}
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl transition-transform duration-300 group-hover:scale-110 ${activeCategory === "All" ? "bg-white/20 backdrop-blur-md" : dk ? "bg-gray-700/50" : "bg-gray-50"}`}>
              🌌
            </div>
            <span className="font-semibold text-sm tracking-wide z-10">All</span>
          </button>

          {categories.map((c) => (
            <button
              key={c.label}
              onClick={() => setActiveCategory(c.label)}
              className={`shrink-0 w-32 h-36 rounded-[24px] flex flex-col items-center justify-center gap-3 transition-all duration-300 snap-center relative overflow-hidden group ${
                activeCategory === c.label
                  ? "bg-gradient-to-br from-indigo-500 to-teal-400 text-white shadow-lg shadow-teal-500/30 scale-105 border-0"
                  : dk
                  ? "bg-gray-800/80 border border-gray-700 text-gray-300 hover:bg-gray-750 hover:border-teal-500/50 hover:shadow-[0_0_20px_rgba(20,184,166,0.15)]"
                  : "bg-white border border-gray-100 text-gray-600 hover:border-teal-400 hover:shadow-xl hover:shadow-teal-100/50"
              }`}
            >
              {activeCategory === c.label && <div className="absolute inset-0 bg-white/20 mix-blend-overlay"></div>}
              {/* Background gradient on hover */}
              <div className={`absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-500 bg-gradient-to-t ${dk ? "from-teal-400" : "from-teal-600"} to-transparent`}></div>
              
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl transition-transform duration-300 group-hover:scale-110 group-hover:-translate-y-1 ${activeCategory === c.label ? "bg-white/20 backdrop-blur-md" : dk ? "bg-gray-700/50" : "bg-gray-50"}`}>
                {c.icon}
              </div>
              <span className="font-semibold text-sm tracking-wide z-10">{c.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* PRODUCT GRID */}
      <section className="max-w-7xl mx-auto px-6 pb-10">
        <div className="flex items-center justify-between mb-5">
          <h2 className={`text-xl font-bold ${dk ? "text-white" : "text-gray-800"}`}>Featured Listings</h2>
          <span className="text-sm text-gray-400">{filtered.length} results</span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className={`rounded-2xl border shadow-sm overflow-hidden animate-pulse ${dk ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100"}`}>
                <div className={`h-44 ${dk ? "bg-gray-700" : "bg-gray-200"}`} />
                <div className="p-4 space-y-2">
                  <div className={`h-4 rounded w-3/4 ${dk ? "bg-gray-700" : "bg-gray-200"}`} />
                  <div className={`h-4 rounded w-1/2 ${dk ? "bg-gray-700" : "bg-gray-200"}`} />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <motion.div className="text-center py-20 text-gray-400" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-5xl mb-4">🔍</p>
            <p className={`text-lg font-semibold mb-1 ${dk ? "text-gray-300" : "text-gray-600"}`}>No results found</p>
            {search && <p className="text-sm text-gray-400 mb-1">No listings matched <span className={`font-medium ${dk ? "text-gray-300" : "text-gray-600"}`}>"{search}"</span></p>}
            {activeCategory !== "All" && <p className="text-sm text-gray-400 mb-4">in category <span className={`font-medium ${dk ? "text-gray-300" : "text-gray-600"}`}>{activeCategory}</span></p>}
            <p className="text-sm text-gray-400 mb-6">Try a different keyword or browse all categories.</p>
            <div className="flex gap-3 justify-center">
              {search && <button onClick={() => setSearch("")} className={`px-4 py-2 rounded-xl border text-sm transition ${dk ? "border-gray-600 text-gray-300 hover:bg-gray-800" : "border-gray-200 text-gray-600 hover:bg-gray-100"}`}>Clear Search</button>}
              {activeCategory !== "All" && <button onClick={() => setActiveCategory("All")} className="px-4 py-2 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-400 transition">Browse All</button>}
            </div>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((product, i) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                onClick={() => handleProductClick(product)}
                className={`rounded-2xl shadow-sm border hover:shadow-md hover:-translate-y-1 transition-all cursor-pointer overflow-hidden ${dk ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100"}`}
              >
                <div className="h-44 relative overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200">
                  {product.image_url ? (
                    <img src={`http://127.0.0.1:8000${product.image_url}`} alt={product.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-6xl">{product.img || "📦"}</div>
                  )}
                  <button
                    onClick={(e) => toggleWishlist(product, e)}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-sm hover:scale-110 transition"
                  >
                    <span className={isWishlisted(product.id) ? "text-red-500" : "text-gray-400"}>
                      {isWishlisted(product.id) ? "♥" : "♡"}
                    </span>
                  </button>
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between mb-1">
                    <h3 className={`font-semibold text-sm ${dk ? "text-white" : "text-gray-800"}`}>{product.title}</h3>
                    <span className="text-xs bg-teal-50 text-teal-600 px-2 py-0.5 rounded-full border border-teal-100 ml-2 shrink-0">{product.condition}</span>
                  </div>
                  <p className="text-teal-500 font-bold text-lg">₹{Number(product.price).toLocaleString()}</p>
                  <p className="text-xs text-gray-400 mt-1">📍 {product.location}</p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* RECENTLY VIEWED */}
      {recentlyViewed.length > 0 && (
        <section className="max-w-7xl mx-auto px-6 pb-16">
          <h2 className={`text-xl font-bold mb-5 ${dk ? "text-white" : "text-gray-800"}`}>Recently Viewed</h2>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {recentlyViewed.map((product) => (
              <motion.div
                key={product.id}
                onClick={() => handleProductClick(product)}
                className={`shrink-0 w-44 rounded-2xl border shadow-sm cursor-pointer hover:shadow-md hover:-translate-y-1 transition-all overflow-hidden ${dk ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100"}`}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <div className="h-28 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center text-4xl">
                  {product.img}
                </div>
                <div className="p-3">
                  <p className={`text-xs font-semibold truncate ${dk ? "text-white" : "text-gray-800"}`}>{product.title}</p>
                  <p className="text-teal-500 font-bold text-sm">₹{product.price.toLocaleString()}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* FOOTER */}
      <footer className="bg-[#0f0f1a] text-gray-400 text-sm py-8 px-6 text-center border-t border-white/10">
        <p>© 2025 ThriftKart — Buy & Sell Used Electronics</p>
        <div className="flex justify-center gap-6 mt-3">
          <span onClick={() => navigate("/help")} className="hover:text-white cursor-pointer transition">Help</span>
          <span onClick={() => navigate("/settings")} className="hover:text-white cursor-pointer transition">Settings</span>
          <span className="hover:text-white cursor-pointer transition">Privacy</span>
        </div>
      </footer>
    </div>
  );
}
