import React, { useState, useRef, useContext, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import "../Styles/navbar.css";
import {
  ShoppingCart, Heart, LogOut, ChevronDown,
  Sun, Moon, X, Home, LayoutGrid, User, LogIn,
  Package, ShieldCheck, Menu, Mic, Search, Bell, PlusCircle
} from "lucide-react";
import { useCart } from "../features/checkout/hooks/useCart";
import { useAuth } from "../features/auth/hooks/useAuth";
import { ThemeContext } from "../Context/ThemeContext";
import { useWishlist } from "../features/catalog/hooks/useWishlist";
import { useAppDispatch } from "../store/hooks";
import { addToast } from "../store/slices/toastSlice";
import { fetchUnseenOrders, markOrderAsSeen } from "../features/checkout/services/orderService";

export const Navbar: React.FC = () => {
  const dispatch = useAppDispatch();
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { cartCount, clearCart } = useCart();
  const { user, logoutUser } = useAuth();
  const themeContext = useContext(ThemeContext);
  const { wishlist } = useWishlist();

  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const isDarkMode = themeContext?.isDarkMode || false;
  const toggleTheme = themeContext?.toggleTheme || (() => {});

  const [mobileSearchQuery, setMobileSearchQuery] = useState("");

  // Show mobile search only on Home and catalog-type pages
  const showMobileSearch = 
    location.pathname === "/" ||
    location.pathname.startsWith("/catalog") ||
    location.pathname.startsWith("/mens") ||
    location.pathname.startsWith("/womens") ||
    location.pathname.startsWith("/kids");

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mobileSearchQuery.trim()) {
      navigate(`/catalog?search=${encodeURIComponent(mobileSearchQuery.trim())}`);
    }
  };

  const handleVoiceSearch = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = "en-US";
      recognition.start();
      dispatch(addToast({ message: "Listening... Speak search query", type: "info" }));
      
      recognition.onresult = (event: any) => {
        const spokenText = event.results[0][0].transcript;
        setMobileSearchQuery(spokenText);
        navigate(`/catalog?search=${encodeURIComponent(spokenText.trim())}`);
      };
    } else {
      dispatch(addToast({ message: "Voice search is not supported in this browser.", type: "warning" }));
    }
  };

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Listen to mobile menu toggle event (from MobileBottomNav)
  useEffect(() => {
    const handleToggle = () => setMobileMenuOpen(prev => !prev);
    window.addEventListener("toggle-mobile-menu", handleToggle);
    return () => window.removeEventListener("toggle-mobile-menu", handleToggle);
  }, []);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [mobileMenuOpen]);

  // Close drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const [unseenOrders, setUnseenOrders] = useState<any[]>([]);
  const [showUserNotifications, setShowUserNotifications] = useState(false);

  // Unseen orders check & store in state for Bell drawer
  useEffect(() => {
    if (user) {
      const checkUnseenOrders = async () => {
        try {
          const unseen = await fetchUnseenOrders();
          if (Array.isArray(unseen)) {
            setUnseenOrders(unseen);
            for (const order of unseen) {
              if (order && order.id) {
                dispatch(addToast({
                  message: `Your order #RC-${order.id.substring(0, 8).toUpperCase()} is ${order.status}!`,
                  type: "info"
                }));
              }
            }
          }
        } catch (e) {
          console.warn("Unseen order status check failed:", e);
        }
      };
      checkUnseenOrders();
    } else {
      setUnseenOrders([]);
    }
  }, [user, dispatch]);

  const handleOpenUserNotifications = async () => {
    setShowUserNotifications(prev => !prev);
    if (unseenOrders.length > 0) {
      for (const order of unseenOrders) {
        if (order && order.id) {
          try {
            await markOrderAsSeen(order.id);
          } catch (err) {}
        }
      }
      setUnseenOrders([]);
    }
  };

  const handleLogout = async () => {
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
    await logoutUser();
    await clearCart();
    navigate("/");
  };

  const getUserInitial = () => {
    if (user?.name) return user.name.charAt(0).toUpperCase();
    if (user?.email) return user.email.charAt(0).toUpperCase();
    return "U";
  };

  const navLinks = [
    { to: "/",        label: "Home",      icon: <Home size={17} /> },
    { to: "/catalog", label: "Catalog",   icon: <LayoutGrid size={17} /> },
    { to: "/orders",  label: "Orders",    icon: <Package size={17} /> },
  ];

  return (
    <>
      <header className="global-header-wrapper">
        {/* ─── MAIN NAVBAR ─────────────────────────────────── */}
        <nav className="navbar" aria-label="Main Navigation">

          {/* Stylistic brand text logo */}
          <Link to="/" className="nav-logo-text" aria-label="RamCart Home" style={{ textDecoration: "none" }}>
            <span className="logo-ram">RAM</span>
            <span className="logo-cart">CART</span>
          </Link>

          {/* Desktop nav links */}
          <ul className="nav-menu">
            {navLinks.map(({ to, label }) => (
              <li key={to}>
                <Link to={to} className={isActive(to) ? "active" : ""}>{label}</Link>
              </li>
            ))}
          </ul>

          {/* Desktop search bar (RamCart instant catalog search) */}
          <form onSubmit={handleSearchSubmit} className="desktop-search-form">
            <Search size={16} className="desktop-search-icon" />
            <input
              type="text"
              placeholder="Search products, brands and more..."
              value={mobileSearchQuery}
              onChange={(e) => setMobileSearchQuery(e.target.value)}
              className="desktop-search-input"
            />
            <button type="button" onClick={handleVoiceSearch} className="desktop-mic-btn" aria-label="Voice Search" style={{ padding: 0 }}>
              <Mic size={15} />
            </button>
          </form>

          {/* Right action group */}
          <div className="nav-login-cart">
            {/* Theme toggle */}
            <button className="theme-toggle-btn" onClick={toggleTheme}
              aria-label={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              title={isDarkMode ? "Light Mode" : "Dark Mode"}>
              {isDarkMode ? <Sun size={19} className="theme-svg" /> : <Moon size={19} className="theme-svg" />}
            </button>

            {/* User Notifications Bell */}
            {user && (
              <div style={{ position: "relative" }}>
                <button
                  className="nav-action-icon-btn"
                  onClick={handleOpenUserNotifications}
                  aria-label="View Order Notifications"
                  title="Notifications"
                  style={{ position: "relative", background: "none", border: "none", cursor: "pointer", color: "var(--text-primary)" }}
                >
                  <Bell size={20} />
                  {unseenOrders.length > 0 && (
                    <div className="nav-cart-count">{unseenOrders.length}</div>
                  )}
                </button>

                {/* User Notifications Drawer Dropdown */}
                {showUserNotifications && (
                  <div
                    style={{
                      position: "absolute",
                      top: "46px",
                      right: 0,
                      width: "300px",
                      backgroundColor: "var(--bg-secondary)",
                      border: "1px solid var(--border-color)",
                      borderRadius: "16px",
                      boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
                      zIndex: 1000,
                      padding: "16px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px"
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: "13px", fontWeight: "800", color: "var(--text-primary)" }}>Order Notifications</span>
                      <button onClick={() => setShowUserNotifications(false)} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", padding: 0 }}><X size={15}/></button>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      {unseenOrders.length === 0 ? (
                        <div style={{ fontSize: "12px", color: "var(--text-muted)", textAlign: "center", padding: "12px 0" }}>
                          No unread notifications. Your orders are up to date!
                        </div>
                      ) : (
                        unseenOrders.map((order: any) => {
                          const status = order.status || "Ordered";
                          const isDelivered = status === "Delivered";
                          const isShipped = status === "Shipped";
                          const isProcessing = status === "Processing";
                          const isCancelled = status === "Cancelled";

                          const badgeBg = isDelivered ? "#10b981" : isShipped ? "#8b5cf6" : isProcessing ? "#f59e0b" : isCancelled ? "#ef4444" : "#3b82f6";

                          return (
                            <div
                              key={order.id}
                              style={{
                                padding: "10px 12px",
                                borderRadius: "8px",
                                backgroundColor: "var(--accent-light)",
                                fontSize: "12px",
                                color: "var(--text-primary)",
                                lineHeight: "1.4",
                                borderLeft: `4px solid ${badgeBg}`
                              }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                                <strong style={{ color: "var(--text-primary)" }}>Status Changed!</strong>
                                <span style={{ backgroundColor: badgeBg, color: "#fff", fontSize: "10px", fontWeight: "800", padding: "1px 6px", borderRadius: "4px", textTransform: "uppercase" }}>
                                  {status}
                                </span>
                              </div>
                              Your order <strong>#RC-{order.id ? order.id.substring(0, 8).toUpperCase() : 'ORDER'}</strong> is now <strong>{status}</strong>.
                            </div>
                          );
                        })
                      )}
                    </div>

                    <Link to="/orders" onClick={() => setShowUserNotifications(false)}>
                      <button style={{ width: "100%", padding: "8px", borderRadius: "8px", border: "none", backgroundColor: "var(--accent-pink)", color: "#fff", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}>
                        View All Orders
                      </button>
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* User section */}
            {user ? (
              <div className="nav-user-dropdown-wrapper" ref={dropdownRef}>
                <button
                  className="nav-avatar-btn"
                  onClick={() => setUserDropdownOpen(prev => !prev)}
                  aria-label="User account menu"
                  aria-expanded={userDropdownOpen}
                >
                  <span className="nav-avatar-initial">{getUserInitial()}</span>
                  <span className="nav-avatar-name">{user.name?.split(" ")[0] || "Account"}</span>
                  <ChevronDown size={14} />
                </button>

                {userDropdownOpen && (
                  <div className="nav-user-dropdown" role="menu">
                    <div className="dropdown-user-info">
                      <div className="dropdown-avatar-large">{getUserInitial()}</div>
                      <div>
                        <p className="dropdown-user-name">{user.name || "User"}</p>
                        <p className="dropdown-user-email">{user.email || user.username}</p>
                        {user.role !== 'customer' && (
                          <span style={{ display: 'inline-block', marginTop: '4px', fontSize: '10px', fontWeight: '800', background: 'rgba(255, 137, 6, 0.15)', color: '#ff8906', padding: '2px 6px', borderRadius: '4px', textTransform: 'uppercase' }}>
                            {user.role.replace('_', ' ')}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="dropdown-divider" />
                    <Link to="/profile" onClick={() => setUserDropdownOpen(false)}>
                      <button className="dropdown-item" role="menuitem">
                        <User size={15} /> My Profile
                      </button>
                    </Link>
                    <Link to="/orders" onClick={() => setUserDropdownOpen(false)}>
                      <button className="dropdown-item" role="menuitem">
                        <Package size={15} /> My Orders
                      </button>
                    </Link>
                    {(user.role === "admin" || user.role === "sales_manager") && (
                      <>
                        <div className="dropdown-divider" />
                        <Link to="/admin?tab=add" onClick={() => setUserDropdownOpen(false)}>
                          <button className="dropdown-item vendor" role="menuitem" style={{ color: "#ff8906", fontWeight: "700" }}>
                            <PlusCircle size={15} /> Add Product
                          </button>
                        </Link>
                      </>
                    )}
                    {user.role !== "customer" && (
                      <>
                        <div className="dropdown-divider" />
                        <Link to="/admin" onClick={() => setUserDropdownOpen(false)}>
                          <button className="dropdown-item admin" role="menuitem">
                            <ShieldCheck size={15} /> {user.role === "admin" ? "Admin Panel" : "Staff Console"}
                          </button>
                        </Link>
                      </>
                    )}
                    <div className="dropdown-divider" />
                    <button className="dropdown-item logout" onClick={handleLogout} role="menuitem">
                      <LogOut size={15} /> Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="nav-login-link-btn" aria-label="Sign in to your account">
                <span className="nav-login-text">Login</span>
                <span className="nav-mobile-login-icon">
                  <User size={18} />
                </span>
              </Link>
            )}

            {/* Wishlist (desktop) */}
            <button className="nav-wishlist-wrapper" onClick={() => navigate("/wishlist")}
              aria-label={`Wishlist (${wishlist.length} items)`}>
              <Heart size={21} />
              {wishlist.length > 0 && <div className="nav-cart-count">{wishlist.length}</div>}
            </button>
            {/* Cart (desktop) */}
            <button className="nav-cart-wrapper" onClick={() => navigate("/cart")}
              aria-label={`Cart (${cartCount} items)`}>
              <ShoppingCart size={21} />
              {cartCount > 0 && <div className="nav-cart-count">{cartCount}</div>}
            </button>

            {/* Mobile Menu Toggle (Hamburger) */}
            <button 
              className="nav-mobile-menu-btn" 
              onClick={() => setMobileMenuOpen(prev => !prev)}
              aria-label="Toggle Navigation Menu"
              title="Menu"
              style={{ padding: 0 }}
            >
              <Menu size={18} />
            </button>
          </div>
        </nav>

        {/* Desktop Category Sub-Nav Strip */}
        <div className="nav-sub-categories-bar">
          <div className="nav-sub-categories-inner">
            {[
              { label: "Popular", path: "/catalog" },
              { label: "Men's Wear", path: "/mens" },
              { label: "Women's Fashion", path: "/womens" },
              { label: "Kids Collection", path: "/kids" },
              { label: "Shirts", path: "/catalog?search=shirt" },
              { label: "T-Shirts", path: "/catalog?search=t-shirt" },
              { label: "Kurtis & Ethnic", path: "/catalog?search=kurti" },
              { label: "Western Wear", path: "/catalog?category=women" },
              { label: "Festive Deals", path: "/catalog?sort=price-low" },
            ].map((item, idx) => (
              <Link key={idx} to={item.path} className="nav-sub-category-link">
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Mobile Search Row — only on Home and catalog pages */}
        {showMobileSearch && (
          <div className="mobile-search-row">
            <form onSubmit={handleSearchSubmit} className="mobile-search-form">
              <Search size={15} className="mob-search-icon" />
              <input
                type="text"
                placeholder="Search products, brands and more..."
                value={mobileSearchQuery}
                onChange={(e) => setMobileSearchQuery(e.target.value)}
                className="mobile-search-input"
              />
              <button type="button" onClick={handleVoiceSearch} className="mob-mic-btn" aria-label="Voice Search" style={{ padding: 0 }}>
                <Mic size={15} />
              </button>
            </form>
          </div>
        )}

      </header>

      {/* ─── MOBILE SLIDE-IN DRAWER ──────────────────────── */}
      {mobileMenuOpen && (
        <>
          {/* Backdrop */}
          <div
            className="mob-drawer-backdrop"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer panel */}
          <aside className="mob-drawer" aria-label="Mobile Navigation" role="dialog" aria-modal="true">
            {/* Header */}
            <div className="mob-drawer-header">
              <span className="mob-drawer-brand">RamCart</span>
              <div className="mob-drawer-header-right">
                <button className="mob-drawer-theme-btn" onClick={toggleTheme} aria-label="Toggle theme">
                  {isDarkMode ? <Sun size={17} /> : <Moon size={17} />}
                </button>
                <button className="mob-drawer-close-btn" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Scrollable drawer body */}
            <div className="mob-drawer-body-scroll" style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column" }}>
              {/* User greeting */}
              {user && (
                <div className="mob-drawer-user-info">
                  <div className="mob-drawer-user-avatar">{getUserInitial()}</div>
                  <div>
                    <div className="mob-drawer-user-name">{user.name?.split(" ")[0] || "User"}</div>
                    <div className="mob-drawer-user-email">{user.email}</div>
                  </div>
                </div>
              )}

              {/* Nav links */}
              <nav className="mob-drawer-nav" style={{ flex: "none", overflow: "visible" }}>
                <p className="mob-drawer-section-label">Browse</p>
                {navLinks.map(({ to, label, icon }) => (
                  <Link
                    key={to}
                    to={to}
                    className={`mob-drawer-link ${isActive(to) ? "mob-drawer-link--active" : ""}`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <span className="mob-drawer-link-icon">{icon}</span>
                    {label}
                  </Link>
                ))}

                {user && (
                  <>
                    <p className="mob-drawer-section-label" style={{ marginTop: "16px" }}>Account</p>
                    <Link to="/wishlist" className={`mob-drawer-link ${isActive("/wishlist") ? "mob-drawer-link--active" : ""}`} onClick={() => setMobileMenuOpen(false)}>
                      <span className="mob-drawer-link-icon"><Heart size={17} /></span>
                      Wishlist
                      {wishlist.length > 0 && <span className="mob-drawer-badge">{wishlist.length}</span>}
                    </Link>
                    <Link to="/cart" className={`mob-drawer-link ${isActive("/cart") ? "mob-drawer-link--active" : ""}`} onClick={() => setMobileMenuOpen(false)}>
                      <span className="mob-drawer-link-icon"><ShoppingCart size={17} /></span>
                      My Cart
                      {cartCount > 0 && <span className="mob-drawer-badge">{cartCount}</span>}
                    </Link>
                    <Link to="/orders" className={`mob-drawer-link ${isActive("/orders") ? "mob-drawer-link--active" : ""}`} onClick={() => setMobileMenuOpen(false)}>
                      <span className="mob-drawer-link-icon"><Package size={17} /></span>
                      Orders
                    </Link>
                    {(user.role === "admin" || user.role === "sales_manager") && (
                      <Link to="/admin?tab=add" className="mob-drawer-link" onClick={() => setMobileMenuOpen(false)} style={{ color: "#ff8906", fontWeight: "700" }}>
                        <span className="mob-drawer-link-icon"><PlusCircle size={17} /></span>
                        Add Product
                      </Link>
                    )}
                    {user.role !== "customer" && (
                      <Link to="/admin" className="mob-drawer-link mob-drawer-link--admin" onClick={() => setMobileMenuOpen(false)}>
                        <span className="mob-drawer-link-icon"><ShieldCheck size={17} /></span>
                        {user.role === "admin" ? "Admin Panel" : "Staff Console"}
                      </Link>
                    )}
                  </>
                )}
              </nav>

              {/* Footer actions */}
              <div className="mob-drawer-footer" style={{ paddingBottom: "100px" }}>
                {user ? (
                  <button className="mob-drawer-logout-btn" onClick={handleLogout}>
                    <LogOut size={16} /> Logout
                  </button>
                ) : (
                  <Link to="/login" className="mob-drawer-login-btn" onClick={() => setMobileMenuOpen(false)}>
                    <LogIn size={16} /> Login / Sign Up
                  </Link>
                )}

                <div className="mob-drawer-support">
                  <a href="mailto:ramtechnow@gmail.com">📧 ramtechnow@gmail.com</a>
                  <a href="https://wa.me/919080339752" target="_blank" rel="noopener noreferrer">
                    💬 WhatsApp Support
                  </a>
                </div>
              </div>
            </div>
          </aside>
        </>
      )}
    </>
  );
};

export default Navbar;
