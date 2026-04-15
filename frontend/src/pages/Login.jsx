import { useState } from "react";
import API from "../api/api";
import { useNavigate } from "react-router-dom";

function Login() {
  const [form, setForm] = useState({});
  const navigate = useNavigate();

  const handleLogin = async () => {
    const res = await API.post("/login", form);

    if (res.data.error) {
      alert("Invalid login");
      return;
    }

    if (res.data.role === "admin") {
      navigate("/admin");
    } else {
      navigate("/home");
    }
  };

return (
    <div className="flex h-screen w-full items-center justify-center bg-[#f8faf9]">

      <div className="w-full max-w-md">

        {/* CARD */}
        <div className="bg-white p-10 rounded-3xl shadow-lg">

          {/* HEADER */}
          <div className="text-center mb-8">

            <img
              src="/thriftkart_logo.png"
              alt="ThriftKart"
              className="mx-auto mb-4 h-16"
            />

            <h2 className="text-2xl font-bold text-gray-800">
              Welcome Back
            </h2>

            <p className="text-gray-500 text-sm mt-2">
              Where pre-loved items find a new home
            </p>
          </div>

          {/* FORM */}
          <div className="space-y-5">

            {/* EMAIL */}
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">
                Email Address
              </label>

              <input
                type="email"
                placeholder="name@example.com"
                className="w-full mt-2 p-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
              />
            </div>

            {/* PASSWORD */}
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">
                Password
              </label>

              <input
                type="password"
                placeholder="••••••••"
                className="w-full mt-2 p-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
              />
            </div>

            {/* BUTTON */}
            <button
              onClick={handleLogin}
              className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition"
            >
              Login
            </button>

          </div>
        </div>

        {/* SIGNUP */}
        <p
          className="text-center mt-6 text-gray-500 cursor-pointer"
          onClick={() => navigate("/signup")}
        >
          New user?{" "}
          <span className="text-green-600 font-semibold">Signup</span>
        </p>

      </div>
    </div>
  );
}


export default Login;