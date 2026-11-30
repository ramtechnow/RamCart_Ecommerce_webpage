import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Printer, X, Tag, Package, FileText } from "lucide-react";

export type PrintMode = "sticker" | "delivery_tag" | "return_note";

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: PrintMode;
  data: any;
}

const BUSINESS_GSTIN = "33AABC1234D1Z5";

export const PrintModal: React.FC<PrintModalProps> = ({ isOpen, onClose, mode, data }) => {
  const [withDiscount, setWithDiscount] = useState(true);
  const [qrDataUrl, setQrDataUrl] = useState("");

  useEffect(() => {
    if (!isOpen || mode !== "delivery_tag" || !data) return;
    const orderId = data.orderId || data._id || data.id || "RC-ORDER";
    QRCode.toDataURL(`RAMCART-ORDER:${orderId}`, { width: 120, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [isOpen, mode, data]);

  if (!isOpen || !data) return null;

  const handlePrint = () => {
    window.print();
  };

  const renderSticker = () => {
    const items = Array.isArray(data.items) ? data.items : [data];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between bg-bg-primary p-3 rounded-xl border border-border no-print">
          <span className="text-xs font-semibold text-text-secondary">Sticker Version:</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setWithDiscount(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                withDiscount ? "bg-black text-white dark:bg-white dark:text-black" : "bg-bg-secondary text-text-secondary border border-border"
              }`}
            >
              With Discount (MRP + Offer)
            </button>
            <button
              type="button"
              onClick={() => setWithDiscount(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                !withDiscount ? "bg-black text-white dark:bg-white dark:text-black" : "bg-bg-secondary text-text-secondary border border-border"
              }`}
            >
              Without Discount
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 print-area">
          {items.map((item: any, idx: number) => {
            const title = item.name || item.productName || "RamCart Apparel";
            const newPrice = Number(item.newPrice || item.new_price || item.price || item.sellingPrice || 0);
            const oldPrice = Number(item.oldPrice || item.old_price || (newPrice > 0 ? Math.round(newPrice * 1.25) : 0));
            const discountPct = oldPrice > newPrice ? Math.round(((oldPrice - newPrice) / oldPrice) * 100) : 0;
            const agency = item.vendor || data.agencyName || "RamCart Direct";

            return (
              <div
                key={idx}
                className="bg-white text-black border-2 border-black rounded-lg p-4 mx-auto w-full max-w-[300px] shadow-sm print:shadow-none print:break-inside-avoid"
                style={{ fontFamily: "monospace, sans-serif" }}
              >
                <div className="flex items-center justify-between border-b-2 border-black pb-1.5 mb-2">
                  <span className="font-black text-base tracking-tight">🔴 RamCart</span>
                  <span className="text-[10px] font-bold uppercase">Price Tag</span>
                </div>
                <p className="font-bold text-sm leading-snug mb-2 line-clamp-2">{title}</p>

                {withDiscount && oldPrice > newPrice ? (
                  <div className="bg-gray-100 p-2 rounded border border-gray-300 mb-2">
                    <div className="text-xs text-gray-600">
                      MRP: <span className="line-through font-semibold">₹{oldPrice.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex items-center justify-between mt-0.5">
                      <span className="text-lg font-black">OFFER: ₹{newPrice.toLocaleString("en-IN")}</span>
                      <span className="text-[11px] font-black bg-black text-white px-1.5 py-0.5 rounded">
                        {discountPct}% OFF
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-100 p-2 rounded border border-gray-300 mb-2">
                    <div className="text-lg font-black">Price: ₹{newPrice.toLocaleString("en-IN")}</div>
                  </div>
                )}

                <div className="text-[10px] text-gray-700 space-y-0.5 border-t border-dashed border-gray-400 pt-1.5">
                  <div>Incl. 5% GST • GSTIN: {BUSINESS_GSTIN}</div>
                  <div className="font-semibold truncate">Agency: {agency}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderDeliveryTag = () => {
    const orderId = data.orderId || data._id || data.id || "RC-ORDER";
    const addr = data.address || data.shippingAddress || {};
    const customerName = addr.fullName || data.customerName || "Customer";
    const fullAddr = [addr.addressLine, addr.city, addr.state, addr.postalCode].filter(Boolean).join(", ");
    const phone = addr.phone || data.phone || "";
    const items = Array.isArray(data.items) ? data.items : [];
    const total = Number(data.amount || data.totalAmount || 0);
    const isCod = data.paymentMethod === "COD" || data.payment === false;

    return (
      <div className="bg-white text-black border-2 border-black rounded-lg p-6 max-w-[520px] mx-auto print-area print:shadow-none">
        <div className="flex items-center justify-between border-b-2 border-black pb-3 mb-4">
          <div>
            <div className="text-xl font-black">🔴 RamCart</div>
            <div className="text-xs text-gray-600">GSTIN: {BUSINESS_GSTIN}</div>
          </div>
          <div className="text-right">
            <div className="text-xs font-bold uppercase text-gray-600">Delivery Tag</div>
            <div className="text-sm font-black">#{String(orderId).slice(-10).toUpperCase()}</div>
          </div>
        </div>

        <div className="flex justify-between gap-4 mb-4">
          <div className="flex-1 border border-gray-400 rounded p-3">
            <div className="text-[10px] font-bold uppercase text-gray-500 mb-1">SHIP TO:</div>
            <div className="font-bold text-sm">{customerName}</div>
            <div className="text-xs text-gray-800 mt-0.5">{fullAddr || "Address on file"}</div>
            {phone && <div className="text-xs font-bold mt-1">Ph: {phone}</div>}
          </div>
          {qrDataUrl && (
            <div className="flex flex-col items-center justify-center border border-gray-400 rounded p-2">
              <img src={qrDataUrl} alt="Order QR" className="w-20 h-20" />
              <span className="text-[9px] font-bold mt-1">SCAN ORDER</span>
            </div>
          )}
        </div>

        <div className="border-t border-b border-gray-400 py-2 mb-3">
          <div className="text-[10px] font-bold uppercase text-gray-500 mb-1">ITEMS ({items.length}):</div>
          <ul className="text-xs space-y-1">
            {items.map((it: any, i: number) => (
              <li key={i} className="flex justify-between">
                <span>
                  {it.quantity || it.qty || 1}× {it.name} {it.size ? `(${it.size})` : ""} {it.color ? `[${it.color}]` : ""}
                </span>
                <span className="font-semibold">₹{Number((it.price || 0) * (it.quantity || it.qty || 1)).toLocaleString("en-IN")}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between bg-gray-100 p-3 rounded border border-gray-400">
          <div>
            <div className="text-[10px] font-bold uppercase text-gray-600">PAYMENT MODE</div>
            <div className="text-sm font-black">
              {isCod ? `CASH ON DELIVERY (Collect ₹${total.toLocaleString("en-IN")})` : "UPI PAID ✅ (Prepaid)"}
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-black">₹{total.toLocaleString("en-IN")}</div>
            <div className="text-[10px] text-gray-600">Incl. 5% GST</div>
          </div>
        </div>
      </div>
    );
  };

  const renderReturnNote = () => {
    const items = Array.isArray(data.items) ? data.items : [];
    return (
      <div className="bg-white text-black border-2 border-black rounded-lg p-6 max-w-[680px] mx-auto print-area print:shadow-none">
        <div className="flex items-start justify-between border-b-2 border-black pb-3 mb-4">
          <div>
            <div className="text-xl font-black">🔴 RamCart — AGENCY RETURN NOTE</div>
            <div className="text-xs text-gray-600">GSTIN: {BUSINESS_GSTIN}</div>
          </div>
          <div className="text-right text-xs">
            <div className="font-black text-sm">{data.returnNumber}</div>
            <div>Date: {new Date(data.createdAt || Date.now()).toLocaleDateString("en-IN")}</div>
          </div>
        </div>

        <div className="bg-gray-100 p-3 rounded border border-gray-300 mb-4 text-xs">
          <div className="font-bold uppercase text-gray-600 mb-1">RETURN TO AGENCY:</div>
          <div className="font-bold text-sm">{data.agencyName}</div>
          <div>
            {data.agencyCity ? `${data.agencyCity} • ` : ""}
            {data.agencyPhone ? `Ph: ${data.agencyPhone}` : ""}
          </div>
        </div>

        <table className="w-full text-xs border-collapse border border-black mb-4">
          <thead>
            <tr className="bg-gray-200">
              <th className="border border-black p-2 text-left">Product</th>
              <th className="border border-black p-2 text-center">Qty</th>
              <th className="border border-black p-2 text-right">Purchase Rate</th>
              <th className="border border-black p-2 text-right">Total Value</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it: any, idx: number) => (
              <tr key={idx}>
                <td className="border border-black p-2">{it.productName}</td>
                <td className="border border-black p-2 text-center font-bold">{it.qty}</td>
                <td className="border border-black p-2 text-right">₹{Number(it.purchasePrice || 0).toLocaleString("en-IN")}</td>
                <td className="border border-black p-2 text-right font-bold">₹{Number(it.totalValue || 0).toLocaleString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-gray-100 font-black">
              <td colSpan={3} className="border border-black p-2 text-right">TOTAL RETURN VALUE:</td>
              <td className="border border-black p-2 text-right text-sm">₹{Number(data.totalValue || 0).toLocaleString("en-IN")}</td>
            </tr>
          </tfoot>
        </table>

        <div className="text-xs space-y-1 mb-8">
          <div><strong>Reason:</strong> {data.reason || "Slow moving / Season end"}</div>
          <div><strong>Authorised By:</strong> {data.authorisedBy || "Sales Manager"}</div>
        </div>

        <div className="flex justify-between pt-6 border-t border-dashed border-gray-400 text-xs">
          <div>Prepared By: {data.createdBy || "Purchase Entry"}</div>
          <div>Agency Receiver Signature: _____________________</div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .print-area, .print-area * { visibility: visible !important; }
          .print-area { position: absolute !important; left: 0 !important; top: 0 !important; width: 100% !important; }
          .no-print { display: none !important; }
        }
      `}</style>
      <div className="bg-bg-secondary border border-border rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-border no-print">
          <div className="flex items-center gap-2">
            {mode === "sticker" && <Tag className="w-5 h-5 text-text-primary" />}
            {mode === "delivery_tag" && <Package className="w-5 h-5 text-text-primary" />}
            {mode === "return_note" && <FileText className="w-5 h-5 text-text-primary" />}
            <h3 className="text-lg font-bold text-text-primary">
              {mode === "sticker" && "Print Price Sticker (Internal)"}
              {mode === "delivery_tag" && "Print Delivery Tag (Internal)"}
              {mode === "return_note" && "Print Agency Return Note"}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-bold flex items-center gap-1.5 hover:opacity-95"
            >
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-bg-primary text-text-secondary hover:text-text-primary"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {mode === "sticker" && renderSticker()}
        {mode === "delivery_tag" && renderDeliveryTag()}
        {mode === "return_note" && renderReturnNote()}
      </div>
    </div>
  );
};
