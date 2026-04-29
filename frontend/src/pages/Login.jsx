import { useState } from "react";
import API from "../api/api";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-hot-toast";

function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleLogin = async () => {
    setError("");
    try {
      const res = await API.post("/login", form);
      if (res.data.error) {
        setError(res.data.error);
        return;
      }
      login({ name: res.data.name || "User", email: form.email, role: res.data.role });
      toast.success(`Welcome back, ${res.data.name || "User"}!`);
      if (res.data.role === "admin") navigate("/admin");
      else navigate("/home");
    } catch {
      setError("An error occurred during login. Please try again.");
    }
  };

  return (
    <div className="flex h-screen w-full font-sans bg-gray-50">
      <div className="flex flex-col justify-center items-center w-full md:w-1/2 bg-white/80 backdrop-blur-xl px-8 md:px-16 relative z-10 shadow-2xl">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2 mb-8">
            <img src="/thriftkart.png" alt="ThriftKart" className="h-10" />
            <span className="text-xl font-bold text-gray-800">ThriftKart</span>
          </div>

          <h1 className="text-3xl font-bold text-gray-900 mb-1">Welcome back!</h1>
          <p className="text-gray-500 text-sm mb-8">
            Buy &amp; sell used electronics easily — fast, safe, and affordable.
          </p>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
              {error}
            </div>
          )}

          <div className="mb-4">
            <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Email / Phone</label>
            <input
              type="text"
              placeholder="name@example.com or +91 9876543210"
              value={form.email}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:bg-white transition-all shadow-sm"
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div className="mb-2">
            <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={form.password}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:bg-white transition-all shadow-sm pr-12"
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

          <div className="text-right mb-6">
            <span className="text-xs text-teal-600 hover:underline cursor-pointer font-medium">
              Forgot Password?
            </span>
          </div>

          <button
            onClick={handleLogin}
            className="w-full bg-gradient-to-r from-teal-500 to-teal-400 hover:from-teal-400 hover:to-teal-300 text-white py-3.5 rounded-xl font-bold text-sm transition-all shadow-lg shadow-teal-200 transform hover:-translate-y-0.5"
          >
            Login
          </button>

          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-xs text-gray-400">or continue with</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          <div className="flex gap-3 justify-center mb-8">
            <button className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 transition text-sm text-gray-600 font-medium">
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Google
            </button>
            <button className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 transition text-sm text-gray-600 font-medium">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
              </svg>
              Apple
            </button>
            <button className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 transition text-sm text-gray-600 font-medium">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#1877F2">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
              Facebook
            </button>
          </div>

          <p className="text-center text-sm text-gray-500">
            Don't have an account?{" "}
            <span onClick={() => navigate("/signup")} className="text-teal-600 font-semibold cursor-pointer hover:underline">
              Create account
            </span>
          </p>
        </div>
      </div>

      <div className="hidden md:flex flex-col justify-center items-center w-1/2 bg-gradient-to-br from-teal-50 via-white to-indigo-50 px-12 relative overflow-hidden">
        {/* Background shapes for premium feel */}
        <div className="absolute top-0 right-0 -translate-y-12 translate-x-12 w-96 h-96 bg-teal-100 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob"></div>
        <div className="absolute bottom-0 left-0 translate-y-12 -translate-x-12 w-72 h-72 bg-indigo-100 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob animation-delay-2000"></div>

        <div className="text-center max-w-sm relative z-10">
          <div className="mb-8 flex justify-center">
            <svg viewBox="0 0 320 280" className="w-72 h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="160" cy="140" r="120" fill="#d1fae5" opacity="0.4"/>
              <circle cx="160" cy="140" r="80" fill="#e0e7ff" opacity="0.3"/>
              <rect x="80" y="90" width="160" height="100" rx="8" fill="#ffffff" stroke="#14b8a6" strokeWidth="2"/>
              <rect x="88" y="98" width="144" height="84" rx="4" fill="#f0fdfa"/>
              <rect x="96" y="106" width="60" height="8" rx="4" fill="#14b8a6" opacity="0.6"/>
              <rect x="96" y="120" width="128" height="6" rx="3" fill="#d1fae5"/>
              <rect x="96" y="132" width="100" height="6" rx="3" fill="#d1fae5"/>
              <rect x="96" y="144" width="80" height="20" rx="6" fill="#14b8a6"/>
              <rect x="60" y="190" width="200" height="10" rx="5" fill="#5eead4"/>
              <rect x="210" y="120" width="50" height="80" rx="8" fill="#ffffff" stroke="#14b8a6" strokeWidth="2"/>
              <rect x="216" y="128" width="38" height="56" rx="3" fill="#f0fdfa"/>
              <circle cx="235" cy="192" r="3" fill="#14b8a6"/>
              <circle cx="100" cy="155" r="18" fill="#6366f1"/>
              <text x="100" y="160" textAnchor="middle" fill="white" fontSize="10" fontWeight="bold">₹</text>
              <circle cx="240" cy="100" r="5" fill="#fbbf24"/>
              <circle cx="255" cy="88" r="3" fill="#fbbf24" opacity="0.6"/>
              <circle cx="70" cy="110" r="4" fill="#14b8a6" opacity="0.7"/>
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-3">Trade Electronics Smarter</h2>
          <p className="text-gray-500 text-sm leading-relaxed">
            Buy and sell used phones, laptops, tablets &amp; more. Get the best deals on quality pre-owned electronics.
          </p>
          <div className="flex justify-center gap-8 mt-8">
            <div className="text-center">
              <p className="text-2xl font-bold text-teal-600">10K+</p>
              <p className="text-xs text-gray-500">Listings</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-indigo-600">5K+</p>
              <p className="text-xs text-gray-500">Happy Users</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-teal-600">100%</p>
              <p className="text-xs text-gray-500">Secure</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
