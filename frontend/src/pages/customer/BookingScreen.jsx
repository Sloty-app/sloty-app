import { AlertCircle, CheckCircle, Circle, Clock, IndianRupee, Tag, Users, Wrench } from "lucide-react";
import BookingStepper from "../../components/BookingStepper";
import { Btn, Card, SlotPicker, TopBar } from "../../components/UI";
import { C, DAY, MON } from "../../constants";
import { StepLabel } from "./customerShared";
import { getISTDateNum, getISTDay, getISTMonthIdx } from "../../utils/date";

export default function BookingScreen({
  book, bookingStep, bookingSteps, dates, dayClosure, err, hasVariablePriceSelected,
  loading, needsStaff, paymentMethod, selDateIdx, selServices, selSlot, selStaff, selStore,
  selectedOffer, setPaymentMethod, setScreen, setSelDateIdx, setSelSlot, setSelStaff,
  setSelectedOffer, setStaffSpecFilter, setUseWallet, slots, slotsLoading, staffSpecFilter,
  staffSpecs, storeOffers, toggleService, totalServiceDuration, totalServicePrice,
  upiEnabled, useWallet, visibleStaff, walletBalance
}) {
  const handleBookingBack = () => {
      if (selSlot) {
        setSelSlot(null);
      } else if (needsStaff && selStaff) {
        setSelStaff(null);
      } else if (selDateIdx > 0) {
        setSelDateIdx(0);
      } else {
        setScreen("detail");
      }
    };
    return (
      <div key="booking" className="screen-enter" style={{ minHeight:"100vh", background:C.bg, fontFamily:"'Nunito',sans-serif", paddingBottom:110 }}>
        <TopBar title="Book a Slot" sub={selStore.name} onBack={handleBookingBack} />
      <div style={{ padding:"16px" }}>
        <BookingStepper current={bookingStep} steps={bookingSteps} />
        <Card>
          <StepLabel n={1} label="Select Service(s)" />
          {selStore.services?.map((s,i) => {
            const isSelected = selServices.some(x => x.name === s.name);
            return (
              <div key={i} onClick={() => toggleService(s)} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:13, borderRadius:13, marginBottom:8, cursor:"pointer", background:isSelected?C.pri+"15":C.inputBg, border:`2px solid ${isSelected?C.pri:"#E8ECF5"}` }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  {isSelected ? <CheckCircle size={20} color={C.pri} /> : <Circle size={20} color="#D0D4E0" />}
                  <div>
                    <span style={{ fontSize:14, fontWeight:800, color:C.text }}>{s.name}</span>
                    <div style={{ display:"flex", alignItems:"center", gap:4, marginTop:2 }}>
                      <Clock size={11} color={C.muted} />
                      <span style={{ fontSize:11, color:C.muted }}>{s.duration} min</span>
                    </div>
                  </div>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:1 }}>
                  {s.isPriceVariable ? (
                    <span style={{ fontSize:11, fontWeight:800, color:"#92610A", background:C.acc+"22", padding:"3px 8px", borderRadius:8 }}>On Inspection</span>
                  ) : (
                    <>
                      <IndianRupee size={13} color={C.pri} strokeWidth={2.5} />
                      <span style={{ fontSize:14, fontWeight:900, color:C.pri }}>{s.price}</span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
          {selServices.length > 1 && (
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:10, paddingTop:12, borderTop:"1.5px dashed #E8ECF5" }}>
              <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                <Clock size={13} color={C.text} />
                <span style={{ fontSize:13, fontWeight:800, color:C.text }}>{selServices.length} services · {totalServiceDuration} min total</span>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:1 }}>
                <IndianRupee size={14} color={C.pri} strokeWidth={2.5} />
                <span style={{ fontSize:16, fontWeight:900, color:C.pri }}>{totalServicePrice}</span>
              </div>
            </div>
          )}
        </Card>
        {needsStaff && (
          <Card>
            <StepLabel n={2} label="Select Doctor / Staff" />
            {staffSpecs.length > 2 && (
              <div style={{ display:"flex", gap:8, overflowX:"auto", paddingBottom:10, scrollbarWidth:"none" }}>
                {staffSpecs.map(spec => (
                  <button key={spec} onClick={() => setStaffSpecFilter(spec)} style={{ flexShrink:0, padding:"7px 14px", borderRadius:20, border:"none", cursor:"pointer", background:staffSpecFilter===spec?C.pri:C.inputBg, color:staffSpecFilter===spec?"#fff":C.muted, fontSize:12, fontWeight:800, fontFamily:"'Nunito',sans-serif" }}>
                    {spec}
                  </button>
                ))}
              </div>
            )}
            {visibleStaff.length === 0 ? (
              <p style={{ color:C.muted, textAlign:"center", padding:"16px 0", fontSize:13 }}>No staff found for this specialization</p>
            ) : visibleStaff.map(s => (
              <div key={s._id} onClick={() => { setSelStaff(s); setSelSlot(null); }} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:13, borderRadius:13, marginBottom:8, cursor:"pointer", background:selStaff?._id===s._id?C.pri+"15":C.inputBg, border:`2px solid ${selStaff?._id===s._id?C.pri:"#E8ECF5"}` }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <div style={{ width:38, height:38, borderRadius:12, background:C.pri+"18", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                    <Users size={17} color={C.pri} />
                  </div>
                  <div>
                    <span style={{ fontSize:14, fontWeight:800, color:C.text, display:"block" }}>{s.name}</span>
                    {s.specialization && <span style={{ fontSize:11, color:C.muted }}>{s.specialization}</span>}
                  </div>
                </div>
                {selStaff?._id===s._id && <CheckCircle size={18} color={C.green} />}
              </div>
            ))}
          </Card>
        )}
        <Card>
          <StepLabel n={needsStaff?3:2} label="Select Date" />
          <div style={{ display:"flex", gap:8, overflowX:"auto", paddingBottom:4 }}>
            {dates.map((d,i) => (
              <div key={i} onClick={() => {setSelDateIdx(i);setSelSlot(null);}} style={{ minWidth:54, textAlign:"center", padding:"11px 6px", borderRadius:14, cursor:"pointer", background:selDateIdx===i?`linear-gradient(135deg,${C.pri},#E0406A)`:C.inputBg, flexShrink:0 }}>
                <div style={{ fontSize:9, fontWeight:800, color:selDateIdx===i?"rgba(255,255,255,0.8)":C.muted }}>{i===0?"TODAY":DAY[getISTDay(d)]}</div>
                <div style={{ fontSize:20, fontWeight:900, color:selDateIdx===i?"#fff":C.text }}>{getISTDateNum(d)}</div>
                <div style={{ fontSize:9, color:selDateIdx===i?"rgba(255,255,255,0.7)":C.muted }}>{MON[getISTMonthIdx(d)]}</div>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <StepLabel n={needsStaff?4:3} label="Select Time Slot" />
          {selServices.length===0 ? (
            <div style={{ textAlign:"center", padding:"20px 0", display:"flex", flexDirection:"column", alignItems:"center", gap:8 }}>
              <Clock size={24} color={C.muted} />
              <p style={{ color:C.muted, fontSize:13 }}>Select at least one service first</p>
            </div>
          ) : needsStaff && !selStaff ? (
            <div style={{ textAlign:"center", padding:"20px 0", display:"flex", flexDirection:"column", alignItems:"center", gap:8 }}>
              <Users size={24} color={C.muted} />
              <p style={{ color:C.muted, fontSize:13 }}>Select a doctor / staff member first</p>
            </div>
          ) : (
            <>
              {!dayClosure.isWholeDayClosed && (
                <p style={{ fontSize:12, color:C.muted, marginBottom:12, fontWeight:700 }}>
                  {slots.filter(s => s.available).length} slots available
                </p>
              )}
              <SlotPicker
                slots={slots}
                selected={selSlot}
                onSelect={setSelSlot}
                loading={slotsLoading}
                isWholeDayClosed={dayClosure.isWholeDayClosed}
                closureReason={dayClosure.closureReason}
              />
            </>
          )}
        </Card>
        {err && <div style={{ background:C.red+"15", borderRadius:12, padding:12, marginBottom:14, display:"flex", gap:8, alignItems:"center" }}><AlertCircle size={16} color={C.red} /><p style={{ color:C.red, fontSize:12, fontWeight:700 }}>{err}</p></div>}
      </div>
      <div style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"var(--app-width)", padding:"12px 20px 24px", background:C.card, boxShadow:"0 -4px 20px rgba(0,0,0,0.08)" }}>
        {selServices.length>0 && selSlot && (() => {
          // Offer discount is computed the same way the backend will —
          // this is a client-side preview only; the actual charge is
          // always recalculated and enforced server-side at booking time.
          const applicableOffer = selectedOffer && storeOffers.find(o => o._id === selectedOffer);
          let offerDiscountPreview = 0;
          if (applicableOffer && totalServicePrice >= (applicableOffer.minBookingValue||0)) {
            // Mirrors computeOfferDiscount on the backend — when the
            // offer is scoped to specific services, the discount only
            // applies to those services' share of the total, not the
            // whole combined booking. This is a preview only (the
            // backend recomputes and enforces the real charge), but it
            // needs to match what the backend will actually do or the
            // customer sees one price here and gets charged another.
            const isRestricted = applicableOffer.applicableServices?.length > 0;
            const matchingServices = isRestricted
              ? selServices.filter(s => applicableOffer.applicableServices.includes(s.name))
              : selServices;
            const eligibleSubtotal = matchingServices.reduce((sum, s) => sum + s.price, 0);
            if (matchingServices.length > 0) {
              offerDiscountPreview = applicableOffer.discountType === "free"
                ? eligibleSubtotal
                : applicableOffer.discountType === "flat"
                  ? applicableOffer.discountValue
                  : Math.round(eligibleSubtotal * (applicableOffer.discountValue/100));
              if (applicableOffer.discountType==="percentage" && applicableOffer.maxDiscountAmount) {
                offerDiscountPreview = Math.min(offerDiscountPreview, applicableOffer.maxDiscountAmount);
              }
              offerDiscountPreview = Math.min(offerDiscountPreview, eligibleSubtotal);
            }
          }
          const priceAfterOffer = totalServicePrice - offerDiscountPreview;
          const walletDiscount = useWallet ? Math.min(walletBalance, priceAfterOffer) : 0;
          const finalPrice = priceAfterOffer - walletDiscount;
          return (
            <>
              {storeOffers.length > 0 && !hasVariablePriceSelected && (
                <div style={{ display:"flex", gap:8, overflowX:"auto", marginBottom:8, paddingBottom:2, scrollbarWidth:"none" }}>
                  {storeOffers.map(o => (
                    <button key={o._id} onClick={() => setSelectedOffer(id => id===o._id ? null : o._id)} style={{ flexShrink:0, display:"flex", alignItems:"center", gap:5, padding:"7px 12px", borderRadius:20, border:`1.5px solid ${selectedOffer===o._id?C.pri:"#E8ECF5"}`, background:selectedOffer===o._id?C.pri+"12":"#fff", cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}>
                      <Tag size={11} color={o.discountType==="free"?C.green:selectedOffer===o._id?C.pri:C.muted} />
                      <span style={{ fontSize:11, fontWeight:800, color:o.discountType==="free"?C.green:selectedOffer===o._id?C.pri:C.muted }}>{o.discountType==="free"?"FREE":o.discountType==="percentage"?`${o.discountValue}% OFF`:`₹${o.discountValue} OFF`}</span>
                    </button>
                  ))}
                </div>
              )}
              {walletBalance > 0 && !hasVariablePriceSelected && (
                <div onClick={() => setUseWallet(w => !w)} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8, padding:"8px 12px", background:useWallet?C.green+"12":C.inputBg, borderRadius:10, cursor:"pointer", border:`1.5px solid ${useWallet?C.green+"44":"#E8ECF5"}` }}>
                  <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                    <div style={{ width:18, height:18, borderRadius:"50%", background:useWallet?C.green:"#D0D4E0", display:"flex", alignItems:"center", justifyContent:"center" }}>
                      {useWallet && <CheckCircle size={12} color="#fff" fill="#fff" />}
                    </div>
                    <span style={{ fontSize:12, fontWeight:800, color:useWallet?C.green:C.muted }}>Use ₹{walletBalance} wallet credit</span>
                  </div>
                  {useWallet && <span style={{ fontSize:12, fontWeight:900, color:C.green }}>-₹{walletDiscount}</span>}
                </div>
              )}
              {hasVariablePriceSelected && (
                <div style={{ background:C.acc+"15", borderRadius:10, padding:"10px 14px", marginBottom:10, display:"flex", gap:8, alignItems:"flex-start" }}>
                  <AlertCircle size={14} color="#92610A" style={{ flexShrink:0, marginTop:1 }} />
                  <p style={{ fontSize:11, color:"#92610A", fontWeight:700, lineHeight:1.4 }}>This booking includes a service priced after inspection — final cost will be confirmed at the store. Wallet credit, offers, and online payment aren't available for this booking.</p>
                </div>
              )}
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10, padding:"0 4px" }}>
                <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                  <Wrench size={13} color={C.muted} />
                  <span style={{ fontSize:13, color:C.muted, fontWeight:700 }}>{selServices.map(s=>s.name).join(" + ")}{selStaff?` · ${selStaff.name}`:""} · {selSlot}{slots.find(s=>s.time===selSlot)?.endTime ? ` – ${slots.find(s=>s.time===selSlot).endTime}` : ""}</span>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:4 }}>
                  {(offerDiscountPreview>0 || walletDiscount>0) && <span style={{ fontSize:12, color:C.muted, textDecoration:"line-through" }}>₹{totalServicePrice}</span>}
                  <div style={{ display:"flex", alignItems:"center", gap:1 }}>
                    <IndianRupee size={13} color={C.pri} strokeWidth={2.5} />
                    <span style={{ fontSize:15, fontWeight:900, color:C.pri }}>{finalPrice}</span>
                  </div>
                </div>
              </div>
              {finalPrice > 0 && upiEnabled && !hasVariablePriceSelected && (
                <div style={{ display:"flex", gap:8, marginBottom:12 }}>
                  <button onClick={() => setPaymentMethod("cash")} style={{ flex:1, padding:"10px", borderRadius:12, border:`1.5px solid ${paymentMethod==="cash"?C.pri:"#E8ECF5"}`, background:paymentMethod==="cash"?C.pri+"10":"#fff", cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}>
                    <p style={{ fontSize:12, fontWeight:800, color:paymentMethod==="cash"?C.pri:C.muted }}>Pay at Store</p>
                  </button>
                  <button onClick={() => setPaymentMethod("upi")} style={{ flex:1, padding:"10px", borderRadius:12, border:`1.5px solid ${paymentMethod==="upi"?C.pri:"#E8ECF5"}`, background:paymentMethod==="upi"?C.pri+"10":"#fff", cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}>
                    <p style={{ fontSize:12, fontWeight:800, color:paymentMethod==="upi"?C.pri:C.muted }}>Pay Online (UPI)</p>
                  </button>
                </div>
              )}
            </>
          );
        })()}
        <Btn onClick={book} disabled={!(selServices.length>0&&selSlot)||(needsStaff&&!selStaff)||loading}>
          {loading?"Booking...":(needsStaff&&!selStaff)?"Select a doctor / staff":(selServices.length>0&&selSlot)?"Confirm Booking":"Select service & time slot"}
        </Btn>
      </div>
    </div>
  );
}
