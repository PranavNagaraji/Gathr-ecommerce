"use client";

import { useEffect, useState } from "react";
import { useUser, useAuth } from "@clerk/nextjs";
import axios from "axios";
import { ChevronDown, ChevronUp } from "lucide-react";

const AllOrders = () => {
  const { user } = useUser();
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

  const [orders, setOrders] = useState([]);
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit] = useState(8);
  const [total, setTotal] = useState(0);

  const getShortAddress = (addr) => {
    if (!addr) return '-';
    if (addr.address) {
      const parts = addr.address.split(',').map(s => s.trim()).filter(Boolean);
      if (parts.length > 1) {
        if (/^\d+$/.test(parts[0]) || parts[0].length <= 3) {
          return parts.slice(0, 2).join(', ');
        }
        return parts[0];
      }
      return addr.address;
    }
    return '-';
  };

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user) return;

    const fetchOrders = async () => {
      try {
        const token = await getToken();
        setLoading(true);
        const res = await axios.get(
          `${API_URL}/api/merchant/get_all_carts/${user.id}?page=${page}&limit=${limit}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const carts = res.data.carts || [];
        carts.forEach(order => {
          console.log(`[DEBUG] All Order ID: ${order.id}, Cart ID: ${order.cart_id}`);
        });
        setOrders(carts);
        setTotal(res.data.total || 0);
      } catch (err) {
        console.error("Error fetching orders:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [isLoaded, isSignedIn, user, getToken, API_URL, page, limit]);

  const toggleExpand = (id) => {
    setExpandedOrder(expandedOrder === id ? null : id);
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <div className="skeleton h-8 w-48 mb-6" />
        <div className="space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card p-4 motion-safe:animate-pulse">
              <div className="flex justify-between items-center">
                <div className="space-y-2">
                  <div className="h-5 w-40 bg-[var(--muted)] rounded" />
                  <div className="h-3 w-28 bg-[var(--muted)] rounded" />
                </div>
                <div className="h-5 w-5 bg-[var(--muted)] rounded-full" />
              </div>
              <div className="mt-4 space-y-2">
                <div className="h-3 w-full bg-[var(--muted)] rounded" />
                <div className="h-3 w-5/6 bg-[var(--muted)] rounded" />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex items-center justify-center gap-3">
          <div className="h-8 w-16 bg-[var(--muted)] rounded" />
          <div className="h-4 w-32 bg-[var(--muted)] rounded" />
          <div className="h-8 w-16 bg-[var(--muted)] rounded" />
        </div>
      </div>
    );
  }

  if (!orders.length) {
    return (
      <div className="max-w-5xl mx-auto mt-10 p-10 text-center text-[var(--muted-foreground)] border border-dashed border-[var(--input)] rounded-2xl bg-[var(--card)]">
        No orders found.
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-4">
      <h1 className="font-display text-3xl font-semibold tracking-tight mb-4">Orders</h1>

      {orders.map((order) => (
        <div
          key={order.id}
          className="card p-4"
        >
          <div
            className="flex justify-between items-center cursor-pointer rounded-lg"
            role="button"
            tabIndex={0}
            aria-expanded={expandedOrder === order.id}
            onClick={() => toggleExpand(order.id)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleExpand(order.id); } }}
          >
            <div>
              <p className="font-semibold text-lg text-[var(--card-foreground)]">
                Order <span className="font-mono tabular-nums">#{order.id}</span> —{" "}
                <span className="text-sm text-[var(--muted-foreground)]">
                  {new Date(order.created_at).toLocaleString()}
                </span>
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                <span className="badge badge-muted uppercase">{order.payment_method}</span>
                <span className={`badge ${['paid', 'success'].includes(String(order.payment_status).toLowerCase()) ? 'badge-success' : String(order.payment_status).toLowerCase() === 'pending' ? 'badge-warning' : String(order.payment_status).toLowerCase() === 'refunded' ? 'badge-info' : 'badge-destructive'}`}>
                  Payment: {order.payment_status}
                </span>
                {order.status && (
                  <span className={`badge ${({ ordered: 'badge-info', pending: 'badge-warning', accepted: 'badge-secondary', picked_up: 'badge-highlight', ontheway: 'badge-primary', delivered: 'badge-success', cancelled: 'badge-destructive' })[String(order.status).toLowerCase().replace(/'/g, '')] || 'badge-muted'}`}>
                    Status: {String(order.status).toLowerCase().replace(/'/g, '') === 'ontheway' ? 'On the way' : order.status}
                  </span>
                )}
              </div>
            </div>
            {expandedOrder === order.id ? (
              <ChevronUp className="text-[var(--muted-foreground)]" aria-hidden="true" />
            ) : (
              <ChevronDown className="text-[var(--muted-foreground)]" aria-hidden="true" />
            )}
          </div>

          {expandedOrder === order.id && (
            <div className="mt-4 border-t border-[var(--border)] pt-4 space-y-4">
              {/* 🛒 Cart Items */}
              <div>
                <h3 className="font-medium mb-2 text-[var(--card-foreground)]">Items:</h3>
                {order.Cart?.Cart_items?.length ? (
                  <div className="space-y-3">
                    {order.Cart.Cart_items.map((ci) => (
                      <div
                        key={ci.id}
                        className="flex items-center gap-3 border border-[var(--border)] rounded-xl p-3"
                      >
                        <img
                          src={ci.Items?.images?.[0]?.url}
                          alt={ci.Items?.name}
                          className="w-16 h-16 object-cover rounded-lg"
                        />
                        <div className="flex-1">
                          <p className="font-medium text-[var(--card-foreground)]">
                            {ci.Items?.name}
                          </p>
                          <p className="text-sm text-[var(--muted-foreground)]">
                            Qty: {ci.quantity} × ₹{ci.Items?.price}
                          </p>
                          <p className="text-sm text-[var(--card-foreground)]/90">
                            Total: ₹{ci.quantity * ci.Items?.price}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[var(--muted-foreground)] text-sm">No items found.</p>
                )}
              </div>

              {/* 👤 Carrier Details */}
              <div>
                <h3 className="font-medium mb-2 text-[var(--card-foreground)]">Carrier:</h3>
                {order.Users ? (
                  <div className="rounded-xl p-3 text-sm bg-[var(--muted)] text-[var(--card-foreground)] border border-[var(--border)]">
                    <p>
                      <span className="font-medium">ID:</span> {order.Users.id}
                    </p>
                    {order.Users.full_name && (
                      <p><span className="font-medium">Name:</span> {order.Users.full_name}</p>
                    )}
                    {order.Users.username && !order.Users.full_name && (
                      <p><span className="font-medium">Username:</span> {order.Users.username}</p>
                    )}
                    {order.Users.email && (
                      <p><span className="font-medium">Email:</span> {order.Users.email}</p>
                    )}
                    {order.Users.mobile_no && (
                      <p><span className="font-medium">Mobile:</span> {order.Users.mobile_no}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-[var(--muted-foreground)] text-sm">No carrier assigned yet.</p>
                )}
              </div>

              {/* 📦 Address */}
              <div>
                <h3 className="font-medium mb-2 text-[var(--card-foreground)]">Delivery Address:</h3>
                {order.Addresses ? (
                  <div className="rounded-xl p-3 text-sm bg-[var(--muted)] text-[var(--card-foreground)] border border-[var(--border)]">
                    <p>
                      <span className="font-medium">{getShortAddress(order.Addresses)}</span>
                    </p>
                    <p>{order.Addresses.address}</p>
                    {order.Addresses.mobile_no && (
                      <p>📞 {order.Addresses.mobile_no}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-[var(--muted-foreground)] text-sm">No address available.</p>
                )}
              </div>

              {/* 💰 Payment */}
              <div>
                <h3 className="font-medium mb-2 text-[var(--card-foreground)]">Payment Details:</h3>
                <p className="text-sm text-[var(--card-foreground)]/90">
                  Amount Paid: ₹{order.amount_paid}
                </p>
                <p className="text-sm text-[var(--card-foreground)]/90">Payment Status: {order.payment_status}</p>
                {order.status && (
                  <p className="text-sm text-[var(--card-foreground)]/90">Order Status: {order.status}</p>
                )}
              </div>
            </div>
          )}
        </div>
      ))}

      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          className="btn btn-sm btn-outline"
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page <= 1 || loading}
        >
          Prev
        </button>
        <span className="text-sm text-[var(--muted-foreground)]">
          Page {page} of {Math.max(1, Math.ceil(total / limit))}
        </span>
        <button
          className="btn btn-sm btn-outline"
          onClick={() => setPage((p) => p + 1)}
          disabled={loading || page >= Math.max(1, Math.ceil(total / limit))}
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default AllOrders;
