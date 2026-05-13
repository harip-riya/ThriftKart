import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";

export default function Inbox() {
    const navigate = useNavigate();
    const { user, darkMode } = useAuth();
    const [conversations, setConversations] = useState([]);
    const [loading, setLoading] = useState(true);
    const dk = darkMode;

    useEffect(() => {
        if (!user) { navigate("/login"); return; }
        fetchConversations();
        const interval = setInterval(fetchConversations, 5000);
        return () => clearInterval(interval);
    }, [user]);

    const fetchConversations = async () => {
        try {
            const res = await API.get(`/conversations/${user.email}`);
            setConversations(res.data);
        } catch (err) {
            console.log(err);
        } finally {
            setLoading(false);
        }
    };

    const openChat = (conv) => {
        navigate(`/chat?seller=${conv.seller}&buyer=${conv.buyer}&product=${conv.product_id}`);
    };

    return (
        <div className={`min-h-screen font-sans ${dk ? "bg-gray-900" : "bg-gray-50"}`}>
            <Navbar showBack />

            <div className="max-w-2xl mx-auto px-6 pt-24 pb-10">
                <h1 className={`text-2xl font-bold mb-6 ${dk ? "text-white" : "text-gray-800"}`}>
                    💬 Messages
                </h1>

                {loading ? (
                    <div className="space-y-4">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className={`rounded-2xl p-4 flex gap-4 animate-pulse ${dk ? "bg-gray-800" : "bg-white"}`}>
                                <div className={`w-12 h-12 rounded-full ${dk ? "bg-gray-700" : "bg-gray-200"}`} />
                                <div className="flex-1 space-y-2 py-1">
                                    <div className={`h-4 rounded w-1/3 ${dk ? "bg-gray-700" : "bg-gray-200"}`} />
                                    <div className={`h-3 rounded w-2/3 ${dk ? "bg-gray-700" : "bg-gray-200"}`} />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : conversations.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`text-center py-24 rounded-3xl border ${dk ? "bg-gray-800 border-gray-700 text-gray-400" : "bg-white border-gray-100 text-gray-400"}`}
                    >
                        <p className="text-5xl mb-4">📭</p>
                        <p className={`text-lg font-bold mb-1 ${dk ? "text-white" : "text-gray-700"}`}>No messages yet</p>
                        <p className="text-sm">When buyers contact you, their messages will appear here.</p>
                    </motion.div>
                ) : (
                    <div className="space-y-3">
                        {conversations.map((conv, i) => {
                            const otherParty = user.email === conv.seller ? conv.buyer : conv.seller;
                            return (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, y: 16 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    onClick={() => openChat(conv)}
                                    className={`flex items-center gap-4 p-4 rounded-2xl border cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md ${dk
                                            ? "bg-gray-800 border-gray-700 hover:border-teal-500/50"
                                            : "bg-white border-gray-100 hover:border-teal-200 hover:shadow-teal-50"
                                        }`}
                                >
                                    {/* Avatar */}
                                    <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center text-teal-600 font-bold text-lg shrink-0">
                                        {otherParty?.[0]?.toUpperCase()}
                                    </div>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between mb-0.5">
                                            <p className={`font-semibold text-sm truncate ${dk ? "text-white" : "text-gray-800"}`}>
                                                {otherParty}
                                            </p>
                                            <span className="text-xs text-gray-400 shrink-0 ml-2">
                                                {conv.last_message_time
                                                    ? new Date(conv.last_message_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                                                    : ""}
                                            </span>
                                        </div>
                                        <p className={`text-xs truncate ${dk ? "text-gray-400" : "text-gray-500"}`}>
                                            📦 {conv.product_id}
                                        </p>
                                        <p className={`text-sm truncate mt-0.5 ${dk ? "text-gray-300" : "text-gray-600"}`}>
                                            {conv.last_message || "No messages yet"}
                                        </p>
                                    </div>

                                    {/* Unread badge */}
                                    {conv.unread_count > 0 && (
                                        <div className="w-5 h-5 rounded-full bg-teal-500 flex items-center justify-center shrink-0">
                                            <span className="text-white text-[10px] font-bold">{conv.unread_count}</span>
                                        </div>
                                    )}
                                </motion.div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}