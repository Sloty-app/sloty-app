import { AlertCircle, CheckCircle, Clock, FileText, Mail, MapPin, MessageCircle, Phone, Plus, Store, Trash2, Wrench } from "lucide-react";
import { useState } from "react";
import { BottomSheet, Btn, Card, Input, LocationDetector, MapPicker } from "../../components/UI";
import { C } from "../../constants";
import { LockableSection, PhotoUploader, REVIEWED_FIELDS, SectionEditToggle, SectionHeader, SectionSaveButton, StoreReviewNotice, TimeInput12h } from "./ownerShared";
import StaffManager from "./StaffManager";
import { api } from "../../api";

/* ── OwnerSettings ── */
export default function OwnerSettings({ myStore, onUpdate, user }) {
  // Separate from the store form below — email lives on the owner's own
  // account (User model), not the store, and saves through a different
  // endpoint (/auth/update-profile, not /stores/:id). Owners who signed
  // up via phone+OTP never entered an email anywhere, so this is often
  // genuinely empty for them, not just uneditable — unlike the store
  // fields, which always have a real starting value from registration.
  const [emailForm, setEmailForm] = useState(user?.email && !/^\d{10}@(owner\.)?sloty\.com$/i.test(user.email) ? user.email : "");
  const [editingEmail, setEditingEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState(null);
  const isPlaceholderEmail = !user?.email || /^\d{10}@(owner\.)?sloty\.com$/i.test(user.email);

  const saveEmail = async () => {
    if (!emailForm.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailForm.trim())) {
      setEmailStatus({ loading:false, success:"", error:"Enter a valid email address" });
      return;
    }
    setEmailStatus({ loading:true, success:"", error:"" });
    try {
      await api("PUT", "/auth/update-profile", { email: emailForm.trim() });
      setEmailStatus({ loading:false, success:"Saved!", error:"" });
      setEditingEmail(false);
      setTimeout(() => setEmailStatus(s => ({ ...s, success:"" })), 2200);
    } catch(e) {
      setEmailStatus({ loading:false, success:"", error:e.message });
    }
  };

  // Name/address changes on an approved store wait for an admin; the form
  // shows the waiting values so saving another field doesn't undo them.
  const waiting = myStore.pendingChanges || {};
  const [form, setForm] = useState({
    name: waiting.name ?? myStore.name ?? "", phone: myStore.phone||"",
    address: waiting.address ?? myStore.address ?? "", pincode: waiting.pincode ?? myStore.pincode ?? "",
    workingHours: { open: myStore.workingHours?.open||"", close: myStore.workingHours?.close||"" },
    breakTimes: myStore.breakTimes||[], blockedSlots: myStore.blockedSlots||[],
  });
  const [services, setServices] = useState(myStore.services||[]);
  const [photos,   setPhotos]   = useState(myStore.photos||[]);
  const [hasStaff, setHasStaff] = useState(myStore.hasStaff||false);
  const [slotCapacity, setSlotCapacity] = useState(myStore.slotCapacity||1);
  const [staff,    setStaff]    = useState(myStore.staff||[]);
  const [storeLoc, setStoreLoc] = useState(waiting.location?.lat != null ? { lat: waiting.location.lat, lng: waiting.location.lng } : { lat: myStore.location?.lat ?? null, lng: myStore.location?.lng ?? null });
  const [sectionStatus, setSectionStatus] = useState({}); // { [sectionKey]: {loading, success, error} }
  // Each section starts locked — fields are visible but non-interactive
  // until "Edit" is tapped. Locks back automatically after a
  // successful save (handled inside saveSection below).
  const [editing, setEditing] = useState({ storeInfo:false, location:false, hours:false, services:false, staff:false, breaks:false });
  const toggleEdit = (key) => setEditing(e => ({ ...e, [key]: !e[key] }));
  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  // Generic per-section save — sends ONLY the fields belonging to that
  // one section, so saving Working Hours never touches Services, etc.
  // `validate` is optional and returns an error string, or nothing if OK.
  const saveSection = async (key, fields, validate) => {
    if (validate) {
      const validationError = validate();
      if (validationError) {
        setSectionStatus(s => ({ ...s, [key]: { loading:false, success:"", error:validationError } }));
        return;
      }
    }
    setSectionStatus(s => ({ ...s, [key]: { loading:true, success:"", error:"" } }));
    try {
      const res = await api("PUT", `/stores/${myStore._id}`, fields);
      // The server's copy, not ours: on an approved store a name or address
      // change is held for review and the live value stays the same.
      const saved = res.store || { ...myStore, ...fields };
      const held = REVIEWED_FIELDS.some(f => f in fields && saved.pendingChanges?.[f] != null);
      setSectionStatus(s => ({ ...s, [key]: { loading:false, success: held ? "Sent for admin review" : "Saved!", error:"" } }));
      onUpdate(saved);
      setEditing(e => ({ ...e, [key]: false }));
      setTimeout(() => setSectionStatus(s => ({ ...s, [key]: { ...(s[key]||{}), success:"" } })), 2200);
    } catch(e) {
      setSectionStatus(s => ({ ...s, [key]: { loading:false, success:"", error:e.message } }));
    }
  };

  // ── Help & Support (owner-side report form) ──────────────────────────────
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportCategory, setReportCategory] = useState("store_issue");
  const [reportSubject,  setReportSubject]  = useState("");
  const [reportMessage,  setReportMessage]  = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportSuccess,  setReportSuccess]  = useState("");
  const [reportErr,      setReportErr]      = useState("");

  const submitTicket = async () => {
    if (!reportSubject.trim() || !reportMessage.trim()) { setReportErr("Please fill in both the subject and details"); return; }
    setReportErr(""); setReportSubmitting(true);
    try {
      await api("POST", "/support", { category: reportCategory, subject: reportSubject, message: reportMessage });
      setReportSuccess("Report submitted — our team will look into it soon.");
      setReportSubject(""); setReportMessage("");
      setTimeout(() => { setShowReportForm(false); setReportSuccess(""); }, 1800);
    } catch (e) { setReportErr(e.message); }
    finally { setReportSubmitting(false); }
  };

  const timeInput = (label, value, onChange) => (
    <TimeInput12h label={label} value={value} onChange={(v) => onChange({ target: { value: v } })} />
  );

  // Settings used to be one long scroll through 8 sections — Email,
  // Store Info, Location, Photos, Hours, Services (one full card per
  // service), Staff, Help — which got especially long for a store with
  // many services. Grouped into 4 sub-tabs instead, same seg-tabs
  // pattern the customer store-detail page already uses, so only one
  // group's cards render at a time.
  const [settingsSection, setSettingsSection] = useState("account");
  const SETTINGS_SECTIONS = [
    ["account",  "Account"],
    ["store",    "Store"],
    ["services", "Services"],
    ["support",  "Support"],
  ];

  return (
    <div>
      <div className="seg-tabs" style={{ marginBottom:16 }}>
        {SETTINGS_SECTIONS.map(([k,label]) => (
          <button key={k} className={settingsSection===k?"active":undefined} onClick={() => setSettingsSection(k)}>{label}</button>
        ))}
      </div>

      {settingsSection === "account" && (
      <Card>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
          <SectionHeader icon={Mail} title="Your Email" />
          <SectionEditToggle isEditing={editingEmail} onToggle={() => setEditingEmail(v=>!v)} />
        </div>
        {isPlaceholderEmail && (
          <div style={{ background:C.acc+"15", borderRadius:10, padding:"10px 14px", marginBottom:12, display:"flex", gap:8, alignItems:"flex-start" }}>
            <AlertCircle size={14} color="#92610A" style={{ flexShrink:0, marginTop:1 }} />
            <p style={{ fontSize:11, color:"#92610A", fontWeight:700, lineHeight:1.4 }}>No email on file yet — add one so booking notifications and receipts actually reach you.</p>
          </div>
        )}
        <LockableSection isEditing={editingEmail}>
          <Input label="Email Address" value={emailForm} onChange={e=>setEmailForm(e.target.value)} placeholder="your.email@example.com" type="email" disabled={!editingEmail} />
        </LockableSection>
        <SectionSaveButton status={emailStatus} disabled={!editingEmail} onSave={saveEmail} />
      </Card>
      )}

      {settingsSection === "store" && (
      <>
      <Card>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
          <SectionHeader icon={Store} title="Store Info" />
          <SectionEditToggle isEditing={editing.storeInfo} onToggle={() => toggleEdit("storeInfo")} />
        </div>
        <StoreReviewNotice store={myStore} />
        <LockableSection isEditing={editing.storeInfo}>
          <Input label="Store Name" value={form.name}    onChange={e=>set("name",e.target.value)}    placeholder="Store name" maxLength={80} disabled={!editing.storeInfo} />
          <Input label="Phone"      value={form.phone}   onChange={e=>set("phone",e.target.value)}   placeholder="Store phone" type="tel" maxLength={15} disabled={!editing.storeInfo} />
          <Input label="Address"    value={form.address} onChange={e=>set("address",e.target.value)} placeholder="Full address" maxLength={300} disabled={!editing.storeInfo} />
          <Input label="Pincode"    value={form.pincode} onChange={e=>set("pincode",e.target.value)} placeholder="6-digit pincode" maxLength={10} disabled={!editing.storeInfo} />
        </LockableSection>
        <SectionSaveButton
          status={sectionStatus.storeInfo}
          disabled={!editing.storeInfo}
          onSave={() => saveSection("storeInfo", { name:form.name, phone:form.phone, address:form.address, pincode:form.pincode })}
        />
      </Card>

      <Card>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
          <SectionHeader icon={MapPin} title="Store Location" />
          <SectionEditToggle isEditing={editing.location} onToggle={() => toggleEdit("location")} />
        </div>
        <p style={{ fontSize:11, color:C.muted, marginBottom:12 }}>
          {storeLoc.lat ? "Location set — powers accurate \"time to head out\" reminders for customers." : "Not set yet. Add it so customer reminders can account for travel time."}
        </p>
        <LockableSection isEditing={editing.location}>
          <LocationDetector onDetected={loc=>setStoreLoc({ lat:loc.lat, lng:loc.lng })} />
          <p style={{ fontSize:11, color:C.muted, textAlign:"center", marginBottom:8 }}>— or search your address —</p>
          <MapPicker initialCity="" onSelect={loc=>setStoreLoc({ lat:loc.lat, lng:loc.lng })} />
          {storeLoc.lat && (
            <div style={{ background:C.green+"15", borderRadius:10, padding:"10px 14px", marginTop:6, display:"flex", gap:8, alignItems:"center" }}>
              <CheckCircle size={14} color={C.green} />
              <p style={{ fontSize:12, color:C.green, fontWeight:800 }}>Location saved ({storeLoc.lat.toFixed(4)}, {storeLoc.lng.toFixed(4)})</p>
            </div>
          )}
        </LockableSection>
        <SectionSaveButton
          status={sectionStatus.location}
          disabled={!editing.location}
          onSave={() => saveSection("location", { location: storeLoc })}
        />
      </Card>

      <PhotoUploader photos={photos} onChange={async (newPhotos) => {
        setPhotos(newPhotos);
        // Auto-save photos immediately so they don't get lost if owner
        // navigates away without clicking "Save Changes" — only this
        // section's own field is sent, same principle as every other
        // independent per-section save.
        try {
          await api("PUT", `/stores/${myStore._id}`, { photos: newPhotos });
          onUpdate({ ...myStore, photos: newPhotos });
        } catch(e) { console.error("Photo auto-save failed:", e.message); }
      }} />

      <Card>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
          <SectionHeader icon={Clock} title="Working Hours" />
          <SectionEditToggle isEditing={editing.hours} onToggle={() => toggleEdit("hours")} />
        </div>
        <LockableSection isEditing={editing.hours}>
          <div style={{ display:"flex", gap:10 }}>
            {timeInput("OPENS AT",  form.workingHours.open,  e=>set("workingHours",{...form.workingHours,open:e.target.value}))}
            {timeInput("CLOSES AT", form.workingHours.close, e=>set("workingHours",{...form.workingHours,close:e.target.value}))}
          </div>
        </LockableSection>
        <SectionSaveButton
          status={sectionStatus.hours}
          disabled={!editing.hours}
          onSave={() => saveSection("hours", { workingHours: form.workingHours }, () => {
            if (!form.workingHours.open || !form.workingHours.close) return "Please set both opening and closing time";
          })}
        />
      </Card>
      </>
      )}

      {settingsSection === "services" && (
      <>
      <Card>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
          <SectionHeader icon={Wrench} title="Services" />
          <SectionEditToggle isEditing={editing.services} onToggle={() => toggleEdit("services")} />
        </div>
        <LockableSection isEditing={editing.services}>
        {services.map((s,i) => (
          <div key={i} style={{ background:C.inputBg, borderRadius:14, padding:12, marginBottom:10, border:"2px solid #E8ECF5" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
              <span style={{ fontSize:11, fontWeight:800, color:C.muted }}>SERVICE {i+1}</span>
              {services.length > 1 && (
                <button onClick={() => setServices(sv=>sv.filter((_,j)=>j!==i))} style={{ background:C.red+"15", color:C.red, border:"none", borderRadius:8, padding:"4px 10px", cursor:"pointer", fontWeight:800, fontSize:11, fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", gap:4 }}>
                  <Trash2 size={11} /> Remove
                </button>
              )}
            </div>
            <input value={s.name} onChange={e=>setServices(sv=>sv.map((x,j)=>j===i?{...x,name:e.target.value}:x))} placeholder="Service name" maxLength={60} style={{ width:"100%", padding:"11px 14px", border:"2px solid #E8ECF5", borderRadius:10, fontSize:13, fontFamily:"'Nunito',sans-serif", marginBottom:10, boxSizing:"border-box", background:C.inputBg }} />
            <div onClick={()=>setServices(sv=>sv.map((x,j)=>j===i?{...x,isPriceVariable:!x.isPriceVariable, price:!x.isPriceVariable?0:x.price}:x))} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10, cursor:"pointer", padding:"8px 10px", background:s.isPriceVariable?C.acc+"15":"transparent", borderRadius:8 }}>
              <div style={{ width:16, height:16, borderRadius:4, border:`2px solid ${s.isPriceVariable?C.acc:"#D0D4E0"}`, background:s.isPriceVariable?C.acc:"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                {s.isPriceVariable && <CheckCircle size={11} color="#fff" />}
              </div>
              <span style={{ fontSize:12, fontWeight:700, color:s.isPriceVariable?"#92610A":C.muted }}>Variable pricing (price shown as "on inspection")</span>
            </div>
            <div style={{ display:"flex", gap:10 }}>
              {!s.isPriceVariable && (
                <div style={{ flex:1 }}>
                  <label style={{ fontSize:10, fontWeight:800, color:C.muted, display:"block", marginBottom:5 }}>PRICE (₹)</label>
                  <input value={s.price||""} onChange={e=>setServices(sv=>sv.map((x,j)=>j===i?{...x,price:Number(e.target.value)}:x))} onWheel={e=>e.target.blur()} placeholder="150" type="number" min="0" style={{ width:"100%", padding:"11px 14px", border:"2px solid #E8ECF5", borderRadius:10, fontSize:14, fontWeight:800, fontFamily:"'Nunito',sans-serif", boxSizing:"border-box", background:C.inputBg, color:C.pri }} />
                </div>
              )}
              <div style={{ flex:1 }}>
                <label style={{ fontSize:10, fontWeight:800, color:C.muted, display:"block", marginBottom:5 }}>DURATION (MIN)</label>
                <input value={s.duration||""} onChange={e=>setServices(sv=>sv.map((x,j)=>j===i?{...x,duration:Number(e.target.value)}:x))} onWheel={e=>e.target.blur()} placeholder="30" type="number" min="5" step="5" style={{ width:"100%", padding:"11px 14px", border:"2px solid #E8ECF5", borderRadius:10, fontSize:14, fontWeight:800, fontFamily:"'Nunito',sans-serif", boxSizing:"border-box", background:C.inputBg, color:C.blue }} />
              </div>
            </div>
            <label style={{ fontSize:10, fontWeight:800, color:C.muted, display:"block", marginTop:10, marginBottom:5 }}>REMIND CUSTOMER TO REBOOK AFTER (DAYS) — OPTIONAL</label>
            <input value={s.recurrenceDays||""} onChange={e=>setServices(sv=>sv.map((x,j)=>j===i?{...x,recurrenceDays:e.target.value?Number(e.target.value):null}:x))} onWheel={e=>e.target.blur()} placeholder="e.g. 30 for a monthly service" type="number" min="1" style={{ width:"100%", padding:"11px 14px", border:"2px solid #E8ECF5", borderRadius:10, fontSize:13, fontWeight:700, fontFamily:"'Nunito',sans-serif", boxSizing:"border-box", background:C.inputBg, color:C.acc }} />
          </div>
        ))}
        <button onClick={() => setServices(sv=>[...sv,{name:"",price:0,duration:30,recurrenceDays:null}])} style={{ padding:"12px 20px", background:C.pri+"15", color:C.pri, border:`2px dashed ${C.pri}44`, borderRadius:12, cursor:"pointer", fontWeight:800, fontFamily:"'Nunito',sans-serif", fontSize:13, width:"100%", marginTop:4, display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
          <Plus size={14} /> Add Service
        </button>
        </LockableSection>
        <SectionSaveButton
          status={sectionStatus.services}
          disabled={!editing.services}
          onSave={() => saveSection("services", { services }, () => {
            if (services.some(s=>!s.name||(!s.isPriceVariable && !s.price))) return "Please fill all service details";
          })}
        />
      </Card>

      <StaffManager
        hasStaff={hasStaff} onToggleHasStaff={setHasStaff}
        staff={staff} onChange={setStaff}
        slotCapacity={slotCapacity} onCapacityChange={setSlotCapacity}
        saveStatus={sectionStatus.staff}
        isEditing={editing.staff}
        onToggleEdit={() => toggleEdit("staff")}
        onSave={() => saveSection("staff", { hasStaff, staff, slotCapacity }, () => {
          if (staff.some(s=>!s.name?.trim())) return "Please name every team member, or remove the empty one";
          if (hasStaff && !staff.some(s=>s.isActive)) return "Add at least one active team member for customers to choose from";
        })}
      />
      </>
      )}

      {settingsSection === "support" && (
      <Card>
        <SectionHeader icon={MessageCircle} title="Help & Support" color={C.blue} />
        <div style={{ display:"flex", gap:8, marginBottom:14 }}>
          <a href="tel:+918317588958" style={{ flex:1, textDecoration:"none" }}>
            <div style={{ background:C.inputBg, border:"1.5px solid #E8ECF5", borderRadius:12, padding:"10px 8px", textAlign:"center" }}>
              <Phone size={14} color={C.green} />
              <p style={{ fontSize:10, fontWeight:800, color:C.text, marginTop:4 }}>Call</p>
            </div>
          </a>
          <a href="https://wa.me/918317588958" target="_blank" rel="noreferrer" style={{ flex:1, textDecoration:"none" }}>
            <div style={{ background:C.inputBg, border:"1.5px solid #E8ECF5", borderRadius:12, padding:"10px 8px", textAlign:"center" }}>
              <MessageCircle size={14} color="#25D366" />
              <p style={{ fontSize:10, fontWeight:800, color:C.text, marginTop:4 }}>WhatsApp</p>
            </div>
          </a>
          <a href="mailto:support@sloty.app" style={{ flex:1, textDecoration:"none" }}>
            <div style={{ background:C.inputBg, border:"1.5px solid #E8ECF5", borderRadius:12, padding:"10px 8px", textAlign:"center" }}>
              <Mail size={14} color={C.blue} />
              <p style={{ fontSize:10, fontWeight:800, color:C.text, marginTop:4 }}>Email</p>
            </div>
          </a>
        </div>
        <button onClick={() => setShowReportForm(true)} style={{ width:"100%", padding:"12px", background:C.pri+"12", color:C.pri, border:`1.5px solid ${C.pri}33`, borderRadius:12, fontWeight:800, fontSize:13, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", justifyContent:"center", gap:7 }}>
          <FileText size={14} /> Report a Problem
        </button>
      </Card>
      )}

      <BottomSheet open={showReportForm} onClose={() => setShowReportForm(false)} title="Report a Problem">
        {reportSuccess ? (
          <div style={{ textAlign:"center", padding:"20px 0" }}>
            <CheckCircle size={36} color={C.green} />
            <p style={{ fontSize:14, fontWeight:800, color:C.green, marginTop:10 }}>{reportSuccess}</p>
          </div>
        ) : (
          <>
            <div style={{ marginBottom:14 }}>
              <label style={{ fontSize:11, fontWeight:800, color:C.muted, letterSpacing:1, display:"block", marginBottom:6 }}>CATEGORY</label>
              <select value={reportCategory} onChange={e=>setReportCategory(e.target.value)} style={{ width:"100%", padding:"12px 14px", border:"2px solid #E8ECF5", borderRadius:12, fontSize:14, background:C.inputBg, color:C.text, fontFamily:"'Nunito',sans-serif", boxSizing:"border-box" }}>
                <option value="store_issue">Store / Listing Issue</option>
                <option value="booking_issue">Booking Issue</option>
                <option value="payment_issue">Payment Issue</option>
                <option value="app_bug">App Bug</option>
                <option value="account">Account Issue</option>
                <option value="other">Other</option>
              </select>
            </div>
            <Input label="Subject" placeholder="Briefly describe the issue" value={reportSubject} onChange={e=>setReportSubject(e.target.value)} />
            <div style={{ marginBottom:16 }}>
              <label style={{ fontSize:11, fontWeight:800, color:C.muted, letterSpacing:1, display:"block", marginBottom:6 }}>DETAILS</label>
              <textarea
                value={reportMessage}
                onChange={e=>setReportMessage(e.target.value)}
                placeholder="Tell us what happened..."
                rows={4}
                style={{ width:"100%", padding:"13px 16px", border:"2px solid #E8ECF5", borderRadius:12, fontSize:14, color:C.text, background:C.inputBg, outline:"none", fontFamily:"'Nunito',sans-serif", boxSizing:"border-box", resize:"none" }}
              />
            </div>
            {reportErr && (
              <div style={{ background:C.red+"12", border:`1.5px solid ${C.red}33`, borderRadius:12, padding:"10px 14px", marginBottom:14, display:"flex", gap:8, alignItems:"center" }}>
                <AlertCircle size={14} color={C.red} />
                <p style={{ color:C.red, fontSize:12, fontWeight:700 }}>{reportErr}</p>
              </div>
            )}
            <Btn onClick={submitTicket} disabled={reportSubmitting} color={C.pri}>
              {reportSubmitting ? "Submitting..." : "Submit Report"}
            </Btn>
          </>
        )}
      </BottomSheet>
    </div>
  );
}
