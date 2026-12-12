import { AlertCircle, Ban, Bell, CalendarDays, CheckCircle, ChevronRight, Clock, IndianRupee, ListOrdered, ShieldCheck, Users, X } from "lucide-react";
import { C } from "../../constants";
import { Card } from "../../components/UI";
import { SectionHeader, StatCard } from "./ownerShared";
import { getISTDateString, getNext7Days } from "../../utils/date";

export default function DashboardTab({
  bookings, completed, handleEnableNotifications, notifDismissed, notifMsg, openActivity,
  payoutBalance, setNotifDismissed, setShowCloseConfirm, setTab, today, todayBookings,
  todayRevenue, waiting
}) {
  return (
    <div>
      {!notifDismissed && (
        <div style={{ background:`linear-gradient(135deg,${C.pri}12,${C.pri}06)`, border:`1.5px solid ${C.pri}28`, borderRadius:16, padding:"14px 16px", marginBottom:16, display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:38, height:38, borderRadius:12, background:C.pri+"18", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <Bell size={18} color={C.pri} />
          </div>
          <div style={{ flex:1 }}>
            <p style={{ fontSize:13, fontWeight:800, color:C.text }}>Get notified instantly</p>
            <p style={{ fontSize:11, color:C.muted }}>Know the moment a customer books — even with the app closed</p>
          </div>
          <button onClick={handleEnableNotifications} style={{ padding:"8px 14px", background:C.pri, color:"#fff", border:"none", borderRadius:10, fontWeight:800, fontSize:12, cursor:"pointer", fontFamily:"'Nunito',sans-serif", flexShrink:0 }}>Enable</button>
          <button onClick={() => setNotifDismissed(true)} style={{ background:"none", border:"none", cursor:"pointer", color:C.muted, padding:4, flexShrink:0 }}><X size={16} /></button>
        </div>
      )}
      {notifMsg && (
        <div style={{ background: notifMsg.type==="success" ? C.green+"15" : C.red+"15", borderRadius:12, padding:"10px 14px", marginBottom:16, display:"flex", alignItems:"center", gap:8 }}>
          {notifMsg.type==="success" ? <CheckCircle size={15} color={C.green} /> : <AlertCircle size={15} color={C.red} />}
          <span style={{ fontSize:12, fontWeight:700, color: notifMsg.type==="success" ? C.green : C.red }}>{notifMsg.text}</span>
        </div>
      )}
      <div style={{ display:"flex", gap:8, marginBottom:16 }}>
        <button onClick={() => setShowCloseConfirm(true)} style={{ flex:1, padding:"12px", background:C.red+"10", color:C.red, border:`1.5px dashed ${C.red}44`, borderRadius:14, fontWeight:800, fontSize:12, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
          <Ban size={13} /> Close Today
        </button>
        <button onClick={openActivity} style={{ flex:1, padding:"12px", background:C.pri+"10", color:C.pri, border:`1.5px solid ${C.pri}33`, borderRadius:14, fontWeight:800, fontSize:12, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
          <Bell size={13} /> Recent Activity
        </button>
      </div>
      <div className="stat-grid" style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:10, marginBottom:20 }}>
        <StatCard icon={CalendarDays}  value={todayBookings.length} label="Today's Bookings" color={C.blue}  onClick={() => setTab("bookings")} />
        <StatCard icon={CheckCircle}   value={completed}       label="Completed"         color={C.green} onClick={() => setTab("history")} />
        <StatCard icon={Users}         value={waiting}         label="Waiting"           color={C.red}   onClick={() => setTab("queue")} />
        <StatCard icon={IndianRupee}   value={`₹${todayRevenue}`} label="Revenue"       color={C.acc}   onClick={() => setTab("history")} />
      </div>

      {payoutBalance > 0 && (
        <div onClick={() => setTab("payouts")} style={{ background:`linear-gradient(100deg,${C.pri},#DB2777)`, borderRadius:16, padding:16, marginBottom:20, cursor:"pointer", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <p style={{ fontSize:11, color:"rgba(255,255,255,0.8)", fontWeight:700, marginBottom:2 }}>Available to withdraw (UPI payments)</p>
            <p style={{ fontSize:22, fontWeight:900, color:"#fff" }}>₹{payoutBalance}</p>
          </div>
          <div style={{ background:"rgba(255,255,255,0.2)", borderRadius:12, padding:"8px 16px", display:"flex", alignItems:"center", gap:6 }}>
            <span style={{ fontSize:12, fontWeight:800, color:"#fff" }}>Withdraw</span>
            <ChevronRight size={14} color="#fff" />
          </div>
        </div>
      )}

      <Card>
        <SectionHeader icon={ListOrdered} title="Up Next in Queue" />
        {(() => {
          // Converts "10:30 AM" style strings to minutes-since-midnight
          // so bookings sort correctly by actual time, not alphabetically
          // (plain string sort would put "2:00 PM" before "10:30 AM").
          const toMinutes = (t) => {
            const [time, period] = t.split(" ");
            let [h, m] = time.split(":").map(Number);
            if (period === "PM" && h !== 12) h += 12;
            if (period === "AM" && h === 12) h = 0;
            return h * 60 + m;
          };
          const tomorrow = getISTDateString(getNext7Days()[1]);
          const upNext = bookings
            .filter(b => b.status === "confirmed")
            .sort((a,b) => a.date === b.date ? toMinutes(a.timeSlot) - toMinutes(b.timeSlot) : a.date.localeCompare(b.date))
            .slice(0,3);
          if (upNext.length === 0) return (
            <div style={{ textAlign:"center", padding:"20px 0" }}>
              <div style={{ width:44, height:44, borderRadius:14, background:C.green+"15", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 8px" }}><CheckCircle size={20} color={C.green} /></div>
              <p style={{ color:C.muted, fontSize:13, fontWeight:700 }}>No upcoming bookings in the next 7 days</p>
            </div>
          );
          return upNext.map((b,i) => {
            const dateLabel = b.date === today ? null : b.date === tomorrow ? "Tomorrow" : new Date(b.date).toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"});
            return (
              <div key={b._id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"11px 0", borderBottom:i<upNext.length-1?"1px solid #F0F2F8":"none" }}>
                <div style={{ display:"flex", gap:10, alignItems:"center" }}>
                  <div style={{ background:`linear-gradient(135deg,${C.sec},#2D1B4E)`, borderRadius:10, padding:"5px 12px", minWidth:40, textAlign:"center" }}>
                    <span style={{ color:"#fff", fontWeight:900, fontSize:13 }}>{b.tokenNumber}</span>
                  </div>
                  <div>
                    <p style={{ fontSize:13, fontWeight:800, color:C.text }}>{b.customerName}</p>
                    <div style={{ display:"flex", alignItems:"center", gap:4, marginTop:2 }}>
                      <Clock size={11} color={C.muted} />
                      <p style={{ fontSize:11, color:C.muted }}>
                        {dateLabel && <span style={{ color:C.pri, fontWeight:800 }}>{dateLabel} · </span>}
                        {b.timeSlot} · {b.service?.name}{b.staffName?` · ${b.staffName}`:""}
                      </p>
                    </div>
                  </div>
                </div>
                {/* OTP verification only makes sense once the customer has
                    actually arrived — meaningless for a booking that's still
                    days away, so this button only shows for today's entries. */}
                {!dateLabel && (
                  <button onClick={() => setTab("queue")} style={{ background:C.pri+"15", color:C.pri, border:`1.5px solid ${C.pri}33`, borderRadius:8, padding:"7px 12px", fontWeight:800, cursor:"pointer", fontSize:11, fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", gap:4 }}>
                    <ShieldCheck size={12} /> Verify OTP
                  </button>
                )}
              </div>
            );
          });
        })()}
      </Card>
    </div>
  );
}
