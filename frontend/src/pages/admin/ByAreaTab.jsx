import { Map, MapPin } from "lucide-react";
import { C, getCat } from "../../constants";
import { StarRating } from "../../components/UI";

export default function ByAreaTab({
  setSelectedStoreId, storesByArea
}) {
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
        <h3 style={{ fontSize:16, fontWeight:900, color:"#fff" }}>Stores by Area</h3>
        <span style={{ fontSize:12, color:"rgba(255,255,255,0.3)" }}>{Object.keys(storesByArea).length} areas</span>
      </div>
      {Object.keys(storesByArea).length===0 ? (
        <div style={{ textAlign:"center", padding:"40px 0" }}>
          <div style={{ width:56, height:56, borderRadius:18, background:C.blue+"22", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 12px" }}>
            <Map size={24} color={C.blue} />
          </div>
          <p style={{ color:"rgba(255,255,255,0.4)", fontWeight:700 }}>No approved stores yet</p>
        </div>
      ) : Object.entries(storesByArea).map(([area, areaStores]) => (
        <div key={area} style={{ marginBottom:20 }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
            <div style={{ width:30, height:30, borderRadius:10, background:C.acc+"22", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <MapPin size={14} color={C.acc} />
            </div>
            <h4 style={{ fontSize:15, fontWeight:900, color:C.acc }}>{area}</h4>
            <div style={{ flex:1, height:1, background:"rgba(255,255,255,0.06)" }} />
            <span style={{ fontSize:11, background:C.acc+"22", color:C.acc, padding:"2px 10px", borderRadius:20, fontWeight:700 }}>{areaStores.length} stores</span>
          </div>
          {areaStores.map(s => {
            const cat = getCat(s.category);
            const CatIcon = cat.Icon;
            return (
              <div key={s._id} onClick={() => setSelectedStoreId(s._id)} style={{ background:"rgba(255,255,255,0.04)", borderRadius:14, padding:"12px 14px", marginBottom:8, display:"flex", gap:10, alignItems:"center", border:"1px solid rgba(255,255,255,0.06)", cursor:"pointer" }}>
                <div style={{ width:38, height:38, borderRadius:11, background:cat.color+"22", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  <CatIcon size={18} color={cat.color} strokeWidth={1.8} />
                </div>
                <div style={{ flex:1 }}>
                  <p style={{ fontSize:13, fontWeight:800, color:"#fff" }}>{s.name}</p>
                  <p style={{ fontSize:11, color:"rgba(255,255,255,0.35)", marginTop:2 }}>{cat.name}</p>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:4 }}>
                  <StarRating rating={s.rating} size={11} emptyColor="rgba(255,255,255,0.15)" />
                  <span style={{ fontSize:11, color:"rgba(255,255,255,0.3)", marginLeft:4 }}>{s.rating}</span>
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
