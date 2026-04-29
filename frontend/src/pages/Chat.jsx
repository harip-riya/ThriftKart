import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

const mockMessages = [
  { id: 1, from: "seller", text: "Hi! Yes, the MacBook is still available.", time: "10:02 AM" },
  { id: 2, from: "me", text: "Great! Is the price negotiable?", time: "10:04 AM" },
  { id: 3, from: "seller", text: "I can do ₹66,000 if you pick it up today.", time: "10:05 AM" },
];

export default function Chat() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [messages, setMessages] = useState(mockMessages);
  const [input, setInput] = useState("");

  useEffect(() => {
    if (!user) navigate("/login");
  }, [user]);

  const send = () => {
    if (!input.trim()) return;
    setMessages([...messages, { id: Date.now(), from: "me", text: input, time: "Now" }]);
    setInput("");
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans flex flex-col">
      <Navbar showBack />

      <div className="max-w-2xl mx-auto w-full px-6 pt-24 pb-6 flex flex-col flex-1">
        {/* Chat header */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center text-teal-600 font-bold">P</div>
          <div>
            <p className="font-semibold text-gray-800 text-sm">Priya S.</p>
            <p className="text-xs text-gray-400">MacBook Air M1 — ₹68,000</p>
          </div>
          <span className="ml-auto text-xs text-green-500 font-medium">● Online</span>
        </div>

        {/* Messages */}
        <div className="flex-1 bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3 overflow-y-auto mb-4 min-h-64">
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.from === "me" ? "justify-end" : "justify-start"}`}
            >
              <div className={`max-w-xs px-4 py-2 rounded-2xl text-sm ${
                msg.from === "me"
                  ? "bg-teal-500 text-white rounded-br-sm"
                  : "bg-gray-100 text-gray-700 rounded-bl-sm"
              }`}>
                <p>{msg.text}</p>
                <p className={`text-xs mt-1 ${msg.from === "me" ? "text-teal-100" : "text-gray-400"}`}>{msg.time}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Input */}
        <div className="flex gap-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Type a message..."
            className="flex-1 px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition"
          />
          <button
            onClick={send}
            className="bg-teal-500 hover:bg-teal-400 text-white px-5 py-3 rounded-xl font-semibold text-sm transition"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
