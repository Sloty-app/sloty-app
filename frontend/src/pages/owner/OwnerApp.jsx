import { AlertCircle, ArrowLeft, BarChart3, Bell, CalendarDays, CheckCircle, Circle, History, LogOut, MapPin, Settings, Tag, Timer, Wallet, XCircle } from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import { Badge, BottomNav, BottomSheet, Btn, Input, Loader, OwnerDashboardSkeleton } from "../../components/UI";
import BookingsTab from "./BookingsTab";
import { C, getCat } from "../../constants";
import CreateStoreScreen from "./CreateStoreScreen";
import DashboardTab from "./DashboardTab";
import HistoryTab from "./HistoryTab";
import { OwnerAnalytics, OwnerBlockedDates, OwnerBreakTimes, OwnerMessages, OwnerOffers } from "./ownerShared";
import OwnerSettings from "./OwnerSettings";
import PayoutsTab from "./PayoutsTab";
import QueueTab from "./QueueTab";
import SlotsTab from "./SlotsTab";
import { api } from "../../api";
import { enablePushNotifications } from "../../utils/push";
import { getISTDateString, getNext7Days } from "../../utils/date";
import { getSocket, joinRoom, leaveRoom } from "../../utils/socket";
import { playChime } from "../../utils/sound";
import { useAuth } from "../../context/AuthContext";

/* ── OwnerApp ── */
export default function OwnerApp() {
  const { user, logout } = useAuth();
  // Restores the tab after a browser-triggered reload (Android killing
  // a backgrounded tab under memory pressure) — see the matching
  // comment in CustomerApp.jsx for the full reasoning.
  const [tab,         setTab]         = useState(() => sessionStorage.getItem("sloty-owner-tab") || "dashboard");
  const [myStore,     setMyStore]     = useState(null);
  const [bookings,    setBookings]    = useState([]);
  const [history,     setHistory]     = useState([]);
  const [histLoading, setHistLoading] = useState(false);
  const [loading,     setLoading]     = useState(true);
  const [showReg,     setShowReg]     = useState(false);

  // Syncs the active tab AND the registration overlay with real browser
  // history, so Android's native back gesture and the on-screen/
  // hardware back button both correctly step backward — closing the
  // registration overlay first if it's open, then navigating tabs.
  const isPoppingRef = useRef(false);
  useEffect(() => {
    if (isPoppingRef.current) { isPoppingRef.current = false; return; }
    window.history.pushState({ tab, overlayOpen: showReg }, "");
  }, [tab, showReg]);
  useEffect(() => {
    const onPopState = (e) => {
      isPoppingRef.current = true;
      if (!e.state?.overlayOpen) setShowReg(false);
      if (e.state?.tab) setTab(e.state.tab);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  const [err,         setErr]         = useState("");
  // Held at this level (not inside OwnerMessages) so the currently-open
  // conversation survives switching to another tab and back — the
  // Messages tab content is conditionally rendered per-tab, which fully
  // unmounts OwnerMessages on every tab switch.
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [otpErr,      setOtpErr]      = useState({});
  // Team member picked to serve each waiting booking (bookingId -> staff _id)
  const [servingPick, setServingPick] = useState({});
  const [reassigning, setReassigning] = useState(null); // bookingId whose "served by" is being changed
  const [staffFilter, setStaffFilter] = useState("all"); // "all" or a staff _id
  const [bookingSearch, setBookingSearch] = useState("");
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [customerHistory, setCustomerHistory] = useState(null); // { name, phone, bookings } | null
  const [customerHistoryLoading, setCustomerHistoryLoading] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const [activity, setActivity] = useState([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [gridDate, setGridDate] = useState(() => getISTDateString());
  const [showManageSlots, setShowManageSlots] = useState(false);
  const [addServiceBooking, setAddServiceBooking] = useState(null); // booking object | null
  const [addServiceErr, setAddServiceErr] = useState("");
  const [addServiceLoading, setAddServiceLoading] = useState(false);
  const [addServiceWarning, setAddServiceWarning] = useState("");

  const addServiceToBooking = async (bookingId, serviceName) => {
    setAddServiceErr(""); setAddServiceLoading(true);
    try {
      const res = await api("PUT", `/bookings/${bookingId}/add-service`, { serviceName });
      setBookings(bk => bk.map(x => x._id===bookingId ? res.booking : x));
      if (res.slotWarning) {
        setAddServiceWarning(res.slotWarning);
      } else {
        setAddServiceBooking(null);
      }
    } catch (e) { setAddServiceErr(e.message); }
    finally { setAddServiceLoading(false); }
  };

  const markAddOnPaid = async (bookingId) => {
    try {
      const res = await api("PUT", `/bookings/${bookingId}/mark-addon-paid`);
      setBookings(bk => bk.map(x => x._id===bookingId ? res.booking : x));
    } catch (e) { /* silent — button stays visible to retry */ }
  };
  // Lets the socket refresh callback below always see the CURRENT tab
  // and date without needing to re-run the whole socket setup/teardown
  // (joining/leaving rooms, attaching listeners) every time either one
  // changes — the effect itself only depends on myStore/user, exactly
  // as it did before this was added.
  const slotsViewRef = useRef({ tab, gridDate: getISTDateString() });
  useEffect(() => { slotsViewRef.current = { tab, gridDate }; }, [tab, gridDate]);
  const [gridSlots, setGridSlots] = useState([]);
  const [gridLoading, setGridLoading] = useState(false);
  const [slotBookings, setSlotBookings] = useState(null); // { time, bookings: [...] } | null

  // Reuses the same /bookings/slots endpoint customers use to see
  // availability — same source of truth for what counts as a slot,
  // what's blocked, what's on break. This deliberately does NOT
  // duplicate that generation logic on the frontend, since blocked
  // dates, break times, and capacity all live there already.
  const fetchGridSlots = async (date) => {
    if (!myStore) return;
    setGridLoading(true);
    try {
      const res = await api("GET", `/bookings/slots/${myStore._id}?date=${date}`);
      setGridSlots(res.slots || []);
    } catch (e) {
      setGridSlots([]);
    } finally {
      setGridLoading(false);
    }
  };

  useEffect(() => { if (tab === "slots" && myStore) fetchGridSlots(gridDate); }, [tab, gridDate, myStore]);

  // Fetched on-demand when the feed is opened, not automatically on
  // every dashboard load — this is a "check when I actually want to"
  // feed, not something worth an extra API call on every visit.
  const openActivity = async () => {
    setShowActivity(true);
    setActivityLoading(true);
    try {
      const res = await api("GET", `/bookings/store/${myStore._id}/activity`);
      setActivity(res.activity || []);
    } catch (e) {
      setActivity([]);
    } finally {
      setActivityLoading(false);
    }
  };

  const openCustomerHistory = async (name, phone) => {
    setCustomerHistory({ name, phone, bookings: [] });
    setCustomerHistoryLoading(true);
    try {
      const res = await api("GET", `/bookings/store/${myStore._id}/customer/${phone}`);
      setCustomerHistory({ name, phone, bookings: res.bookings || [] });
    } catch (e) {
      setCustomerHistory({ name, phone, bookings: [], error: e.message });
    } finally {
      setCustomerHistoryLoading(false);
    }
  };
  const [closingToday, setClosingToday] = useState(false);
  const [closeReason, setCloseReason] = useState("");
  const [closeStatus, setCloseStatus] = useState(null); // { success, error }

  // Reuses the same addBlockedDate endpoint the Settings > Blocked Dates
  // form already calls — a whole-day block for today specifically, just
  // reachable in one tap from the Dashboard for a genuine emergency,
  // instead of navigating to Settings and filling out that form.
  const quickCloseToday = async () => {
    setClosingToday(true); setCloseStatus(null);
    try {
      await api("POST", "/bookings/store/blocked-dates", { date: today, slots: [], reason: closeReason.trim() || "Closed today" });
      setCloseStatus({ success:"Closed for the rest of today" });
      setTimeout(() => { setShowCloseConfirm(false); setCloseReason(""); setCloseStatus(null); }, 1600);
    } catch (e) {
      setCloseStatus({ error: e.message });
    } finally {
      setClosingToday(false);
    }
  };
  const [notifMsg, setNotifMsg] = useState(null); // { text, type } — small self-clearing banner feedback
  const [notifDismissed, setNotifDismissed] = useState(false);

  const handleEnableNotifications = async () => {
    const r = await enablePushNotifications();
    setNotifMsg({ text: r.message, type: r.success ? "success" : "error" });
    if (r.success) setNotifDismissed(true);
    setTimeout(() => setNotifMsg(null), 3500);
  };
  const [success,     setSuccess]     = useState("");
  const [locationSet, setLocationSet] = useState(false);
  const [form, setForm] = useState({
    name:"", category:"salon", phone:"", address:"", email:"",
    city:user.city||"", area:user.area||"", pincode:"", description:"",
    workingHours:{ open:"", close:"" },
  });
  const [services, setServices] = useState([{ name:"", price:0, duration:30 }]);
  const [regPhotos, setRegPhotos] = useState([]);
  const set   = (k,v) => setForm(f=>({...f,[k]:v}));
  const today = getISTDateString();

  const fetchMyStore = async () => {
    setLoading(true);
    try {
      const res = await api("GET", "/stores/owner/my-store");
      setMyStore(res.store);
      if (res.store) {
        const next7 = getNext7Days();
        const from7 = getISTDateString(next7[0]);
        const to7   = getISTDateString(next7[6]);
        const bRes = await api("GET", `/bookings/store/${res.store._id}?from=${from7}&to=${to7}`);
        setBookings(bRes.bookings||[]);
      }
    } catch(e) {
      if (e.message.includes("not registered")||e.message.includes("not found")) setMyStore(null);
    } finally { setLoading(false); }
  };

  const fetchHistory = async (store) => {
    setHistLoading(true);
    try {
      const to   = getISTDateString();
      const from = getISTDateString(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));
      const res  = await api("GET", `/bookings/store/${store._id}?from=${from}&to=${to}`);
      setHistory(res.bookings||[]);
    } catch(e) { console.error(e); } finally { setHistLoading(false); }
  };

  // ── Payouts ──────────────────────────────────────────────────────────────
  const [payoutBalance,   setPayoutBalance]   = useState(0);
  const [payoutHistory,   setPayoutHistory]   = useState([]);
  const [payoutLoading,   setPayoutLoading]   = useState(false);
  const [payoutErr,       setPayoutErr]       = useState("");
  const [requestingPayout, setRequestingPayout] = useState(false);
  const [payoutMsg,       setPayoutMsg]       = useState("");

  const fetchPayouts = async () => {
    setPayoutLoading(true); setPayoutErr("");
    try {
      const res = await api("GET", "/settlements/balance");
      setPayoutBalance(res.pendingBalance || 0);
      setPayoutHistory(res.history || []);
    } catch(e) { setPayoutErr(e.message); }
    finally { setPayoutLoading(false); }
  };

  const requestPayout = async () => {
    setRequestingPayout(true); setPayoutErr(""); setPayoutMsg("");
    try {
      await api("POST", "/settlements/request", {});
      setPayoutMsg("Payout requested! We'll transfer it to your account and update this page once it's done.");
      fetchPayouts();
    } catch(e) { setPayoutErr(e.message); }
    finally { setRequestingPayout(false); }
  };

  useEffect(() => { fetchMyStore(); }, []);
  useEffect(() => { if(tab==="history" && myStore) fetchHistory(myStore); }, [tab]);
  useEffect(() => { if(tab==="payouts") fetchPayouts(); }, [tab]);
  useEffect(() => { sessionStorage.setItem("sloty-owner-tab", tab); }, [tab]);
  useEffect(() => { if(myStore) fetchPayouts(); }, [myStore]); // also loads quietly on dashboard mount, for the summary banner

  // Real-time: join this owner's personal room (new bookings, anywhere)
  // and their store's today-queue room, so the dashboard updates the
  // instant a customer books — no need to wait for a manual refresh.
  // Plays Sloty's own chime while the dashboard tab is open.
  useEffect(() => {
    if (!myStore?._id) return;
    const socket = getSocket();
    const today = getISTDateString();
    joinRoom(`user:${user.id}`);
    joinRoom(`store:${myStore._id}:${today}`);

    const refresh = () => {
      const next7 = getNext7Days();
      const from7 = getISTDateString(next7[0]);
      const to7   = getISTDateString(next7[6]);
      api("GET", `/bookings/store/${myStore._id}?from=${from7}&to=${to7}`).then(r => setBookings(r.bookings||[])).catch(()=>{});
      // Also refresh the slots grid — but only if the owner is
      // actually looking at it right now, so a booking made while
      // they're on the Dashboard doesn't trigger a wasted fetch for a
      // tab that isn't even open.
      if (slotsViewRef.current.tab === "slots") fetchGridSlots(slotsViewRef.current.gridDate);
    };

    const onNewBooking = (payload) => {
      playChime();
      setBookings(prev => [...prev]); // trigger a refetch below
      refresh();
    };
    const onQueueUpdate = () => refresh();

    socket.on("booking:new", onNewBooking);
    socket.on("queue:update", onQueueUpdate);

    return () => {
      leaveRoom(`user:${user.id}`);
      leaveRoom(`store:${myStore._id}:${today}`);
      socket.off("booking:new", onNewBooking);
      socket.off("queue:update", onQueueUpdate);
    };
  }, [myStore?._id, user.id]);

  const registerStore = async () => {
    setErr(""); setSuccess("");
    if (!form.name)    return setErr("Store name is required");
    if (!form.phone)   return setErr("Phone number is required");
    if (!form.email || !form.email.trim()) return setErr("Please enter your email address");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setErr("Enter a valid email address");
    if (!form.address) return setErr("Address is required");
    if (!form.city)    return setErr("Please select your store location");
    if (!form.workingHours.open||!form.workingHours.close) return setErr("Please set working hours");
    if (services.some(s=>!s.name||(!s.isPriceVariable && !s.price))) return setErr("Please fill all service details");
    if (regPhotos.length === 0) return setErr("Please add at least one photo of your store");
    try {
      const { lat, lng, ...formRest } = form;
      await api("POST", "/stores", { ...formRest, services, photos: regPhotos, location: { lat: lat ?? null, lng: lng ?? null } });
      setSuccess("Store registered! Waiting for admin approval.");
      setShowReg(false); fetchMyStore();
    } catch(e) { setErr(e.message); }
  };

  const toggleOpen = async () => {
    try {
      const res = await api("PUT", `/stores/${myStore._id}/toggle-open`);
      setMyStore(s=>({...s,isOpen:res.isOpen}));
    } catch(e) { setErr(e.message); }
  };

  const activeTeam = (myStore?.staff || []).filter(s => s.isActive);
  const assignServer = async (bookingId, staffId) => {
    try {
      const res = await api("PUT", `/bookings/${bookingId}/assign`, { staffId });
      setBookings(bk => bk.map(x => x._id===bookingId ? { ...x, servedBy: res.booking.servedBy, servedByName: res.booking.servedByName } : x));
      setReassigning(null);
    } catch(e) { setOtpErr(er => ({ ...er, [bookingId]: e.message })); }
  };

  const updateStatus = async (id, status) => {
    try {
      await api("PUT", `/bookings/${id}/status`, {status});
      setBookings(b=>b.map(bk=>bk._id===id?{...bk,status}:bk));
    } catch(e) { setErr(e.message); }
  };

  const todayBookings = bookings.filter(b => b.date === today);
  // Includes paid add-ons — same reasoning as the History tab and
  // backend analytics: an add-on the store actually collected is real
  // revenue, not just the original booked price.
  const todayRevenue  = todayBookings.filter(b=>b.status==="completed").reduce((a,b)=>a+(b.service?.price||0)+(b.addedServicesPaymentStatus==="paid"?(b.addedServices||[]).reduce((s,x)=>s+(x.price||0),0):0),0);
  const waiting       = todayBookings.filter(b=>b.status==="confirmed").length;
  const inProgress    = todayBookings.filter(b=>b.status==="in_progress").length;
  const completed     = todayBookings.filter(b=>b.status==="completed").length;
  const noShowToday   = todayBookings.filter(b=>b.status==="no_show").length;
  const queueBookings = staffFilter==="all" ? todayBookings : todayBookings.filter(b => b.staffId === staffFilter);
  // Team member id -> the visit they are on right now (with an estimated
  // finish time from when the OTP was verified plus service + add-on time).
  const busyByMember = {};
  todayBookings.filter(b => b.status === "in_progress" && b.servedBy).forEach(b => {
    const mins = (b.service?.duration || 0) + (b.addedServices || []).reduce((a, x) => a + (x.duration || 0), 0);
    const freeAt = b.startedAt && mins ? new Date(new Date(b.startedAt).getTime() + mins * 60000).toLocaleTimeString("en-IN", { hour:"numeric", minute:"2-digit", timeZone:"Asia/Kolkata" }) : "";
    busyByMember[b.servedBy] = { ...b, freeAt };
  });

  // Primary four live in the fixed bottom nav (same component/pattern
  // as CustomerApp) — always visible, no scrolling. Everything else is
  // one tap away behind "More", rather than the old 10-wide horizontal
  // scroll strip where the last several tabs were only discoverable by
  // scrolling with nothing but a fade hint to suggest they existed.
  const MORE_TABS = [
    { key:"slots",     icon:CalendarDays, label:"Slots"     },
    { key:"offers",    icon:Tag,          label:"Offers"    },
    { key:"history",   icon:History,      label:"History"   },
    { key:"analytics", icon:BarChart3,    label:"Analytics" },
    { key:"payouts",   icon:Wallet,       label:"Payouts"   },
    { key:"settings",  icon:Settings,     label:"Settings"  },
  ];
  const isMoreTab = MORE_TABS.some(t => t.key === tab);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const OWNER_BOTTOM_TABS = [["","Dashboard","dashboard"],["","Queue","queue"],["","Bookings","bookings"],["","Messages","messages"],["","More","more"]];
  const onOwnerNavChange = (key) => {
    if (key === "more") { setShowMoreMenu(true); return; }
    setTab(key);
  };

  if (loading) return (
    <div className="desk-col" style={{ minHeight:"100vh", background:C.bg, fontFamily:"'Nunito',sans-serif", paddingBottom:80 }}>
      <div style={{ background:`linear-gradient(135deg,${C.sec},#2D1B4E)`, padding:"44px 20px 24px", borderBottomLeftRadius:28, borderBottomRightRadius:28 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <p style={{ fontSize:10, color:"rgba(255,255,255,0.4)", letterSpacing:2 }}>OWNER DASHBOARD</p>
            <h2 style={{ fontSize:20, fontWeight:900, color:"#fff", marginTop:4 }}>Loading Store...</h2>
          </div>
        </div>
      </div>
      <OwnerDashboardSkeleton />
    </div>
  );

  /* ── No store registered ── */
  if (!myStore) return <CreateStoreScreen
    err={err}
    form={form}
    locationSet={locationSet}
    logout={logout}
    regPhotos={regPhotos}
    registerStore={registerStore}
    services={services}
    set={set}
    setLocationSet={setLocationSet}
    setRegPhotos={setRegPhotos}
    setServices={setServices}
    setShowReg={setShowReg}
    showReg={showReg}
    success={success}
    user={user}
  />;

  /* ── Pending approval — shows what was submitted, and lets the owner
     review/correct it while waiting, rather than leaving them with no
     visibility into their own submission. Reuses the exact same
     OwnerSettings component (and the exact same PUT /stores/:id save
     path) used for an already-approved store's Settings tab — editing
     a pending store works identically, nothing here needed to change
     to support it. ── */
  if (!myStore.isApproved) return (
    <div className="desk-col" style={{ minHeight:"100vh", background:C.bg, fontFamily:"'Nunito',sans-serif" }}>
      <div style={{ background:`linear-gradient(135deg,${C.sec},#2D1B4E)`, padding:"44px 20px 24px", borderBottomLeftRadius:28, borderBottomRightRadius:28 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
          <div>
            <p style={{ fontSize:10, color:"rgba(255,255,255,0.4)", letterSpacing:2 }}>OWNER DASHBOARD</p>
            <h2 style={{ fontSize:20, fontWeight:900, color:"#fff", marginTop:4 }}>Welcome, {user.name?.split(" ")[0]}</h2>
          </div>
          <button onClick={logout} style={{ background:"rgba(255,255,255,0.08)", border:"1px solid rgba(255,255,255,0.12)", borderRadius:10, padding:"8px 14px", color:"rgba(255,255,255,0.5)", fontSize:12, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", gap:6 }}>
            <LogOut size={13} /> Logout
          </button>
        </div>
        <div style={{ background:"rgba(255,255,255,0.1)", borderRadius:16, padding:"14px 16px", display:"flex", gap:12, alignItems:"center" }}>
          <div style={{ width:44, height:44, borderRadius:14, background:C.acc+"25", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <Timer size={22} color={C.acc} strokeWidth={1.8} />
          </div>
          <div>
            <p style={{ fontSize:14, fontWeight:900, color:"#fff" }}>Waiting for Approval</p>
            <p style={{ fontSize:11, color:"rgba(255,255,255,0.6)", marginTop:2 }}>You can review and edit your details below while you wait</p>
          </div>
        </div>
      </div>
      <div style={{ padding:20 }}>
        <OwnerSettings myStore={myStore} onUpdate={(updated) => setMyStore(updated)} user={user} />
      </div>
    </div>
  );

  /* ── Main Dashboard ── */
  const cat = getCat(myStore.category);
  const CatIcon = cat.Icon;

  return (
    <div style={{ minHeight:"100vh", background:C.bg, fontFamily:"'Nunito',sans-serif", paddingBottom:20 }}>

      {/* Header */}
      <div style={{ background:`linear-gradient(135deg,${C.sec},#2D1B4E)`, padding:"44px 20px 20px", borderBottomLeftRadius:28, borderBottomRightRadius:28 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
          <div style={{ display:"flex", gap:12, alignItems:"center" }}>
            <div style={{ width:48, height:48, borderRadius:16, background:cat.color+"33", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <CatIcon size={24} color={cat.color} strokeWidth={1.8} />
            </div>
            <div>
              <p style={{ fontSize:10, color:"rgba(255,255,255,0.4)", letterSpacing:2 }}>OWNER DASHBOARD</p>
              <h2 style={{ fontSize:18, fontWeight:900, color:"#fff", marginTop:2 }}>{myStore.name}</h2>
              <div style={{ display:"flex", alignItems:"center", gap:5, marginTop:2 }}>
                <MapPin size={11} color="rgba(255,255,255,0.4)" />
                <p style={{ fontSize:11, color:"rgba(255,255,255,0.4)" }}>{myStore.area&&`${myStore.area}, `}{myStore.city}</p>
              </div>
            </div>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:8, alignItems:"flex-end" }}>
            <button onClick={toggleOpen} style={{ background:myStore.isOpen?C.green+"22":C.red+"22", color:myStore.isOpen?C.green:C.red, border:`2px solid ${myStore.isOpen?C.green:C.red}33`, borderRadius:10, padding:"7px 14px", fontSize:12, fontWeight:800, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", gap:6 }}>
              <Circle size={8} color={myStore.isOpen?C.green:C.red} fill={myStore.isOpen?C.green:C.red} />
              {myStore.isOpen?"Open":"Closed"}
            </button>
            <button onClick={logout} style={{ background:"transparent", color:"rgba(255,255,255,0.3)", border:"none", fontSize:11, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", gap:4 }}>
              <LogOut size={11} /> Logout
            </button>
          </div>
        </div>
      </div>

      {/* Shown only while inside a "More" screen — the bottom nav no
          longer has a highlighted item for these, so this gives back
          both orientation (which section is this?) and a one-tap way
          out, instead of the old tab strip's always-visible labels. */}
      {isMoreTab && (
        <div style={{ display:"flex", alignItems:"center", gap:10, padding:"14px 16px", background:C.card, boxShadow:"0 2px 8px rgba(0,0,0,0.06)" }}>
          <button onClick={() => setTab("dashboard")} style={{ background:"none", border:"none", padding:4, cursor:"pointer", display:"flex", alignItems:"center" }}>
            <ArrowLeft size={18} color={C.muted} />
          </button>
          <span style={{ fontSize:14, fontWeight:800, color:C.text }}>{MORE_TABS.find(t => t.key === tab)?.label}</span>
        </div>
      )}

      {/* Dashboard and Analytics use desktop grids; every other tab is a
          single column of cards and forms, kept to a readable width on
          wide screens (desk-col only applies from 1024px up). */}
      <div className={tab==="dashboard"||tab==="analytics" ? undefined : "desk-inner"} style={{ padding:"16px 16px 100px" }}>

        {/* ── Dashboard ── */}
        {tab==="dashboard" && (
          <DashboardTab
            bookings={bookings}
            completed={completed}
            handleEnableNotifications={handleEnableNotifications}
            notifDismissed={notifDismissed}
            notifMsg={notifMsg}
            openActivity={openActivity}
            payoutBalance={payoutBalance}
            setNotifDismissed={setNotifDismissed}
            setShowCloseConfirm={setShowCloseConfirm}
            setTab={setTab}
            today={today}
            todayBookings={todayBookings}
            todayRevenue={todayRevenue}
            waiting={waiting}
          />
        )}

        {/* ── Queue ── */}
        {tab==="queue" && (
          <QueueTab
            activeTeam={activeTeam}
            assignServer={assignServer}
            busyByMember={busyByMember}
            completed={completed}
            inProgress={inProgress}
            markAddOnPaid={markAddOnPaid}
            myStore={myStore}
            noShowToday={noShowToday}
            openCustomerHistory={openCustomerHistory}
            otpErr={otpErr}
            queueBookings={queueBookings}
            reassigning={reassigning}
            servingPick={servingPick}
            setAddServiceBooking={setAddServiceBooking}
            setAddServiceErr={setAddServiceErr}
            setAddServiceWarning={setAddServiceWarning}
            setBookings={setBookings}
            setOtpErr={setOtpErr}
            setReassigning={setReassigning}
            setServingPick={setServingPick}
            setStaffFilter={setStaffFilter}
            staffFilter={staffFilter}
            updateStatus={updateStatus}
            waiting={waiting}
          />
        )}

        {/* ── Bookings ── */}
        {tab==="bookings" && (
          <BookingsTab
            bookingSearch={bookingSearch}
            bookings={bookings}
            openCustomerHistory={openCustomerHistory}
            setBookingSearch={setBookingSearch}
            today={today}
            todayRevenue={todayRevenue}
          />
        )}

        {/* ── Slots ── */}
        {tab==="slots" && (
          <SlotsTab
            bookings={bookings}
            gridDate={gridDate}
            gridLoading={gridLoading}
            gridSlots={gridSlots}
            setGridDate={setGridDate}
            setShowManageSlots={setShowManageSlots}
            setSlotBookings={setSlotBookings}
            today={today}
          />
        )}

        {/* ── Offers ── */}
        {tab==="offers" && <Suspense fallback={<Loader text="Loading offers..." />}><OwnerOffers services={myStore?.services} /></Suspense>}

        {/* ── Messages ── */}
        {tab==="messages" && <Suspense fallback={<Loader text="Loading messages..." />}><OwnerMessages activeId={activeConversationId} setActiveId={setActiveConversationId} /></Suspense>}

        {/* ── History ── */}
        {tab==="history" && (
          <HistoryTab histLoading={histLoading} history={history} />
        )}

        {tab==="analytics" && <Suspense fallback={<Loader text="Loading analytics..." />}><OwnerAnalytics /></Suspense>}

        {tab==="payouts" && (
          <PayoutsTab
            payoutBalance={payoutBalance}
            payoutErr={payoutErr}
            payoutHistory={payoutHistory}
            payoutLoading={payoutLoading}
            payoutMsg={payoutMsg}
            requestPayout={requestPayout}
            requestingPayout={requestingPayout}
          />
        )}

        {tab==="settings" && <OwnerSettings myStore={myStore} onUpdate={(updated) => setMyStore(updated)} user={user} />}
      </div>

      <BottomSheet open={showCloseConfirm} onClose={() => { setShowCloseConfirm(false); setCloseStatus(null); }} title="Close for the rest of today?">
        {closeStatus?.success ? (
          <div style={{ textAlign:"center", padding:"20px 0" }}>
            <CheckCircle size={36} color={C.green} />
            <p style={{ fontSize:14, fontWeight:800, color:C.green, marginTop:10 }}>{closeStatus.success}</p>
          </div>
        ) : (
          <>
            <p style={{ fontSize:13, color:C.muted, marginBottom:16, lineHeight:1.5 }}>
              This blocks all remaining slots today — existing customer bookings aren't affected, but no new bookings can be made for the rest of today.
            </p>
            <Input label="Reason (optional)" placeholder="e.g. Emergency, unwell" value={closeReason} onChange={e=>setCloseReason(e.target.value)} />
            {closeStatus?.error && (
              <div style={{ background:C.red+"12", border:`1.5px solid ${C.red}33`, borderRadius:12, padding:"10px 14px", marginBottom:14, display:"flex", gap:8, alignItems:"center" }}>
                <AlertCircle size={14} color={C.red} />
                <p style={{ color:C.red, fontSize:12, fontWeight:700 }}>{closeStatus.error}</p>
              </div>
            )}
            <Btn onClick={quickCloseToday} disabled={closingToday} color={C.red}>
              {closingToday ? "Closing..." : "Close for Today"}
            </Btn>
          </>
        )}
      </BottomSheet>

      <BottomSheet open={!!customerHistory} onClose={() => setCustomerHistory(null)} title={customerHistory?.name || "Customer History"}>
        {customerHistory && (
          customerHistoryLoading ? (
            <div style={{ textAlign:"center", padding:"30px 0" }}><Loader /></div>
          ) : customerHistory.error ? (
            <p style={{ fontSize:13, color:C.red, textAlign:"center", padding:"20px 0" }}>{customerHistory.error}</p>
          ) : customerHistory.bookings.length === 0 ? (
            <p style={{ fontSize:13, color:C.muted, textAlign:"center", padding:"20px 0" }}>No booking history found for this customer.</p>
          ) : (
            <div>
              <p style={{ fontSize:12, color:C.muted, marginBottom:16 }}>{customerHistory.bookings.length} total booking{customerHistory.bookings.length!==1?"s":""} at your store</p>
              {customerHistory.bookings.map(b => (
                <div key={b._id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"11px 0", borderBottom:"1px solid #F0F2F8" }}>
                  <div>
                    <p style={{ fontSize:13, fontWeight:800, color:C.text }}>{b.service?.name}</p>
                    <p style={{ fontSize:11, color:C.muted, marginTop:2 }}>{new Date(b.date).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})} · {b.timeSlot}</p>
                    {b.addedServices?.length > 0 && (
                      <p style={{ fontSize:10, color:"#B8860B", fontWeight:700, marginTop:2 }}>+ {b.addedServices.map(s=>s.name).join(", ")}</p>
                    )}
                    {b.status==="cancelled" && b.cancelReason && (
                      <p style={{ fontSize:10, color:C.red, fontStyle:"italic", marginTop:2 }}>Cancelled: "{b.cancelReason}"</p>
                    )}
                  </div>
                  <Badge color={b.status==="completed"?C.green:b.status==="in_progress"?C.pri:b.status==="confirmed"?C.blue:C.red} text={b.status.replace("_"," ")} />
                </div>
              ))}
            </div>
          )
        )}
      </BottomSheet>

      <BottomSheet open={showActivity} onClose={() => setShowActivity(false)} title="Recent Activity">
        {activityLoading ? (
          <div style={{ textAlign:"center", padding:"30px 0" }}><Loader /></div>
        ) : activity.length === 0 ? (
          <div style={{ textAlign:"center", padding:"30px 0" }}>
            <div style={{ width:44, height:44, borderRadius:14, background:C.pri+"15", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 10px" }}><Bell size={20} color={C.pri} /></div>
            <p style={{ color:C.muted, fontSize:13, fontWeight:700 }}>No recent activity yet</p>
          </div>
        ) : (
          <div>
            {activity.map(a => (
              <div key={a._id} style={{ display:"flex", gap:10, padding:"11px 0", borderBottom:"1px solid #F0F2F8" }}>
                <div style={{ width:32, height:32, borderRadius:10, background:(a.type==="booking_cancelled"?C.red:C.green)+"15", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  {a.type==="booking_cancelled" ? <XCircle size={15} color={C.red} /> : <CheckCircle size={15} color={C.green} />}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <p style={{ fontSize:13, fontWeight:800, color:C.text }}>{a.title}</p>
                  <p style={{ fontSize:12, color:C.muted, marginTop:2, lineHeight:1.4 }}>{a.message}</p>
                  <p style={{ fontSize:10, color:C.muted, marginTop:4 }}>{new Date(a.createdAt).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit",hour12:true})}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </BottomSheet>

      <BottomSheet open={!!slotBookings} onClose={() => setSlotBookings(null)} title={slotBookings ? (slotBookings.bookings.length ? `${slotBookings.time} — ${slotBookings.bookings.length} booked` : slotBookings.time) : "Slot"}>
        {slotBookings && slotBookings.bookings.length === 0 && (
          <p style={{ fontSize:13, color:C.muted, textAlign:"center", padding:"20px 0" }}>This slot is marked booked, but the customer details couldn't be matched — check the Bookings tab for this date directly.</p>
        )}
        {slotBookings && slotBookings.bookings.map(b => (
          <div key={b._id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"11px 0", borderBottom:"1px solid #F0F2F8" }}>
            <div>
              <p onClick={() => { setSlotBookings(null); openCustomerHistory(b.customerName, b.customerPhone); }} style={{ fontSize:14, fontWeight:800, color:C.text, cursor:"pointer" }}>{b.customerName}</p>
              <p style={{ fontSize:11, color:C.muted, marginTop:2 }}>{b.customerPhone} · {b.service?.name}{b.staffName?` · ${b.staffName}`:""}</p>
            </div>
            <Badge color={b.status==="completed"?C.green:b.status==="in_progress"?C.pri:C.blue} text={b.status.replace("_"," ")} />
          </div>
        ))}
      </BottomSheet>

      <BottomSheet open={showManageSlots} onClose={() => { setShowManageSlots(false); fetchGridSlots(gridDate); }} title="Manage Slots">
        <Suspense fallback={<Loader text="Loading..." />}>
          <OwnerBlockedDates />
          <OwnerBreakTimes />
        </Suspense>
      </BottomSheet>

      <BottomSheet open={!!addServiceBooking} onClose={() => setAddServiceBooking(null)} title={addServiceBooking ? `Add Service — ${addServiceBooking.customerName}` : "Add Service"}>
        {addServiceWarning && (
          <div style={{ background:C.acc+"18", border:`1.5px solid ${C.acc}`, borderRadius:12, padding:"12px 14px", marginBottom:14, display:"flex", gap:8, alignItems:"flex-start" }}>
            <AlertCircle size={15} color="#92610A" style={{ flexShrink:0, marginTop:1 }} />
            <div>
              <p style={{ fontSize:12, color:"#92610A", fontWeight:700, marginBottom:8 }}>{addServiceWarning}</p>
              <button onClick={()=>{setAddServiceBooking(null); setAddServiceWarning("");}} style={{ padding:"7px 16px", background:"#92610A", color:"#fff", border:"none", borderRadius:8, fontWeight:800, fontSize:12, cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}>
                Got it, added anyway
              </button>
            </div>
          </div>
        )}
        {addServiceErr && <p style={{ color:C.red, fontSize:12, fontWeight:700, marginBottom:10 }}>{addServiceErr}</p>}
        {!addServiceWarning && myStore?.services?.map(s => (
          <button
            key={s.name}
            disabled={addServiceLoading}
            onClick={() => addServiceToBooking(addServiceBooking._id, s.name)}
            style={{ width:"100%", display:"flex", justifyContent:"space-between", alignItems:"center", padding:"13px 14px", background:"#fff", border:"1.5px solid #E8ECF5", borderRadius:12, marginBottom:8, cursor:addServiceLoading?"not-allowed":"pointer", fontFamily:"'Nunito',sans-serif", opacity:addServiceLoading?0.6:1 }}
          >
            <div style={{ textAlign:"left" }}>
              <p style={{ fontSize:13, fontWeight:800, color:C.text }}>{s.name}</p>
              <p style={{ fontSize:11, color:C.muted }}>{s.duration} min</p>
            </div>
            <span style={{ fontSize:14, fontWeight:900, color:C.pri }}>{s.isFree ? "FREE" : s.isPriceVariable ? "On Inspection" : `₹${s.price}`}</span>
          </button>
        ))}
      </BottomSheet>

      <BottomSheet open={showMoreMenu} onClose={() => setShowMoreMenu(false)} title="More">
        {MORE_TABS.map(({ key, icon: Icon, label }) => (
          <button
            key={key}
            onClick={() => { setTab(key); setShowMoreMenu(false); }}
            style={{ width:"100%", display:"flex", alignItems:"center", gap:12, padding:"13px 14px", background:tab===key?C.pri+"10":"#fff", border:`1.5px solid ${tab===key?C.pri+"33":"#E8ECF5"}`, borderRadius:12, marginBottom:8, cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}
          >
            <Icon size={17} color={tab===key?C.pri:C.muted} strokeWidth={tab===key?2.5:1.8} />
            <span style={{ fontSize:14, fontWeight:800, color:tab===key?C.pri:C.text }}>{label}</span>
          </button>
        ))}
      </BottomSheet>

      <BottomNav tabs={OWNER_BOTTOM_TABS} active={isMoreTab ? "more" : tab} onChange={onOwnerNavChange} />
    </div>
  );
}