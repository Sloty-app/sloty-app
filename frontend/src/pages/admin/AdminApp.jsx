import { ArrowLeft, ChevronLeft, ChevronRight, Circle, Clock, IndianRupee, LayoutDashboard, LogOut, Map, MapPin, MessageCircle, MoreHorizontal, Store, User, Users, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ApprovalsTab from "./ApprovalsTab";
import ByAreaTab from "./ByAreaTab";
import { C, getCat } from "../../constants";
import CustomerDetailModal from "./CustomerDetailModal";
import CustomersTab from "./CustomersTab";
import { Loader } from "../../components/UI";
import OverviewTab from "./OverviewTab";
import SettlementsTab from "./SettlementsTab";
import StoreDetailModal from "./StoreDetailModal";
import StoresTab from "./StoresTab";
import SupportTab from "./SupportTab";
import { api } from "../../api";
import { storeStatus, waitingFields } from "./adminShared";
import { useAuth } from "../../context/AuthContext";

export default function AdminApp() {
  const { user, logout } = useAuth();
  // Restores the tab after a browser-triggered reload — see the
  // matching comment in CustomerApp.jsx for the full reasoning.
  const [tab,       setTab]       = useState(() => sessionStorage.getItem("sloty-admin-tab") || "overview");
  const [pending,   setPending]   = useState([]);
  const [pendingSettlements, setPendingSettlements] = useState([]);
  const [settlementNote, setSettlementNote] = useState({}); // { [settlementId]: noteText }
  const [completingSettlement, setCompletingSettlement] = useState(null); // settlement id currently being marked complete
  const [photoViewer, setPhotoViewer] = useState(null); // { photos, idx } or null
  const [storesFilter, setStoresFilter] = useState("all"); // "all" | "approved"
  const [selectedStoreId, setSelectedStoreId] = useState(null); // for the Store Detail modal
  const [selectedCustomerId, setSelectedCustomerId] = useState(null); // for the Customer Detail modal
  const [catDetail, setCatDetail] = useState(null); // category id currently drilled into, from Overview
  const [referralEnabled, setReferralEnabled] = useState(false);
  const [referralToggling, setReferralToggling] = useState(false);
  const [upiEnabled, setUpiEnabled] = useState(false);
  const [upiToggling, setUpiToggling] = useState(false);

  // Syncs the active tab, the Store Detail modal, and the photo viewer
  // with real browser history, so Android's native back gesture and the
  // on-screen/hardware back button both correctly step backward —
  // closing whichever overlay is open first (photo viewer, then Store
  // Detail), then navigating tabs.
  const isPoppingRef = useRef(false);
  const anyOverlayOpen = !!selectedStoreId || !!photoViewer || !!selectedCustomerId || !!catDetail;
  useEffect(() => {
    if (isPoppingRef.current) { isPoppingRef.current = false; return; }
    window.history.pushState({ tab, overlayOpen: anyOverlayOpen }, "");
  }, [tab, selectedStoreId, photoViewer, selectedCustomerId, catDetail]);
  useEffect(() => {
    const onPopState = (e) => {
      isPoppingRef.current = true;
      if (!e.state?.overlayOpen) {
        setPhotoViewer(null);
        setSelectedStoreId(null);
        setSelectedCustomerId(null);
        setCatDetail(null);
      }
      if (e.state?.tab) setTab(e.state.tab);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  const [allStores, setAllStores] = useState([]);
  const [adminStats, setAdminStats] = useState(null); // platform totals + chart data
  const [loading,   setLoading]   = useState(true);
  const [tickets,      setTickets]      = useState([]);
  const [ticketsLoading, setTicketsLoading] = useState(true);
  const [ticketFilter, setTicketFilter] = useState("open");
  const [settlementsLoading, setSettlementsLoading] = useState(true);
  const [customersData,    setCustomersData]    = useState(null); // { totals, customers }
  const [customersLoading, setCustomersLoading] = useState(false);
  const [customerSearch,   setCustomerSearch]   = useState("");
  const [customerSort,     setCustomerSort]     = useState("bookings"); // "bookings" | "spent" | "recent"

  const fetchData = async () => {
    setLoading(true);
    try {
      const [pRes, aRes, sRes] = await Promise.all([
        api("GET", "/stores/admin/pending"),
        api("GET", "/stores/admin/all"),
        api("GET", "/bookings/admin/stats").catch(() => null), // charts are optional; never block the dashboard
      ]);
      setPending(pRes.stores||[]);
      setAllStores(aRes.stores||[]);
      setAdminStats(sRes?.stats || null);
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  };

  const fetchTickets = async (status) => {
    setTicketsLoading(true);
    try {
      const q = status ? `?status=${status}` : "";
      const res = await api("GET", `/support/admin/all${q}`);
      setTickets(res.tickets||[]);
    } catch(e) { console.error(e); }
    finally { setTicketsLoading(false); }
  };

  const updateTicket = async (id, status) => {
    try { await api("PUT", `/support/${id}/status`, { status }); fetchTickets(ticketFilter==="all"?null:ticketFilter); }
    catch(e) { console.error(e); }
  };

  const fetchPendingSettlements = async () => {
    try {
      const res = await api("GET", "/settlements/pending");
      setPendingSettlements(res.settlements || []);
    } catch(e) { console.error(e); }
    // Only meaningfully gates the FIRST load (see settlementsLoading
    // below) — this also gets called quietly on mount for the tab count
    // badge and after completing a settlement, neither of which should
    // flash a skeleton over an already-visible list.
    finally { setSettlementsLoading(false); }
  };

  const completeSettlement = async (id) => {
    setCompletingSettlement(id);
    try {
      await api("PUT", `/settlements/${id}/complete`, { note: settlementNote[id] || "" });
      fetchPendingSettlements();
    } catch(e) { console.error(e); }
    finally { setCompletingSettlement(null); }
  };

  const fetchCustomers = async () => {
    setCustomersLoading(true);
    try {
      const res = await api("GET", `/analytics/admin/customers?limit=200&sort=${customerSort}`);
      setCustomersData(res);
    } catch(e) { console.error(e); }
    finally { setCustomersLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);
  useEffect(() => {
    api("GET", "/settings/public").then(res => { setReferralEnabled(res.referralProgramEnabled); setUpiEnabled(res.upiPaymentsEnabled); }).catch(()=>{});
  }, []);

  const toggleReferralProgram = async () => {
    setReferralToggling(true);
    try {
      const next = !referralEnabled;
      await api("PUT", "/settings/referral-program", { enabled: next });
      setReferralEnabled(next);
    } catch (e) { console.error(e); }
    finally { setReferralToggling(false); }
  };

  const toggleUpiPayments = async () => {
    setUpiToggling(true);
    try {
      const next = !upiEnabled;
      await api("PUT", "/settings/upi-payments", { enabled: next });
      setUpiEnabled(next);
    } catch (e) { console.error(e); }
    finally { setUpiToggling(false); }
  };
  useEffect(() => { if(tab==="support") fetchTickets(ticketFilter==="all"?null:ticketFilter); }, [tab, ticketFilter]);
  useEffect(() => { if(tab==="settlements") fetchPendingSettlements(); }, [tab]);
  useEffect(() => { fetchPendingSettlements(); }, []); // also load quietly on mount, for the tab count badge
  // Search is filtered client-side against the already-fetched list (below),
  // so only the sort choice (a handful of distinct values) re-hits the server.
  useEffect(() => { if(tab==="customers") fetchCustomers(); }, [tab, customerSort]);
  useEffect(() => { sessionStorage.setItem("sloty-admin-tab", tab); }, [tab]);

  const approve = async (id) => {
    try { await api("PUT", `/stores/${id}/approve`); fetchData(); }
    catch(e) { console.error(e); }
  };

  const reject = async (id) => {
    try { await api("PUT", `/stores/${id}/reject`, { reason:"Does not meet requirements" }); fetchData(); }
    catch(e) { console.error(e); }
  };

  // Removed stores (isActive:false) are neither live nor waiting for review.
  const approved     = allStores.filter(s=>s.isApproved && s.isActive!==false);
  const pendingCount = allStores.filter(s=>!s.isApproved && s.isActive!==false).length;
  const changeRequests = allStores.filter(s=>s.isApproved && s.isActive!==false && waitingFields(s).length>0);
  const toReview = pending.length + changeRequests.length;
  const storesByArea = approved.reduce((acc, store) => {
    const area = store.area||store.city||"Other";
    if (!acc[area]) acc[area] = [];
    acc[area].push(store);
    return acc;
  }, {});

  const TABS = [
    { key:"overview",  Icon:LayoutDashboard, label:"Overview"  },
    { key:"approvals", Icon:Clock,           label:`Approvals${toReview>0?` (${toReview})`:""}` },
    { key:"stores",    Icon:Store,           label:"Stores"    },
    { key:"customers", Icon:Users,           label:"Customers" },
    { key:"settlements", Icon:IndianRupee,   label:`Settlements${pendingSettlements.length>0?` (${pendingSettlements.length})`:""}` },
    { key:"byarea",    Icon:Map,             label:"By Area"   },
    { key:"support",   Icon:MessageCircle,   label:"Support"   },
  ];

  // The 7-tab bar used to be a plain horizontal scroll with no fade or
  // arrow hint at all — worse than even the owner nav's old state,
  // since Approvals/Settlements carry pending-count badges right in
  // their label and are exactly the tabs most likely to need attention
  // while scrolled out of view. Same fix as the owner portal: 4
  // frequently-checked tabs pinned in a fixed bottom nav, the other 3
  // behind "More". Kept as a custom dark-styled bar rather than the
  // shared (light-themed) BottomNav/BottomSheet, since AdminApp commits
  // to its own dark "Control Center" look throughout.
  const PRIMARY_KEYS = ["overview","approvals","stores","settlements"];
  const primaryTabs = TABS.filter(t => PRIMARY_KEYS.includes(t.key));
  const moreTabs    = TABS.filter(t => !PRIMARY_KEYS.includes(t.key));
  const isMoreTab   = moreTabs.some(t => t.key === tab);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const filteredCustomers = (customersData?.customers || []).filter(c => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return true;
    return c.name?.toLowerCase().includes(q) || c.phone?.includes(q) || c.email?.toLowerCase().includes(q);
  });

  return (
    <div style={{ minHeight:"100vh", background:"#0F0F1A", fontFamily:"'Nunito',sans-serif", paddingBottom:20 }}>

      {/* Header */}
      <div style={{ background:"linear-gradient(135deg,#1A1A2E,#2D1B4E)", padding:"44px 20px 20px", borderBottomLeftRadius:28, borderBottomRightRadius:28 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <p style={{ fontSize:10, color:"rgba(255,255,255,0.3)", letterSpacing:2, marginBottom:4 }}>ADMIN PANEL</p>
            <h2 style={{ fontSize:22, fontWeight:900, color:"#fff" }}>Control Center</h2>
            <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:4 }}>
              <User size={12} color="rgba(255,255,255,0.3)" />
              <p style={{ fontSize:11, color:"rgba(255,255,255,0.3)" }}>{user.name}</p>
            </div>
          </div>
          <button onClick={logout} style={{ background:"rgba(255,255,255,0.06)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:12, padding:"9px 14px", color:"rgba(255,255,255,0.4)", fontSize:12, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", gap:6 }}>
            <LogOut size={13} /> Exit
          </button>
        </div>
      </div>

      {/* Shown only while inside a "More" screen — the bottom nav's
          own "More" item stays highlighted for all three, so this
          gives back which section this actually is, plus a one-tap
          way out. */}
      {isMoreTab && (
        <div style={{ display:"flex", alignItems:"center", gap:10, padding:"14px 16px" }}>
          <button onClick={() => setTab("overview")} style={{ background:"none", border:"none", padding:4, cursor:"pointer", display:"flex", alignItems:"center" }}>
            <ArrowLeft size={18} color="rgba(255,255,255,0.5)" />
          </button>
          <span style={{ fontSize:14, fontWeight:800, color:"#fff" }}>{moreTabs.find(t => t.key === tab)?.label}</span>
        </div>
      )}

      {/* Overview uses desktop grids; the list tabs stay a readable width. */}
      <div className={tab==="overview" ? undefined : "desk-inner"} style={{ padding:"16px 16px 100px" }}>
        {loading ? <Loader text="Loading..." /> : (
          <>
            {/* ── Overview ── */}
            {tab==="overview" && (
              <OverviewTab
                adminStats={adminStats}
                allStores={allStores}
                approved={approved}
                changeRequests={changeRequests}
                pendingCount={pendingCount}
                referralEnabled={referralEnabled}
                referralToggling={referralToggling}
                setCatDetail={setCatDetail}
                setStoresFilter={setStoresFilter}
                setTab={setTab}
                storesByArea={storesByArea}
                toggleReferralProgram={toggleReferralProgram}
                toggleUpiPayments={toggleUpiPayments}
                upiEnabled={upiEnabled}
                upiToggling={upiToggling}
              />
            )}

            {/* ── Approvals ── */}
            {tab==="approvals" && (
              <ApprovalsTab
                approve={approve}
                changeRequests={changeRequests}
                fetchData={fetchData}
                pending={pending}
                reject={reject}
                setPhotoViewer={setPhotoViewer}
                toReview={toReview}
              />
            )}

            {/* ── All Stores ── */}
            {tab==="stores" && (
              <StoresTab
                allStores={allStores}
                approved={approved}
                setSelectedStoreId={setSelectedStoreId}
                setStoresFilter={setStoresFilter}
                storesFilter={storesFilter}
              />
            )}

            {/* ── Customers ── */}
            {tab==="customers" && (
              <CustomersTab
                customerSearch={customerSearch}
                customerSort={customerSort}
                customersData={customersData}
                customersLoading={customersLoading}
                filteredCustomers={filteredCustomers}
                setCustomerSearch={setCustomerSearch}
                setCustomerSort={setCustomerSort}
                setSelectedCustomerId={setSelectedCustomerId}
              />
            )}

            {/* ── By Area ── */}
            {tab==="byarea" && (
              <ByAreaTab setSelectedStoreId={setSelectedStoreId} storesByArea={storesByArea} />
            )}

            {/* ── Settlements ── */}
            {tab==="settlements" && (
              <SettlementsTab
                completeSettlement={completeSettlement}
                completingSettlement={completingSettlement}
                pendingSettlements={pendingSettlements}
                setSettlementNote={setSettlementNote}
                settlementNote={settlementNote}
                settlementsLoading={settlementsLoading}
              />
            )}

            {/* ── Support ── */}
            {tab==="support" && (
              <SupportTab
                setTicketFilter={setTicketFilter}
                ticketFilter={ticketFilter}
                tickets={tickets}
                ticketsLoading={ticketsLoading}
                updateTicket={updateTicket}
              />
            )}
          </>
        )}
      </div>

      {selectedStoreId && (
        <StoreDetailModal storeId={selectedStoreId} onClose={() => setSelectedStoreId(null)} onRemoved={() => { setSelectedStoreId(null); fetchData(); }} />
      )}

      {selectedCustomerId && (
        <CustomerDetailModal customerId={selectedCustomerId} onClose={() => setSelectedCustomerId(null)} />
      )}

      {/* Category detail overlay — drill-down from Overview's "Stores by
          Category", grouped by area/city so an admin can see where a
          category is (or isn't) covered geographically. Every store row
          opens the same Store Detail modal used everywhere else. Its
          z-index is intentionally lower than Store/Customer Detail
          (240 vs 250) so opening a store from within stays visible on
          top instead of being hidden underneath. */}
      {catDetail && (() => {
        const cat = getCat(catDetail);
        const CatIcon = cat.Icon;
        const catStores = allStores.filter(s => s.category === catDetail);
        const byArea = catStores.reduce((acc, s) => {
          const area = s.area || s.city || "Other";
          if (!acc[area]) acc[area] = [];
          acc[area].push(s);
          return acc;
        }, {});
        return (
          <div style={{ position:"fixed", inset:0, background:"#0F0F1A", zIndex:240, overflowY:"auto" }}>
            <div style={{ width:"100%", maxWidth:"var(--app-width)", margin:"0 auto", minHeight:"100vh", background:"#0F0F1A" }}>
              <div style={{ display:"flex", alignItems:"center", gap:12, padding:"20px 16px", borderBottom:"1px solid rgba(255,255,255,0.08)" }}>
                <button onClick={() => setCatDetail(null)} style={{ background:"rgba(255,255,255,0.08)", border:"none", borderRadius:10, width:36, height:36, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}>
                  <ArrowLeft size={18} color="#fff" />
                </button>
                <div style={{ width:36, height:36, borderRadius:12, background:cat.color+"22", display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <CatIcon size={17} color={cat.color} strokeWidth={1.8} />
                </div>
                <div>
                  <h3 style={{ fontSize:16, fontWeight:900, color:"#fff" }}>{cat.name}</h3>
                  <p style={{ fontSize:11, color:"rgba(255,255,255,0.4)" }}>{catStores.length} store{catStores.length!==1?"s":""} · {Object.keys(byArea).length} location{Object.keys(byArea).length!==1?"s":""}</p>
                </div>
              </div>

              <div style={{ padding:16 }}>
                {catStores.length===0 ? (
                  <div style={{ textAlign:"center", padding:"60px 20px" }}>
                    <p style={{ color:"rgba(255,255,255,0.4)", fontWeight:700 }}>No stores in this category yet</p>
                  </div>
                ) : Object.entries(byArea).map(([area, areaStores]) => (
                  <div key={area} style={{ marginBottom:20 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
                      <div style={{ width:28, height:28, borderRadius:9, background:C.acc+"22", display:"flex", alignItems:"center", justifyContent:"center" }}>
                        <MapPin size={13} color={C.acc} />
                      </div>
                      <h4 style={{ fontSize:14, fontWeight:900, color:C.acc }}>{area}</h4>
                      <div style={{ flex:1, height:1, background:"rgba(255,255,255,0.06)" }} />
                      <span style={{ fontSize:11, background:C.acc+"22", color:C.acc, padding:"2px 10px", borderRadius:20, fontWeight:700 }}>{areaStores.length}</span>
                    </div>
                    {areaStores.map(s => (
                      <div key={s._id} onClick={() => setSelectedStoreId(s._id)} style={{ background:"rgba(255,255,255,0.04)", borderRadius:14, padding:"12px 14px", marginBottom:8, display:"flex", gap:10, alignItems:"center", border:"1px solid rgba(255,255,255,0.06)", cursor:"pointer" }}>
                        <div style={{ flex:1 }}>
                          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                            <p style={{ fontSize:13, fontWeight:800, color:"#fff" }}>{s.name}</p>
                            <div style={{ display:"flex", alignItems:"center", gap:4, background:storeStatus(s).color+"22", padding:"2px 8px", borderRadius:20 }}>
                              <Circle size={5} color={storeStatus(s).color} fill={storeStatus(s).color} />
                              <span style={{ fontSize:9, color:storeStatus(s).color, fontWeight:700 }}>{storeStatus(s).label}</span>
                            </div>
                          </div>
                          <p style={{ fontSize:11, color:"rgba(255,255,255,0.35)", marginTop:2 }}>{s.city}</p>
                        </div>
                        <ChevronRight size={15} color="rgba(255,255,255,0.25)" />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Full-screen photo viewer — lets admin inspect store photos clearly before approving */}
      {photoViewer && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.95)", zIndex:300, display:"flex", justifyContent:"center" }}>
        <div style={{ width:"100%", maxWidth:"var(--app-width)", display:"flex", flexDirection:"column" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"20px 16px 12px" }}>
            <div>
              <p style={{ color:"#fff", fontSize:14, fontWeight:900 }}>{photoViewer.storeName}</p>
              <p style={{ color:"rgba(255,255,255,0.6)", fontSize:12, fontWeight:700 }}>{photoViewer.idx+1} / {photoViewer.photos.length}</p>
            </div>
            <button onClick={() => setPhotoViewer(null)} style={{ background:"rgba(255,255,255,0.15)", border:"none", borderRadius:10, width:36, height:36, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}>
              <X size={18} color="#fff" />
            </button>
          </div>
          <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center", position:"relative" }}>
            {photoViewer.idx > 0 && (
              <button onClick={() => setPhotoViewer(v => ({ ...v, idx: v.idx-1 }))} style={{ position:"absolute", left:12, background:"rgba(255,255,255,0.15)", border:"none", borderRadius:"50%", width:40, height:40, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", zIndex:2 }}>
                <ChevronLeft size={22} color="#fff" />
              </button>
            )}
            <img src={photoViewer.photos[photoViewer.idx]} alt="" style={{ maxWidth:"100%", maxHeight:"100%", objectFit:"contain" }} />
            {photoViewer.idx < photoViewer.photos.length-1 && (
              <button onClick={() => setPhotoViewer(v => ({ ...v, idx: v.idx+1 }))} style={{ position:"absolute", right:12, background:"rgba(255,255,255,0.15)", border:"none", borderRadius:"50%", width:40, height:40, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", zIndex:2 }}>
                <ChevronRight size={22} color="#fff" />
              </button>
            )}
          </div>
          {/* Thumbnail strip for quick jumping between photos */}
          <div style={{ display:"flex", gap:8, padding:"12px 16px 24px", overflowX:"auto", justifyContent:"center", scrollbarWidth:"none" }}>
            {photoViewer.photos.map((p,i) => (
              <img key={i} src={p} alt="" onClick={() => setPhotoViewer(v => ({ ...v, idx: i }))} style={{ width:52, height:52, borderRadius:8, objectFit:"cover", cursor:"pointer", flexShrink:0, border: i===photoViewer.idx ? `2px solid ${C.pri}` : "2px solid transparent", opacity: i===photoViewer.idx ? 1 : 0.5 }} />
            ))}
          </div>
        </div>
        </div>
      )}

      {showMoreMenu && (
        <>
          <div onClick={() => setShowMoreMenu(false)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.55)", zIndex:200 }} />
          <div style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"min(100%, var(--app-width))", background:"#181828", borderTopLeftRadius:24, borderTopRightRadius:24, padding:"20px 16px 28px", zIndex:201 }}>
            <div style={{ width:40, height:4, background:"rgba(255,255,255,0.15)", borderRadius:4, margin:"0 auto 16px" }} />
            {moreTabs.map(({ key, Icon, label }) => (
              <button
                key={key}
                onClick={() => { setTab(key); setShowMoreMenu(false); }}
                style={{ width:"100%", display:"flex", alignItems:"center", gap:12, padding:"13px 14px", background:tab===key?C.pri+"22":"rgba(255,255,255,0.06)", border:`1.5px solid ${tab===key?C.pri:"transparent"}`, borderRadius:12, marginBottom:8, cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}
              >
                <Icon size={17} color={tab===key?C.pri:"rgba(255,255,255,0.5)"} strokeWidth={tab===key?2.5:1.8} />
                <span style={{ fontSize:14, fontWeight:800, color:tab===key?C.pri:"#fff" }}>{label}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <div className="bottom-nav bottom-nav--dark" style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"var(--app-width)", padding:"8px 0 24px", background:"#181828", display:"flex", justifyContent:"space-around", boxShadow:"0 -4px 28px rgba(0,0,0,0.3)", borderTopLeftRadius:24, borderTopRightRadius:24, zIndex:100 }}>
        {[...primaryTabs, { key:"more", Icon:MoreHorizontal, label:"More", badge:0 }].map(({ key, Icon, label }) => {
          const isActive = key==="more" ? isMoreTab : tab===key;
          const badgeCount = key==="approvals" ? pending.length : key==="settlements" ? pendingSettlements.length : 0;
          return (
            <div key={key} onClick={() => key==="more" ? setShowMoreMenu(true) : setTab(key)} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:3, cursor:"pointer" }}>
              <div style={{ position:"relative", width:52, height:32, borderRadius:20, background:isActive?C.pri+"22":"transparent", display:"flex", alignItems:"center", justifyContent:"center" }}>
                <Icon size={20} color={isActive?C.pri:"rgba(255,255,255,0.4)"} strokeWidth={isActive?2.5:1.8} />
                {badgeCount>0 && (
                  <span style={{ position:"absolute", top:-2, right:8, width:8, height:8, borderRadius:"50%", background:C.red, border:"2px solid #181828" }} />
                )}
              </div>
              <span style={{ fontSize:10, color:isActive?C.pri:"rgba(255,255,255,0.4)", fontWeight:isActive?800:500 }}>{key==="overview"?"Overview":key==="approvals"?"Approvals":key==="stores"?"Stores":key==="settlements"?"Settlements":"More"}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}