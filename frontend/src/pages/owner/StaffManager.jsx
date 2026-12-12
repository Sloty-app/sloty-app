import { Trash2, UserPlus, Users } from "lucide-react";
import { C } from "../../constants";
import { Card } from "../../components/UI";
import { LockableSection, SectionEditToggle, SectionHeader, SectionSaveButton } from "./ownerShared";

/* ── Team / staff management. Every store can list the people who work
   there: the owner picks who serves each customer at OTP time, and
   Analytics shows each person's work. The switch additionally lets
   CUSTOMERS pick a person when booking (independent queue and token
   sequence per staff member) — off by default so single-chair salons
   and one-mechanic garages are unaffected. ── */
export default function StaffManager({ hasStaff, onToggleHasStaff, staff, onChange, slotCapacity, onCapacityChange, saveStatus, onSave, isEditing, onToggleEdit }) {
  const addStaff = () => onChange([...staff, { name:"", specialization:"", isActive:true }]);
  const updateStaff = (i, field, val) => onChange(staff.map((s,j) => j===i ? { ...s, [field]: val } : s));
  const removeStaff = (i) => onChange(staff.filter((_,j) => j!==i));
  const toggleActive = (i) => onChange(staff.map((s,j) => j===i ? { ...s, isActive: !s.isActive } : s));

  return (
    <Card>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
        <SectionHeader icon={Users} title="Team / Staff" />
        <SectionEditToggle isEditing={isEditing} onToggle={onToggleEdit} />
      </div>
      <p style={{ fontSize:11, color:C.muted, marginBottom:14 }}>
        Add everyone who works here. When a customer arrives you'll pick who serves them, and Analytics will show each person's work, services and revenue.
      </p>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:10, marginBottom:6 }}>
        <span style={{ fontSize:12, fontWeight:800, color:C.text }}>Customers choose a staff member</span>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <button
            onClick={() => isEditing && onToggleHasStaff(!hasStaff)}
            disabled={!isEditing}
            style={{ width:46, height:26, borderRadius:14, background:hasStaff?C.green:"#E0E4EF", border:"none", cursor:isEditing?"pointer":"not-allowed", position:"relative", transition:"background 0.2s", flexShrink:0, opacity:isEditing?1:0.6 }}
          >
            <div style={{ width:20, height:20, borderRadius:"50%", background:"#fff", position:"absolute", top:3, left:hasStaff?23:3, transition:"left 0.2s", boxShadow:"0 1px 4px rgba(0,0,0,0.2)" }} />
          </button>
        </div>
      </div>
      <p style={{ fontSize:11, color:C.muted, marginBottom:14 }}>
        {hasStaff
          ? "Customers will pick a specific staff member before booking. Each staff member gets their own queue and token sequence."
          : "Off: customers just book a time and never see team names. When they arrive, the queue shows who is free and you assign them. Turn on if customers should pick a specific doctor, barber or mechanic."}
      </p>

      <LockableSection isEditing={isEditing}>
      {!hasStaff && (
        <div style={{ background:C.pri+"08", border:`1.5px solid ${C.pri}22`, borderRadius:14, padding:14, marginBottom:4 }}>
          <label style={{ fontSize:12, fontWeight:800, color:C.text, display:"block", marginBottom:4 }}>
            How many customers can you serve in the same time slot?
          </label>
          <p style={{ fontSize:11, color:C.muted, marginBottom:10 }}>
            e.g. a barbershop with 3 interchangeable barbers can serve 3 customers at once — set this to 3, and up to 3 people can book the same time slot without ever picking a staff name.
          </p>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <button onClick={() => onCapacityChange(Math.max(1, (slotCapacity||1) - 1))} style={{ width:36, height:36, borderRadius:10, border:"2px solid #E8ECF5", background:C.card, fontSize:18, fontWeight:800, color:C.pri, cursor:"pointer" }}>−</button>
            <div style={{ flex:1, textAlign:"center", fontSize:22, fontWeight:900, color:C.pri }}>{slotCapacity||1}</div>
            <button onClick={() => onCapacityChange((slotCapacity||1) + 1)} style={{ width:36, height:36, borderRadius:10, border:"2px solid #E8ECF5", background:C.card, fontSize:18, fontWeight:800, color:C.pri, cursor:"pointer" }}>+</button>
          </div>
        </div>
      )}

        <>
          <p style={{ fontSize:11, fontWeight:800, color:C.muted, letterSpacing:1, margin:"14px 0 8px" }}>YOUR TEAM</p>
          {staff.map((s, i) => (
            <div key={i} style={{ background: s.isActive?C.inputBg:C.bg, borderRadius:14, padding:12, marginBottom:10, border:`2px solid ${s.isActive?"#E8ECF5":"#E0E0E0"}`, opacity: s.isActive?1:0.6 }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                <span style={{ fontSize:11, fontWeight:800, color:C.muted }}>TEAM MEMBER {i+1}</span>
                <div style={{ display:"flex", gap:8 }}>
                  <button onClick={() => toggleActive(i)} style={{ background:s.isActive?C.green+"15":C.muted+"15", color:s.isActive?C.green:C.muted, border:"none", borderRadius:8, padding:"4px 10px", cursor:"pointer", fontWeight:800, fontSize:11, fontFamily:"'Nunito',sans-serif" }}>
                    {s.isActive?"Active":"Hidden"}
                  </button>
                  <button onClick={() => removeStaff(i)} style={{ background:C.red+"15", color:C.red, border:"none", borderRadius:8, padding:"4px 10px", cursor:"pointer", fontWeight:800, fontSize:11, fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", gap:4 }}>
                    <Trash2 size={11} /> Remove
                  </button>
                </div>
              </div>
              <input
                value={s.name}
                onChange={e=>updateStaff(i, "name", e.target.value)}
                placeholder="Name, e.g. Ravi or Dr. Priya Sharma"
                maxLength={50}
                style={{ width:"100%", padding:"11px 14px", border:"2px solid #E8ECF5", borderRadius:10, fontSize:13, fontFamily:"'Nunito',sans-serif", marginBottom:8, boxSizing:"border-box", background:C.inputBg }}
              />
              <input
                value={s.specialization}
                onChange={e=>updateStaff(i, "specialization", e.target.value)}
                placeholder="Role (optional), e.g. Senior Barber, Mechanic"
                style={{ width:"100%", padding:"11px 14px", border:"2px solid #E8ECF5", borderRadius:10, fontSize:13, fontFamily:"'Nunito',sans-serif", boxSizing:"border-box", background:C.inputBg }}
              />
            </div>
          ))}
          <button onClick={addStaff} style={{ padding:"12px 20px", background:C.pri+"15", color:C.pri, border:`2px dashed ${C.pri}44`, borderRadius:12, cursor:"pointer", fontWeight:800, fontFamily:"'Nunito',sans-serif", fontSize:13, width:"100%", marginTop:4, display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
            <UserPlus size={14} /> Add Team Member
          </button>
        </>
      </LockableSection>
      <SectionSaveButton status={saveStatus} onSave={onSave} disabled={!isEditing} />
    </Card>
  );
}
