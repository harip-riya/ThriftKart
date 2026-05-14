import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";
import { toast } from "react-hot-toast";

const settingsConfig = [
  {
    title: "Account",
    items: [
      { id: "edit-profile", label: "Edit Profile", type: "modal" },
      { id: "payout-details", label: "Payout Details", type: "modal" },
      { id: "change-password", label: "Change Password", type: "modal" },
      { id: "phone-verification", label: "Phone Verification", type: "modal" },
      { id: "email-prefs", label: "Email Preferences", type: "modal" },
    ],
  },
  {
    title: "Notifications",
    items: [
      { id: "notif-msg", label: "New Messages", type: "toggle" },
      { id: "notif-price", label: "Price Drops on Saved Items", type: "toggle" },
      { id: "notif-list", label: "Listing Updates", type: "toggle" },
      { id: "notif-promo", label: "Promotions", type: "toggle" },
    ],
  },
  {
    title: "Privacy & Security",
    items: [
      { id: "2fa", label: "Two-Factor Authentication", type: "toggle" },
      { id: "blocked", label: "Blocked Users", type: "link" },
      { id: "privacy", label: "Data & Privacy", type: "link" },
    ],
  },
  {
    title: "Support",
    items: [
      { id: "help", label: "Help Center", type: "link" },
      { id: "report", label: "Report a Problem", type: "modal" },
      { id: "terms", label: "Terms of Service", type: "link" },
      { id: "policy", label: "Privacy Policy", type: "link" },
    ],
  },
];

export default function Settings() {
  const navigate = useNavigate();
  const { user, logout, updateUser, darkMode } = useAuth();
  const dk = darkMode;

  const [toggles, setToggles] = useState({
    "notif-msg": true,
    "notif-price": true,
    "notif-list": false,
    "notif-promo": false,
    "2fa": false,
  });

  const [activeModal, setActiveModal] = useState(null);
  const [loading, setLoading] = useState(false);

  // Profile State
  const [profileData, setProfileData] = useState({
    name: user?.name || "",
    bio: user?.bio || "",
    store_name: user?.store_name || "",
    location: user?.location || "",
  });
  const [payoutUpi, setPayoutUpi] = useState(user?.payout_upi || "");
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar_url ? `http://127.0.0.1:8000${user.avatar_url}` : "");

  const handleToggle = (id) => {
    setToggles(prev => ({ ...prev, [id]: !prev[id] }));
    toast.success("Settings updated successfully!");
  };

  const handleItemClick = (item) => {
    if (item.type === "toggle") {
      handleToggle(item.id);
    } else if (item.type === "modal") {
      setActiveModal(item.id);
    } else if (item.type === "link") {
      toast.success(`Opening ${item.label}...`);
    }
  };

  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully");
    navigate("/home");
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const saveProfile = async () => {
    setLoading(true);
    try {
      let avatar_url = user?.avatar_url || "";
      if (avatarFile) {
        const formData = new FormData();
        formData.append("image", avatarFile);
        const res = await API.post("/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        if (res.data.image_url) {
          avatar_url = res.data.image_url;
        }
      }

      await updateUser({ ...profileData, avatar_url });
      toast.success("Profile updated successfully!");
      setActiveModal(null);
    } catch (e) {
      toast.error("Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const savePayout = async () => {
    setLoading(true);
    try {
      await updateUser({ payout_upi: payoutUpi });
      toast.success("Payout details saved!");
      setActiveModal(null);
    } catch (e) {
      toast.error("Failed to update payout details");
    } finally {
      setLoading(false);
    }
  };

  // FIX: derive onSave from activeModal state so it's always fresh on every render
  const handleSave = () => {
    if (activeModal === "edit-profile") return saveProfile();
    if (activeModal === "payout-details") return savePayout();
    toast.success("Saved successfully");
    setActiveModal(null);
  };

  const renderModalContent = () => {
    if (activeModal === "edit-profile") {
      return {
        title: "Edit Profile",
        content: (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            <div className="flex flex-col items-center mb-4">
              <div className="w-20 h-20 rounded-full bg-gray-200 overflow-hidden mb-2 border-2 border-teal-500 flex items-center justify-center text-gray-400 text-2xl font-bold">
                {avatarPreview ? (
                  <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  user?.name?.[0]?.toUpperCase() || "U"
                )}
              </div>
              <label className="text-xs text-teal-500 font-semibold cursor-pointer hover:underline">
                Change Photo
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
              </label>
            </div>
            <div>
              <label className={`text-xs font-semibold ${dk ? "text-gray-400" : "text-gray-500"}`}>Full Name</label>
              <input type="text" value={profileData.name} onChange={e => setProfileData({ ...profileData, name: e.target.value })} className={`w-full mt-1 px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition ${dk ? "bg-gray-700 border-gray-600 text-white" : "border-gray-200"}`} />
            </div>
            <div>
              <label className={`text-xs font-semibold ${dk ? "text-gray-400" : "text-gray-500"}`}>Store Name (Alias)</label>
              <input type="text" placeholder="e.g. TechResell India" value={profileData.store_name} onChange={e => setProfileData({ ...profileData, store_name: e.target.value })} className={`w-full mt-1 px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition ${dk ? "bg-gray-700 border-gray-600 text-white" : "border-gray-200"}`} />
            </div>
            <div>
              <label className={`text-xs font-semibold ${dk ? "text-gray-400" : "text-gray-500"}`}>Location</label>
              <input type="text" placeholder="e.g. Bangalore, KA" value={profileData.location} onChange={e => setProfileData({ ...profileData, location: e.target.value })} className={`w-full mt-1 px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition ${dk ? "bg-gray-700 border-gray-600 text-white" : "border-gray-200"}`} />
            </div>
            <div>
              <label className={`text-xs font-semibold ${dk ? "text-gray-400" : "text-gray-500"}`}>Public Bio</label>
              <textarea rows="3" placeholder="Tell buyers about what you sell..." value={profileData.bio} onChange={e => setProfileData({ ...profileData, bio: e.target.value })} className={`w-full mt-1 px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition resize-none ${dk ? "bg-gray-700 border-gray-600 text-white" : "border-gray-200"}`} />
            </div>
          </div>
        ),
      };
    }

    if (activeModal === "payout-details") {
      return {
        title: "Payout Details",
        content: (
          <div className="space-y-4">
            <p className={`text-sm ${dk ? "text-gray-300" : "text-gray-600"}`}>Enter your UPI ID to receive payments when you sell an item.</p>
            <div>
              <label className={`text-xs font-semibold ${dk ? "text-gray-400" : "text-gray-500"}`}>UPI ID</label>
              <input type="text" placeholder="username@bank" value={payoutUpi} onChange={e => setPayoutUpi(e.target.value)} className={`w-full mt-1 px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition ${dk ? "bg-gray-700 border-gray-600 text-white" : "border-gray-200"}`} />
            </div>
          </div>
        ),
      };
    }

    if (activeModal === "change-password") {
      return {
        title: "Change Password",
        content: (
          <div className="space-y-4">
            <input type="password" placeholder="Current Password" className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition ${dk ? "bg-gray-700 border-gray-600 text-white" : "border-gray-200"}`} />
            <input type="password" placeholder="New Password" className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition ${dk ? "bg-gray-700 border-gray-600 text-white" : "border-gray-200"}`} />
            <input type="password" placeholder="Confirm New Password" className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition ${dk ? "bg-gray-700 border-gray-600 text-white" : "border-gray-200"}`} />
          </div>
        ),
      };
    }

    if (activeModal === "phone-verification") {
      return {
        title: "Phone Verification",
        content: (
          <div className="space-y-4">
            <p className={`text-sm ${dk ? "text-gray-300" : "text-gray-600"}`}>Verify your phone number to increase trust and visibility of your listings.</p>
            <div className="flex gap-2">
              <input type="text" placeholder="+91 9876543210" className={`flex-1 px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition ${dk ? "bg-gray-700 border-gray-600 text-white" : "border-gray-200"}`} />
              <button className="bg-teal-500 text-white px-4 rounded-xl text-sm font-semibold hover:bg-teal-400 transition whitespace-nowrap">Send OTP</button>
            </div>
          </div>
        ),
      };
    }

    if (activeModal === "email-prefs") {
      return {
        title: "Email Preferences",
        content: (
          <div className="space-y-3">
            {["Weekly Newsletter", "Order Updates", "Account Security Alerts"].map(pref => (
              <label key={pref} className={`flex items-center gap-3 text-sm cursor-pointer ${dk ? "text-gray-300" : "text-gray-700"}`}>
                <input type="checkbox" defaultChecked className="w-4 h-4 accent-teal-500 cursor-pointer" />
                {pref}
              </label>
            ))}
          </div>
        ),
      };
    }

    if (activeModal === "report") {
      return {
        title: "Report a Problem",
        content: (
          <div className="space-y-4">
            <textarea placeholder="Describe the issue you're facing..." rows={4} className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition resize-none ${dk ? "bg-gray-700 border-gray-600 text-white" : "border-gray-200"}`} />
          </div>
        ),
      };
    }

    return null;
  };

  const modalData = renderModalContent();

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${dk ? "bg-gray-900" : "bg-gray-50"}`}>
      <Navbar showBack />

      <AnimatePresence>
        {activeModal && modalData && (
          <motion.div
            className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center px-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setActiveModal(null)}
          >
            <motion.div
              className={`rounded-2xl p-6 w-full max-w-sm shadow-2xl ${dk ? "bg-gray-800 border border-gray-700" : "bg-white"}`}
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className={`text-lg font-bold mb-4 ${dk ? "text-white" : "text-gray-800"}`}>{modalData.title}</h3>
              {modalData.content}
              <div className="flex gap-3 mt-6 pt-2 border-t border-gray-100 dark:border-gray-700/50">
                <button
                  onClick={() => setActiveModal(null)}
                  disabled={loading}
                  className={`flex-1 py-3 rounded-xl border text-sm font-semibold transition disabled:opacity-50 ${dk ? "border-gray-600 text-gray-300 hover:bg-gray-700" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                >
                  Cancel
                </button>
                {/* FIX: onClick reads activeModal from state — always fresh, never stale */}
                <button
                  onClick={handleSave}
                  disabled={loading}
                  className="flex-1 bg-teal-500 hover:bg-teal-400 text-white py-3 rounded-xl text-sm font-semibold transition disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Save"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-2xl mx-auto px-6 pt-24 pb-16">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <h1 className={`text-2xl font-bold mb-8 ${dk ? "text-white" : "text-gray-900"}`}>Settings</h1>

          <div className="space-y-6">
            {settingsConfig.map((section) => (
              <div key={section.title} className={`rounded-2xl border shadow-sm overflow-hidden ${dk ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100"}`}>
                <div className={`px-5 py-3 border-b ${dk ? "border-gray-700" : "border-gray-100"}`}>
                  <p className="text-xs font-semibold text-gray-400 uppercase">{section.title}</p>
                </div>
                {section.items.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleItemClick(item)}
                    className={`flex items-center justify-between px-5 py-4 cursor-pointer transition border-b last:border-0 ${dk ? "border-gray-700 hover:bg-gray-750" : "border-gray-50 hover:bg-gray-50"}`}
                  >
                    <span className={`text-sm ${dk ? "text-gray-200" : "text-gray-700"}`}>{item.label}</span>

                    {item.type === "toggle" ? (
                      <div className={`w-10 h-6 rounded-full flex items-center px-1 transition-colors ${toggles[item.id] ? "bg-teal-500" : dk ? "bg-gray-600" : "bg-gray-300"}`}>
                        <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${toggles[item.id] ? "translate-x-4" : "translate-x-0"}`} />
                      </div>
                    ) : (
                      <span className="text-gray-400 text-sm">›</span>
                    )}
                  </div>
                ))}
              </div>
            ))}

            <button
              onClick={handleLogout}
              className={`w-full py-4 rounded-2xl border text-sm font-bold transition shadow-sm ${dk ? "border-red-900/50 text-red-400 bg-red-900/10 hover:bg-red-900/30" : "border-red-200 text-red-500 bg-white hover:bg-red-50"}`}
            >
              Log Out
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}