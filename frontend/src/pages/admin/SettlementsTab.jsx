import { CheckCircle, IndianRupee } from "lucide-react";
import { C } from "../../constants";
import { Loader } from "../../components/UI";

export default function SettlementsTab({
  completeSettlement, completingSettlement, pendingSettlements, setSettlementNote,
  settlementNote, settlementsLoading
}) {
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
        <h3 style={{ fontSize:16, fontWeight:900, color:"#fff" }}>Pending Settlements</h3>
        <span style={{ fontSize:12, color:"rgba(255,255,255,0.3)" }}>{pendingSettlements.length} request{pendingSettlements.length!==1?"s":""}</span>
      </div>

      {settlementsLoading ? <Loader text="Loading settlements..." /> : pendingSettlements.length===0 ? (
        <div style={{ textAlign:"center", padding:"60px 20px" }}>
          <div style={{ width:64, height:64, borderRadius:22, background:C.green+"22", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px" }}>
            <CheckCircle size={28} color={C.green} />
          </div>
          <p style={{ color:"rgba(255,255,255,0.4)", fontWeight:700 }}>No pending settlement requests</p>
        </div>
      ) : pendingSettlements.map(s => (
        <div key={s._id} style={{ background:"rgba(255,255,255,0.05)", borderRadius:18, padding:16, marginBottom:12, border:"1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
            <div>
              <p style={{ fontSize:14, fontWeight:800, color:"#fff" }}>{s.store?.name || "Unknown store"}</p>
              <p style={{ fontSize:11, color:"rgba(255,255,255,0.4)" }}>{s.store?.area || s.store?.city} · Requested {new Date(s.createdAt).toLocaleDateString("en-IN", { day:"numeric", month:"short" })}</p>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:2 }}>
              <IndianRupee size={15} color={C.green} strokeWidth={2.5} />
              <span style={{ fontSize:18, fontWeight:900, color:C.green }}>{s.amount}</span>
            </div>
          </div>
          <input
            value={settlementNote[s._id] || ""}
            onChange={e => setSettlementNote(n => ({ ...n, [s._id]: e.target.value }))}
            placeholder="Reference note (UTR number, transfer date, etc.) — optional"
            style={{ width:"100%", padding:"9px 12px", borderRadius:10, border:"1px solid rgba(255,255,255,0.1)", background:"rgba(255,255,255,0.04)", color:"#fff", fontSize:12, fontFamily:"'Nunito',sans-serif", marginBottom:10, boxSizing:"border-box" }}
          />
          <button
            onClick={() => completeSettlement(s._id)}
            disabled={completingSettlement===s._id}
            style={{ width:"100%", padding:"11px", background:C.green, border:"none", borderRadius:12, color:"#fff", fontWeight:800, fontSize:13, cursor:completingSettlement===s._id?"not-allowed":"pointer", fontFamily:"'Nunito',sans-serif" }}
          >
            {completingSettlement===s._id ? "Marking as paid..." : "Mark as Paid Out"}
          </button>
          <p style={{ fontSize:10, color:"rgba(255,255,255,0.3)", marginTop:8, textAlign:"center" }}>
            Transfer ₹{s.amount} to this store's owner outside the app first, then mark it here.
          </p>
        </div>
      ))}
    </div>
  );
}
