import { CheckCircle, Clock, IndianRupee, Phone, PlayCircle, Plus, ShieldCheck, UserCheck, Users, Wrench, XCircle } from "lucide-react";
import { Badge, Card, EmptyState } from "../../components/UI";
import { C } from "../../constants";
import { TeamPicker, TeamStatus, ordinal } from "./ownerShared";
import { api } from "../../api";

export default function QueueTab({
  activeTeam, assignServer, busyByMember, completed, inProgress, markAddOnPaid, myStore,
  noShowToday, openCustomerHistory, otpErr, queueBookings, reassigning, servingPick,
  setAddServiceBooking, setAddServiceErr, setAddServiceWarning, setBookings, setOtpErr,
  setReassigning, setServingPick, setStaffFilter, staffFilter, updateStatus, waiting
}) {
  return (
    <div>
      {myStore.hasStaff && myStore.staff?.filter(s=>s.isActive).length > 0 && (
        <div style={{ display:"flex", gap:8, overflowX:"auto", paddingBottom:12, scrollbarWidth:"none" }}>
          <button onClick={() => setStaffFilter("all")} style={{ flexShrink:0, padding:"7px 16px", borderRadius:20, border:"none", cursor:"pointer", background:staffFilter==="all"?C.pri:"#fff", color:staffFilter==="all"?"#fff":C.muted, fontSize:12, fontWeight:800, fontFamily:"'Nunito',sans-serif", boxShadow:"0 1px 4px rgba(0,0,0,0.06)" }}>
            All Staff
          </button>
          {myStore.staff.filter(s=>s.isActive).map(s => (
            <button key={s._id} onClick={() => setStaffFilter(s._id)} style={{ flexShrink:0, padding:"7px 16px", borderRadius:20, border:"none", cursor:"pointer", background:staffFilter===s._id?C.pri:"#fff", color:staffFilter===s._id?"#fff":C.muted, fontSize:12, fontWeight:800, fontFamily:"'Nunito',sans-serif", boxShadow:"0 1px 4px rgba(0,0,0,0.06)" }}>
              {s.name}
            </button>
          ))}
        </div>
      )}
      <div style={{ display:"flex", gap:10, marginBottom:16 }}>
        {[
          [Users,       waiting,     "Waiting",     C.red],
          [PlayCircle,  inProgress,  "In Progress", C.acc],
          [CheckCircle, completed,   "Done",        C.green],
          [XCircle,     noShowToday, "No Show",     C.muted],
        ].map(([Icon,v,l,col]) => (
          <div key={l} style={{ flex:1, background:C.card, borderRadius:14, padding:"12px 8px", textAlign:"center", boxShadow:"0 2px 8px rgba(0,0,0,0.05)" }}>
            <div style={{ display:"flex", justifyContent:"center", marginBottom:4 }}><Icon size={16} color={col} /></div>
            <div style={{ fontSize:20, fontWeight:900, color:col }}>{v}</div>
            <div style={{ fontSize:10, color:C.muted, marginTop:2 }}>{l}</div>
          </div>
        ))}
      </div>
      {activeTeam.length > 0 && <TeamStatus team={activeTeam} busy={busyByMember} />}
      {queueBookings.length===0 ? (
        <EmptyState
          icon={CheckCircle}
          iconColor={C.green}
          badgeText={myStore?.isOpen ? "Store is Open" : "Store is Closed"}
          badgeColor={myStore?.isOpen ? C.green : C.red}
          title="Queue is currently empty"
          description={myStore?.isOpen ? "No appointments or walk-in customers waiting right now. When customers arrive or book online, their tokens will appear here." : "Your store is currently closed. Turn on 'Open Store' in your Dashboard to start accepting appointments."}
          actionLabel="+ Add Walk-In Customer"
          onAction={() => setShowWalkInModal(true)}
        />
      ) : queueBookings.map(b => (
        <Card key={b._id}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:10 }}>
            <div style={{ display:"flex", gap:10, alignItems:"center" }}>
              <div style={{ background:b.status==="completed"?C.green:b.status==="in_progress"?C.pri:C.sec, borderRadius:10, padding:"5px 12px" }}>
                <span style={{ color:"#fff", fontWeight:900, fontSize:14 }}>{b.tokenNumber}</span>
              </div>
              <div>
                <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                  <p onClick={()=>openCustomerHistory(b.customerName, b.customerPhone)} style={{ fontSize:14, fontWeight:800, color:C.text, cursor:"pointer" }}>{b.customerName}</p>
                  {b.customerVisitCount > 1 && (
                    <span style={{ fontSize:9, fontWeight:800, color:C.acc, background:C.acc+"18", padding:"2px 7px", borderRadius:8 }}>{ordinal(b.customerVisitCount)} visit</span>
                  )}
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:4, marginTop:2 }}>
                  <Phone size={11} color={C.muted} />
                  <p style={{ fontSize:11, color:C.muted }}>{b.customerPhone}</p>
                </div>
              </div>
            </div>
            <Badge color={b.status==="completed"?C.green:b.status==="in_progress"?C.pri:b.status==="confirmed"?C.blue:b.status==="cancelled"?C.red:b.status==="no_show"?C.red:C.acc} text={b.status.replace("_"," ")} />
          </div>
          <div style={{ display:"flex", gap:12, alignItems:"center", flexWrap:"wrap" }}>
            <div style={{ display:"flex", alignItems:"center", gap:4 }}><Wrench size={12} color={C.muted} /><span style={{ fontSize:12, color:C.muted }}>{b.service?.name}</span></div>
            <div style={{ display:"flex", alignItems:"center", gap:4 }}><Clock size={12} color={C.muted} /><span style={{ fontSize:12, color:C.muted }}>{b.timeSlot}</span></div>
            {b.staffName && (
              <div style={{ display:"flex", alignItems:"center", gap:4, background:C.pri+"12", padding:"2px 8px", borderRadius:10 }}>
                <Users size={11} color={C.pri} />
                <span style={{ fontSize:11, color:C.pri, fontWeight:700 }}>{b.staffName}</span>
              </div>
            )}
            {b.status === "completed" && b.servedByName && (
              <div style={{ display:"flex", alignItems:"center", gap:4, background:C.green+"12", padding:"2px 8px", borderRadius:10 }}>
                <UserCheck size={11} color={C.green} />
                <span style={{ fontSize:11, color:C.green, fontWeight:700 }}>Served by {b.servedByName}</span>
              </div>
            )}
            {b.paymentMode === "upi" && b.paymentStatus === "paid" && (
              <div style={{ display:"flex", alignItems:"center", gap:4, background:C.green+"12", padding:"2px 8px", borderRadius:10 }}>
                <CheckCircle size={11} color={C.green} />
                <span style={{ fontSize:11, color:C.green, fontWeight:800 }}>Paid via UPI</span>
              </div>
            )}
            <div style={{ display:"flex", alignItems:"center", gap:2, marginLeft:"auto" }}><IndianRupee size={12} color={C.pri} strokeWidth={2.5} /><span style={{ fontSize:13, fontWeight:900, color:C.pri }}>{b.service?.price}</span></div>
          </div>

          {b.status==="confirmed" && (
            <div style={{ marginTop:12 }}>
              {activeTeam.length > 0 && (
                <TeamPicker
                  label="Who's serving this customer?"
                  team={activeTeam}
                  value={servingPick[b._id] || b.staffId || ""}
                  busy={busyByMember}
                  onPick={id => setServingPick(p => ({ ...p, [b._id]: id }))}
                />
              )}
              <div style={{ display:"flex", gap:8, marginBottom:8 }}>
                <input
                  placeholder="– – – –"
                  maxLength={4}
                  inputMode="numeric"
                  id={`otp-${b._id}`}
                  className="owner-otp-input"
                  style={{ flex:1, padding:"11px 14px", border:"2px solid #E8ECF5", borderRadius:10, fontSize:18, fontWeight:900, fontFamily:"'Nunito',sans-serif", letterSpacing:6, textAlign:"center", background:C.inputBg }}
                />
                <button onClick={async () => {
                  const otpVal = document.getElementById(`otp-${b._id}`).value;
                  if (!otpVal || otpVal.length !== 4) { setOtpErr(e=>({...e,[b._id]:"Enter a valid 4-digit OTP"})); return; }
                  const servedByStaffId = servingPick[b._id] || b.staffId || undefined;
                  if (activeTeam.length > 0 && !servedByStaffId) { setOtpErr(e=>({...e,[b._id]:"Choose who is serving this customer"})); return; }
                  setOtpErr(e=>({...e,[b._id]:""}));
                  try {
                    const res = await api("PUT", `/bookings/${b._id}/verify-otp`, { otp: otpVal, servedByStaffId });
                    setBookings(bk => bk.map(x => x._id===b._id ? {...x, status:"in_progress", otpVerified:true, startedAt:res.booking?.startedAt, servedBy:res.booking?.servedBy, servedByName:res.booking?.servedByName} : x));
                  } catch(e) { setOtpErr(er=>({...er,[b._id]:e.message})); }
                }} style={{ padding:"11px 16px", background:`linear-gradient(135deg,${C.green},#00A887)`, color:"#fff", border:"none", borderRadius:10, fontWeight:800, cursor:"pointer", fontFamily:"'Nunito',sans-serif", fontSize:13, display:"flex", alignItems:"center", gap:6 }}>
                  <ShieldCheck size={15} /> Verify
                </button>
              </div>
              {otpErr[b._id] && (
                <p style={{ color: C.red, fontSize: 11, fontWeight: 700, marginBottom: 8 }}>⚠️ {otpErr[b._id]}</p>
              )}
              <button onClick={()=>updateStatus(b._id,"no_show")} style={{ width:"100%", padding:"10px", background:C.red+"15", color:C.red, border:`1.5px solid ${C.red}33`, borderRadius:10, fontWeight:800, cursor:"pointer", fontFamily:"'Nunito',sans-serif", fontSize:12, display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
                <XCircle size={14} /> Mark No Show
              </button>
            </div>
          )}

          {b.status==="in_progress" && (
            <div style={{ marginTop:10 }}>
              <div style={{ background:C.green+"15", borderRadius:10, padding:"8px 12px", marginBottom:8, display:"flex", alignItems:"center", gap:8 }}>
                <ShieldCheck size={14} color={C.green} />
                <span style={{ fontSize:12, color:C.green, fontWeight:700 }}>OTP Verified — Service in progress</span>
              </div>
              {activeTeam.length > 0 && (reassigning === b._id ? (
                <TeamPicker
                  label="Change who's serving"
                  team={activeTeam}
                  value={b.servedBy || ""}
                  busy={busyByMember}
                  forBookingId={b._id}
                  onPick={id => assignServer(b._id, id)}
                />
              ) : (
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", background:C.pri+"10", borderRadius:10, padding:"8px 12px", marginBottom:8 }}>
                  <span style={{ fontSize:12, color:C.text, fontWeight:700, display:"flex", alignItems:"center", gap:6 }}>
                    <UserCheck size={14} color={C.pri} /> {b.servedByName ? `Served by ${b.servedByName}` : "No team member assigned"}
                  </span>
                  <button onClick={() => setReassigning(b._id)} style={{ background:"none", border:"none", color:C.pri, fontWeight:800, fontSize:12, cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}>
                    {b.servedByName ? "Change" : "Assign"}
                  </button>
                </div>
              ))}
              {otpErr[b._id] && (
                <p style={{ color: C.red, fontSize: 11, fontWeight: 700, marginBottom: 8 }}>⚠️ {otpErr[b._id]}</p>
              )}
              <button onClick={()=>updateStatus(b._id,"completed")} style={{ width:"100%", padding:"11px", background:`linear-gradient(135deg,${C.green},#00A887)`, color:"#fff", border:"none", borderRadius:11, fontWeight:800, cursor:"pointer", fontFamily:"'Nunito',sans-serif", fontSize:13, display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
                <CheckCircle size={15} /> Mark Complete
              </button>
            </div>
          )}

          {(b.status==="confirmed" || b.status==="in_progress") && (
            <button onClick={()=>{setAddServiceBooking(b); setAddServiceErr(""); setAddServiceWarning("");}} style={{ width:"100%", padding:"9px", marginTop:8, background:C.acc+"15", color:"#B8860B", border:`1.5px dashed ${C.acc}`, borderRadius:10, fontWeight:800, cursor:"pointer", fontFamily:"'Nunito',sans-serif", fontSize:12, display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
              <Plus size={13} /> Add Service
            </button>
          )}

          {b.addedServices?.length > 0 && (
            <div style={{ marginTop:10, background:C.inputBg, borderRadius:10, padding:"10px 12px" }}>
              <p style={{ fontSize:11, fontWeight:800, color:C.muted, marginBottom:6 }}>ADDED DURING VISIT</p>
              {b.addedServices.map((s,i) => (
                <div key={i} style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:C.text, marginBottom:2 }}>
                  <span>{s.name}</span>
                  <span style={{ fontWeight:800 }}>₹{s.price}</span>
                </div>
              ))}
              {b.addedServicesPaymentStatus === "paid" ? (
                <div style={{ display:"flex", alignItems:"center", gap:4, marginTop:6 }}>
                  <CheckCircle size={11} color={C.green} />
                  <span style={{ fontSize:11, color:C.green, fontWeight:800 }}>Add-on paid</span>
                </div>
              ) : (
                <button onClick={()=>markAddOnPaid(b._id)} style={{ width:"100%", padding:"7px", marginTop:6, background:C.green+"15", color:C.green, border:"none", borderRadius:8, fontWeight:800, cursor:"pointer", fontFamily:"'Nunito',sans-serif", fontSize:11 }}>
                  Mark Add-on as Paid
                </button>
              )}
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}
