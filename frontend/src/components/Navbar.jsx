'use client';
import { useUser, useAuth, useClerk } from "@clerk/nextjs";
import React, { useState, useRef, useEffect } from "react";
import { Menu, X } from "lucide-react";
import { Heart } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { EASE, menuPanel } from "@/components/motion/tokens";
import { Home, ShoppingCart, } from "lucide-react";
import ThemeToggle from "@/components/theme/ThemeToggle";
import axios from "axios";
import { useTranslation } from "react-i18next";
import "@/lib/i18n";


// --- Link configurations for different user roles ---
const merchantLinks = [
  { name: "Dashboard", href: "/merchant/dashboard" },
  { name: "Inventory", href: "/merchant/inventory" },
  { name: "Orders", href: "/merchant/allOrders" },
  { name: "Contact Us", href: "/merchant/contact" }
];

const customerLinks = [
  { name: "Home", href: "/customer/dashboard" },
  { name: "Shops", href: "/customer/getShops" },
  { name: "Cart", href: "/customer/cart" },
  { name: "Orders", href: "/customer/orders" },
  { name: "Contact", href: "/about" },
];

const carrierLinks = [
  { name: "Dashboard", href: "/carrier/dashboard" },
  { name: "Nearby Orders", href: "/carrier/nearbyOrders" },
  { name: "Assigned Deliveries", href: "/carrier/assignedDeliveries" },
  { name: "Delivery History", href: "/carrier/deliveryHistory" },
  { name: "Update Profile", href: "/carrier/updateProfile" },
];

const adminLinks = [
  { name: "Admin Dashboard", href: "/admin" },
  { name: "Complaints", href: "/admin/complaints" },
  { name: "Send Mail", href: "/admin/mail" },
];

const links = [
  { name: "Home", href: "/" },
  { name: "Shops", href: "/customer/getShops" },
  { name: "contact", href: "/customer/orders" },
];

function LanguageSwitcher({ currentLanguage, onChange, t }) {
  const languages = [
    { code: "en", labelKey: "nav.languageShortEn" },
    { code: "te", labelKey: "nav.languageShortTe" },
    { code: "ta", labelKey: "nav.languageShortTa" },
    { code: "hi", labelKey: "nav.languageShortHi" },
  ];

  return (
    <div className="flex items-center gap-0.5 rounded-full bg-[var(--muted)] p-0.5 text-[0.7rem] font-semibold uppercase" role="group" aria-label={t("nav.language")}>
      {languages.map((lang) => (
        <button
          key={lang.code}
          type="button"
          suppressHydrationWarning={true}
          onClick={() => onChange(lang.code)}
          aria-pressed={currentLanguage === lang.code}
          className={`min-w-7 px-2 py-1 rounded-full transition-colors duration-150 ease-standard ${
            currentLanguage === lang.code
              ? "bg-[var(--card)] text-[var(--foreground)] shadow-xs"
              : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          }`}
          aria-label={`${t("nav.language")}: ${lang.code.toUpperCase()}`}
        >
          {t(lang.labelKey)}
        </button>
      ))}
    </div>
  );
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [cartItemCount, setCartItemCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  // mounted = true only after client-side hydration; prevents SSR/client mismatch
  const [mounted, setMounted] = useState(false);
  const menuRef = useRef(null);
  const pathname = usePathname();
  const router = useRouter();

  const { isLoaded, isSignedIn, user } = useUser();
  const { signOut } = useClerk();
  
  const { getToken } = useAuth();
  const profileImage = user?.imageUrl;
  const role = user?.publicMetadata?.role;
  const [isAdmin, setIsAdmin] = useState(false);

  const { t, i18n } = useTranslation("common");
  const currentLanguage = (i18n.language || "en").split("-")[0];

  const handleLanguageChange = (lang) => {
    if (!lang || i18n.language === lang) return;
    i18n.changeLanguage(lang);
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem("language", lang);
      }
    } catch {}
  };

  const getNavLabel = (name) => {
    switch (name) {
      case "Home":
        return t("nav.home");
      case "Shops":
        return t("nav.shops");
      case "Cart":
        return t("nav.cart");
      case "Orders":
        return t("nav.orders");
      case "Contact":
      case "contact":
        return t("nav.contact");
      case "Dashboard":
        return t("nav.dashboard");
      case "Inventory":
        return t("nav.inventory");
      case "New Orders":
        return t("nav.newOrders");
      case "All Orders":
        return t("nav.allOrders");
      case "Nearby Orders":
        return "Nearby Orders";
      case "Assigned Deliveries":
        return "Assigned Deliveries";
      case "Delivery History":
        return t("nav.deliveryHistory");
      case "Update Profile":
        return t("nav.updateProfile");
      case "Admin Dashboard":
        return t("nav.adminDashboard");
      case "Complaints":
        return t("nav.complaints");
      case "Send Mail":
        return t("nav.sendMail");
      default:
        return name;
    }
  };

  const profileHref =
    role === "merchant" ? "/merchant/profile" :
    role === "carrier" ? "/carrier/profile" :
    role === "customer" ? "/customer/profile" : "/profile";

  // While not yet mounted on client, return guest links to match SSR output exactly
  // (prevents React hydration mismatch). Once mounted + Clerk resolves, use role links.
  const navLinks = !mounted || !isLoaded
    ? links
    : isAdmin
      ? adminLinks
      : role === "merchant"
        ? merchantLinks
        : role === "carrier"
          ? carrierLinks
          : role === "customer"
            ? customerLinks
            : links;

  // True when auth state is unresolved on the client — links are hidden via opacity
  const authLoading = mounted && !isLoaded;

  // Mark as mounted after first client render (eliminates SSR/hydration mismatch)
  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Escape closes the profile menu and the mobile menu
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setIsProfileOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Detect admin session from localStorage and keep in sync across tabs
  useEffect(() => {
    const readAdmin = () => {
      try {
        const v = typeof window !== 'undefined' ? localStorage.getItem('adminAuthed') : null;
        setIsAdmin(v === 'true');
      } catch { setIsAdmin(false); }
    };
    readAdmin();
    const onStorage = (e) => { if (e.key === 'adminAuthed') readAdmin(); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const handleAdminLogout = () => {
    try { localStorage.removeItem('adminAuthed'); } catch {}
    setIsAdmin(false);
    router.push('/admin/login');
  };

  // Fetch cart item count (reusable)
  const fetchCartCount = React.useCallback(async () => {
    if (!isSignedIn || !user || role !== "customer") {
      setCartItemCount(0);
      return;
    }

    try {
      const token = await getToken();
      const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
      const res = await axios.post(
        `${API_URL}/api/customer/getCart`,
        { clerkId: user.id },
        { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } }
      );
      const itemCount = res.data.cartItems?.length || 0;
      setCartItemCount(itemCount);
    } catch (err) {
      console.error("Error fetching cart count:", err);
      setCartItemCount(0);
    }
  }, [getToken, isSignedIn, role, user]);

  // Initial/follow-up fetch on nav changes
  useEffect(() => {
    fetchCartCount();
  }, [fetchCartCount, pathname]);

  // Fetch wishlist count (backend)
  useEffect(() => {
    const fetchWishlistCount = async () => {
      if (!isSignedIn || !user || role !== "customer") {
        setWishlistCount(0);
        return;
      }
      try {
        const token = await getToken();
        const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
        const res = await axios.post(
          `${API_URL}/api/customer/wishlist/count`,
          { clerkId: user.id },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setWishlistCount(res?.data?.count || 0);
      } catch (e) {
        console.error("Error fetching wishlist count:", e);
        setWishlistCount(0);
      }
    };
    fetchWishlistCount();
  }, [isSignedIn, user, role, pathname]);

  // Fetch pending orders count for merchants (for navbar badge)
  useEffect(() => {
    const fetchPendingOrders = async () => {
      if (!isSignedIn || !user || role !== "merchant") {
        setPendingOrdersCount(0);
        return;
      }
      try {
        const token = await getToken();
        const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
        const res = await axios.get(
          `${API_URL}/api/merchant/get_pending_carts/${user.id}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setPendingOrdersCount(Array.isArray(res?.data?.carts) ? res.data.carts.length : 0);
      } catch (e) {
        setPendingOrdersCount(0);
      }
    };
    fetchPendingOrders();
  }, [isSignedIn, user, role, pathname, getToken]);

  // Listen for wishlist changes to update badge instantly
  useEffect(() => {
    const handler = (e) => {
      const delta = e?.detail?.delta ?? 0;
      setWishlistCount((prev) => Math.max(0, (prev || 0) + delta));
    };
    window.addEventListener('wishlist:changed', handler);
    return () => window.removeEventListener('wishlist:changed', handler);
  }, []);

  // Listen for cart changes to update badge instantly (re-fetch to stay accurate)
  useEffect(() => {
    const handler = () => {
      fetchCartCount();
    };
    window.addEventListener('cart:changed', handler);
    return () => window.removeEventListener('cart:changed', handler);
  }, [fetchCartCount]);

  return (
    <>
      <motion.nav
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.26, ease: EASE.enter }}
        className="sticky top-0 z-(--z-header) w-full border-b border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] supports-[backdrop-filter]:bg-[var(--background)]/90 supports-[backdrop-filter]:backdrop-blur-md"
      >
        <div className="w-full flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-12 h-16 relative">

          {/* LOGO */}
          <Link
            href="/"
            aria-label={t("aria.gathrHome")}
            className="group relative inline-flex items-center gap-2 rounded-md text-[var(--foreground)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="" width={28} height={28} className="h-7 w-7 object-contain" />
            <span className="relative font-display text-[1.4rem] font-semibold lowercase leading-none tracking-tight">
              gathr
              <span
                aria-hidden="true"
                className="absolute -bottom-1 left-0 h-0.5 w-full origin-left scale-x-0 rounded-full bg-[var(--primary)] transition-transform duration-200 ease-standard group-hover:scale-x-100"
              />
            </span>
          </Link>

          {/* Desktop Links — hidden (opacity-0) while Clerk resolves to prevent flicker */}
          <div
            className={`hidden md:flex items-center gap-1 lg:gap-2 transition-opacity duration-200 ${
              authLoading ? "opacity-0 pointer-events-none" : "opacity-100"
            }`}
          >
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                className={`group relative rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150 ease-standard ${
                  pathname === link.href
                    ? "text-[var(--foreground)]"
                    : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                }`}
              >
                {getNavLabel(link.name)}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-3 -bottom-px h-0.5 origin-left rounded-full bg-[var(--primary)] transition-transform duration-150 ease-standard ${
                    pathname === link.href ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                  }`}
                />
                {link.name === "Cart" && cartItemCount > 0 && (
                  <span className="absolute -top-0.5 -right-1 bg-[var(--primary)] text-[var(--primary-foreground)] text-[10px] font-bold tabular-nums rounded-full h-[18px] min-w-[18px] px-1 flex items-center justify-center ring-2 ring-[var(--background)]">
                    {cartItemCount}
                  </span>
                )}
                {role === "merchant" && link.name === "New Orders" && pendingOrdersCount > 0 && (
                  <span className="absolute -top-0.5 -right-1 bg-[var(--primary)] text-[var(--primary-foreground)] text-[10px] font-bold tabular-nums rounded-full h-[18px] min-w-[18px] px-1 flex items-center justify-center ring-2 ring-[var(--background)]">
                    {pendingOrdersCount}
                  </span>
                )}
              </Link>
            ))}
          </div>

          {/* Right Side Icons + Profile — skeleton during Clerk load to prevent layout shift */}
          <div className="hidden md:flex items-center gap-3" ref={menuRef}>
            {/* Wishlist Icon (customers) — only show once auth is fully resolved */}
            {mounted && isLoaded && role === "customer" && (
              <button
                aria-label={t("aria.wishlist")}
                title={t("nav.wishlist")}
                onClick={() => router.push("/customer/wishlist")}
                className="icon-btn relative"
              >
                <Heart className="w-5 h-5" aria-hidden="true" />
                {wishlistCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 bg-[var(--primary)] text-[var(--primary-foreground)] text-[10px] font-bold tabular-nums rounded-full h-4 min-w-4 px-1 flex items-center justify-center ring-2 ring-[var(--background)]">
                    {wishlistCount}
                  </span>
                )}
              </button>
            )}

            {mounted && isLoaded && isAdmin && (
              <button
                onClick={handleAdminLogout}
                className="btn btn-sm btn-destructive-soft rounded-full"
                title={t("nav.adminLogout")}
              >
                {t("nav.adminLogout")}
              </button>
            )}

            {/* Auth action area — stable skeleton prevents layout jumps */}
            {!mounted || !isLoaded ? (
              <div className="skeleton w-9 h-9 rounded-full" />
            ) : isSignedIn ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  aria-haspopup="menu"
                  aria-expanded={isProfileOpen}
                  title={user?.fullName || user?.username || user?.primaryEmailAddress?.emailAddress || t("labels.account")}
                  className="flex rounded-full"
                >
                  <img
                    src={profileImage}
                    alt="User"
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full ring-1 ring-[var(--border)] hover:ring-2 hover:ring-[var(--input)] transition-shadow duration-150 object-cover"
                  />
                </button>

                <AnimatePresence>
                  {isProfileOpen && (
                    <motion.div
                      {...menuPanel}
                      role="menu"
                      className="menu absolute right-0 mt-2 w-60 origin-top-right overflow-hidden z-(--z-popover)"
                    >
                      <button
                        role="menuitem"
                        className="menu-item flex-col items-start gap-0 border-b border-[var(--border)] rounded-b-none mb-1"
                        onClick={() => { setIsProfileOpen(false); router.push(profileHref); }}
                      >
                        <div className="text-sm font-semibold truncate">{user?.fullName || user?.username || t("labels.account")}</div>
                        {user?.primaryEmailAddress?.emailAddress && (
                          <div className="text-xs text-[var(--muted-foreground)] truncate max-w-full">{user.primaryEmailAddress.emailAddress}</div>
                        )}
                      </button>
                      {role === "merchant" && (
                        <button
                          role="menuitem"
                          className="menu-item"
                          onClick={() => { setIsProfileOpen(false); router.push('/merchant/updateShop'); }}
                        >
                          {t("nav.updateShop")}
                        </button>
                      )}
                      <button
                        role="menuitem"
                        className="menu-item text-[var(--destructive)]"
                        onClick={async (e) => {
                          e.preventDefault();
                          try { setIsProfileOpen(false); } catch {}
                          await signOut();
                          window.location.href = "/";
                        }}
                      >
                        {t("nav.signOut")}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (!isAdmin && (
              <button
                type="button"
                onClick={() => router.push("/sign-in")}
                suppressHydrationWarning={true}
                className="btn btn-sm btn-primary rounded-full px-5"
              >
                {t("nav.joinUs")}
              </button>
            ))}
            <LanguageSwitcher currentLanguage={currentLanguage} onChange={handleLanguageChange} t={t} />
            <ThemeToggle />
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="icon-btn md:hidden text-[var(--foreground)]"
            aria-label={menuOpen ? t("aria.closeMenu") : t("aria.openMenu")}
            aria-expanded={menuOpen}
            aria-controls="gathr-mobile-menu"
          >
            {menuOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
          </button>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              key="mobileMenu"
              id="gathr-mobile-menu"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1, transition: { duration: 0.32, ease: EASE.enter } }}
              exit={{ height: 0, opacity: 0, transition: { duration: 0.2, ease: EASE.exit } }}
              className="md:hidden flex flex-col bg-[var(--card)] border-t border-[var(--border)] overflow-hidden shadow-lg"
            >
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={pathname === link.href ? "page" : undefined}
                  className={`min-h-12 py-3 px-6 text-[0.95rem] font-medium relative flex items-center justify-between transition-colors duration-150 ease-standard hover:bg-[var(--accent)] hover:text-[var(--accent-foreground)] ${
                    pathname === link.href
                      ? "text-[var(--foreground)] font-semibold shadow-[inset_3px_0_0_var(--primary)] bg-[var(--secondary)]/50"
                      : "text-[var(--muted-foreground)]"
                  }`}
                >
                  <span>{getNavLabel(link.name)}</span>
                  {link.name === "Cart" && cartItemCount > 0 && (
                    <span className="bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-bold tabular-nums rounded-full h-5 min-w-5 px-1 flex items-center justify-center">
                      {cartItemCount}
                    </span>
                  )}
                  {role === "merchant" && link.name === "New Orders" && pendingOrdersCount > 0 && (
                    <span className="bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-bold tabular-nums rounded-full h-5 min-w-5 px-1 flex items-center justify-center">
                      {pendingOrdersCount}
                    </span>
                  )}
                </Link>
              ))}

              <div className="flex items-center justify-between px-6 py-3 border-t border-[var(--border)]">
                <span className="eyebrow">{t("nav.theme")}</span>
                <ThemeToggle />
              </div>
              <div className="flex items-center justify-between px-6 py-3 border-t border-[var(--border)]">
                <span className="eyebrow">{t("nav.language")}</span>
                <LanguageSwitcher currentLanguage={currentLanguage} onChange={handleLanguageChange} t={t} />
              </div>

              <div className="border-t border-[var(--border)] mt-2 pt-2 px-6 pb-4">
                {!mounted || !isLoaded ? (
                  <div className="py-2 flex items-center gap-2">
                    <div className="skeleton w-8 h-8 rounded-full" />
                    <div className="skeleton w-24 h-4" />
                  </div>
                ) : isAdmin ? (
                  <button
                    onClick={() => { handleAdminLogout(); setMenuOpen(false); }}
                    className="w-full text-left py-2.5 px-2 rounded-lg font-semibold text-[var(--destructive)] hover:bg-[var(--destructive-soft)] transition-colors duration-150"
                  >
                    {t("nav.adminLogout")}
                  </button>
                ) : isSignedIn ? (
                  <>
                    <button
                      onClick={() => { router.push(profileHref); setMenuOpen(false); }}
                      className="w-full text-left py-2.5 font-medium hover:bg-[var(--accent)] rounded-lg px-2 transition-colors duration-150"
                    >
                      {t("nav.profile")}
                    </button>
                    {role === "merchant" && (
                      <button
                        onClick={() => { router.push('/merchant/updateShop'); setMenuOpen(false); }}
                        className="w-full text-left py-2.5 font-medium hover:bg-[var(--accent)] rounded-lg px-2 transition-colors duration-150"
                      >
                        {t("nav.updateShop")}
                      </button>
                    )}
                    <div className="pt-2 pb-4 border-b border-[var(--border)]">
                      <div className="text-sm font-semibold truncate">{user?.fullName || user?.username || t("labels.account")}</div>
                      {user?.primaryEmailAddress?.emailAddress && (
                        <div className="text-xs text-[var(--muted-foreground)] truncate">{user.primaryEmailAddress.emailAddress}</div>
                      )}
                    </div>
                    <button
                      className="w-full text-left py-2.5 px-2 rounded-lg font-semibold text-[var(--destructive)] hover:bg-[var(--destructive-soft)] transition-colors duration-150"
                      onClick={async (e) => {
                        e.preventDefault();
                        try { setMenuOpen(false); } catch {}
                        await signOut();
                        window.location.href = "/";
                      }}
                    >
                      {t("nav.signOut")}
                    </button>
                  </>
                ) : (!isAdmin && (
                  <button
                    type="button"
                    onClick={() => { router.push("/sign-in"); setMenuOpen(false); }}
                    suppressHydrationWarning={true}
                    className="btn btn-primary btn-block mt-2 rounded-full"
                  >
                    {t("nav.joinUs")}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>
    </>
  );
}
