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
  const { login } = useAuth();

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);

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
    <div className="min-h-screen w-full bg-mesh flex items-center justify-center p-6 relative overflow-hidden font-sans">
      {/* Background Blobs */}
      <motion.div 
        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 15, repeat: Infinity }}
        className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none" 
      />
      <motion.div 
        animate={{ scale: [1, 1.3, 1], opacity: [0.2, 0.4, 0.2] }}
        transition={{ duration: 20, repeat: Infinity }}
        className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-teal-500/10 rounded-full blur-[150px] pointer-events-none" 
      />

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 bg-white/40 dark:bg-white/5 backdrop-blur-3xl border border-white/20 dark:border-white/10 rounded-[3rem] shadow-2xl overflow-hidden relative z-10"
      >
        {/* Left Side: Info (Hidden on Mobile) */}
        <div className="hidden lg:flex lg:col-span-5 flex-col justify-between p-12 bg-gradient-to-br from-indigo-500/10 via-transparent to-teal-500/10 border-r border-white/10 relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-10">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-teal-400 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <ShieldCheck className="text-white" size={28} />
              </div>
              <span className="text-2xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-teal-500">
                THRIFTKART
              </span>
            </div>

            <h2 className="text-4xl font-black tracking-tight leading-tight mb-6">
              Join the <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-teal-500">
                Smartest Community
              </span>
            </h2>
            
            <div className="space-y-6 mt-10">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center flex-shrink-0">
                  <Smartphone size={20} className="text-indigo-500" />
                </div>
                <div>
                  <p className="font-black text-sm uppercase tracking-wider mb-1">List Gadgets</p>
                  <p className="text-xs text-gray-500 font-medium leading-relaxed">Put your old electronics in front of thousands of buyers instantly.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-teal-500/10 flex items-center justify-center flex-shrink-0">
                  <Laptop size={20} className="text-teal-500" />
                </div>
                <div>
                  <p className="font-black text-sm uppercase tracking-wider mb-1">Best Value</p>
                  <p className="text-xs text-gray-500 font-medium leading-relaxed">Our verified marketplace ensures you get the fair price for your premium tech.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-10 border-t border-white/10">
            <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Secured Platform</p>
            <div className="flex items-center gap-4 grayscale opacity-50">
               <ShieldCheck size={24} />
               <div className="h-4 w-px bg-white/20" />
               <p className="text-[10px] font-black uppercase">Verified SSL</p>
            </div>
          </div>
        </div>

        {/* Right Side: Signup Form */}
        <div className="lg:col-span-7 p-8 md:p-12 lg:p-16 flex flex-col justify-center overflow-y-auto max-h-[90vh] scrollbar-hide">
          <div className="max-w-md mx-auto w-full">
            <div className="mb-8">
              <h1 className="text-3xl font-black tracking-tight mb-2">Create Account</h1>
              <p className="text-gray-500 font-medium text-sm">Join ThriftKart and start trading electronics today</p>
            </div>

            <form onSubmit={handleSignup} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Full Name</label>
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                    <input
                      type="text"
                      required
                      placeholder="John Doe"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full bg-white/40 dark:bg-white/5 backdrop-blur-xl border border-white/20 dark:border-white/10 rounded-2xl py-3.5 pl-11 pr-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Phone Number</label>
                  <div className="relative group">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-teal-500 transition-colors" size={18} />
                    <input
                      type="tel"
                      required
                      placeholder="+91 987..."
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full bg-white/40 dark:bg-white/5 backdrop-blur-xl border border-white/20 dark:border-white/10 rounded-2xl py-3.5 pl-11 pr-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/50 transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Email Address</label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                  <input
                    type="email"
                    required
                    placeholder="john@example.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full bg-white/40 dark:bg-white/5 backdrop-blur-xl border border-white/20 dark:border-white/10 rounded-2xl py-3.5 pl-11 pr-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Password</label>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="••••••••"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full bg-white/40 dark:bg-white/5 backdrop-blur-xl border border-white/20 dark:border-white/10 rounded-2xl py-3.5 pl-11 pr-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Confirm</label>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-teal-500 transition-colors" size={18} />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="••••••••"
                      value={form.confirm}
                      onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                      className={`w-full bg-white/40 dark:bg-white/5 backdrop-blur-xl border ${form.confirm && form.password !== form.confirm ? 'border-rose-500/50' : 'border-white/20 dark:border-white/10'} rounded-2xl py-3.5 pl-11 pr-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/50 transition-all`}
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
                {loading ? "Creating Account..." : "Join the Future"}
                {!loading && <ArrowRight size={18} />}
              </motion.button>
            </form>

            <div className="my-8 flex items-center gap-4">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Or Signup with</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <div className="grid grid-cols-3 gap-4 mb-8">
              {[ { label: "Google", letter: "G" }, { label: "Github", letter: "GH" }, { label: "Meta", letter: "M" } ].map((social, i) => (
                <button key={i} className="flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-2xl bg-white/40 dark:bg-white/5 border border-white/20 dark:border-white/10 hover:bg-white/60 dark:hover:bg-white/10 transition-all group">
                  <span className="text-gray-500 group-hover:text-indigo-500 transition-colors font-black text-sm">{social.letter}</span>
                  <span className="text-[7px] font-black uppercase tracking-widest text-gray-400">{social.label}</span>
                </button>
              ))}
            </div>

            <p className="text-center text-sm font-medium text-gray-500">
              Already a member?{" "}
              <button 
                onClick={() => navigate("/login")} 
                className="text-indigo-500 font-black uppercase tracking-widest hover:text-teal-500 transition-colors text-xs"
              >
                Sign In
              </button>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default Signup;

