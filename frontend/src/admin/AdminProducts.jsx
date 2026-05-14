import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import { Search, Trash2, ExternalLink, Package, User } from "lucide-react";
import API from "../api/api";
import { toast } from "react-hot-toast";
import { motion } from "framer-motion";

const IMG_BASE = "http://127.0.0.1:8000";

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await API.get("/admin/products", { params: { search } });
      setProducts(res.data);
    } catch (err) {
      toast.error("Failed to fetch products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchProducts();
    }, 500);
    return () => clearTimeout(delayDebounce);
  }, [search]);

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;

    try {
      await API.delete(`/admin/products/${id}`);
      toast.success("Product removed");
      fetchProducts();
    } catch (err) {
      toast.error("Failed to delete product");
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <h1 className="text-3xl font-black tracking-tight mb-2">Product Catalog</h1>
            <p className="text-sm text-gray-500 font-medium">Monitor and manage all active marketplace listings</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
            className="relative w-full md:w-96 group"
          >
            <div className="absolute inset-0 bg-teal-500/5 blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-teal-500 transition-colors" size={20} />
            <input
              type="text"
              placeholder="Search products by title or seller..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-white/20 dark:border-white/10 bg-white/40 dark:bg-white/5 backdrop-blur-xl focus:outline-none focus:ring-2 focus:ring-teal-500/50 transition-all font-medium text-sm"
            />
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="bg-white/40 dark:bg-white/5 backdrop-blur-2xl border border-white/20 dark:border-white/10 rounded-[2.5rem] overflow-hidden shadow-sm"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/10 bg-white/50 dark:bg-white/5">
                  <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.15em]">Product</th>
                  <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.15em]">Category</th>
                  <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.15em]">Price</th>
                  <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.15em]">Seller</th>
                  <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.15em]">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-white/10">
                {loading ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center text-gray-500">Loading listings...</td>
                  </tr>
                ) : products.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center text-gray-500">No products found.</td>
                  </tr>
                ) : (
                  products.map((product, i) => (
                    <tr key={product._id} className="hover:bg-white/40 dark:hover:bg-white/5 transition-colors group/row">
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-2xl bg-white/50 dark:bg-white/5 overflow-hidden flex items-center justify-center border border-white/10 shadow-inner group-hover/row:scale-110 transition-transform duration-500">
                            {product.image_url ? (
                              <img src={`${IMG_BASE}${product.image_url}`} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <Package size={24} className="text-gray-400 opacity-50" />
                            )}
                          </div>
                          <div className="max-w-[240px]">
                            <p className="font-black text-sm tracking-tight truncate group-hover/row:text-teal-500 transition-colors">{product.title}</p>
                            <p className="text-xs text-gray-500 font-medium truncate mt-0.5">{product.description}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <span className="px-3 py-1 rounded-full bg-teal-500/10 text-teal-500 text-[10px] font-black uppercase tracking-widest border border-teal-500/20">
                          {product.category}
                        </span>
                      </td>
                      <td className="px-8 py-5">
                        <p className="font-black text-sm tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-teal-500 to-indigo-500">₹{Number(product.price).toLocaleString()}</p>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-500">
                            <User size={16} />
                          </div>
                          <div className="text-xs font-medium">
                            <p className="font-black tracking-tight">{product.seller}</p>
                            <p className="text-[10px] text-gray-400 uppercase tracking-wider mt-0.5">ID: {product.seller_id?.slice(-6)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => window.open(`/product/${product._id}`, '_blank')}
                            className="p-2.5 rounded-xl bg-white/50 dark:bg-white/5 text-gray-400 hover:text-teal-500 hover:bg-teal-500/10 transition-all duration-300 hover:scale-110"
                            title="View Product"
                          >
                            <ExternalLink size={18} />
                          </button>
                          <button
                            onClick={() => handleDelete(product._id, product.title)}
                            className="p-2.5 rounded-xl bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-all duration-300 hover:scale-110 shadow-lg shadow-rose-500/0 hover:shadow-rose-500/20"
                            title="Delete Product"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </AdminLayout>
  );
}
