import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

const sections = [
  {
    title: "Account",
    items: ["Edit Profile", "Change Password", "Phone Verification", "Email Preferences"],
  },
  {
    title: "Notifications",
    items: ["New Messages", "Price Drops on Saved Items", "Listing Updates", "Promotions"],
  },
  {
    title: "Privacy & Security",
    items: ["Two-Factor Authentication", "Blocked Users", "Data & Privacy"],
  },
  {
    title: "Support",
    items: ["Help Center", "Report a Problem", "Terms of Service", "Privacy Policy"],
  },
];

export default function Settings() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <nav className="bg-[#0f0f1a] px-6 h-16 flex items-center gap-4 border-b border-white/10">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/home")}>
          <img src="/thriftkart.png" alt="ThriftKart" className="h-8" />
          <span className="text-white font-bold text-lg">ThriftKart</span>
        </div>
        <button onClick={() => navigate(-1)} className="ml-4 text-gray-400 hover:text-white text-sm transition">← Back</button>
      </nav>

      <div className="max-w-2xl mx-auto px-6 py-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <h1 className="text-2xl font-bold text-gray-900 mb-8">Settings</h1>

          <div className="space-y-6">
            {sections.map((section) => (
              <div key={section.title} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-5 py-3 border-b border-gray-100">
                  <p className="text-xs font-semibold text-gray-400 uppercase">{section.title}</p>
                </div>
                {section.items.map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between px-5 py-4 hover:bg-gray-50 cursor-pointer transition border-b border-gray-50 last:border-0"
                  >
                    <span className="text-sm text-gray-700">{item}</span>
                    <span className="text-gray-300 text-sm">›</span>
                  </div>
                ))}
              </div>
            ))}

            <button
              onClick={() => navigate("/login")}
              className="w-full py-3 rounded-xl border border-red-200 text-red-500 text-sm font-semibold hover:bg-red-50 transition"
            >
              Log Out
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
