"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { useAuth } from "@clerk/nextjs";

function Section({ title, children, id }) {
  return (
    <section id={id} className="card p-6">
      <h2 className="text-lg font-semibold mb-4">{title}</h2>
      {children}
    </section>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm">
      <input type="checkbox" className="h-4 w-4 accent-[var(--primary)]" checked={checked} onChange={(e)=>onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

export default function AdminPage() {
  const router = useRouter();
  const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
  const { getToken } = useAuth();

  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const [shopId, setShopId] = useState("");
  const [shopBan, setShopBan] = useState(true);
  const [shopReason, setShopReason] = useState("");

  const [carrierId, setCarrierId] = useState("");
  const [carrierBan, setCarrierBan] = useState(true);
  const [carrierReason, setCarrierReason] = useState("");

  const [userClerkId, setUserClerkId] = useState("");
  const [userBlock, setUserBlock] = useState(true);
  const [userReason, setUserReason] = useState("");

  // Search state
  const [searchUserTerm, setSearchUserTerm] = useState("");
  const [userResults, setUserResults] = useState([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [searchShopTerm, setSearchShopTerm] = useState("");
  const [shopResults, setShopResults] = useState([]);
  const [searchingShops, setSearchingShops] = useState(false);

  useEffect(() => {
    try {
      if (typeof window === "undefined") return;
      const ok = localStorage.getItem("adminAuthed") === "true";
      if (!ok) {
        router.replace("/admin/login");
        return;
      }
      setReady(true);
    } catch {
      router.replace("/admin/login");
    }
  }, [router]);

  const call = async (path, body) => {
    setNote("");
    try {
      setBusy(true);
      const token = await getToken().catch(() => null);
      await axios.post(`${API_URL}${path}`, body, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          'x-admin-email': 'admin@gmail.com',
        },
      });
      setNote("Action completed successfully.");
      return true;
    } catch (e) {
      setNote(e?.response?.data?.message || e?.message || "Failed.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const doSearchUsers = async () => {
    setNote("");
    const q = searchUserTerm.trim();
    if (!q) { setUserResults([]); return; }
    try {
      setSearchingUsers(true);
      const token = await getToken().catch(() => null);
      const res = await axios.get(`${API_URL}/api/admin/search/users`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          'x-admin-email': 'admin@gmail.com',
        },
        params: { q },
      });
      setUserResults(Array.isArray(res?.data?.users) ? res.data.users : []);
    } catch (e) {
      setUserResults([]);
      setNote(e?.response?.data?.message || e?.message || "Failed to search users");
    } finally {
      setSearchingUsers(false);
    }
  };

  const doSearchShops = async () => {
    setNote("");
    const q = searchShopTerm.trim();
    if (!q) { setShopResults([]); return; }
    try {
      setSearchingShops(true);
      const token = await getToken().catch(() => null);
      const res = await axios.get(`${API_URL}/api/admin/search/shops`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          'x-admin-email': 'admin@gmail.com',
        },
        params: { q },
      });
      setShopResults(Array.isArray(res?.data?.shops) ? res.data.shops : []);
    } catch (e) {
      setShopResults([]);
      setNote(e?.response?.data?.message || e?.message || "Failed to search shops");
    } finally {
      setSearchingShops(false);
    }
  };

  if (!ready) return null;

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)] p-6">
      <div className="max-w-5xl mx-auto">
        <header className="mb-6">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Admin Dashboard</h1>
          {note && <p className="mt-2 text-sm text-[var(--muted-foreground)]">{note}</p>}
        </header>

        <div className="grid gap-6">
          <Section id="ban-shop" title="Ban / Unban Shop">
            <div className="grid gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">Shop ID</label>
                <input value={shopId} onChange={(e)=>setShopId(e.target.value)} placeholder="shop UUID" className="input w-full" />
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">Reason (optional)</label>
                <input value={shopReason} onChange={(e)=>setShopReason(e.target.value)} placeholder="Enter reason" className="input w-full" />
              </div>
              <Toggle checked={shopBan} onChange={setShopBan} label={shopBan ? "Ban" : "Unban"} />
              <button disabled={!shopId || busy} onClick={() => call("/api/admin/banShop", { shopId, banned: shopBan, reason: shopReason })} className={`btn ${shopBan ? "btn-destructive" : "btn-primary"} justify-self-start`}>
                {busy ? "Working…" : shopBan ? "Ban Shop" : "Unban Shop"}
              </button>
            </div>
          </Section>

          <Section id="ban-carrier" title="Ban / Unban Carrier">
            <div className="grid gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">Carrier Clerk ID</label>
                <input value={carrierId} onChange={(e)=>setCarrierId(e.target.value)} placeholder="clerk_..." className="input w-full" />
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">Reason (optional)</label>
                <input value={carrierReason} onChange={(e)=>setCarrierReason(e.target.value)} placeholder="Enter reason" className="input w-full" />
              </div>
              <Toggle checked={carrierBan} onChange={setCarrierBan} label={carrierBan ? "Ban" : "Unban"} />
              <button disabled={!carrierId || busy} onClick={() => call("/api/admin/banCarrier", { clerkId: carrierId, banned: carrierBan, reason: carrierReason })} className={`btn ${carrierBan ? "btn-destructive" : "btn-primary"} justify-self-start`}>
                {busy ? "Working…" : carrierBan ? "Ban Carrier" : "Unban Carrier"}
              </button>
            </div>
          </Section>

          <Section id="block-user" title="Block / Unblock User">
            <div className="grid gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">User Clerk ID</label>
                <input value={userClerkId} onChange={(e)=>setUserClerkId(e.target.value)} placeholder="clerk_..." className="input w-full" />
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">Reason (optional)</label>
                <input value={userReason} onChange={(e)=>setUserReason(e.target.value)} placeholder="Enter reason" className="input w-full" />
              </div>
              <Toggle checked={userBlock} onChange={setUserBlock} label={userBlock ? "Block" : "Unblock"} />
              <button disabled={!userClerkId || busy} onClick={() => call("/api/admin/blockUser", { clerkId: userClerkId, blocked: userBlock, reason: userReason })} className={`btn ${userBlock ? "btn-destructive" : "btn-primary"} justify-self-start`}>
                {busy ? "Working…" : userBlock ? "Block User" : "Unblock User"}
              </button>
            </div>
          </Section>

          <Section id="search-users" title="Search Users">
            <div className="grid gap-3">
              <div className="flex gap-2 items-end">
                <div className="grow">
                  <label className="text-sm font-medium">Name or Email</label>
                  <input value={searchUserTerm} onChange={(e)=>setSearchUserTerm(e.target.value)} placeholder="Search users..." className="input w-full" />
                </div>
                <button disabled={searchingUsers} onClick={doSearchUsers} className="btn btn-primary">{searchingUsers ? 'Searching…' : 'Search'}</button>
              </div>
              <div className="rounded-xl border border-[var(--border)] overflow-x-auto">
                <table className="min-w-[720px] w-full text-sm">
                  <thead className="bg-[var(--muted)]">
                    <tr className="text-left">
                      <th scope="col" className="px-3 py-2.5 border-b border-[var(--border)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">Name</th>
                      <th scope="col" className="px-3 py-2.5 border-b border-[var(--border)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">Email</th>
                      <th scope="col" className="px-3 py-2.5 border-b border-[var(--border)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">Clerk ID</th>
                      <th scope="col" className="px-3 py-2.5 border-b border-[var(--border)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">User ID</th>
                      <th scope="col" className="px-3 py-2.5 border-b border-[var(--border)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">Role</th>
                      <th scope="col" className="px-3 py-2.5 border-b border-[var(--border)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">Flags</th>
                      <th scope="col" className="px-3 py-2.5 border-b border-[var(--border)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {userResults.length ? userResults.map((u) => (
                      <tr key={u.id} className="align-top hover:bg-[var(--accent)]/60 transition-colors duration-150">
                        <td className="px-3 py-2.5 border-b border-[var(--border)]">{[u.first_name, u.last_name].filter(Boolean).join(' ') || '-'}</td>
                        <td className="px-3 py-2.5 border-b border-[var(--border)]">{u.email || '-'}</td>
                        <td className="px-3 py-2.5 border-b border-[var(--border)] font-mono text-xs">
                          <div className="flex items-center gap-2">
                            <span className="truncate max-w-[150px]">{u.clerk_id || '-'}</span>
                            {u.clerk_id && (
                              <button onClick={() => navigator.clipboard.writeText(u.clerk_id)} className="shrink-0 rounded-md border border-[var(--input)] px-2 py-0.5 text-[11px] font-sans font-medium hover:bg-[var(--accent)] transition-colors duration-150">Copy</button>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 border-b border-[var(--border)] font-mono text-xs">
                          <div className="flex items-center gap-2">
                            <span className="truncate max-w-[150px]">{u.id || '-'}</span>
                            {u.id && (
                              <button onClick={() => navigator.clipboard.writeText(u.id)} className="shrink-0 rounded-md border border-[var(--input)] px-2 py-0.5 text-[11px] font-sans font-medium hover:bg-[var(--accent)] transition-colors duration-150">Copy</button>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 border-b border-[var(--border)] capitalize">{u.role || '-'}</td>
                        <td className="px-3 py-2.5 border-b border-[var(--border)] text-xs">
                          <div className="flex flex-wrap gap-1">
                            {u.blocked ? <span className="badge badge-destructive">blocked</span> : null}
                            {u.shop_banned ? <span className="badge badge-warning">shop_banned</span> : null}
                            {u.carrier_banned ? <span className="badge badge-warning">carrier_banned</span> : null}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 border-b border-[var(--border)] space-x-2">
                          {u.clerk_id && (
                            <button disabled={busy} onClick={async () => { if (await call('/api/admin/blockUser', { clerkId: u.clerk_id, blocked: !u.blocked })) setUserResults((prev) => prev.map((x) => x.clerk_id === u.clerk_id ? { ...x, blocked: !u.blocked } : x)); }} className={`btn btn-sm h-8 text-xs ${u.blocked ? 'btn-outline' : 'btn-destructive-soft'}`}>
                              {u.blocked ? 'Unblock' : 'Block'}
                            </button>
                          )}
                          {u.role === 'carrier' && u.clerk_id && (
                            <button disabled={busy} onClick={async () => { if (await call('/api/admin/banCarrier', { clerkId: u.clerk_id, banned: !u.carrier_banned })) setUserResults((prev) => prev.map((x) => x.clerk_id === u.clerk_id ? { ...x, carrier_banned: !u.carrier_banned } : x)); }} className={`btn btn-sm h-8 text-xs ${u.carrier_banned ? 'btn-outline' : 'btn-destructive-soft'}`}>
                              {u.carrier_banned ? 'Unban Carrier' : 'Ban Carrier'}
                            </button>
                          )}
                        </td>
                      </tr>
                    )) : (
                      <tr><td className="px-3 py-6 text-center text-[var(--muted-foreground)]" colSpan={7}>No results</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </Section>

          <Section id="search-shops" title="Search Shops">
            <div className="grid gap-3">
              <div className="flex gap-2 items-end">
                <div className="grow">
                  <label className="text-sm font-medium">Shop Name</label>
                  <input value={searchShopTerm} onChange={(e)=>setSearchShopTerm(e.target.value)} placeholder="Search shops..." className="input w-full" />
                </div>
                <button disabled={searchingShops} onClick={doSearchShops} className="btn btn-primary">{searchingShops ? 'Searching…' : 'Search'}</button>
              </div>
              <div className="rounded-xl border border-[var(--border)] overflow-x-auto">
                <table className="min-w-[720px] w-full text-sm">
                  <thead className="bg-[var(--muted)]">
                    <tr className="text-left">
                      <th scope="col" className="px-3 py-2.5 border-b border-[var(--border)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">Shop</th>
                      <th scope="col" className="px-3 py-2.5 border-b border-[var(--border)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">Owner</th>
                      <th scope="col" className="px-3 py-2.5 border-b border-[var(--border)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">Owner Email</th>
                      <th scope="col" className="px-3 py-2.5 border-b border-[var(--border)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">Owner Clerk ID</th>
                      <th scope="col" className="px-3 py-2.5 border-b border-[var(--border)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">Shop ID</th>
                      <th scope="col" className="px-3 py-2.5 border-b border-[var(--border)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">Flags</th>
                      <th scope="col" className="px-3 py-2.5 border-b border-[var(--border)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted-foreground)]">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shopResults.length ? shopResults.map((s) => (
                      <tr key={s.id} className="align-top hover:bg-[var(--accent)]/60 transition-colors duration-150">
                        <td className="px-3 py-2.5 border-b border-[var(--border)]">{s.shop_name}</td>
                        <td className="px-3 py-2.5 border-b border-[var(--border)]">{s.owner ? [s.owner.first_name, s.owner.last_name].filter(Boolean).join(' ') : '-'}</td>
                        <td className="px-3 py-2.5 border-b border-[var(--border)]">{s.owner?.email || '-'}</td>
                        <td className="px-3 py-2.5 border-b border-[var(--border)] font-mono text-xs">
                          <div className="flex items-center gap-2">
                            <span className="truncate max-w-[150px]">{s.owner?.clerk_id || '-'}</span>
                            {s.owner?.clerk_id && (
                              <button onClick={() => navigator.clipboard.writeText(s.owner.clerk_id)} className="shrink-0 rounded-md border border-[var(--input)] px-2 py-0.5 text-[11px] font-sans font-medium hover:bg-[var(--accent)] transition-colors duration-150">Copy</button>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 border-b border-[var(--border)] font-mono text-xs">
                          <div className="flex items-center gap-2">
                            <span className="truncate max-w-[150px]">{s.id}</span>
                            <button onClick={() => navigator.clipboard.writeText(s.id)} className="shrink-0 rounded-md border border-[var(--input)] px-2 py-0.5 text-[11px] font-sans font-medium hover:bg-[var(--accent)] transition-colors duration-150">Copy</button>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 border-b border-[var(--border)] text-xs">{s.shop_banned ? <span className="badge badge-warning">shop_banned</span> : ''}</td>
                        <td className="px-3 py-2.5 border-b border-[var(--border)] space-x-2">
                          <button disabled={busy} onClick={async () => { if (await call('/api/admin/banShop', { shopId: s.id, banned: !s.shop_banned })) setShopResults((prev) => prev.map((x) => x.id === s.id ? { ...x, shop_banned: !s.shop_banned } : x)); }} className={`btn btn-sm h-8 text-xs ${s.shop_banned ? 'btn-outline' : 'btn-destructive-soft'}`}>
                            {s.shop_banned ? 'Unban Shop' : 'Ban Shop'}
                          </button>
                        </td>
                      </tr>
                    )) : (
                      <tr><td className="px-3 py-6 text-center text-[var(--muted-foreground)]" colSpan={7}>No results</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </Section>
        </div>
      </div>
    </main>
  );
}
