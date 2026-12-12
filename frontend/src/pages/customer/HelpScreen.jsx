import { ChevronRight, ChevronUp, FileText, Mail, MessageCircle, Phone, Send } from "lucide-react";
import { Badge, BottomNav, BottomSheet, Btn, Card, Input, TopBar } from "../../components/UI";
import { C } from "../../constants";

export default function HelpScreen({
  BOTTOM_TABS, ToastEl, activeQueuePill, myTickets, onNavChange, openFaq, reportCategory,
  reportMessage, reportSubject, reportSubmitting, setOpenFaq, setReportCategory,
  setReportMessage, setReportSubject, setScreen, setShowReportForm, setTab, showReportForm,
  submitTicket, tab, upiEnabled
}) {
  return (
    <div key="help" className="screen-enter" style={{ minHeight:"100vh", background:C.bg, fontFamily:"'Nunito',sans-serif", paddingBottom:100 }}>
      {ToastEl}
      <TopBar title="Help & Support" sub="We're here to help" onBack={() => {setScreen("home");setTab("profile");}} />
      <div style={{ padding:16 }}>

        {/* Contact options */}
        <div style={{ display:"flex", gap:10, marginBottom:20 }}>
          <a href="tel:+918317588958" style={{ flex:1, textDecoration:"none" }}>
            <div style={{ background:C.card, borderRadius:16, padding:"16px 10px", textAlign:"center", boxShadow:"0 2px 10px rgba(0,0,0,0.05)" }}>
              <div style={{ width:36, height:36, borderRadius:12, background:C.green+"15", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 8px" }}>
                <Phone size={16} color={C.green} />
              </div>
              <p style={{ fontSize:11, fontWeight:800, color:C.text }}>Call Us</p>
            </div>
          </a>
          <a href="https://wa.me/918317588958" target="_blank" rel="noreferrer" style={{ flex:1, textDecoration:"none" }}>
            <div style={{ background:C.card, borderRadius:16, padding:"16px 10px", textAlign:"center", boxShadow:"0 2px 10px rgba(0,0,0,0.05)" }}>
              <div style={{ width:36, height:36, borderRadius:12, background:"#25D36615", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 8px" }}>
                <MessageCircle size={16} color="#25D366" />
              </div>
              <p style={{ fontSize:11, fontWeight:800, color:C.text }}>WhatsApp</p>
            </div>
          </a>
          <a href="mailto:support@sloty.app" style={{ flex:1, textDecoration:"none" }}>
            <div style={{ background:C.card, borderRadius:16, padding:"16px 10px", textAlign:"center", boxShadow:"0 2px 10px rgba(0,0,0,0.05)" }}>
              <div style={{ width:36, height:36, borderRadius:12, background:C.blue+"15", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 8px" }}>
                <Mail size={16} color={C.blue} />
              </div>
              <p style={{ fontSize:11, fontWeight:800, color:C.text }}>Email</p>
            </div>
          </a>
        </div>

        {/* Report a problem */}
        <button onClick={() => setShowReportForm(true)} style={{ width:"100%", padding:"15px", background:`linear-gradient(135deg,${C.pri},#C0304A)`, color:"#fff", border:"none", borderRadius:14, fontWeight:800, fontSize:14, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", justifyContent:"center", gap:8, marginBottom:24, boxShadow:`0 6px 20px ${C.pri}33` }}>
          <FileText size={16} /> Report a Problem
        </button>

        {/* My reported issues */}
        {myTickets.length > 0 && (
          <div style={{ marginBottom:24 }}>
            <h3 style={{ fontSize:14, fontWeight:900, color:C.text, marginBottom:12 }}>Your Reports</h3>
            {myTickets.map(t => (
              <Card key={t._id}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:6 }}>
                  <p style={{ fontSize:13, fontWeight:800, color:C.text, flex:1 }}>{t.subject}</p>
                  <Badge
                    color={t.status==="resolved"?C.green:t.status==="in_progress"?C.blue:C.acc}
                    text={t.status.replace("_"," ")}
                  />
                </div>
                <p style={{ fontSize:12, color:C.muted, marginBottom:6 }}>{t.message}</p>
                <p style={{ fontSize:10, color:C.muted }}>{new Date(t.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</p>
              </Card>
            ))}
          </div>
        )}

        {/* FAQ */}
        <h3 style={{ fontSize:14, fontWeight:900, color:C.text, marginBottom:12 }}>Frequently Asked Questions</h3>
        {[
          { q:"How do I cancel a booking?", a:"Go to My Bookings, find the confirmed booking, and tap \"Cancel Booking\". This isn't available once your service has started. If you paid online, any refund is credited to your Sloty Wallet — check the cancellation screen for the exact amount before confirming." },
          { q:"Can I change my slot instead of cancelling?", a:"Yes — on any confirmed booking, tap \"Change Slot\" to pick a different date or time at the same store, without losing your place or needing to cancel and rebook from scratch." },
          { q:"What is the OTP for?", a:"It's shown right after you book. Show it to the store staff when you arrive — they'll enter it to mark your service as started." },
          { q:"What does \"X people ahead of you\" mean?", a:"While you're confirmed for today, this updates live to show how many people are still waiting before your turn at that store." },
          { q:"Can I choose a specific doctor or staff member?", a:"Yes — for stores with multiple staff (like hospitals with several doctors), you'll see a \"Select Doctor / Staff\" step during booking, with their specialization shown." },
          { q:"How do I pay?", a: upiEnabled ? "You can pay directly at the store (cash or UPI, whatever they accept), or prepay online via UPI at checkout — whichever you prefer." : "Currently, payment is made directly at the store — cash or UPI, whatever they accept." },
          { q:"Why does a service show \"On Inspection\" instead of a price?", a:"Some services — like PPF for a car, or repairs needing specific spare parts — genuinely can't be priced without seeing the vehicle first. These are booked at Pay at Store only, and the store will confirm the exact price once they've had a look." },
          { q:"What happens if I miss my slot?", a:"It'll be marked as a no-show by the store. You can simply book a new slot whenever you're ready." },
          { q:"How do reviews work?", a:"After a completed visit, open My Bookings and tap \"Rate your experience\" to leave a star rating and comment." },
          { q:"How do I list my own store on Sloty?", a:"Go back to the welcome screen and choose \"I'm a Store Owner\" to register. Your store goes live once approved by our team." },
        ].map((item, i) => (
          <div key={i} style={{ background:C.card, borderRadius:14, marginBottom:8, overflow:"hidden", boxShadow:"0 2px 8px rgba(0,0,0,0.04)" }}>
            <button onClick={() => setOpenFaq(openFaq===i?null:i)} style={{ width:"100%", padding:"14px 16px", background:"none", border:"none", display:"flex", justifyContent:"space-between", alignItems:"center", cursor:"pointer", textAlign:"left" }}>
              <span style={{ fontSize:13, fontWeight:800, color:C.text, flex:1 }}>{item.q}</span>
              {openFaq===i ? <ChevronUp size={16} color={C.muted} /> : <ChevronRight size={16} color={C.muted} />}
            </button>
            {openFaq===i && (
              <div style={{ padding:"0 16px 14px" }}>
                <p style={{ fontSize:12, color:C.muted, lineHeight:1.6 }}>{item.a}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      <BottomSheet open={showReportForm} onClose={() => setShowReportForm(false)} title="Report a Problem">
        <div style={{ marginBottom:14 }}>
          <label style={{ fontSize:11, fontWeight:800, color:C.muted, letterSpacing:1, display:"block", marginBottom:6 }}>CATEGORY</label>
          <select value={reportCategory} onChange={e=>setReportCategory(e.target.value)} style={{ width:"100%", padding:"12px 14px", border:"2px solid #E8ECF5", borderRadius:12, fontSize:14, background:C.inputBg, color:C.text, fontFamily:"'Nunito',sans-serif", boxSizing:"border-box" }}>
            <option value="booking_issue">Booking Issue</option>
            <option value="payment_issue">Payment Issue</option>
            <option value="store_issue">Store / Service Issue</option>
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
        <Btn onClick={submitTicket} disabled={reportSubmitting}>
          {reportSubmitting ? "Submitting..." : <><Send size={15} style={{ marginRight:6, verticalAlign:"middle" }} /> Submit Report</>}
        </Btn>
      </BottomSheet>
      <BottomNav tabs={BOTTOM_TABS} active={tab} onChange={onNavChange} activeBanner={activeQueuePill} />
    </div>
  );
}
