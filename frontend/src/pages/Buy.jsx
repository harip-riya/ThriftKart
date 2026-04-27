import { useEffect, useState } from "react";
import API from "../api/api";

function Buy() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    API.get("/products")
      .then(res => setProducts(res.data))
      .catch(() => console.log("Error fetching"));
  }, []);

  return (
    <div className="min-h-screen bg-[#f8faf9] p-6">

      {/* HEADER */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">
          🛍️ Browse Products
        </h2>
      </div>

      {/* GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">

        {products.map((item) => (
          <div
            key={item._id}
            className="bg-white rounded-2xl shadow-md p-4 hover:shadow-xl transition"
          >

            {/* IMAGE */}
            <img
              src={item.image || "https://via.placeholder.com/200"}
              alt={item.title}
              className="w-full h-48 object-cover rounded-lg mb-3"
            />

            {/* TITLE */}
            <h3 className="text-lg font-semibold text-gray-800">
              {item.title}
            </h3>

            {/* PRICE */}
            <p className="text-green-600 font-bold mt-1">
              ₹{item.price}
            </p>

            {/* CONDITION */}
            <p className="text-sm text-gray-500">
              Condition: {item.condition}
            </p>

            {/* BUTTON */}
            <button className="mt-3 w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition">
              View Details
            </button>

          </div>
        ))}

      </div>

    </div>
  );
}

export default Buy;