import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

const faqs = [
  { q: "How do I list a product?", a: "Click the '+ Sell' button in the navbar, fill in your product details, upload photos, and hit Post Listing." },
  { q: "Is ThriftKart free to use?", a: "Yes! Listing and browsing on ThriftKart is completely free. We don't charge any commission." },
  { q: "How do I contact a seller?", a: "Open any product listing and click the 'Contact Seller' button to start a chat." },
  { q: "How do I save items?", a: "Click the heart icon (♡) on any product card to save it to your wishlist." },
  { q: "What electronics can I sell?", a: "Phones, laptops, tablets, cameras, audio devices, gaming gear, accessories, TVs — anything electronic!" },
  { q: "How do I verify my phone number?", a: "Go to Profile → Edit Profile and tap on Phone Verification to receive an OTP." },
];

export default function Help() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(null);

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
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Help & Support</h1>
          <p className="text-gray-500 text-sm mb-8">Find answers to common questions below.</p>

          {/* FAQs */}
          <div className="space-y-3 mb-10">
            {faqs.map((faq, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <button
                  onClick={() => setOpen(open === i ? null : i)}
                  className="w-full flex items-center justify-between px-5 py-4 text-left"
                >
                  <span className="text-sm font-medium text-gray-800">{faq.q}</span>
                  <span className="text-gray-400 text-lg">{open === i ? "−" : "+"}</span>
                </button>
                {open === i && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="px-5 pb-4 text-sm text-gray-500 border-t border-gray-50"
                  >
                    <p className="pt-3">{faq.a}</p>
                  </motion.div>
                )}
              </div>
            ))}
          </div>

          {/* Contact */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 text-center">
            <p className="text-2xl mb-2">📬</p>
            <h3 className="font-semibold text-gray-800 mb-1">Still need help?</h3>
            <p className="text-sm text-gray-400 mb-4">Our support team is here for you.</p>
            <a
              href="mailto:support@thriftkart.in"
              className="inline-block bg-teal-500 hover:bg-teal-400 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition"
            >
              Email Support
            </a>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
