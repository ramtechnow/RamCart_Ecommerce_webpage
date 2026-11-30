import React, { useEffect, useState } from "react";
import { RotateCcw, Printer, Loader2, CheckCircle2 } from "lucide-react";
import { BACKEND_URL } from "../../config";
import { authFetch } from "../../Utils/tokenCache";
import { PrintModal } from "./PrintModal";

interface AdminAgencyReturnTabProps {
  onRefreshProducts: () => void;
  showToast: (msg: string, type?: string) => void;
}

export const AdminAgencyReturnTab: React.FC<AdminAgencyReturnTabProps> = ({
  onRefreshProducts,
  showToast,
}) => {
  const [agencies, setAgencies] = useState<any[]>([]);
  const [selectedAgencyId, setSelectedAgencyId] = useState("");
  const [unsoldProducts, setUnsoldProducts] = useState<any[]>([]);
  const [returnQtyMap, setReturnQtyMap] = useState<Record<number, string>>({});
  const [reason, setReason] = useState("Slow moving / Season end");
  const [returnsHistory, setReturnsHistory] = useState<any[]>([]);
  const [loadingStock, setLoadingStock] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [printNoteData, setPrintNoteData] = useState<any>(null);

  const loadInitial = async () => {
    try {
      const [agRes, retRes] = await Promise.all([
        authFetch(`${BACKEND_URL}/api/agencies`),
        authFetch(`${BACKEND_URL}/api/agency-returns`),
      ]);
      const agData = await agRes.json();
      const retData = await retRes.json();
      if (agData.success) setAgencies(agData.agencies || []);
      if (retData.success) setReturnsHistory(retData.returns || []);
    } catch {
      showToast("Failed to load agency return data", "error");
    }
  };

  useEffect(() => {
    loadInitial();
  }, []);

  const handleSelectAgency = async (agId: string) => {
    setSelectedAgencyId(agId);
    setReturnQtyMap({});
    if (!agId) {
      setUnsoldProducts([]);
      return;
    }
    setLoadingStock(true);
    try {
      const res = await authFetch(`${BACKEND_URL}/api/agency-returns/stock/${agId}`);
      const data = await res.json();
      if (data.success) {
        setUnsoldProducts(data.products || []);
      }
    } catch {
      showToast("Failed to load unsold stock for agency", "error");
    } finally {
      setLoadingStock(false);
    }
  };

  const handleConfirmReturn = async () => {
    const items = unsoldProducts
      .map((p) => ({
        productId: p.id,
        qty: Number(returnQtyMap[p.id] || 0),
        purchasePrice: p.purchase_price || p.new_price || 0,
      }))
      .filter((i) => i.qty > 0);

    if (!selectedAgencyId || items.length === 0) {
      showToast("Enter return quantity for at least one product.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await authFetch(`${BACKEND_URL}/api/agency-returns/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agencyId: selectedAgencyId, items, reason }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      showToast(`Return Note ${data.agencyReturn.returnNumber} generated & stock deducted!`, "success");
      setPrintNoteData(data.agencyReturn);
      onRefreshProducts();
      handleSelectAgency(selectedAgencyId);
      loadInitial();
    } catch (err: any) {
      showToast(err.message || "Failed to process agency return", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary flex items-center gap-2">
          <RotateCcw className="w-5 h-5 text-accent-primary" /> Agency Stock Return (Internal)
        </h2>
        <p className="text-xs text-text-secondary mt-0.5">
          Select an agency to view unsold stock, deduct return quantities, and print an official Return Note bill.
        </p>
      </div>

      <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-text-secondary mb-1">Select Agency</label>
            <select
              value={selectedAgencyId}
              onChange={(e) => handleSelectAgency(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
            >
              <option value="">-- Choose Agency --</option>
              {agencies.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.name} {a.city ? `(${a.city})` : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-text-secondary mb-1">Return Reason</label>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
            />
          </div>
        </div>

        {loadingStock ? (
          <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-accent-primary" /></div>
        ) : selectedAgencyId && unsoldProducts.length === 0 ? (
          <p className="text-xs text-text-secondary py-4">No unsold stock found linked to this agency.</p>
        ) : unsoldProducts.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-border-subtle text-text-secondary">
                    <th className="py-2 pr-3">Product</th>
                    <th className="py-2 pr-3">Available Stock</th>
                    <th className="py-2 pr-3">Purchase Rate</th>
                    <th className="py-2">Return Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {unsoldProducts.map((p) => (
                    <tr key={p.id} className="border-b border-border-subtle/50">
                      <td className="py-2.5 pr-3 font-semibold text-text-primary">{p.name}</td>
                      <td className="py-2.5 pr-3 font-bold">{p.stockCount} pcs</td>
                      <td className="py-2.5 pr-3">₹{Number(p.purchase_price || p.new_price || 0).toLocaleString("en-IN")}</td>
                      <td className="py-2.5">
                        <input
                          type="number"
                          min="0"
                          max={p.stockCount}
                          placeholder="0"
                          value={returnQtyMap[p.id] || ""}
                          onChange={(e) => setReturnQtyMap({ ...returnQtyMap, [p.id]: e.target.value })}
                          className="w-24 px-2.5 py-1.5 rounded-lg bg-bg-primary border border-border-subtle text-xs text-text-primary"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmReturn}
                className="px-5 py-2.5 rounded-xl bg-accent-primary text-white text-xs font-bold flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting ? "Processing..." : "Confirm Return & Generate Print Bill"}
              </button>
            </div>
          </>
        )}
      </div>

      <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
        <h3 className="text-sm font-bold text-text-primary mb-3">Agency Return History</h3>
        {returnsHistory.length === 0 ? (
          <p className="text-xs text-text-secondary">No agency returns recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-border-subtle text-text-secondary">
                  <th className="py-2 pr-3">Return #</th>
                  <th className="py-2 pr-3">Agency</th>
                  <th className="py-2 pr-3">Value</th>
                  <th className="py-2 pr-3">Reason</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2">Print</th>
                </tr>
              </thead>
              <tbody>
                {returnsHistory.map((r) => (
                  <tr key={r._id} className="border-b border-border-subtle/50">
                    <td className="py-2.5 pr-3 font-bold text-text-primary">{r.returnNumber}</td>
                    <td className="py-2.5 pr-3">{r.agencyName}</td>
                    <td className="py-2.5 pr-3 font-bold">₹{Number(r.totalValue || 0).toLocaleString("en-IN")}</td>
                    <td className="py-2.5 pr-3">{r.reason}</td>
                    <td className="py-2.5 pr-3 text-text-secondary">{new Date(r.createdAt).toLocaleDateString("en-IN")}</td>
                    <td className="py-2.5">
                      <button
                        type="button"
                        onClick={() => setPrintNoteData(r)}
                        className="px-2.5 py-1 rounded-lg bg-accent-primary/10 text-accent-primary font-bold flex items-center gap-1"
                      >
                        <Printer className="w-3 h-3" /> Print Note
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PrintModal
        isOpen={Boolean(printNoteData)}
        onClose={() => setPrintNoteData(null)}
        mode="return_note"
        data={printNoteData}
      />
    </div>
  );
};
