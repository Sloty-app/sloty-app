// utils/slots.js
// Pure time and slot helpers used by the booking controller: no database
// access, so they can be unit-tested on their own.
const { getISTNow, getISTDateString, addDaysIST } = require("./date");

// Converts "9:00 AM" / "2:30 PM" style strings to minutes-since-midnight.
// Needed for real time-range math (e.g. does adding a service push this
// booking's actual end time past when the next booking starts) rather
// than comparing time strings alphabetically, which sorts incorrectly.
const timeToMinutes = (t) => {
  const [time, period] = t.split(" ");
  let [h, m] = time.split(":").map(Number);
  if (period === "PM" && h !== 12) h += 12;
  if (period === "AM" && h === 12) h = 0;
  return h * 60 + m;
};

// Minutes-since-midnight back to the "9:00 AM" / "2:30 PM" slot format.
const minutesToTime = (mins) => {
  const h = Math.floor(mins / 60), m = mins % 60;
  const dh = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${dh}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

// Customer-facing slots: back-to-back blocks exactly as long as the
// selected services, starting at opening time — 50 mins of services at a
// store opening 10:00 gives 10:00, 10:50, 11:40... A block that would run
// into a break is dropped and the next one starts when the break ends.
const generateServiceBlocks = (open, close, duration, breakRanges) => {
  const slots = [];
  const [oh, om] = open.split(":").map(Number);
  let t = oh * 60 + om;
  const [ch, cm] = close.split(":").map(Number);
  const closeTotal = ch * 60 + cm;
  if (!(duration > 0)) return slots; // a non-positive step would never reach closing time
  while (t + duration <= closeTotal) {
    const brk = breakRanges.find(r => t < r.end && t + duration > r.start);
    if (brk) { t = Math.max(brk.end, t + 1); continue; }
    slots.push(minutesToTime(t));
    t += duration;
  }
  return slots;
};

// The server-side twin of everything getAvailableSlots hides from the
// customer. That list is only a UI hint — a stale screen (slots loaded
// before the owner closed the day) or a direct API call could otherwise
// book a past time, a closed day, a blocked slot, or months ahead.
// Returns an error message, or null when the booking is allowed.
const bookingRuleError = (store, date, timeSlot, duration) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "") || !/^\d{1,2}:\d{2} (AM|PM)$/.test(timeSlot || "")) {
    return "Please pick a valid date and time slot.";
  }
  const start = timeToMinutes(timeSlot), end = start + duration;

  const today = getISTDateString();
  if (date < today) return "That date has already passed. Please pick another day.";
  if (date === today) {
    const now = getISTNow();
    if (start <= now.getUTCHours() * 60 + now.getUTCMinutes()) return "That time has already passed. Please pick a later slot.";
  }
  const maxDays = store.maxAdvanceBooking || 7;
  if (date > addDaysIST(maxDays)) return `${store.name} takes bookings up to ${maxDays} days ahead. Please pick an earlier date.`;

  const [openH, openM] = store.workingHours.open.split(":").map(Number);
  const [closeH, closeM] = store.workingHours.close.split(":").map(Number);
  if (start < openH * 60 + openM || end > closeH * 60 + closeM) {
    return `Selected services take ${duration} mins, which would exceed store closing time (${store.workingHours.close}). Please choose an earlier time.`;
  }

  const overlappingBreak = (store.breakTimes || []).find(b => {
    const [bh, bm] = b.open.split(":").map(Number);
    const [ch, cm] = b.close.split(":").map(Number);
    return start < ch * 60 + cm && end > bh * 60 + bm;
  });
  if (overlappingBreak) return `This slot overlaps store ${overlappingBreak.label || "Break"}. Please select another time.`;

  const blocked = (store.blockedSlots || []).find(b => b.date === date);
  if (blocked) {
    if (!blocked.slots?.length) return `${store.name} is closed on this date${blocked.reason ? ` (${blocked.reason})` : ""}. Please pick another day.`;
    const step = store.slotDuration || 30;
    if (blocked.slots.some(s => start < timeToMinutes(s) + step && end > timeToMinutes(s))) {
      return "The store has blocked this time. Please choose another slot.";
    }
  }
  return null;
};

const generateSlots = (open, close, interval, serviceDuration) => {
  const slots = [];
  if (!(interval > 0)) return slots;
  let [h, m] = open.split(":").map(Number);
  const [ch, cm] = close.split(":").map(Number);
  const closeTotal = ch * 60 + cm;
  const duration = serviceDuration || interval;
  // A slot is only offered if the service finishes at or before store closing time
  while (h * 60 + m + duration <= closeTotal) {
    const period = h >= 12 ? "PM" : "AM";
    const dh = h > 12 ? h - 12 : h === 0 ? 12 : h;
    const dm = m === 0 ? "00" : String(m).padStart(2, "0");
    slots.push(`${dh}:${dm} ${period}`);
    m += interval;
    if (m >= 60) { h += Math.floor(m / 60); m = m % 60; }
  }
  return slots;
};

// Combines a booking's date + time-slot string into an actual IST
// timestamp, so "hours until the slot" can be computed correctly
// regardless of whether the booking is today, tomorrow, or next week —
// a simple minutes-since-midnight comparison (fine for same-day
// reminders elsewhere in this codebase) wouldn't work here.
function getSlotDateTime(dateStr, timeSlot) {
  const [timePart, period] = timeSlot.split(" ");
  let [h, m] = timePart.split(":").map(Number);
  if (period === "PM" && h !== 12) h += 12;
  if (period === "AM" && h === 12) h = 0;
  return new Date(`${dateStr}T${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:00+05:30`);
}

module.exports = { timeToMinutes, minutesToTime, generateServiceBlocks, bookingRuleError, generateSlots, getSlotDateTime };
