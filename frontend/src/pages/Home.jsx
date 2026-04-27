import { useNavigate } from "react-router-dom";

function Home() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8faf9]">

      {/* LOGO */}
      <img src="/thriftkart.png" className="h-16 mb-4" />

      <h1 className="text-3xl font-bold text-gray-800 mb-2">
        Welcome to ThriftKart
      </h1>

      <p className="text-gray-500 mb-8">
        Buy or sell pre-loved items easily
      </p>

      {/* CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* BUY CARD */}
        <div
          onClick={() => navigate("/buy")}
          className="cursor-pointer bg-white p-8 rounded-2xl shadow-md hover:shadow-xl transition text-center"
        >
          <h2 className="text-xl font-semibold text-green-600 mb-2">
            🛍️ Buy
          </h2>
          <p className="text-gray-500">
            Explore items available for purchase
          </p>
        </div>

        {/* SELL CARD */}
        <div
          onClick={() => navigate("/sell")}
          className="cursor-pointer bg-white p-8 rounded-2xl shadow-md hover:shadow-xl transition text-center"
        >
          <h2 className="text-xl font-semibold text-green-600 mb-2">
            💰 Sell
          </h2>
          <p className="text-gray-500">
            List your items and earn money
          </p>
        </div>

      </div>
    </div>
  );
}

export default Home;