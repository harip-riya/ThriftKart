import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";

export default function Chat() {
  const navigate = useNavigate();
  const { user, darkMode } = useAuth();
  const dk = darkMode;

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(false);

  const [searchParams] = useSearchParams();
  const seller = searchParams.get("seller");
  const buyer = searchParams.get("buyer");
  const productId = searchParams.get("product");

  const otherParty = user?.email === seller ? buyer : seller;
  const receiver = otherParty;

  const wsRef = useRef(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Track optimistic IDs so we can replace them (not duplicate) when WS fires
  const optimisticIds = useRef(new Set());
  // Track confirmed server IDs so WS echoes don't re-add them
  const confirmedIds = useRef(new Set());

  // ── Auth guard ────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) navigate("/login");
  }, [user]);

  // ── Load initial messages ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!user || !otherParty || !productId) return;
    loadMessages();
  }, [user, otherParty, productId]);

  const loadMessages = async () => {
    try {
      const res = await API.get(`/messages/${user.email}/${otherParty}/${productId}`);
      const msgs = res.data;
      msgs.forEach((m) => confirmedIds.current.add(m.id));
      setMessages(msgs);
      await API.put(`/messages/read/${user.email}`);
    } catch (err) {
      console.error("Failed to load messages:", err);
    }
  };

  // ── WebSocket (real-time) ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!user || !otherParty || !productId) return;

    const apiBase = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
    const wsBase = apiBase.replace(/^http/, "ws");
    const wsUrl = `${wsBase}/ws/chat/${user.email}/${otherParty}/${productId}`;

    let reconnectTimer = null;
    let cancelled = false;

    const connect = () => {
      if (cancelled) return;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!cancelled) setConnected(true);
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);

        // Skip notification-only payloads (handled by Navbar WS)
        if (msg.type === "notification") return;

        setMessages((prev) => {
          // Already confirmed by REST response — skip duplicate
          if (confirmedIds.current.has(msg.id)) return prev;

          confirmedIds.current.add(msg.id);

          // Replace matching optimistic bubble if exists
          const optimisticMatch = prev.find(
            (m) => m.optimistic && m.text === msg.text && m.sender === msg.sender
          );
          if (optimisticMatch) {
            optimisticIds.current.delete(optimisticMatch.id);
            return prev.map((m) => (m.id === optimisticMatch.id ? msg : m));
          }

          return [...prev, msg];
        });

        // Mark as read if we're the receiver
        if (msg.receiver === user.email) {
          API.put(`/messages/read/${user.email}`).catch(() => { });
        }
      };

      ws.onclose = () => {
        if (cancelled) return;
        setConnected(false);
        reconnectTimer = setTimeout(connect, 2000);
      };

      ws.onerror = () => ws.close();
    };

    connect();

    return () => {
      cancelled = true;
      clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [user, otherParty, productId]);

  // ── Auto-scroll ───────────────────────────────────────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Send ──────────────────────────────────────────────────────────────────────
  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || sending) return;

    const optimisticId = `optimistic-${Date.now()}`;
    optimisticIds.current.add(optimisticId);

    const optimistic = {
      id: optimisticId,
      sender: user.email,
      receiver,
      product_id: productId,
      text,
      created_at: new Date().toISOString(),
      optimistic: true,
    };

    // Clear input immediately — before any await
    setInput("");
    setMessages((prev) => [...prev, optimistic]);
    setSending(true);
    inputRef.current?.focus();

    try {
      const res = await API.post("/messages", {
        sender: user.email,
        receiver,
        product_id: productId,
        text,
      });

      const confirmed = res.data;
      confirmedIds.current.add(confirmed.id);
      optimisticIds.current.delete(optimisticId);

      // Replace optimistic with confirmed server message
      setMessages((prev) =>
        prev.map((m) => (m.id === optimisticId ? confirmed : m))
      );
    } catch (err) {
      console.error("Send failed:", err);
      // Roll back — restore input and remove bubble
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      optimisticIds.current.delete(optimisticId);
      setInput(text);
    } finally {
      setSending(false);
    }
  }, [input, sending, user, receiver, productId]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const formatTime = (ts) =>
    new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div
      className={`min-h-screen font-sans flex flex-col transition-colors duration-300 ${dk ? "bg-gray-900" : "bg-gray-50"
        }`}
    >
      <Navbar showBack />

      <div className="max-w-2xl mx-auto w-full px-6 pt-24 pb-6 flex flex-col flex-1">

        {/* Chat header */}
        <div
          className={`rounded-2xl border shadow-sm p-4 flex items-center gap-3 mb-4 ${dk ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100"
            }`}
        >
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${dk ? "bg-teal-900/50 text-teal-400" : "bg-teal-100 text-teal-600"
              }`}
          >
            {otherParty?.[0]?.toUpperCase()}
          </div>
          <div>
            <p
              className={`font-semibold text-sm ${dk ? "text-white" : "text-gray-800"
                }`}
            >
              {otherParty}
            </p>
            <p className="text-xs text-gray-400">{productId}</p>
          </div>
          <span className="ml-auto text-xs font-medium flex items-center gap-1">
            <span
              className={`inline-block w-2 h-2 rounded-full ${connected ? "bg-green-500" : "bg-yellow-400"
                }`}
            />
            <span className={connected ? "text-green-500" : "text-yellow-400"}>
              {connected ? "Online" : "Connecting…"}
            </span>
          </span>
        </div>

        {/* Messages */}
        <div
          className={`flex-1 rounded-2xl border shadow-sm p-4 space-y-3 overflow-y-auto mb-4 min-h-64 ${dk ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100"
            }`}
        >
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className={`flex ${msg.sender === user.email ? "justify-end" : "justify-start"
                  }`}
              >
                <div
                  className={`max-w-xs px-4 py-2 rounded-2xl text-sm transition-opacity ${msg.optimistic ? "opacity-60" : "opacity-100"
                    } ${msg.sender === user.email
                      ? "bg-teal-500 text-white rounded-br-sm"
                      : dk
                        ? "bg-gray-700 text-gray-200 rounded-bl-sm"
                        : "bg-gray-100 text-gray-700 rounded-bl-sm"
                    }`}
                >
                  <p>{msg.text}</p>
                  <p
                    className={`text-xs mt-1 ${msg.sender === user.email
                        ? "text-teal-100"
                        : "text-gray-400"
                      }`}
                  >
                    {msg.optimistic ? "Sending…" : formatTime(msg.created_at)}
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="flex gap-3">
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message…"
            disabled={sending}
            className={`flex-1 px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition disabled:opacity-50 ${dk
                ? "bg-gray-800 border-gray-700 text-white placeholder-gray-500"
                : "bg-white border-gray-200 text-gray-800 placeholder-gray-400"
              }`}
          />
          <button
            onClick={send}
            disabled={!input.trim() || sending}
            className="bg-teal-500 hover:bg-teal-400 disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-3 rounded-xl font-semibold text-sm transition"
          >
            {sending ? "…" : "Send"}
          </button>
        </div>
      </div>
    </div>
  );
}
