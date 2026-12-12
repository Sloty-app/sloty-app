import { AlertCircle, ArrowLeft, Bell, CheckCircle, ChevronDown, ChevronRight, ClipboardList, Gift, Heart, HelpCircle, LogOut, MapPin, Phone, Settings, Wallet } from "lucide-react";
import { Suspense } from "react";
import { BottomNav, Loader } from "../../components/UI";
import { C } from "../../constants";
import { ReferralScreen } from "./customerShared";
import { enablePushNotifications } from "../../utils/push";

export default function ProfileScreen({
  BOTTOM_TABS, activeQueuePill, fetchMyTickets, logout, myBookings, onNavChange,
  referralEnabled, setScreen, setShowLocPicker, setShowReferral, setShowSettings, setTab,
  showReferral, showToast, tab, user, userArea, userCity, walletBalance
}) {
  return (
    <div key="profile" className="screen-enter desk-narrow" style={{ minHeight:"100vh", background:C.bg, fontFamily:"'Nunito',sans-serif", paddingBottom:80 }}>
      <div style={{ background:`linear-gradient(135deg,${C.pri},#E0406A)`, padding:"44px 20px 32px", borderBottomLeftRadius:32, borderBottomRightRadius:32 }}>
        <div style={{ display:"flex", gap:16, alignItems:"center" }}>
          <div style={{ width:64, height:64, borderRadius:"50%", background:"rgba(255,255,255,0.25)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:28, color:"#fff", fontWeight:900 }}>{user.name?.charAt(0)}</div>
          <div>
            <h2 style={{ fontSize:20, fontWeight:900, color:"#fff" }}>{user.name}</h2>
            <p style={{ fontSize:12, color:"rgba(255,255,255,0.7)" }}>{user.email}</p>
            <div style={{ display:"flex", alignItems:"center", gap:5, marginTop:2 }}>
              <Phone size={12} color="rgba(255,255,255,0.7)" />
              <p style={{ fontSize:12, color:"rgba(255,255,255,0.7)" }}>{user.phone}</p>
            </div>
            <button onClick={() => setShowLocPicker(true)} style={{ fontSize:12, color:"rgba(255,255,255,0.9)", background:"rgba(255,255,255,0.15)", border:"none", borderRadius:20, padding:"3px 12px", cursor:"pointer", marginTop:6, fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", gap:5 }}>
              <MapPin size={11} color="rgba(255,255,255,0.9)" />
              {userArea&&`${userArea}, `}{userCity||"Set Location"}
              <ChevronDown size={11} color="rgba(255,255,255,0.7)" />
            </button>
          </div>
        </div>
      </div>
      <div style={{ padding:16 }}>
        {/* No-show restriction warning — shown prominently if active */}
        {user.bookingRestrictedUntil && new Date() < new Date(user.bookingRestrictedUntil) && (
          <div style={{ background:C.red+"12", border:`1.5px solid ${C.red}33`, borderRadius:16, padding:"14px 16px", marginBottom:16, display:"flex", gap:10, alignItems:"flex-start" }}>
            <AlertCircle size={18} color={C.red} style={{ flexShrink:0, marginTop:1 }} />
            <div>
              <p style={{ fontSize:13, fontWeight:900, color:C.red, marginBottom:2 }}>Booking access restricted</p>
              <p style={{ fontSize:11, color:C.muted }}>Due to {user.noShowCount} no-shows, booking is restricted until {new Date(user.bookingRestrictedUntil).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}. Always cancel in advance if you can't make it.</p>
            </div>
          </div>
        )}
        {/* No-show warning — show if approaching threshold but not yet restricted */}
        {user.noShowCount >= 3 && !user.bookingRestrictedUntil && (
          <div style={{ background:C.acc+"18", border:`1.5px solid ${C.acc}44`, borderRadius:16, padding:"12px 16px", marginBottom:16, display:"flex", gap:10, alignItems:"center" }}>
            <AlertCircle size={16} color={C.acc} />
            <p style={{ fontSize:12, fontWeight:700, color:"#92610A" }}>⚠️ {user.noShowCount} no-shows recorded. At 5, booking will be restricted for 7 days.</p>
          </div>
        )}
        <div style={{ display:"flex", gap:10, marginBottom:20 }}>
          {[
            [ClipboardList, myBookings.length,                                                                        "Bookings",   C.blue],
            [CheckCircle,   myBookings.filter(b=>b.status==="completed").length,                                      "Completed",  C.green],
            [Wallet,        walletBalance,                                                                            "Wallet",     C.pri],
          ].map(([Icon,v,l,col]) => (
            <div key={l} style={{ flex:1, background:C.card, borderRadius:16, padding:"14px 8px", textAlign:"center", boxShadow:"0 2px 10px rgba(0,0,0,0.05)" }}>
              <div style={{ display:"flex", justifyContent:"center", marginBottom:4 }}><Icon size={20} color={col} /></div>
              <div style={{ fontSize:17, fontWeight:900, color:C.text }}>{l==="Wallet"?`₹${v}`:v}</div>
              <div style={{ fontSize:10, color:C.muted }}>{l}</div>
            </div>
          ))}
        </div>
        {[
          [ClipboardList, "My Bookings",     "bookings", null],
          [Heart,         "My Favorites",    null,       () => setScreen("favorites")],
          [Gift,          "Refer & Earn 🎁", null,       () => setShowReferral(true)],
          [Bell,          "Enable Notifications", null,  async () => { const r = await enablePushNotifications(); showToast(r.message, r.success?"success":"error"); }],
          [MapPin,        "Change Location", null,       () => setShowLocPicker(true)],
          [Settings,      "Settings",        null,       () => setShowSettings(true)],
          [HelpCircle,    "Help & Support",  null,       () => { fetchMyTickets(); setScreen("help"); }],
        ].filter(([,label]) => referralEnabled || label !== "Refer & Earn 🎁").map(([Icon, label, navTab, action]) => (
          <div key={label} onClick={() => navTab?setTab(navTab):action&&action()} style={{ background:C.card, borderRadius:16, padding:"14px 16px", marginBottom:10, display:"flex", justifyContent:"space-between", alignItems:"center", cursor:"pointer", boxShadow:"0 2px 8px rgba(0,0,0,0.04)" }}>
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              <div style={{ width:36, height:36, borderRadius:12, background:C.pri+"12", display:"flex", alignItems:"center", justifyContent:"center" }}>
                <Icon size={16} color={C.pri} />
              </div>
              <span style={{ fontSize:14, fontWeight:700, color:C.text }}>{label}</span>
            </div>
            <ChevronRight size={16} color={C.muted} />
          </div>
        ))}
        <div onClick={logout} style={{ background:"#FFF0F0", borderRadius:16, padding:"14px 16px", marginTop:8, display:"flex", justifyContent:"space-between", alignItems:"center", cursor:"pointer" }}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <div style={{ width:36, height:36, borderRadius:12, background:C.red+"20", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <LogOut size={16} color={C.red} />
            </div>
            <span style={{ fontSize:14, fontWeight:700, color:C.red }}>Logout</span>
          </div>
          <ChevronRight size={16} color={C.red} />
        </div>
      </div>
      <BottomNav tabs={BOTTOM_TABS} active={tab} onChange={onNavChange} activeBanner={activeQueuePill} />

      {/* Referral screen — rendered inside the Profile tab's own return
          block so it survives switching between Home/Explore/Bookings/
          Profile tabs (each of those is a separate conditional return,
          so state defined only inside one screen resets if placed in
          the wrong one — this placement was the actual fix that made
          it durable, same lesson learned from the chat feature). */}
      {showReferral && (
        <div style={{ position:"fixed", inset:0, zIndex:100, display:"flex", justifyContent:"center" }}>
          <div style={{ width:"100%", maxWidth:"var(--app-width)", background:C.bg, overflowY:"auto", fontFamily:"'Nunito',sans-serif" }}>
            <div style={{ background:`linear-gradient(100deg,${C.pri},#DB2777)`, padding:"52px 20px 24px" }}>
              <button onClick={() => setShowReferral(false)} style={{ background:"rgba(255,255,255,0.2)", border:"none", borderRadius:12, width:36, height:36, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", marginBottom:12 }}>
                <ArrowLeft size={18} color="#fff" />
              </button>
              <h1 style={{ fontSize:22, fontWeight:900, color:"#fff" }}>Refer & Earn</h1>
              <p style={{ fontSize:13, color:"rgba(255,255,255,0.75)", marginTop:4 }}>Invite friends, earn ₹50 each</p>
            </div>
            <div style={{ padding:"16px" }}>
              <Suspense fallback={<Loader text="Loading..." />}><ReferralScreen /></Suspense>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
