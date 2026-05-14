import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, Mail, ArrowRight, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import API from "../api/api";
import { toast } from "react-hot-toast";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await API.post("/login", { email, password });
      if (res.data.error) { toast.error(res.data.error); setLoading(false); return; }
      if (res.data.role !== "admin") { toast.error("Access denied. Admins only."); setLoading(false); return; }
      localStorage.setItem("adminToken", JSON.stringify(res.data));
      toast.success("Admin access granted");
      navigate("/admin");
    } catch { toast.error("Connection error"); }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-mesh p-6 relative overflow-hidden font-sans">
      {/* Background Blobs */}
      <motion.div 
        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-teal-500/10 rounded-full blur-[120px] pointer-events-none" 
      />
      <motion.div 
        animate={{ scale: [1, 1.3, 1], opacity: [0.2, 0.4, 0.2] }}
        transition={{ duration: 15, repeat: Infinity }}
        className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none" 
      />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-teal-400 to-indigo-600 rounded-[2rem] mb-6 shadow-2xl shadow-teal-500/20 transform -rotate-3 hover:rotate-0 transition-transform duration-500">
            <ShieldCheck size={40} className="text-white" />
          </div>
          <h1 className="text-4xl font-black text-white mb-2 tracking-tighter uppercase italic">Admin Portal</h1>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-teal-500/80">Restricted Staff Access Only</p>
        </div>

        <div className="bg-white/40 dark:bg-white/5 backdrop-blur-2xl border border-white/20 dark:border-white/10 p-10 rounded-[3rem] shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-teal-500 to-indigo-500" />
          
          <form onSubmit={handleLogin} className="space-y-8 relative z-10">
            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-1">System Identifier</label>
              <div className="relative group/input">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within/input:text-teal-500 transition-colors" size={20} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white/40 dark:bg-white/5 border border-white/20 dark:border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-teal-500/50 transition-all font-medium text-sm"
                  placeholder="admin@thriftkart.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-1">Master Credentials</label>
              <div className="relative group/input">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within/input:text-indigo-500 transition-colors" size={20} />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white/40 dark:bg-white/5 border border-white/20 dark:border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-medium text-sm"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              disabled={loading}
              className="w-full bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-400 hover:to-indigo-500 text-white font-black text-xs uppercase tracking-[0.2em] py-5 rounded-2xl flex items-center justify-center gap-3 transition-all shadow-xl shadow-teal-500/20 hover:shadow-indigo-500/30 active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? "Decrypting..." : "Authorize Portal Access"}
              {!loading && <ArrowRight size={20} />}
            </button>
          </form>
        </div>

        <div className="mt-12 flex flex-col items-center gap-4 opacity-40">
           <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
           <p className="text-[9px] font-black uppercase tracking-[0.4em] text-gray-500 text-center leading-relaxed">
             Secure Terminal Connection Est.<br />
             ThriftKart Security Ops v2.4
           </p>
        </div>
      </motion.div>
    </div>
  );
}

