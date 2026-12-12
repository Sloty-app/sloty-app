import { AlertCircle, CheckCircle, Clock, Edit2, Image as ImageIcon, Plus, Save, Users, X } from "lucide-react";
import { lazy, useEffect, useRef, useState } from "react";
import { C } from "../../constants";
import { Card } from "../../components/UI";

// Lazy-loaded — each ships as its own chunk instead of bloating the
// single OwnerApp bundle every owner downloads on login regardless of
// which tabs they actually visit. OwnerAnalytics alone pulls in
// recharts, a genuinely large dependency that has no business being in
// the initial bundle for an owner who only ever checks the Queue tab.
export const OwnerOffers       = lazy(() => import("../../components/OwnerOffers"));

export const OwnerMessages     = lazy(() => import("../../components/OwnerMessages"));

export const OwnerAnalytics    = lazy(() => import("../../components/OwnerAnalytics"));

export const OwnerBlockedDates = lazy(() => import("../../components/OwnerBlockedDates"));

export const OwnerBreakTimes   = lazy(() => import("../../components/OwnerBreakTimes"));

/* ── Upload an image file directly to Cloudinary (unsigned upload preset).
   Returns the secure HTTPS URL of the uploaded image. Stores only the
   URL in MongoDB — never the raw image data — keeping document sizes tiny. ── */
export const CLOUDINARY_CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD || "";

export const CLOUDINARY_PRESET = import.meta.env.VITE_CLOUDINARY_PRESET || "";

export const uploadToCloudinary = async (file) => {
  if (!CLOUDINARY_CLOUD || !CLOUDINARY_PRESET) {
    throw new Error("Cloudinary not configured. Add VITE_CLOUDINARY_CLOUD and VITE_CLOUDINARY_PRESET to frontend/.env");
  }
  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", CLOUDINARY_PRESET);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new Error("Image upload failed. Please try again.");
  const data = await res.json();
  return data.secure_url; // HTTPS URL — this is what gets stored in MongoDB
};

/* ── Store details waiting for admin review ── */
export const REVIEWED_FIELDS = ["name", "category", "address", "city", "area", "pincode", "location"];

export const REVIEWED_LABELS = { name:"Name", category:"Category", address:"Address", city:"City", area:"Area", pincode:"Pincode", location:"Map location" };

export function StoreReviewNotice({ store }) {
  const waiting = REVIEWED_FIELDS.filter(f => store.pendingChanges?.[f] != null && (f !== "location" || store.pendingChanges.location.lat != null));
  if (waiting.length) {
    return (
      <div style={{ background:C.acc+"15", borderRadius:10, padding:"10px 14px", marginBottom:12, display:"flex", gap:8, alignItems:"flex-start" }}>
        <Clock size={14} color="#92610A" style={{ flexShrink:0, marginTop:1 }} />
        <div style={{ fontSize:11, color:"#92610A", lineHeight:1.45 }}>
          <p style={{ fontWeight:800 }}>Waiting for admin review</p>
          {waiting.map(f => (
            <p key={f}>{REVIEWED_LABELS[f]}: {f === "location" ? "new pin on the map" : String(store.pendingChanges[f])}</p>
          ))}
          <p style={{ marginTop:2 }}>Customers see your current details until it's approved.</p>
        </div>
      </div>
    );
  }
  if (store.changesRejectedReason) {
    return (
      <div style={{ background:C.red+"12", borderRadius:10, padding:"10px 14px", marginBottom:12, display:"flex", gap:8, alignItems:"flex-start" }}>
        <AlertCircle size={14} color={C.red} style={{ flexShrink:0, marginTop:1 }} />
        <p style={{ fontSize:11, color:C.red, fontWeight:700, lineHeight:1.45 }}>Your last changes weren't approved: {store.changesRejectedReason}</p>
      </div>
    );
  }
  return null;
}

/* ── Store photo grid + uploader ── */
export function PhotoUploader({ photos, onChange }) {
  const fileInputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const handleFiles = async (fileList) => {
    const remaining = 4 - photos.length;
    if (remaining <= 0) return;
    const files = Array.from(fileList).slice(0, remaining);
    setBusy(true);
    try {
      const urls = await Promise.all(files.map(f => uploadToCloudinary(f)));
      onChange([...photos, ...urls]);
    } catch (e) {
      alert(e.message || "Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const removePhoto = (idx) => onChange(photos.filter((_, i) => i !== idx));

  return (
    <Card>
      <SectionHeader icon={ImageIcon} title="Store Photos" />
      <p style={{ fontSize:11, color:C.muted, marginBottom:12 }}>Add up to 4 photos. The first one is used as your store's cover image.</p>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:10 }}>
        {photos.map((p, i) => (
          <div key={i} style={{ position:"relative", borderRadius:14, overflow:"hidden", aspectRatio:"1", background:C.inputBg }}>
            <img src={p} alt="" style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }} />
            {i === 0 && (
              <span style={{ position:"absolute", top:6, left:6, background:C.pri, color:"#fff", fontSize:9, fontWeight:800, padding:"2px 8px", borderRadius:10 }}>COVER</span>
            )}
            <button
              onClick={() => removePhoto(i)}
              style={{ position:"absolute", top:6, right:6, width:22, height:22, borderRadius:"50%", background:"rgba(0,0,0,0.6)", border:"none", color:"#fff", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}
            >
              <X size={12} />
            </button>
          </div>
        ))}
        {photos.length < 4 && (
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
            style={{ aspectRatio:"1", border:`2px dashed ${C.pri}44`, borderRadius:14, background:C.pri+"08", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:6, cursor:busy?"not-allowed":"pointer" }}
          >
            <Plus size={22} color={C.pri} />
            <span style={{ fontSize:11, fontWeight:700, color:C.pri }}>{busy?"Uploading...":"Add Photo"}</span>
          </button>
        )}
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display:"none" }}
        onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }}
      />
    </Card>
  );
}

/* ── Section header helper ── */
export const SectionHeader = ({ icon: Icon, title, color=C.pri }) => (
  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
    <div style={{ width:32, height:32, borderRadius:10, background:color+"18", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <Icon size={16} color={color} />
    </div>
    <h3 style={{ fontSize:14, fontWeight:900, color:C.text, margin:0 }}>{title}</h3>
  </div>
);

/* ── Stat Card ── */
// Correct English ordinal suffix — handles the 11th/12th/13th special
// case (not 11st/12nd/13rd), which a naive "last digit" check gets wrong.
export function ordinal(n) {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  const rem10 = n % 10;
  return `${n}${rem10===1?"st":rem10===2?"nd":rem10===3?"rd":"th"}`;
}

// Converts "9:00 AM" / "2:30 PM" style strings to minutes-since-midnight.
// Needed anywhere bookings/slots need real overlap math instead of
// alphabetical or exact-string comparison, since "2:00 PM" < "10:30 AM"
// as plain strings even though it's chronologically later.
export function slotTimeToMinutes(t) {
  const [time, period] = t.split(" ");
  let [h, m] = time.split(":").map(Number);
  if (period === "PM" && h !== 12) h += 12;
  if (period === "AM" && h === 12) h = 0;
  return h * 60 + m;
}

export const StatCard = ({ icon: Icon, value, label, color, onClick }) => (
  <div onClick={onClick} style={{ background:C.card, borderRadius:18, padding:16, boxShadow:"0 2px 12px rgba(0,0,0,0.06)", borderLeft:`4px solid ${color}`, flex:1, cursor:onClick?"pointer":"default" }}>
    <div style={{ width:36, height:36, borderRadius:12, background:color+"18", display:"flex", alignItems:"center", justifyContent:"center", marginBottom:10 }}>
      <Icon size={18} color={color} />
    </div>
    <div style={{ fontSize:22, fontWeight:900, color }}>{value}</div>
    <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>{label}</div>
  </div>
);

/* ── Independent per-section Save button, used at the bottom of every
   settings Card. Each section saves ONLY its own fields — editing
   Working Hours doesn't require touching Services first, and vice
   versa. `status` is { loading, success, error } for just this one
   section, kept separate from every other section's own status. ── */
export const SectionSaveButton = ({ status, onSave, disabled }) => (
  <div style={{ marginTop:14 }}>
    {status?.error   && <p style={{ color:C.red,   fontSize:12, fontWeight:700, marginBottom:8 }}>{status.error}</p>}
    {status?.success && <p style={{ color:C.green, fontSize:12, fontWeight:700, marginBottom:8, display:"flex", alignItems:"center", gap:5 }}><CheckCircle size={13} /> {status.success}</p>}
    <button onClick={onSave} disabled={status?.loading || disabled} style={{ width:"100%", padding:"12px", background:(status?.loading||disabled)?"#E0E4EF":C.pri, color:(status?.loading||disabled)?"#AAB":"#fff", border:"none", borderRadius:12, fontSize:13, fontWeight:800, cursor:(status?.loading||disabled)?"not-allowed":"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
      <Save size={14} /> {status?.loading?"Saving...":"Save Changes"}
    </button>
  </div>
);

/* ── "Edit" toggle placed in each settings section's header — fields
   inside that section stay visible but locked (dimmed, non-interactive)
   until tapped, preventing accidental changes. Each section locks/
   unlocks completely independently of every other one. ── */
export const SectionEditToggle = ({ isEditing, onToggle }) => (
  <button onClick={onToggle} style={{ background:isEditing?C.green+"15":C.pri+"15", color:isEditing?C.green:C.pri, border:"none", borderRadius:8, padding:"5px 12px", fontSize:11, fontWeight:800, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", gap:4, flexShrink:0 }}>
    <Edit2 size={12} /> {isEditing ? "Editing" : "Edit"}
  </button>
);

/* Wraps a section's fields — dims + disables pointer interaction while
   locked. Works regardless of what's inside (plain inputs, MapPicker,
   TimeInput12h, StaffManager's dynamic rows) without needing to modify
   any of those components individually. */
export const LockableSection = ({ isEditing, children }) => (
  <div style={{ opacity:isEditing?1:0.6, pointerEvents:isEditing?"auto":"none", transition:"opacity 0.15s" }}>
    {children}
  </div>
);

/* ── Row of team-member chips: picks who serves a customer (at OTP time,
   or to correct it afterwards). ── */
export function TeamPicker({ label, team, value, onPick, busy = {}, forBookingId }) {
  // Free people first, so the next arrival goes to whoever is available.
  const isBusy = (m) => busy[m._id] && busy[m._id]._id !== forBookingId;
  const ordered = [...team].sort((a, b) => (isBusy(a) ? 1 : 0) - (isBusy(b) ? 1 : 0));
  const pick = (m) => {
    const job = isBusy(m) && busy[m._id];
    if (job && !window.confirm(`${m.name} is still with token ${job.tokenNumber}${job.freeAt ? ` (free about ${job.freeAt})` : ""}. Assign anyway?`)) return;
    onPick(m._id);
  };
  return (
    <div style={{ marginBottom:10 }}>
      <p style={{ fontSize:11, fontWeight:800, color:C.muted, marginBottom:6 }}>{label}</p>
      <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
        {ordered.map(m => {
          const selected = String(value) === String(m._id);
          const job = isBusy(m) && busy[m._id];
          return (
            <button key={m._id} onClick={() => pick(m)} style={{ padding:"7px 12px", borderRadius:20, border:`1.5px solid ${selected ? C.pri : "#E8ECF5"}`, background:selected ? C.pri : C.card, color:selected ? "#fff" : C.text, fontWeight:800, fontSize:12, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", gap:6, opacity:job && !selected ? 0.7 : 1 }}>
              <span style={{ width:8, height:8, borderRadius:"50%", background:job ? C.acc : C.green, flexShrink:0 }} />
              {m.name}
              <span style={{ fontWeight:600, opacity:0.75 }}>{job ? `· busy with ${job.tokenNumber}` : "· free"}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ── "Team right now": who is free and who is with a customer, with
   a rough time each busy person will be free. ── */
export function TeamStatus({ team, busy }) {
  const free = team.filter(m => !busy[m._id]).length;
  return (
    <Card>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
        <p style={{ fontSize:13, fontWeight:900, color:C.text, display:"flex", alignItems:"center", gap:6 }}><Users size={15} color={C.pri} /> Team right now</p>
        <span style={{ fontSize:11, fontWeight:800, color:free ? C.green : C.acc }}>{free} of {team.length} free</span>
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
        {[...team].sort((a, b) => (busy[a._id] ? 1 : 0) - (busy[b._id] ? 1 : 0)).map(m => {
          const job = busy[m._id];
          return (
            <div key={m._id} style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 10px", borderRadius:10, background:job ? C.acc+"12" : C.green+"12" }}>
              <span style={{ width:9, height:9, borderRadius:"50%", background:job ? C.acc : C.green, flexShrink:0 }} />
              <span style={{ fontSize:13, fontWeight:800, color:C.text }}>{m.name}</span>
              <span style={{ fontSize:11, color:C.muted, marginLeft:"auto", textAlign:"right" }}>
                {job ? <>With {job.tokenNumber} · {job.service?.name}{job.freeAt ? <> · free ~{job.freeAt}</> : null}</> : <b style={{ color:C.green }}>Free</b>}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/* ── 12-hour AM/PM time picker — replaces native <input type="time">
   which always follows the OS locale (often 24-hour) and can't be
   forced into AM/PM via CSS/JS. Internally still stores/returns
   "HH:MM" 24-hour strings so the backend slot logic is unaffected. ── */
export function TimeInput12h({ label, value, onChange }) {
  const parseValue = (v) => {
    if (!v) return { h12: "", m: "", period: "" };
    const [hh, mm] = v.split(":").map(Number);
    const period = hh >= 12 ? "PM" : "AM";
    let h12 = hh % 12;
    if (h12 === 0) h12 = 12;
    return { h12: String(h12), m: String(mm || 0), period };
  };

  // Local state holds each dropdown's own selection independently, so
  // picking the hour doesn't get wiped out while the minute/AM-PM are
  // still unset. Only once all three are chosen do we report a real
  // value up to the parent — until then the parent's `value` stays "".
  const [local, setLocal] = useState(parseValue(value));

  // If the parent resets `value` back to empty (e.g. switching stores),
  // reset local selections too.
  useEffect(() => {
    if (!value) setLocal({ h12:"", m:"", period:"" });
  }, [value]);

  const isEmpty = !value;

  const handleChange = (part, newVal) => {
    const next = { ...local, [part]: newVal };
    setLocal(next);
    if (next.h12 !== "" && next.m !== "" && next.period !== "") {
      let hh = Number(next.h12) % 12;
      if (next.period === "PM") hh += 12;
      onChange(`${String(hh).padStart(2,"0")}:${String(next.m).padStart(2,"0")}`);
    } else {
      onChange(""); // still incomplete — parent correctly sees this as unset
    }
  };

  const selectStyle = { flex:1, padding:"12px 6px", border:`2px solid ${isEmpty?"#FCD34D":"#E8ECF5"}`, borderRadius:12, fontSize:14, fontWeight:700, fontFamily:"'Nunito',sans-serif", background:isEmpty?"#FFFBEB":"#fff", color:isEmpty?"#B45309":C.text, textAlign:"center" };

  return (
    <div style={{ flex:1 }}>
      {label && <label style={{ fontSize:11, fontWeight:800, color:isEmpty?"#B45309":C.muted, display:"block", marginBottom:5 }}>{label}{isEmpty?" — tap to set":""}</label>}
      <div style={{ display:"flex", gap:6 }}>
        <select value={local.h12} onChange={e=>handleChange("h12", e.target.value)} style={selectStyle}>
          <option value="">--</option>
          {Array.from({length:12},(_,i)=>i+1).map(h=><option key={h} value={h}>{h}</option>)}
        </select>
        <select value={local.m} onChange={e=>handleChange("m", e.target.value)} style={selectStyle}>
          <option value="">--</option>
          {[0,15,30,45].map(mm=><option key={mm} value={mm}>{String(mm).padStart(2,"0")}</option>)}
        </select>
        <select value={local.period} onChange={e=>handleChange("period", e.target.value)} style={{...selectStyle, flex:0.7, fontWeight:800, color:isEmpty?"#B45309":C.pri}}>
          <option value="">--</option>
          <option value="AM">AM</option>
          <option value="PM">PM</option>
        </select>
      </div>
    </div>
  );
}
