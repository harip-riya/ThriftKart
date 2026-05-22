import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Smartphone, Laptop, Tablet, Camera, Headphones, Gamepad2, Plug, Tv, LayoutGrid } from "lucide-react";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";

const categories = [
  { label: "Phones", icon: Smartphone },
  { label: "Laptops", icon: Laptop },
  { label: "Tablets", icon: Tablet },
  { label: "Cameras", icon: Camera },
  { label: "Audio", icon: Headphones },
  { label: "Gaming", icon: Gamepad2 },
  { label: "Accessories", icon: Plug },
  { label: "TVs", icon: Tv },
];

const floatingCards = [
  { title: "iPhone 14", price: "₹58k", icon: "📱", rotate: "-6deg", left: "5%", top: "5%" },
  { title: "MacBook Pro", price: "₹75k", icon: "💻", rotate: "5deg", left: "38%", top: "20%" },
  { title: "AirPods Pro", price: "₹12k", icon: "🎧", rotate: "-3deg", left: "20%", top: "52%" },
];

function CameraModal({ onClose, dark, onImageUpload, isScanning }) {
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      onImageUpload(e.target.files[0]);
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-4"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={!isScanning ? onClose : undefined}
    >
      <motion.div
        className={`rounded-[2rem] p-8 w-full max-w-sm shadow-2xl relative overflow-hidden ${dark ? "bg-gray-800/90 border border-gray-700/50 backdrop-blur-xl" : "bg-white/90 border border-white backdrop-blur-xl"}`}
        initial={{ scale: 0.9, y: 20, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.9, y: 20, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        {isScanning && (
          <div className="absolute inset-0 bg-teal-500/10 backdrop-blur-md z-10 flex flex-col items-center justify-center">
            <motion.div
              animate={{ scale: [1, 1.2, 1], rotate: [0, 180, 360] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className="w-16 h-16 rounded-full border-4 border-t-teal-500 border-r-emerald-500 border-b-transparent border-l-transparent mb-4"
            />
            <p className={`font-bold animate-pulse text-lg ${dark ? "text-white" : "text-gray-800"}`}>Scanning Image...</p>
            <p className="text-sm font-medium text-teal-600 mt-2">AI is finding the best matches</p>
          </div>
        )}

        <h3 className={`text-xl font-bold mb-2 ${dark ? "text-white" : "text-gray-800"}`}>Visual Search</h3>
        <p className="text-sm text-gray-400 mb-6">Find exactly what you're looking for with just a photo.</p>

        <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />

        <div className="space-y-4">
          <button onClick={() => fileInputRef.current?.click()} disabled={isScanning} className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl border transition-all duration-300 text-sm font-semibold group ${dark ? "border-gray-600/50 text-gray-200 hover:border-teal-400/50 hover:bg-teal-900/20 hover:shadow-[0_0_15px_rgba(20,184,166,0.15)]" : "border-gray-200 text-gray-700 hover:border-teal-400/50 hover:bg-teal-50 hover:shadow-lg hover:shadow-teal-100/50"}`}>
            <span className="text-2xl group-hover:scale-110 group-hover:-rotate-12 transition-transform duration-300">🖼️</span>
            Upload from Gallery
          </button>
          <button onClick={() => cameraInputRef.current?.click()} disabled={isScanning} className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl border transition-all duration-300 text-sm font-semibold group ${dark ? "border-gray-600/50 text-gray-200 hover:border-teal-400/50 hover:bg-teal-900/20 hover:shadow-[0_0_15px_rgba(20,184,166,0.15)]" : "border-gray-200 text-gray-700 hover:border-teal-400/50 hover:bg-teal-50 hover:shadow-lg hover:shadow-teal-100/50"}`}>
            <span className="text-2xl group-hover:scale-110 group-hover:rotate-12 transition-transform duration-300">📸</span>
            Take a Photo
          </button>
          <input type="file" accept="image/*" capture="environment" ref={cameraInputRef} onChange={handleFileChange} className="hidden" />
        </div>
        <button onClick={onClose} disabled={isScanning} className="mt-6 w-full text-sm font-medium text-gray-400 hover:text-gray-600 transition-colors">Cancel</button>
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
  const [isScanning, setIsScanning] = useState(false);

  const dk = darkMode;

  const handleImageSearch = async (file) => {
    setIsScanning(true);
    const formData = new FormData();
    formData.append("image", file);
    try {
      const res = await API.post("/products/search/image", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setFiltered(res.data);
      setTimeout(() => setCameraModal(false), 500); // slight delay to show completion
    } catch (err) {
      console.error(err);
    } finally {
      setTimeout(() => setIsScanning(false), 500);
    }
  };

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
    <div className={`min-h-screen font-sans transition-colors duration-500 ${dk ? "bg-mesh" : "bg-mesh-light"}`}>
      <AnimatePresence>{cameraModal && <CameraModal onClose={() => setCameraModal(false)} dark={dk} onImageUpload={handleImageSearch} isScanning={isScanning} />}</AnimatePresence>
      <Navbar />

      {/* HERO */}
      <section className={`pt-32 pb-24 px-6 relative overflow-hidden transition-colors duration-700`}>
        {/* Animated background blobs */}
        <div className={`absolute top-0 -left-10 w-[500px] h-[500px] rounded-full filter blur-[120px] animate-blob ${dk ? "bg-fuchsia-600/60 mix-blend-screen" : "bg-fuchsia-400/40 mix-blend-multiply"}`} />
        <div className={`absolute top-0 -right-10 w-[500px] h-[500px] rounded-full filter blur-[120px] animate-blob animation-delay-2000 ${dk ? "bg-cyan-500/60 mix-blend-screen" : "bg-cyan-400/40 mix-blend-multiply"}`} />
        <div className={`absolute -bottom-8 left-1/3 w-[500px] h-[500px] rounded-full filter blur-[120px] animate-blob animation-delay-4000 ${dk ? "bg-violet-600/50 mix-blend-screen" : "bg-violet-400/40 mix-blend-multiply"}`} />

        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-12 relative z-10">
          <motion.div className="flex-1 text-center md:text-left" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <span className="inline-block bg-teal-500/10 text-teal-400 text-xs font-semibold px-3 py-1 rounded-full border border-teal-500/20 mb-4">
              🛒 India's Electronics Thrift Store
            </span>
            <h1 className={`text-4xl md:text-5xl font-bold leading-tight mb-4 ${dk ? "text-white" : "text-gray-900"}`}>
              Buy & Sell Used<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-500 to-indigo-500">Electronics</span>{" "}Smarter
            </h1>
            <p className={`text-base mb-8 max-w-md ${dk ? "text-gray-400" : "text-gray-600"}`}>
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

            <div className={`flex gap-6 mt-6 justify-center md:justify-start text-sm ${dk ? "text-gray-400" : "text-gray-600 font-medium"}`}>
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
            className={`shrink-0 w-32 h-36 rounded-[24px] flex flex-col items-center justify-center gap-3 transition-all duration-300 snap-center relative overflow-hidden group ${activeCategory === "All"
              ? "bg-gradient-to-br from-indigo-500 to-teal-400 text-white shadow-lg shadow-teal-500/30 scale-105 border-0"
              : dk
                ? "bg-gray-800/80 border border-gray-700 text-gray-300 hover:bg-gray-750 hover:border-teal-500/50 hover:shadow-[0_0_20px_rgba(20,184,166,0.15)]"
                : "bg-white border border-gray-100 text-gray-600 hover:border-teal-400 hover:shadow-xl hover:shadow-teal-100/50"
              }`}
          >
            {activeCategory === "All" && <div className="absolute inset-0 bg-white/20 mix-blend-overlay"></div>}
            <motion.div
              whileHover={{ rotate: [-5, 5, -5, 5, 0], scale: 1.15 }}
              transition={{ duration: 0.5 }}
              className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors duration-300 ${activeCategory === "All" ? "bg-white/20 backdrop-blur-md" : dk ? "bg-gray-700/50" : "bg-gray-50"}`}
            >
              <LayoutGrid size={28} strokeWidth={activeCategory === "All" ? 2.5 : 2} className={activeCategory === "All" ? "text-white" : dk ? "text-teal-400" : "text-teal-500"} />
            </motion.div>
            <span className="font-semibold text-sm tracking-wide z-10">All</span>
          </button>

          {categories.map((c) => (
            <button
              key={c.label}
              onClick={() => setActiveCategory(c.label)}
              className={`shrink-0 w-32 h-36 rounded-[24px] flex flex-col items-center justify-center gap-3 transition-all duration-300 snap-center relative overflow-hidden group ${activeCategory === c.label
                ? "bg-gradient-to-br from-indigo-500 to-teal-400 text-white shadow-lg shadow-teal-500/30 scale-105 border-0"
                : dk
                  ? "bg-gray-800/80 border border-gray-700 text-gray-300 hover:bg-gray-750 hover:border-teal-500/50 hover:shadow-[0_0_20px_rgba(20,184,166,0.15)]"
                  : "bg-white border border-gray-100 text-gray-600 hover:border-teal-400 hover:shadow-xl hover:shadow-teal-100/50"
                }`}
            >
              {activeCategory === c.label && <div className="absolute inset-0 bg-white/20 mix-blend-overlay"></div>}
              {/* Background gradient on hover */}
              <div className={`absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-500 bg-gradient-to-t ${dk ? "from-teal-400" : "from-teal-600"} to-transparent`}></div>

              <motion.div
                whileHover={{ y: -5, scale: 1.15, rotate: [0, -10, 10, -10, 0] }}
                transition={{ duration: 0.5 }}
                className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors duration-300 ${activeCategory === c.label ? "bg-white/20 backdrop-blur-md" : dk ? "bg-gray-700/50" : "bg-gray-50"}`}
              >
                <c.icon size={28} strokeWidth={activeCategory === c.label ? 2.5 : 2} className={activeCategory === c.label ? "text-white" : dk ? "text-teal-400" : "text-teal-500"} />
              </motion.div>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {[...Array(8)].map((_, i) => (
              <div key={i} className={`rounded-[2rem] border shadow-sm overflow-hidden animate-pulse ${dk ? "bg-gray-800/40 border-gray-700/50" : "bg-white border-gray-100"}`}>
                <div className={`h-60 ${dk ? "bg-gray-700/30" : "bg-gray-100"}`} />
                <div className="p-6 space-y-4">
                  <div className={`h-5 rounded-lg w-2/3 ${dk ? "bg-gray-700/50" : "bg-gray-200"}`} />
                  <div className={`h-7 rounded-lg w-1/3 ${dk ? "bg-gray-700/50" : "bg-gray-200"}`} />
                  <div className={`pt-4 border-t ${dk ? "border-gray-700/50" : "border-gray-100"} flex justify-between`}>
                    <div className={`h-3 rounded w-1/4 ${dk ? "bg-gray-700/50" : "bg-gray-200"}`} />
                    <div className={`h-3 rounded w-1/4 ${dk ? "bg-gray-700/50" : "bg-gray-200"}`} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <motion.div className="text-center py-24 text-gray-400 bg-gray-50/50 dark:bg-gray-800/30 rounded-3xl border border-gray-100 dark:border-gray-800/50" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-6xl mb-5 opacity-50">🔍</p>
            <p className={`text-xl font-bold mb-2 ${dk ? "text-white" : "text-gray-800"}`}>No results found</p>
            {search && <p className="text-base text-gray-500 mb-1">No listings matched <span className={`font-semibold ${dk ? "text-gray-300" : "text-gray-600"}`}>"{search}"</span></p>}
            {activeCategory !== "All" && <p className="text-base text-gray-500 mb-6">in category <span className={`font-semibold ${dk ? "text-gray-300" : "text-gray-600"}`}>{activeCategory}</span></p>}
            <div className="flex gap-4 justify-center mt-6">
              {search && <button onClick={() => setSearch("")} className={`px-6 py-3 rounded-2xl border text-sm font-medium transition-all ${dk ? "border-gray-600 text-gray-300 hover:bg-gray-700" : "border-gray-200 text-gray-700 hover:bg-gray-100 hover:shadow-sm"}`}>Clear Search</button>}
              {activeCategory !== "All" && <button onClick={() => setActiveCategory("All")} className="px-6 py-3 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 text-white text-sm font-bold shadow-lg shadow-teal-500/30 hover:shadow-teal-500/50 hover:-translate-y-0.5 transition-all">Browse All Categories</button>}
            </div>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {filtered.map((product, i) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, duration: 0.5, ease: "easeOut" }}
                onClick={() => handleProductClick(product)}
                className={`group rounded-[2rem] shadow-sm hover:shadow-2xl hover:shadow-teal-500/10 border transition-all duration-500 cursor-pointer overflow-hidden flex flex-col bg-white dark:bg-gray-800/80 hover:-translate-y-2 ${dk ? "border-gray-700/50 backdrop-blur-xl" : "border-gray-100 hover:border-teal-100"}`}
              >
                <div className="h-60 relative overflow-hidden bg-gradient-to-br from-gray-50 to-gray-200 dark:from-gray-800 dark:to-gray-700">
                  {product.image_url ? (
                    <img src={`${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}${product.image_url}`} alt={product.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-7xl transition-transform duration-700 group-hover:scale-110 opacity-80">{product.img || "📦"}</div>
                  )}
                  {/* Overlay gradient */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-10" />

                  {/* Condition Badge */}
                  <div className="absolute top-4 left-4 z-20">
                    <span className={`text-[11px] font-bold tracking-wider uppercase px-3 py-1.5 rounded-full backdrop-blur-md shadow-sm border ${product.condition === 'Like New' ? 'bg-emerald-500/90 text-white border-emerald-400/50' :
                      product.condition === 'Good' ? 'bg-blue-500/90 text-white border-blue-400/50' :
                        'bg-white/90 text-gray-800 border-white/50 dark:bg-gray-900/90 dark:text-gray-200 dark:border-gray-700/50'
                      }`}>
                      {product.condition}
                    </span>
                  </div>

                  <button
                    onClick={(e) => toggleWishlist(product, e)}
                    className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/70 backdrop-blur-md flex items-center justify-center shadow-lg hover:bg-white hover:scale-110 transition-all duration-300 z-20"
                  >
                    <span className={`text-xl drop-shadow-sm ${isWishlisted(product.id) ? "text-red-500" : "text-gray-600"}`}>
                      {isWishlisted(product.id) ? "♥" : "♡"}
                    </span>
                  </button>
                </div>

                <div className="p-6 flex flex-col flex-1">
                  <div className="flex-1">
                    <h3 className={`font-bold text-lg leading-tight mb-2 line-clamp-2 transition-colors duration-300 ${dk ? "text-white group-hover:text-teal-400" : "text-gray-900 group-hover:text-teal-600"}`}>
                      {product.title}
                    </h3>
                  </div>

                  <div className="mt-2 mb-4">
                    <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-teal-500 to-emerald-500">
                      ₹{Number(product.price).toLocaleString()}
                    </span>
                  </div>

                  <div className={`pt-4 flex items-center justify-between text-xs font-medium border-t ${dk ? "border-gray-700/50 text-gray-400" : "border-gray-100 text-gray-500"}`}>
                    <span className="flex items-center gap-1.5">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                      {product.location}
                    </span>
                    <span className="flex items-center text-teal-500 group-hover:text-emerald-500 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-300">
                      Details &rarr;
                    </span>
                  </div>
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
                <div className="h-28 bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden flex items-center justify-center text-4xl">
                  {product.image_url
                    ? <img src={`${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}${product.image_url}`} alt={product.title} className="w-full h-full object-cover" />
                    : product.img || "📦"}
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