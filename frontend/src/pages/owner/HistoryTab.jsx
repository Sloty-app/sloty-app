import { Ban, CalendarDays, CheckCircle, Clock, History, IndianRupee, TrendingUp, Wrench, XCircle } from "lucide-react";
import { C } from "../../constants";
import { Card, Loader } from "../../components/UI";
import { StatCard } from "./ownerShared";

export default function HistoryTab({
  histLoading, history
}) {
  return (
    <div>
      {histLoading ? <Loader text="Loading history..." /> : (() => {
        // Same reasoning as the backend analytics fix — a paid
        // add-on is real revenue the store actually collected,
        // and should count here too, not just the original price.
        const bookingTotal = (b) => (b.service?.price || 0) + (b.addedServicesPaymentStatus === "paid" ? (b.addedServices || []).reduce((s,x)=>s+(x.price||0),0) : 0);
        const completed30  = history.filter(b=>b.status==="completed");
        const cancelled30  = history.filter(b=>b.status==="cancelled");
        const noShow30     = history.filter(b=>b.status==="no_show");
        const revenue30    = completed30.reduce((s,b)=>s+bookingTotal(b),0);
        const byDate = history.reduce((acc,b) => {
          if (!acc[b.date]) acc[b.date] = [];
          acc[b.date].push(b);
          return acc;
        }, {});
        return (
          <>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:10, marginBottom:20 }}>
              <StatCard icon={CalendarDays} value={history.length}      label="Total Bookings"  color={C.blue}  />
              <StatCard icon={CheckCircle}  value={completed30.length}  label="Completed"       color={C.green} />
              <StatCard icon={XCircle}      value={noShow30.length}     label="No Show"         color={C.muted} />
              <StatCard icon={Ban}          value={cancelled30.length}  label="Cancelled"       color={C.red}   />
              <StatCard icon={TrendingUp}   value={`₹${revenue30}`}    label="30-Day Revenue"  color={C.acc}   />
            </div>
            <h3 style={{ fontSize:15, fontWeight:900, color:C.text, marginBottom:12 }}>Last 30 Days</h3>
            {Object.keys(byDate).length===0 ? (
              <div style={{ textAlign:"center", padding:"40px 0" }}>
                <div style={{ width:56, height:56, borderRadius:18, background:C.blue+"15", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 12px" }}><History size={24} color={C.blue} /></div>
                <p style={{ color:C.muted, fontWeight:700 }}>No bookings in last 30 days</p>
              </div>
            ) : Object.entries(byDate).map(([date, dayBookings]) => {
              const dayRevenue = dayBookings.filter(b=>b.status==="completed").reduce((s,b)=>s+bookingTotal(b),0);
              return (
                <Card key={date} style={{ marginBottom:10 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <div style={{ width:36, height:36, borderRadius:11, background:C.pri+"15", display:"flex", alignItems:"center", justifyContent:"center" }}>
                        <CalendarDays size={16} color={C.pri} />
                      </div>
                      <div>
                        <p style={{ fontSize:13, fontWeight:900, color:C.text }}>{new Date(date).toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"})}</p>
                        <p style={{ fontSize:11, color:C.muted }}>{dayBookings.length} bookings · {dayBookings.filter(b=>b.status==="completed").length} done</p>
                      </div>
                    </div>
                    <div style={{ display:"flex", alignItems:"center", gap:1 }}><IndianRupee size={14} color={C.green} strokeWidth={2.5} /><span style={{ fontSize:16, fontWeight:900, color:C.green }}>{dayRevenue}</span></div>
                  </div>
                  {dayBookings.map((b,i) => (
                    <div key={b._id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 0", borderTop:"1px solid #F0F2F8" }}>
                      <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                        <span style={{ fontSize:11, background:C.sec, color:"#fff", borderRadius:6, padding:"2px 8px", fontWeight:800 }}>{b.tokenNumber}</span>
                        <div>
                          <p style={{ fontSize:12, fontWeight:700, color:C.text }}>{b.customerName}</p>
                          <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                            <Wrench size={10} color={C.muted} /><span style={{ fontSize:10, color:C.muted }}>{b.service?.name}</span>
                            <Clock size={10} color={C.muted} /><span style={{ fontSize:10, color:C.muted }}>{b.timeSlot}</span>
                          </div>
                        </div>
                      </div>
                      <div style={{ textAlign:"right" }}>
                        <div style={{ display:"flex", alignItems:"center", gap:1, justifyContent:"flex-end" }}><IndianRupee size={11} color={C.pri} strokeWidth={2.5} /><span style={{ fontSize:12, fontWeight:900, color:C.pri }}>{b.service?.price}</span></div>
                        {b.addedServices?.length > 0 && (
                          <p style={{ fontSize:9, color:"#B8860B", fontWeight:700, marginTop:1 }}>+₹{b.addedServices.reduce((s,x)=>s+(x.price||0),0)} add-on</p>
                        )}
                        <div style={{ display:"flex", alignItems:"center", gap:4, justifyContent:"flex-end" }}>
                          {b.paymentMode === "upi" && b.paymentStatus === "paid" && <span style={{ fontSize:9, color:C.green, fontWeight:800 }}>UPI</span>}
                          <span style={{ fontSize:10, color:b.status==="completed"?C.green:b.status==="cancelled"?C.red:C.muted, fontWeight:700 }}>{b.status}</span>
                        </div>
                        {b.status === "cancelled" && b.cancelReason && (
                          <p style={{ fontSize:9, color:C.muted, marginTop:2, maxWidth:120, textAlign:"right" }}>"{b.cancelReason}"</p>
                        )}
                        {b.status === "cancelled" && b.refundStatus === "refunded_to_wallet" && (
                          <p style={{ fontSize:9, color:C.green, marginTop:2, fontWeight:700 }}>₹{b.refundAmount} refunded to wallet</p>
                        )}
                        {b.status === "cancelled" && b.refundStatus === "forfeited" && (
                          <p style={{ fontSize:9, color:C.muted, marginTop:2, fontWeight:700 }}>Payment forfeited (late cancellation)</p>
                        )}
                      </div>
                    </div>
                  ))}
                </Card>
              );
            })}
          </>
        );
      })()}
    </div>
  );
}
