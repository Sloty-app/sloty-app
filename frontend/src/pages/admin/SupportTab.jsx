import { CheckCircle, FileText, User } from "lucide-react";
import { C } from "../../constants";
import { Loader } from "../../components/UI";

export default function SupportTab({
  setTicketFilter, ticketFilter, tickets, ticketsLoading, updateTicket
}) {
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
        <h3 style={{ fontSize:16, fontWeight:900, color:"#fff" }}>Support Tickets</h3>
        <span style={{ fontSize:12, color:"rgba(255,255,255,0.3)" }}>{tickets.length} {ticketFilter==="all"?"total":ticketFilter.replace("_"," ")}</span>
      </div>

      <div style={{ display:"flex", gap:8, marginBottom:16, overflowX:"auto" }}>
        {["open","in_progress","resolved","all"].map(s => (
          <button key={s} onClick={() => setTicketFilter(s)} style={{ flexShrink:0, padding:"7px 14px", borderRadius:20, border:"none", cursor:"pointer", background:ticketFilter===s?C.pri:"rgba(255,255,255,0.06)", color:ticketFilter===s?"#fff":"rgba(255,255,255,0.4)", fontSize:12, fontWeight:800, fontFamily:"'Nunito',sans-serif" }}>
            {s==="all"?"All":s.replace("_"," ")}
          </button>
        ))}
      </div>

      {ticketsLoading ? <Loader text="Loading tickets..." /> : tickets.length===0 ? (
        <div style={{ textAlign:"center", padding:"60px 20px" }}>
          <div style={{ width:64, height:64, borderRadius:22, background:C.green+"22", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px" }}>
            <CheckCircle size={28} color={C.green} />
          </div>
          <p style={{ color:"rgba(255,255,255,0.4)", fontWeight:700 }}>No {ticketFilter!=="all"?ticketFilter.replace("_"," "):""} tickets</p>
        </div>
      ) : tickets.map(t => (
        <div key={t._id} style={{ background:"rgba(255,255,255,0.05)", borderRadius:18, padding:16, marginBottom:12, border:"1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
            <div style={{ flex:1 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
                <FileText size={13} color={C.pri} />
                <p style={{ fontSize:14, fontWeight:900, color:"#fff" }}>{t.subject}</p>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                <User size={11} color="rgba(255,255,255,0.4)" />
                <span style={{ fontSize:11, color:"rgba(255,255,255,0.4)" }}>{t.userName} ({t.userRole}) · {t.userPhone}</span>
              </div>
            </div>
            <span style={{ fontSize:10, background:C.pri+"22", color:C.pri, padding:"3px 9px", borderRadius:20, fontWeight:700, flexShrink:0 }}>{t.category.replace("_"," ")}</span>
          </div>
          <p style={{ fontSize:12, color:"rgba(255,255,255,0.6)", marginBottom:12, lineHeight:1.5 }}>{t.message}</p>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <span style={{ fontSize:10, color:"rgba(255,255,255,0.3)" }}>{new Date(t.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span>
            <div style={{ display:"flex", gap:6 }}>
              {t.status!=="in_progress" && t.status!=="resolved" && (
                <button onClick={() => updateTicket(t._id,"in_progress")} style={{ padding:"6px 12px", background:C.acc+"22", color:C.acc, border:"none", borderRadius:8, fontSize:11, fontWeight:800, cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}>In Progress</button>
              )}
              {t.status!=="resolved" && (
                <button onClick={() => updateTicket(t._id,"resolved")} style={{ padding:"6px 12px", background:C.green+"22", color:C.green, border:"none", borderRadius:8, fontSize:11, fontWeight:800, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", gap:5 }}><CheckCircle size={11} /> Resolve</button>
              )}
              {t.status==="resolved" && (
                <span style={{ fontSize:11, color:C.green, fontWeight:700, display:"flex", alignItems:"center", gap:4 }}><CheckCircle size={12} /> Resolved</span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
