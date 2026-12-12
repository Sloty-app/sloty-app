import { History, IndianRupee, Wallet } from "lucide-react";
import { Badge, Btn, Card } from "../../components/UI";
import { C } from "../../constants";
import { SectionHeader } from "./ownerShared";

export default function PayoutsTab({
  payoutBalance, payoutErr, payoutHistory, payoutLoading, payoutMsg, requestPayout,
  requestingPayout
}) {
  return (
    <div style={{ padding:20 }}>
      <Card>
        <div style={{ textAlign:"center", padding:"12px 0" }}>
          <div style={{ width:56, height:56, borderRadius:"50%", background:C.pri+"15", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 12px" }}>
            <Wallet size={26} color={C.pri} />
          </div>
          <p style={{ fontSize:12, color:C.muted, fontWeight:700, marginBottom:4 }}>Available to withdraw</p>
          <p style={{ fontSize:32, fontWeight:900, color:C.text, marginBottom:16 }}>₹{payoutLoading ? "..." : payoutBalance}</p>

          {payoutMsg && <p style={{ color:C.green, fontSize:12, fontWeight:700, marginBottom:12 }}>{payoutMsg}</p>}
          {payoutErr && <p style={{ color:C.red, fontSize:12, fontWeight:700, marginBottom:12 }}>{payoutErr}</p>}

          <Btn onClick={requestPayout} disabled={requestingPayout || payoutBalance <= 0 || payoutHistory.some(h=>h.status==="requested")}>
            {requestingPayout ? "Requesting..." : payoutHistory.some(h=>h.status==="requested") ? "Payout Already Requested" : payoutBalance <= 0 ? "Nothing to Withdraw Yet" : "Request Payout"}
          </Btn>
          <p style={{ fontSize:10, color:C.muted, marginTop:10, lineHeight:1.5 }}>
            This is UPI revenue collected through the app on your behalf. Requesting a payout notifies us to transfer it to your bank account — this may take 1-2 business days.
          </p>
        </div>
      </Card>

      <Card>
        <SectionHeader icon={History} title="Payout History" />
        {payoutHistory.length === 0 ? (
          <p style={{ fontSize:12, color:C.muted, textAlign:"center", padding:"16px 0" }}>No payout requests yet.</p>
        ) : payoutHistory.map(h => (
          <div key={h._id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 0", borderTop:"1px solid #F0F2F8" }}>
            <div>
              <div style={{ display:"flex", alignItems:"center", gap:1 }}>
                <IndianRupee size={12} color={C.text} strokeWidth={2.5} />
                <span style={{ fontSize:14, fontWeight:800, color:C.text }}>{h.amount}</span>
              </div>
              <p style={{ fontSize:10, color:C.muted, marginTop:2 }}>{new Date(h.createdAt).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" })}</p>
            </div>
            <Badge color={h.status==="completed"?C.green:C.acc} text={h.status==="completed"?"Paid Out":"Requested"} />
          </div>
        ))}
      </Card>
    </div>
  );
}
