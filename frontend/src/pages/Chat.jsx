import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";
import { MoreVertical, Ban, Flag, Trash2, X, ChevronDown, AlertTriangle, CheckCircle } from "lucide-react";

// ── Report reasons (must match backend VALID_REASONS) ─────────────────────────
const REPORT_REASONS = [
  "Spam or scam",
  "Harassment or abuse",
  "Fake listing",
  "Inappropriate content",
  "Other",
];

// ── Confirm Modal ──────────────────────────────────────────────────────────────
function ConfirmModal({ dk, title, description, confirmLabel, confirmStyle, onConfirm, onCancel, children }) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4"
        onClick={onCancel}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.93, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.93, y: 16 }}
          transition={{ type: "spring", stiffness: 400, damping: 28 }}
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-md rounded-2xl border shadow-2xl p-6 ${dk ? "bg-gray-900 border-gray-700" : "bg-white border-gray-100"
            }`}
        >
          <div className="flex items-start justify-between mb-4">
            <h3 className={`font-bold text-base ${dk ? "text-white" : "text-gray-900"}`}>{title}</h3>
            <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 transition p-1 -mr-1 -mt-1">
              <X size={18} />
            </button>
          </div>
          <p className={`text-sm mb-5 ${dk ? "text-gray-400" : "text-gray-500"}`}>{description}</p>
          {children}
          <div className="flex gap-3 mt-5">
            <button
              onClick={onCancel}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border transition ${dk
                  ? "border-gray-700 text-gray-400 hover:bg-gray-800"
                  : "border-gray-200 text-gray-500 hover:bg-gray-50"
                }`}
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition active:scale-95 ${confirmStyle}`}
            >
              {confirmLabel}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ── Toast ──────────────────────────────────────────────────────────────────────
function Toast({ dk, message, type = "success", onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, []);
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl shadow-xl text-sm font-semibold flex items-center gap-2 ${type === "success"
          ? "bg-teal-500 text-white"
          : type === "error"
            ? "bg-rose-500 text-white"
            : dk
              ? "bg-gray-800 text-gray-100 border border-gray-700"
              : "bg-white text-gray-800 border border-gray-100"
        }`}
    >
      {type === "success" ? <CheckCircle size={15} /> : <AlertTriangle size={15} />}
      {message}
    </motion.div>
  );
}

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

  // ── Block / Report / Clear state ──────────────────────────────────────────
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Block status
  const [blockedByMe, setBlockedByMe] = useState(false);
  const [blockedByThem, setBlockedByThem] = useState(false);

  // Modals
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [showUnblockModal, setShowUnblockModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);

  // Report form
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportContext, setReportContext] = useState("");

  // Toast
  const [toast, setToast] = useState(null); // { message, type }

  const showToast = (message, type = "success") => setToast({ message, type });

  // Close menu on outside click
  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // ── Auth guard ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) navigate("/login");
  }, [user]);

  // ── Load initial messages + block status ──────────────────────────────────
  useEffect(() => {
    if (!user || !otherParty || !productId) return;
    loadMessages();
    fetchBlockStatus();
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

  const fetchBlockStatus = async () => {
    try {
      const res = await API.get(`/block/check/${user.email}/${otherParty}`);
      setBlockedByMe(res.data.blocked_by_me);
      setBlockedByThem(res.data.blocked_by_them);
    } catch (err) {
      console.error("Block check failed:", err);
    }
  };

  // ── WebSocket (real-time) ─────────────────────────────────────────────────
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

        // Handle blocked_by notification (from notification WS or this WS)
        if (msg.type === "blocked_by" && msg.by === otherParty) {
          setBlockedByThem(true);
          return;
        }

        // Skip notification-only payloads (handled by Navbar WS)
        if (msg.type === "notification") return;

        setMessages((prev) => {
          if (confirmedIds.current.has(msg.id)) return prev;
          confirmedIds.current.add(msg.id);

          const optimisticMatch = prev.find(
            (m) => m.optimistic && m.text === msg.text && m.sender === msg.sender
          );
          if (optimisticMatch) {
            optimisticIds.current.delete(optimisticMatch.id);
            return prev.map((m) => (m.id === optimisticMatch.id ? msg : m));
          }

          return [...prev, msg];
        });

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

  // ── Auto-scroll ───────────────────────────────────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Send ──────────────────────────────────────────────────────────────────
  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || sending || blockedByThem) return;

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

      setMessages((prev) =>
        prev.map((m) => (m.id === optimisticId ? confirmed : m))
      );
    } catch (err) {
      console.error("Send failed:", err);
      // If blocked by receiver, update state accordingly
      if (err?.response?.status === 403) {
        setBlockedByThem(true);
        showToast("You can no longer send messages to this user.", "error");
      }
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      optimisticIds.current.delete(optimisticId);
      setInput(text);
    } finally {
      setSending(false);
    }
  }, [input, sending, user, receiver, productId, blockedByThem]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const formatTime = (ts) =>
    new Date(ts + "Z").toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  // ── Block action ──────────────────────────────────────────────────────────
  const handleBlock = async () => {
    setShowBlockModal(false);
    try {
      await API.post("/block", { blocker: user.email, blocked: otherParty });
      setBlockedByMe(true);
      showToast(`${otherParty} has been blocked.`);
    } catch {
      showToast("Failed to block user.", "error");
    }
  };

  const handleUnblock = async () => {
    setShowUnblockModal(false);
    try {
      await API.delete("/block", { data: { blocker: user.email, blocked: otherParty } });
      setBlockedByMe(false);
      showToast(`${otherParty} has been unblocked.`);
    } catch {
      showToast("Failed to unblock user.", "error");
    }
  };

  // ── Report action ─────────────────────────────────────────────────────────
  const handleReport = async () => {
    setShowReportModal(false);
    try {
      await API.post("/report-user", {
        reporter: user.email,
        reported: otherParty,
        reason: reportReason,
        product_id: productId,
        context: reportContext.trim() || null,
      });
      showToast("Report submitted. Our team will review it.");
      setReportContext("");
      setReportReason(REPORT_REASONS[0]);
    } catch {
      showToast("Failed to submit report.", "error");
    }
  };

  // ── Clear chat action ─────────────────────────────────────────────────────
  const handleClearChat = async () => {
    setShowClearModal(false);
    try {
      await API.delete("/messages/clear", {
        data: { requester: user.email, other_party: otherParty, product_id: productId },
      });
      setMessages([]);
      confirmedIds.current.clear();
      showToast("Chat cleared on your end.");
    } catch {
      showToast("Failed to clear chat.", "error");
    }
  };

  // ── Shared classes ────────────────────────────────────────────────────────
  const cardCls = `rounded-2xl border shadow-sm ${dk ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100"}`;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className={`min-h-screen font-sans flex flex-col transition-colors duration-300 ${dk ? "bg-gray-900" : "bg-gray-50"}`}>
      <Navbar showBack />

      <div className="max-w-2xl mx-auto w-full px-6 pt-24 pb-6 flex flex-col flex-1">

        {/* Chat header */}
        <div className={`${cardCls} p-4 flex items-center gap-3 mb-4`}>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${dk ? "bg-teal-900/50 text-teal-400" : "bg-teal-100 text-teal-600"}`}>
            {otherParty?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className={`font-semibold text-sm truncate ${dk ? "text-white" : "text-gray-800"}`}>
              {otherParty}
              {blockedByMe && (
                <span className="ml-2 text-[10px] font-bold bg-rose-100 text-rose-600 px-2 py-0.5 rounded-full uppercase tracking-wide">Blocked</span>
              )}
            </p>
            <p className="text-xs text-gray-400 truncate">{productId}</p>
          </div>

          {/* Connection status */}
          <span className="text-xs font-medium flex items-center gap-1 mr-1">
            <span className={`inline-block w-2 h-2 rounded-full ${connected ? "bg-green-500" : "bg-yellow-400"}`} />
            <span className={connected ? "text-green-500" : "text-yellow-400"}>
              {connected ? "Online" : "Connecting…"}
            </span>
          </span>

          {/* ⋮ Menu */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className={`p-2 rounded-xl transition ${dk ? "hover:bg-gray-700 text-gray-400" : "hover:bg-gray-100 text-gray-500"}`}
            >
              <MoreVertical size={18} />
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: -6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: -6 }}
                  transition={{ duration: 0.12 }}
                  className={`absolute right-0 top-10 z-30 min-w-[180px] rounded-2xl border shadow-xl overflow-hidden ${dk ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100"
                    }`}
                >
                  {/* Block / Unblock */}
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      blockedByMe ? setShowUnblockModal(true) : setShowBlockModal(true);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition ${dk
                        ? "text-rose-400 hover:bg-rose-900/20"
                        : "text-rose-600 hover:bg-rose-50"
                      }`}
                  >
                    <Ban size={15} />
                    {blockedByMe ? "Unblock User" : "Block User"}
                  </button>

                  {/* Divider */}
                  <div className={`mx-3 h-px ${dk ? "bg-gray-700" : "bg-gray-100"}`} />

                  {/* Report */}
                  <button
                    onClick={() => { setMenuOpen(false); setShowReportModal(true); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition ${dk
                        ? "text-orange-400 hover:bg-orange-900/20"
                        : "text-orange-600 hover:bg-orange-50"
                      }`}
                  >
                    <Flag size={15} />
                    Report User
                  </button>

                  {/* Divider */}
                  <div className={`mx-3 h-px ${dk ? "bg-gray-700" : "bg-gray-100"}`} />

                  {/* Clear Chat */}
                  <button
                    onClick={() => { setMenuOpen(false); setShowClearModal(true); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition ${dk
                        ? "text-gray-400 hover:bg-gray-700"
                        : "text-gray-600 hover:bg-gray-50"
                      }`}
                  >
                    <Trash2 size={15} />
                    Clear Chat
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Blocked-by-them banner */}
        <AnimatePresence>
          {blockedByThem && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-4 px-4 py-3 rounded-2xl bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-sm font-medium flex items-center gap-2"
            >
              <Ban size={15} className="flex-shrink-0" />
              You can no longer send messages to this user.
            </motion.div>
          )}
        </AnimatePresence>

        {/* Messages */}
        <div className={`${cardCls} flex-1 p-4 space-y-3 overflow-y-auto mb-4 min-h-64`}>
          <AnimatePresence initial={false}>
            {messages.length === 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center h-full py-16 text-center"
              >
                <p className={`text-sm ${dk ? "text-gray-500" : "text-gray-400"}`}>No messages yet. Say hello! 👋</p>
              </motion.div>
            )}
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className={`flex ${msg.sender === user.email ? "justify-end" : "justify-start"}`}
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
                  <p className={`text-xs mt-1 ${msg.sender === user.email ? "text-teal-100" : "text-gray-400"}`}>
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
            placeholder={blockedByThem ? "Messaging unavailable" : blockedByMe ? "You've blocked this user" : "Type a message…"}
            disabled={sending || blockedByThem || blockedByMe}
            className={`flex-1 px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition disabled:opacity-50 disabled:cursor-not-allowed ${dk
                ? "bg-gray-800 border-gray-700 text-white placeholder-gray-500"
                : "bg-white border-gray-200 text-gray-800 placeholder-gray-400"
              }`}
          />
          <button
            onClick={send}
            disabled={!input.trim() || sending || blockedByThem || blockedByMe}
            className="bg-teal-500 hover:bg-teal-400 disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-3 rounded-xl font-semibold text-sm transition"
          >
            {sending ? "…" : "Send"}
          </button>
        </div>
      </div>

      {/* ── Block Confirm Modal ─────────────────────────────────────────────── */}
      {showBlockModal && (
        <ConfirmModal
          dk={dk}
          title="Block this user?"
          description={`${otherParty} won't be able to send you messages. You can unblock them anytime from this chat.`}
          confirmLabel="Block"
          confirmStyle="bg-rose-600 hover:bg-rose-700"
          onConfirm={handleBlock}
          onCancel={() => setShowBlockModal(false)}
        />
      )}

      {/* ── Unblock Confirm Modal ───────────────────────────────────────────── */}
      {showUnblockModal && (
        <ConfirmModal
          dk={dk}
          title="Unblock this user?"
          description={`${otherParty} will be able to send you messages again.`}
          confirmLabel="Unblock"
          confirmStyle="bg-teal-500 hover:bg-teal-400"
          onConfirm={handleUnblock}
          onCancel={() => setShowUnblockModal(false)}
        />
      )}

      {/* ── Report Modal ────────────────────────────────────────────────────── */}
      {showReportModal && (
        <ConfirmModal
          dk={dk}
          title="Report this user"
          description="Help us understand what's going on. Our team will review your report."
          confirmLabel="Submit Report"
          confirmStyle="bg-orange-500 hover:bg-orange-600"
          onConfirm={handleReport}
          onCancel={() => setShowReportModal(false)}
        >
          {/* Reason selector */}
          <div className="mb-3">
            <label className={`block text-xs font-semibold mb-1.5 ${dk ? "text-gray-300" : "text-gray-600"}`}>
              Reason
            </label>
            <div className="relative">
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className={`w-full appearance-none px-4 py-2.5 rounded-xl border text-sm pr-9 focus:outline-none focus:ring-2 focus:ring-orange-400 transition ${dk
                    ? "bg-gray-800 border-gray-700 text-white"
                    : "bg-gray-50 border-gray-200 text-gray-800"
                  }`}
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
          </div>
          {/* Optional context */}
          <div>
            <label className={`block text-xs font-semibold mb-1.5 ${dk ? "text-gray-300" : "text-gray-600"}`}>
              Additional details <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <textarea
              rows={3}
              value={reportContext}
              onChange={(e) => setReportContext(e.target.value)}
              placeholder="Describe the issue briefly…"
              className={`w-full px-4 py-2.5 rounded-xl border text-sm resize-none focus:outline-none focus:ring-2 focus:ring-orange-400 transition ${dk
                  ? "bg-gray-800 border-gray-700 text-white placeholder-gray-500"
                  : "bg-gray-50 border-gray-200 text-gray-800 placeholder-gray-400"
                }`}
            />
          </div>
        </ConfirmModal>
      )}

      {/* ── Clear Chat Modal ─────────────────────────────────────────────────── */}
      {showClearModal && (
        <ConfirmModal
          dk={dk}
          title="Clear this chat?"
          description="All messages will be removed from your view. The other person's chat history won't be affected."
          confirmLabel="Clear Chat"
          confirmStyle="bg-gray-600 hover:bg-gray-700"
          onConfirm={handleClearChat}
          onCancel={() => setShowClearModal(false)}
        />
      )}

      {/* ── Toast ─────────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {toast && (
          <Toast dk={dk} message={toast.message} type={toast.type} onDone={() => setToast(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}