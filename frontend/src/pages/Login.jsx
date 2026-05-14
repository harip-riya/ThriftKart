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
  const { login } = useAuth();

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
    <div className="min-h-screen w-full bg-mesh flex items-center justify-center p-6 relative overflow-hidden font-sans">
      {/* Dynamic Background Elements */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          rotate: [0, 90, 0],
          opacity: [0.3, 0.5, 0.3]
        }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-teal-500/10 rounded-full blur-[120px] pointer-events-none"
      />
      <motion.div
        animate={{
          scale: [1, 1.3, 1],
          rotate: [0, -90, 0],
          opacity: [0.2, 0.4, 0.2]
        }}
        transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
        className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/10 rounded-full blur-[150px] pointer-events-none"
      />

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 bg-white/40 dark:bg-white/5 backdrop-blur-3xl border border-white/20 dark:border-white/10 rounded-[3rem] shadow-2xl overflow-hidden relative z-10"
      >
        {/* Left Side: Branding & Info (Hidden on mobile) */}
        <div className="hidden lg:flex lg:col-span-5 flex-col justify-between p-12 bg-gradient-to-br from-teal-500/10 via-transparent to-indigo-500/10 border-r border-white/10 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-teal-500/20 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2" />

          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-12">
              <div className="w-12 h-12 bg-gradient-to-br from-teal-400 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg shadow-teal-500/20">
                <ShieldCheck className="text-white" size={28} />
              </div>
              <span className="text-2xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-teal-500 to-indigo-500">
                THRIFTKART
              </span>
            </div>

            <h2 className="text-4xl font-black tracking-tight leading-tight mb-6">
              The Future of <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-500 to-indigo-500">
                Electronic Trading
              </span>
            </h2>
            <p className="text-gray-500 font-medium leading-relaxed max-w-xs">
              Experience the safest and fastest way to trade pre-owned premium electronics.
            </p>
          </div>

          <div className="relative z-10">
            <div className="flex -space-x-3 mb-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="w-10 h-10 rounded-full border-2 border-white dark:border-gray-800 bg-gray-200 overflow-hidden">
                  <img src={`https://i.pravatar.cc/100?u=${i}`} alt="" className="w-full h-full object-cover" />
                </div>
              ))}
              <div className="w-10 h-10 rounded-full border-2 border-white dark:border-gray-800 bg-teal-500 flex items-center justify-center text-[10px] font-black text-white">
                +2k
              </div>
            </div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Trusted by 5,000+ traders</p>
          </div>

          <div className="absolute -bottom-10 -right-10 opacity-10 group-hover:opacity-20 transition-opacity">
            <ShieldCheck size={300} className="text-indigo-500" />
          </div>
        </div>

        {/* Right Side: Login Form */}
        <div className="lg:col-span-7 p-8 md:p-12 lg:p-16 flex flex-col justify-center">
          <div className="max-w-md mx-auto w-full">
            <div className="mb-10">
              <h1 className="text-3xl font-black tracking-tight mb-2">Welcome Back</h1>
              <p className="text-gray-500 font-medium text-sm">Enter your credentials to access your account</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-6">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 ml-1">Email or Username</label>
                <div className="relative group">
                  <div className="absolute inset-0 bg-teal-500/5 blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity" />
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-teal-500 transition-colors" size={20} />
                  <input
                    type="text"
                    required
                    placeholder="Enter your email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full bg-white/40 dark:bg-white/5 backdrop-blur-xl border border-white/20 dark:border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/50 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-600"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2 ml-1">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Password</label>
                  <button type="button" className="text-[10px] font-black text-teal-500 uppercase tracking-widest hover:text-indigo-500 transition-colors">Forgot?</button>
                </div>
                <div className="relative group">
                  <div className="absolute inset-0 bg-indigo-500/5 blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity" />
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors" size={20} />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full bg-white/40 dark:bg-white/5 backdrop-blur-xl border border-white/20 dark:border-white/10 rounded-2xl py-4 pl-12 pr-12 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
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
                {loading ? "Authenticating..." : "Sign In to ThriftKart"}
                {!loading && <ArrowRight size={18} />}
              </motion.button>
            </form>

            <div className="my-10 flex items-center gap-4">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Secured Login</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <div className="grid grid-cols-3 gap-4 mb-10">
              {[
                { label: "Google", letter: "G" },
                { label: "Github", letter: "GH" },
                { label: "Meta", letter: "M" }
              ].map((social, i) => (
                <button
                  key={i}
                  className="flex flex-col items-center justify-center gap-2 p-3 rounded-2xl bg-white/40 dark:bg-white/5 border border-white/20 dark:border-white/10 hover:bg-white/60 dark:hover:bg-white/10 transition-all group"
                >
                  <span className="text-gray-500 group-hover:text-teal-500 transition-colors font-black text-sm">
                    {social.letter}
                  </span>
                  <span className="text-[8px] font-black uppercase tracking-widest text-gray-400">{social.label}</span>
                </button>
              ))}
            </div>

            <p className="text-center text-sm font-medium text-gray-500">
              New to the platform?{" "}
              <button
                onClick={() => navigate("/signup")}
                className="text-teal-500 font-black uppercase tracking-widest hover:text-indigo-500 transition-colors text-xs"
              >
                Create Account
              </button>
            </p>
          </div>
        </div>
      </motion.div>

      {/* Security Badge */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 opacity-50">
        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
        <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">End-to-End Encrypted System</span>
      </div>
    </div>
  );
}

export default Login;