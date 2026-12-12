import { CheckCircle, ChevronRight, ClipboardList, IndianRupee, Phone, Search, Users } from "lucide-react";
import { C } from "../../constants";
import { Loader } from "../../components/UI";
import { StatCard } from "./adminShared";

export default function CustomersTab({
  customerSearch, customerSort, customersData, customersLoading, filteredCustomers,
  setCustomerSearch, setCustomerSort, setSelectedCustomerId
}) {
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
        <h3 style={{ fontSize:16, fontWeight:900, color:"#fff" }}>Customers</h3>
        <span style={{ fontSize:12, color:"rgba(255,255,255,0.3)" }}>{customersData?.totals?.totalCustomers ?? 0} total</span>
      </div>

      {customersData && (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:10, marginBottom:16 }}>
          <StatCard icon={Users}         value={customersData.totals.totalCustomers}      label="Total Customers"  color={C.blue}  />
          <StatCard icon={CheckCircle}   value={customersData.totals.activeCustomers}     label="With Bookings"    color={C.green} />
          <StatCard icon={ClipboardList} value={customersData.totals.totalBookings}       label="Total Bookings"   color={C.pri}   />
          <StatCard icon={IndianRupee}   value={`₹${customersData.totals.totalSpent}`}    label="Total Spent"      color={C.acc}   />
        </div>
      )}

      {/* Search */}
      <div style={{ position:"relative", marginBottom:10 }}>
        <Search size={15} color="rgba(255,255,255,0.3)" style={{ position:"absolute", left:14, top:"50%", transform:"translateY(-50%)" }} />
        <input
          value={customerSearch}
          onChange={e => setCustomerSearch(e.target.value)}
          placeholder="Search by name, phone, or email..."
          style={{ width:"100%", padding:"11px 14px 11px 38px", borderRadius:12, border:"1px solid rgba(255,255,255,0.1)", background:"rgba(255,255,255,0.04)", color:"#fff", fontSize:13, fontFamily:"'Nunito',sans-serif", boxSizing:"border-box" }}
        />
      </div>

      {/* Sort */}
      <div style={{ display:"flex", gap:8, marginBottom:14 }}>
        {[["bookings","Most Bookings"],["spent","Highest Spent"],["recent","Newest"]].map(([key,label]) => (
          <button key={key} onClick={() => setCustomerSort(key)} style={{ flexShrink:0, padding:"7px 14px", borderRadius:20, border:"none", cursor:"pointer", background:customerSort===key?C.pri:"rgba(255,255,255,0.06)", color:customerSort===key?"#fff":"rgba(255,255,255,0.5)", fontSize:11, fontWeight:800, fontFamily:"'Nunito',sans-serif" }}>
            {label}
          </button>
        ))}
      </div>

      {customersLoading ? (
        <Loader text="Loading customers..." />
      ) : filteredCustomers.length===0 ? (
        <div style={{ textAlign:"center", padding:"60px 20px" }}>
          <div style={{ width:64, height:64, borderRadius:22, background:C.blue+"22", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px" }}>
            <Users size={28} color={C.blue} />
          </div>
          <p style={{ color:"rgba(255,255,255,0.4)", fontWeight:700 }}>{customerSearch?"No customers match your search":"No customers yet"}</p>
        </div>
      ) : filteredCustomers.map(c => (
        <div key={c._id} onClick={() => setSelectedCustomerId(c._id)} style={{ background:"rgba(255,255,255,0.05)", borderRadius:18, padding:14, marginBottom:12, border:"1px solid rgba(255,255,255,0.07)", display:"flex", gap:12, alignItems:"center", cursor:"pointer" }}>
          <div style={{ width:44, height:44, borderRadius:14, background:C.pri+"22", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <span style={{ fontSize:16, fontWeight:900, color:C.pri }}>{c.name?.[0]?.toUpperCase()||"?"}</span>
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
              <p style={{ fontSize:14, fontWeight:900, color:"#fff" }}>{c.name}</p>
              <p style={{ fontSize:13, fontWeight:900, color:C.green, flexShrink:0 }}>₹{c.totalSpent}</p>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:5, marginTop:3 }}>
              <Phone size={11} color="rgba(255,255,255,0.3)" />
              <span style={{ fontSize:11, color:"rgba(255,255,255,0.3)" }}>{c.phone||"No phone"}</span>
              <span style={{ color:"rgba(255,255,255,0.15)" }}>·</span>
              <span style={{ fontSize:11, color:"rgba(255,255,255,0.3)" }}>{c.totalBookings} booking{c.totalBookings!==1?"s":""}</span>
            </div>
          </div>
          <ChevronRight size={16} color="rgba(255,255,255,0.25)" />
        </div>
      ))}
    </div>
  );
}
