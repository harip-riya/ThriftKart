import { useState } from "react";
import API from "../api/api";

function Sell() {
  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    condition: "",
    category: "",
    image: ""
  });

  const handleSubmit = async () => {
    try {
      const productData = {
        ...form,
        price: Number(form.price),   // convert to number
        seller_id: "demo_user",      // temporary (later from login)
        status: "available"
      };

      await API.post("/add-product", productData);

      alert("Product added successfully!");

    } catch (err) {
      console.log(err);
      alert("Error adding product");
    }
  };

  return (
    <div className="min-h-screen bg-[#f8faf9] flex justify-center items-center">

      <div className="bg-white p-8 rounded-2xl shadow-md w-full max-w-md">

        <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">
          Sell Your Gadget
        </h2>

        <div className="space-y-4">

          {/* TITLE */}
          <input
            placeholder="Gadget Name (e.g., iPhone 12)"
            className="w-full p-3 border rounded-lg"
            onChange={e => setForm({...form, title: e.target.value})}
          />

          {/* DESCRIPTION */}
          <textarea
            placeholder="Description"
            className="w-full p-3 border rounded-lg"
            onChange={e => setForm({...form, description: e.target.value})}
          />

          {/* PRICE */}
          <input
            type="number"
            placeholder="Price"
            className="w-full p-3 border rounded-lg"
            onChange={e => setForm({...form, price: e.target.value})}
          />

          {/* CONDITION */}
          <select
            className="w-full p-3 border rounded-lg"
            onChange={e => setForm({...form, condition: e.target.value})}
          >
            <option value="">Select Condition</option>
            <option value="New">New</option>
            <option value="Like-new">Like-new</option>
            <option value="Used">Used</option>
          </select>

          {/* CATEGORY */}
          <select
            className="w-full p-3 border rounded-lg"
            onChange={e => setForm({...form, category: e.target.value})}
          >
            <option value="">Select Category</option>
            <option value="Mobile">Mobile</option>
            <option value="Laptop">Laptop</option>
            <option value="Headphones">Headphones</option>
            <option value="Accessories">Accessories</option>
          </select>

          {/* IMAGE */}
          <input
            placeholder="Image URL"
            className="w-full p-3 border rounded-lg"
            onChange={e => setForm({...form, image: e.target.value})}
          />

          {/* SUBMIT */}
          <button
            onClick={handleSubmit}
            className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition"
          >
            Add Product
          </button>

        </div>

      </div>
    </div>
  );
}

export default Sell;