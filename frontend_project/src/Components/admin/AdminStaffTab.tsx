import React, { useEffect, useState } from "react";
import { Users, UserPlus, Calendar, Wallet, KeyRound, Trash2, Loader2, Shield } from "lucide-react";
import { BACKEND_URL } from "../../config";
import { authFetch } from "../../Utils/tokenCache";

interface AdminStaffTabProps {
  userRole: string;
  showToast: (msg: string, type?: string) => void;
}

const ROLE_LABELS: Record<string, string> = {
  admin: "Super Admin",
  sales_manager: "Sales Manager",
  purchase_entry: "Purchase Entry",
  hr: "HR",
  reception: "Reception",
};

export const AdminStaffTab: React.FC<AdminStaffTabProps> = ({ userRole, showToast }) => {
  const [subTab, setSubTab] = useState<"accounts" | "attendance" | "payroll">("accounts");
  const [staffList, setStaffList] = useState<any[]>([]);
  const [payroll, setPayroll] = useState<any[]>([]);
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedMonth, setSelectedMonth] = useState(todayStr.slice(0, 7));

  const [form, setForm] = useState({
    name: "",
    username: "",
    password: "",
    role: "purchase_entry",
    phone: "",
    email: "",
    salary: "15000",
  });

  const isSuperAdmin = userRole === "admin";

  const loadAll = async () => {
    setLoading(true);
    try {
      const [staffRes, attRes] = await Promise.all([
        authFetch(`${BACKEND_URL}/api/staff/list`),
        authFetch(`${BACKEND_URL}/api/staff/attendance?month=${selectedMonth}`),
      ]);
      const staffData = await staffRes.json();
      const attData = await attRes.json();
      if (staffData.success) setStaffList(staffData.staff || []);
      if (attData.success) {
        setPayroll(attData.payroll || []);
        setRecords(attData.records || []);
      }
    } catch {
      showToast("Failed to load staff data", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [selectedMonth]);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authFetch(`${BACKEND_URL}/api/staff/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      showToast(`Staff created: ${data.staff.staffId} (${data.staff.username})`, "success");
      setForm({ name: "", username: "", password: "", role: "purchase_entry", phone: "", email: "", salary: "15000" });
      setShowCreate(false);
      loadAll();
    } catch (err: any) {
      showToast(err.message || "Failed to create staff", "error");
    }
  };

  const handleToggleActive = async (st: any) => {
    try {
      const res = await authFetch(`${BACKEND_URL}/api/staff/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: st._id, isActive: !st.isActive }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`${st.name} is now ${!st.isActive ? "Active" : "Inactive"}`, "success");
        loadAll();
      }
    } catch {
      showToast("Failed to update status", "error");
    }
  };

  const handleResetPassword = async (st: any) => {
    const newPass = window.prompt(`Enter new temporary password for ${st.name} (min 6 chars):`);
    if (!newPass || newPass.length < 6) return;
    try {
      const res = await authFetch(`${BACKEND_URL}/api/staff/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: st._id, resetPassword: newPass }),
      });
      const data = await res.json();
      if (data.success) showToast("Password reset successfully", "success");
    } catch {
      showToast("Failed to reset password", "error");
    }
  };

  const handleDeleteStaff = async (st: any) => {
    if (!window.confirm(`Delete staff account ${st.name} (${st.staffId})?`)) return;
    try {
      const res = await authFetch(`${BACKEND_URL}/api/staff/delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: st._id }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("Staff account deleted", "success");
        loadAll();
      }
    } catch {
      showToast("Failed to delete staff", "error");
    }
  };

  const handleMarkAttendance = async (staffObjectId: string, status: string) => {
    try {
      const res = await authFetch(`${BACKEND_URL}/api/staff/attendance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffObjectId, date: selectedDate, status }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Marked ${status.replace("_", " ")} for ${selectedDate}`, "success");
        loadAll();
      }
    } catch {
      showToast("Failed to mark attendance", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Users className="w-5 h-5 text-accent-primary" /> Staff, Attendance &amp; Payroll (HR)
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Create role-based employee logins (/staff-login), track daily attendance, and auto-calculate monthly payroll.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setSubTab("accounts")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
              subTab === "accounts" ? "bg-accent-primary text-white" : "bg-bg-surface text-text-secondary border border-border-subtle"
            }`}
          >
            <Shield className="w-3.5 h-3.5" /> Accounts
          </button>
          <button
            onClick={() => setSubTab("attendance")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
              subTab === "attendance" ? "bg-accent-primary text-white" : "bg-bg-surface text-text-secondary border border-border-subtle"
            }`}
          >
            <Calendar className="w-3.5 h-3.5" /> Attendance
          </button>
          <button
            onClick={() => setSubTab("payroll")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
              subTab === "payroll" ? "bg-accent-primary text-white" : "bg-bg-surface text-text-secondary border border-border-subtle"
            }`}
          >
            <Wallet className="w-3.5 h-3.5" /> Payroll
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent-primary" /></div>
      ) : subTab === "accounts" ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowCreate(!showCreate)}
              className="px-4 py-2 rounded-xl bg-accent-primary text-white text-xs font-bold flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" /> Create Staff Login
            </button>
          </div>

          {showCreate && (
            <form onSubmit={handleCreateStaff} className="bg-bg-surface border border-border-subtle rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                required
                placeholder="Full Name (e.g. Ravi Kumar)"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
              />
              <input
                required
                placeholder="Username (e.g. purchase_ravi)"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
              />
              <input
                required
                type="password"
                placeholder="Initial Password (min 6 chars)"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
              />
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
              >
                {isSuperAdmin && <option value="admin">Super Admin</option>}
                <option value="sales_manager">Sales Manager</option>
                <option value="purchase_entry">Purchase Entry</option>
                <option value="hr">HR</option>
                <option value="reception">Reception</option>
              </select>
              <input
                placeholder="Phone (optional)"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
              />
              <input
                type="number"
                placeholder="Monthly Salary (₹)"
                value={form.salary}
                onChange={(e) => setForm({ ...form, salary: e.target.value })}
                className="px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-sm text-text-primary"
              />
              <div className="md:col-span-3 flex justify-end gap-2">
                <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-xl border border-border-subtle text-xs font-semibold text-text-secondary">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-accent-primary text-white text-xs font-bold">
                  Create Account
                </button>
              </div>
            </form>
          )}

          <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-border-subtle text-text-secondary">
                  <th className="py-2 pr-3">Staff ID</th>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Username</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Salary</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {staffList.map((st) => (
                  <tr key={st._id} className="border-b border-border-subtle/50">
                    <td className="py-2.5 pr-3 font-bold text-accent-primary">{st.staffId}</td>
                    <td className="py-2.5 pr-3 font-semibold text-text-primary">{st.name}</td>
                    <td className="py-2.5 pr-3 font-mono">{st.username}</td>
                    <td className="py-2.5 pr-3">
                      <span className="px-2 py-0.5 rounded-full bg-accent-primary/10 text-accent-primary font-bold">
                        {ROLE_LABELS[st.role] || st.role}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3">₹{Number(st.salary || 0).toLocaleString("en-IN")}</td>
                    <td className="py-2.5 pr-3">
                      <button
                        onClick={() => handleToggleActive(st)}
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          st.isActive ? "bg-green-500/15 text-green-600" : "bg-red-500/15 text-red-500"
                        }`}
                      >
                        {st.isActive ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="py-2.5 flex items-center gap-2">
                      <button onClick={() => handleResetPassword(st)} title="Reset Password" className="p-1.5 rounded-lg bg-bg-primary text-text-secondary hover:text-text-primary">
                        <KeyRound className="w-3.5 h-3.5" />
                      </button>
                      {isSuperAdmin && (
                        <button onClick={() => handleDeleteStaff(st)} title="Delete" className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {staffList.length === 0 && (
              <p className="text-xs text-text-secondary text-center py-6">No staff accounts created yet.</p>
            )}
          </div>
        </div>
      ) : subTab === "attendance" ? (
        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-text-primary">Daily Attendance</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-bg-primary border border-border-subtle text-xs text-text-primary"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-border-subtle text-text-secondary">
                  <th className="py-2 pr-3">Staff</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Status on {selectedDate}</th>
                  <th className="py-2">Mark</th>
                </tr>
              </thead>
              <tbody>
                {staffList.filter((s) => s.isActive).map((st) => {
                  const rec = records.find((r) => String(r.staffId) === String(st._id) && r.date === selectedDate);
                  return (
                    <tr key={st._id} className="border-b border-border-subtle/50">
                      <td className="py-2.5 pr-3 font-semibold text-text-primary">
                        {st.name} <span className="text-text-secondary">({st.staffId})</span>
                      </td>
                      <td className="py-2.5 pr-3">{ROLE_LABELS[st.role] || st.role}</td>
                      <td className="py-2.5 pr-3 font-bold uppercase">{rec ? rec.status.replace("_", " ") : "Not Marked"}</td>
                      <td className="py-2.5 flex flex-wrap gap-1.5">
                        {["present", "half_day", "absent", "leave"].map((statusKey) => (
                          <button
                            key={statusKey}
                            onClick={() => handleMarkAttendance(st._id, statusKey)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize border ${
                              rec?.status === statusKey
                                ? "bg-accent-primary text-white border-accent-primary"
                                : "bg-bg-primary text-text-secondary border-border-subtle"
                            }`}
                          >
                            {statusKey.replace("_", " ")}
                          </button>
                        ))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-text-primary">Monthly Payroll Calculator</span>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-bg-primary border border-border-subtle text-xs text-text-primary"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-border-subtle text-text-secondary">
                  <th className="py-2 pr-3">Staff</th>
                  <th className="py-2 pr-3">Base Salary</th>
                  <th className="py-2 pr-3">Present</th>
                  <th className="py-2 pr-3">Half Day</th>
                  <th className="py-2 pr-3">Absent/Leave</th>
                  <th className="py-2">Payable Salary</th>
                </tr>
              </thead>
              <tbody>
                {payroll.map((p) => (
                  <tr key={p.staffObjectId} className="border-b border-border-subtle/50">
                    <td className="py-2.5 pr-3 font-semibold text-text-primary">
                      {p.name} <span className="text-text-secondary">({p.staffId})</span>
                    </td>
                    <td className="py-2.5 pr-3">₹{Number(p.baseSalary).toLocaleString("en-IN")}</td>
                    <td className="py-2.5 pr-3 text-green-600 font-bold">{p.present}d</td>
                    <td className="py-2.5 pr-3">{p.halfDay}d</td>
                    <td className="py-2.5 pr-3 text-red-500">{p.absent + p.leave}d</td>
                    <td className="py-2.5 font-black text-accent-primary">₹{Number(p.earnedSalary).toLocaleString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
