import { AlertCircle, ArrowLeft, CheckCircle, Circle, ClipboardList, IndianRupee, MapPin, Phone, Star, TrendingUp, User, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { C, getCat } from "../../constants";
import { Loader } from "../../components/UI";
import { StatCard, storeStatus } from "./adminShared";
import { api } from "../../api";

export default function StoreDetailModal({ storeId, onClose, onRemoved }) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [err,     setErr]     = useState("");
  const [showConfirm, setShowConfirm] = useState(false); // confirm dialog before removing
  const [acting,  setActing]  = useState(false); // remove/restore request in flight

  const fetchDetail = () => {
    setLoading(true); setErr("");
    api("GET", `/stores/admin/${storeId}/analytics`)
      .then(res => setData(res))
      .catch(e => setErr(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!storeId) return;
    fetchDetail();
  }, [storeId]);

  const handleRemove = async () => {
    setActing(true);
    try {
      await api("PUT", `/stores/admin/${storeId}/remove`, {});
      setShowConfirm(false);
      onRemoved?.();
    } catch (e) { setErr(e.message); }
    finally { setActing(false); }
  };

  const handleRestore = async () => {
    setActing(true);
    try {
      await api("PUT", `/stores/admin/${storeId}/restore`, {});
      fetchDetail(); // refresh in place so the "removed" banner clears
    } catch (e) { setErr(e.message); }
    finally { setActing(false); }
  };

  if (!storeId) return null;

  return (
    <div style={{ position:"fixed", inset:0, background:"#0F0F1A", zIndex:250, overflowY:"auto" }}>
      <div style={{ width:"100%", maxWidth:"var(--app-width)", margin:"0 auto", minHeight:"100vh", background:"#0F0F1A" }}>
      <div style={{ display:"flex", alignItems:"center", gap:12, padding:"20px 16px", borderBottom:"1px solid rgba(255,255,255,0.08)" }}>
        <button onClick={onClose} style={{ background:"rgba(255,255,255,0.08)", border:"none", borderRadius:10, width:36, height:36, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}>
          <ArrowLeft size={18} color="#fff" />
        </button>
        <h3 style={{ fontSize:16, fontWeight:900, color:"#fff" }}>Store Details</h3>
      </div>

      <div style={{ padding:16 }}>
        {loading ? (
          <div style={{ textAlign:"center", padding:"60px 0" }}>
            <Loader text="Loading store details..." />
          </div>
        ) : err ? (
          <div style={{ textAlign:"center", padding:"40px 0" }}>
            <AlertCircle size={32} color={C.red} style={{ marginBottom:10 }} />
            <p style={{ color:"rgba(255,255,255,0.5)" }}>{err}</p>
          </div>
        ) : data && (() => {
          const { store, stats, recentBookings } = data;
          const cat = getCat(store.category);
          const CatIcon = cat.Icon;
          return (
            <>
              {/* Store header */}
              <div style={{ display:"flex", gap:14, alignItems:"center", marginBottom:20 }}>
                <div style={{ width:56, height:56, borderRadius:16, background:cat.color+"22", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  <CatIcon size={26} color={cat.color} strokeWidth={1.6} />
                </div>
                <div style={{ flex:1 }}>
                  <h2 style={{ fontSize:19, fontWeight:900, color:"#fff" }}>{store.name}</h2>
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginTop:4 }}>
                    <span style={{ fontSize:11, background:cat.color+"22", color:cat.color, padding:"3px 10px", borderRadius:20, fontWeight:700 }}>{cat.name}</span>
                    <div style={{ display:"flex", alignItems:"center", gap:5, background:storeStatus(store).color+"22", padding:"3px 10px", borderRadius:20 }}>
                      <Circle size={6} color={storeStatus(store).color} fill={storeStatus(store).color} />
                      <span style={{ fontSize:10, color:storeStatus(store).color, fontWeight:700 }}>{storeStatus(store).label}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Removed-status banner + remove/restore action */}
              {store.isActive === false ? (
                <div style={{ background:C.red+"15", border:`1.5px solid ${C.red}44`, borderRadius:14, padding:"12px 14px", marginBottom:16, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                    <AlertCircle size={15} color={C.red} />
                    <span style={{ fontSize:12, fontWeight:700, color:C.red }}>Removed — hidden from customers</span>
                  </div>
                  <button onClick={handleRestore} disabled={acting} style={{ padding:"6px 14px", background:C.green, border:"none", borderRadius:10, color:"#fff", fontWeight:800, fontSize:11, cursor:acting?"not-allowed":"pointer", fontFamily:"'Nunito',sans-serif" }}>
                    {acting?"...":"Restore"}
                  </button>
                </div>
              ) : (
                <button onClick={() => setShowConfirm(true)} style={{ width:"100%", padding:"12px", background:C.red+"12", color:C.red, border:`1.5px solid ${C.red}33`, borderRadius:12, fontWeight:800, cursor:"pointer", fontFamily:"'Nunito',sans-serif", fontSize:13, marginBottom:16, display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
                  <XCircle size={15} /> Remove Store
                </button>
              )}

              {/* Contact & location */}
              <div style={{ background:"rgba(255,255,255,0.04)", borderRadius:16, padding:14, marginBottom:16, border:"1px solid rgba(255,255,255,0.06)" }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
                  <User size={13} color="rgba(255,255,255,0.4)" />
                  <span style={{ fontSize:12, color:"rgba(255,255,255,0.6)" }}>{store.owner?.name} · {store.owner?.email}</span>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
                  <Phone size={13} color="rgba(255,255,255,0.4)" />
                  <span style={{ fontSize:12, color:"rgba(255,255,255,0.6)" }}>{store.phone}</span>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <MapPin size={13} color="rgba(255,255,255,0.4)" />
                  <span style={{ fontSize:12, color:"rgba(255,255,255,0.6)" }}>{store.area && `${store.area}, `}{store.city}</span>
                </div>
              </div>

              {/* Photos */}
              {store.photos?.length > 0 && (
                <div style={{ display:"flex", gap:8, overflowX:"auto", marginBottom:16, scrollbarWidth:"none" }}>
                  {store.photos.map((p,i) => (
                    <img key={i} src={p} alt="" loading="lazy" style={{ width:90, height:90, borderRadius:12, objectFit:"cover", flexShrink:0 }} />
                  ))}
                </div>
              )}

              {/* Key analytics */}
              <h4 style={{ fontSize:13, fontWeight:900, color:"rgba(255,255,255,0.5)", marginBottom:10, textTransform:"uppercase", letterSpacing:0.5 }}>Performance</h4>
              <div className="stat-grid" style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:10, marginBottom:16 }}>
                <StatCard icon={IndianRupee}    value={`₹${stats.totalRevenue}`}   label="Total Revenue"       color={C.green} />
                <StatCard icon={TrendingUp}     value={`₹${stats.recentRevenue}`}  label="Revenue (30 days)"   color={C.blue}  />
                <StatCard icon={ClipboardList}  value={stats.totalBookings}        label="Total Bookings"      color={C.pri}   />
                <StatCard icon={CheckCircle}    value={stats.completed}            label="Completed"           color={C.green} />
                <StatCard icon={XCircle}        value={stats.cancelled}            label="Cancelled"           color={C.red}   />
                <StatCard icon={AlertCircle}    value={stats.noShow}               label="No-Shows"            color={C.acc}   />
                <StatCard icon={Star}           value={store.rating || "—"}        label={`Rating (${store.totalReviews||0} reviews)`} color={C.acc} />
                <StatCard icon={IndianRupee}    value={`₹${stats.avgBookingValue}`} label="Avg. Booking Value"  color={C.blue}  />
              </div>

              {/* Recent bookings */}
              <h4 style={{ fontSize:13, fontWeight:900, color:"rgba(255,255,255,0.5)", marginBottom:10, textTransform:"uppercase", letterSpacing:0.5 }}>Recent Bookings</h4>
              {recentBookings.length === 0 ? (
                <p style={{ color:"rgba(255,255,255,0.35)", fontSize:12, textAlign:"center", padding:"20px 0" }}>No bookings yet</p>
              ) : recentBookings.map(b => (
                <div key={b._id} style={{ background:"rgba(255,255,255,0.04)", borderRadius:12, padding:"10px 14px", marginBottom:8, display:"flex", justifyContent:"space-between", alignItems:"center", border:"1px solid rgba(255,255,255,0.06)" }}>
                  <div>
                    <p style={{ fontSize:12, fontWeight:800, color:"#fff" }}>{b.customerName}</p>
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

      {/* Confirmation dialog — removing a store hides it from every
          customer immediately, so this needs a deliberate confirm step
          rather than a single accidental tap. */}
      {showConfirm && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", zIndex:400, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
          <div style={{ background:"#1A1A2E", borderRadius:20, padding:22, width:"100%", maxWidth:340, border:"1px solid rgba(255,255,255,0.1)" }}>
            <div style={{ width:44, height:44, borderRadius:14, background:C.red+"22", display:"flex", alignItems:"center", justifyContent:"center", marginBottom:14 }}>
              <XCircle size={22} color={C.red} />
            </div>
            <h3 style={{ fontSize:16, fontWeight:900, color:"#fff", marginBottom:8 }}>Remove this store?</h3>
            <p style={{ fontSize:12, color:"rgba(255,255,255,0.55)", marginBottom:18, lineHeight:1.5 }}>
              This store will immediately disappear from customer search, browsing, and the AI assistant. Booking history and reviews are kept — you can restore it anytime.
            </p>
            <div style={{ display:"flex", gap:10 }}>
              <button onClick={() => setShowConfirm(false)} disabled={acting} style={{ flex:1, padding:"11px", background:"rgba(255,255,255,0.08)", border:"none", borderRadius:12, color:"#fff", fontWeight:800, fontSize:13, cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}>
                Cancel
              </button>
              <button onClick={handleRemove} disabled={acting} style={{ flex:1, padding:"11px", background:C.red, border:"none", borderRadius:12, color:"#fff", fontWeight:800, fontSize:13, cursor:acting?"not-allowed":"pointer", fontFamily:"'Nunito',sans-serif" }}>
                {acting?"Removing...":"Yes, Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
