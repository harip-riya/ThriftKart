import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { useAuth } from "./context/AuthContext";

import Splash from "./pages/Splash";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Home from "./pages/Home";
import Admin from "./pages/Admin";
import Sell from "./pages/Sell";
import ProductDetail from "./pages/ProductDetail";
import Profile from "./pages/Profile";
import Chat from "./pages/Chat";
import Inbox from "./pages/Inbox";
import Settings from "./pages/Settings";
import Help from "./pages/Help";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Payment from "./pages/Payment";
import Wishlist from "./pages/Wishlist";
import Orders from "./pages/Orders";
import MyListings from "./pages/MyListings";
import Offers from "./pages/Offers";
import Notifications from "./pages/Notifications";

// Admin Module
import AdminLogin from "./admin/AdminLogin";
import AdminDashboard from "./admin/AdminDashboard";
import AdminUsers from "./admin/AdminUsers";
import AdminProducts from "./admin/AdminProducts";
import AdminReports from "./admin/AdminReports";

function App() {
  const { darkMode } = useAuth();
  return (
    <div className={`min-h-screen font-sans transition-colors duration-500 ${darkMode ? "bg-mesh bg-gray-950 text-white" : "bg-mesh-light bg-gray-50 text-gray-900"}`}>
      <Toaster
        position="top-center"
        reverseOrder={false}
        toastOptions={{
          className: 'font-sans text-sm font-medium',
          duration: 3000,
          style: {
            background: '#333',
            color: '#fff',
            borderRadius: '12px',
          },
          success: {
            style: {
              background: '#059669', // Emerald 600
            },
          },
          error: {
            style: {
              background: '#e11d48', // Rose 600
            },
          },
        }}
      />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Splash />} />
          <Route path="/home" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/sell" element={<Sell />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/inbox" element={<Inbox />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/help" element={<Help />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/payment" element={<Payment />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/my-listings" element={<MyListings />} />
          <Route path="/offers" element={<Offers />} />
          <Route path="/notifications" element={<Notifications />} />

          {/* Admin Routes */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/products" element={<AdminProducts />} />
          <Route path="/admin/reports" element={<AdminReports />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;