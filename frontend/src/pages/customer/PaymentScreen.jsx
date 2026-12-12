import { Clock, IndianRupee } from "lucide-react";
import { Btn } from "../../components/UI";
import { C } from "../../constants";

export default function PaymentScreen({
  completePayment, err, payingNow, paymentTimer, pendingPayment,
  switchPendingBookingToCash, switchingToCash
}) {
  return (
    <div style={{ minHeight:"100vh", background:C.bg, fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
      <div style={{ background:C.card, borderRadius:24, padding:28, width:"100%", maxWidth:380, textAlign:"center" }}>
        <div style={{ width:64, height:64, borderRadius:"50%", background:C.pri+"15", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px" }}>
          <IndianRupee size={28} color={C.pri} />
        </div>
        <div style={{ display:"inline-flex", alignItems:"center", gap:6, background:paymentTimer < 60 ? C.red+"15" : "#FFF3E0", color:paymentTimer < 60 ? C.red : "#B36B00", padding:"6px 14px", borderRadius:16, fontSize:12, fontWeight:800, margin:"6px 0 10px", border:`1px solid ${paymentTimer < 60 ? C.red+"33" : "#FF980033"}` }}>
          <Clock size={14} color={paymentTimer < 60 ? C.red : "#B36B00"} />
          Holding your slot: {Math.floor(paymentTimer / 60)}:{String(paymentTimer % 60).padStart(2, "0")}
        </div>
        <p style={{ fontSize:12, color:C.muted, marginBottom:4 }}>Complete your payment to confirm your booking.</p>
        <p style={{ fontSize:28, fontWeight:900, color:C.pri, margin:"14px 0" }}>₹{(pendingPayment.order.amount/100).toFixed(0)}</p>

        {pendingPayment.devMode && (
          <div style={{ background:C.acc+"15", borderRadius:12, padding:"10px 14px", marginBottom:16, textAlign:"left" }}>
            <p style={{ fontSize:11, color:"#B8860B", fontWeight:700 }}>
              DEV MODE — no real Razorpay account connected yet. This simulates a successful payment instead of charging anything real.
            </p>
          </div>
        )}

        {err && <p style={{ color:C.red, fontSize:12, fontWeight:700, marginBottom:12 }}>{err}</p>}

        <Btn onClick={completePayment} disabled={payingNow}>
          {payingNow ? "Processing..." : pendingPayment.devMode ? "Simulate Successful Payment" : "Pay Now"}
        </Btn>
        <button
          onClick={switchPendingBookingToCash}
          disabled={payingNow || switchingToCash}
          style={{ width:"100%", padding:"12px", marginTop:10, background:"transparent", border:"none", color:C.muted, fontWeight:700, fontSize:13, cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}
        >
          {switchingToCash ? "Switching..." : "Cancel — I'll pay at the store instead"}
        </button>
      </div>
    </div>
  );
}
