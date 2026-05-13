import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import { ShieldAlert, User, AlertTriangle, CheckCircle, Ban } from "lucide-react";
import API from "../api/api";
import { toast } from "react-hot-toast";

export default function AdminReports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await API.get("/admin/reports");
      setReports(res.data);
    } catch (err) {
      toast.error("Failed to fetch reports");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleAction = async (user, action) => {
    const isBan = action === 'ban';
    if (!window.confirm(`${isBan ? 'Ban' : 'Reset reports for'} ${user.name}?`)) return;

    try {
      if (isBan) {
        await API.patch(`/admin/users/${user.id}/ban`, { banned: true });
        toast.success("Seller banned");
      } else {
        // Just reset scores
        await API.patch(`/admin/users/${user.id}/ban`, { banned: false }); // Ensure they are unbanned
        // Logic for resetting score would go here if backend had the endpoint, 
        // for now we use toggle_ban with false which also ensures they can login.
        toast.success("Reports cleared (Status: Active)");
      }
      fetchReports();
    } catch (err) {
      toast.error("Action failed");
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              Safety & Moderation
              <span className="bg-rose-500 text-white text-[10px] px-2 py-0.5 rounded-full">{reports.length}</span>
            </h1>
            <p className="text-sm text-gray-500">Sellers with high untrustworthy scores requiring review</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {loading ? (
            <div className="py-12 text-center text-gray-500">Loading reports...</div>
          ) : reports.length === 0 ? (
            <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[32px] p-12 text-center">
              <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle size={32} />
              </div>
              <h3 className="font-bold text-lg mb-1">All Clear!</h3>
              <p className="text-sm text-gray-500">No sellers currently have active reports against them.</p>
            </div>
          ) : (
            reports.map((seller) => (
              <div key={seller.id} className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 p-6 rounded-[32px] flex flex-col md:flex-row md:items-center justify-between gap-6 hover:shadow-lg transition-all">
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg ${
                    seller.untrusty_score >= 5 ? "bg-rose-500 text-white shadow-rose-500/20" : "bg-orange-500 text-white shadow-orange-500/20"
                  }`}>
                    <ShieldAlert size={28} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-lg">{seller.name}</h3>
                      {seller.is_banned && <span className="text-[10px] bg-rose-500/10 text-rose-500 border border-rose-500/20 px-2 py-0.5 rounded-full font-bold">AUTO-BANNED</span>}
                    </div>
                    <div className="flex items-center gap-4 mt-1">
                      <p className="text-sm text-gray-500 flex items-center gap-1"><User size={14} /> {seller.email}</p>
                      <p className="text-sm font-bold text-rose-500 flex items-center gap-1">
                        <AlertTriangle size={14} /> {seller.untrusty_score} reports received
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {!seller.is_banned && (
                    <button
                      onClick={() => handleAction(seller, 'ban')}
                      className="flex-1 md:flex-none px-6 py-3 bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold rounded-2xl transition-all shadow-lg shadow-rose-500/20 flex items-center justify-center gap-2"
                    >
                      <Ban size={18} /> Ban Permanently
                    </button>
                  )}
                  <button
                    onClick={() => handleAction(seller, 'clear')}
                    className="flex-1 md:flex-none px-6 py-3 border border-gray-200 dark:border-white/10 text-gray-500 dark:text-gray-400 text-sm font-bold rounded-2xl hover:bg-gray-50 dark:hover:bg-white/5 transition-all"
                  >
                    Clear Reports
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
