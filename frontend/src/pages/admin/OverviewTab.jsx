import { CalendarDays, ChevronRight, ClipboardList, Clock, Gift, IndianRupee, Map, Store, TrendingUp, Users, Wallet } from "lucide-react";
import AdminCharts from "../../components/AdminCharts";
import { C, CATS } from "../../constants";
import { StatCard } from "./adminShared";

export default function OverviewTab({
  adminStats, allStores, approved, changeRequests, pendingCount, referralEnabled,
  referralToggling, setCatDetail, setStoresFilter, setTab, storesByArea,
  toggleReferralProgram, toggleUpiPayments, upiEnabled, upiToggling
}) {
  return (
    <div>
      <div className="stat-grid" style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:10, marginBottom:20 }}>
        <StatCard icon={Store}       value={approved.length}                label="Approved Stores"  color={C.blue}  onClick={() => {setStoresFilter("approved"); setTab("stores");}} />
        <StatCard icon={Clock}       value={pendingCount + changeRequests.length} label="Pending Approval" color={C.acc}   onClick={() => setTab("approvals")} />
        <StatCard icon={ClipboardList} value={allStores.length}            label="Total Stores"     color={C.green} onClick={() => {setStoresFilter("all"); setTab("stores");}} />
        <StatCard icon={Map}         value={Object.keys(storesByArea).length} label="Areas Covered" color={C.pri}   onClick={() => setTab("byarea")} />
      </div>

      {adminStats && (
        <div className="stat-grid" style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:10, marginBottom:20 }}>
          <StatCard icon={Users}         value={adminStats.totalUsers}     label="Customers"        color={C.blue} />
          <StatCard icon={CalendarDays}  value={adminStats.todayBookings}  label="Bookings Today"   color={C.pri} />
          <StatCard icon={ClipboardList} value={adminStats.totalBookings}  label="Total Bookings"   color={C.green} />
          <StatCard icon={IndianRupee}   value={`₹${adminStats.todayRevenue}`} label="Revenue Today" color={C.acc} />
        </div>
      )}
      <AdminCharts stats={adminStats} />

      <div style={{ background:"rgba(255,255,255,0.04)", borderRadius:18, padding:16, border:"1px solid rgba(255,255,255,0.06)", marginBottom:16, display:"flex", alignItems:"center", justifyContent:"space-between", gap:12 }}>
        <div style={{ display:"flex", gap:12, alignItems:"center" }}>
          <div style={{ width:38, height:38, borderRadius:12, background:(referralEnabled?C.green:C.acc)+"22", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <Gift size={18} color={referralEnabled?C.green:C.acc} />
          </div>
          <div>
            <p style={{ fontSize:13, fontWeight:900, color:"#fff" }}>Referral Program</p>
            <p style={{ fontSize:11, color:"rgba(255,255,255,0.4)" }}>{referralEnabled ? "Live — wallet bonuses are being credited" : "Paused — no wallet bonuses being given"}</p>
          </div>
        </div>
        <button
          onClick={toggleReferralProgram}
          disabled={referralToggling}
          style={{ width:48, height:28, borderRadius:16, background:referralEnabled?C.green:"rgba(255,255,255,0.15)", border:"none", cursor:referralToggling?"not-allowed":"pointer", position:"relative", flexShrink:0, transition:"background 0.2s" }}
        >
          <div style={{ width:22, height:22, borderRadius:"50%", background:"#fff", position:"absolute", top:3, left:referralEnabled?23:3, transition:"left 0.2s", boxShadow:"0 1px 4px rgba(0,0,0,0.3)" }} />
        </button>
      </div>

      <div style={{ background:"rgba(255,255,255,0.04)", borderRadius:18, padding:16, border:"1px solid rgba(255,255,255,0.06)", marginBottom:16, display:"flex", alignItems:"center", justifyContent:"space-between", gap:12 }}>
        <div style={{ display:"flex", gap:12, alignItems:"center" }}>
          <div style={{ width:38, height:38, borderRadius:12, background:(upiEnabled?C.green:C.acc)+"22", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <Wallet size={18} color={upiEnabled?C.green:C.acc} />
          </div>
          <div>
            <p style={{ fontSize:13, fontWeight:900, color:"#fff" }}>UPI Payments</p>
            <p style={{ fontSize:11, color:"rgba(255,255,255,0.4)" }}>{upiEnabled ? "Live — customers can pay online" : "Hidden — customers only see Pay at Store"}</p>
          </div>
        </div>
        <button
          onClick={toggleUpiPayments}
          disabled={upiToggling}
          style={{ width:48, height:28, borderRadius:16, background:upiEnabled?C.green:"rgba(255,255,255,0.15)", border:"none", cursor:upiToggling?"not-allowed":"pointer", position:"relative", flexShrink:0, transition:"background 0.2s" }}
        >
          <div style={{ width:22, height:22, borderRadius:"50%", background:"#fff", position:"absolute", top:3, left:upiEnabled?23:3, transition:"left 0.2s", boxShadow:"0 1px 4px rgba(0,0,0,0.3)" }} />
        </button>
      </div>

      <div style={{ background:"rgba(255,255,255,0.04)", borderRadius:20, padding:16, border:"1px solid rgba(255,255,255,0.06)" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
          <div style={{ width:30, height:30, borderRadius:10, background:C.pri+"22", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <TrendingUp size={14} color={C.pri} />
          </div>
          <h3 style={{ fontSize:14, fontWeight:900, color:"#fff" }}>Stores by Category</h3>
        </div>
        {CATS.filter(cat=>allStores.some(s=>s.category===cat.id)).map(cat => {
          const CatIcon = cat.Icon;
          const count = allStores.filter(s=>s.category===cat.id).length;
          const pct   = Math.round((count/allStores.length)*100);
          return (
            <div key={cat.id} onClick={() => setCatDetail(cat.id)} style={{ padding:"10px 0", borderBottom:"1px solid rgba(255,255,255,0.05)", cursor:"pointer" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
                <div style={{ display:"flex", gap:10, alignItems:"center" }}>
                  <div style={{ width:34, height:34, borderRadius:10, background:cat.color+"22", display:"flex", alignItems:"center", justifyContent:"center" }}>
                    <CatIcon size={16} color={cat.color} strokeWidth={1.8} />
                  </div>
                  <span style={{ fontSize:13, fontWeight:700, color:"rgba(255,255,255,0.75)" }}>{cat.name}</span>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                  <span style={{ fontSize:14, fontWeight:900, color:cat.color }}>{count}</span>
                  <ChevronRight size={14} color="rgba(255,255,255,0.25)" />
                </div>
              </div>
              <div style={{ height:4, background:"rgba(255,255,255,0.06)", borderRadius:4, overflow:"hidden" }}>
                <div style={{ height:"100%", width:`${pct}%`, background:`linear-gradient(90deg,${cat.color},${cat.color}88)`, borderRadius:4 }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
