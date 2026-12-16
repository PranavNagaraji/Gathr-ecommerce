'use client';

import { useEffect, useRef, useState } from 'react';
import { useUser, useAuth } from '@clerk/nextjs';
import axios from 'axios';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import DeliveryRouteMap from '../../../../components/DeliveryRouteMap';
import { toast } from 'react-hot-toast';
import { io } from 'socket.io-client';

export default function AssignedDeliveryDetail() {
  const { user } = useUser();
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const params = useParams();
  const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

  const [order, setOrder] = useState(null);
  const [loadError, setLoadError] = useState(''); // set when the order can't be shown, so we stop "Loading…"
  const [carrierLocation, setCarrierLocation] = useState(null);
  const socketRef = useRef(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState([]);
  const getChatKey = (oid) => (oid ? `chat_${oid}` : null);
  
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('chatOpen');
      if (saved) setChatOpen(saved === 'true');
    } catch {}
  }, []);

  const toggleChat = () => {
    setChatOpen(v => {
      const next = !v;
      try { localStorage.setItem('chatOpen', String(next)); } catch {}
      return next;
    });
  };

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

  const UserAvatar = ({ userObject, sizeClass = "w-10 h-10 text-sm" }) => {
    const url = userObject?.delivery_details?.profile?.url || userObject?.profile_image || userObject?.imageUrl;
    if (url && url !== '/avatar.svg') {
      return (
        <img
          src={url}
          alt="Profile"
          className={`${sizeClass} rounded-full object-cover border border-[var(--border)]`}
        />
      );
    }
    const first = userObject?.first_name || userObject?.firstName || '';
    const last = userObject?.last_name || userObject?.lastName || '';
    let initials = (first.charAt(0) + last.charAt(0)).toUpperCase();
    if (!initials) {
      const name = userObject?.fullName || userObject?.full_name || userObject?.username || '?';
      initials = name.charAt(0).toUpperCase();
    }
    return (
      <div className={`${sizeClass} rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center font-bold uppercase border border-[var(--border)]`}>
        {initials}
      </div>
    );
  };

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user) return;

    const fetchOrders = async () => {
      try {
        const token = await getToken();
        const res = await axios.post(
          `${API_URL}/api/delivery/getOntheWay`,
          { clerkId: user.id },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const list = res.data.ShopsAndAddresses || [];
        const found = list.find((o) => String(o.id) === String(params.order_id));
        if (found) {
          setOrder(found);
        } else {
          setLoadError('This order isn’t one of your active deliveries. It may already be delivered or assigned to someone else.');
        }
      } catch (err) {
        console.error(err);
        setLoadError('Couldn’t load this delivery. Check your connection and try again.');
      }
    };

    const getCarrierLocation = () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            setCarrierLocation({ lat: latitude, lng: longitude });
          },
          () => {
            setCarrierLocation({ lat: 15.750366871923427, lng: 78.03934675615315 });
          }
        );
      } else {
        setCarrierLocation({ lat: 15.750366871923427, lng: 78.03934675615315 });
      }
    };

    fetchOrders();
    getCarrierLocation();
  }, [user, isLoaded, isSignedIn, params.order_id, API_URL, getToken]);

  // Init socket once order is known
  useEffect(() => {
    if (!order || !API_URL) return;
    if (socketRef.current) return;
    const s = io(API_URL, { withCredentials: true, transports: ['websocket', 'polling'] });
    socketRef.current = s;
    s.emit('room:join', { orderId: order.id, role: 'carrier', name: user?.fullName || '' });
    s.on('chat:message', (msg) => {
      setMessages((prev) => [...prev.slice(-199), msg]);
      if (!chatOpen) {
        toast.success('New message from customer');
        setChatOpen(true);
      }
    });
    s.on('chat:history', (history) => {
      setMessages(history);
    });
    return () => { s.disconnect(); socketRef.current = null; };
  }, [order?.id, API_URL, user?.fullName, chatOpen]);

  // Periodically publish carrier live location while on this page
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user) return;
    let timerId;
    const pushLocation = async (lat, long) => {
      try {
        const token = await getToken();
        await axios.post(
          `${API_URL}/api/delivery/updateLocation`,
          { clerkId: user.id, lat, long },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      } catch (_) { }
      // Also emit via socket if available
      if (socketRef.current && order?.id) {
        socketRef.current.emit('location:update', { orderId: order.id, lat, long });
      }
    };
    const tick = () => {
      if (!('geolocation' in navigator)) return;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setCarrierLocation({ lat: latitude, lng: longitude });
          pushLocation(latitude, longitude);
        },
        () => {
          // ignore
        },
        { enableHighAccuracy: true, maximumAge: 3000, timeout: 8000 }
      );
    };
    // fire immediately and then every 5s
    tick();
    timerId = window.setInterval(tick, 5000);
    return () => { if (timerId) window.clearInterval(timerId); };
  }, [isLoaded, isSignedIn, user, getToken, API_URL, order?.id]);

  const sendMessage = () => {
    const text = chatInput.trim();
    if (!text || !socketRef.current || !order) return;
    const msg = { orderId: order.id, from: 'carrier', text, name: user?.fullName || '' };
    socketRef.current.emit('chat:message', msg);
    setMessages((prev) => [...prev.slice(-199), { ...msg, ts: Date.now() }]);
    setChatInput('');
  };

  const handleComplete = async () => {
    if (!order) return;
    try {
      const token = await getToken();
      const res = await axios.post(
        `${API_URL}/api/delivery/completeDelivery`,
        { orderId: order.id, clerkId: user.id },
        { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
      );
      toast.success(res.data.message || 'Delivery completed');
      // Clear chat memory for this order
      router.push('/carrier/assignedDeliveries');
    } catch (error) {
      console.error('Error completing delivery:', error);
      toast.error('Failed to complete delivery');
    }
  };

  const shortId = order ? String(order.id || '').slice(-6).toUpperCase() : '';

  return (
    <div className="min-h-screen p-4 md:p-8 bg-[var(--background)] text-[var(--foreground)]">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
            {order ? <>Order <span className="font-mono tabular-nums">#{shortId}</span></> : loadError ? <>Order <span className="font-mono tabular-nums">#{params.order_id}</span></> : 'Loading...'}
          </h1>
          {order && (
            <span className={`badge capitalize text-sm px-3 py-1 ${({ ordered: 'badge-info', pending: 'badge-warning', accepted: 'badge-secondary', picked_up: 'badge-highlight', ontheway: 'badge-primary', delivered: 'badge-success', cancelled: 'badge-destructive' })[String(order.status || '').toLowerCase().replace(/'/g, '')] || 'badge-muted'}`}>
              {String(order.status || '').toLowerCase().replace(/'/g, '') === 'ontheway' ? 'On the way' : String(order.status || '').toLowerCase() === 'picked_up' ? 'Picked up' : order.status}
            </span>
          )}
        </div>

        {!order && !loadError && <p className="text-[var(--muted-foreground)]">Loading order details...</p>}
        {!order && loadError && (
          <div className="card p-6 max-w-lg">
            <h2 className="text-lg font-semibold">Delivery not available</h2>
            <p className="mt-1 text-[var(--muted-foreground)]">{loadError}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/carrier/assignedDeliveries" className="btn btn-primary">Assigned deliveries</Link>
              <Link href="/carrier/deliveryHistory" className="btn btn-outline">Delivery history</Link>
            </div>
          </div>
        )}

        {order && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* Map & Chat section (2/3 width) */}
            <div className="lg:col-span-2 space-y-6">
              {carrierLocation && (
                <div className="rounded-xl">
                  <DeliveryRouteMap
                    carrierLocation={carrierLocation}
                    shopLocation={order.Shops?.Location}
                    deliveryLocation={order.Addresses?.location}
                    selectedOrder={order}
                    onDeliveryComplete={handleComplete}
                  />
                </div>
              )}

              <div className="space-y-4">
                <button
                  onClick={toggleChat}
                  className="btn btn-lg btn-ink w-full md:w-auto"
                >
                  {chatOpen ? 'Hide Chat' : 'Chat with Customer'}
                </button>

                {chatOpen && (
                  <div className="card">
                    <div className="max-h-64 overflow-y-auto p-4 flex flex-col gap-3">
                      {messages.length === 0 && (
                        <p className="text-sm text-[var(--muted-foreground)] text-center py-4">
                          Send a message to update the customer.
                        </p>
                      )}
                      {messages.map((m, i) => {
                        const me = m.from === 'carrier';
                        return (
                          <div key={i} className={`flex ${me ? 'justify-end' : 'justify-start'}`}>
                            <div
                              className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm shadow-sm ${me
                                ? 'bg-[var(--primary)] text-[var(--primary-foreground)] rounded-br-none'
                                : 'bg-[var(--muted)] text-[var(--foreground)] rounded-bl-none'
                                }`}
                            >
                              {m.text}
                            </div>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>
                    <div className="flex items-center gap-2 p-3 border-t border-[var(--border)]">
                      <input
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') sendMessage();
                        }}
                        placeholder="Type a message..."
                        className="input flex-1 text-sm"
                      />
                      <button
                        onClick={sendMessage}
                        className="btn btn-primary"
                      >
                        Send
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Info details panel (1/3 width) */}
            <div className="space-y-6">
              <div className="card p-6 space-y-6">
                {/* Customer Details */}
                <div className="space-y-3">
                  <h3 className="eyebrow">
                    Customer Details
                  </h3>
                  <div className="flex items-center gap-3">
                    <UserAvatar userObject={order.Users} sizeClass="w-10 h-10 text-sm" />
                    <div>
                      <span className="text-xs text-[var(--muted-foreground)] block">Name</span>
                      <span className="text-sm font-semibold text-[var(--foreground)]">
                        {[order.Users?.first_name, order.Users?.last_name].filter(Boolean).join(' ') ||
                          order.Users?.fullName ||
                          order.Users?.firstName ||
                          order.Users?.username ||
                          'Customer'}
                      </span>
                    </div>
                  </div>
                  <div>
                    <span className="text-xs text-[var(--muted-foreground)] block">Contact Phone</span>
                    <a
                      href={`tel:${order.Addresses?.mobile_no}`}
                      className="text-sm font-semibold text-[var(--primary)] hover:underline block"
                    >
                      {order.Addresses?.mobile_no || 'Not provided'}
                    </a>
                  </div>
                  <div>
                    <span className="text-xs text-[var(--muted-foreground)] block">Delivery Address</span>
                    <span className="text-sm font-semibold text-[var(--foreground)] block">
                      {getShortAddress(order.Addresses)}
                    </span>
                    <span className="text-sm text-[var(--muted-foreground)] block">
                      {order.Addresses?.address}
                    </span>
                  </div>
                </div>

                {/* Shop Details */}
                <div className="border-t border-[var(--border)] pt-5 space-y-3">
                  <h3 className="eyebrow">
                    Shop Details
                  </h3>
                  <div>
                    <span className="text-xs text-[var(--muted-foreground)] block">Shop Name</span>
                    <span className="text-sm font-semibold text-[var(--foreground)]">
                      {order.Shops?.shop_name}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-[var(--muted-foreground)] block">Address</span>
                    <span className="text-sm text-[var(--muted-foreground)]">
                      {order.Shops?.address}
                    </span>
                  </div>
                </div>

                {/* Order Items */}
                <div className="border-t border-[var(--border)] pt-5 space-y-3">
                  <h3 className="eyebrow">
                    Order Items
                  </h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {order.Cart?.Cart_items?.filter(item => String(item.order_id) === String(order.id)).map((item) => (
                      <div key={item.id} className="flex justify-between items-center text-sm gap-4">
                        <div className="truncate text-[var(--foreground)]">
                          <span className="font-semibold">{item.quantity}x</span> {item.Items?.name || 'Item'}
                        </div>
                        <div className="font-semibold shrink-0 text-[var(--muted-foreground)] tabular-nums">
                          ₹{(item.Items?.price || 0) * (item.quantity || 1)}
                        </div>
                      </div>
                    ))}
                    {(!order.Cart?.Cart_items || order.Cart.Cart_items.filter(item => String(item.order_id) === String(order.id)).length === 0) && (
                      <p className="text-xs text-[var(--muted-foreground)]">No items loaded</p>
                    )}
                  </div>
                  <div className="border-t border-[var(--border)] pt-4 flex justify-between items-center">
                    <span className="text-sm font-semibold text-[var(--foreground)]">Order Total</span>
                    <span className="text-xl font-semibold tabular-nums text-[var(--foreground)]">
                      ₹{order.amount_paid}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
