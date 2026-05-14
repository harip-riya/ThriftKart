import { useState } from "react";
import API from "../api/api";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-hot-toast";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";

function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login, darkMode } = useAuth();
  const dk = darkMode;

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await API.post("/login", form);
      if (res.data.error) {
        toast.error(res.data.error);
        setLoading(false);
        return;
      }
      login({ name: res.data.name || "User", email: form.email, role: res.data.role });
      toast.success(`Welcome back, ${res.data.name || "User"}!`);
      if (res.data.role === "admin") navigate("/admin");
      else navigate("/home");
    } catch {
      toast.error("An error occurred during login. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`min-h-screen w-full flex items-center justify-center p-6 relative overflow-hidden font-sans transition-colors duration-500 ${dk ? "bg-mesh" : "bg-mesh-light"}`}>
      {/* Animated Background Blobs matching Home page */}
      <div className={`absolute top-0 -left-10 w-[500px] h-[500px] rounded-full filter blur-[120px] animate-blob ${dk ? "bg-fuchsia-600/60 mix-blend-screen" : "bg-fuchsia-400/40 mix-blend-multiply"}`} />
      <div className={`absolute top-0 -right-10 w-[500px] h-[500px] rounded-full filter blur-[120px] animate-blob animation-delay-2000 ${dk ? "bg-cyan-500/60 mix-blend-screen" : "bg-cyan-400/40 mix-blend-multiply"}`} />
      <div className={`absolute -bottom-8 left-1/3 w-[500px] h-[500px] rounded-full filter blur-[120px] animate-blob animation-delay-4000 ${dk ? "bg-violet-600/50 mix-blend-screen" : "bg-violet-400/40 mix-blend-multiply"}`} />

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        className={`w-full max-w-md p-8 md:p-10 rounded-[2.5rem] shadow-2xl relative z-10 backdrop-blur-3xl border transition-all duration-500 ${dk ? "bg-gray-900/80 border-white/10" : "bg-white/90 border-gray-100"}`}
      >
        <div className="text-center mb-10">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-teal-400 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg shadow-teal-500/20">
              <ShieldCheck className="text-white" size={32} />
            </div>
          </div>
          <h1 className={`text-3xl font-black tracking-tight mb-2 ${dk ? "text-white" : "text-gray-900"}`}>Welcome Back</h1>
          <p className={`${dk ? "text-gray-400" : "text-gray-500"} font-medium text-sm`}>Sign in to continue to ThriftKart</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className={`block text-[10px] font-black uppercase tracking-[0.2em] mb-2 ml-1 ${dk ? "text-gray-400" : "text-gray-500"}`}>Email or Username</label>
            <div className="relative group">
              <Mail className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${dk ? "text-gray-500 group-focus-within:text-teal-400" : "text-gray-400 group-focus-within:text-teal-500"}`} size={20} />
              <input
                type="text"
                required
                placeholder="Enter your email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={`w-full border rounded-2xl py-4 pl-12 pr-4 text-sm font-medium focus:outline-none focus:ring-2 transition-all ${dk ? "bg-gray-800/50 border-gray-700 text-white focus:ring-teal-500/50 placeholder:text-gray-600" : "bg-gray-50 border-gray-200 text-gray-900 focus:ring-teal-500/50 placeholder:text-gray-400"}`}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2 ml-1">
              <label className={`block text-[10px] font-black uppercase tracking-[0.2em] ${dk ? "text-gray-400" : "text-gray-500"}`}>Password</label>
              <button type="button" className="text-[10px] font-black text-teal-500 uppercase tracking-widest hover:text-indigo-500 transition-colors">Forgot?</button>
            </div>
            <div className="relative group">
              <Lock className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${dk ? "text-gray-500 group-focus-within:text-indigo-400" : "text-gray-400 group-focus-within:text-indigo-500"}`} size={20} />
              <input
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className={`w-full border rounded-2xl py-4 pl-12 pr-12 text-sm font-medium focus:outline-none focus:ring-2 transition-all ${dk ? "bg-gray-800/50 border-gray-700 text-white focus:ring-indigo-500/50 placeholder:text-gray-600" : "bg-gray-50 border-gray-200 text-gray-900 focus:ring-indigo-500/50 placeholder:text-gray-400"}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className={`absolute right-4 top-1/2 -translate-y-1/2 transition-colors ${dk ? "text-gray-500 hover:text-gray-300" : "text-gray-400 hover:text-gray-600"}`}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            disabled={loading}
            type="submit"
            className="w-full bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-400 hover:to-indigo-500 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-3 transition-all disabled:opacity-50"
          >
            {loading ? "Authenticating..." : "Sign In"}
            {!loading && <ArrowRight size={18} />}
          </motion.button>
        </form>

        <p className="text-center mt-8 text-sm font-medium text-gray-500">
          New to the platform?{" "}
          <button
            onClick={() => navigate("/signup")}
            className="text-teal-500 font-black uppercase tracking-widest hover:text-indigo-500 transition-colors text-xs"
          >
            Create Account
          </button>
        </p>
      </motion.div>
    </div>
  );
}

export default Login;