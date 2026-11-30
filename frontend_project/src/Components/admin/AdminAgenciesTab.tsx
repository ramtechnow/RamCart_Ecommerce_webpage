import React, { useEffect, useState } from "react";
import { Building2, Plus, Mail, Trash2, Phone, MapPin, Loader2, Send } from "lucide-react";
import { BACKEND_URL } from "../../config";
import { authFetch } from "../../Utils/tokenCache";

interface AdminAgenciesTabProps {
  userRole: string;
  showToast: (msg: string, type?: string) => void;
}

export const AdminAgenciesTab: React.FC<AdminAgenciesTabProps> = ({ userRole, showToast }) => {
  const [agencies, setAgencies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: "",
    city: "",
    state: "",
    phone: "",
    email: "",
    categories: "",
    gstNumber: "",
    bankDetails: "",
  });

  // Reorder Email Modal
  const [emailAgency, setEmailAgency] = useState<any>(null);
  const [emailSubject, setEmailSubject] = useState("Stock Reorder Request - RamCart");
  const [emailBody, setEmailBody] = useState("Dear Team,\n\nPlease dispatch our next stock batch at the earliest.\n\nThank you,\nRamCart");
  const [sendingEmail, setSendingEmail] = useState(false);

  const canDelete = userRole === "admin";
  const canEmail = userRole === "admin" || userRole === "sales_manager";

  const loadAgencies = async () => {
    setLoading(true);
    try {
      const res = await authFetch(`${BACKEND_URL}/api/agencies`);
      const data = await res.json();
      if (data.success) setAgencies(data.agencies || []);
    } catch {
      showToast("Failed to load agencies", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAgencies();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      const res = await authFetch(`${BACKEND_URL}/api/agencies/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      showToast("Agency added successfully", "success");
      setForm({ name: "", city: "", state: "", phone: "", email: "", categories: "", gstNumber: "", bankDetails: "" });
      setShowAdd(false);
      loadAgencies();
    } catch (err: any) {
      showToast(err.message || "Failed to add agency", "error");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this agency?")) return;
    try {
      const res = await authFetch(`${BACKEND_URL}/api/agencies/delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("Agency deleted", "success");
        loadAgencies();
      }
    } catch {
      showToast("Failed to delete agency", "error");
    }
  };

  const handleSendReorderEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailAgency) return;
    setSendingEmail(true);
    try {
      const res = await authFetch(`${BACKEND_URL}/api/agencies/send-reorder-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agencyId: emailAgency._id,
          subject: emailSubject,
          message: emailBody,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      showToast(data.message || "Reorder email sent!", "success");
      setEmailAgency(null);
    } catch (err: any) {
      showToast(err.message || "Failed to send email", "error");
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Building2 className="w-5 h-5 text-accent-primary" /> Agency Master (Internal Suppliers)
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Agencies do not log in. Purchase Entry &amp; Sales Manager manage all supplier records here.
          </p>
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="px-4 py-2 rounded-xl bg-accent-primary text-white text-xs font-bold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Add New Agency
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleCreate} className="bg-bg-surface border border-border-subtle rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            required
            placeholder="Agency Name (e.g. Ravi Silk House)"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
          />
          <input
            placeholder="City (e.g. Surat, Kanchipuram)"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
          />
          <input
            placeholder="State (e.g. Gujarat, Tamil Nadu)"
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
            className="px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
          />
          <input
            placeholder="Phone Number"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
          />
          <input
            type="email"
            placeholder="Agency Email (for Reorder)"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
          />
          <input
            placeholder="Categories (comma-separated: Sarees, Shirts)"
            value={form.categories}
            onChange={(e) => setForm({ ...form, categories: e.target.value })}
            className="px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
          />
          <input
            placeholder="GST Number (optional)"
            value={form.gstNumber}
            onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
            className="px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
          />
          <input
            placeholder="Bank / UPI Details (optional)"
            value={form.bankDetails}
            onChange={(e) => setForm({ ...form, bankDetails: e.target.value })}
            className="px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary md:col-span-2"
          />
          <div className="md:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-xl border border-border-subtle text-xs font-semibold text-text-secondary">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-accent-primary text-white text-xs font-bold">
              Save Agency
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent-primary" /></div>
      ) : agencies.length === 0 ? (
        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-8 text-center text-sm text-text-secondary">
          No agencies added yet. Click "Add New Agency" to enroll your Surat / Kanchipuram / Tirupur suppliers.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {agencies.map((ag) => (
            <div key={ag._id} className="bg-bg-surface border border-border-subtle rounded-2xl p-4 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-start justify-between">
                  <h3 className="font-bold text-text-primary text-base">{ag.name}</h3>
                  {canDelete && (
                    <button onClick={() => handleDelete(ag._id)} className="text-red-500 hover:bg-red-500/10 p-1.5 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="text-xs text-text-secondary flex items-center gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5" /> {[ag.city, ag.state].filter(Boolean).join(", ") || "Location not set"}
                </div>
                {ag.phone && (
                  <div className="text-xs text-text-secondary flex items-center gap-1 mt-1">
                    <Phone className="w-3.5 h-3.5" /> {ag.phone}
                  </div>
                )}
                {ag.email && (
                  <div className="text-xs text-text-secondary flex items-center gap-1 mt-1">
                    <Mail className="w-3.5 h-3.5" /> {ag.email}
                  </div>
                )}
                {ag.categories?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {ag.categories.map((c: string, i: number) => (
                      <span key={i} className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent-primary/10 text-accent-primary">
                        {c}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {canEmail && ag.email && (
                <button
                  onClick={() => {
                    setEmailAgency(ag);
                    setEmailSubject(`Stock Reorder Request — RamCart (${ag.name})`);
                  }}
                  className="w-full py-2 rounded-xl border border-accent-primary/40 text-accent-primary text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-accent-primary/10"
                >
                  <Send className="w-3.5 h-3.5" /> Draft Reorder Email
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {emailAgency && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form onSubmit={handleSendReorderEmail} className="bg-bg-surface border border-border-subtle rounded-2xl p-6 w-full max-w-lg space-y-4">
            <h3 className="text-lg font-bold text-text-primary">Send Reorder Email to {emailAgency.name}</h3>
            <p className="text-xs text-text-secondary">To: {emailAgency.email} (CC: Super Admin)</p>
            <input
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
              required
            />
            <textarea
              rows={5}
              value={emailBody}
              onChange={(e) => setEmailBody(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
              required
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEmailAgency(null)} className="px-4 py-2 rounded-xl border border-border-subtle text-xs font-semibold text-text-secondary">
                Cancel
              </button>
              <button type="submit" disabled={sendingEmail} className="px-4 py-2 rounded-xl bg-accent-primary text-white text-xs font-bold">
                {sendingEmail ? "Sending..." : "Send Email"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
