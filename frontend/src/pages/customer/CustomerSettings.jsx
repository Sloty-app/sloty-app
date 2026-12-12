import { AlertCircle, CheckCircle, ChevronRight, Edit2, Info, Link2, MapPinned, Trash2 } from "lucide-react";
import { useState } from "react";
import { Btn, Card, Input } from "../../components/UI";
import { C } from "../../constants";
import { api } from "../../api";

export default function CustomerSettings({ user, onLogout, onOpenLegal }) {
  const [form,      setForm]      = useState({ name:user.name||"", phone:user.phone||"", email:user.email||"" });
  const [loading,   setLoading]   = useState(false);
  // Kept independent so future settings sections don't share ambiguous
  // success/error feedback with each other.
  const [profileMsg, setProfileMsg] = useState({ success:"", error:"" });
  // Starts locked — fields are visible but non-interactive until "Edit"
  // is tapped, preventing accidental changes. Locks back automatically
  // after a successful save.
  const [editingProfile,  setEditingProfile]  = useState(false);
  const set   = (k,v) => setForm(f=>({...f,[k]:v}));

  const saveProfile = async () => {
    setProfileMsg({ success:"", error:"" }); setLoading(true);
    try {
      await api("PUT", "/auth/update-profile", { name:form.name, phone:form.phone, email:form.email });
      setProfileMsg({ success:"Profile updated!", error:"" });
      setEditingProfile(false);
      setTimeout(() => setProfileMsg(m => ({ ...m, success:"" })), 2200);
    }
    catch(e) { setProfileMsg({ success:"", error:e.message }); }
    finally { setLoading(false); }
  };

  // ── Notification preferences ──────────────────────────────────────
  const [notifPrefs, setNotifPrefs] = useState({
    bookingReminders: user.notifPrefs?.bookingReminders ?? true,
    offers:            user.notifPrefs?.offers ?? true,
    chat:              user.notifPrefs?.chat ?? true,
  });
  const [notifStatus, setNotifStatus] = useState({ success:"", error:"" });
  const [notifSaving, setNotifSaving] = useState(false);

  const saveNotifPrefs = async (updated) => {
    setNotifPrefs(updated);
    setNotifSaving(true); setNotifStatus({ success:"", error:"" });
    try {
      await api("PUT", "/auth/update-profile", { notifPrefs: updated });
      setNotifStatus({ success:"Saved", error:"" });
      setTimeout(() => setNotifStatus(s => ({ ...s, success:"" })), 1800);
    } catch(e) { setNotifStatus({ success:"", error:e.message }); }
    finally { setNotifSaving(false); }
  };

  // ── Saved addresses (Home / Work / Other) ─────────────────────────
  const [addresses,    setAddresses]    = useState(user.savedAddresses || []);
  const [newAddrLabel, setNewAddrLabel] = useState("Home");
  const [newAddrText,  setNewAddrText]  = useState("");
  const [addrStatus,   setAddrStatus]   = useState({ success:"", error:"" });
  const [addrSaving,   setAddrSaving]   = useState(false);

  const saveAddresses = async (updated) => {
    setAddrSaving(true); setAddrStatus({ success:"", error:"" });
    try {
      await api("PUT", "/auth/update-profile", { savedAddresses: updated });
      setAddresses(updated);
      setAddrStatus({ success:"Saved", error:"" });
      setTimeout(() => setAddrStatus(s => ({ ...s, success:"" })), 1800);
    } catch(e) { setAddrStatus({ success:"", error:e.message }); }
    finally { setAddrSaving(false); }
  };

  const addAddress = () => {
    if (!newAddrText.trim()) return;
    if (addresses.length >= 10) { setAddrStatus({ success:"", error:"You can save up to 10 addresses. Remove one to add another." }); return; }
    const updated = [...addresses, { label: newAddrLabel, address: newAddrText.trim() }];
    setNewAddrText("");
    saveAddresses(updated);
  };

  const removeAddress = (idx) => {
    const updated = addresses.filter((_, i) => i !== idx);
    saveAddresses(updated);
  };

  // ── Delete account ─────────────────────────────────────────────────
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting,  setDeleting]  = useState(false);
  const [deleteErr, setDeleteErr] = useState("");

  const deleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== "DELETE") {
      setDeleteErr('Please type "DELETE" to confirm');
      return;
    }
    setDeleting(true); setDeleteErr("");
    try {
      await api("DELETE", "/auth/delete-account", {});
      onLogout?.();
    } catch(e) {
      setDeleteErr(e.message);
      setDeleting(false);
    }
  };

  return (
    <div>
      <Card>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
          <h3 style={{ fontSize:15, fontWeight:900, color:C.text }}>Personal Info</h3>
          <button onClick={() => setEditingProfile(v=>!v)} style={{ background:editingProfile?C.green+"15":C.pri+"15", color:editingProfile?C.green:C.pri, border:"none", borderRadius:8, padding:"5px 12px", fontSize:11, fontWeight:800, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", gap:4 }}>
            <Edit2 size={12} /> {editingProfile ? "Editing" : "Edit"}
          </button>
        </div>
        <div style={{ opacity: editingProfile ? 1 : 0.6, transition:"opacity 0.15s" }}>
          <Input label="Full Name" value={form.name} onChange={e=>set("name",e.target.value)} placeholder="Your full name" disabled={!editingProfile} />
          <Input label="Email" type="email" value={form.email} onChange={e=>set("email",e.target.value)} placeholder="your.email@example.com" disabled={!editingProfile} />
          {/^\d{10}@sloty\.com$/.test(user.email||"") && (
            <p style={{ fontSize:11, color:C.acc, fontWeight:700, marginTop:-8, marginBottom:12, display:"flex", alignItems:"center", gap:5 }}>
              <AlertCircle size={12} /> This is a placeholder email from phone sign-up — add your real email so you don't miss booking confirmations.
            </p>
          )}
          <Input label="Phone" value={form.phone} onChange={e=>set("phone",e.target.value.replace(/\D/g,"").slice(0,10))} placeholder="10-digit mobile number" disabled={!editingProfile} />
        </div>
        {profileMsg.success && <p style={{ color:C.green, fontSize:12, fontWeight:700, marginBottom:10, display:"flex", alignItems:"center", gap:5 }}><CheckCircle size={13} /> {profileMsg.success}</p>}
        {profileMsg.error   && <p style={{ color:C.red,   fontSize:12, fontWeight:700, marginBottom:10 }}>{profileMsg.error}</p>}
        <Btn onClick={saveProfile} disabled={loading || !editingProfile}>{loading?"Saving...":"Save Changes"}</Btn>
      </Card>

      {/* ── Notification Preferences ── */}
      <Card>
        <h3 style={{ fontSize:15, fontWeight:900, color:C.text, marginBottom:14 }}>Notification Preferences</h3>
        {[
          { key:"bookingReminders", label:"Booking Reminders", sub:"Time-to-leave alerts before your slot" },
          { key:"offers",           label:"Offers & Promotions", sub:"New deals from stores you follow" },
          { key:"chat",             label:"Chat Messages",       sub:"Replies from store owners" },
        ].map(({ key, label, sub }) => (
          <div key={key} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 0", borderBottom:"1px solid #F0F2F8" }}>
            <div>
              <p style={{ fontSize:13, fontWeight:800, color:C.text }}>{label}</p>
              <p style={{ fontSize:11, color:C.muted }}>{sub}</p>
            </div>
            <button
              onClick={() => saveNotifPrefs({ ...notifPrefs, [key]: !notifPrefs[key] })}
              disabled={notifSaving}
              style={{ width:44, height:26, borderRadius:14, background:notifPrefs[key]?C.green:"#E0E4EF", border:"none", cursor:notifSaving?"not-allowed":"pointer", position:"relative", transition:"background 0.2s", flexShrink:0 }}
            >
              <div style={{ width:20, height:20, borderRadius:"50%", background:"#fff", position:"absolute", top:3, left:notifPrefs[key]?21:3, transition:"left 0.2s", boxShadow:"0 1px 4px rgba(0,0,0,0.2)" }} />
            </button>
          </div>
        ))}
        {notifStatus.error && <p style={{ color:C.red, fontSize:12, fontWeight:700, marginTop:10 }}>{notifStatus.error}</p>}
      </Card>

      {/* ── Saved Addresses ── */}
      <Card>
        <h3 style={{ fontSize:15, fontWeight:900, color:C.text, marginBottom:14 }}>Saved Addresses</h3>
        {addresses.length === 0 && (
          <p style={{ fontSize:12, color:C.muted, marginBottom:14 }}>No saved addresses yet — add Home or Work for faster booking.</p>
        )}
        {addresses.map((a, i) => (
          <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background:C.inputBg, borderRadius:12, padding:"10px 14px", marginBottom:8, border:"1.5px solid #E8ECF5" }}>
            <div style={{ display:"flex", alignItems:"center", gap:10, flex:1, minWidth:0 }}>
              <MapPinned size={15} color={C.pri} style={{ flexShrink:0 }} />
              <div style={{ minWidth:0 }}>
                <p style={{ fontSize:12, fontWeight:800, color:C.text }}>{a.label}</p>
                <p style={{ fontSize:11, color:C.muted, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{a.address}</p>
              </div>
            </div>
            <button onClick={() => removeAddress(i)} disabled={addrSaving} style={{ background:"none", border:"none", cursor:"pointer", flexShrink:0, padding:6 }}>
              <Trash2 size={14} color={C.red} />
            </button>
          </div>
        ))}
        <div style={{ display:"flex", gap:8, marginBottom:8 }}>
          {["Home","Work","Other"].map(l => (
            <button key={l} onClick={() => setNewAddrLabel(l)} style={{ padding:"6px 14px", borderRadius:20, border:`1.5px solid ${newAddrLabel===l?C.pri:"#E8ECF5"}`, background:newAddrLabel===l?C.pri+"12":"#fff", color:newAddrLabel===l?C.pri:C.muted, fontSize:11, fontWeight:800, cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}>
              {l}
            </button>
          ))}
        </div>
        <div style={{ display:"flex", gap:8 }}>
          <input value={newAddrText} onChange={e=>setNewAddrText(e.target.value)} maxLength={300} placeholder="Enter address" style={{ flex:1, padding:"11px 14px", border:"2px solid #E8ECF5", borderRadius:12, fontSize:13, fontFamily:"'Nunito',sans-serif", boxSizing:"border-box" }} />
          <button onClick={addAddress} disabled={addrSaving || !newAddrText.trim()} style={{ padding:"0 18px", background:C.pri, color:"#fff", border:"none", borderRadius:12, fontWeight:800, cursor:addrSaving?"not-allowed":"pointer", fontFamily:"'Nunito',sans-serif" }}>
            Add
          </button>
        </div>
        {addrStatus.error && <p style={{ color:C.red, fontSize:12, fontWeight:700, marginTop:10 }}>{addrStatus.error}</p>}
      </Card>

      {/* ── Linked Accounts ── */}
      <Card>
        <h3 style={{ fontSize:15, fontWeight:900, color:C.text, marginBottom:14 }}>Linked Accounts</h3>
        <div style={{ display:"flex", alignItems:"center", gap:12, padding:"8px 0" }}>
          <div style={{ width:36, height:36, borderRadius:10, background:C.inputBg, display:"flex", alignItems:"center", justifyContent:"center" }}>
            <Link2 size={16} color={C.muted} />
          </div>
          <div style={{ flex:1 }}>
            <p style={{ fontSize:13, fontWeight:800, color:C.text }}>Google</p>
            <p style={{ fontSize:11, color:C.muted }}>{user.googleId ? "Connected" : "Not connected"}</p>
          </div>
          {user.googleId && (
            <div style={{ background:C.green+"15", color:C.green, fontSize:10, fontWeight:800, padding:"4px 10px", borderRadius:20 }}>Linked</div>
          )}
        </div>
      </Card>

      {/* ── About & Legal ── */}
      <Card>
        <h3 style={{ fontSize:15, fontWeight:900, color:C.text, marginBottom:14 }}>About</h3>
        <div style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 0" }}>
          <Info size={15} color={C.muted} />
          <p style={{ fontSize:12, color:C.muted }}>Sloty v1.0.0</p>
        </div>
        <div onClick={() => onOpenLegal("terms")} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 0", borderTop:"1px solid #F0F2F8", cursor:"pointer" }}>
          <p style={{ fontSize:13, fontWeight:700, color:C.text }}>Terms of Service</p>
          <ChevronRight size={16} color={C.muted} />
        </div>
        <div onClick={() => onOpenLegal("privacy")} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 0", borderTop:"1px solid #F0F2F8", cursor:"pointer" }}>
          <p style={{ fontSize:13, fontWeight:700, color:C.text }}>Privacy Policy</p>
          <ChevronRight size={16} color={C.muted} />
        </div>
      </Card>

      {/* ── Delete Account ── */}
      <Card>
        <h3 style={{ fontSize:15, fontWeight:900, color:C.red, marginBottom:6 }}>Delete Account</h3>
        <p style={{ fontSize:12, color:C.muted, marginBottom:14 }}>This permanently deletes your account, bookings, and wallet balance. This can't be undone.</p>
        <button onClick={() => setShowDeleteConfirm(true)} style={{ width:"100%", padding:"12px", background:C.red+"12", color:C.red, border:`1.5px solid ${C.red}33`, borderRadius:12, fontWeight:800, cursor:"pointer", fontFamily:"'Nunito',sans-serif", fontSize:13, display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
          <Trash2 size={14} /> Delete My Account
        </button>
      </Card>

      {showDeleteConfirm && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", zIndex:400, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
          <div style={{ background:C.card, borderRadius:20, padding:22, width:"100%", maxWidth:340 }}>
            <h3 style={{ fontSize:16, fontWeight:900, color:C.red, marginBottom:8 }}>Delete your account?</h3>
            <p style={{ fontSize:12, color:C.muted, marginBottom:16, lineHeight:1.5 }}>
              This is permanent. Your bookings, wallet balance, referral history, and profile will all be erased. Type <strong>DELETE</strong> below to confirm.
            </p>
            <input value={deleteConfirmText} onChange={e=>setDeleteConfirmText(e.target.value)} placeholder="Type DELETE" style={{ width:"100%", padding:"12px 14px", border:"2px solid #E8ECF5", borderRadius:12, fontSize:14, fontFamily:"'Nunito',sans-serif", marginBottom:12, boxSizing:"border-box" }} />
            {deleteErr && <p style={{ color:C.red, fontSize:12, fontWeight:700, marginBottom:12 }}>{deleteErr}</p>}
            <div style={{ display:"flex", gap:10 }}>
              <button onClick={() => { setShowDeleteConfirm(false); setDeleteConfirmText(""); setDeleteErr(""); }} disabled={deleting} style={{ flex:1, padding:"12px", background:C.inputBg, border:"none", borderRadius:12, color:C.text, fontWeight:800, fontSize:13, cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}>
                Cancel
              </button>
              <button onClick={deleteAccount} disabled={deleting} style={{ flex:1, padding:"12px", background:C.red, border:"none", borderRadius:12, color:"#fff", fontWeight:800, fontSize:13, cursor:deleting?"not-allowed":"pointer", fontFamily:"'Nunito',sans-serif" }}>
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
