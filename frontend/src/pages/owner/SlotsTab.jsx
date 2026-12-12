import { Settings } from "lucide-react";
import { C } from "../../constants";
import { Loader } from "../../components/UI";
import { getISTDateNum, getISTDateString, getNext7Days } from "../../utils/date";
import { slotTimeToMinutes } from "./ownerShared";

export default function SlotsTab({
  bookings, gridDate, gridLoading, gridSlots, setGridDate, setShowManageSlots,
  setSlotBookings, today
}) {
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
        <h3 style={{ fontSize:16, fontWeight:900, color:C.text }}>Slots</h3>
        <span style={{ fontSize:12, color:C.muted }}>Tap a slot to see who's booked</span>
      </div>

      <button onClick={() => setShowManageSlots(true)} style={{ width:"100%", padding:"12px", marginBottom:16, background:C.pri+"10", color:C.pri, border:`1.5px solid ${C.pri}33`, borderRadius:14, fontWeight:800, fontSize:13, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
        <Settings size={14} /> Manage Slots — Blocked Dates & Break Times
      </button>

      {/* Date selector — next 7 days, matching the same window
          the Bookings tab already fetches, so switching dates
          here never needs a separate range fetch. */}
      <div style={{ display:"flex", gap:8, overflowX:"auto", marginBottom:16, paddingBottom:4, scrollbarWidth:"none" }}>
        {getNext7Days().map(d => {
          const dateStr = getISTDateString(d);
          const isSelected = dateStr === gridDate;
          const isToday = dateStr === today;
          return (
            <button key={dateStr} onClick={() => setGridDate(dateStr)} style={{ flexShrink:0, display:"flex", flexDirection:"column", alignItems:"center", gap:2, padding:"10px 14px", borderRadius:14, border:`2px solid ${isSelected?C.pri:"#E8ECF5"}`, background:isSelected?C.pri:"#fff", cursor:"pointer", fontFamily:"'Nunito',sans-serif", minWidth:56 }}>
              <span style={{ fontSize:10, fontWeight:800, color:isSelected?"#fff":C.muted }}>{isToday ? "TODAY" : d.toLocaleDateString("en-IN",{weekday:"short", timeZone:"Asia/Kolkata"}).toUpperCase()}</span>
              <span style={{ fontSize:15, fontWeight:900, color:isSelected?"#fff":C.text }}>{getISTDateNum(d)}</span>
            </button>
          );
        })}
      </div>

      {gridLoading ? (
        <div style={{ textAlign:"center", padding:"40px 0" }}><Loader /></div>
      ) : gridSlots.length === 0 ? (
        <div style={{ textAlign:"center", padding:"40px 0" }}>
          <p style={{ color:C.muted, fontWeight:700 }}>No slots configured for this day</p>
        </div>
      ) : (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8, marginBottom:20 }}>
          {gridSlots.map(slot => {
            // Grid interval — the gap between consecutive slot
            // times (e.g. 30 min) — used below to give each grid
            // cell a real start/end range, not just a single point
            // in time.
            const gridIntervalMin = gridSlots.length > 1
              ? slotTimeToMinutes(gridSlots[1].time) - slotTimeToMinutes(gridSlots[0].time)
              : 30;
            const slotStart = slotTimeToMinutes(slot.time);
            const slotEnd = slotStart + gridIntervalMin;

            // Real overlap check, not exact-string matching — a
            // 60-minute service booked at 9:00 AM genuinely
            // occupies the 9:30 grid cell too, even though that
            // booking's own timeSlot field only ever says "9:00
            // AM". This is exactly what was making some booked
            // slots silently look Open, and taps on them show
            // nothing — this fixes both at the source.
            //
            // Only "confirmed"/"in_progress" actually hold the
            // slot — same rule the backend's own availability
            // check uses. Excluding just "cancelled" (as this used
            // to) left completed and no-show bookings still
            // showing their slot as booked/red forever, even
            // though the slot is genuinely free again the moment
            // the customer's done or didn't show — confirmed live
            // by completing one booking and no-showing another and
            // watching both stay stuck red here.
            const slotBookingsHere = bookings.filter(b => {
              if (b.date !== gridDate || !["confirmed","in_progress"].includes(b.status)) return false;
              const bStart = slotTimeToMinutes(b.timeSlot);
              const bEnd = bStart + (b.service?.duration || gridIntervalMin);
              return bStart < slotEnd && bEnd > slotStart;
            });
            // Backend's own isBooked flag (from the same overlap
            // logic, server-side) is trusted as the primary
            // signal — the cross-reference above is now just as
            // accurate, but keeping both means a mismatch would
            // still show the slot as booked with a fallback
            // message, rather than silently looking like Open.
            const isBooked = slot.isBooked || slotBookingsHere.length > 0;
            const bg = slot.isBlocked || slot.isBreak ? "#F0F2F8" : isBooked ? C.red+"12" : C.green+"12";
            const border = slot.isBlocked || slot.isBreak ? "#E8ECF5" : isBooked ? C.red+"33" : C.green+"33";
            const textColor = slot.isBlocked || slot.isBreak ? C.muted : isBooked ? C.red : C.green;
            return (
              <button
                key={slot.time}
                onClick={() => isBooked && setSlotBookings({ time: slot.time, bookings: slotBookingsHere })}
                style={{ padding:"10px 6px", borderRadius:12, border:`1.5px solid ${border}`, background:bg, cursor:isBooked?"pointer":"default", fontFamily:"'Nunito',sans-serif", textAlign:"center" }}
              >
                <p style={{ fontSize:12, fontWeight:800, color:textColor, marginBottom:2 }}>{slot.time}</p>
                <p style={{ fontSize:9, fontWeight:700, color:textColor }}>
                  {slot.isBlocked ? "Blocked" : slot.isBreak ? "Break" : isBooked ? (slotBookingsHere.length ? `${slotBookingsHere.length} booked` : "Booked") : "Open"}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
