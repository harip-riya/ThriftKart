import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

const statusColors = {
  Placed: "bg-blue-50 text-blue-600 border-blue-100",
  Shipped: "bg-yellow-50 text-yellow-600 border-yellow-100",
  Delivered: "bg-green-50 text-green-600 border-green-100",
  Cancelled: "bg-red-50 text-red-500 border-red-100",
};

export default function Orders() {
  const navigate = useNavigate();
  const { orders } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <Navbar showBack />

      <div className="max-w-3xl mx-auto px-6 pt-24 pb-16">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">My Orders</h1>

        {orders.length === 0 ? (
          <motion.div className="text-center py-20 text-gray-400" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className="text-5xl mb-4">📦</p>
            <p className="text-lg font-medium text-gray-600 mb-2">No orders yet</p>
            <p className="text-sm mb-6">Your placed orders will appear here.</p>
            <button onClick={() => navigate("/home")} className="bg-teal-500 text-white px-6 py-3 rounded-xl font-semibold hover:bg-teal-400 transition">
              Browse Listings
            </button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {orders.map((order, i) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5"
              >
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="font-bold text-gray-800 text-sm">Order #{order.id}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{order.date} · {order.method.toUpperCase()}</p>
                  </div>
                  <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${statusColors[order.status] || statusColors.Placed}`}>
                    {order.status}
                  </span>
                </div>

                <div className="space-y-3 mb-4">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center text-2xl shrink-0">
                        {item.img}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-800">{item.title}</p>
                        <p className="text-xs text-gray-400">{item.condition} · {item.location}</p>
                      </div>
                      <p className="text-sm font-bold text-teal-600">₹{item.price.toLocaleString()}</p>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-gray-100 pt-3">
                  <p className="text-sm font-bold text-gray-900">Total: ₹{order.total.toLocaleString()}</p>
                  <button
                    onClick={() => navigate(`/product/${order.items[0]?.id}`)}
                    className="text-xs text-teal-600 hover:underline"
                  >
                    View Product →
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
