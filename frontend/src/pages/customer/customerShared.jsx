import { Star } from "lucide-react";
import { lazy } from "react";
import { C } from "../../constants";

// Lazy-loaded — each is a screen/modal most sessions never open (AI
// assistant, chat, referral, legal pages) or pulls in a large
// dependency only needed there (StoreMapView uses leaflet) — none of
// that belongs in the bundle every customer downloads just to see the
// home screen.
export const BookingAssistant = lazy(() => import("../../components/BookingAssistant"));

// Razorpay's checkout script, fetched once, the first time someone pays.
export let razorpayScript = null;

export const loadRazorpay = () => {
  if (window.Razorpay) return Promise.resolve();
  if (!razorpayScript) {
    razorpayScript = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.onload = () => resolve();
      s.onerror = () => { razorpayScript = null; s.remove(); reject(new Error("Razorpay failed to load")); };
      document.head.appendChild(s);
    });
  }
  return razorpayScript;
};

export const CustomerChatModal = lazy(() => import("../../components/CustomerChatModal"));

export const ReferralScreen = lazy(() => import("../../components/ReferralScreen"));

export const PrivacyPolicy = lazy(() => import("../PrivacyPolicy"));

export const TermsOfService = lazy(() => import("../TermsOfService"));

export const StoreMapView = lazy(() => import("../../components/StoreMapView"));

export const SEARCH_PROMPTS = ["haircut", "dentist", "bike service", "car wash", "beauty parlour", "eye check-up", "mobile repair", "blood test"];

export const TRENDING_SEARCHES = ["Haircut", "Dentist", "Bike Service", "Beauty Parlour", "Car Service"];

export const RECENT_KEY = "sloty-recent-searches";

export const loadRecents = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); } catch { return []; } };

export const InfoRow = ({ icon: Icon, text }) => text ? (
  <div style={{ display:"flex", alignItems:"center", gap:8, marginTop:5 }}>
    <Icon size={13} color={C.muted} />
    <span style={{ fontSize:12, color:C.muted }}>{text}</span>
  </div>
) : null;

export const StepLabel = ({ n, label }) => (
  <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:14 }}>
    <div style={{ width:28, height:28, borderRadius:"50%", background:`linear-gradient(135deg,${C.pri},#C0304A)`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
      <span style={{ color:"#fff", fontSize:13, fontWeight:900 }}>{n}</span>
    </div>
    <h3 style={{ fontSize:14, fontWeight:900, color:C.text, margin:0 }}>{label}</h3>
  </div>
);

/* ── Tappable star rating row, used in the review bottom sheet ── */
export const StarRow = ({ value, onChange, size = 38 }) => (
  <div style={{ display:"flex", justifyContent:"center", gap:8, margin:"6px 0 18px" }}>
    {[1,2,3,4,5].map(n => (
      <button
        key={n}
        onClick={() => onChange(n)}
        style={{ background:"none", border:"none", padding:4, cursor:"pointer", lineHeight:0 }}
        aria-label={`${n} star${n>1?"s":""}`}
      >
        <Star
          size={size}
          color={n<=value ? C.acc : "#E8ECF5"}
          fill={n<=value ? C.acc : "none"}
          strokeWidth={1.6}
        />
      </button>
    ))}
  </div>
);

// Search term → { categories, keywords } mapping. Plain substring
// matching alone misses obvious cases — "dental" never literally
// appears inside "Dentist", and a single service like "Oil Change"
// realistically applies to BOTH bike and car mechanics, not just
// whichever store happens to name a service that exact way. When the
// user's search matches (or is matched by) a key here, we broaden the
// search to also accept stores in the listed categories, and match
// against the wider set of related keywords — not just the literal
// typed string. Falls back to plain substring matching for anything
// not covered here (e.g. searching an actual store name directly).
export const SEARCH_SYNONYMS = {
  dental:      { categories:["dentist"],                          keywords:["dentist","dental","teeth","tooth","braces","root canal"] },
  dentist:     { categories:["dentist"],                          keywords:["dentist","dental","teeth","tooth"] },
  teeth:       { categories:["dentist"],                          keywords:["dentist","dental","teeth","tooth"] },
  tooth:       { categories:["dentist"],                          keywords:["dentist","dental","teeth","tooth"] },
  "oil change":{ categories:["mechanic_bike","mechanic_car"],     keywords:["oil","service","engine","mechanic"] },
  oil:         { categories:["mechanic_bike","mechanic_car"],     keywords:["oil","service","engine"] },
  mechanic:    { categories:["mechanic_bike","mechanic_car"],     keywords:["mechanic","service","repair"] },
  service:     { categories:["mechanic_bike","mechanic_car"],     keywords:["service","oil","repair","mechanic"] },
  bike:        { categories:["mechanic_bike"],                    keywords:["bike","motorcycle","scooter","two wheeler"] },
  motorcycle:  { categories:["mechanic_bike"],                    keywords:["bike","motorcycle","scooter"] },
  car:         { categories:["mechanic_car"],                     keywords:["car","vehicle","auto","four wheeler"] },
  vehicle:     { categories:["mechanic_car"],                     keywords:["car","vehicle","auto"] },
  haircut:     { categories:["salon","unisex_salon"],              keywords:["haircut","hair","salon","barber","trim"] },
  hair:        { categories:["salon","beauty_parlour","unisex_salon"], keywords:["hair","haircut","salon","styling"] },
  barber:      { categories:["salon"],                            keywords:["barber","haircut","salon","shave"] },
  shave:       { categories:["salon"],                            keywords:["shave","barber","salon"] },
  unisex:      { categories:["unisex_salon"],                      keywords:["unisex","salon","hair","styling"] },
  facial:      { categories:["beauty_parlour","salon"],           keywords:["facial","beauty","skin","parlour"] },
  beauty:      { categories:["beauty_parlour"],                   keywords:["beauty","parlour","facial","makeup"] },
  makeup:      { categories:["beauty_parlour"],                   keywords:["makeup","beauty","parlour"] },
  eye:         { categories:["optician"],                         keywords:["eye","optician","vision","glasses","spectacles"] },
  vision:      { categories:["optician"],                         keywords:["eye","optician","vision","glasses"] },
  glasses:     { categories:["optician"],                         keywords:["glasses","optician","eye","spectacles"] },
  doctor:      { categories:["doctor"],                           keywords:["doctor","clinic","physician","consultation"] },
  clinic:      { categories:["doctor"],                           keywords:["doctor","clinic","consultation"] },
  physician:   { categories:["doctor"],                           keywords:["doctor","physician","clinic"] },
  mobile:      { categories:["mobile_repair"],                    keywords:["mobile","phone","repair","screen"] },
  phone:       { categories:["mobile_repair"],                    keywords:["mobile","phone","repair","screen"] },
  screen:      { categories:["mobile_repair"],                    keywords:["screen","mobile","phone","repair"] },
  lab:         { categories:["medical_lab"],                      keywords:["lab","test","blood","medical","pathology"] },
  test:        { categories:["medical_lab"],                      keywords:["lab","test","blood","medical"] },
  blood:       { categories:["medical_lab"],                      keywords:["blood","lab","test"] },
};

/** Expands a raw search query into a broader set of category ids and
 *  keywords to match against, using SEARCH_SYNONYMS. Checks both
 *  directions — the query containing a known key, or a known key
 *  containing the query (so partial typing like "dent" while typing
 *  toward "dental" still finds the right expansion as the user types). */
export function expandSearchQuery(query) {
  const q = query.toLowerCase().trim();
  if (!q) return { categories:[], keywords:[] };
  const categories = new Set();
  const keywords = new Set([q]);
  for (const [key, expansion] of Object.entries(SEARCH_SYNONYMS)) {
    if (key.includes(q) || q.includes(key)) {
      expansion.categories.forEach(c => categories.add(c));
      expansion.keywords.forEach(k => keywords.add(k));
    }
  }
  return { categories: [...categories], keywords: [...keywords] };
}

/** Builds a short list of "did you mean" style suggestions as the
 *  customer types — drawing from known search terms (SEARCH_SYNONYMS
 *  keys, so typing "dent" surfaces "dental" before they finish typing
 *  it), plus real store names and real service names from whatever's
 *  currently loaded. Capped at 6 so the dropdown never overwhelms the
 *  small mobile screen. Requires at least 2 characters, so it doesn't
 *  fire on every single keystroke starting from nothing. */
export function getSearchSuggestions(query, stores) {
  const q = query.toLowerCase().trim();
  if (q.length < 2) return [];

  const suggestions = [];
  const seen = new Set();
  const add = (label, type) => {
    const key = label.toLowerCase();
    if (seen.has(key) || key === q) return; // skip exact match of what's already typed
    seen.add(key);
    suggestions.push({ label, type });
  };

  // Known search terms — prioritized first, since these are curated
  // and most likely to lead to a genuinely useful result.
  Object.keys(SEARCH_SYNONYMS).forEach(term => {
    if (term.startsWith(q)) add(term, "term");
  });

  // Real store names currently loaded
  stores.forEach(s => {
    if (s.name?.toLowerCase().includes(q)) add(s.name, "store");
  });

  // Real service names currently loaded
  stores.forEach(s => {
    (s.services || []).forEach(svc => {
      if (svc.name?.toLowerCase().includes(q)) add(svc.name, "service");
    });
  });

  return suggestions.slice(0, 6);
}
