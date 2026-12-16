"use client";
import { useAuth, useUser } from "@clerk/nextjs";
import axios from "axios";
import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { reverseGeocode, searchAddress, distanceKm, MAX_DELIVERY_KM } from "@/lib/geo";
import 'leaflet/dist/leaflet.css';
// Leaflet must be loaded only on the client to avoid SSR 'window is not defined'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { Trash2, AlertTriangle, X, Phone, LocateFixed, Plus, CreditCard, Banknote, MapPinOff } from "lucide-react";
import useModalA11y from "@/components/ui/useModalA11y";
import { RAZORPAY_THEME_COLOR } from "@/components/theme/tokens";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/ui/Notification";
import AnimatedButton from "@/components/ui/AnimatedButton";

const containerStyle = {
  width: "100%",
  height: "150px",
};

const INACTIVE_SHOP_CART_MESSAGE =
  "Some items in your cart are from shops that are currently unavailable. Please remove them before proceeding.";

const CartItemsSummary = ({ cartItems, totalPrice, inactiveCartItems = [] }) => {
  if (!cartItems || cartItems.length === 0) return null;
  const inactiveItemIds = new Set(
    inactiveCartItems.map((item) => item.item_id).filter(Boolean).map(String)
  );

  return (
    <div className="card p-6">
      <h3 className="text-lg font-semibold mb-4 border-b border-[var(--border)] pb-2 flex items-center gap-2">
        🛒 Cart Items
      </h3>
      <div className="divide-y divide-[var(--border)]/60 max-h-80 overflow-y-auto pr-1">
        {cartItems.map((item, idx) => {
          const price = item.Items?.price || 0;
          const qty = item.quantity || 0;
          const lineTotal = price * qty;
          const itemId = item.item_id || item.Items?.id;
          const isUnavailable =
            item.Items?.shop_active === false || inactiveItemIds.has(String(itemId));
          return (
            <div
              key={idx}
              className={`my-1 flex items-center justify-between text-sm gap-4 rounded-[var(--radius-md)] py-3 transition-colors ${isUnavailable
                  ? "border border-[var(--destructive)]/30 bg-[var(--destructive-soft)] px-4"
                  : ""
                }`}
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium truncate text-[var(--foreground)]">{item.Items?.name}</p>
                <p className="text-xs text-[var(--muted-foreground)] mt-0.5 tabular-nums">
                  ₹{price.toLocaleString('en-IN')} × {qty}
                </p>
                {isUnavailable && (
                  <p className="text-xs font-semibold text-[var(--destructive-soft-foreground)] mt-1">
                    Currently unavailable
                  </p>
                )}
              </div>
              <span className="font-semibold flex-shrink-0 text-[var(--foreground)] tabular-nums">
                ₹{lineTotal.toLocaleString('en-IN')}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-4 pt-3 border-t border-[var(--border)] flex justify-between items-center font-semibold">
        <span className="text-sm">Items Total</span>
        <span className="text-base text-[var(--foreground)] tabular-nums">₹{totalPrice.toLocaleString('en-IN')}</span>
      </div>
    </div>
  );
};

const Checkout = () => {

  const leafletMapRef = useRef(null);
  const router = useRouter();
  const { user } = useUser();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
  const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const [checkOutDetails, setCheckOutDetails] = useState({});
  const [priceBreakdown, setPriceBreakdown] = useState(null);
  const [shopDetails, setShopDetails] = useState(null);
  const [inactiveCartItems, setInactiveCartItems] = useState([]);
  const [checkoutGuardError, setCheckoutGuardError] = useState("");
  const [checkingShopAvailability, setCheckingShopAvailability] = useState(false);

  const [addressToggle, setAddressToggle] = useState(false);
  const addressModalRef = useModalA11y(addressToggle, () => setAddressToggle(false));
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [addAddress, setAddAddress] = useState({
    title: "",
    address: "",
    location: { latitude: "", longitude: "" },
  });
  const [fetchingLocation, setFetchingLocation] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("");

  // Address search state
  const [addrSearchQuery, setAddrSearchQuery] = useState("");
  const [addrSearchResults, setAddrSearchResults] = useState([]);
  const [showAddrDropdown, setShowAddrDropdown] = useState(false);
  const addrSearchDebounceRef = useRef(null);

  // Straight-line distance from the shop to each saved address (null while the shop or
  // the address has no coordinates). Addresses beyond MAX_DELIVERY_KM can't be selected;
  // the server enforces the same limit when the order is placed.
  const shopLocation = shopDetails?.Location;
  const addressDistance = useMemo(() => {
    const byId = new Map();
    for (const a of addresses) byId.set(a.id, distanceKm(shopLocation, a.location));
    return byId;
  }, [addresses, shopLocation]);
  const isOutOfRange = useCallback((id) => {
    const d = addressDistance.get(id);
    return d != null && d > MAX_DELIVERY_KM;
  }, [addressDistance]);
  const deliverableAddresses = addresses.filter((a) => !isOutOfRange(a.id));
  const outOfRangeAddresses = addresses
    .filter((a) => isOutOfRange(a.id))
    .sort((a, b) => addressDistance.get(a.id) - addressDistance.get(b.id));

  // A default (or previously chosen) address may turn out to be too far once the shop loads
  useEffect(() => {
    if (selectedAddressId != null && isOutOfRange(selectedAddressId)) setSelectedAddressId(null);
  }, [selectedAddressId, isOutOfRange]);

  const applyInactiveGuard = useCallback((payload) => {
    const inactive = Array.isArray(payload?.inactiveCartItems)
      ? payload.inactiveCartItems
      : [];
    setInactiveCartItems(inactive);
    setCheckoutGuardError(inactive.length > 0 ? INACTIVE_SHOP_CART_MESSAGE : "");
    return inactive;
  }, []);

  const refreshCheckoutDetails = useCallback(async () => {
    if (!isLoaded || !isSignedIn || !user) {
      return { data: null, inactiveCartItems: [] };
    }

    const token = await getToken();
    const res = await axios.get(`${API_URL}/api/order/getCheckout/${user.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = res.data || {};
    setCheckOutDetails(data);
    const inactive = applyInactiveGuard(data);

    return { data, inactiveCartItems: inactive };
  }, [isLoaded, isSignedIn, user, getToken, API_URL, applyInactiveGuard]);

  useEffect(() => {
    let isMounted = true;
    if (typeof window === 'undefined') return;
    (async () => {
      try {
        const L = (await import('leaflet')).default;
        const defaultIcon = L.icon({
          iconUrl: markerIcon,
          iconRetinaUrl: markerIcon2x,
          shadowUrl: markerShadow,
          iconSize: [25, 41],
          iconAnchor: [12, 41],
          popupAnchor: [1, -34],
          shadowSize: [41, 41],
        });
        if (isMounted) {
          L.Marker.prototype.options.icon = defaultIcon;
        }
      } catch { }
    })();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user) return;

    const getAddresses = async () => {
      try {
        const token = await getToken();
        console.log(token);
        const res = await axios.get(
          `${API_URL}/api/customer/getAddressesByUser/${user.id}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        const data = res.data.addresses || [];
        setAddresses(data);

        const defaultAddr = data.find((a) => a.isDefault);
        if (defaultAddr) setSelectedAddressId(defaultAddr.id);
      } catch (error) {
        console.error("Error fetching addresses:", error);
      }
    };
    getAddresses();
    refreshCheckoutDetails().catch((error) => {
      console.error("Error fetching checkout details:", error);
    });

  }, [isLoaded, isSignedIn, user, getToken, API_URL, refreshCheckoutDetails]);

  // Fetch server-side price breakdown whenever an address is selected
  useEffect(() => {
    const fetchBreakdown = async () => {
      if (!isLoaded || !isSignedIn || !user) return;
      if (!selectedAddressId) {
        setPriceBreakdown(null);
        return;
      }
      const cId = checkOutDetails?.cart_id || checkOutDetails?.cartId;
      if (!cId) return;
      try {
        const token = await getToken();
        const res = await axios.post(
          `${API_URL}/api/order/price-breakdown`,
          { clerkId: user.id, addressId: selectedAddressId, cartId: cId },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setPriceBreakdown(res.data);
      } catch (e) {
        console.error('Failed to fetch price breakdown:', e.response?.data || e.message);
        setPriceBreakdown(null);
      }
    };
    fetchBreakdown();
  }, [selectedAddressId, isLoaded, isSignedIn, user, checkOutDetails]);

  useEffect(() => {
    const shopId = checkOutDetails?.shop_id || checkOutDetails?.shopId;
    if (!shopId) return;
    const fetchShop = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/customer/getShop/${shopId}`);
        setShopDetails(res.data.shop);
      } catch (e) {
        console.error("Error fetching shop details:", e);
      }
    };
    fetchShop();
  }, [checkOutDetails, API_URL]);

  const handleSelect = (id) => {
    if (isOutOfRange(id)) return;
    setSelectedAddressId(id);
  };

  const updateAddressFromCoords = async (lat, lng) => {
    setAddAddress((prev) => ({
      ...prev,
      location: { latitude: lat, longitude: lng },
    }));
    try {
      const addr = await reverseGeocode(lat, lng);
      if (addr) {
        setAddAddress((prev) => ({
          ...prev,
          address: addr,
          location: { latitude: lat, longitude: lng },
        }));
      }
    } catch {}
  };

  const handleFetchCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast.error("Geolocation is not supported by your browser.");
      return;
    }
    setFetchingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        try {
          const addr = await reverseGeocode(lat, lng);
          setAddAddress((prev) => ({
            ...prev,
            address: addr || `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
            location: { latitude: lat, longitude: lng },
          }));
        } catch {
          setAddAddress((prev) => ({
            ...prev,
            address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
            location: { latitude: lat, longitude: lng },
          }));
        } finally {
          setFetchingLocation(false);
          if (leafletMapRef.current) {
            leafletMapRef.current.setView([lat, lng], 15);
          }
        }
      },
      (error) => {
        setFetchingLocation(false);
        showToast.error("Failed to retrieve your location: " + error.message);
      },
      { timeout: 8000 }
    );
  };

  // Address search handlers
  const handleAddrSearchChange = (e) => {
    const q = e.target.value;
    setAddrSearchQuery(q);
    setAddAddress((p) => ({ ...p, address: q }));
    clearTimeout(addrSearchDebounceRef.current);
    if (q.trim().length < 3) {
      setAddrSearchResults([]);
      setShowAddrDropdown(false);
      return;
    }
    addrSearchDebounceRef.current = setTimeout(async () => {
      try {
        const results = await searchAddress(q);
        setAddrSearchResults(results);
        setShowAddrDropdown(results.length > 0);
      } catch {
        setAddrSearchResults([]);
        setShowAddrDropdown(false);
      }
    }, 400);
  };

  const handleAddrSearchSelect = (result) => {
    setShowAddrDropdown(false);
    setAddrSearchResults([]);
    setAddrSearchQuery(result.description);
    setAddAddress((prev) => ({
      ...prev,
      address: result.description,
      location: { latitude: result.lat, longitude: result.lng },
    }));
    if (leafletMapRef.current) {
      leafletMapRef.current.setView([result.lat, result.lng], 15);
    }
  };

  const handleAddAddress = async () => {
    const titleVal = addAddress.title?.trim() || "";
    const addressVal = addAddress.address?.trim() || "";
    const latVal = addAddress.location?.latitude;
    const lngVal = addAddress.location?.longitude;

    if (!titleVal) {
      showToast.error("Title field is missing.");
      return;
    }
    if (!addressVal) {
      showToast.error("Address field is missing.");
      return;
    }
    if (latVal === "" || lngVal === "" || latVal == null || lngVal == null) {
      showToast.error("Location coordinates are missing. Please pick a location on the map or search for an address.");
      return;
    }

    const duplicate = addresses.find(
      (addr) => addr.address.toLowerCase().trim() === addressVal.toLowerCase().trim()
    );
    if (duplicate) {
      showToast.warning(`The address already exists under the title "${duplicate.title}".`);
      return;
    }

    const duplicateTitle = addresses.find(
      (addr) => addr.title.toLowerCase().trim() === titleVal.toLowerCase().trim()
    );
    if (duplicateTitle) {
      showToast.warning(`An address with the title "${duplicateTitle.title}" already exists.`);
      return;
    }

    try {
      const token = await getToken();
      const result = await axios.post(
        `${API_URL}/api/customer/addAddress`,
        {
          title: titleVal,
          address: addressVal,
          location: {
            lat: Number(latVal),
            long: Number(lngVal),
          },
          desc: "",
          mobile: "",
          clerkId: user.id,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = result.data.address;
      setAddresses((prev) => [...prev, data]);
      setAddressToggle(false);
      setAddAddress({ title: "", address: "", location: { latitude: "", longitude: "" } });
      const newDistance = distanceKm(shopLocation, data?.location);
      if (newDistance != null && newDistance > MAX_DELIVERY_KM) {
        showToast.warning(`Address saved, but it's ${newDistance.toFixed(1)} km from the shop — outside the ${MAX_DELIVERY_KM} km delivery range.`);
      } else {
        setSelectedAddressId(data.id);
        showToast.success("Address added successfully!");
      }
    } catch (e) {
      console.error("Error adding address:", e);
    }
  };

  const handleDeleteAddress = async (id) => {
    const token = await getToken();
    await axios.post(`${API_URL}/api/customer/deleteAddress`, { clerkId: user.id, addressId: id }, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
  };

  const applyInactiveErrorResponse = useCallback((payload) => {
    const message = payload?.message || payload?.error;
    const inactive = Array.isArray(payload?.inactiveCartItems)
      ? payload.inactiveCartItems
      : [];

    if (message === INACTIVE_SHOP_CART_MESSAGE || inactive.length > 0) {
      setInactiveCartItems(inactive);
      setCheckoutGuardError(INACTIVE_SHOP_CART_MESSAGE);
      return true;
    }

    return false;
  }, []);

  const handleCheckOut = async () => {
    try {
      setCheckingShopAvailability(true);
      const { inactiveCartItems: latestInactiveItems } = await refreshCheckoutDetails();
      if (latestInactiveItems.length > 0) {
        return;
      }
    } catch (error) {
      console.error("Shop availability check failed:", error);
      setCheckoutGuardError("Unable to verify shop availability. Please try again.");
      return;
    } finally {
      setCheckingShopAvailability(false);
    }

    if (!selectedAddressId) {
      showToast.error("Please select a delivery address");
      return;
    }

    if (isOutOfRange(selectedAddressId) || (priceBreakdown && priceBreakdown.distanceKm > MAX_DELIVERY_KM)) {
      showToast.error(`Delivery address is outside the delivery range of ${MAX_DELIVERY_KM} km.`);
      return;
    }

    if (!paymentMethod) {
      showToast.error("Please select a payment method");
      return;
    }

    try {
      const token = await getToken();

      if (paymentMethod == "cod") {
        try {
          const token = await getToken();
          console.log(token);
          const payload = {
            clerkId: user.id,
            shop_id: checkOutDetails.shop_id || checkOutDetails.shopId,
            cart_id: checkOutDetails.cart_id || checkOutDetails.cartId,
            payment_method: "cod",
            amount: Number(priceBreakdown?.total ?? checkOutDetails.totalPrice ?? 0),
            address_id: selectedAddressId,
            payment_status: "pending",
          };

          console.log("COD payload:", payload);

          const response = await axios.post(`${API_URL}/api/order/placeOrder`, payload, {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          });

          console.log("COD Order result:", response.data);

          if (response.status === 200 || response.data.message === "Order placed successfully") {
            showToast.success("Order placed successfully");
            router.push("/customer/cart");
          } else {
            throw new Error("Unexpected response: " + JSON.stringify(response.data));
          }
        } catch (error) {
          console.error("COD Checkout Error:", error.response?.data || error.message);
          if (applyInactiveErrorResponse(error.response?.data)) {
            return;
          }
          showToast.error(
            error.response?.data?.message || "Failed to place COD order. Please try again."
          );
        }
      }
      else if (paymentMethod === "online") {
        // Handle Razorpay Online Payment
        // Step 1: Load Razorpay script
        const loadRazorpayScript = () => {
          return new Promise((resolve) => {
            const script = document.createElement("script");
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
          });
        };

        const scriptLoaded = await loadRazorpayScript();
        if (!scriptLoaded) {
          showToast.error("Razorpay SDK failed to load. Please check your connection.");
          return;
        }

        // Step 2: Create Razorpay order directly from active cart info
        const checkoutResponse = await axios.post(
          `${API_URL}/razorpay/create-checkout-session`,
          {
            clerkId: user.id,
            addressId: selectedAddressId
          },
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            }
          }
        );

        // Step 3: Open Razorpay checkout overlay
        const options = {
          key: checkoutResponse.data.key,
          amount: checkoutResponse.data.amount,
          currency: checkoutResponse.data.currency,
          name: checkoutResponse.data.name,
          description: checkoutResponse.data.description,
          order_id: checkoutResponse.data.order_id,
          handler: async function (response) {
            try {
              const verifyResponse = await axios.post(
                `${API_URL}/razorpay/verify-payment`,
                {
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_signature: response.razorpay_signature,
                  clerkId: user.id,
                  addressId: selectedAddressId,
                  cartId: checkOutDetails.cart_id || checkOutDetails.cartId
                },
                {
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                  },
                }
              );
              if (verifyResponse.data.success) {
                showToast.success("Payment successful!");
                router.push(`/payment-success?session_id=${response.razorpay_order_id}`);
              } else {
                showToast.error("Payment verification failed.");
                router.push("/payment-cancelled");
              }
            } catch (err) {
              console.error("Verification error:", err);
              if (applyInactiveErrorResponse(err.response?.data)) {
                return;
              }
              showToast.error("Verification failed.");
              router.push("/payment-cancelled");
            }
          },
          prefill: {
            name: user.fullName || "",
            email: user.primaryEmailAddress?.emailAddress || "",
          },
          theme: {
            color: RAZORPAY_THEME_COLOR,
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', function (response) {
          showToast.error("Payment failed: " + response.error.description);
          router.push("/payment-cancelled");
        });
        rzp.open();
      }
    } catch (error) {
      console.error("Checkout error:", error);
      if (applyInactiveErrorResponse(error.response?.data)) {
        return;
      }
      showToast.error("Failed to place order. Please try again.");
    }
  }

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] px-4 sm:px-6 lg:px-8 py-12 max-w-7xl mx-auto">
      <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Checkout</h1>
      {shopDetails ? (
        <p className="text-sm text-[var(--muted-foreground)] mt-2 mb-6 flex items-center gap-1.5 flex-wrap">
          <span>Ordering from</span>
          <span className="font-semibold text-[var(--foreground)]">{shopDetails.shop_name}</span>
          <span className="text-[var(--border)]">|</span>
          <span className="truncate">{shopDetails.address}</span>
        </p>
      ) : (
        <div className="h-6" />
      )}
      {checkoutGuardError && (
        <div role="alert" className="mb-6 rounded-xl border border-[var(--destructive)]/30 bg-[var(--destructive-soft)] px-5 py-4 text-sm font-medium text-[var(--destructive-soft-foreground)]">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{checkoutGuardError}</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Address + Payment */}
        <div className="lg:col-span-2 space-y-8">
          {/* Mobile Cart Items Summary */}
          <div className="block lg:hidden mb-6">
            <CartItemsSummary
              cartItems={checkOutDetails?.cartItems || []}
              totalPrice={priceBreakdown?.subtotal ?? checkOutDetails?.totalPrice ?? 0}
              inactiveCartItems={inactiveCartItems}
            />
          </div>

          <div className="card p-6">
            <div className="mb-4">
              <h2 className="text-xl font-semibold">Select a Shipping Address</h2>
              {shopDetails?.Location && (
                <p className="text-sm text-[var(--muted-foreground)] mt-1">
                  {shopDetails.shop_name || "This shop"} delivers within {MAX_DELIVERY_KM} km.
                </p>
              )}
            </div>

            {addresses.length > 0 && deliverableAddresses.length === 0 && (
              <div role="status" className="mb-4 flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-3 text-sm">
                <MapPinOff className="mt-0.5 h-4 w-4 shrink-0 text-[var(--muted-foreground)]" aria-hidden="true" />
                <span>None of your saved addresses are within {MAX_DELIVERY_KM} km of this shop. Add an address closer to it to place the order.</span>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-4" role="list" aria-label="Deliverable addresses">
              {deliverableAddresses.map((address) => {
                const isSelected = selectedAddressId === address.id;
                const isTooFar = isSelected && priceBreakdown && priceBreakdown.distanceKm > MAX_DELIVERY_KM;
                const km = addressDistance.get(address.id);
                return (
                  <label
                    key={address.id}
                    role="listitem"
                    className={`border rounded-xl p-4 cursor-pointer transition-[border-color,background-color,box-shadow] duration-150 ease-standard ${isSelected
                        ? isTooFar
                          ? "border-[var(--destructive)] bg-[var(--destructive-soft)] text-[var(--foreground)] ring-1 ring-inset ring-[var(--destructive)] font-medium"
                          : "border-[var(--primary)] bg-[var(--secondary)] text-[var(--foreground)] ring-1 ring-inset ring-[var(--primary)] font-medium"
                        : "border-[var(--border)] hover:border-[var(--input)] hover:bg-[var(--accent)] bg-[var(--card)] text-[var(--muted-foreground)]"
                      }`}
                  >
                    <div className="flex items-start gap-3 mb-3">
                      <input
                        type="radio"
                        name="address"
                        value={address.id}
                        checked={isSelected}
                        onChange={() => handleSelect(address.id)}
                        aria-label={address.title}
                        className="mt-1 accent-[var(--primary)]"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <div>
                            <p className="font-semibold text-base">{address.title}</p>
                            {isTooFar ? (
                              <span className="badge badge-destructive mt-1">
                                <AlertTriangle className="h-3 w-3" aria-hidden="true" /> Outside Delivery Range ({priceBreakdown.distanceKm.toFixed(1)} km)
                              </span>
                            ) : km != null ? (
                              <span className="badge badge-muted mt-1 tabular-nums">{km.toFixed(1)} km from shop</span>
                            ) : null}
                          </div>
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              handleDeleteAddress(address.id);
                            }}
                            className="grid h-9 w-9 place-items-center rounded-[var(--radius-md)] text-[var(--muted-foreground)] hover:text-[var(--destructive-soft-foreground)] hover:bg-[var(--destructive-soft)] transition-colors duration-150"
                            aria-label={`Delete address ${address.title}`}
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                        <p className={`text-sm mb-1 ${isSelected ? "text-[var(--foreground)]/85" : "text-[var(--muted-foreground)]"}`}>{address.address}</p>
                        {address.description && (
                          <p className={`text-xs mb-1 ${isSelected ? "text-[var(--foreground)]/75" : "text-[var(--muted-foreground)]"}`}>{address.description}</p>
                        )}
                        {address.mobile_no && (
                          <p className="text-sm flex items-center gap-1.5 mt-1.5 tabular-nums"><Phone className="h-3.5 w-3.5 text-[var(--muted-foreground)]" aria-hidden="true" /> {address.mobile_no}</p>
                        )}
                      </div>
                    </div>

                    {/* Map */}
                    {address.location?.lat && address.location?.long && (
                      <div className="rounded-lg overflow-hidden border border-[var(--border)] mt-3 relative z-0">
                        <MiniLeafletMap
                          style={containerStyle}
                          center={[address.location.lat, address.location.long]}
                          zoom={15}
                          marker={{ position: [address.location.lat, address.location.long], draggable: false }}
                        />
                      </div>
                    )}
                  </label>
                );
              })}
              <button
                onClick={() => setAddressToggle(!addressToggle)}
                className="min-h-[200px] border-2 border-dashed border-[var(--input)] rounded-xl flex flex-col items-center justify-center hover:bg-[var(--accent)] hover:border-[var(--primary)] transition-colors duration-150 group"
                aria-label="Add new address"
              >
                <div className="mb-2 grid h-12 w-12 place-items-center rounded-full bg-[var(--secondary)] text-[var(--secondary-foreground)] group-hover:bg-[var(--primary)] group-hover:text-[var(--primary-foreground)] transition-colors duration-150"><Plus className="h-6 w-6" aria-hidden="true" /></div>
                <span className="text-sm text-[var(--muted-foreground)] group-hover:text-[var(--foreground)] transition-colors">Add Address</span>
              </button>

              {addressToggle && (
                <div className="modal-backdrop flex items-center justify-center p-4">
                  <div ref={addressModalRef} role="dialog" aria-modal="true" aria-labelledby="checkout-address-title" tabIndex={-1} className="modal-panel p-6 w-full max-w-2xl relative space-y-4 max-h-[85vh] overflow-y-auto">
                    {/* Close button */}
                    <button
                      onClick={() => setAddressToggle(false)}
                      className="icon-btn absolute top-3 right-3"
                      aria-label="Close"
                    >
                      <X className="h-5 w-5" aria-hidden="true" />
                    </button>

                    <h2 id="checkout-address-title" className="font-display text-xl font-semibold">Add a new address</h2>
                    <p className="text-sm text-[var(--muted-foreground)] mb-2">Create a new address</p>

                    <div className="flex flex-col space-y-3">
                      {/* Title */}
                      <label htmlFor="checkout-addr-title" className="text-sm font-medium text-[var(--card-foreground)]">Title</label>
                      <input
                        id="checkout-addr-title"
                        type="text"
                        placeholder="Title (e.g., Home, Office)"
                        value={addAddress.title || ""}
                        onChange={(e) =>
                          setAddAddress((prev) => ({ ...prev, title: e.target.value }))
                        }
                        className="input w-full"
                      />



                      {/* Address search — Nominatim powered */}
                      <div className="flex items-center justify-between mb-1">
                        <label htmlFor="checkout-addr-search" className="text-sm font-medium text-[var(--card-foreground)]">Address</label>
                        <button
                          type="button"
                          onClick={handleFetchCurrentLocation}
                          disabled={fetchingLocation}
                          className="text-xs text-[var(--primary)] hover:text-[var(--primary-hover)] hover:underline underline-offset-2 flex items-center gap-1 font-semibold disabled:opacity-50"
                        >
                          {fetchingLocation ? <span className="spinner" aria-hidden="true" /> : <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />}
                          {fetchingLocation ? "Locating..." : "Use Current Location"}
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          id="checkout-addr-search"
                          type="text"
                          placeholder="Search Address"
                          value={addrSearchQuery || addAddress.address || ""}
                          onChange={handleAddrSearchChange}
                          onBlur={() => setTimeout(() => setShowAddrDropdown(false), 160)}
                          onFocus={() => addrSearchResults.length > 0 && setShowAddrDropdown(true)}
                          autoComplete="off"
                          className="input w-full"
                        />
                        {showAddrDropdown && addrSearchResults.length > 0 && (
                          <div className="menu absolute left-0 right-0 top-full mt-1 z-(--z-popover) overflow-hidden">
                            {addrSearchResults.map((r, idx) => (
                              <button
                                key={r.place_id}
                                type="button"
                                onMouseDown={() => handleAddrSearchSelect(r)}
                                className={`menu-item ${
                                  idx < addrSearchResults.length - 1 ? 'border-b border-[var(--border)]' : ''
                                }`}
                              >
                                {r.description}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Map */}
                      <MiniLeafletMap
                        style={{ width: "100%", height: "250px" }}
                        center={
                          addAddress.location?.latitude
                            ? [Number(addAddress.location.latitude), Number(addAddress.location.longitude)]
                            : [20, 77]
                        }
                        zoom={addAddress.location?.latitude ? 15 : 4}
                        marker={addAddress.location?.latitude && addAddress.location?.longitude ? {
                          position: [Number(addAddress.location.latitude), Number(addAddress.location.longitude)],
                          draggable: true,
                          onDragEnd: (ll) => updateAddressFromCoords(ll.lat, ll.lng)
                        } : null}
                        onMapClick={(ll) => updateAddressFromCoords(ll.lat, ll.lng)}
                        mapRefOut={leafletMapRef}
                      />

                      {/* Submit button */}
                      <div className="mt-4">
                        <AnimatedButton onClick={handleAddAddress} variant="primary" rounded="lg" >
                          Add Address
                        </AnimatedButton>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>

            {outOfRangeAddresses.length > 0 && (
              <section className="mt-6 border-t border-[var(--border)] pt-5" aria-labelledby="out-of-range-title">
                <h3 id="out-of-range-title" className="flex items-center gap-2 text-sm font-semibold text-[var(--muted-foreground)]">
                  <MapPinOff className="h-4 w-4" aria-hidden="true" />
                  Outside delivery range ({outOfRangeAddresses.length})
                </h3>
                <p className="mt-1 mb-3 text-xs text-[var(--muted-foreground)]">
                  These addresses are more than {MAX_DELIVERY_KM} km from the shop, so they can&apos;t be used for this order.
                </p>
                <ul className="grid md:grid-cols-2 gap-3" aria-label="Addresses outside delivery range">
                  {outOfRangeAddresses.map((address) => (
                    <li
                      key={address.id}
                      aria-disabled="true"
                      className="flex items-start gap-3 rounded-xl border border-dashed border-[var(--border)] bg-[var(--muted)]/50 p-4 cursor-not-allowed"
                    >
                      <input
                        type="radio"
                        name="address"
                        value={address.id}
                        disabled
                        checked={false}
                        readOnly
                        aria-label={`${address.title} — outside delivery range`}
                        className="mt-1"
                      />
                      <div className="flex-1 min-w-0 opacity-75">
                        <p className="font-semibold text-sm text-[var(--foreground)]">{address.title}</p>
                        <p className="text-xs text-[var(--muted-foreground)] truncate">{address.address}</p>
                        <span className="badge badge-destructive mt-2 tabular-nums">
                          {addressDistance.get(address.id).toFixed(1)} km away · max {MAX_DELIVERY_KM} km
                        </span>
                      </div>
                      <button
                        onClick={() => handleDeleteAddress(address.id)}
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-[var(--radius-md)] text-[var(--muted-foreground)] hover:text-[var(--destructive-soft-foreground)] hover:bg-[var(--destructive-soft)] transition-colors duration-150 cursor-pointer"
                        aria-label={`Delete address ${address.title}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <div className="card p-6">
            <h2 className="text-xl font-semibold mb-4">Payment Method</h2>
            <div className="grid sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Payment method">
              <label className={`flex items-center gap-3 rounded-xl border p-4 cursor-pointer transition-colors duration-150 ${paymentMethod === "cod" ? "border-[var(--primary)] bg-[var(--secondary)] ring-1 ring-inset ring-[var(--primary)]" : "border-[var(--border)] hover:bg-[var(--accent)]"}`}>
                <input type="radio" name="payment" value="cod" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} className="accent-[var(--primary)]" />
                <Banknote className="h-5 w-5 text-[var(--muted-foreground)]" aria-hidden="true" />
                <span className="font-medium">Cash on Delivery</span>
              </label>
              <label className={`flex items-center gap-3 rounded-xl border p-4 cursor-pointer transition-colors duration-150 ${paymentMethod === "online" ? "border-[var(--primary)] bg-[var(--secondary)] ring-1 ring-inset ring-[var(--primary)]" : "border-[var(--border)] hover:bg-[var(--accent)]"}`}>
                <input type="radio" name="payment" value="online" checked={paymentMethod === "online"} onChange={() => setPaymentMethod("online")} className="accent-[var(--primary)]" />
                <CreditCard className="h-5 w-5 text-[var(--muted-foreground)]" aria-hidden="true" />
                <span className="font-medium">Online Payment</span>
              </label>
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-1 lg:sticky lg:top-24 lg:self-start space-y-6">
          <div className="card p-6">
            <h3 className="text-lg font-semibold mb-4">Order Summary</h3>
            <div className="space-y-2 text-sm tabular-nums">
              <div className="flex justify-between"><span>Items</span><span>{checkOutDetails?.cartItems?.length ?? 0}</span></div>
              <div className="flex justify-between tabular-nums"><span>Subtotal</span><span>₹{(priceBreakdown?.subtotal ?? checkOutDetails?.totalPrice ?? 0).toFixed(2)}</span></div>
              <div className="flex justify-between tabular-nums"><span>GST</span><span>₹{(priceBreakdown?.gst ?? 0).toFixed(2)}</span></div>
              <div className="flex justify-between tabular-nums"><span>Delivery Fee</span><span>{selectedAddressId ? `₹${(priceBreakdown?.deliveryFee ?? 0).toFixed(2)}` : 'Select address'}</span></div>
            </div>
            <div className="mt-4 border-t border-[var(--border)] pt-4 flex justify-between text-base font-semibold tabular-nums">
              <span>Total</span>
              <span>₹{(priceBreakdown?.total ?? checkOutDetails?.totalPrice ?? 0).toFixed(2)}</span>
            </div>
            {priceBreakdown && priceBreakdown.distanceKm > MAX_DELIVERY_KM && (
              <div role="alert" className="mt-4 p-4 border border-[var(--destructive)]/30 bg-[var(--destructive-soft)] text-[var(--destructive-soft-foreground)] rounded-xl text-sm space-y-2">
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" /> Undeliverable Distance
                </div>
                <p className="leading-relaxed text-xs">
                  The selected delivery address is <strong>{priceBreakdown.distanceKm.toFixed(1)} km</strong> away. This is outside Gathr&apos;s maximum delivery range of <strong>{MAX_DELIVERY_KM} km</strong> for this shop.
                </p>
                {shopDetails && (
                  <p className="text-xs border-t border-[var(--destructive)]/20 pt-2 mt-2">
                    <strong>Shop Address:</strong> {shopDetails.address}
                  </p>
                )}
                <p className="text-xs font-semibold mt-2">
                  Please select or add a closer delivery address.
                </p>
              </div>
            )}
            <div className="mt-4">
              <AnimatedButton
                onClick={handleCheckOut}
                className="w-full disabled:opacity-50 disabled:cursor-not-allowed"
                size="lg"
                rounded="lg"
                variant={(priceBreakdown && priceBreakdown.distanceKm > MAX_DELIVERY_KM) || inactiveCartItems.length > 0 ? "muted" : "primary"}
                disabled={!!(priceBreakdown && priceBreakdown.distanceKm > MAX_DELIVERY_KM) || checkingShopAvailability}
              >
                {checkingShopAvailability
                  ? "Checking availability..."
                  : priceBreakdown && priceBreakdown.distanceKm > MAX_DELIVERY_KM
                    ? "Undeliverable"
                    : "Checkout"}
              </AnimatedButton>
            </div>
          </div>

          {/* Desktop Cart Items Summary */}
          <div className="hidden lg:block">
            <CartItemsSummary
              cartItems={checkOutDetails?.cartItems || []}
              totalPrice={priceBreakdown?.subtotal ?? checkOutDetails?.totalPrice ?? 0}
              inactiveCartItems={inactiveCartItems}
            />
          </div>
        </div>
      </div>
    </div>

  );
};

export default Checkout;

function MiniLeafletMap({ style, center, zoom = 13, marker, onMapClick, mapRefOut }) {
  const divRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!divRef.current) return;

    let leaflet;
    (async () => {
      try {
        leaflet = (await import('leaflet')).default;

        if (!mapRef.current) {
          const map = leaflet.map(divRef.current, {
            center,
            zoom,
            zoomControl: false,
          });
          leaflet
            .tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
              attribution: '&copy; OpenStreetMap contributors',
            })
            .addTo(map);
          if (onMapClick) {
            map.on('click', (e) => onMapClick(e.latlng));
          }
          mapRef.current = map;
          if (mapRefOut) mapRefOut.current = map;
        } else {
          mapRef.current.setView(center, zoom);
        }

        if (marker) {
          const { position, draggable = false, onDragEnd } = marker;
          if (!markerRef.current) {
            const icon = leaflet.icon({ iconUrl: '/destination.png', iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -28] });
            const m = leaflet.marker(position, { draggable, icon }).addTo(mapRef.current);
            if (draggable && onDragEnd) {
              m.on('dragend', (e) => onDragEnd(e.target.getLatLng()));
            }
            markerRef.current = m;
          } else {
            markerRef.current.setLatLng(position);
            markerRef.current.dragging && markerRef.current.dragging[draggable ? 'enable' : 'disable']?.();
          }
        } else if (markerRef.current) {
          mapRef.current.removeLayer(markerRef.current);
          markerRef.current = null;
        }
      } catch { }
    })();
  }, [center?.[0], center?.[1], zoom, marker?.position?.[0], marker?.position?.[1], marker?.draggable, onMapClick]);

  return <div style={style} ref={divRef} />;
}
