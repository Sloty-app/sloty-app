import { CalendarDays, Clock, IndianRupee, Phone, Search, TrendingUp, Wrench, X } from "lucide-react";
import { Badge, Card, EmptyState } from "../../components/UI";
import { C } from "../../constants";
import { getISTDateString, getNext7Days } from "../../utils/date";
import { ordinal } from "./ownerShared";

export default function BookingsTab({
  bookingSearch, bookings, openCustomerHistory, setBookingSearch, today, todayRevenue
}) {
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
        <h3 style={{ fontSize:16, fontWeight:900, color:C.text }}>Upcoming Bookings</h3>
        <span style={{ fontSize:12, color:C.muted }}>Next 7 days</span>
      </div>
      <div style={{ background:C.card, borderRadius:14, padding:"10px 14px", display:"flex", gap:8, alignItems:"center", marginBottom:14, boxShadow:"0 2px 8px rgba(0,0,0,0.04)" }}>
        <Search size={15} color={C.muted} />
        <input value={bookingSearch} onChange={e=>setBookingSearch(e.target.value)} placeholder="Search by customer name or phone..." style={{ flex:1, border:"none", fontSize:13, outline:"none", background:"transparent", fontFamily:"'Nunito',sans-serif" }} />
        {bookingSearch && <div onClick={()=>setBookingSearch("")} style={{ cursor:"pointer", display:"flex" }}><X size={14} color={C.muted} /></div>}
      </div>
      {(() => {
        const q = bookingSearch.trim().toLowerCase();
        const visibleBookings = q ? bookings.filter(b => (b.customerName||"").toLowerCase().includes(q) || (b.customerPhone||"").includes(q)) : bookings;
        if (visibleBookings.length === 0) return (
          <EmptyState
            icon={CalendarDays}
            iconColor={C.blue}
            title={q ? "No bookings match your search" : "No upcoming bookings"}
            description={q ? `No bookings found matching "${bookingSearch}". Try searching by a different name or mobile number.` : "You don't have any bookings scheduled in the next 7 days."}
            actionLabel={q ? "Clear Search" : undefined}
            onAction={() => setBookingSearch("")}
          />
        );
        const tomorrow = getISTDateString(getNext7Days()[1]);
        const byDate = visibleBookings.reduce((acc, b) => {
          if (!acc[b.date]) acc[b.date] = [];
          acc[b.date].push(b);
          return acc;
        }, {});
        return Object.entries(byDate).sort(([a],[b]) => a.localeCompare(b)).map(([date, dayBookings]) => (
          <div key={date} style={{ marginBottom:20 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
              <CalendarDays size={13} color={C.pri} />
              <span style={{ fontSize:13, fontWeight:900, color:C.text }}>
                {date === today ? "Today" : date === tomorrow ? "Tomorrow" : new Date(date).toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"})}
              </span>
              <span style={{ fontSize:11, color:C.muted }}>· {dayBookings.length} booking{dayBookings.length>1?"s":""}</span>
              <div style={{ flex:1, height:1, background:"#E8ECF5" }} />
            </div>
            {dayBookings.map(b => (
        <Card key={b._id}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
            <div style={{ display:"flex", gap:8, alignItems:"center" }}>
              <div style={{ background:C.sec, borderRadius:8, padding:"4px 10px" }}>
                <span style={{ color:"#fff", fontWeight:900, fontSize:13 }}>{b.tokenNumber}</span>
              </div>
              <div>
                <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                  <p onClick={()=>openCustomerHistory(b.customerName, b.customerPhone)} style={{ fontSize:14, fontWeight:800, color:C.text, cursor:"pointer" }}>{b.customerName}</p>
                  {b.customerVisitCount > 1 && (
                    <span style={{ fontSize:9, fontWeight:800, color:C.acc, background:C.acc+"18", padding:"2px 7px", borderRadius:8 }}>{ordinal(b.customerVisitCount)} visit</span>
                  )}
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:4, marginTop:2 }}>
                  <Phone size={11} color={C.muted} />
                  <p style={{ fontSize:11, color:C.muted }}>{b.customerPhone}</p>
                </div>
              </div>
            </div>
            <Badge color={b.status==="completed"?C.green:b.status==="in_progress"?C.pri:b.status==="confirmed"?C.blue:b.status==="cancelled"?C.red:b.status==="no_show"?C.red:C.acc} text={b.status.replace("_"," ")} />
          </div>
          {b.status==="cancelled" && b.cancelReason && (
            <p style={{ fontSize:11, color:C.red, fontStyle:"italic", marginBottom:8 }}>Cancelled: "{b.cancelReason}"</p>
          )}
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <div style={{ display:"flex", gap:10 }}>
              <div style={{ display:"flex", alignItems:"center", gap:4 }}><Wrench size={11} color={C.muted} /><span style={{ fontSize:12, color:C.muted }}>{b.service?.name}</span></div>
              <div style={{ display:"flex", alignItems:"center", gap:4 }}><Clock size={11} color={C.muted} /><span style={{ fontSize:12, color:C.muted }}>{b.timeSlot}</span></div>
            </div>
            <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:2 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                {b.paymentMode === "upi" && b.paymentStatus === "paid" && (
                  <span style={{ fontSize:10, color:C.green, fontWeight:800 }}>UPI ✓</span>
                )}
                <div style={{ display:"flex", alignItems:"center", gap:1 }}><IndianRupee size={12} color={C.pri} strokeWidth={2.5} /><span style={{ fontSize:13, fontWeight:900, color:C.pri }}>{b.service?.price}</span></div>
              </div>
              {b.addedServices?.length > 0 && (
                <p style={{ fontSize:9, color:"#B8860B", fontWeight:700 }}>+₹{b.addedServices.reduce((s,x)=>s+(x.price||0),0)} add-on</p>
              )}
            </div>
          </div>
        </Card>
            ))}
          </div>
        ));
      })()}
      {bookings.length>0 && (
        <div style={{ background:`linear-gradient(135deg,${C.sec},#2D1B4E)`, borderRadius:18, padding:"16px 20px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <TrendingUp size={18} color={C.acc} />
            <span style={{ fontSize:14, fontWeight:800, color:"rgba(255,255,255,0.7)" }}>Today's Revenue</span>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:2 }}>
            <IndianRupee size={16} color={C.acc} strokeWidth={2.5} />
            <span style={{ fontSize:22, fontWeight:900, color:C.acc }}>{todayRevenue}</span>
          </div>
        </div>
      )}
    </div>
  );
}
