import { Circle, MapPin, User } from "lucide-react";
import { C, getCat } from "../../constants";
import { storeStatus } from "./adminShared";

export default function StoresTab({
  allStores, approved, setSelectedStoreId, setStoresFilter, storesFilter
}) {
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
        <h3 style={{ fontSize:16, fontWeight:900, color:"#fff" }}>All Stores</h3>
        <span style={{ fontSize:12, color:"rgba(255,255,255,0.3)" }}>{(storesFilter==="approved"?approved:allStores).length} {storesFilter==="approved"?"approved":"total"}</span>
      </div>
      <div style={{ display:"flex", gap:8, marginBottom:14 }}>
        <button onClick={() => setStoresFilter("all")} style={{ padding:"7px 16px", borderRadius:20, border:"none", cursor:"pointer", background:storesFilter==="all"?C.pri:"rgba(255,255,255,0.06)", color:storesFilter==="all"?"#fff":"rgba(255,255,255,0.5)", fontSize:12, fontWeight:800, fontFamily:"'Nunito',sans-serif" }}>All ({allStores.length})</button>
        <button onClick={() => setStoresFilter("approved")} style={{ padding:"7px 16px", borderRadius:20, border:"none", cursor:"pointer", background:storesFilter==="approved"?C.pri:"rgba(255,255,255,0.06)", color:storesFilter==="approved"?"#fff":"rgba(255,255,255,0.5)", fontSize:12, fontWeight:800, fontFamily:"'Nunito',sans-serif" }}>Approved ({approved.length})</button>
      </div>
      {(storesFilter==="approved"?approved:allStores).map(s => {
        const cat = getCat(s.category);
        const CatIcon = cat.Icon;
        return (
          <div key={s._id} onClick={() => setSelectedStoreId(s._id)} style={{ background:"rgba(255,255,255,0.05)", borderRadius:18, padding:14, marginBottom:12, border:"1px solid rgba(255,255,255,0.07)", display:"flex", gap:12, alignItems:"center", cursor:"pointer" }}>
            <div style={{ width:46, height:46, borderRadius:14, background:cat.color+"22", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
              <CatIcon size={22} color={cat.color} strokeWidth={1.8} />
            </div>
            <div style={{ flex:1 }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                <p style={{ fontSize:14, fontWeight:900, color:"#fff" }}>{s.name}</p>
                <div style={{ display:"flex", alignItems:"center", gap:5, background:storeStatus(s).color+"22", padding:"3px 10px", borderRadius:20 }}>
                  <Circle size={6} color={storeStatus(s).color} fill={storeStatus(s).color} />
                  <span style={{ fontSize:10, color:storeStatus(s).color, fontWeight:700 }}>{storeStatus(s).label}</span>
                </div>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:5, marginTop:3 }}>
                <User size={11} color="rgba(255,255,255,0.3)" />
                <span style={{ fontSize:11, color:"rgba(255,255,255,0.3)" }}>{s.owner?.name}</span>
                <span style={{ color:"rgba(255,255,255,0.15)" }}>·</span>
                <MapPin size={11} color="rgba(255,255,255,0.3)" />
                <span style={{ fontSize:11, color:"rgba(255,255,255,0.3)" }}>{s.area&&`${s.area}, `}{s.city}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
