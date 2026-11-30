import React, { useEffect, useState } from "react";
import { PackagePlus, Truck, Plus, Trash2, Tag, Loader2 } from "lucide-react";
import { BACKEND_URL } from "../../config";
import { authFetch } from "../../Utils/tokenCache";
import { PrintModal } from "./PrintModal";

interface AdminStockInTabProps {
  products: any[];
  onRefreshProducts: () => void;
  showToast: (msg: string, type?: string) => void;
}

export const AdminStockInTab: React.FC<AdminStockInTabProps> = ({
  products,
  onRefreshProducts,
  showToast,
}) => {
  const [entries, setEntries] = useState<any[]>([]);
  const [agencies, setAgencies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [stickerData, setStickerData] = useState<any>(null);

  const [lrNumber, setLrNumber] = useState("");
  const [transportName, setTransportName] = useState("");
  const [packagesCount, setPackagesCount] = useState("1");
  const [agencyId, setAgencyId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [transportCost, setTransportCost] = useState("0");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<Array<{ productId: string; qty: string; purchasePrice: string; sellingPrice: string }>>([
    { productId: "", qty: "10", purchasePrice: "", sellingPrice: "" },
  ]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [entRes, agRes] = await Promise.all([
        authFetch(`${BACKEND_URL}/api/purchase/entries`),
        authFetch(`${BACKEND_URL}/api/agencies`),
      ]);
      const entData = await entRes.json();
      const agData = await agRes.json();
      if (entData.success) setEntries(entData.entries || []);
      if (agData.success) setAgencies(agData.agencies || []);
    } catch {
      showToast("Failed to load purchase history", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addItemRow = () => {
    setItems([...items, { productId: "", qty: "10", purchasePrice: "", sellingPrice: "" }]);
  };

  const removeItemRow = (idx: number) => {
    if (items.length === 1) return;
    setItems(items.filter((_, i) => i !== idx));
  };

  const updateItemRow = (idx: number, field: string, value: string) => {
    const next = [...items];
    next[idx] = { ...next[idx], [field]: value };
    if (field === "productId") {
      const p = products.find((pr) => String(pr.id) === value);
      if (p) {
        next[idx].sellingPrice = String(p.newPrice || p.new_price || "");
      }
    }
    setItems(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter((i) => i.productId && Number(i.qty) > 0);
    if (!lrNumber.trim() || validItems.length === 0) {
      showToast("LR Number and at least one product are required.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const selectedAgency = agencies.find((a) => a._id === agencyId);
      const res = await authFetch(`${BACKEND_URL}/api/purchase/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lrNumber,
          transportName,
          packagesCount: Number(packagesCount) || 1,
          agencyId: agencyId || null,
          agencyName: selectedAgency ? selectedAgency.name : "Direct Supplier",
          invoiceNumber,
          transportCost: Number(transportCost) || 0,
          notes,
          items: validItems.map((i) => ({
            productId: Number(i.productId),
            qty: Number(i.qty),
            purchasePrice: Number(i.purchasePrice) || 0,
            sellingPrice: Number(i.sellingPrice) || 0,
          })),
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      showToast(`Purchase Entry ${data.entry.entryNumber} saved & stock updated!`, "success");
      setLrNumber("");
      setTransportName("");
      setInvoiceNumber("");
      setTransportCost("0");
      setNotes("");
      setItems([{ productId: "", qty: "10", purchasePrice: "", sellingPrice: "" }]);
      onRefreshProducts();
      loadData();
    } catch (err: any) {
      showToast(err.message || "Failed to save purchase entry", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const openBatchStickers = (entry: any) => {
    const stickerItems = (entry.items || []).map((it: any) => {
      const prod = products.find((p) => Number(p.id) === Number(it.productId));
      return {
        name: it.productName,
        newPrice: it.sellingPrice || prod?.newPrice || 0,
        oldPrice: prod?.oldPrice || Math.round((it.sellingPrice || prod?.newPrice || 0) * 1.25),
        vendor: entry.agencyName,
      };
    });
    setStickerData({ agencyName: entry.agencyName, items: stickerItems });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary flex items-center gap-2">
          <PackagePlus className="w-5 h-5 text-accent-primary" /> LR Receipt &amp; Purchase Entry (Stock In)
        </h2>
        <p className="text-xs text-text-secondary mt-0.5">
          SS Retail workflow: Enter LR Receipt details + Agency Invoice items to automatically update inventory &amp; purchase price.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-bg-surface border border-border-subtle rounded-2xl p-5 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-text-secondary mb-1">LR Number *</label>
            <input
              required
              placeholder="e.g. LR-984512"
              value={lrNumber}
              onChange={(e) => setLrNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-text-secondary mb-1">Transport Company</label>
            <input
              placeholder="e.g. KPN / ARC Parcel"
              value={transportName}
              onChange={(e) => setTransportName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-text-secondary mb-1">No. of Packages</label>
            <input
              type="number"
              min="1"
              value={packagesCount}
              onChange={(e) => setPackagesCount(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-text-secondary mb-1">Agency / Supplier</label>
            <select
              value={agencyId}
              onChange={(e) => setAgencyId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
            >
              <option value="">-- Select Agency --</option>
              {agencies.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.name} {a.city ? `(${a.city})` : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-text-secondary mb-1">Agency Invoice No.</label>
            <input
              placeholder="e.g. INV-2026-44"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-text-secondary mb-1">Transport Cost (₹)</label>
            <input
              type="number"
              min="0"
              value={transportCost}
              onChange={(e) => setTransportCost(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-text-secondary">Items Received</span>
            <button
              type="button"
              onClick={addItemRow}
              className="text-xs font-bold text-accent-primary flex items-center gap-1 hover:underline"
            >
              <Plus className="w-3.5 h-3.5" /> Add Row
            </button>
          </div>
          {items.map((row, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-bg-primary p-2.5 rounded-xl border border-border-subtle">
              <select
                value={row.productId}
                onChange={(e) => updateItemRow(idx, "productId", e.target.value)}
                className="sm:col-span-5 px-2.5 py-2 rounded-lg bg-bg-surface border border-border-subtle text-xs text-text-primary"
              >
                <option value="">Select Product...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.id} — {p.name} (Stock: {p.stockCount})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="1"
                placeholder="Qty"
                value={row.qty}
                onChange={(e) => updateItemRow(idx, "qty", e.target.value)}
                className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-bg-surface border border-border-subtle text-xs text-text-primary"
              />
              <input
                type="number"
                min="0"
                placeholder="Purchase ₹"
                value={row.purchasePrice}
                onChange={(e) => updateItemRow(idx, "purchasePrice", e.target.value)}
                className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-bg-surface border border-border-subtle text-xs text-text-primary"
              />
              <input
                type="number"
                min="0"
                placeholder="Selling ₹"
                value={row.sellingPrice}
                onChange={(e) => updateItemRow(idx, "sellingPrice", e.target.value)}
                className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-bg-surface border border-border-subtle text-xs text-text-primary"
              />
              <button
                type="button"
                onClick={() => removeItemRow(idx)}
                className="sm:col-span-1 flex justify-center text-red-500 hover:bg-red-500/10 p-1.5 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl bg-accent-primary text-white text-xs font-bold flex items-center gap-2"
          >
            <Truck className="w-4 h-4" />
            {submitting ? "Updating Stock..." : "Confirm Purchase Entry & Add Stock"}
          </button>
        </div>
      </form>

      <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
        <h3 className="text-sm font-bold text-text-primary mb-3">Recent Purchase Entries</h3>
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-accent-primary" /></div>
        ) : entries.length === 0 ? (
          <p className="text-xs text-text-secondary">No purchase entries recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-border-subtle text-text-secondary">
                  <th className="py-2 pr-3">Entry #</th>
                  <th className="py-2 pr-3">LR #</th>
                  <th className="py-2 pr-3">Agency</th>
                  <th className="py-2 pr-3">Items</th>
                  <th className="py-2 pr-3">Total Cost</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2">Stickers</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((ent) => (
                  <tr key={ent._id} className="border-b border-border-subtle/50">
                    <td className="py-2.5 pr-3 font-bold text-text-primary">{ent.entryNumber}</td>
                    <td className="py-2.5 pr-3">{ent.lrNumber}</td>
                    <td className="py-2.5 pr-3">{ent.agencyName}</td>
                    <td className="py-2.5 pr-3">{ent.items?.length || 0} SKUs</td>
                    <td className="py-2.5 pr-3 font-semibold">₹{Number(ent.totalAmount || 0).toLocaleString("en-IN")}</td>
                    <td className="py-2.5 pr-3 text-text-secondary">{new Date(ent.createdAt).toLocaleDateString("en-IN")}</td>
                    <td className="py-2.5">
                      <button
                        type="button"
                        onClick={() => openBatchStickers(ent)}
                        className="px-2.5 py-1 rounded-lg bg-accent-primary/10 text-accent-primary font-bold flex items-center gap-1 hover:bg-accent-primary/20"
                      >
                        <Tag className="w-3 h-3" /> Print Stickers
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
        isOpen={Boolean(stickerData)}
        onClose={() => setStickerData(null)}
        mode="sticker"
        data={stickerData}
      />
    </div>
  );
};
