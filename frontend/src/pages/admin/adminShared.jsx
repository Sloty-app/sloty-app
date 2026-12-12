import { CheckCircle, XCircle } from "lucide-react";
import { useState } from "react";
import { C, getCat } from "../../constants";
import { api } from "../../api";

// Badge for a store: removed (by an admin, or its owner left) wins over approval.
export const storeStatus = (s) =>
  s.isActive === false ? { label:"Removed", color:C.red }
  : s.isApproved ? { label:"Live", color:C.green }
  : { label:"Pending", color:C.acc };

export const StatCard = ({ icon: Icon, value, label, color, onClick }) => (
  <div onClick={onClick} style={{ background:"rgba(255,255,255,0.06)", borderRadius:18, padding:16, borderLeft:`4px solid ${color}`, cursor:onClick?"pointer":"default", transition:"background 0.15s" }}>
    <div style={{ width:36, height:36, borderRadius:12, background:color+"22", display:"flex", alignItems:"center", justifyContent:"center", marginBottom:10 }}>
      <Icon size={18} color={color} />
    </div>
    <div style={{ fontSize:20, fontWeight:900, color }}>{value}</div>
    <div style={{ fontSize:11, color:"rgba(255,255,255,0.4)", marginTop:2 }}>{label}</div>
  </div>
);

/* ── Store Detail Modal — full analytics view for admin to examine one store ── */
// An approved store's name, category or address changes wait for review.
export const REVIEWED_FIELDS = [["name","Name"], ["category","Category"], ["address","Address"], ["city","City"], ["area","Area"], ["pincode","Pincode"], ["location","Map location"]];

export const waitingFields = (s) => REVIEWED_FIELDS.filter(([f]) => s.pendingChanges?.[f] != null && (f !== "location" || s.pendingChanges.location.lat != null));

export const showValue = (f, v) =>
  f === "category" ? (getCat(v)?.name || v)
  : f === "location" ? (v?.lat != null ? `${Number(v.lat).toFixed(4)}, ${Number(v.lng).toFixed(4)}` : "Not set")
  : (v || "—");

export function StoreChangesCard({ store, onDone }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const act = async (kind) => {
    setBusy(kind); setError("");
    try {
      await api("PUT", `/stores/admin/${store._id}/changes/${kind}`, { submittedAt: store.pendingChanges.submittedAt, ...(kind === "reject" ? { reason } : {}) });
      onDone();
    } catch (e) { setError(e.message); if (/changed these details again/.test(e.message)) onDone(); }
    finally { setBusy(""); }
  };
  const btn = { flex:1, padding:12, border:"none", borderRadius:12, fontWeight:800, cursor:"pointer", fontSize:13, fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", justifyContent:"center", gap:7 };
  return (
    <div style={{ background:"rgba(255,255,255,0.05)", borderRadius:20, padding:16, marginBottom:14, border:"1px solid rgba(255,255,255,0.08)" }}>
      <p style={{ fontWeight:900, color:"#fff", fontSize:15 }}>{store.name}</p>
      <p style={{ fontSize:11, color:"rgba(255,255,255,0.4)", marginBottom:12 }}>
        {store.owner?.name || "Owner"} · sent {new Date(store.pendingChanges.submittedAt).toLocaleString("en-IN", { day:"numeric", month:"short", hour:"numeric", minute:"2-digit" })}
      </p>
      {waitingFields(store).map(([f, label]) => (
        <div key={f} style={{ background:"rgba(255,255,255,0.04)", borderRadius:12, padding:"10px 12px", marginBottom:8 }}>
          <p style={{ fontSize:10, fontWeight:800, color:"rgba(255,255,255,0.4)", letterSpacing:1, marginBottom:4 }}>{label.toUpperCase()}</p>
          <p style={{ fontSize:12, color:"rgba(255,255,255,0.45)", textDecoration:"line-through", wordBreak:"break-word" }}>{showValue(f, store[f])}</p>
          <p style={{ fontSize:13, color:"#fff", fontWeight:800, wordBreak:"break-word" }}>{showValue(f, store.pendingChanges[f])}</p>
        </div>
      ))}
      <input value={reason} onChange={e => setReason(e.target.value)} maxLength={300} placeholder="Reason if rejecting (shown to the owner)"
        style={{ width:"100%", padding:"10px 12px", margin:"4px 0 10px", borderRadius:10, border:"1px solid rgba(255,255,255,0.12)", background:"rgba(255,255,255,0.06)", color:"#fff", fontSize:12, fontFamily:"'Nunito',sans-serif", boxSizing:"border-box" }} />
      {error && <p style={{ color:C.red, fontSize:12, fontWeight:700, marginBottom:8 }}>{error}</p>}
      <div style={{ display:"flex", gap:8 }}>
        <button disabled={!!busy} onClick={() => act("approve")} style={{ ...btn, background:`linear-gradient(135deg,${C.green},#00A887)`, color:"#fff", opacity: busy ? 0.6 : 1 }}>
          <CheckCircle size={15} /> {busy === "approve" ? "Approving…" : "Approve changes"}
        </button>
        <button disabled={!!busy} onClick={() => act("reject")} style={{ ...btn, background:C.red+"22", color:C.red, border:`1.5px solid ${C.red}33`, opacity: busy ? 0.6 : 1 }}>
          <XCircle size={15} /> {busy === "reject" ? "Rejecting…" : "Reject"}
        </button>
      </div>
    </div>
  );
}
