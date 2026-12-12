import { Calendar, CheckCircle, ClipboardList, Clock, IndianRupee, Lock, MapPin, Navigation, RotateCcw, Star, Ticket, Users, Wrench } from "lucide-react";
import { AnimatedNumber } from "../../components/HomeSections";
import { Badge, BookingListSkeleton, BottomNav, Card, EmptyState, TopBar } from "../../components/UI";
import { C } from "../../constants";
import { getDirectionsUrl } from "../../utils/storeMedia";
import { getISTDateString } from "../../utils/date";

export default function MyBookingsScreen({
  BOTTOM_TABS, CancelSheet, RescheduleSheet, ReviewSheet, ToastEl, activeQueuePill,
  bookAgain, bookAgainId, bookingsLoading, fetchStores, myBookings, onNavChange,
  openCancelModal, openRescheduleModal, openReview, queueAhead, reviewedStores, setScreen,
  setTab, tab
}) {
  return (
    <div key="bookings" className="screen-enter desk-narrow" style={{ minHeight:"100vh", background:C.bg, fontFamily:"'Nunito',sans-serif", paddingBottom:100 }}>
      {ToastEl}
      {ReviewSheet}
      {CancelSheet}
      {RescheduleSheet}
      <TopBar title="My Bookings" sub={bookingsLoading ? "Loading..." : `${myBookings.length} bookings`} onBack={() => setTab("home")} />
      {/* A single readable column on desktop too: a booking card stretched
          across a wide grid (one booking filled the whole row) looked oversized. */}
      <div style={{ padding:16 }}>
        {bookingsLoading ? <BookingListSkeleton count={3} /> : myBookings.length===0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No bookings yet"
            description="You don't have any upcoming or past bookings. Reserve your spot at a salon, clinic, or service center near you."
            actionLabel="Find a Store"
            onAction={() => { setTab("home"); setScreen("stores"); fetchStores(); }}
          />
        ) : myBookings.map(b => (
          <Card key={b._id}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:10 }}>
              <h3 style={{ fontSize:15, fontWeight:900, color:C.text }}>{b.store?.name||"Store"}</h3>
              <Badge color={b.status==="confirmed"?C.blue:b.status==="completed"?C.green:C.red} text={b.status} />
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
              <div style={{ display:"flex", alignItems:"center", gap:6 }}><Wrench size={12} color={C.muted} /><span style={{ fontSize:12, color:C.muted }}>{b.service?.name}</span></div>
              {b.staffName && (
                <div style={{ display:"flex", alignItems:"center", gap:6 }}><Users size={12} color={C.muted} /><span style={{ fontSize:12, color:C.muted }}>{b.staffName}</span></div>
              )}
              <div style={{ display:"flex", alignItems:"center", gap:6 }}><Calendar size={12} color={C.muted} /><span style={{ fontSize:12, color:C.muted }}>{b.date}</span><Clock size={12} color={C.muted} style={{ marginLeft:8 }} /><span style={{ fontSize:12, color:C.muted }}>{b.timeSlot}</span></div>
              <div style={{ display:"flex", alignItems:"center", gap:6 }}><MapPin size={12} color={C.muted} /><span style={{ fontSize:12, color:C.muted }}>{b.store?.city}</span></div>
            </div>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:11, paddingTop:11, borderTop:"1px solid #F0F2F8" }}>
              <div style={{ background:C.sec, borderRadius:10, padding:"6px 14px", display:"flex", alignItems:"center", gap:6 }}>
                <Ticket size={14} color="#fff" />
                <span style={{ color:"#fff", fontWeight:900, fontSize:15 }}>{b.tokenNumber}</span>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                {b.paymentMode === "upi" && (
                  <span style={{ fontSize:10, fontWeight:800, color:b.paymentStatus==="paid"?C.green:C.acc, background:b.paymentStatus==="paid"?C.green+"12":C.acc+"15", padding:"3px 8px", borderRadius:8 }}>
                    {b.paymentStatus==="paid" ? "Paid via UPI ✓" : "Payment Pending"}
                  </span>
                )}
                <div style={{ display:"flex", alignItems:"center", gap:1 }}>
                  <IndianRupee size={13} color={C.pri} strokeWidth={2.5} />
                  <span style={{ fontSize:14, fontWeight:900, color:C.pri }}>{b.service?.price}</span>
                </div>
              </div>
            </div>
            {b.addedServices?.length > 0 && (
              <div style={{ marginTop:10, paddingTop:10, borderTop:"1px solid #F0F2F8" }}>
                <p style={{ fontSize:11, fontWeight:800, color:C.muted, marginBottom:6 }}>ADDED DURING YOUR VISIT</p>
                {b.addedServices.map((s,i) => (
                  <div key={i} style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:C.text, marginBottom:2 }}>
                    <span>{s.name}</span>
                    <span style={{ fontWeight:800 }}>₹{s.price}</span>
                  </div>
                ))}
                <div style={{ display:"flex", alignItems:"center", gap:4, marginTop:6 }}>
                  {b.addedServicesPaymentStatus === "paid" ? (
                    <>
                      <CheckCircle size={11} color={C.green} />
                      <span style={{ fontSize:11, color:C.green, fontWeight:800 }}>Paid at store</span>
                    </>
                  ) : (
                    <span style={{ fontSize:11, color:C.acc, fontWeight:800 }}>To be paid at store</span>
                  )}
                </div>
              </div>
            )}
            {b.status==="confirmed" && (
              <div style={{ display:"flex", gap:6, marginTop:10 }}>
                <a href={getDirectionsUrl(b.store)} target="_blank" rel="noreferrer" style={{ flex:1, textDecoration:"none" }}>
                  <div style={{ padding:"10px 4px", background:C.blue+"12", color:C.blue, border:`1.5px solid ${C.blue}33`, borderRadius:10, fontWeight:800, fontSize:11, display:"flex", alignItems:"center", justifyContent:"center", gap:4 }}>
                    <Navigation size={12} /> Directions
                  </div>
                </a>
                <button
                  onClick={() => openRescheduleModal(b)}
                  style={{ flex:1, padding:"10px 4px", background:C.acc+"18", color:"#B8860B", border:`1.5px solid ${C.acc}55`, borderRadius:10, fontWeight:800, fontSize:11, cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}
                >
                  Change Slot
                </button>
                <button
                  onClick={() => openCancelModal(b)}
                  style={{ flex:1, padding:"10px 4px", background:C.red+"12", color:C.red, border:`1.5px solid ${C.red}33`, borderRadius:10, fontWeight:800, fontSize:11, cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}
                >
                  Cancel
                </button>
              </div>
            )}
            {b.status==="confirmed" && b.date===getISTDateString() && queueAhead[b._id] !== undefined && (
              <div style={{ background:C.blue+"12", borderRadius:10, padding:"10px 14px", marginTop:10, display:"flex", alignItems:"center", gap:8, border:`1px solid ${C.blue}22` }}>
                <Users size={14} color={C.blue} />
                <span style={{ fontSize:12, color:C.blue, fontWeight:800 }}>
                  {queueAhead[b._id]===0 ? "You're next in line!" : <><AnimatedNumber value={queueAhead[b._id]} style={{ fontSize:14, fontWeight:900 }} /> {queueAhead[b._id]===1?"person":"people"} ahead of you</>}
                </span>
              </div>
            )}
            {b.otp && b.status==="confirmed" && (
              <div style={{ background:C.pri+"12", borderRadius:10, padding:"10px 14px", marginTop:10, display:"flex", justifyContent:"space-between", alignItems:"center", border:`1px solid ${C.pri}22` }}>
                <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                  <Lock size={14} color={C.pri} />
                  <span style={{ fontSize:12, color:C.muted, fontWeight:700 }}>Your OTP</span>
                </div>
                <span style={{ fontSize:24, fontWeight:900, color:C.pri, letterSpacing:6 }}>{b.otp}</span>
              </div>
            )}
            {b.status==="in_progress" && b.otpVerified && (
              <div style={{ background:C.green+"15", borderRadius:10, padding:"8px 14px", marginTop:10, display:"flex", alignItems:"center", gap:8 }}>
                <CheckCircle size={16} color={C.green} />
                <span style={{ fontSize:12, color:C.green, fontWeight:800 }}>OTP Verified — Service in progress</span>
              </div>
            )}
            {(b.status==="completed" || b.status==="cancelled") && (
              <button
                onClick={() => bookAgain(b)}
                disabled={bookAgainId===b._id}
                style={{ width:"100%", marginTop:10, padding:"11px", background:bookAgainId===b._id?"#E0E4EF":`linear-gradient(135deg,${C.pri},#C0304A)`, color:bookAgainId===b._id?"#AAB":"#fff", border:"none", borderRadius:10, fontWeight:800, fontSize:13, cursor:bookAgainId===b._id?"not-allowed":"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", justifyContent:"center", gap:7 }}
              >
                <RotateCcw size={14} /> {bookAgainId===b._id?"Loading...":"Book Again"}
              </button>
            )}
            {b.status==="completed" && (
              reviewedStores.has(b.store?._id) ? (
                <div style={{ background:C.acc+"15", borderRadius:10, padding:"10px 14px", marginTop:10, display:"flex", alignItems:"center", gap:8 }}>
                  <Star size={15} color={C.acc} fill={C.acc} />
                  <span style={{ fontSize:12, color:"#B8860B", fontWeight:800 }}>You rated this store — thanks!</span>
                </div>
              ) : (
                <button
                  onClick={() => openReview(b)}
                  style={{ width:"100%", marginTop:10, padding:"11px", background:`linear-gradient(135deg,${C.acc},#FFB800)`, color:"#1A1A2E", border:"none", borderRadius:10, fontWeight:800, fontSize:13, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", justifyContent:"center", gap:7 }}
                >
                  <Star size={15} color="#1A1A2E" /> Rate your experience
                </button>
              )
            )}
          </Card>
        ))}
      </div>
      <BottomNav tabs={BOTTOM_TABS} active={tab} onChange={onNavChange} activeBanner={activeQueuePill} />
    </div>
  );
}
