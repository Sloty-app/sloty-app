import { CheckCircle, Image as ImageIcon, MapPin, User, XCircle } from "lucide-react";
import { C, getCat } from "../../constants";
import { StoreChangesCard } from "./adminShared";

export default function ApprovalsTab({
  approve, changeRequests, fetchData, pending, reject, setPhotoViewer, toReview
}) {
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
        <h3 style={{ fontSize:16, fontWeight:900, color:"#fff" }}>Pending Approvals</h3>
        <span style={{ fontSize:12, color:"rgba(255,255,255,0.3)" }}>{toReview} waiting</span>
      </div>

      {changeRequests.length > 0 && (
        <div style={{ marginBottom:18 }}>
          <p style={{ fontSize:12, fontWeight:900, color:C.acc, letterSpacing:1, marginBottom:10 }}>STORE CHANGES TO REVIEW ({changeRequests.length})</p>
          <p style={{ fontSize:11, color:"rgba(255,255,255,0.4)", marginBottom:12 }}>These stores are live. Customers keep seeing the current details until you approve.</p>
          {changeRequests.map(s => <StoreChangesCard key={s._id + s.pendingChanges.submittedAt} store={s} onDone={fetchData} />)}
          {pending.length > 0 && <p style={{ fontSize:12, fontWeight:900, color:"rgba(255,255,255,0.5)", letterSpacing:1, margin:"18px 0 10px" }}>NEW STORES ({pending.length})</p>}
        </div>
      )}

      {pending.length===0 && changeRequests.length > 0 ? null : pending.length===0 ? (
        <div style={{ textAlign:"center", padding:"60px 20px" }}>
          <div style={{ width:64, height:64, borderRadius:22, background:C.green+"22", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px" }}>
            <CheckCircle size={28} color={C.green} />
          </div>
          <p style={{ color:"rgba(255,255,255,0.4)", fontWeight:700 }}>All caught up!</p>
        </div>
      ) : pending.map(s => {
        const cat = getCat(s.category);
        const CatIcon = cat.Icon;
        return (
          <div key={s._id} style={{ background:"rgba(255,255,255,0.05)", borderRadius:20, padding:16, marginBottom:14, border:"1px solid rgba(255,255,255,0.08)" }}>
            {/* Store header */}
            <div style={{ display:"flex", gap:12, marginBottom:12 }}>
              <div style={{ width:52, height:52, borderRadius:16, background:cat.color+"22", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                <CatIcon size={24} color={cat.color} strokeWidth={1.6} />
              </div>
              <div style={{ flex:1 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                  <h4 style={{ fontSize:16, fontWeight:900, color:"#fff" }}>{s.name}</h4>
                  <span style={{ fontSize:10, background:cat.color+"33", color:cat.color, padding:"3px 10px", borderRadius:20, fontWeight:800 }}>{cat.name}</span>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:5, marginTop:4 }}>
                  <User size={11} color="rgba(255,255,255,0.4)" />
                  <span style={{ fontSize:11, color:"rgba(255,255,255,0.4)" }}>{s.owner?.name}</span>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:5, marginTop:2 }}>
                  <MapPin size={11} color="rgba(255,255,255,0.4)" />
                  <span style={{ fontSize:11, color:"rgba(255,255,255,0.4)" }}>{s.area&&`${s.area}, `}{s.city}</span>
                </div>
              </div>
            </div>

            {/* Details */}
            <div style={{ background:"rgba(255,255,255,0.03)", borderRadius:12, padding:"10px 14px", marginBottom:12 }}>
              <div style={{ display:"flex", gap:16 }}>
                <div>
                  <p style={{ fontSize:10, color:"rgba(255,255,255,0.3)", marginBottom:2 }}>PHONE</p>
                  <p style={{ fontSize:12, color:"rgba(255,255,255,0.6)", fontWeight:700 }}>{s.phone}</p>
                </div>
                <div>
                  <p style={{ fontSize:10, color:"rgba(255,255,255,0.3)", marginBottom:2 }}>APPLIED</p>
                  <p style={{ fontSize:12, color:"rgba(255,255,255,0.6)", fontWeight:700 }}>{new Date(s.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}</p>
                </div>
                <div>
                  <p style={{ fontSize:10, color:"rgba(255,255,255,0.3)", marginBottom:2 }}>SERVICES</p>
                  <p style={{ fontSize:12, color:"rgba(255,255,255,0.6)", fontWeight:700 }}>{s.services?.length||0}</p>
                </div>
              </div>
            </div>

            {/* Service chips */}
            <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:12 }}>
              {s.services?.map((svc,i) => (
                <span key={i} style={{ fontSize:11, background:"rgba(255,255,255,0.07)", color:"rgba(255,255,255,0.5)", padding:"3px 10px", borderRadius:20 }}>
                  {svc.name} · ₹{svc.price}
                </span>
              ))}
            </div>

            {/* Store photos — critical for admin to verify the store looks legitimate */}
            {s.photos?.length > 0 && (
              <div style={{ display:"flex", gap:8, overflowX:"auto", marginBottom:12, scrollbarWidth:"none" }}>
                {s.photos.map((p,i) => (
                  <div key={i} onClick={() => setPhotoViewer({ photos: s.photos, idx: i, storeName: s.name })} style={{ position:"relative", flexShrink:0, cursor:"pointer" }}>
                    <img src={p} alt="" loading="lazy" style={{ width:76, height:76, borderRadius:12, objectFit:"cover", border:"1px solid rgba(255,255,255,0.1)" }} />
                    <div style={{ position:"absolute", inset:0, background:"rgba(0,0,0,0.15)", borderRadius:12, display:"flex", alignItems:"center", justifyContent:"center" }}>
                      <ImageIcon size={14} color="rgba(255,255,255,0.85)" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Actions */}
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={() => approve(s._id)} style={{ flex:1, padding:12, background:`linear-gradient(135deg,${C.green},#00A887)`, color:"#fff", border:"none", borderRadius:12, fontWeight:800, cursor:"pointer", fontSize:13, fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", justifyContent:"center", gap:7 }}>
                <CheckCircle size={15} /> Approve
              </button>
              <button onClick={() => reject(s._id)} style={{ flex:1, padding:12, background:C.red+"22", color:C.red, border:`1.5px solid ${C.red}33`, borderRadius:12, fontWeight:800, cursor:"pointer", fontSize:13, fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", justifyContent:"center", gap:7 }}>
                <XCircle size={15} /> Reject
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
