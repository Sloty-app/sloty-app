import { ChevronDown, ChevronRight, Clock, Flame, History as HistoryIcon, MapPin, Search, Sparkles, Star, TrendingUp, X } from "lucide-react";
import { Suspense } from "react";
import { BookingAssistant, RECENT_KEY, TRENDING_SEARCHES, getSearchSuggestions } from "./customerShared";
import { BottomNav, Loader } from "../../components/UI";
import { C, GROUPS, getCat } from "../../constants";
import CategoryIllustration from "../../components/CategoryArt";
import { OffersCarousel, StoreRail } from "../../components/HomeSections";
import StoreCard from "../../components/StoreCard";
import { formatDistance, haversineKm } from "../../utils/geo";
import { getISTDateString } from "../../utils/date";

export default function HomeScreen({
  BOTTOM_TABS, ToastEl, activeQueuePill, closeAssistant, commitSearch, favoriteIds,
  fetchStores, handleSelectStore, loading, myBookings, myLocation, onNavChange,
  openBooking, queueAhead, recentSearches, search, searchPrompt, selCat, setFilter,
  setRecentSearches, setScreen, setSearch, setSelCat, setSelGroup, setShowAssistant,
  setShowLocPicker, setShowSearchSuggestions, setTab, shareStore, showAssistant,
  showSearchSuggestions, storeOffersMap, stores, storesByArea, tab, toggleFavorite, user,
  userArea, userCity
}) {
  return (
    <div key="home" className="screen-enter desk-wide" style={{ minHeight:"100vh", background:C.bg, fontFamily:"'Nunito',sans-serif", paddingBottom:100 }}>
      {ToastEl}
      <div style={{ background:`linear-gradient(135deg,${C.pri} 0%,${C.priDark} 100%)`, padding:"48px 20px 20px", borderBottomLeftRadius:36, borderBottomRightRadius:36 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
          <div>
            <button onClick={() => setShowLocPicker(true)} style={{ background:"rgba(255,255,255,0.18)", border:"none", borderRadius:20, padding:"5px 14px", color:"rgba(255,255,255,0.9)", fontSize:12, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", gap:6, marginBottom:6 }}>
              <MapPin size={13} color="rgba(255,255,255,0.9)" />
              {userArea?`${userArea}, ${userCity}`:userCity||"Set Location"}
              <ChevronDown size={13} color="rgba(255,255,255,0.7)" />
            </button>
            <p style={{ fontSize:12, color:"rgba(255,255,255,0.7)", marginBottom:1 }}>Good day,</p>
            <h1 style={{ fontSize:22, fontWeight:900, color:"#fff", textShadow:"0 2px 8px rgba(0,0,0,0.18)" }}>{user.name?.split(" ")[0]}</h1>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
          <button onClick={() => setShowAssistant(true)} aria-label="Ask Sloty Assistant" className="pressable" style={{ display:"flex", alignItems:"center", gap:6, height:38, padding:"0 13px", borderRadius:20, background:"rgba(255,255,255,0.22)", border:"1.5px solid rgba(255,255,255,0.4)", color:"#fff", fontSize:13, fontWeight:800, cursor:"pointer", fontFamily:"'Nunito',sans-serif" }}>
            <Sparkles size={15} color="#fff" /> Ask AI
          </button>
          <div onClick={() => {setTab("profile");setScreen("home");}} style={{ width:46, height:46, borderRadius:"50%", background:"rgba(255,255,255,0.2)", border:"2px solid rgba(255,255,255,0.4)", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", color:"#fff", fontWeight:900, fontSize:18 }}>
            {user.name?.charAt(0).toUpperCase()}
          </div>
          </div>
        </div>
        <div className="search-wrap" style={{ position:"relative" }}>
          <div style={{ background:C.card, borderRadius:16, padding:"13px 18px", display:"flex", gap:14, alignItems:"center", boxShadow:"0 8px 32px rgba(0,0,0,0.15)", position:"relative" }}>
            <Search size={18} color={C.muted} />
            <div style={{ flex:1, position:"relative", minWidth:0 }}>
              {/* Rotating placeholder — a real placeholder attribute can't
                  animate, so this is an overlay that swaps every few seconds
                  and only shows while the field is empty. */}
              {!search && (
                <span key={searchPrompt.key} className="placeholder-in" style={{ position:"absolute", left:0, top:"50%", transform:"translateY(-50%)", fontSize:14, color:C.muted, pointerEvents:"none", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", maxWidth:"100%" }}>
                  Search for "{searchPrompt.term}"
                </span>
              )}
              <input
                value={search}
                onChange={e=>setSearch(e.target.value)}
                onFocus={()=>setShowSearchSuggestions(true)}
                onBlur={()=>setTimeout(()=>setShowSearchSuggestions(false), 150)}
                onKeyDown={e=>{ if(e.key==="Enter") commitSearch(search); }}
                aria-label="Search stores and services"
                style={{ width:"100%", border:"none", fontSize:14, color:C.text, outline:"none", background:"transparent", fontFamily:"'Nunito',sans-serif" }}
              />
            </div>
            {search && <div onClick={()=>setSearch("")} style={{ cursor:"pointer", display:"flex" }}><X size={16} color={C.muted} /></div>}
          </div>
          {/* Recent + trending — shown the moment the field is focused,
              before anything is typed, so search never starts from a
              blank dropdown. */}
          {showSearchSuggestions && search.trim().length < 2 && (recentSearches.length > 0 || TRENDING_SEARCHES.length > 0) && (
            <div style={{ position:"absolute", top:"calc(100% + 6px)", left:0, right:0, background:C.card, borderRadius:16, boxShadow:"0 8px 28px rgba(0,0,0,0.18)", zIndex:20, padding:"12px 14px 14px" }}>
              {recentSearches.length > 0 && (
                <>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                    <p style={{ fontSize:10, fontWeight:900, color:C.muted, letterSpacing:1 }}>RECENT</p>
                    <span onMouseDown={e => { e.preventDefault(); setRecentSearches([]); try { localStorage.removeItem(RECENT_KEY); } catch {} }} style={{ fontSize:11, color:C.pri, fontWeight:800, cursor:"pointer" }}>Clear</span>
                  </div>
                  {recentSearches.map(r => (
                    <div key={r} onMouseDown={e => { e.preventDefault(); commitSearch(r); }} style={{ display:"flex", alignItems:"center", gap:10, padding:"9px 2px", cursor:"pointer" }}>
                      <HistoryIcon size={14} color={C.muted} />
                      <span style={{ fontSize:13, color:C.text, fontWeight:600 }}>{r}</span>
                    </div>
                  ))}
                </>
              )}
              <p style={{ fontSize:10, fontWeight:900, color:C.muted, letterSpacing:1, margin:`${recentSearches.length?10:0}px 0 8px` }}>TRENDING</p>
              <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                {TRENDING_SEARCHES.map(t => (
                  <span key={t} onMouseDown={e => { e.preventDefault(); commitSearch(t); }} style={{ display:"inline-flex", alignItems:"center", gap:5, fontSize:12, fontWeight:700, color:C.text, background:"#F3F4F9", padding:"7px 12px", borderRadius:20, cursor:"pointer" }}>
                    <TrendingUp size={12} color={C.priDark} /> {t}
                  </span>
                ))}
              </div>
            </div>
          )}
          {/* Search suggestions dropdown. Each suggestion uses
              onMouseDown (not onClick) with preventDefault — this stops
              the input from ever blurring in the first place when a
              suggestion is tapped, rather than racing a delayed blur
              against the tap. onClick alone was unreliable on touch
              devices: the input's blur could fire and hide this dropdown
              before the tap was ever processed as a click, so the
              suggestion visibly disappeared without doing anything. */}
          {showSearchSuggestions && search.trim().length >= 2 && (() => {
            const suggestions = getSearchSuggestions(search, stores);
            if (suggestions.length === 0) return null;
            return (
              <div style={{ position:"absolute", top:"calc(100% + 6px)", left:0, right:0, background:C.card, borderRadius:16, boxShadow:"0 8px 28px rgba(0,0,0,0.18)", zIndex:20, overflow:"hidden" }}>
                {suggestions.map((s,i) => (
                  <div
                    key={i}
                    onMouseDown={e => { e.preventDefault(); commitSearch(s.label); }}
                    style={{ display:"flex", alignItems:"center", gap:10, padding:"12px 16px", cursor:"pointer", borderBottom:i<suggestions.length-1?"1px solid #F0F2F8":"none" }}
                  >
                    <Search size={13} color={C.muted} />
                    <span style={{ fontSize:13, color:C.text, fontWeight:600, flex:1 }}>{s.label}</span>
                    {s.type!=="term" && (
                      <span style={{ fontSize:10, color:C.muted, fontWeight:700, textTransform:"uppercase", letterSpacing:0.5 }}>{s.type}</span>
                    )}
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Live turn tracker — the one thing only a queue app can show:
          today's active booking, how many are ahead, tap to open it. */}
      {(() => {
        const today = getISTDateString();
        const live = myBookings.find(b => b.date===today && b.status==='in_progress')
                  || myBookings.filter(b => b.date===today && b.status==='confirmed' && queueAhead[b._id] !== undefined).sort((x, y) => queueAhead[x._id] - queueAhead[y._id])[0]; // soonest turn first
        if (!live) return null;
        const going = live.status==='in_progress';
        const ahead = queueAhead[live._id];
        return (
          <div className="live-turn" onClick={() => setTab('bookings')} style={{ margin:'16px 16px 0', background:going?'#E3F8F0':'#F1ECFF', border:`1.5px solid ${going?'#9FE1CB':'#D9CCFB'}`, borderRadius:16, padding:'12px 14px', display:'flex', alignItems:'center', gap:12, cursor:'pointer' }}>
            <div style={{ width:40, height:40, borderRadius:12, background:going?C.green:C.pri, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              <Clock size={20} color='#fff' />
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              <p style={{ fontSize:14, fontWeight:900, color:C.text, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{going ? 'Your turn has started' : ahead===0 ? "You're next in line" : `${ahead} ${ahead===1?'person':'people'} ahead of you`}</p>
              <p style={{ fontSize:12, color:C.muted, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{live.store?.name} · {live.timeSlot}{live.tokenNumber ? ` · Token ${live.tokenNumber}` : ''}</p>
            </div>
            <ChevronRight size={18} color={C.muted} />
          </div>
        );
      })()}

      <div style={{ padding:"20px 0 0" }}>
        <div style={{ padding:"0 16px", marginBottom:14 }}>
          <h2 style={{ fontSize:17, fontWeight:900, color:C.text }}>What do you need?</h2>
        </div>
        {/* Grouped categories — each section heading is a group (Health,
            Mechanic & Repair, Beauty & Grooming), with the individual
            categories inside it shown as their own icons underneath. */}
        <div className="cat-groups">
        {GROUPS.map(group => (
          <div key={group.id} style={{ marginBottom:22 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, padding:"0 16px", marginBottom:14 }}>
              <group.Icon size={16} color={group.color} strokeWidth={2} />
              <h3 style={{ fontSize:14, fontWeight:900, color:C.text }}>{group.name}</h3>
            </div>
            <div className="cat-row" style={{ display:"flex", gap:12, overflowX:"auto", paddingLeft:16, paddingBottom:8, scrollbarWidth:"none" }}>
              {group.categoryIds.map(catId => {
                const cat = getCat(catId);
                const isActive = selCat?.id===cat.id;
                return (
                  <div key={cat.id} onClick={() => {setSelGroup(group);setSelCat(cat);setSearch("");setScreen("stores");fetchStores();}} style={{ flexShrink:0, display:"flex", flexDirection:"column", alignItems:"center", gap:8, cursor:"pointer" }}>
                    <div className="cat-art" style={{ width:96, height:96, display:"flex", alignItems:"center", justifyContent:"center", transition:"transform 0.2s var(--ease)", transform:isActive?"scale(1.08)":"none", filter:isActive?`drop-shadow(0 10px 14px ${cat.color}66)`:"drop-shadow(0 8px 10px rgba(30,20,60,0.16))" }}>
                      <CategoryIllustration categoryId={cat.id} size={92} />
                    </div>
                    <span style={{ fontSize:12, fontWeight:800, color:isActive?cat.color:C.text, textAlign:"center", width:96, lineHeight:1.35 }}>{cat.name}</span>
                  </div>
                );
              })}
              <div aria-hidden="true" style={{ flex:"0 0 4px" }} />{/* end spacer: padding-right is ignored at the end of a scrolling flex row */}
            </div>
          </div>
        ))}
        </div>

        {/* Swiggy/Zomato-style momentum before the full list: live
            deals first, then quick horizontal rails you can flick
            through, then everything. Each block hides itself when it
            has nothing to show. */}
        {!loading && stores.length > 0 && (() => {
          const withDist = stores.map(s => ({ ...s, distanceKm: myLocation && s.location?.lat ? haversineKm(myLocation.lat, myLocation.lng, s.location.lat, s.location.lng) : null }));
          const topRated = [...withDist].filter(s => s.rating >= 4.3).sort((a,b) => b.rating - a.rating).slice(0, 10);
          const openNow  = withDist.filter(s => s.isOpen).sort((a,b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)).slice(0, 10);
          const goAll = (f) => { setSelCat(null); setSelGroup(null); setFilter(f); setScreen("stores"); fetchStores(); };
          return (
            <>
              <OffersCarousel stores={withDist} offersMap={storeOffersMap} onSelect={handleSelectStore} />
              <StoreRail title="Top rated near you" icon={Star} iconColor="#F5A623" stores={topRated} offersMap={storeOffersMap} onSelect={handleSelectStore} onSeeAll={() => goAll("Top Rated")} />
              <StoreRail title="Open right now" icon={Flame} iconColor="#FF6B35" stores={openNow} offersMap={storeOffersMap} onSelect={handleSelectStore} onSeeAll={() => goAll("Open")} />
            </>
          );
        })()}

        <div style={{ padding:"8px 16px 0" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
            <h2 style={{ fontSize:17, fontWeight:900, color:C.text }}>All stores near you</h2>
            <span onClick={() => {setSelCat(null);setSelGroup(null);setScreen("stores");fetchStores();}} style={{ fontSize:12, color:C.pri, fontWeight:800, cursor:"pointer", display:"inline-flex", alignItems:"center", gap:2 }}>See all <ChevronRight size={14} /></span>
          </div>
          {loading ? <Loader skeleton /> : stores.length===0 ? (
            <div style={{ textAlign:"center", padding:"40px 20px" }}>
              <div style={{ width:64, height:64, borderRadius:20, background:C.pri+"15", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px" }}><Search size={28} color={C.pri} /></div>
              <p style={{ fontSize:15, fontWeight:800, color:C.text }}>No stores found in {userCity}</p>
              <p style={{ fontSize:13, color:C.muted, marginTop:8 }}>Try changing your location</p>
              <button onClick={() => setShowLocPicker(true)} style={{ marginTop:16, padding:"12px 24px", background:`linear-gradient(135deg,${C.pri},#E0406A)`, color:"#fff", border:"none", borderRadius:12, fontWeight:800, cursor:"pointer", fontFamily:"'Nunito',sans-serif", display:"inline-flex", alignItems:"center", gap:8 }}>
                <MapPin size={14} color="#fff" /> Change Location
              </button>
            </div>
          ) : Object.entries(storesByArea).slice(0,3).map(([area,areaStores]) => (
            <div key={area} className="store-grid store-group">
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:12, marginTop:4 }}>
                <MapPin size={14} color={C.pri} />
                <h3 style={{ fontSize:15, fontWeight:900, color:C.text }}>{area}</h3>
                <div style={{ flex:1, height:1, background:"#E8ECF5" }} />
                <span style={{ fontSize:11, color:C.muted }}>{areaStores.length} stores</span>
              </div>
              {areaStores.slice(0,2).map(store => (
                <StoreCard
                  key={store._id}
                  store={store}
                  onSelect={handleSelectStore}
                  onBook={openBooking}
                  isFavorite={favoriteIds.has(store._id)}
                  onToggleFavorite={toggleFavorite}
                  onShare={shareStore}
                  distanceLabel={formatDistance(store.distanceKm)}
                  offer={storeOffersMap[store._id]}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* fallback={null} — this is mounted unconditionally (so its chat
          history survives closing/reopening within the session, same as
          before lazy-loading), so a visible fallback would flash on
          every single home-screen load whether or not the assistant is
          ever opened. Nothing to show beats a stray spinner nobody asked
          for; if the chunk is still loading at the exact moment someone
          taps the launcher, they see nothing for a beat, not broken UI. */}
      <Suspense fallback={null}>
        <BookingAssistant open={showAssistant} onClose={closeAssistant} />
      </Suspense>

      <BottomNav tabs={BOTTOM_TABS} active={tab} onChange={onNavChange} activeBanner={activeQueuePill} />
    </div>
  );
}
