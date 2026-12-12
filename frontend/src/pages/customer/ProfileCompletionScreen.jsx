import { Mail, MapPin, Phone } from "lucide-react";
import { C } from "../../constants";
import { LocationDetector } from "../../components/UI";

export default function ProfileCompletionScreen({
  hasPlaceholderEmail, profileErr, profileForm, profileSaving, saveProfileCompletion,
  setProfileForm
}) {
  return (
    <div style={{ minHeight:"100vh", background:C.bg, fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
      <div style={{ background:C.card, borderRadius:"28px 28px 0 0", padding:"28px 24px 40px", width:"100%", maxWidth:"var(--app-width)" }}>
        <div style={{ width:40, height:4, borderRadius:4, background:"#E0E4EF", margin:"0 auto 20px" }} />
        <h2 style={{ fontSize:20, fontWeight:900, color:C.text, marginBottom:6 }}>Complete your profile</h2>
        <p style={{ fontSize:13, color:C.muted, marginBottom:24 }}>We need a few details to show stores near you and confirm bookings.</p>

        <p style={{ fontSize:12, fontWeight:800, color:C.text, marginBottom:6 }}>PHONE NUMBER</p>
        <div style={{ display:"flex", alignItems:"center", gap:10, border:"2px solid #E8ECF5", borderRadius:12, padding:"12px 14px", marginBottom:16 }}>
          <Phone size={16} color={C.pri} />
          <input value={profileForm.phone} onChange={e => setProfileForm(p => ({ ...p, phone: e.target.value.replace(/\D/g,"").slice(0,10) }))} placeholder="10-digit mobile number" maxLength={10} style={{ flex:1, border:"none", outline:"none", fontSize:14, fontFamily:"'Nunito',sans-serif", color:C.text }} />
        </div>

        {hasPlaceholderEmail && (
          <>
            <p style={{ fontSize:12, fontWeight:800, color:C.text, marginBottom:6 }}>EMAIL ADDRESS</p>
            <div style={{ display:"flex", alignItems:"center", gap:10, border:"2px solid #E8ECF5", borderRadius:12, padding:"12px 14px", marginBottom:16 }}>
              <Mail size={16} color={C.pri} />
              <input value={profileForm.email} onChange={e => setProfileForm(p => ({ ...p, email: e.target.value }))} placeholder="your.email@example.com" type="email" style={{ flex:1, border:"none", outline:"none", fontSize:14, fontFamily:"'Nunito',sans-serif", color:C.text }} />
            </div>
            <p style={{ fontSize:11, color:C.acc, fontWeight:700, marginTop:-8, marginBottom:16, display:"flex", alignItems:"center", gap:5 }}>
              We'll use this for booking confirmations and receipts.
            </p>
          </>
        )}

        <p style={{ fontSize:12, fontWeight:800, color:C.text, marginBottom:6 }}>LOCATION</p>
        <LocationDetector onDetected={loc => setProfileForm(p => ({ ...p, city: loc.city || p.city, area: loc.area || p.area }))} />
        <p style={{ fontSize:11, color:C.muted, marginTop:6, marginBottom:16 }}>Or enter manually below</p>

        <p style={{ fontSize:12, fontWeight:800, color:C.text, marginBottom:6 }}>CITY</p>
        <div style={{ display:"flex", alignItems:"center", gap:10, border:"2px solid #E8ECF5", borderRadius:12, padding:"12px 14px", marginBottom:16 }}>
          <MapPin size={16} color={C.pri} />
          <input value={profileForm.city} onChange={e => setProfileForm(p => ({ ...p, city: e.target.value }))} placeholder="Your city" style={{ flex:1, border:"none", outline:"none", fontSize:14, fontFamily:"'Nunito',sans-serif", color:C.text }} />
        </div>

        <p style={{ fontSize:12, fontWeight:800, color:C.text, marginBottom:6 }}>AREA / LOCALITY <span style={{ color:C.muted, fontWeight:600 }}>(optional)</span></p>
        <div style={{ display:"flex", alignItems:"center", gap:10, border:"2px solid #E8ECF5", borderRadius:12, padding:"12px 14px", marginBottom:20 }}>
          <MapPin size={16} color={C.muted} />
          <input value={profileForm.area} onChange={e => setProfileForm(p => ({ ...p, area: e.target.value }))} placeholder="e.g. Kukatpally, Banjara Hills" style={{ flex:1, border:"none", outline:"none", fontSize:14, fontFamily:"'Nunito',sans-serif", color:C.text }} />
        </div>

        {profileErr && <p style={{ color:C.red, fontSize:12, fontWeight:700, marginBottom:12 }}>{profileErr}</p>}

        <button onClick={saveProfileCompletion} disabled={profileSaving} style={{ width:"100%", padding:"15px", background:profileSaving?"#E0E4EF":`linear-gradient(100deg,${C.pri},#DB2777)`, color:profileSaving?"#AAB":"#fff", border:"none", borderRadius:14, fontSize:15, fontWeight:800, cursor:profileSaving?"not-allowed":"pointer", fontFamily:"'Nunito',sans-serif" }}>
          {profileSaving ? "Saving..." : "Save & Continue →"}
        </button>
      </div>
    </div>
  );
}
