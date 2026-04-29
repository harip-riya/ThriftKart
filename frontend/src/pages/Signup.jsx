import { useState } from "react";
import API from "../api/api";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-hot-toast";

function Signup() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "", role: "buyer" });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSignup = async () => {
    setError("");
    if (!form.name || !form.email || !form.phone || !form.password || !form.confirm) {
      setError("Please fill in all fields.");
      return;
    }
    if (form.password !== form.confirm) {
      setError("Passwords do not match. Please try again.");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    try {
      const res = await API.post("/signup", { name: form.name, email: form.email, phone: form.phone, password: form.password, role: form.role });
      if (res.data.error) {
        setError(res.data.error);
        return;
      }
      login({ name: form.name, email: form.email, phone: form.phone, role: form.role });
      toast.success("Account created successfully!");
      if (form.role === "seller") navigate("/sell");
      else navigate("/home");
    } catch {
      setError("Signup failed. Please try again.");
    }
  };

  return (
    <div className="flex h-screen w-full font-sans bg-gray-50">
      {/* LEFT — Form */}
      <div className="flex flex-col justify-center items-center w-full md:w-1/2 bg-white/80 backdrop-blur-xl px-8 md:px-16 overflow-y-auto relative z-10 shadow-2xl">
        <div className="w-full max-w-sm py-8">
          {/* Logo */}
          <div className="flex items-center gap-2 mb-8">
            <img src="/thriftkart.png" alt="ThriftKart" className="h-10" />
            <span className="text-xl font-bold text-gray-800">ThriftKart</span>
          </div>

          <h1 className="text-3xl font-bold text-gray-900 mb-1">Create account</h1>
          <p className="text-gray-500 text-sm mb-6">
            Join thousands buying &amp; selling electronics on ThriftKart.
          </p>

          {/* Role Selection */}
          <div className="mb-6">
            <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">I want to</label>
            <div className="flex gap-3">
              {["buyer", "seller"].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setForm({ ...form, role: r })}
                  className={`flex-1 py-2.5 rounded-xl border text-sm font-semibold transition-all capitalize shadow-sm ${
                    form.role === r
                      ? "bg-gradient-to-r from-indigo-600 to-indigo-500 text-white border-transparent shadow-indigo-200"
                      : "bg-white text-gray-500 border-gray-200 hover:border-indigo-300 hover:bg-indigo-50"
                  }`}
                >
                  {r === "buyer" ? "🛍️ Buy" : "💰 Sell"}
                </button>
              ))}
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
              {error}
            </div>
          )}

          {/* Name */}
          <div className="mb-4">
            <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
              Full Name
            </label>
            <input
              type="text"
              placeholder="John Doe"
              value={form.name}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:bg-white transition-all shadow-sm"
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          {/* Email */}
          <div className="mb-4">
            <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
              Email Address
            </label>
            <input
              type="email"
              placeholder="name@example.com"
              value={form.email}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:bg-white transition-all shadow-sm"
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          {/* Phone */}
          <div className="mb-4">
            <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              placeholder="+91 9876543210"
              value={form.phone}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:bg-white transition-all shadow-sm"
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>


          {/* Password */}
          <div className="mb-4">
            <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Min. 6 characters"
                value={form.password}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:bg-white transition-all shadow-sm pr-12"
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="mb-6">
            <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
              Confirm Password
            </label>
            <div className="relative">
              <input
                type={showConfirm ? "text" : "password"}
                placeholder="Re-enter password"
                value={form.confirm}
                className={`w-full px-4 py-3 rounded-xl border bg-gray-50/50 text-sm focus:outline-none focus:ring-2 focus:bg-white transition-all shadow-sm pr-12 ${
                  form.confirm && form.password !== form.confirm
                    ? "border-red-300 focus:ring-red-300"
                    : "border-gray-200 focus:ring-indigo-400"
                }`}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
              >
                {showConfirm ? "Hide" : "Show"}
              </button>
            </div>
            {form.confirm && form.password !== form.confirm && (
              <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
            )}
          </div>

          {/* Signup Button */}
          <button
            onClick={handleSignup}
            className="w-full bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white py-3.5 rounded-xl font-bold text-sm transition-all shadow-lg shadow-indigo-200 transform hover:-translate-y-0.5"
          >
            Create Account
          </button>

          {/* Login Link */}
          <p className="text-center text-sm text-gray-500 mt-6">
            Already have an account?{" "}
            <span
              onClick={() => navigate("/login")}
              className="text-indigo-600 font-semibold cursor-pointer hover:underline"
            >
              Login
            </span>
          </p>
        </div>
      </div>

      {/* RIGHT — Visual */}
      <div className="hidden md:flex flex-col justify-center items-center w-1/2 bg-gradient-to-br from-indigo-50 via-white to-slate-100 px-12 relative overflow-hidden">
        {/* Background shapes for premium feel */}
        <div className="absolute top-0 right-0 -translate-y-12 translate-x-12 w-96 h-96 bg-indigo-100 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob"></div>
        <div className="absolute bottom-0 left-0 translate-y-12 -translate-x-12 w-72 h-72 bg-teal-100 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob animation-delay-2000"></div>

        <div className="text-center max-w-sm relative z-10">
          {/* Illustration */}
          <div className="mb-8 flex justify-center">
            <svg viewBox="0 0 320 280" className="w-72 h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="160" cy="140" r="120" fill="#e0e7ff" opacity="0.5"/>
              {/* Box / package */}
              <rect x="90" y="130" width="140" height="100" rx="8" fill="#ffffff" stroke="#6366f1" strokeWidth="2"/>
              <rect x="90" y="130" width="140" height="30" rx="8" fill="#6366f1"/>
              <line x1="160" y1="130" x2="160" y2="230" stroke="#6366f1" strokeWidth="2"/>
              <line x1="90" y1="160" x2="230" y2="160" stroke="#6366f1" strokeWidth="2"/>
              {/* Ribbon */}
              <path d="M140 130 Q160 115 180 130" stroke="#a5b4fc" strokeWidth="3" fill="none"/>
              {/* Phone inside */}
              <rect x="130" y="168" width="30" height="50" rx="5" fill="#eef2ff" stroke="#6366f1" strokeWidth="1.5"/>
              <rect x="134" y="173" width="22" height="36" rx="2" fill="#e0e7ff"/>
              {/* Laptop beside */}
              <rect x="170" y="175" width="45" height="30" rx="4" fill="#eef2ff" stroke="#6366f1" strokeWidth="1.5"/>
              <rect x="165" y="205" width="55" height="5" rx="2" fill="#a5b4fc"/>
              {/* Stars */}
              <circle cx="80" cy="120" r="5" fill="#fbbf24"/>
              <circle cx="250" cy="115" r="4" fill="#34d399" opacity="0.8"/>
              <circle cx="240" cy="200" r="3" fill="#fbbf24" opacity="0.6"/>
              <circle cx="75" cy="190" r="3" fill="#10b981" opacity="0.5"/>
            </svg>
          </div>

          <h2 className="text-2xl font-bold text-gray-800 mb-3">
            Start Selling Today
          </h2>
          <p className="text-gray-500 text-sm leading-relaxed">
            List your old gadgets in minutes and reach thousands of buyers. Safe, simple, and completely free to join.
          </p>

          {/* Features */}
          <div className="mt-8 space-y-3 text-left">
            {[
              "✅  Free to list your electronics",
              "🔒  Secure &amp; verified transactions",
              "📦  Sell phones, laptops, tablets &amp; more",
            ].map((item, i) => (
              <p key={i} className="text-sm text-gray-600" dangerouslySetInnerHTML={{ __html: item }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Signup;
