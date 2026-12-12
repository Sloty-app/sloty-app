import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import BookingScreen from "./BookingScreen";
import { BottomSheet, Btn, Card, Input, Loader, LocationDetector, MapPicker, SlotPicker, Toast, TopBar } from "../../components/UI";
import { C, DAY, MON } from "../../constants";
import ConfirmedScreen from "./ConfirmedScreen";
import CustomerSettings from "./CustomerSettings";
import FavoritesScreen from "./FavoritesScreen";
import HelpScreen from "./HelpScreen";
import HomeScreen from "./HomeScreen";
import MyBookingsScreen from "./MyBookingsScreen";
import PaymentScreen from "./PaymentScreen";
import { PrivacyPolicy, RECENT_KEY, SEARCH_PROMPTS, StarRow, TermsOfService, expandSearchQuery, loadRazorpay, loadRecents } from "./customerShared";
import ProfileCompletionScreen from "./ProfileCompletionScreen";
import ProfileScreen from "./ProfileScreen";
import StoreDetailScreen from "./StoreDetailScreen";
import StoresScreen from "./StoresScreen";
import { api } from "../../api";
import { getISTDateNum, getISTDateString, getISTDay, getISTMonthIdx, getNext7Days } from "../../utils/date";
import { getSocket, joinRoom, leaveRoom } from "../../utils/socket";
import { haversineKm } from "../../utils/geo";
import { playChime, playSoftPing } from "../../utils/sound";
import { useAuth } from "../../context/AuthContext";
import { useRotatingPlaceholder } from "../../components/HomeSections";

export default function CustomerApp() {
  const { user, logout, refreshUser } = useAuth();

  // Restores the tab you were on if the browser reloaded this page in
  // the background (very common on Android — the OS kills backgrounded
  // tabs under memory pressure, and returning to it triggers a full
  // reload that would otherwise always land back on Home). Only the
  // top-level tab is restored, not the deeper `screen` — a specific
  // sub-screen like a store's detail page depends on other state (which
  // store, which booking) that genuinely can't survive a reload, so
  // restoring it directly risks landing on a broken/empty screen. The
  // tab itself is always safe, since each tab's main view is
  // self-contained.
  const [tab,           setTab]          = useState(() => sessionStorage.getItem("sloty-customer-tab") || "home");
  const [screen,        setScreen]       = useState("home");
  const [stores,        setStores]       = useState([]);
  const [myBookings,    setMyBookings]   = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(true); // true until the first /bookings/my fetch resolves
  const [selCat,        setSelCat]       = useState(null);
  const [selGroup,      setSelGroup]     = useState(null); // active home-screen group ("health"/"mechanic"/"beauty"), or null
  const [selStore,      setSelStore]     = useState(null);
  const [selServices,   setSelServices]  = useState([]); // multi-select — array of {name,price,duration}
  const [selStaff,      setSelStaff]     = useState(null);
  const [staffSpecFilter, setStaffSpecFilter] = useState("All");
  const [selSlot,       setSelSlot]      = useState(null);
  const [selDateIdx,    setSelDateIdx]   = useState(0);
  const [slots,         setSlots]        = useState([]);
  const [dayClosure,    setDayClosure]   = useState({ isWholeDayClosed:false, closureReason:null });
  const [rescheduleModal,       setRescheduleModal]       = useState(null); // booking being rescheduled
  const [rescheduleDateIdx,     setRescheduleDateIdx]     = useState(0);
  const [rescheduleSlot,        setRescheduleSlot]        = useState(null);
  const [rescheduleSlots,       setRescheduleSlots]       = useState([]);
  const [rescheduleSlotsLoading,setRescheduleSlotsLoading]= useState(false);
  const [rescheduleDayClosure,  setRescheduleDayClosure]  = useState({ isWholeDayClosed:false, closureReason:null });
  const [rescheduling,          setRescheduling]          = useState(false);
  const [slotsLoading,  setSlotsLoading] = useState(false);
  const [confirmed,     setConfirmed]    = useState(null);
  const [loading,       setLoading]      = useState(false);
  const [search,        setSearch]       = useState("");
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [recentSearches, setRecentSearches] = useState(loadRecents);
  const [detailTab, setDetailTab] = useState("services"); // store detail: "services" | "reviews" | "info"
  const [storeReviews, setStoreReviews] = useState([]);
  const [reviewsPage, setReviewsPage] = useState(1);
  const [reviewsHasMore, setReviewsHasMore] = useState(false);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  // Reviews now live behind their own paginated endpoint (getStore no
  // longer returns them at all — see backend). Fetched once the Reviews
  // tab is actually opened, not eagerly with the rest of the store, so
  // browsing Services never pays for reviews nobody asked to see.
  const fetchStoreReviews = async (storeId, page = 1) => {
    setReviewsLoading(true);
    try {
      const res = await api("GET", `/stores/${storeId}/reviews?page=${page}&limit=10`);
      setStoreReviews(prev => page === 1 ? (res.reviews||[]) : [...prev, ...(res.reviews||[])]);
      setReviewsHasMore(!!res.hasMore);
      setReviewsPage(page);
    } catch (e) { /* non-critical */ }
    finally { setReviewsLoading(false); }
  };
  const searchPrompt = useRotatingPlaceholder(SEARCH_PROMPTS);
  // Commits a search: remembers it (max 6, most recent first), then
  // jumps to the results screen. Used by Enter, suggestions, recents
  // and trending chips so they all behave identically.
  const commitSearch = (term) => {
    const t = (term || "").trim();
    if (!t) return;
    setSearch(t); setSelCat(null); setSelGroup(null); setScreen("stores"); fetchStores(); setShowSearchSuggestions(false);
    setRecentSearches(prev => {
      const next = [t, ...prev.filter(r => r.toLowerCase() !== t.toLowerCase())].slice(0, 6);
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };
  const [filter,        setFilter]       = useState("All");
  const [viewMode,      setViewMode]     = useState("list"); // "list" | "map"
  const [sortNearest,   setSortNearest]  = useState(false);
  const [myLocation,    setMyLocation]   = useState(null); // { lat, lng } — captured lazily, best-effort
  const [err,           setErr]          = useState("");
  const [userCity,      setUserCity]     = useState(user.city||"");
  const [userArea,      setUserArea]     = useState(user.area||"");
  // Blocks every screen until a new customer completes their profile —
  // Google Sign-In in particular skips phone entirely, and any new
  // signup could be missing city, which store search/distance depend
  // on. Recomputed fresh from `user` each render rather than frozen at
  // mount, so it correctly clears the moment the profile is completed.
  const hasPlaceholderEmail = /^\d{10}@sloty\.com$/i.test(user.email||"");
  const needsProfileCompletion = !user.city?.trim() || !user.phone?.trim() || hasPlaceholderEmail;
  const [profileForm,   setProfileForm]   = useState({ phone: user.phone||"", city: user.city||"", area: user.area||"", email: hasPlaceholderEmail?"":(user.email||"") });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileErr,    setProfileErr]    = useState("");
  const [showLocPicker, setShowLocPicker]= useState(false);
  const [showSettings,  setShowSettings] = useState(false);
  const [showChat,      setShowChat]     = useState(false);
  const [showReferral,  setShowReferral] = useState(false);
  const [photoViewerIdx, setPhotoViewerIdx] = useState(null); // index of photo shown full-screen, or null
  const swipeStartXRef = useRef(null); // tracks touch start position for swipe-to-navigate in the photo viewer
  const [storeOffersMap, setStoreOffersMap] = useState({}); // { storeId: { discountType, discountValue, title } } for badges on store cards
  const [storeOffers,    setStoreOffers]    = useState([]);   // active offers for the currently viewed store
  const [selectedOffer,  setSelectedOffer]  = useState(null); // offer chosen at checkout, or null
  const [showAssistant, setShowAssistant] = useState(false);
  const [useWallet,     setUseWallet]    = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [referralEnabled, setReferralEnabled] = useState(false);
  const [upiEnabled, setUpiEnabled] = useState(false);
  // "cash" (pay the store directly) or "upi" (pay online now via
  // Razorpay). pendingPayment holds the booking+order details between
  // the booking being reserved and payment actually completing —
  // while it's set, the checkout screen shows a "complete payment"
  // step instead of jumping straight to the confirmation screen.
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [pendingPayment, setPendingPayment] = useState(null);
  const [paymentTimer, setPaymentTimer] = useState(300);
  const [payingNow, setPayingNow] = useState(false);
  const [switchingToCash, setSwitchingToCash] = useState(false);
  const [toast,         setToast]        = useState(null);

  // ── Review modal state ──────────────────────────────────────────────────
  const [reviewModal,      setReviewModal]      = useState(null); // booking being reviewed
  const [cancelModal,      setCancelModal]      = useState(null); // booking currently being cancelled
  const [cancelReason,     setCancelReason]     = useState("");
  const [cancelReasonOther, setCancelReasonOther] = useState("");
  const [cancelling,       setCancelling]       = useState(false);
  const [reviewRating,     setReviewRating]     = useState(0);
  const [reviewComment,    setReviewComment]    = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewedStores,   setReviewedStores]   = useState(new Set());

  // ── Favorites state ──────────────────────────────────────────────────────
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [favStores,   setFavStores]   = useState([]);
  const [favLoading,  setFavLoading]  = useState(false);

  // ── Live queue position state ────────────────────────────────────────────
  const [queueAhead, setQueueAhead] = useState({}); // { [bookingId]: numberAhead }

  // ── Book Again state ─────────────────────────────────────────────────────
  const [bookAgainId, setBookAgainId] = useState(null);

  // ── Help & Support state ─────────────────────────────────────────────────
  const [openFaq,        setOpenFaq]        = useState(null);
  const [myTickets,      setMyTickets]      = useState([]);
  const [showReportForm, setShowReportForm] = useState(false);
  const [legalOverlay, setLegalOverlay] = useState(null); // null | "terms" | "privacy" — shown in-app from Settings, wired into the same back-gesture system as every other overlay below

  // Syncs internal navigation (screen/tab, plus every overlay: Settings,
  // Chat, Referral, AI Assistant, Location Picker, Report a Problem,
  // and the in-Settings Terms/Privacy pages) with real browser history,
  // so Android's native back gesture and the on-screen/hardware back
  // button both correctly step backward.
  //
  // Each history entry stores a FULL snapshot of every overlay flag —
  // not just a single "is something open" boolean — specifically so
  // NESTED overlays restore correctly. Opening Terms from within
  // Settings, then going back, needs to land on "Settings open, Terms
  // closed," not just "some overlay was open" (a boolean couldn't
  // distinguish those two states, which was a real bug in an earlier
  // version of this).
  const isPoppingRef = useRef(false);
  useEffect(() => {
    if (isPoppingRef.current) { isPoppingRef.current = false; return; }
    window.history.pushState({
      screen, tab, showLocPicker, showSettings, showChat,
      showReferral, showAssistant, showReportForm, legalOverlay,
    }, "");
  }, [screen, tab, showLocPicker, showSettings, showChat, showReferral, showAssistant, showReportForm, legalOverlay]);
  useEffect(() => {
    const onPopState = (e) => {
      isPoppingRef.current = true;
      if (!e.state) return;
      setShowLocPicker(!!e.state.showLocPicker);
      setShowSettings(!!e.state.showSettings);
      setShowChat(!!e.state.showChat);
      setShowReferral(!!e.state.showReferral);
      setShowAssistant(!!e.state.showAssistant);
      setShowReportForm(!!e.state.showReportForm);
      setLegalOverlay(e.state.legalOverlay || null);
      if (e.state.screen) setScreen(e.state.screen);
      if (e.state.tab)    setTab(e.state.tab);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  // Closing from the UI steps back through history instead of pushing a new
  // "closed" entry — otherwise the open entry stays behind it and a back
  // swipe re-opens the assistant.
  const closeAssistant = () => {
    if (window.history.state?.showAssistant) window.history.back();
    else setShowAssistant(false);
  };
  const [reportCategory, setReportCategory] = useState("booking_issue");
  const [reportSubject,  setReportSubject]  = useState("");
  const [reportMessage,  setReportMessage]  = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);

  const showToast = useCallback((msg, type="success") => setToast({ msg, type }), []);
  const dates = getNext7Days();
  const activeStaff = selStore?.staff?.filter(s => s.isActive) || [];
  const needsStaff = !!(selStore?.hasStaff && activeStaff.length > 0);
  const staffSpecs = ["All", ...new Set(activeStaff.map(s => s.specialization).filter(Boolean))];
  const visibleStaff = staffSpecFilter === "All" ? activeStaff : activeStaff.filter(s => s.specialization === staffSpecFilter);

  // Shared across every StoreCard list — one stable reference instead
  // of a fresh inline arrow function at each of the three render sites,
  // so memoized cards don't re-render just because this prop identity
  // changed on every parent render.
  const handleSelectStore = useCallback((s) => { setSelStore(s); setDetailTab("services"); setStoreReviews([]); setReviewsPage(1); setReviewsHasMore(false); setScreen("detail"); }, []);

  const openBooking = useCallback((store) => {
    setSelStore(store);
    setSelServices([]);
    setSelStaff(null);
    setStaffSpecFilter("All");
    setSelSlot(null);
    setSelDateIdx(0);
    setUseWallet(false);
    setScreen("booking");
    // Fetch fresh wallet balance each time booking screen opens
    api("GET", "/referral/my").then(res => { setWalletBalance(res.walletBalance || 0); setReferralEnabled(!!res.programEnabled); }).catch(()=>{});
  }, []);

  // Toggles a service in/out of the multi-select. Matched by name since
  // that's the stable identifier shared with the backend's service list.
  const toggleService = (svc) => {
    setSelServices(prev =>
      prev.some(s => s.name === svc.name)
        ? prev.filter(s => s.name !== svc.name)
        : [...prev, svc]
    );
    setSelSlot(null); // total duration changed — old slot may no longer be valid
  };

  const totalServicePrice    = selServices.reduce((sum, s) => sum + s.price, 0);
  const totalServiceDuration = selServices.reduce((sum, s) => sum + s.duration, 0);
  // If any selected service has no fixed price (PPF, repairs needing
  // unknown parts), online prepayment/wallet/offers don't make sense —
  // none of them can be calculated against an unknown amount. Also
  // enforced server-side in bookingController.js — this is just the
  // matching UI-level restriction, not the actual security boundary.
  const hasVariablePriceSelected = selServices.some(s => s.isPriceVariable);

  const CANCEL_REASONS = [
    "Change of plans",
    "Found another option",
    "Booked by mistake",
    "Price too high",
    "Other",
  ];

  const openCancelModal = (booking) => {
    setCancelModal(booking);
    setCancelReason("");
    setCancelReasonOther("");
  };

  const confirmCancelBooking = async () => {
    if (!cancelModal) return;
    const reason = cancelReason === "Other" ? (cancelReasonOther.trim() || "Other") : cancelReason;
    if (!reason) { showToast("Please select a reason", "error"); return; }
    setCancelling(true);
    try {
      const res = await api("PUT", `/bookings/${cancelModal._id}/cancel`, { reason });
      if (res.refund?.refunded) {
        showToast(`Booking cancelled — ₹${res.refund.amount} credited to your wallet`);
        api("GET", "/referral/my").then(r => { setWalletBalance(r.walletBalance || 0); setReferralEnabled(!!r.programEnabled); }).catch(()=>{});
      } else if (res.refund && !res.refund.refunded) {
        showToast(`Booking cancelled — no refund (${res.refund.reason})`, "error");
      } else {
        showToast("Booking cancelled");
      }
      setCancelModal(null);
      fetchMyBookings();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setCancelling(false);
    }
  };

  const rescheduleDates = getNext7Days();

  const openRescheduleModal = (booking) => {
    setRescheduleModal(booking);
    setRescheduleDateIdx(0);
    setRescheduleSlot(null);
    setRescheduleSlots([]);
  };

  // Fetches available slots for the store/date currently selected
  // inside the reschedule modal — separate from the main booking
  // flow's fetchSlots call so opening this modal never disturbs
  // whatever the customer might already have set up in a fresh booking
  // elsewhere in the app.
  useEffect(() => {
    if (!rescheduleModal) return;
    const dateStr = getISTDateString(rescheduleDates[rescheduleDateIdx]);
    setRescheduleSlotsLoading(true);
    const staffParam = rescheduleModal.staffId ? `&staffId=${rescheduleModal.staffId}` : "";
    api("GET", `/bookings/slots/${rescheduleModal.store._id}?date=${dateStr}&duration=${rescheduleModal.service?.duration||30}${staffParam}`)
      .then(res => {
        setRescheduleSlots(res.slots || []);
        setRescheduleDayClosure({ isWholeDayClosed: !!res.isWholeDayClosed, closureReason: res.closureReason||null });
      })
      .catch(() => {})
      .finally(() => setRescheduleSlotsLoading(false));
  }, [rescheduleModal, rescheduleDateIdx]);

  const confirmReschedule = async () => {
    if (!rescheduleModal || !rescheduleSlot) return;
    setRescheduling(true);
    try {
      const res = await api("PUT", `/bookings/${rescheduleModal._id}/reschedule`, {
        date: getISTDateString(rescheduleDates[rescheduleDateIdx]),
        timeSlot: rescheduleSlot,
      });
      const newToken = res.booking?.tokenNumber;
      showToast(newToken && newToken !== rescheduleModal.tokenNumber ? `Booking rescheduled! Your new token is ${newToken}` : "Booking rescheduled!");
      setRescheduleModal(null);
      fetchMyBookings();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setRescheduling(false);
    }
  };

  const openReview = (booking) => {
    setReviewModal(booking);
    setReviewRating(0);
    setReviewComment("");
  };

  const submitReview = async () => {
    if (!reviewModal || reviewRating === 0) return;
    setReviewSubmitting(true);
    try {
      await api("POST", `/stores/${reviewModal.store._id}/reviews`, {
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      showToast("Thanks for your review! ⭐");
      setReviewedStores(s => new Set(s).add(reviewModal.store._id));
      setReviewModal(null);
    } catch (e) {
      if (e.message.toLowerCase().includes("already reviewed")) {
        setReviewedStores(s => new Set(s).add(reviewModal.store._id));
        showToast("You've already reviewed this store", "error");
        setReviewModal(null);
      } else {
        showToast(e.message, "error");
      }
    } finally {
      setReviewSubmitting(false);
    }
  };

  // ── Favorites ─────────────────────────────────────────────────────────────
  const fetchFavorites = async () => {
    setFavLoading(true);
    try {
      const res = await api("GET", "/auth/favorites");
      const storesList = res.stores || [];
      setFavStores(storesList);
      setFavoriteIds(new Set(storesList.map(s => s._id)));
      // Same batch offer fetch as fetchStores — favorites is a
      // separate data source, so it needs its own call to make sure
      // offer badges show correctly here too.
      const ids = storesList.map(s => s._id).filter(Boolean);
      if (ids.length > 0) {
        api("GET", `/offers/batch?storeIds=${ids.join(",")}`)
          .then(r => setStoreOffersMap(prev => ({ ...prev, ...(r.offers || {}) })))
          .catch(() => {});
      }
    } catch (e) { console.error("fetchFavorites failed:", e.message); }
    finally { setFavLoading(false); }
  };

  // Captures the customer's location only when actually needed (tapping
  // "Nearest First" or "Map" view) rather than asking on every app load.
  const ensureMyLocation = () => new Promise((resolve) => {
    if (myLocation) return resolve(myLocation);
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => { const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude }; setMyLocation(loc); resolve(loc); },
      () => resolve(null),
      { timeout: 6000 }
    );
  });

  // Native share sheet on mobile (WhatsApp, SMS, etc. all show up
  // automatically); falls back to copying a link on desktop browsers
  // that don't support the Web Share API.
  // Falls back to an older, more broadly-supported copy method when the
  // modern Clipboard API isn't available — which is exactly the case
  // when testing over a plain-HTTP LAN IP (e.g. http://192.168.x.x),
  // since navigator.clipboard is restricted to secure contexts
  // (HTTPS or localhost) and simply doesn't exist otherwise.
  const copyTextFallback = async (text) => {
    if (navigator.clipboard?.writeText) {
      try { await navigator.clipboard.writeText(text); return true; }
      catch (e) { /* fall through to the manual method below */ }
    }
    try {
      const el = document.createElement("textarea");
      el.value = text;
      el.style.position = "fixed";
      el.style.left = "-9999px";
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(el);
      return ok;
    } catch (e) {
      return false;
    }
  };

  const shareStore = async (store) => {
    const shareUrl = `${window.location.origin}/store/${store._id}`;
    const shareText = `Check out ${store.name} on Sloty — skip the queue, book your slot instantly!`;
    if (navigator.share) {
      try {
        await navigator.share({ title: store.name, text: shareText, url: shareUrl });
        return;
      } catch (e) {
        if (e.name === "AbortError") return; // user cancelled the share sheet — not an error
        // Any other failure falls through to the copy fallback below,
        // instead of leaving the user with nothing.
      }
    }
    const ok = await copyTextFallback(`${shareText} ${shareUrl}`);
    showToast(ok ? "Link copied to clipboard!" : "Couldn't copy link — please try again", ok ? "success" : "error");
  };

  const toggleFavorite = useCallback(async (store) => {
    const id = store._id;
    const wasFav = favoriteIds.has(id);
    setFavoriteIds(prev => {
      const next = new Set(prev);
      wasFav ? next.delete(id) : next.add(id);
      return next;
    });
    try {
      await api("PUT", `/auth/favorites/${id}`);
      if (!wasFav) showToast("Added to favorites ❤️");
    } catch (e) {
      setFavoriteIds(prev => {
        const next = new Set(prev);
        wasFav ? next.add(id) : next.delete(id);
        return next;
      });
      showToast(e.message, "error");
    }
  }, [favoriteIds, showToast]);

  // ── Live queue position ──────────────────────────────────────────────────
  const refreshQueuePositions = async (bookingsList) => {
    const today = getISTDateString();
    const relevant = bookingsList.filter(b => b.status === "confirmed" && b.date === today && b.store?._id);
    if (relevant.length === 0) { setQueueAhead({}); return; }
    // Group by store+staff pair — a staff-specific booking must check
    // that staff member's own queue, not the whole store's.
    const pairs = [...new Set(relevant.map(b => `${b.store._id}|${b.staffId||""}`))];
    const results = {};
    await Promise.all(pairs.map(async (pairKey) => {
      const [storeId, staffId] = pairKey.split("|");
      try {
        const staffParam = staffId ? `?staffId=${staffId}` : "";
        const res = await api("GET", `/bookings/queue/${storeId}${staffParam}`);
        const queue = res.queue || [];
        relevant.filter(b => b.store._id === storeId && (b.staffId||"") === staffId).forEach(b => {
          const idx = queue.findIndex(q => q._id === b._id);
          if (idx > -1) results[b._id] = idx;
        });
      } catch (e) { /* non-critical, skip */ }
    }));
    setQueueAhead(results);
  };

  // ── Book Again ────────────────────────────────────────────────────────────
  const bookAgain = async (booking) => {
    if (!booking.store?._id) return;
    setBookAgainId(booking._id);
    try {
      const res = await api("GET", `/stores/${booking.store._id}`);
      const store = res.store;
      // Older bookings (made before multi-service support) only have a
      // single combined `service` field — fall back to matching just that
      // one if there's no itemized breakdown to work from.
      const namesToMatch = booking.serviceBreakdown?.length
        ? booking.serviceBreakdown.map(s => s.name)
        : [booking.service?.name].filter(Boolean);
      const matchedServices = namesToMatch
        .map(name => store.services?.find(s => s.name === name))
        .filter(Boolean);
      const matchedStaff = (store.hasStaff && booking.staffName)
        ? store.staff?.find(s => s.name === booking.staffName && s.isActive) || null
        : null;
      setSelStore(store);
      setSelServices(matchedServices.length ? matchedServices : (store.services?.[0] ? [store.services[0]] : []));
      setSelStaff(matchedStaff);
      setStaffSpecFilter("All");
      setSelSlot(null);
      setSelDateIdx(0);
      setScreen("booking");
    } catch (e) {
      showToast("This store is currently unavailable", "error");
    } finally {
      setBookAgainId(null);
    }
  };

  // ── Help & Support ───────────────────────────────────────────────────────
  const fetchMyTickets = async () => {
    try { const res = await api("GET", "/support/my"); setMyTickets(res.tickets || []); }
    catch (e) { console.error("fetchMyTickets failed:", e.message); }
  };

  const submitTicket = async () => {
    if (!reportSubject.trim() || !reportMessage.trim()) {
      showToast("Please fill in both the subject and details", "error");
      return;
    }
    setReportSubmitting(true);
    try {
      await api("POST", "/support", { category: reportCategory, subject: reportSubject, message: reportMessage });
      showToast("Report submitted — we'll look into it soon");
      setShowReportForm(false);
      setReportSubject(""); setReportMessage(""); setReportCategory("booking_issue");
      fetchMyTickets();
    } catch (e) { showToast(e.message, "error"); }
    finally { setReportSubmitting(false); }
  };

  const bookingStep = selServices.length===0 ? 0
    : (needsStaff && !selStaff) ? 1
    : selSlot ? (needsStaff ? 3 : 2)
    : (needsStaff ? 2 : 1);
  const bookingSteps = needsStaff ? ["Service","Staff","Date","Time"] : ["Service","Date","Time"];

  const fetchStores = useCallback(async (params="") => {
    setLoading(true);
    try {
      const cityParam = userCity ? `&city=${encodeURIComponent(userCity)}` : "";
      const res = await api("GET", `/stores?${params}${cityParam}`);
      setStores(res.stores||[]);
      // Batch-fetch active offers for every store just loaded, in one
      // request — shows a discount badge on each card without needing
      // a separate API call per card.
      const ids = (res.stores||[]).map(s => s._id).filter(Boolean);
      if (ids.length > 0) {
        api("GET", `/offers/batch?storeIds=${ids.join(",")}`)
          .then(r => setStoreOffersMap(r.offers || {}))
          .catch(() => {});
      } else {
        setStoreOffersMap({});
      }
    } catch(e) { setErr(e.message); } finally { setLoading(false); }
  }, [userCity]);

  const fetchMyBookings = async () => {
    try { const res = await api("GET", "/bookings/my"); setMyBookings(res.bookings||[]); }
    catch(e) { console.error("fetchMyBookings failed:", e.message); }
    // Only matters for the very first fetch (see bookingsLoading below) —
    // it's already false after that, so this is a no-op on every later
    // refetch (after booking/cancel/reschedule etc.), which is exactly
    // what keeps those from flashing a skeleton over an already-loaded list.
    finally { setBookingsLoading(false); }
  };

  const fetchSlots = async (storeId, date, duration=30, staffId=null) => {
    setSlotsLoading(true);
    try {
      const staffParam = staffId ? `&staffId=${staffId}` : "";
      const res = await api("GET", `/bookings/slots/${storeId}?date=${date}&duration=${duration}${staffParam}`);
      setSlots(res.slots||[]);
      setDayClosure({ isWholeDayClosed: !!res.isWholeDayClosed, closureReason: res.closureReason||null });
    } catch(e) { console.error(e); } finally { setSlotsLoading(false); }
  };

  const saveProfileCompletion = async () => {
    if (!profileForm.city.trim()) { setProfileErr("Please enter your city"); return; }
    if (!profileForm.phone.trim()) { setProfileErr("Please enter your phone number"); return; }
    if (!/^[6-9]\d{9}$/.test(profileForm.phone.trim())) { setProfileErr("Enter a valid 10-digit Indian mobile number"); return; }
    // Email is only required here if the account currently has a
    // placeholder (auto-generated) one — if a real email was already
    // set some other way (e.g. Google Sign-In), don't force re-entry.
    if (hasPlaceholderEmail) {
      if (!profileForm.email.trim()) { setProfileErr("Please enter your email address"); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileForm.email.trim())) { setProfileErr("Enter a valid email address"); return; }
    }
    setProfileSaving(true); setProfileErr("");
    try {
      const payload = { city: profileForm.city.trim(), area: profileForm.area.trim(), phone: profileForm.phone.trim() };
      if (hasPlaceholderEmail) payload.email = profileForm.email.trim();
      await api("PUT", "/auth/update-profile", payload);
      setUserCity(profileForm.city.trim());
      setUserArea(profileForm.area.trim());
      await refreshUser(); // updates `user.city`/`user.phone`/`user.email` app-wide, which clears needsProfileCompletion
    } catch(e) { setProfileErr(e.message); }
    finally { setProfileSaving(false); }
  };

  const updateLocation = async (loc) => {
    setUserCity(loc.city); setUserArea(loc.area); setShowLocPicker(false);
    try { await api("PUT", "/auth/update-profile", { city:loc.city, area:loc.area }); } catch(e) { console.error(e); }
    try { const res = await api("GET", `/stores?city=${encodeURIComponent(loc.city)}`); setStores(res.stores||[]); } catch(e) { console.error(e); }
  };

  useEffect(() => { fetchStores(); }, [fetchStores]);
  useEffect(() => {
    api("GET", "/settings/public").then(res => setUpiEnabled(!!res.upiPaymentsEnabled)).catch(()=>{});
  }, []);
  // Safety net — if UPI gets disabled by an admin while someone already
  // has "Pay Online" selected mid-booking, silently fall back to cash
  // rather than let a hidden/stale selection reach the booking request.
  useEffect(() => {
    if (!upiEnabled && paymentMethod === "upi") setPaymentMethod("cash");
  }, [upiEnabled, paymentMethod]);
  // Same idea, for variable-priced services — if a customer already
  // had "Pay Online", wallet credit, or an offer selected and THEN adds
  // a variable-priced service to the same booking, those choices are
  // now hidden from the UI but could otherwise still be sitting in
  // state. Reset them the moment that happens, not just when the
  // payment section first renders.
  useEffect(() => {
    if (!hasVariablePriceSelected) return;
    if (paymentMethod === "upi") setPaymentMethod("cash");
    if (useWallet) setUseWallet(false);
    if (selectedOffer) setSelectedOffer(null);
  }, [hasVariablePriceSelected]);

  useEffect(() => {
    if (!pendingPayment) {
      setPaymentTimer(300);
      return;
    }
    const timer = setInterval(() => {
      setPaymentTimer(t => {
        if (t <= 1) {
          clearInterval(timer);
          setPendingPayment(null);
          showToast("Payment window expired. Your slot has been released.", "error");
          setScreen("home");
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [pendingPayment, showToast]);
  useEffect(() => { fetchMyBookings(); }, []);
  useEffect(() => { fetchFavorites(); }, []);
  useEffect(() => { if(tab==="bookings") fetchMyBookings(); }, [tab]);
  // Profile shows the wallet balance and the Refer & Earn entry, so both
  // need fresh values whenever it opens, not only after a booking.
  useEffect(() => {
    if (tab === "profile") api("GET", "/referral/my").then(r => { setWalletBalance(r.walletBalance || 0); setReferralEnabled(!!r.programEnabled); }).catch(()=>{});
  }, [tab]);
  useEffect(() => { sessionStorage.setItem("sloty-customer-tab", tab); }, [tab]);
  // Explore only has the store list, never the "home" screen. A refresh on
  // Explore (tab restored from sessionStorage) or anything else that resets
  // screen to "home" while on Explore would otherwise draw a blank page.
  useEffect(() => { if (tab === "explore" && screen === "home") { setScreen("stores"); fetchStores(); } }, [tab, screen]);
  // Fetch active offers whenever a new store is opened — resets the
  // previously selected offer too, so an offer from a different store
  // can never carry over into a new booking flow.
  useEffect(() => {
    setSelectedOffer(null);
    if (!selStore?._id) { setStoreOffers([]); return; }
    api("GET", `/offers/store/${selStore._id}`)
      .then(res => setStoreOffers(res.offers || []))
      .catch(() => setStoreOffers([]));
  }, [selStore?._id]);

  // Auto-apply the best eligible offer whenever the selected service(s)
  // change — mirrors computeOfferDiscount's eligibility/discount math
  // (min booking value, service restriction, per-offer cap) so "best"
  // here means the same thing the backend will actually charge. Only
  // reruns when selServices changes, so a customer who taps a
  // *different* eligible offer, or taps the same one off, keeps that
  // choice until they change their service selection again — this
  // picks a sensible default without fighting a manual override.
  useEffect(() => {
    if (selServices.length === 0 || storeOffers.length === 0) { setSelectedOffer(null); return; }
    const subtotal = selServices.reduce((sum, s) => sum + s.price, 0);
    let best = null, bestDiscount = 0;
    for (const o of storeOffers) {
      if (subtotal < (o.minBookingValue || 0)) continue;
      const isRestricted = o.applicableServices?.length > 0;
      const matching = isRestricted ? selServices.filter(s => o.applicableServices.includes(s.name)) : selServices;
      if (matching.length === 0) continue;
      const eligibleSubtotal = matching.reduce((sum, s) => sum + s.price, 0);
      let discount = o.discountType === "free" ? eligibleSubtotal
        : o.discountType === "flat" ? o.discountValue
        : Math.round(eligibleSubtotal * (o.discountValue / 100));
      if (o.discountType === "percentage" && o.maxDiscountAmount) discount = Math.min(discount, o.maxDiscountAmount);
      discount = Math.min(discount, eligibleSubtotal);
      if (discount > bestDiscount) { bestDiscount = discount; best = o; }
    }
    setSelectedOffer(best ? best._id : null);
    // storeOffers is included so this also runs once offers finish
    // loading if the customer already picked services before that
    // fetch resolved — not just on service changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selServices, storeOffers]);

  // Real-time: join this customer's personal room so "your turn", booking
  // status changes, and location-aware reminders arrive instantly instead
  // of waiting for the next poll. Plays Sloty's own chime while the app
  // is open (background push uses the OS's default sound — that part
  // can't be customized from a website).
  useEffect(() => {
    const socket = getSocket();
    joinRoom(`user:${user.id}`);

    const onStatus = (payload) => {
      playChime();
      const labels = { in_progress:"Your turn has started! 🎯", completed:"Visit complete — thank you! ✅", no_show:"You missed your slot", cancelled:"Booking cancelled" };
      showToast(labels[payload.status] || `Booking updated at ${payload.storeName||"store"}`, payload.status==="no_show"?"error":"success");
      fetchMyBookings();
    };
    const onReminder = (payload) => {
      playChime();
      showToast(`Time to head to ${payload.storeName}! ⏰`);
    };
    socket.on("booking:status", onStatus);
    socket.on("reminder", onReminder);

    return () => {
      leaveRoom(`user:${user.id}`);
      socket.off("booking:status", onStatus);
      socket.off("reminder", onReminder);
    };
  }, [user.id]);

  // While viewing My Bookings, also join each relevant store's live-queue
  // room so "X ahead of you" updates the instant something changes,
  // instead of waiting for the 20s poll.
  useEffect(() => {
    const today = getISTDateString();
    const storeIds = [...new Set(
      myBookings.filter(b => (b.status==="confirmed" || b.status==="in_progress") && b.date===today && b.store?._id).map(b => b.store._id)
    )];
    if (storeIds.length === 0) return;
    const socket = getSocket();
    const rooms = storeIds.map(id => `store:${id}:${today}`);
    rooms.forEach(joinRoom);

    const onQueueUpdate = () => { playSoftPing(); refreshQueuePositions(myBookings); };
    socket.on("queue:update", onQueueUpdate);

    return () => {
      rooms.forEach(leaveRoom);
      socket.off("queue:update", onQueueUpdate);
    };
  }, [myBookings]);

  useEffect(() => {
    refreshQueuePositions(myBookings);
  }, [tab, myBookings]);
  useEffect(() => {
    if (selStore && dates[selDateIdx] && selServices.length > 0 && (!needsStaff || selStaff)) {
      setSlots([]);
      const dateStr = getISTDateString(dates[selDateIdx]);
      fetchSlots(selStore._id, dateStr, totalServiceDuration || 30, selStaff?._id);
    }
  }, [selStore, selDateIdx, selServices, selStaff]);

  // Broadens the raw typed query using SEARCH_SYNONYMS — e.g. "dental"
  // expands to also match the "dentist" category and related keywords
  // like "teeth"/"tooth", and "oil" expands to match both bike AND car
  // mechanic categories, not just a literal "Oil Change" service name.
  const { categories: expandedCats, keywords: expandedKeywords } = expandSearchQuery(search);

  const filtStores = stores.filter(s => {
    const q = search.toLowerCase().trim();
    const matchesSearch = !q
      || s.name.toLowerCase().includes(q)
      || (s.services||[]).some(sv => sv.name.toLowerCase().includes(q))
      || expandedCats.includes(s.category)
      || expandedKeywords.some(k => s.name.toLowerCase().includes(k) || (s.services||[]).some(sv => sv.name.toLowerCase().includes(k)));
    return (!selGroup || selGroup.categoryIds.includes(s.category))
      && (!selCat  || s.category===selCat.id)
      && matchesSearch
      && (filter==="All" || (filter==="Open"&&s.isOpen) || (filter==="Top Rated"&&s.rating>=4.5));
  }).map(s => ({
    ...s,
    distanceKm: myLocation && s.location?.lat ? haversineKm(myLocation.lat, myLocation.lng, s.location.lat, s.location.lng) : null,
  }));

  // When actively searching, boost results in the customer's own saved
  // area to the top — "dental" should surface Kukatpally dentists
  // before ones clear across the city, even though both are shown.
  // Nearest-first (GPS-based) sort still takes priority when it's on,
  // since it's a stronger, more precise relevance signal than the
  // coarser saved-area match.
  const sortedStores = sortNearest
    ? [...filtStores].sort((a,b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))
    : search.trim() && userArea
      ? [...filtStores].sort((a,b) => {
          const aMatch = (a.area||"").toLowerCase() === userArea.toLowerCase() ? 0 : 1;
          const bMatch = (b.area||"").toLowerCase() === userArea.toLowerCase() ? 0 : 1;
          return aMatch - bMatch;
        })
      : filtStores;

  const storesByArea = sortedStores.reduce((acc, store) => {
    const area = store.area||store.city||"Other";
    if (!acc[area]) acc[area] = [];
    acc[area].push(store);
    return acc;
  }, {});

  const book = async () => {
    if (selServices.length===0||!selSlot) return;
    if (needsStaff && !selStaff) return;
    setLoading(true); setErr("");

    try {
      const res = await api("POST", "/bookings", {
        storeId: selStore._id,
        services: selServices.map(s => ({ name:s.name, price:s.price, duration:s.duration })),
        staffId: selStaff?._id,
        date: getISTDateString(dates[selDateIdx]),
        timeSlot: selSlot, paymentMode: paymentMethod, useWallet, offerId: selectedOffer,
      });

      // Attaches the customer's location after the booking already
      // exists, purely for the "time to head out" reminder feature —
      // deliberately NOT awaited. The customer sees their booking
      // confirmed immediately; this fills in the reminder-timing detail
      // in the background over the next second or two. If it fails or
      // never arrives (denied permission, they close the tab fast), the
      // reminder job simply falls back to its default lead time — same
      // graceful fallback this already had before, just no longer
      // something the customer has to wait through first.
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            api("PUT", `/bookings/${res.booking._id}/location`, {
              lat: pos.coords.latitude, lng: pos.coords.longitude,
            }).catch(() => {}); // best-effort — a failure here shouldn't surface to the customer at all
          },
          () => {}, // permission denied/unavailable — silently skip, exactly as before
          { timeout: 3000 }
        );
      }

      if (paymentMethod === "upi" && res.booking.paymentStatus === "pending") {
        // Slot is now reserved (same atomic capacity logic as any
        // booking) — start the payment step instead of jumping straight
        // to confirmation. If the customer abandons this step, the
        // booking stays reserved but unpaid; existing no-show handling
        // already covers cleaning up bookings that never get honored.
        const orderRes = await api("POST", "/payments/create-order", { bookingId: res.booking._id });
        setPendingPayment({
          booking: res.booking,
          order: orderRes.order,
          devMode: orderRes.devMode,
          keyId: orderRes.keyId,
          walletDeducted: res.walletDeducted || 0,
        });
      } else {
        setConfirmed({ ...res.booking, walletDeducted: res.walletDeducted || 0 }); setScreen("confirmed"); fetchMyBookings();
      }
    } catch(e) { setErr(e.message); } finally { setLoading(false); }
  };

  // Completes payment for a booking created with paymentMethod:"upi".
  // In dev mode (no real Razorpay credentials configured on the
  // backend), this simulates success locally. In real mode, it opens
  // Razorpay's actual checkout modal and only confirms the booking
  // after the backend independently verifies the payment signature —
  // never trusting the frontend's word alone that payment succeeded.
  const completePayment = async () => {
    if (!pendingPayment) return;
    setErr("");

    if (pendingPayment.devMode) {
      setPayingNow(true);
      try {
        const verifyRes = await api("POST", "/payments/verify", {
          bookingId: pendingPayment.booking._id,
          razorpay_order_id: pendingPayment.order.id,
        });
        setConfirmed({ ...verifyRes.booking, walletDeducted: pendingPayment.walletDeducted });
        setPendingPayment(null);
        setScreen("confirmed");
        fetchMyBookings();
      } catch(e) { setErr(e.message); }
      finally { setPayingNow(false); }
      return;
    }

    // Loaded only when someone actually pays, instead of on every page
    // (it blocked the first screen of the whole site).
    try { await loadRazorpay(); } catch {
      setErr("Couldn't load the payment page. Check your connection and try again.");
      return;
    }

    const rzp = new window.Razorpay({
      key: pendingPayment.keyId,
      amount: pendingPayment.order.amount,
      currency: "INR",
      order_id: pendingPayment.order.id,
      name: "Sloty",
      description: selServices.map(s=>s.name).join(" + "),
      handler: async (response) => {
        setPayingNow(true);
        try {
          const verifyRes = await api("POST", "/payments/verify", {
            bookingId: pendingPayment.booking._id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          setConfirmed({ ...verifyRes.booking, walletDeducted: pendingPayment.walletDeducted });
          setPendingPayment(null);
          setScreen("confirmed");
          fetchMyBookings();
        } catch(e) { setErr(e.message); }
        finally { setPayingNow(false); }
      },
      theme: { color: C.pri },
    });
    rzp.open();
  };

  // Lets the customer back out of the payment screen without losing
  // their reserved slot — switches the booking to pay-at-store instead
  // of leaving it silently stuck in a "pending UPI payment" limbo.
  const switchPendingBookingToCash = async () => {
    if (!pendingPayment) return;
    setSwitchingToCash(true); setErr("");
    try {
      await api("PUT", "/payments/switch-to-cash", { bookingId: pendingPayment.booking._id });
      setConfirmed({ ...pendingPayment.booking, paymentMode:"cash", walletDeducted: pendingPayment.walletDeducted });
      setPendingPayment(null);
      setScreen("confirmed");
      fetchMyBookings();
    } catch(e) {
      setErr(e.message);
    } finally {
      setSwitchingToCash(false);
    }
  };

  const BOTTOM_TABS = [["","Home","home"],["","Explore","explore"],["","Bookings","bookings"],["","Profile","profile"]];
  const onNavChange = t => { setTab(t); setScreen("home"); if(t==="explore"){setSelCat(null);setSelGroup(null);setSearch("");setScreen("stores");fetchStores();} };

  const todayIST = getISTDateString();
  const activeTodayBooking = myBookings.find(b => (b.status === "confirmed" || b.status === "in_progress") && b.date === todayIST && b.store?._id);

  const activeQueuePill = (activeTodayBooking && tab !== "bookings" && screen !== "booking" && screen !== "detail") ? (
    <div
      onClick={() => { setTab("bookings"); setScreen("home"); }}
      style={{
        background: "linear-gradient(135deg, #1A1A2E, #2D1B4E)",
        color: "#fff",
        padding: "10px 14px",
        borderRadius: 18,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        boxShadow: "0 8px 24px rgba(26,26,46,0.3)",
        cursor: "pointer",
        fontFamily: "'Nunito',sans-serif",
        border: "1px solid rgba(255,255,255,0.12)",
        animation: "slideUp 0.3s var(--ease-spring, ease)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 10, height: 10, borderRadius: "50%", background: C.green, boxShadow: `0 0 10px ${C.green}` }} />
        <div>
          <p style={{ fontSize: 13, fontWeight: 900, margin: 0, color: "#fff" }}>
            Token {activeTodayBooking.tokenNumber} • {activeTodayBooking.store?.name}
          </p>
          <p style={{ fontSize: 11, color: "rgba(255,255,255,0.7)", margin: "2px 0 0" }}>
            {activeTodayBooking.status === "in_progress"
              ? "Service in progress! 🎯"
              : `${queueAhead[activeTodayBooking._id] != null ? `${queueAhead[activeTodayBooking._id]} ahead of you` : "Confirmed"} • ${activeTodayBooking.timeSlot}`}
          </p>
        </div>
      </div>
      <span style={{ fontSize: 11, fontWeight: 800, color: C.green, background: `${C.green}22`, padding: "4px 10px", borderRadius: 10 }}>
        View Queue →
      </span>
    </div>
  ) : null;

  const ToastEl = toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />;

  // ── Review bottom sheet (rendered globally, opens over any screen) ──────
  const ReviewSheet = (
    <BottomSheet open={!!reviewModal} onClose={() => setReviewModal(null)} title="Rate your experience">
      {reviewModal && (
        <div>
          <p style={{ fontSize:13, color:C.muted, textAlign:"center", marginBottom:4 }}>How was your visit to</p>
          <p style={{ fontSize:16, fontWeight:900, color:C.text, textAlign:"center", marginBottom:18 }}>{reviewModal.store?.name}</p>
          <StarRow value={reviewRating} onChange={setReviewRating} />
          <textarea
            value={reviewComment}
            onChange={e=>setReviewComment(e.target.value)}
            maxLength={500}
            placeholder="Tell us about your experience (optional)"
            rows={3}
            style={{ width:"100%", padding:"13px 16px", border:"2px solid #E8ECF5", borderRadius:12, fontSize:14, color:C.text, background:C.inputBg, outline:"none", fontFamily:"'Nunito',sans-serif", boxSizing:"border-box", resize:"none", marginBottom:16 }}
          />
          <Btn onClick={submitReview} disabled={reviewRating===0 || reviewSubmitting}>
            {reviewSubmitting ? "Submitting..." : reviewRating===0 ? "Select a rating" : "Submit Review"}
          </Btn>
        </div>
      )}
    </BottomSheet>
  );

  const CancelSheet = (
    <BottomSheet open={!!cancelModal} onClose={() => setCancelModal(null)} title="Cancel this booking?">
      {cancelModal && (() => {
        // Mirrors the backend's exact refund policy so the customer
        // sees an accurate preview before confirming, not just finding
        // out the outcome afterward. REFUND_NOTICE_HOURS here must
        // match the same constant in bookingController.js — currently
        // 0 (always refund), paused from its original value of 2.
        const REFUND_NOTICE_HOURS = 0;
        let refundPreview = null;
        if (cancelModal.paymentMode === "upi" && cancelModal.paymentStatus === "paid") {
          const upiPaidAmount = Math.max(0, (cancelModal.service?.price||0) - (cancelModal.walletDeducted||0));
          if (upiPaidAmount > 0) {
            const [timePart, period] = cancelModal.timeSlot.split(" ");
            let [h, m] = timePart.split(":").map(Number);
            if (period === "PM" && h !== 12) h += 12;
            if (period === "AM" && h === 12) h = 0;
            const slotTime = new Date(`${cancelModal.date}T${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:00+05:30`);
            const hoursLeft = (slotTime.getTime() - Date.now()) / (1000*60*60);
            refundPreview = hoursLeft >= REFUND_NOTICE_HOURS
              ? { ok:true, text:`You'll get ₹${upiPaidAmount} credited to your Sloty wallet.` }
              : { ok:false, text:`This is within ${REFUND_NOTICE_HOURS} hours of your slot — no refund will be issued.` };
          }
        }
        return (
        <div>
          <p style={{ fontSize:13, color:C.muted, marginBottom:16, lineHeight:1.5 }}>
            {cancelModal.store?.name || "This store"} · {cancelModal.date} · {cancelModal.timeSlot}
          </p>
          {refundPreview && (
            <div style={{ background:refundPreview.ok?C.green+"12":C.red+"12", border:`1.5px solid ${refundPreview.ok?C.green:C.red}33`, borderRadius:12, padding:"10px 14px", marginBottom:16 }}>
              <p style={{ fontSize:12, fontWeight:700, color:refundPreview.ok?C.green:C.red }}>{refundPreview.text}</p>
            </div>
          )}
          <p style={{ fontSize:12, fontWeight:800, color:C.text, marginBottom:10 }}>Why are you cancelling?</p>
          <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:14 }}>
            {CANCEL_REASONS.map(r => (
              <button
                key={r}
                onClick={() => setCancelReason(r)}
                style={{ padding:"8px 14px", borderRadius:20, border:`1.5px solid ${cancelReason===r?C.pri:"#E8ECF5"}`, background:cancelReason===r?C.pri+"12":C.card, color:cancelReason===r?C.pri:C.muted, fontWeight:700, fontSize:12, cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}
              >
                {r}
              </button>
            ))}
          </div>
          {cancelReason === "Other" && (
            <Input
              placeholder="Tell us more (optional)"
              value={cancelReasonOther}
              onChange={e => setCancelReasonOther(e.target.value)}
              maxLength={300}
              style={{ marginBottom:14 }}
            />
          )}
          <Btn onClick={confirmCancelBooking} disabled={cancelling || !cancelReason} color={C.red}>
            {cancelling ? "Cancelling..." : "Confirm Cancellation"}
          </Btn>
        </div>
        );
      })()}
    </BottomSheet>
  );

  const RescheduleSheet = (
    <BottomSheet open={!!rescheduleModal} onClose={() => setRescheduleModal(null)} title="Change your slot">
      {rescheduleModal && (
        <div>
          <p style={{ fontSize:13, color:C.muted, marginBottom:16 }}>
            {rescheduleModal.store?.name || "This store"} · currently {rescheduleModal.date} · {rescheduleModal.timeSlot}
          </p>
          <p style={{ fontSize:12, fontWeight:800, color:C.text, marginBottom:10 }}>Pick a new date</p>
          <div style={{ display:"flex", gap:8, overflowX:"auto", paddingBottom:4, marginBottom:16 }}>
            {rescheduleDates.map((d,i) => (
              <div
                key={i}
                onClick={() => { setRescheduleDateIdx(i); setRescheduleSlot(null); }}
                style={{ minWidth:54, textAlign:"center", padding:"11px 6px", borderRadius:14, cursor:"pointer", background:rescheduleDateIdx===i?`linear-gradient(135deg,${C.pri},#E0406A)`:C.inputBg, flexShrink:0 }}
              >
                <div style={{ fontSize:9, fontWeight:800, color:rescheduleDateIdx===i?"rgba(255,255,255,0.8)":C.muted }}>{i===0?"TODAY":DAY[getISTDay(d)]}</div>
                <div style={{ fontSize:20, fontWeight:900, color:rescheduleDateIdx===i?"#fff":C.text }}>{getISTDateNum(d)}</div>
                <div style={{ fontSize:9, color:rescheduleDateIdx===i?"rgba(255,255,255,0.7)":C.muted }}>{MON[getISTMonthIdx(d)]}</div>
              </div>
            ))}
          </div>

          <p style={{ fontSize:12, fontWeight:800, color:C.text, marginBottom:10 }}>Pick a new time</p>
          {!rescheduleDayClosure.isWholeDayClosed && rescheduleSlots.length > 0 && (
            <p style={{ fontSize:11, color:C.muted, marginBottom:10, fontWeight:700 }}>
              {rescheduleSlots.filter(s => s.available).length} slots available
            </p>
          )}
          <SlotPicker
            slots={rescheduleSlots}
            selected={rescheduleSlot}
            onSelect={setRescheduleSlot}
            loading={rescheduleSlotsLoading}
            isWholeDayClosed={rescheduleDayClosure.isWholeDayClosed}
            closureReason={rescheduleDayClosure.closureReason}
          />

          <div style={{ marginTop:18 }}>
            <Btn onClick={confirmReschedule} disabled={rescheduling || !rescheduleSlot}>
              {rescheduling ? "Saving..." : "Confirm New Slot"}
            </Btn>
          </div>
        </div>
      )}
    </BottomSheet>
  );

  if (legalOverlay === "terms")   return <Suspense fallback={<Loader text="Loading..." />}><TermsOfService onBack={() => setLegalOverlay(null)} /></Suspense>;
  if (legalOverlay === "privacy") return <Suspense fallback={<Loader text="Loading..." />}><PrivacyPolicy onBack={() => setLegalOverlay(null)} /></Suspense>;

  if (showSettings) return (
    <div className="desk-col" style={{ minHeight:"100vh", background:C.bg, fontFamily:"'Nunito',sans-serif", paddingBottom:40 }}>
      <TopBar title="Settings" sub="Sloty" onBack={() => setShowSettings(false)} />
      <div style={{ padding:20 }}><CustomerSettings user={user} onLogout={logout} onOpenLegal={setLegalOverlay} /></div>
    </div>
  );

  if (showLocPicker) return (
    <div className="desk-col" style={{ minHeight:"100vh", background:C.bg, fontFamily:"'Nunito',sans-serif" }}>
      <TopBar title="Change Location" sub="Sloty" onBack={() => setShowLocPicker(false)} />
      <div style={{ padding:20 }}>
        <Card>
          <LocationDetector onDetected={loc=>updateLocation(loc)} />
          <p style={{ fontSize:11, color:C.muted, textAlign:"center", marginBottom:12 }}>— or search your city —</p>
          <MapPicker initialCity={userCity} onSelect={loc=>updateLocation(loc)} />
        </Card>
      </div>
    </div>
  );

  // ── Complete Payment ──────────────────────────────────────────────────────
  // Shown right after a booking is reserved with paymentMethod:"upi" —
  // blocks other screens until the customer either completes or
  // abandons payment, since the slot is already held and this needs
  // clear resolution one way or the other.
  if (pendingPayment) return <PaymentScreen
    completePayment={completePayment}
    err={err}
    payingNow={payingNow}
    paymentTimer={paymentTimer}
    pendingPayment={pendingPayment}
    switchPendingBookingToCash={switchPendingBookingToCash}
    switchingToCash={switchingToCash}
  />;

  // ── Profile Completion Gate ──────────────────────────────────────────────
  // Placed BEFORE every other screen conditional (Home, Stores, Bookings,
  // Profile, etc.) so it genuinely blocks the whole app until a new
  // customer's profile is complete — not just scoped to whichever screen
  // happens to render first. Matters most for Google Sign-In, which
  // never collects a phone number at all.
  if (needsProfileCompletion) return <ProfileCompletionScreen
    hasPlaceholderEmail={hasPlaceholderEmail}
    profileErr={profileErr}
    profileForm={profileForm}
    profileSaving={profileSaving}
    saveProfileCompletion={saveProfileCompletion}
    setProfileForm={setProfileForm}
  />;

  // ── Home ──────────────────────────────────────────────────────────────────
  if (screen==="home" && tab==="home") return <HomeScreen
    BOTTOM_TABS={BOTTOM_TABS}
    ToastEl={ToastEl}
    activeQueuePill={activeQueuePill}
    closeAssistant={closeAssistant}
    commitSearch={commitSearch}
    favoriteIds={favoriteIds}
    fetchStores={fetchStores}
    handleSelectStore={handleSelectStore}
    loading={loading}
    myBookings={myBookings}
    myLocation={myLocation}
    onNavChange={onNavChange}
    openBooking={openBooking}
    queueAhead={queueAhead}
    recentSearches={recentSearches}
    search={search}
    searchPrompt={searchPrompt}
    selCat={selCat}
    setFilter={setFilter}
    setRecentSearches={setRecentSearches}
    setScreen={setScreen}
    setSearch={setSearch}
    setSelCat={setSelCat}
    setSelGroup={setSelGroup}
    setShowAssistant={setShowAssistant}
    setShowLocPicker={setShowLocPicker}
    setShowSearchSuggestions={setShowSearchSuggestions}
    setTab={setTab}
    shareStore={shareStore}
    showAssistant={showAssistant}
    showSearchSuggestions={showSearchSuggestions}
    storeOffersMap={storeOffersMap}
    stores={stores}
    storesByArea={storesByArea}
    tab={tab}
    toggleFavorite={toggleFavorite}
    user={user}
    userArea={userArea}
    userCity={userCity}
  />;

  // ── Stores List ───────────────────────────────────────────────────────────
  if (screen==="stores") return <StoresScreen
    BOTTOM_TABS={BOTTOM_TABS}
    ToastEl={ToastEl}
    activeQueuePill={activeQueuePill}
    ensureMyLocation={ensureMyLocation}
    favoriteIds={favoriteIds}
    fetchStores={fetchStores}
    filtStores={filtStores}
    filter={filter}
    handleSelectStore={handleSelectStore}
    loading={loading}
    myLocation={myLocation}
    onNavChange={onNavChange}
    openBooking={openBooking}
    search={search}
    selCat={selCat}
    selGroup={selGroup}
    setFilter={setFilter}
    setScreen={setScreen}
    setSearch={setSearch}
    setSelCat={setSelCat}
    setSelGroup={setSelGroup}
    setSelStore={setSelStore}
    setSortNearest={setSortNearest}
    setTab={setTab}
    setViewMode={setViewMode}
    shareStore={shareStore}
    sortNearest={sortNearest}
    sortedStores={sortedStores}
    storeOffersMap={storeOffersMap}
    storesByArea={storesByArea}
    tab={tab}
    toggleFavorite={toggleFavorite}
    userArea={userArea}
    userCity={userCity}
    viewMode={viewMode}
  />;

  // ── Favorites ─────────────────────────────────────────────────────────────
  if (screen==="favorites") return <FavoritesScreen
    BOTTOM_TABS={BOTTOM_TABS}
    ToastEl={ToastEl}
    activeQueuePill={activeQueuePill}
    favLoading={favLoading}
    favStores={favStores}
    favoriteIds={favoriteIds}
    fetchStores={fetchStores}
    handleSelectStore={handleSelectStore}
    onNavChange={onNavChange}
    openBooking={openBooking}
    setScreen={setScreen}
    setTab={setTab}
    shareStore={shareStore}
    storeOffersMap={storeOffersMap}
    tab={tab}
    toggleFavorite={toggleFavorite}
  />;

  // ── Help & Support ────────────────────────────────────────────────────────
  if (screen==="help") return <HelpScreen
    BOTTOM_TABS={BOTTOM_TABS}
    ToastEl={ToastEl}
    activeQueuePill={activeQueuePill}
    myTickets={myTickets}
    onNavChange={onNavChange}
    openFaq={openFaq}
    reportCategory={reportCategory}
    reportMessage={reportMessage}
    reportSubject={reportSubject}
    reportSubmitting={reportSubmitting}
    setOpenFaq={setOpenFaq}
    setReportCategory={setReportCategory}
    setReportMessage={setReportMessage}
    setReportSubject={setReportSubject}
    setScreen={setScreen}
    setShowReportForm={setShowReportForm}
    setTab={setTab}
    showReportForm={showReportForm}
    submitTicket={submitTicket}
    tab={tab}
    upiEnabled={upiEnabled}
  />;

  // ── Store Detail ──────────────────────────────────────────────────────────
  if (screen==="detail" && selStore) return <StoreDetailScreen
    detailTab={detailTab}
    favoriteIds={favoriteIds}
    fetchStoreReviews={fetchStoreReviews}
    openBooking={openBooking}
    photoViewerIdx={photoViewerIdx}
    reviewsHasMore={reviewsHasMore}
    reviewsLoading={reviewsLoading}
    reviewsPage={reviewsPage}
    selStore={selStore}
    setDetailTab={setDetailTab}
    setPhotoViewerIdx={setPhotoViewerIdx}
    setScreen={setScreen}
    setShowChat={setShowChat}
    shareStore={shareStore}
    showChat={showChat}
    storeOffers={storeOffers}
    storeReviews={storeReviews}
    swipeStartXRef={swipeStartXRef}
    toggleFavorite={toggleFavorite}
  />;

  // ── Booking ───────────────────────────────────────────────────────────────
  if (screen==="booking" && selStore) return <BookingScreen
    book={book}
    bookingStep={bookingStep}
    bookingSteps={bookingSteps}
    dates={dates}
    dayClosure={dayClosure}
    err={err}
    hasVariablePriceSelected={hasVariablePriceSelected}
    loading={loading}
    needsStaff={needsStaff}
    paymentMethod={paymentMethod}
    selDateIdx={selDateIdx}
    selServices={selServices}
    selSlot={selSlot}
    selStaff={selStaff}
    selStore={selStore}
    selectedOffer={selectedOffer}
    setPaymentMethod={setPaymentMethod}
    setScreen={setScreen}
    setSelDateIdx={setSelDateIdx}
    setSelSlot={setSelSlot}
    setSelStaff={setSelStaff}
    setSelectedOffer={setSelectedOffer}
    setStaffSpecFilter={setStaffSpecFilter}
    setUseWallet={setUseWallet}
    slots={slots}
    slotsLoading={slotsLoading}
    staffSpecFilter={staffSpecFilter}
    staffSpecs={staffSpecs}
    storeOffers={storeOffers}
    toggleService={toggleService}
    totalServiceDuration={totalServiceDuration}
    totalServicePrice={totalServicePrice}
    upiEnabled={upiEnabled}
    useWallet={useWallet}
    visibleStaff={visibleStaff}
    walletBalance={walletBalance}
  />;

  // ── Confirmed ─────────────────────────────────────────────────────────────
  // Redesigned as a single "digital ticket" card — the boarding-pass /
  // movie-ticket pattern (BookMyShow, airline apps): one card with a
  // perforated divider separating "what you booked" from the token/OTP
  // stub, instead of the token and OTP floating as two disconnected
  // translucent boxes that never actually said which store or when.
  if (screen==="confirmed" && confirmed) return <ConfirmedScreen
    confirmed={confirmed}
    setConfirmed={setConfirmed}
    setScreen={setScreen}
    setSelServices={setSelServices}
    setSelSlot={setSelSlot}
    setSelStaff={setSelStaff}
    setTab={setTab}
  />;

  // ── My Bookings ───────────────────────────────────────────────────────────
  if (tab==="bookings") return <MyBookingsScreen
    BOTTOM_TABS={BOTTOM_TABS}
    CancelSheet={CancelSheet}
    RescheduleSheet={RescheduleSheet}
    ReviewSheet={ReviewSheet}
    ToastEl={ToastEl}
    activeQueuePill={activeQueuePill}
    bookAgain={bookAgain}
    bookAgainId={bookAgainId}
    bookingsLoading={bookingsLoading}
    fetchStores={fetchStores}
    myBookings={myBookings}
    onNavChange={onNavChange}
    openCancelModal={openCancelModal}
    openRescheduleModal={openRescheduleModal}
    openReview={openReview}
    queueAhead={queueAhead}
    reviewedStores={reviewedStores}
    setScreen={setScreen}
    setTab={setTab}
    tab={tab}
  />;

  // ── Profile ───────────────────────────────────────────────────────────────
  if (tab==="profile") return <ProfileScreen
    BOTTOM_TABS={BOTTOM_TABS}
    activeQueuePill={activeQueuePill}
    fetchMyTickets={fetchMyTickets}
    logout={logout}
    myBookings={myBookings}
    onNavChange={onNavChange}
    referralEnabled={referralEnabled}
    setScreen={setScreen}
    setShowLocPicker={setShowLocPicker}
    setShowReferral={setShowReferral}
    setShowSettings={setShowSettings}
    setTab={setTab}
    showReferral={showReferral}
    showToast={showToast}
    tab={tab}
    user={user}
    userArea={userArea}
    userCity={userCity}
    walletBalance={walletBalance}
  />;

  return null;
}