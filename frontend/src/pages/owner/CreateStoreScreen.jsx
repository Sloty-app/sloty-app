import { AlertCircle, CheckCircle, Clock, Image as ImageIcon, LogOut, MapPin, Plus, Store, Trash2, Wrench } from "lucide-react";
import { Btn, Card, Input, LocationDetector, MapPicker, Select } from "../../components/UI";
import { C, CATS } from "../../constants";
import { PhotoUploader, SectionHeader, TimeInput12h } from "./ownerShared";

export default function CreateStoreScreen({
  err, form, locationSet, logout, regPhotos, registerStore, services, set, setLocationSet,
  setRegPhotos, setServices, setShowReg, showReg, success, user
}) {
  return (
    <div className="desk-col" style={{ minHeight:"100vh", background:C.bg, fontFamily:"'Nunito',sans-serif" }}>
      <div style={{ background:`linear-gradient(135deg,${C.sec},#2D1B4E)`, padding:"44px 20px 24px", borderBottomLeftRadius:28, borderBottomRightRadius:28 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <p style={{ fontSize:10, color:"rgba(255,255,255,0.4)", letterSpacing:2 }}>OWNER DASHBOARD</p>
            <h2 style={{ fontSize:20, fontWeight:900, color:"#fff", marginTop:4 }}>Welcome, {user.name?.split(" ")[0]}</h2>
          </div>
          <button onClick={logout} style={{ background:"rgba(255,255,255,0.08)", border:"1px solid rgba(255,255,255,0.12)", borderRadius:10, padding:"8px 14px", color:"rgba(255,255,255,0.5)", fontSize:12, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", gap:6 }}>
            <LogOut size={13} /> Logout
          </button>
        </div>
      </div>
      <div style={{ padding:20 }}>
        {success && <div style={{ background:C.green+"15", borderRadius:12, padding:14, marginBottom:16, display:"flex", gap:8, alignItems:"center" }}><CheckCircle size={16} color={C.green} /><p style={{ color:C.green, fontWeight:700 }}>{success}</p></div>}
        {!showReg ? (
          <div style={{ textAlign:"center", padding:"40px 20px" }}>
            <div style={{ width:88, height:88, borderRadius:28, background:C.pri+"15", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 20px" }}>
              <Store size={40} color={C.pri} strokeWidth={1.5} />
            </div>
            <h3 style={{ fontSize:20, fontWeight:900, color:C.text }}>Register Your Store</h3>
            <p style={{ fontSize:13, color:C.muted, marginTop:8, marginBottom:24 }}>Add your store and start getting customers</p>
            <Btn onClick={() => setShowReg(true)}>Register My Store</Btn>
          </div>
        ) : (
          <div>
            <h3 style={{ fontSize:18, fontWeight:900, color:C.text, marginBottom:20 }}>Store Registration</h3>
            <Card>
              <SectionHeader icon={Store} title="Basic Info" />
              <Input label="Store Name" placeholder="e.g. Raja Hair Studio" maxLength={80} value={form.name} onChange={e=>set("name",e.target.value)} />
              <Select label="Category" value={form.category} onChange={e=>set("category",e.target.value)}>
                {CATS.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
              <Input label="Phone Number" placeholder="Store contact number" value={form.phone} onChange={e=>set("phone",e.target.value)} type="tel" />
              <Input label="Your Email" placeholder="your.email@example.com" value={form.email} onChange={e=>set("email",e.target.value)} type="email" />
              <p style={{ fontSize:10, color:C.muted, marginTop:-8, marginBottom:12 }}>Required — this is where booking notifications and approval updates will reach you.</p>
              <Input label="Full Address"  placeholder="Shop number, street name" maxLength={300} value={form.address} onChange={e=>set("address",e.target.value)} />
              <Input label="Pincode"       placeholder="6-digit pincode" maxLength={10} value={form.pincode} onChange={e=>set("pincode",e.target.value)} />
            </Card>
            <Card>
              <SectionHeader icon={MapPin} title="Store Location" />
              <LocationDetector onDetected={loc=>{set("city",loc.city);set("area",loc.area);set("lat",loc.lat);set("lng",loc.lng);setLocationSet(true);}} />
              <p style={{ fontSize:11, color:C.muted, textAlign:"center", marginBottom:8 }}>— or search your area —</p>
              <MapPicker initialCity={form.city} onSelect={loc=>{set("city",loc.city);set("area",loc.area);set("lat",loc.lat);set("lng",loc.lng);setLocationSet(true);}} />
              {locationSet && form.city && (
                <div style={{ background:C.green+"15", borderRadius:10, padding:"10px 14px", marginTop:6, display:"flex", gap:8, alignItems:"center" }}>
                  <CheckCircle size={14} color={C.green} />
                  <p style={{ fontSize:12, color:C.green, fontWeight:800 }}>{form.area&&`${form.area}, `}{form.city}</p>
                </div>
              )}
            </Card>
            <Card>
              <SectionHeader icon={Clock} title="Working Hours" />
              <div style={{ display:"flex", gap:10 }}>
                <TimeInput12h label="OPENS AT" value={form.workingHours.open} onChange={(v)=>set("workingHours",{...form.workingHours,open:v})} />
                <TimeInput12h label="CLOSES AT" value={form.workingHours.close} onChange={(v)=>set("workingHours",{...form.workingHours,close:v})} />
              </div>
            </Card>
            <Card>
              <SectionHeader icon={Wrench} title="Services Offered" />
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
                  <input value={s.name} onChange={e=>setServices(sv=>sv.map((x,j)=>j===i?{...x,name:e.target.value}:x))} placeholder="e.g. Haircut, Oil Change..." style={{ width:"100%", padding:"11px 14px", border:"2px solid #E8ECF5", borderRadius:10, fontSize:13, fontFamily:"'Nunito',sans-serif", marginBottom:10, boxSizing:"border-box", background:C.inputBg }} />
                  <div onClick={()=>setServices(sv=>sv.map((x,j)=>j===i?{...x,isPriceVariable:!x.isPriceVariable, price:!x.isPriceVariable?0:x.price}:x))} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10, cursor:"pointer", padding:"8px 10px", background:s.isPriceVariable?C.acc+"15":"transparent", borderRadius:8 }}>
                    <div style={{ width:16, height:16, borderRadius:4, border:`2px solid ${s.isPriceVariable?C.acc:"#D0D4E0"}`, background:s.isPriceVariable?C.acc:"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                      {s.isPriceVariable && <CheckCircle size={11} color="#fff" />}
                    </div>
                    <span style={{ fontSize:12, fontWeight:700, color:s.isPriceVariable?"#92610A":C.muted }}>Variable pricing (price shown as "on inspection" — for services like PPF or repairs where price depends on the vehicle/parts needed)</span>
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
                <Plus size={14} /> Add Another Service
              </button>
            </Card>
            <Card>
              <SectionHeader icon={ImageIcon} title="Store Photos" />
              <p style={{ fontSize:12, color:regPhotos.length===0?C.red:C.muted, fontWeight:regPhotos.length===0?700:400, marginTop:-8, marginBottom:12 }}>
                {regPhotos.length===0 ? "Required — add at least one photo of your store" : `${regPhotos.length} photo${regPhotos.length!==1?"s":""} added`}
              </p>
              <PhotoUploader photos={regPhotos} onChange={setRegPhotos} />
            </Card>
            {err && <div style={{ background:C.red+"15", borderRadius:12, padding:12, marginBottom:14, display:"flex", gap:8, alignItems:"center" }}><AlertCircle size={16} color={C.red} /><p style={{ color:C.red, fontSize:12, fontWeight:700 }}>{err}</p></div>}
            <div style={{ display:"flex", gap:10 }}>
              <Btn onClick={registerStore} color={C.green}>Submit for Approval</Btn>
              <Btn onClick={() => setShowReg(false)} color={C.red} outline>Cancel</Btn>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
