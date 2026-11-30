import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Lock, User, ShieldCheck, ArrowRight, Eye, EyeOff } from "lucide-react";
import { BACKEND_URL } from "../config";
import { setMemoryToken } from "../Utils/tokenCache";
import { useAppDispatch } from "../store/hooks";
import { setUser } from "../store/slices/authSlice";
import { addToast } from "../store/slices/toastSlice";

const StaffLogin: React.FC = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Please enter both username and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/staff/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim().toLowerCase(), password }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || "Invalid credentials.");
        setLoading(false);
        return;
      }

      if (data.token) {
        setMemoryToken(data.token);
      }

      dispatch(setUser(data.user));
      dispatch(addToast({ message: `Welcome back, ${data.user.name}!`, type: "success" }));
      navigate("/admin", { replace: true });
    } catch (err) {
      console.error("Staff login error:", err);
      setError("Unable to reach server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-bg-primary">
      <div className="w-full max-w-md bg-bg-secondary border border-border rounded-2xl shadow-xl p-8">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-bg-tertiary text-text-primary flex items-center justify-center mb-4">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-text-primary">RamCart Staff Portal</h1>
          <p className="text-sm text-text-secondary mt-1">
            Internal access for Super Admin, Sales Manager, Purchase Entry, HR &amp; Reception
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1.5">
              Staff Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. purchase_ravi"
                autoComplete="username"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-bg-primary border border-border text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-black/30 dark:focus:ring-white/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your staff password"
                autoComplete="current-password"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-bg-primary border border-border text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-black/30 dark:focus:ring-white/30"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-black text-white dark:bg-white dark:text-black font-semibold text-sm hover:opacity-95 transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In to Staff Console"}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-border text-center">
          <p className="text-xs text-text-secondary">
            Are you a customer?{" "}
            <Link to="/login" className="text-text-primary font-semibold hover:underline">
              Customer Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default StaffLogin;
