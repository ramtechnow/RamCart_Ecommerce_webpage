import React, { useEffect, useState } from "react";
import { TrendingUp, IndianRupee, Percent, AlertTriangle, Loader2 } from "lucide-react";
import { BACKEND_URL } from "../../config";
import { authFetch } from "../../Utils/tokenCache";

export const AdminProfitTab: React.FC = () => {
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authFetch(`${BACKEND_URL}/api/admin/profit-report`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) setReport(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent-primary" /></div>;
  }

  if (!report) {
    return <div className="text-sm text-text-secondary p-6">Unable to load profit report.</div>;
  }

  const s = report.summary;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-accent-primary" /> Profit, Margin &amp; 5% GST Report
        </h2>
        <p className="text-xs text-text-secondary mt-0.5">
          All selling prices include 5% GST. Profit is calculated using Purchase Price (COGS) &amp; Transport Cost.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-4">
          <div className="text-xs text-text-secondary font-semibold">Net Revenue (Incl. GST)</div>
          <div className="text-2xl font-black text-text-primary mt-1 flex items-center gap-1">
            <IndianRupee className="w-5 h-5" /> {Number(s.netRevenue || 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-text-secondary mt-1">From {s.totalOrders} active orders</div>
        </div>

        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-4">
          <div className="text-xs text-text-secondary font-semibold">Net Profit</div>
          <div className="text-2xl font-black text-green-600 mt-1 flex items-center gap-1">
            <IndianRupee className="w-5 h-5" /> {Number(s.netProfit || 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-text-secondary mt-1">After COGS &amp; ₹{Number(s.totalTransportCost || 0).toLocaleString("en-IN")} transport</div>
        </div>

        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-4">
          <div className="text-xs text-text-secondary font-semibold">Gross Margin</div>
          <div className="text-2xl font-black text-accent-primary mt-1 flex items-center gap-1">
            {s.marginPercent}% <Percent className="w-4 h-4" />
          </div>
          <div className="text-[11px] text-text-secondary mt-1">COGS: ₹{Number(s.totalCogs || 0).toLocaleString("en-IN")}</div>
        </div>

        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-4">
          <div className="text-xs text-text-secondary font-semibold">5% GST Breakdown</div>
          <div className="text-lg font-black text-text-primary mt-1">
            GST: ₹{Number(s.gstTaxAmount || 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-text-secondary mt-1">Taxable Base: ₹{Number(s.gstBaseAmount || 0).toLocaleString("en-IN")}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
          <h3 className="text-sm font-bold text-text-primary mb-3">Category-wise Performance</h3>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-border-subtle text-text-secondary">
                <th className="py-2">Category</th>
                <th className="py-2">Units</th>
                <th className="py-2">Revenue</th>
                <th className="py-2">Profit</th>
              </tr>
            </thead>
            <tbody>
              {(report.categories || []).map((c: any) => (
                <tr key={c.category} className="border-b border-border-subtle/50">
                  <td className="py-2 font-bold capitalize text-text-primary">{c.category}</td>
                  <td className="py-2">{c.units}</td>
                  <td className="py-2">₹{Number(c.revenue).toLocaleString("en-IN")}</td>
                  <td className="py-2 font-bold text-green-600">₹{Number(c.profit).toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
          <h3 className="text-sm font-bold text-text-primary mb-3 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-500" /> Slow Movers (Consider Agency Return)
          </h3>
          {(report.slowMovers || []).length === 0 ? (
            <p className="text-xs text-text-secondary">No slow-moving stock detected.</p>
          ) : (
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-border-subtle text-text-secondary">
                  <th className="py-2">Product</th>
                  <th className="py-2">Agency</th>
                  <th className="py-2">Stock</th>
                  <th className="py-2">Value</th>
                </tr>
              </thead>
              <tbody>
                {report.slowMovers.map((m: any) => (
                  <tr key={m.id} className="border-b border-border-subtle/50">
                    <td className="py-2 font-semibold text-text-primary">{m.name}</td>
                    <td className="py-2">{m.vendor}</td>
                    <td className="py-2 font-bold">{m.stockCount}</td>
                    <td className="py-2">₹{Number(m.stockValue).toLocaleString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
