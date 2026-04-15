import { useState } from "react";
import API from "../api/api";
import { useNavigate } from "react-router-dom";

function Signup() {
  const [form, setForm] = useState({});
  const navigate = useNavigate();

  const handleSignup = async () => {
    await API.post("/signup", form);
    alert("User created!");
    navigate("/login");
  };

  return (
    <div className="flex h-screen w-full items-center justify-center bg-[#f8faf9]">

      <div className="w-full max-w-md">

        {/* CARD */}
        <div className="bg-white p-10 rounded-3xl shadow-lg">

          {/* HEADER */}
          <div className="text-center mb-8">

            <img
              src="/thriftkart.png"
              alt="ThriftKart"
              className="mx-auto mb-4 h-16"
            />

            <h2 className="text-2xl font-bold text-gray-800">
              Create Account
            </h2>

            <p className="text-gray-500 text-sm mt-2">
              Join ThriftKart and start your journey
            </p>
          </div>

          {/* FORM */}
          <div className="space-y-5">

            {/* NAME */}
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">
                Full Name
              </label>

              <input
                type="text"
                placeholder="Your name"
                className="w-full mt-2 p-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
              />
            </div>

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
              onClick={handleSignup}
              className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition"
            >
              Sign Up
            </button>

          </div>
        </div>

        {/* LOGIN LINK */}
        <p
          className="text-center mt-6 text-gray-500 cursor-pointer"
          onClick={() => navigate("/login")}
        >
          Already have an account?{" "}
          <span className="text-green-600 font-semibold">Login</span>
        </p>

      </div>
    </div>
  );
}

export default Signup;