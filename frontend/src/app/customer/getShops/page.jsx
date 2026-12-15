"use client";
import { useAuth, useUser } from "@clerk/nextjs";
import axios from "axios";
import { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Store, MapPin, X, Sparkles, ChevronLeft, ChevronRight } from "lucide-react";
import useModalA11y from "@/components/ui/useModalA11y";
import { requestBrowserLocation } from "@/lib/geolocation";
import { toast } from "react-hot-toast";

function CustomerDashboardContent() {
  const { user } = useUser();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);
  const [location, setLocation] = useState(null);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [showLocationPrompt, setShowLocationPrompt] = useState(false);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [shops, setShops] = useState([]);
  const [recs, setRecs] = useState([]);
  const [recLoading, setRecLoading] = useState(false);
  const [showRecs, setShowRecs] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [categories, setCategories] = useState([]);
  const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
  const [catOpen, setCatOpen] = useState(false);
  const [shopsLoading, setShopsLoading] = useState(false);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [isWlLoading, setIsWlLoading] = useState(false);

  // Global item search states
  const [itemQuery, setItemQuery] = useState("");
  const [itemLoading, setItemLoading] = useState(false);
  const [itemResults, setItemResults] = useState([]);
  const [itemPage, setItemPage] = useState(1);
  const [itemTotalPages, setItemTotalPages] = useState(1);
  // AI & Voice helpers for searches
  const [itemAiOpen, setItemAiOpen] = useState(false);
  const [itemAiBusy, setItemAiBusy] = useState(false);
  const [itemVoiceBusy, setItemVoiceBusy] = useState(false);
  const itemCameraRef = useRef(null);
  const itemUploadRef = useRef(null);
  const [shopVoiceBusy, setShopVoiceBusy] = useState(false);
  const [itemImageMode, setItemImageMode] = useState(false);
  const [itemEmptyMessage, setItemEmptyMessage] = useState('');

  const handleGeolocation = async () => {
    setLocationError("");
    setIsDetectingLocation(true);
    try {
      const loc = await requestBrowserLocation({ hint: "Or pick a city or saved address below." });
      localStorage.setItem("userLocation", JSON.stringify(loc));
      setLocation(loc);
      setShowLocationPrompt(false);
    } catch (err) {
      // Keep the modal open and say why, so the city / saved-address options can be used instead
      setLocationError(err?.message || "Couldn't get your location. Pick a city below.");
      setShowLocationPrompt(true);
    } finally {
      setIsDetectingLocation(false);
    }
  };

  // Get geolocation (and cache in localStorage for continuity)
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user) return;
    const cached = localStorage.getItem("userLocation");
    if (cached) {
      try {
        setLocation(JSON.parse(cached));
        return;
      } catch (_) {}
    }
    setShowLocationPrompt(true);
    handleGeolocation();
  }, [isLoaded, isSignedIn, user]);

  useEffect(() => {
    if (user) {
      (async () => {
        try {
          const token = await getToken();
          const res = await axios.get(`${API_URL}/api/customer/getAddressesByUser/${user.id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setSavedAddresses(res.data.addresses || []);
        } catch (e) {
          console.error("Error fetching saved addresses:", e);
        }
      })();
    }
  }, [user]);

  const fetchWishlist = useCallback(async () => {
    if (!isSignedIn || !user?.id) return;
    setIsWlLoading(true);
    try {
      const token = await getToken();
      const res = await axios.post(
        `${API_URL}/api/customer/wishlist/list`,
        { clerkId: user.id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const ids = new Set((res?.data?.items || []).map((it) => it.id));
      setWishlistIds(ids);
    } catch (_) {
      setWishlistIds(new Set());
    } finally {
      setIsWlLoading(false);
    }
  }, [isSignedIn, user?.id, getToken, API_URL]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  useEffect(() => {
    const handler = () => {
      fetchWishlist();
    };
    window.addEventListener('wishlist:changed', handler);
    return () => window.removeEventListener('wishlist:changed', handler);
  }, [fetchWishlist]);

  const toggleWishlist = async (itemId) => {
    if (!user?.id) return;
    const inWl = wishlistIds.has(itemId);
    try {
      const token = await getToken();
      if (inWl) {
        await axios.post(
          `${API_URL}/api/customer/wishlist/remove`,
          { clerkId: user.id, itemId },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const next = new Set(wishlistIds);
        next.delete(itemId);
        setWishlistIds(next);
        window.dispatchEvent(new CustomEvent('wishlist:changed', { detail: { delta: -1 } }));
        toast.success("Removed from wishlist");
      } else {
        await axios.post(
          `${API_URL}/api/customer/wishlist/add`,
          { clerkId: user.id, itemId },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const next = new Set(wishlistIds);
        next.add(itemId);
        setWishlistIds(next);
        window.dispatchEvent(new CustomEvent('wishlist:changed', { detail: { delta: 1 } }));
        toast.success("Added to wishlist");
      }
    } catch (err) {
      console.error('Wishlist toggle failed', err);
      toast.error('Failed to update wishlist');
    }
  };

  const locationLabel = useMemo(() => {
    if (!location) return "";
    const lat = location.latitude;
    const lng = location.longitude;
    if (Math.abs(lat - 19.0760) < 0.01 && Math.abs(lng - 72.8777) < 0.01) return "Mumbai, IN";
    if (Math.abs(lat - 28.6139) < 0.01 && Math.abs(lng - 77.2090) < 0.01) return "Delhi, IN";
    if (Math.abs(lat - 12.9716) < 0.01 && Math.abs(lng - 77.5946) < 0.01) return "Bengaluru, IN";
    if (Math.abs(lat - 17.3850) < 0.01 && Math.abs(lng - 78.4867) < 0.01) return "Hyderabad, IN";
    if (Math.abs(lat - 13.0827) < 0.01 && Math.abs(lng - 80.2707) < 0.01) return "Chennai, IN";
    if (Math.abs(lat - 22.5726) < 0.01 && Math.abs(lng - 88.3639) < 0.01) return "Kolkata, IN";
    if (Math.abs(lat - 18.5204) < 0.01 && Math.abs(lng - 73.8567) < 0.01) return "Pune, IN";
    if (Math.abs(lat - 23.0225) < 0.01 && Math.abs(lng - 72.5714) < 0.01) return "Ahmedabad, IN";
    
    const matched = savedAddresses.find((addr) => {
      const aLat = Number(addr.location?.lat ?? addr.location?.latitude);
      const aLng = Number(addr.location?.long ?? addr.location?.longitude ?? addr.location?.lng);
      return Math.abs(aLat - lat) < 0.001 && Math.abs(aLng - lng) < 0.001;
    });
    if (matched) return matched.title;
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }, [location, savedAddresses]);

  useEffect(() => {
    if (!location) return; // Only fetch shops once location is available

    const get_shops = async () => {
      try {
        setShopsLoading(true);
        const token = await getToken();
        const result = await axios.post(
          `${API_URL}/api/customer/getShops`,
          { lat: location.latitude, long: location.longitude },
          { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } }
        );

        const shopList = result.data.shops || [];
        setShops(shopList);

        const allCategories = new Set();
        shopList.forEach((shop) => shop.category?.forEach((cat) => allCategories.add(cat)));
        setCategories(["All", ...Array.from(allCategories)]);
      } catch (err) {
        console.error("Error fetching shops:", err);
      } finally {
        setShopsLoading(false);
      }
    };

    get_shops();
  }, [location, getToken, API_URL]);

  // --- AI Visual Search Utilities (reuse merchant ai/generateFromImage) ---
  const readFileAsBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const runImageToText = async (base64, hints) => {
    const token = await getToken().catch(() => null);
    const payload = {
      clerkId: user?.id,
      base64Image: base64.includes(',') ? base64.split(',')[1] : base64,
      hints: hints || ''
    };
    const resp = await fetch(`${API_URL}/api/customer/ai/describeImage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(payload)
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) throw new Error(data?.message || 'AI analyze failed');
    return {
      description: data?.description || '',
      categories: Array.isArray(data?.categories) ? data.categories : [],
      searchQuery: data?.searchQuery || '',
      shortName: data?.shortName || ''
    };
  };

  const onItemImageChosen = async (file) => {
    if (!file) return;
    try {
      setItemAiBusy(true);
      setItemImageMode(true);
      setItemEmptyMessage('');
      const base64 = await readFileAsBase64(file);
      const ai = await runImageToText(base64, itemQuery);
      const q = String(ai?.shortName || ai?.searchQuery || ai?.description || '').trim();
      if (q) {
        // Directly fetch results using AI text without filling the input
        try {
          const token = await getToken();
          if (!location) {
            // Fallback: if no location yet, populate input to trigger normal flow
            setItemQuery(q.slice(0, 200));
            setItemPage(1);
            setItemImageMode(true);
          } else {
            setItemLoading(true);
            const res = await axios.post(
              `${API_URL}/api/customer/searchLocalItems`,
              {
                lat: location.latitude,
                long: location.longitude,
                q,
                page: 1,
                limit: 12,
              },
              { headers: { Authorization: `Bearer ${token}` } }
            );
            let items = res?.data?.items || [];
            let totalPages = res?.data?.totalPages || 1;
            // Retry with broader query if nothing came back
            if (!items.length) {
              const broaden = [
                (ai.categories || []).join(' '),
                String(ai.description || '').split(/\s+/).slice(0, 8).join(' ')
              ].filter(Boolean).join(' ');
              if (broaden) {
                const res2 = await axios.post(
                  `${API_URL}/api/customer/searchLocalItems`,
                  { lat: location.latitude, long: location.longitude, q: broaden, page: 1, limit: 12 },
                  { headers: { Authorization: `Bearer ${token}` } }
                );
                items = res2?.data?.items || [];
                totalPages = res2?.data?.totalPages || 1;
              }
            }
            if (!items.length) {
              // Log when backend returns no items for visibility
              console.warn('Image search returned no items', { q, broadenAttempted: items.length === 0 });
              setItemEmptyMessage('No items found for the image.');
            }
            setItemResults(items);
            setItemTotalPages(totalPages);
            setItemPage(1);
          }
        } catch (_) {
          // if direct search fails, do nothing
        }
      }
    } catch (e) {
      console.error('AI image search failed', e);
    } finally {
      setItemAiBusy(false);
      setItemAiOpen(false);
      setItemLoading(false);
      if (itemCameraRef.current) itemCameraRef.current.value = '';
      if (itemUploadRef.current) itemUploadRef.current.value = '';
    }
  };

  // --- Voice Search Utility ---
  const startVoice = (onResult, onBusy) => {
    try {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return;
      const rec = new SR();
      rec.lang = 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      onBusy(true);
      rec.onresult = (ev) => {
        const txt = String(ev.results?.[0]?.[0]?.transcript || '').trim();
        if (txt) onResult(txt);
      };
      rec.onerror = () => {};
      rec.onend = () => onBusy(false);
      rec.start();
    } catch {
      onBusy(false);
    }
  };

  // Global item search effect (debounced)
  useEffect(() => {
    if (!location) return;
    if (itemQuery.trim()) setItemImageMode(false);
    if (!itemQuery.trim()) {
      setItemResults([]);
      setItemPage(1);
      setItemTotalPages(1);
      if (!itemImageMode) setItemEmptyMessage('');
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        setItemLoading(true);
        const token = await getToken();
        const res = await axios.post(
          `${API_URL}/api/customer/searchLocalItems`,
          {
            lat: location.latitude,
            long: location.longitude,
            q: itemQuery,
            page: itemPage,
            limit: 12,
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!cancelled) {
          setItemResults(res?.data?.items || []);
          setItemTotalPages(res?.data?.totalPages || 1);
        }
      } catch (e) {
        if (!cancelled) {
          setItemResults([]);
          setItemTotalPages(1);
        }
      } finally {
        if (!cancelled) setItemLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [itemQuery, itemPage, location, API_URL, getToken]);

  // Fetch personalized item recommendations
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user?.id) return;
    const fetchRecs = async () => {
      try {
        setRecLoading(true);
        const token = await getToken();
        // include location if available
        const qs = new URLSearchParams({ limit: '12' });
        const loc = location || (() => {
          try { return JSON.parse(localStorage.getItem('userLocation') || 'null'); } catch { return null; }
        })();
        if (loc?.latitude && loc?.longitude) {
          qs.set('lat', String(loc.latitude));
          qs.set('long', String(loc.longitude));
        }
        const res = await axios.get(`${API_URL}/api/customer/recommendations/${user.id}?${qs.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setRecs(res?.data?.recommendations || []);
      } catch (e) {
        // silent fail
      } finally {
        setRecLoading(false);
      }
    };
    fetchRecs();
  }, [isLoaded, isSignedIn, user?.id, API_URL, getToken, location]);

  const filteredShops = shops.filter((shop) => {
    const matchesSearch = shop.shop_name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "All" || shop.category?.includes(selectedCategory);
    return matchesSearch && matchesCategory;
  });

  // --- ANIMATION VARIANTS ---
  const gridVariants = {
    hidden: {},
    show: { transition: { staggerChildren: 0.03 } },
  };

  const cardVariants = {
    hidden: {
      opacity: 0,
      y: 8,
    },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.26, ease: [0.05, 0.7, 0.1, 1] },
    },
  };

  const locationModalRef = useModalA11y(showLocationPrompt && isMounted, location ? () => setShowLocationPrompt(false) : undefined);
  const recsModalRef = useModalA11y(showRecs, () => setShowRecs(false));

  if (!isMounted) {
    return (
      <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex items-center justify-center">
        <div className="spinner spinner-lg text-[var(--primary)]" role="status" aria-label="Loading" />
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] px-4 sm:px-6 lg:px-8 pt-8 relative">
      {/* Floating FAB to open Recommendations */}
      <div className="z-(--z-fab) fixed bottom-6 right-6">
        <motion.button
          type="button"
          onClick={() => setShowRecs(true)}
          aria-label="Open recommendations"
          suppressHydrationWarning={true}
          initial={{ scale: 0.98, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileTap={{ scale: 0.97 }}
          className="group h-14 w-14 grid place-items-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] shadow-lg hover:bg-[var(--primary-hover)] hover:shadow-xl transition-[background-color,box-shadow] duration-150 ease-standard"
        >
          {/* icon */}
          <Sparkles className="h-6 w-6" aria-hidden="true" />
          {/* tooltip (hover and keyboard focus) */}
          <span className="pointer-events-none absolute -left-2 -translate-x-full top-1/2 -translate-y-1/2 whitespace-nowrap text-xs font-medium px-2 py-1 rounded-md bg-[var(--popover)] text-[var(--popover-foreground)] border border-[var(--border)] shadow-md opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150">Recommendations</span>
        </motion.button>
      </div>
      {/* Header */}
      <div className="max-w-5xl mx-auto text-center mb-10">
        <h1 className="font-display font-semibold text-4xl sm:text-5xl leading-[1.08] tracking-[-0.015em] text-[var(--foreground)]">
          Explore Shops Near You
        </h1>
        <p className="mt-4 text-[var(--muted-foreground)] text-base sm:text-lg max-w-2xl mx-auto">
          Discover and support authentic local merchants — curated for your neighbourhood.
        </p>
        {location && (
          <button
            onClick={() => setShowLocationPrompt(true)}
            className="chip mt-4 text-xs font-semibold"
          >
            <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
            <span>{locationLabel}</span>
            <span className="text-[var(--muted-foreground)] ml-0.5 font-normal">(Change)</span>
          </button>
        )}
      </div>

      {/* Recommendations Overlay */}
      {showRecs && (
        <div className="fixed inset-0 z-(--z-modal) flex items-end sm:items-center justify-center">
          <div className="absolute inset-0 bg-[var(--backdrop)] backdrop-blur-[2px]" onClick={() => setShowRecs(false)} />
          <div ref={recsModalRef} role="dialog" aria-modal="true" aria-labelledby="recs-title" tabIndex={-1} className="modal-panel relative w-full sm:max-w-6xl max-h-[85vh] overflow-auto rounded-b-none sm:rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 id="recs-title" className="font-display text-xl sm:text-2xl font-semibold">Recommended for you</h2>
              <button
                type="button"
                onClick={() => setShowRecs(false)}
                className="btn btn-sm btn-outline"
              >
                Close
              </button>
            </div>
            {recLoading && (
              <p className="text-sm text-[var(--muted-foreground)] mb-3">Loading…</p>
            )}
            {recs?.length ? (
              <motion.div initial="hidden" animate="show" variants={gridVariants} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
                {recs.map((it) => (
                  <motion.div key={it.id} variants={cardVariants} className="card card-interactive overflow-hidden">
                    <Link href={`/customer/getShops/${it.shop_id}/item/${it.id}`} className="block">
                      <div className="aspect-[4/3] bg-[var(--muted)]">
                        <img src={it.images?.[0]?.url || "/placeholder.png"} alt={it.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="p-4">
                        <div className="mt-1 flex flex-wrap gap-2 min-h-[28px]">
                          {Array.isArray(it.category) ? (
                            it.category.map((cat, i) => (
                              <span key={i} className="badge badge-muted">{cat}</span>
                            ))
                          ) : (
                            it.category ? (
                              <span className="badge badge-muted">{it.category}</span>
                            ) : null
                          )}
                        </div>
                        <h3 className="font-semibold text-[1.0625rem] mt-2 truncate">{it.name}</h3>
                        <p className="text-lg font-semibold tabular-nums text-[var(--foreground)] mt-1">₹{it.price}</p>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
            ) : recLoading ? null : (
              <p className="text-[var(--muted-foreground)]">No recommendations yet. Order from a nearby shop and we&apos;ll suggest items you might like.</p>
            )}
          </div>
        </div>
      )}
      
      {/* Search + Filter */}
      <div className="relative z-(--z-dropdown) max-w-4xl mx-auto mb-12">
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-center">
          <div className="flex-1 w-full">
            <label className="sr-only">Search shops</label>
            <div className="relative">
              <input
                type="text"
                value={search}
                suppressHydrationWarning={true}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search shops, eg. bakery, bookstore..."
                className="input w-full h-12 pl-5 pr-28 rounded-full shadow-xs"
              />
              {/* Voice for shops search */}
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                <button
                  type="button"
                  title="Voice search"
                  aria-label="Voice search shops"
                  suppressHydrationWarning={true}
                  onClick={() => startVoice((t)=>setSearch(t), setShopVoiceBusy)}
                  aria-pressed={shopVoiceBusy}
                  className={`relative overflow-visible grid h-8 w-8 place-items-center rounded-full transition-colors duration-150 disabled:cursor-not-allowed ${shopVoiceBusy ? 'bg-[var(--destructive-soft)] text-[var(--destructive-soft-foreground)]' : 'text-[var(--muted-foreground)] hover:bg-[var(--accent)] hover:text-[var(--foreground)]'}`}
                  disabled={shopVoiceBusy}
                >
                  {shopVoiceBusy && (
                    <>
                      <motion.span
                        layoutId="shop-voice-pulse-1"
                        className="pointer-events-none absolute -inset-1 rounded-full ring-2 ring-[var(--destructive)]/40"
                        animate={{ opacity: [0.35, 0.7, 0.35] }}
                        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                      />
                    </>
                  )}
                  <motion.svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="w-4 h-4 relative"
                  >
                    <path d="M12 14a3 3 0 003-3V7a3 3 0 10-6 0v4a3 3 0 003 3z"/>
                    <path d="M19 11a7 7 0 11-14 0h2a5 5 0 1010 0h2z"/>
                    <path d="M13 19.95V22h-2v-2.05a8.001 8.001 0 01-6.32-6.9l1.99-.2A6.002 6.002 0 0012 18a6.002 6.002 0 005.33-3.15l1.99.2A8.001 8.001 0 0113 19.95z"/>
                  </motion.svg>
                </button>
                {/* Image search removed from Shops search bar */}
                <svg className="w-5 h-5 text-[var(--muted-foreground)]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z" /></svg>
              </div>
            </div>
          </div>

          <div className="w-full sm:w-64 relative">
            <button
              type="button"
              onClick={() => setCatOpen((o) => !o)}
              suppressHydrationWarning={true}
              className="input w-full h-12 flex items-center justify-between shadow-xs"
              aria-haspopup="listbox"
              aria-expanded={catOpen}
            >
              <span className="truncate">{selectedCategory}</span>
              <svg className={`w-4 h-4 text-[var(--muted-foreground)] transition-transform duration-200 ease-standard ${catOpen ? "rotate-180" : "rotate-0"}`} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" clipRule="evenodd" /></svg>
            </button>
            {catOpen && (
              <ul role="listbox" className="menu absolute z-(--z-dropdown) mt-2 w-full max-h-60 overflow-auto">
                {categories.map((cat, idx) => (
                  <li
                    key={idx}
                    role="option"
                    aria-selected={selectedCategory === cat}
                    onClick={() => { setSelectedCategory(cat); setCatOpen(false); }}
                    className={`menu-item ${selectedCategory === cat ? "menu-item-selected" : ""}`}
                  >
                    {cat}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        {/* Global Item Search */}
        <div className="mt-6">
          <label className="sr-only">Search items nearby</label>
          <div className="relative">
            <input
              type="text"
              value={itemQuery}
              suppressHydrationWarning={true}
              onChange={(e) => { setItemQuery(e.target.value); setItemPage(1); }}
              placeholder="Search items across nearby shops (e.g., bread, onions, shampoo)"
              className="input w-full h-12 pl-5 pr-28 rounded-full shadow-xs"
            />
            {/* Voice + AI for item search */}
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
              <button
                type="button"
                title="Voice search"
                aria-label="Voice search items"
                suppressHydrationWarning={true}
                onClick={() => startVoice((t)=>{ setItemQuery(t); setItemPage(1); }, setItemVoiceBusy)}
                aria-pressed={itemVoiceBusy}
                className={`relative overflow-visible grid h-8 w-8 place-items-center rounded-full transition-colors duration-150 disabled:cursor-not-allowed ${itemVoiceBusy ? 'bg-[var(--destructive-soft)] text-[var(--destructive-soft-foreground)]' : 'text-[var(--muted-foreground)] hover:bg-[var(--accent)] hover:text-[var(--foreground)]'}`}
                disabled={itemVoiceBusy}
              >
                {itemVoiceBusy && (
                  <>
                    <motion.span
                      layoutId="item-voice-pulse-1"
                      className="pointer-events-none absolute -inset-1 rounded-full ring-2 ring-[var(--destructive)]/40"
                      animate={{ opacity: [0.35, 0.7, 0.35] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  </>
                )}
                <motion.svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-4 h-4 relative"
                >
                  <path d="M12 14a3 3 0 003-3V7a3 3 0 10-6 0v4a3 3 0 003 3z"/>
                  <path d="M19 11a7 7 0 11-14 0h2a5 5 0 1010 0h2z"/>
                  <path d="M13 19.95V22h-2v-2.05a8.001 8.001 0 01-6.32-6.9l1.99-.2A6.002 6.002 0 0012 18a6.002 6.002 0 005.33-3.15l1.99.2A8.001 8.001 0 0113 19.95z"/>
                </motion.svg>
              </button>
              <div className="relative">
                <button type="button" title="Visual search" aria-haspopup="menu" aria-expanded={itemAiOpen} suppressHydrationWarning={true} onClick={() => setItemAiOpen((o)=>!o)} className="grid h-8 w-8 place-items-center rounded-full text-[var(--muted-foreground)] hover:bg-[var(--accent)] hover:text-[var(--foreground)] transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed" disabled={itemAiBusy}>
                  {itemAiBusy ? (
                    <motion.span className="inline-block h-4 w-4 rounded-full border-2 border-[var(--primary)] border-t-transparent" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }} />
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M4 7a2 2 0 012-2h2l1-2h6l1 2h2a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V7z"/><path d="M8 13l2.5-3 2 2.5L15 10l3 4H8z"/></svg>
                  )}
                </button>
                {itemAiOpen && (
                  <div role="menu" className="menu absolute right-0 mt-2 w-48 z-(--z-popover)">
                    <button type="button" role="menuitem" className="menu-item" onClick={() => itemCameraRef.current && itemCameraRef.current.click()} disabled={itemAiBusy}>Use Camera</button>
                    <button type="button" role="menuitem" className="menu-item" onClick={() => itemUploadRef.current && itemUploadRef.current.click()} disabled={itemAiBusy}>Upload Photo</button>
                  </div>
                )}
                {/* Hidden file inputs */}
                <input ref={itemCameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e)=> onItemImageChosen(e.target.files?.[0])} />
                <input ref={itemUploadRef} type="file" accept="image/*" className="hidden" onChange={(e)=> onItemImageChosen(e.target.files?.[0])} />
              </div>
              <svg className="w-5 h-5 text-[var(--muted-foreground)]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z" /></svg>
            </div>
          </div>
        </div>
      </div>

      {/* Global Item Search Results */}
      {(itemQuery.trim() || itemLoading || itemResults.length > 0 || itemImageMode || itemEmptyMessage) && (
        <div className="max-w-7xl mx-auto mb-12">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Items near you</h2>
            {itemTotalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setItemPage((p) => Math.max(1, p - 1))}
                  disabled={itemPage <= 1 || itemLoading}
                  className="btn btn-sm btn-outline"
                >Prev</button>
                <span className="text-sm text-[var(--muted-foreground)] tabular-nums">Page {itemPage} of {itemTotalPages}</span>
                <button
                  type="button"
                  onClick={() => setItemPage((p) => Math.min(itemTotalPages, p + 1))}
                  disabled={itemPage >= itemTotalPages || itemLoading}
                  className="btn btn-sm btn-outline"
                >Next</button>
              </div>
            )}
          </div>

          {itemLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="card overflow-hidden motion-safe:animate-pulse">
                  <div className="aspect-[4/3] bg-[var(--muted)]" />
                  <div className="p-4 space-y-3">
                    <div className="h-5 w-2/3 bg-[var(--muted)] rounded" />
                    <div className="h-4 w-1/2 bg-[var(--muted)] rounded" />
                    <div className="h-7 w-1/3 bg-[var(--muted)] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : itemResults.length === 0 ? (
            itemEmptyMessage ? (
              <p className="text-[var(--muted-foreground)]">{itemEmptyMessage}</p>
            ) : itemQuery.trim() ? (
              <p className="text-[var(--muted-foreground)]">No items found nearby for "{itemQuery}".</p>
            ) : (
              <p className="text-[var(--muted-foreground)]">No items found.</p>
            )
          ) : (
            <motion.div initial="hidden" animate="show" variants={gridVariants} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
              {itemResults.map((it) => (
                <motion.div key={it.id} variants={cardVariants} className="card card-interactive overflow-hidden">
                  <Link href={`/customer/getShops/${it.shop_id}/item/${it.id}`} className="block">
                    <div className="aspect-[4/3] bg-[var(--muted)] relative">
                      <img src={it.images?.[0]?.url || "/placeholder.png"} alt={it.name} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWishlist(it.id); }}
                        className="absolute top-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--card)]/90 border border-[var(--border)] shadow-sm hover:bg-[var(--accent)] transition-colors duration-150 z-10"
                        aria-pressed={wishlistIds.has(it.id)}
                      >
                        <Heart className={wishlistIds.has(it.id) ? "text-[var(--destructive)]" : "text-[var(--foreground)]"} fill={wishlistIds.has(it.id) ? "currentColor" : "none"} size={16} />
                      </button>
                    </div>
                    <div className="p-4">
                      <div className="mt-1 flex flex-wrap gap-2 min-h-[28px]">
                        {Array.isArray(it.category) && it.category.slice(0, 2).map((cat, i) => (
                          <span key={i} className="badge badge-muted">{cat}</span>
                        ))}
                      </div>
                      <h3 className="font-semibold text-[1.0625rem] mt-2 truncate">{it.name}</h3>
                      <p className="text-lg font-semibold tabular-nums text-[var(--foreground)] mt-1">₹{it.price}</p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        {shopsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-8">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card relative overflow-hidden motion-safe:animate-pulse">
                <div className="h-44 md:h-48 bg-[var(--muted)]" />
                <div className="p-4 space-y-3">
                  <div className="h-5 w-2/3 bg-[var(--muted)] rounded" />
                  <div className="h-4 w-1/2 bg-[var(--muted)] rounded" />
                  <div className="h-6 w-1/3 bg-[var(--muted)] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredShops.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center text-center border border-dashed border-[var(--input)] rounded-2xl p-10 bg-[var(--card)]">
            <div className="w-20 h-20 rounded-full bg-[var(--secondary)] flex items-center justify-center mb-4">
              <Store className="w-9 h-9 text-[var(--secondary-foreground)]" aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-semibold">No shops nearby</h2>
            <p className="mt-2 text-[var(--muted-foreground)] max-w-md">We couldn't find shops based on your current filters or location. Try adjusting filters or check again later.</p>
            <a href="/customer/getShops" className="btn btn-primary mt-6">
              Refresh
            </a>
          </div>
        ) : (
          <motion.div initial="hidden" animate="show" variants={gridVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-8" role="list" aria-label="Shops">
            <AnimatePresence>
              {filteredShops.map((shop, idx) => {
                const isInactive = shop.active === false;
                const cardInner = (
                  <motion.div whileTap={isInactive ? undefined : { scale: 0.99 }} className="overflow-hidden">
                    <div className="h-44 md:h-48 bg-[var(--muted)] overflow-hidden">
                      <img
                        src={shop.image?.url || "/placeholder.png"}
                        alt={shop.shop_name}
                        className={`w-full h-full object-cover object-center ${isInactive ? "grayscale opacity-70" : ""}`}
                      />
                    </div>

                    <div className="p-4 md:p-5">
                      {/* Stacked: the name, tags and footer previously shared one flex row, squeezing the name to "Fr…" */}
                      <div className="flex flex-col">
                        <div className="min-w-0">
                          <h3 className="text-[var(--card-foreground)] text-lg md:text-xl font-semibold truncate">
                            {shop.shop_name}
                          </h3>
                          <p className="text-sm text-[var(--muted-foreground)] mt-1 truncate">
                            {shop.address}
                          </p>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2">
                          {shop.category?.map((category, i) => {
                            const l = (category || "").toLowerCase();
                            const isHighlight = l.includes("popular") || l.includes("featured") || l.includes("best");
                            return (
                              <span
                                key={i}
                                className={`badge ${isHighlight ? "badge-highlight" : "badge-muted"}`}
                              >
                                {category}
                              </span>
                            );
                          })}
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="flex -space-x-2">
                              {Array.from({ length: Math.min(3, shop.memberAvatars?.length || 0) }).map((_, aIdx) => (
                                <img
                                  key={aIdx}
                                  src={shop.memberAvatars[aIdx]}
                                  alt="member"
                                  className="w-7 h-7 rounded-full border-2 border-[var(--card)]"
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );

                return (
                  <motion.div
                    key={shop.id}
                    variants={cardVariants}
                    initial="hidden"
                    animate="show"
                    transition={{ delay: Math.min(idx, 8) * 0.03 }}
                    aria-disabled={isInactive}
                    className={`card relative overflow-hidden ${
                      isInactive ? "opacity-75 cursor-not-allowed" : "card-interactive"
                    }`}
                  >
                    {isInactive && (
                      <>
                        <div className="absolute inset-0 z-20 bg-[var(--muted)]/55 pointer-events-none" />
                        <div className="badge badge-muted absolute left-3 top-3 z-30 border border-[var(--border)] shadow-sm">
                          Currently Unavailable
                        </div>
                      </>
                    )}

                    {isInactive ? (
                      <span aria-hidden="true" className="absolute top-3 right-3 z-10 inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--card)]/80 border border-[var(--border)] opacity-60">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="w-4 h-4">
                          <circle cx="12" cy="12" r="9" />
                          <path d="M12 8h.01" />
                          <path d="M11 12h1v4h1" />
                        </svg>
                      </span>
                    ) : (
                      <Link href={`/customer/getShops/${shop.id}/about`} aria-label="Shop details" className="absolute top-3 right-3 z-10 inline-flex items-center justify-center w-9 h-9 rounded-full bg-[var(--card)]/90 border border-[var(--border)] shadow-sm hover:bg-[var(--accent)] transition-colors duration-150">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="w-4 h-4">
                          <circle cx="12" cy="12" r="9" />
                          <path d="M12 8h.01" />
                          <path d="M11 12h1v4h1" />
                        </svg>
                      </Link>
                    )}

                    {isInactive ? (
                      <div className="block" aria-disabled="true">{cardInner}</div>
                    ) : (
                      <Link href={`/customer/getShops/${shop.id}`} className="block">
                        {cardInner}
                      </Link>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </div>
    {showLocationPrompt && isMounted && createPortal(
      <div className="modal-backdrop flex items-center justify-center p-4">
        <div ref={locationModalRef} role="dialog" aria-modal="true" aria-labelledby="location-modal-title" tabIndex={-1} className="modal-panel max-w-md w-full p-6 flex flex-col gap-5 relative">
          {location && (
            <button
              onClick={() => setShowLocationPrompt(false)}
              className="icon-btn absolute right-3 top-3"
              aria-label="Close"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
          <div className="text-center">
            <h2 id="location-modal-title" className="font-display text-2xl font-semibold text-[var(--foreground)]">Select Your Location</h2>
            <p className="text-sm text-[var(--muted-foreground)] mt-2">
              We need your location to show shops and products near you.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <button
              onClick={handleGeolocation}
              disabled={isDetectingLocation}
              className="btn btn-lg btn-primary btn-block"
            >
              {isDetectingLocation ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Detecting Location...
                </>
              ) : (
                "Use Browser Location"
              )}
            </button>
            {locationError ? (
              <p role="alert" className="rounded-[var(--radius-md)] bg-[var(--destructive-soft)] px-3 py-2 text-sm text-[var(--destructive-soft-foreground)]">
                {locationError}
              </p>
            ) : null}

            <div className="text-xs text-[var(--muted-foreground)] font-semibold uppercase tracking-[0.08em] text-center my-1">
              Or Select an Indian City
            </div>

            <div className="relative">
              <select
                onChange={(e) => {
                  if (!e.target.value) return;
                  const [lat, lng] = e.target.value.split(",").map(Number);
                  const loc = { latitude: lat, longitude: lng };
                  localStorage.setItem("userLocation", JSON.stringify(loc));
                  setLocation(loc);
                  setShowLocationPrompt(false);
                }}
                defaultValue=""
                className="input w-full text-sm font-medium cursor-pointer"
              >
                <option value="" disabled>Select a city...</option>
                <option value="19.0760,72.8777">Mumbai</option>
                <option value="28.6139,77.2090">Delhi</option>
                <option value="12.9716,77.5946">Bengaluru</option>
                <option value="17.3850,78.4867">Hyderabad</option>
                <option value="13.0827,80.2707">Chennai</option>
                <option value="22.5726,88.3639">Kolkata</option>
                <option value="18.5204,73.8567">Pune</option>
                <option value="23.0225,72.5714">Ahmedabad</option>
              </select>
            </div>

            {savedAddresses.length > 0 && (
              <>
                <div className="text-xs text-[var(--muted-foreground)] font-semibold uppercase tracking-[0.08em] text-center my-1">
                  Or Use a Saved Address
                </div>
                <div className="max-h-40 overflow-y-auto flex flex-col gap-2 pr-1">
                  {savedAddresses.map((addr) => {
                    const lat = Number(addr.location?.lat ?? addr.location?.latitude);
                    const lng = Number(addr.location?.long ?? addr.location?.longitude ?? addr.location?.lng);
                    if (isNaN(lat) || isNaN(lng)) return null;
                    return (
                      <button
                        key={addr.id}
                        onClick={() => {
                          const loc = { latitude: lat, longitude: lng };
                          localStorage.setItem("userLocation", JSON.stringify(loc));
                          setLocation(loc);
                          setShowLocationPrompt(false);
                        }}
                        className="w-full text-left p-3 rounded-[var(--radius-md)] border border-[var(--border)] hover:bg-[var(--accent)] hover:border-[var(--input)] transition-colors duration-150 text-sm flex flex-col"
                      >
                        <span className="font-semibold text-[var(--foreground)]">{addr.title}</span>
                        <span className="text-xs text-[var(--muted-foreground)] truncate">{addr.address}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>,
      document.body
    )}
  </>
  );
}
export default function CustomerDashboard() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[var(--border)] border-t-[var(--primary)] rounded-full animate-spin" />
      </div>
    );
  }

  return <CustomerDashboardContent />;
}
