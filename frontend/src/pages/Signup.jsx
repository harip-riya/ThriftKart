import { useState } from "react";
import API from "../api/api";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-hot-toast";
import { motion } from "framer-motion";
import { User, Mail, Phone, Lock, ShieldCheck, ArrowRight, Smartphone, Laptop } from "lucide-react";

function Signup() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "", role: "user" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login, darkMode } = useAuth();
  const dk = darkMode;

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);

    const phoneDigits = form.phone.replace(/\D/g, "");
    if (phoneDigits.length !== 10) {
      toast.error("Phone number must be exactly 10 digits.");
      setLoading(false);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email)) {
      toast.error("Please enter a valid email address.");
      setLoading(false);
      return;
    }

    if (form.password !== form.confirm) {
      toast.error("Passwords do not match.");
      setLoading(false);
      return;
    }
    if (form.password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      setLoading(false);
      return;
    }

    try {
      const res = await API.post("/signup", { name: form.name, email: form.email, phone: form.phone, password: form.password, role: form.role });
      if (res.data.error) {
        toast.error(res.data.error);
        setLoading(false);
        return;
      }
      login({
        user_id: res.data.user_id,
        name: form.name,
        email: form.email,
        phone: form.phone,
        role: form.role
      });
      toast.success("Account created successfully!");
      navigate("/home");
    } catch {
      toast.error("Signup failed. Please try again.");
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
        className={`w-full max-w-2xl p-8 md:p-10 rounded-[2.5rem] shadow-2xl relative z-10 backdrop-blur-3xl border transition-all duration-500 ${dk ? "bg-gray-900/80 border-white/10" : "bg-white/90 border-gray-100"}`}
      >
        <div className="text-center mb-8">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-teal-400 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <ShieldCheck className="text-white" size={32} />
            </div>
          </div>
          <h1 className={`text-3xl font-black tracking-tight mb-2 ${dk ? "text-white" : "text-gray-900"}`}>Create Account</h1>
          <p className={`${dk ? "text-gray-400" : "text-gray-500"} font-medium text-sm`}>Join the ThriftKart community today</p>
        </div>

        <form onSubmit={handleSignup} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className={`block text-[10px] font-black uppercase tracking-widest ml-1 ${dk ? "text-gray-400" : "text-gray-500"}`}>Full Name</label>
              <div className="relative group">
                <User className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${dk ? "text-gray-500 group-focus-within:text-indigo-400" : "text-gray-400 group-focus-within:text-indigo-500"}`} size={18} />
                <input
                  type="text"
                  required
                  placeholder="John Doe"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={`w-full border rounded-2xl py-3.5 pl-11 pr-4 text-sm font-medium focus:outline-none focus:ring-2 transition-all ${dk ? "bg-gray-800/50 border-gray-700 text-white focus:ring-indigo-500/50 placeholder:text-gray-600" : "bg-gray-50 border-gray-200 text-gray-900 focus:ring-indigo-500/50 placeholder:text-gray-400"}`}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className={`block text-[10px] font-black uppercase tracking-widest ml-1 ${dk ? "text-gray-400" : "text-gray-500"}`}>Phone Number</label>
              <div className="relative group">
                <Phone className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${dk ? "text-gray-500 group-focus-within:text-teal-400" : "text-gray-400 group-focus-within:text-teal-500"}`} size={18} />
                <input
                  type="tel"
                  required
                  placeholder="+91 987..."
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                  className={`w-full border rounded-2xl py-3.5 pl-11 pr-4 text-sm font-medium focus:outline-none focus:ring-2 transition-all ${dk ? "bg-gray-800/50 border-gray-700 text-white focus:ring-teal-500/50 placeholder:text-gray-600" : "bg-gray-50 border-gray-200 text-gray-900 focus:ring-teal-500/50 placeholder:text-gray-400"}`}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className={`block text-[10px] font-black uppercase tracking-widest ml-1 ${dk ? "text-gray-400" : "text-gray-500"}`}>Email Address</label>
            <div className="relative group">
              <Mail className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${dk ? "text-gray-500 group-focus-within:text-indigo-400" : "text-gray-400 group-focus-within:text-indigo-500"}`} size={18} />
              <input
                type="email"
                required
                placeholder="john@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={`w-full border rounded-2xl py-3.5 pl-11 pr-4 text-sm font-medium focus:outline-none focus:ring-2 transition-all ${dk ? "bg-gray-800/50 border-gray-700 text-white focus:ring-indigo-500/50 placeholder:text-gray-600" : "bg-gray-50 border-gray-200 text-gray-900 focus:ring-indigo-500/50 placeholder:text-gray-400"}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className={`block text-[10px] font-black uppercase tracking-widest ml-1 ${dk ? "text-gray-400" : "text-gray-500"}`}>Password</label>
              <div className="relative group">
                <Lock className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${dk ? "text-gray-500 group-focus-within:text-indigo-400" : "text-gray-400 group-focus-within:text-indigo-500"}`} size={18} />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className={`w-full border rounded-2xl py-3.5 pl-11 pr-4 text-sm font-medium focus:outline-none focus:ring-2 transition-all ${dk ? "bg-gray-800/50 border-gray-700 text-white focus:ring-indigo-500/50 placeholder:text-gray-600" : "bg-gray-50 border-gray-200 text-gray-900 focus:ring-indigo-500/50 placeholder:text-gray-400"}`}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className={`block text-[10px] font-black uppercase tracking-widest ml-1 ${dk ? "text-gray-400" : "text-gray-500"}`}>Confirm</label>
              <div className="relative group">
                <Lock className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${dk ? "text-gray-500 group-focus-within:text-teal-400" : "text-gray-400 group-focus-within:text-teal-500"}`} size={18} />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  value={form.confirm}
                  onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                  className={`w-full border rounded-2xl py-3.5 pl-11 pr-4 text-sm font-medium focus:outline-none focus:ring-2 transition-all ${form.confirm && form.password !== form.confirm ? 'border-rose-500 focus:ring-rose-500/50' : dk ? 'bg-gray-800/50 border-gray-700 text-white focus:ring-teal-500/50' : 'bg-gray-50 border-gray-200 text-gray-900 focus:ring-teal-500/50'}`}
                />
              </div>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            disabled={loading}
            type="submit"
            className="w-full bg-gradient-to-r from-indigo-500 to-teal-500 hover:from-indigo-400 hover:to-teal-400 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-3 transition-all disabled:opacity-50 mt-4"
          >
            {loading ? "Creating Account..." : "Join ThriftKart"}
            {!loading && <ArrowRight size={18} />}
          </motion.button>
        </form>

        <p className="text-center mt-8 text-sm font-medium text-gray-500">
          Already a member?{" "}
          <button
            onClick={() => navigate("/login")}
            className="text-indigo-500 font-black uppercase tracking-widest hover:text-teal-500 transition-colors text-xs"
          >
            Sign In
          </button>
        </p>
      </motion.div>
    </div>
  );
}

export default Signup;