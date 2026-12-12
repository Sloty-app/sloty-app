import { AlertCircle, ArrowLeft, Ban, CalendarDays, CheckCircle, ClipboardList, IndianRupee, MapPin, Phone, Star, User, Users, Wallet, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { C } from "../../constants";
import { Loader } from "../../components/UI";
import { StatCard } from "./adminShared";
import { api } from "../../api";

/* ── Customer Detail Modal — full booking history for one customer ── */
export default function CustomerDetailModal({ customerId, onClose }) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [err,     setErr]     = useState("");

  useEffect(() => {
    if (!customerId) return;
    setLoading(true); setErr("");
    api("GET", `/analytics/admin/customers/${customerId}`)
      .then(res => setData(res))
      .catch(e => setErr(e.message))
      .finally(() => setLoading(false));
  }, [customerId]);

  if (!customerId) return null;

  return (
    <div style={{ position:"fixed", inset:0, background:"#0F0F1A", zIndex:250, overflowY:"auto" }}>
      <div style={{ width:"100%", maxWidth:"var(--app-width)", margin:"0 auto", minHeight:"100vh", background:"#0F0F1A" }}>
      <div style={{ display:"flex", alignItems:"center", gap:12, padding:"20px 16px", borderBottom:"1px solid rgba(255,255,255,0.08)" }}>
        <button onClick={onClose} style={{ background:"rgba(255,255,255,0.08)", border:"none", borderRadius:10, width:36, height:36, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}>
          <ArrowLeft size={18} color="#fff" />
        </button>
        <h3 style={{ fontSize:16, fontWeight:900, color:"#fff" }}>Customer Details</h3>
      </div>

      <div style={{ padding:16 }}>
        {loading ? (
          <div style={{ textAlign:"center", padding:"60px 0" }}>
            <Loader text="Loading customer details..." />
          </div>
        ) : err ? (
          <div style={{ textAlign:"center", padding:"40px 0" }}>
            <AlertCircle size={32} color={C.red} style={{ marginBottom:10 }} />
            <p style={{ color:"rgba(255,255,255,0.5)" }}>{err}</p>
          </div>
        ) : data && (() => {
          const { customer, stats, bookings } = data;
          return (
            <>
              {/* Customer header */}
              <div style={{ display:"flex", gap:14, alignItems:"center", marginBottom:20 }}>
                <div style={{ width:56, height:56, borderRadius:16, background:C.pri+"22", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  <span style={{ fontSize:22, fontWeight:900, color:C.pri }}>{customer.name?.[0]?.toUpperCase()||"?"}</span>
                </div>
                <div style={{ flex:1 }}>
                  <h2 style={{ fontSize:19, fontWeight:900, color:"#fff" }}>{customer.name}</h2>
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginTop:4 }}>
                    {customer.isActive === false && (
                      <span style={{ fontSize:10, background:C.red+"22", color:C.red, padding:"3px 10px", borderRadius:20, fontWeight:700 }}>Deactivated</span>
                    )}
                    {customer.bookingRestrictedUntil && new Date(customer.bookingRestrictedUntil) > new Date() && (
                      <span style={{ fontSize:10, background:C.acc+"22", color:C.acc, padding:"3px 10px", borderRadius:20, fontWeight:700, display:"flex", alignItems:"center", gap:4 }}>
                        <Ban size={10} /> Booking restricted
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Contact & location */}
              <div style={{ background:"rgba(255,255,255,0.04)", borderRadius:16, padding:14, marginBottom:16, border:"1px solid rgba(255,255,255,0.06)" }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
                  <Phone size={13} color="rgba(255,255,255,0.4)" />
                  <span style={{ fontSize:12, color:"rgba(255,255,255,0.6)" }}>{customer.phone || "No phone"}</span>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
                  <User size={13} color="rgba(255,255,255,0.4)" />
                  <span style={{ fontSize:12, color:"rgba(255,255,255,0.6)" }}>{customer.email}</span>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
                  <MapPin size={13} color="rgba(255,255,255,0.4)" />
                  <span style={{ fontSize:12, color:"rgba(255,255,255,0.6)" }}>{customer.area && `${customer.area}, `}{customer.city || "No city set"}</span>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <CalendarDays size={13} color="rgba(255,255,255,0.4)" />
                  <span style={{ fontSize:12, color:"rgba(255,255,255,0.6)" }}>Joined {new Date(customer.joinedAt).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span>
                </div>
              </div>

              {/* Key stats */}
              <h4 style={{ fontSize:13, fontWeight:900, color:"rgba(255,255,255,0.5)", marginBottom:10, textTransform:"uppercase", letterSpacing:0.5 }}>Booking Activity</h4>
              <div className="stat-grid" style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:10, marginBottom:16 }}>
                <StatCard icon={ClipboardList} value={stats.totalBookings}       label="Total Bookings"     color={C.pri}   />
                <StatCard icon={CheckCircle}   value={stats.completed}           label="Completed"          color={C.green} />
                <StatCard icon={XCircle}       value={stats.cancelled}           label="Cancelled"          color={C.red}   />
                <StatCard icon={AlertCircle}   value={stats.noShow}              label="No-Shows"           color={C.acc}   />
                <StatCard icon={IndianRupee}   value={`₹${stats.totalSpent}`}    label="Total Spent"        color={C.green} />
                <StatCard icon={IndianRupee}   value={`₹${stats.avgBookingValue}`} label="Avg. Booking Value" color={C.blue} />
                <StatCard icon={Wallet}        value={`₹${customer.walletBalance||0}`} label="Wallet Balance" color={C.blue} />
                <StatCard icon={Users}         value={customer.referralCount||0} label="Friends Referred"   color={C.pri}   />
              </div>

              {stats.favoriteStore && (
                <div style={{ background:C.pri+"12", border:`1px solid ${C.pri}33`, borderRadius:14, padding:"12px 14px", marginBottom:16, display:"flex", alignItems:"center", gap:10 }}>
                  <Star size={16} color={C.pri} />
                  <div>
                    <p style={{ fontSize:11, color:"rgba(255,255,255,0.5)" }}>Most-visited store</p>
                    <p style={{ fontSize:13, fontWeight:800, color:"#fff" }}>{stats.favoriteStore.name} · {stats.favoriteStore.count} visit{stats.favoriteStore.count!==1?"s":""}</p>
                  </div>
                </div>
              )}

              {/* Booking history */}
              <h4 style={{ fontSize:13, fontWeight:900, color:"rgba(255,255,255,0.5)", marginBottom:10, textTransform:"uppercase", letterSpacing:0.5 }}>Booking History</h4>
              {bookings.length === 0 ? (
                <p style={{ color:"rgba(255,255,255,0.35)", fontSize:12, textAlign:"center", padding:"20px 0" }}>No bookings yet</p>
              ) : bookings.map(b => (
                <div key={b._id} style={{ background:"rgba(255,255,255,0.04)", borderRadius:12, padding:"10px 14px", marginBottom:8, display:"flex", justifyContent:"space-between", alignItems:"center", border:"1px solid rgba(255,255,255,0.06)" }}>
                  <div>
                    <p style={{ fontSize:12, fontWeight:800, color:"#fff" }}>{b.storeName}</p>
                    <p style={{ fontSize:11, color:"rgba(255,255,255,0.4)" }}>{b.service} · {b.date} · {b.timeSlot}</p>
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <p style={{ fontSize:13, fontWeight:900, color:C.pri }}>₹{b.price}</p>
                    <span style={{ fontSize:9, color: b.status==="completed"?C.green : b.status==="cancelled"||b.status==="no_show"?C.red : C.acc, fontWeight:700, textTransform:"uppercase" }}>{b.status.replace("_"," ")}</span>
                  </div>
                </div>
              ))}
            </>
          );
        })()}
      </div>
      </div>
    </div>
  );
}
