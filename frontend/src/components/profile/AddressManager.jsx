"use client";

import { useEffect, useRef, useState } from "react";
import { useUser, useAuth } from "@clerk/nextjs";
import axios from "axios";
import { Trash2 } from "lucide-react";
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { reverseGeocode, searchAddress } from "@/lib/geo";
import { showToast } from "@/components/ui/Notification";
import useModalA11y from "@/components/ui/useModalA11y";
import { LocateFixed, X } from "lucide-react";

export default function AddressManager() {
  const { user } = useUser();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

  const [addresses, setAddresses] = useState([]);
  const [addressToggle, setAddressToggle] = useState(false);
  const [fetchingLocation, setFetchingLocation] = useState(false);
  const [addAddress, setAddAddress] = useState({
    title: "",
    address: "",
    location: { latitude: "", longitude: "" },
  });
  const leafletMapRef = useRef(null);
  // Address search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const searchDebounceRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    if (typeof window === 'undefined') return;
    (async () => {
      try {
        const L = (await import('leaflet')).default;
        const defaultIcon = L.icon({
          iconUrl: markerIcon.src || markerIcon,
          iconRetinaUrl: markerIcon2x.src || markerIcon2x,
          shadowUrl: markerShadow.src || markerShadow,
          iconSize: [25, 41],
          iconAnchor: [12, 41],
          popupAnchor: [1, -34],
          shadowSize: [41, 41],
        });
        if (isMounted) {
          L.Marker.prototype.options.icon = defaultIcon;
        }
      } catch {}
    })();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user) return;
    const getAddresses = async () => {
      try {
        const token = await getToken();
        const res = await axios.get(`${API_URL}/api/customer/getAddressesByUser/${user.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setAddresses(res.data.addresses || []);
      } catch (e) {
        console.error("Error fetching addresses:", e);
      }
    };
    getAddresses();
  }, [isLoaded, isSignedIn, user, getToken, API_URL]);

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

  // ── Address search handlers ───────────────────────────────────────────────
  const handleSearchChange = (e) => {
    const q = e.target.value;
    setSearchQuery(q);
    setAddAddress((p) => ({ ...p, address: q }));
    clearTimeout(searchDebounceRef.current);
    if (q.trim().length < 3) {
      setSearchResults([]);
      setShowSearchDropdown(false);
      return;
    }
    searchDebounceRef.current = setTimeout(async () => {
      try {
        const results = await searchAddress(q);
        setSearchResults(results);
        setShowSearchDropdown(results.length > 0);
      } catch {
        setSearchResults([]);
        setShowSearchDropdown(false);
      }
    }, 400);
  };

  const handleSearchSelect = (result) => {
    setShowSearchDropdown(false);
    setSearchResults([]);
    setSearchQuery(result.description);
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
    const titleVal = addAddress.title.trim();
    const addressVal = addAddress.address.trim();
    const latVal = addAddress.location.latitude;
    const lngVal = addAddress.location.longitude;

    if (!titleVal) {
      showToast.error("Title field is missing.");
      return;
    }
    if (!addressVal) {
      showToast.error("Address field is missing.");
      return;
    }
    if (latVal === "" || lngVal === "" || latVal == null || lngVal == null) {
      showToast.error("Location coordinates are missing. Please select a point on the map or search for an address.");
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
      showToast.success("Address added successfully!");
    } catch (e) {
      console.error("Error adding address:", e);
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      const token = await getToken();
      await axios.post(
        `${API_URL}/api/customer/deleteAddress`,
        { clerkId: user.id, addressId: id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch (e) {
      console.error("Error deleting address:", e);
    }
  };

  const modalRef = useModalA11y(addressToggle, () => setAddressToggle(false));

  return (
    <div className="bg-[var(--card)] text-[var(--card-foreground)]">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Your Addresses</h2>
        <button
          onClick={() => setAddressToggle(true)}
          className="btn btn-sm btn-primary"
        >
          Add Address
        </button>
      </div>
      {addresses.length === 0 ? (
        <div className="text-sm text-[var(--muted-foreground)]">No addresses added yet.</div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {addresses.map((address, idx) => (
            <div key={idx} className="card relative p-4">
              <button
                onClick={() => handleDeleteAddress(address.id)}
                className="icon-btn absolute top-2 right-2 h-9 w-9 hover:!bg-[var(--destructive-soft)] hover:!text-[var(--destructive-soft-foreground)]"
                aria-label="Delete address"
                title="Delete address"
              >
                <Trash2 size={18} aria-hidden="true" />
              </button>
              <div className="font-semibold mb-1 pr-10">{address.title}</div>
              <div className="text-sm text-[var(--muted-foreground)]">{address.address}</div>
            </div>
          ))}
        </div>
      )}

      {addressToggle && (
        <div className="modal-backdrop flex items-center justify-center p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) setAddressToggle(false); }}>
          <div ref={modalRef} role="dialog" aria-modal="true" aria-labelledby="add-address-title" tabIndex={-1} className="modal-panel p-6 w-full max-w-xl relative space-y-4 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setAddressToggle(false)}
              className="icon-btn absolute top-3 right-3"
              aria-label="Close"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <h3 id="add-address-title" className="text-lg font-semibold">Add New Address</h3>
            
            <div className="space-y-1">
              <label className="text-sm font-medium">Title</label>
              <input
                type="text"
                placeholder="e.g. Home, Work"
                value={addAddress.title}
                onChange={(e) => setAddAddress((p) => ({ ...p, title: e.target.value }))}
                className="input w-full"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Address</label>
                <button
                  type="button"
                  onClick={handleFetchCurrentLocation}
                  disabled={fetchingLocation}
                  className="text-xs text-[var(--primary)] hover:text-[var(--primary-hover)] hover:underline underline-offset-2 flex items-center gap-1 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {fetchingLocation ? <span className="spinner h-3 w-3" aria-hidden="true" /> : <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />}
                  {fetchingLocation ? "Locating..." : "Use Current Location"}
                </button>
              </div>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search Address"
                  value={searchQuery || addAddress.address}
                  onChange={handleSearchChange}
                  onBlur={() => setTimeout(() => setShowSearchDropdown(false), 160)}
                  onFocus={() => searchResults.length > 0 && setShowSearchDropdown(true)}
                  autoComplete="off"
                  className="input w-full"
                />
                {showSearchDropdown && searchResults.length > 0 && (
                  <div className="menu absolute left-0 right-0 top-full mt-1 z-(--z-popover) overflow-hidden" role="listbox">
                    {searchResults.map((r, idx) => (
                      <button
                        key={r.place_id}
                        type="button"
                        onMouseDown={() => handleSearchSelect(r)}
                        role="option"
                        aria-selected="false"
                        className="menu-item text-[var(--foreground)]"
                      >
                        {r.description}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-[var(--radius-lg)] overflow-hidden border border-[var(--border)]">
              <MiniLeafletMap
                style={{ width: "100%", height: "240px" }}
                center={
                  addAddress.location?.latitude && addAddress.location?.longitude
                    ? [Number(addAddress.location.latitude), Number(addAddress.location.longitude)]
                    : [20, 77]
                }
                zoom={addAddress.location?.latitude ? 15 : 4}
                marker={
                  addAddress.location?.latitude && addAddress.location?.longitude ? {
                    position: [Number(addAddress.location.latitude), Number(addAddress.location.longitude)],
                    draggable: true,
                    onDragEnd: (ll) => updateAddressFromCoords(ll.lat, ll.lng),
                  } : null
                }
                onMapClick={(ll) => updateAddressFromCoords(ll.lat, ll.lng)}
                mapRefOut={leafletMapRef}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setAddressToggle(false)}
                className="btn btn-outline"
              >
                Cancel
              </button>
              <button
                onClick={handleAddAddress}
                className="btn btn-primary"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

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
              m.on('dragend', (e) => onMapEnd(e, onDragEnd));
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
      } catch {}
    })();

    function onMapEnd(e, cb) {
      const ll = e.target.getLatLng();
      cb && cb(ll);
    }
  }, [center?.[0], center?.[1], zoom, marker?.position?.[0], marker?.position?.[1], marker?.draggable]);

  return <div style={style} ref={divRef} />;
}
