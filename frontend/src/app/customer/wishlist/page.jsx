"use client";

import { useAuth, useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, ShoppingCart, ArrowLeft } from "lucide-react";
import { toast } from "react-hot-toast";
import ShopConflictModal from "@/components/ui/ShopConflictModal";

export default function WishlistPage() {
  const { isSignedIn, user } = useUser();
  const { getToken } = useAuth();
  const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

  

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [shopConflictModal, setShopConflictModal] = useState(false);
  const [conflictItem, setConflictItem] = useState(null);
  const [clearCartBusy, setClearCartBusy] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // Load wishlist and hydrate with item details
  useEffect(() => {
    const loadWishlist = async () => {
      if (!isSignedIn || !user?.id) {
        setItems([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const token = await getToken();
        const res = await axios.post(
          `${API_URL}/api/customer/wishlist/list`,
          { clerkId: user.id },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setItems((res?.data?.items || []).filter(Boolean));
      } catch (e) {
        console.error("Failed to load wishlist", e);
        setItems([]);
      } finally {
        setLoading(false);
      }
    };

    loadWishlist();
  }, [isSignedIn, user?.id, API_URL, getToken]);

  const removeFromWishlist = async (itemId) => {
    if (!user?.id) return;
    try {
      const token = await getToken();
      await axios.post(
        `${API_URL}/api/customer/wishlist/remove`,
        { clerkId: user.id, itemId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setItems((prev) => prev.filter((i) => i.id !== itemId));
      window.dispatchEvent(new CustomEvent("wishlist:changed", { detail: { delta: -1 } }));
      toast.success("Removed from wishlist");
    } catch (e) {
      console.error("Failed to remove from wishlist", e);
      toast.error("Failed to remove");
    }
  };

  const addToCart = async (itemId) => {
    if (!user) {
      toast.error("Please sign in to add items to cart");
      return;
    }
    try {
      const token = await getToken();
      const res = await axios.post(
        `${API_URL}/api/customer/addToCart`,
        { itemId, quantity: 1, clerkId: user.id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res?.data?.message === "Not enough stock available") {
        toast.error("Not enough stock available");
      } else {
        toast.success("Added to cart");
        if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('cart:changed'));
      }
    } catch (e) {
      const msg = e?.response?.data?.message || "Failed to add to cart";
      if (msg.includes("Cannot add items from different shops")) {
        setConflictItem({ itemId, quantity: 1 });
        setShopConflictModal(true);
        return;
      }
      toast.error(msg);
    }
  };

  const handleClearCartAndAdd = async () => {
    if (!user || clearCartBusy || !conflictItem) return;
    setClearCartBusy(true);
    try {
      const token = await getToken();
      await axios.post(
        `${API_URL}/api/customer/clearCart`,
        { clerkId: user.id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('cart:changed'));
      const res = await axios.post(
        `${API_URL}/api/customer/addToCart`,
        { itemId: conflictItem.itemId, quantity: conflictItem.quantity, clerkId: user.id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setShopConflictModal(false);
      if (res?.data?.message === "Not enough stock available") {
        toast.error("Not enough stock available");
      } else {
        toast.success("Cart cleared, item added");
        if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('cart:changed'));
      }
    } catch (err) {
      console.error("Failed to clear cart and add item:", err);
      setShopConflictModal(false);
      toast.error("Failed to clear cart and add item. Please try again.");
    } finally {
      setClearCartBusy(false);
      setConflictItem(null);
    }
  };

  const gridVariants = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
  const cardVariants = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] px-4 sm:px-6 lg:px-8 py-10">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center gap-4 mb-6">
            <Link href="/customer/getShops" aria-label="Back to shops" className="icon-btn">
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </Link>
            <div>
              <h1 className="font-display font-semibold text-4xl sm:text-5xl leading-[1.08] tracking-[-0.015em]">Your Wishlist</h1>
              <p className="mt-2 text-[var(--muted-foreground)]">Save items you love and add them to cart anytime.</p>
            </div>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 motion-safe:animate-pulse">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="card overflow-hidden">
                <div className="h-48 bg-[var(--muted)]" />
                <div className="p-4 space-y-3">
                  <div className="h-5 w-2/3 bg-[var(--muted)] rounded" />
                  <div className="h-4 w-1/2 bg-[var(--muted)] rounded" />
                  <div className="h-8 w-full bg-[var(--muted)] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-[var(--input)] rounded-2xl bg-[var(--card)]">
            <div className="mx-auto mb-4 grid h-20 w-20 place-items-center rounded-full bg-[var(--secondary)]">
              <Heart className="h-9 w-9 text-[var(--secondary-foreground)]" aria-hidden="true" />
            </div>
            <h3 className="text-2xl font-semibold mb-2">Your wishlist is empty</h3>
            <p className="text-[var(--muted-foreground)] mb-8">Browse shops and add items to your wishlist by clicking the heart icon.</p>
            <Link href="/customer/getShops" className="btn btn-lg btn-primary">
              Explore Shops
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-8">
              <p className="text-[var(--muted-foreground)]">
                {items.length} {items.length === 1 ? 'item' : 'items'} in your wishlist
              </p>
            </div>
            
            <motion.div initial="hidden" animate="show" variants={gridVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              <AnimatePresence>
                {items.map((item) => (
                  <motion.div 
                    key={item.id} 
                    variants={cardVariants}
                    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                    className="card card-interactive overflow-hidden"
                  >
                    <Link href={`/customer/getShops/${item.shop_id}/item/${item.id}`}>
                      <div className="h-48 bg-[var(--muted)] overflow-hidden">
                        <img 
                          src={item.images?.[0]?.url || "/placeholder.png"} 
                          alt={item.name} 
                          className="w-full h-full object-cover" 
                        />
                      </div>
                    </Link>
                    
                    <div className="p-4">
                      <div className="mb-3">
                        <Link href={`/customer/getShops/${item.shop_id}/item/${item.id}`}>
                          <h3 className="text-lg font-semibold hover:text-[var(--primary)] transition-colors line-clamp-1">
                            {item.name}
                          </h3>
                        </Link>
                        <p className="text-sm text-[var(--muted-foreground)] mt-1 line-clamp-2">
                          {item.description}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-lg font-semibold tabular-nums text-[var(--foreground)]">
                            ₹{item.price}
                          </span>
                          {item.category && item.category.length > 0 && (
                            <span className="badge badge-muted">
                              {item.category[0]}
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => addToCart(item.id)} 
                          className="btn btn-primary flex-1"
                        >
                          <ShoppingCart size={16} /> 
                          Add to Cart
                        </button>
                        <button 
                          onClick={() => removeFromWishlist(item.id)} 
                          className="grid h-11 w-11 place-items-center rounded-[var(--radius-md)] border border-[var(--input)] text-[var(--destructive)] hover:bg-[var(--destructive-soft)] transition-colors duration-150"
                          title="Remove from wishlist"
                          aria-label="Remove from wishlist"
                        >
                          <Heart size={16} fill="currentColor" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          </>
        )}
      </div>

      {/* Shop Conflict Modal — rendered via portal so it sits at document root */}
      <ShopConflictModal
        open={mounted && shopConflictModal}
        busy={clearCartBusy}
        onConfirm={handleClearCartAndAdd}
        onCancel={() => setShopConflictModal(false)}
      />
    </div>
  );
}