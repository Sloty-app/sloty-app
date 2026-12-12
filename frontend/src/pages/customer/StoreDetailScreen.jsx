import { ArrowLeft, ChevronLeft, ChevronRight, Circle, Clock, Gift, Heart, Home, Image as ImageIcon, IndianRupee, MapPin, MessageCircle, Navigation, Percent, Phone, Share2, Users, X } from "lucide-react";
import { Suspense } from "react";
import { Btn, Card, Loader, StarRating } from "../../components/UI";
import { C, getCat } from "../../constants";
import { CustomerChatModal, InfoRow } from "./customerShared";
import { RatingPill } from "../../components/HomeSections";
import { formatDistance } from "../../utils/geo";
import { getDirectionsUrl, getStoreCover } from "../../utils/storeMedia";

export default function StoreDetailScreen({
  detailTab, favoriteIds, fetchStoreReviews, openBooking, photoViewerIdx, reviewsHasMore,
  reviewsLoading, reviewsPage, selStore, setDetailTab, setPhotoViewerIdx, setScreen,
  setShowChat, shareStore, showChat, storeOffers, storeReviews, swipeStartXRef,
  toggleFavorite
}) {
  return (
    <div key="detail" className="screen-enter" style={{ minHeight:"100vh", background:C.bg, fontFamily:"'Nunito',sans-serif", paddingBottom:90 }}>
      {/* Hero — full-bleed photo with the info card overlapping its
          bottom edge (Zomato's restaurant-page layout). The photo does
          the selling; the card carries the facts. */}
      <div style={{ height:260, backgroundImage:`url(${getStoreCover(selStore)})`, backgroundSize:"cover", backgroundPosition:"center", position:"relative" }}>
        <div style={{ position:"absolute", inset:0, background:"linear-gradient(to bottom, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.55) 100%)" }} />
        <button aria-label="Go back" onClick={() => setScreen("stores")} style={{ position:"absolute", top:46, left:16, background:"rgba(255,255,255,0.95)", border:"none", borderRadius:12, width:38, height:38, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 2px 8px rgba(0,0,0,0.15)", zIndex:2 }}>
          <ArrowLeft size={18} color="#1A1A2E" />
        </button>
        <div style={{ position:"absolute", top:46, right:16, display:"flex", gap:8, zIndex:2 }}>
          <button aria-label="Share this store" onClick={() => shareStore(selStore)} style={{ background:"rgba(255,255,255,0.95)", border:"none", borderRadius:12, width:38, height:38, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 2px 8px rgba(0,0,0,0.15)" }}>
            <Share2 size={17} color="#1A1A2E" />
          </button>
          <button aria-label="Toggle favorite" onClick={() => toggleFavorite(selStore)} style={{ background:"rgba(255,255,255,0.95)", border:"none", borderRadius:12, width:38, height:38, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 2px 8px rgba(0,0,0,0.15)" }}>
            <Heart size={18} color={favoriteIds.has(selStore._id) ? C.priDark : "#1A1A2E"} fill={favoriteIds.has(selStore._id) ? C.priDark : "none"} />
          </button>
        </div>
        {selStore.photos?.length > 1 && (
          <button onClick={() => setPhotoViewerIdx(0)} style={{ position:"absolute", bottom:44, right:16, background:"rgba(0,0,0,0.55)", backdropFilter:"blur(6px)", border:"none", borderRadius:10, padding:"6px 12px", display:"flex", alignItems:"center", gap:5, cursor:"pointer", zIndex:2 }}>
            <ImageIcon size={13} color="#fff" />
            <span style={{ color:"#fff", fontSize:12, fontWeight:800 }}>{selStore.photos.length} photos</span>
          </button>
        )}
      </div>

      {/* Overlapping identity card */}
      <div style={{ margin:"-32px 16px 0", position:"relative", zIndex:3 }}>
        <div style={{ background:C.card, borderRadius:20, padding:"16px 16px 14px", boxShadow:"0 10px 30px rgba(0,0,0,0.12)" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:10 }}>
            <div style={{ flex:1, minWidth:0 }}>
              <h2 style={{ fontSize:21, fontWeight:900, color:C.text, lineHeight:1.15 }}>{selStore.name}</h2>
              <p style={{ fontSize:12, color:C.muted, marginTop:4, fontWeight:700 }}>
                <span style={{ color:getCat(selStore.category).color }}>{getCat(selStore.category).name}</span>
                {" · "}{selStore.area ? `${selStore.area}, ` : ""}{selStore.city}
              </p>
            </div>
            <div style={{ textAlign:"right", flexShrink:0 }}>
              <RatingPill rating={selStore.rating} size="lg" />
              <p style={{ fontSize:10, color:C.muted, marginTop:4, fontWeight:700 }}>{selStore.totalReviews || 0} ratings</p>
            </div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:10, marginTop:12, flexWrap:"wrap" }}>
            <span style={{ display:"inline-flex", alignItems:"center", gap:5, background:selStore.isOpen?C.green+"18":"#F3F4F9", color:selStore.isOpen?"#0F8F5A":C.muted, fontSize:11, fontWeight:900, padding:"5px 10px", borderRadius:20 }}>
              <Circle size={7} color="currentColor" fill="currentColor" /> {selStore.isOpen ? "Open now" : "Closed"}
            </span>
            <span style={{ display:"inline-flex", alignItems:"center", gap:5, fontSize:12, color:C.muted, fontWeight:700 }}>
              <Clock size={12} /> {selStore.workingHours?.open} – {selStore.workingHours?.close}
            </span>
            {selStore.distanceKm != null && (
              <span style={{ display:"inline-flex", alignItems:"center", gap:5, fontSize:12, color:C.muted, fontWeight:700 }}>
                <MapPin size={12} /> {formatDistance(selStore.distanceKm)}
              </span>
            )}
          </div>
          <div style={{ display:"flex", gap:8, marginTop:14 }}>
            <a href={getDirectionsUrl(selStore)} target="_blank" rel="noreferrer" style={{ textDecoration:"none", flex:1 }}>
              <div className="pressable" style={{ padding:"11px", background:C.blue+"12", color:C.blue, border:`1.5px solid ${C.blue}33`, borderRadius:12, fontWeight:800, fontSize:12, display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
                <Navigation size={13} /> Directions
              </div>
            </a>
            <a href={`tel:${selStore.phone}`} style={{ textDecoration:"none", flex:1 }}>
              <div className="pressable" style={{ padding:"11px", background:C.green+"14", color:"#0F8F5A", border:`1.5px solid ${C.green}44`, borderRadius:12, fontWeight:800, fontSize:12, display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
                <Phone size={13} /> Call
              </div>
            </a>
            <button onClick={() => setShowChat(true)} className="pressable" style={{ flex:1, padding:"11px", background:C.pri+"12", color:C.pri, border:`1.5px solid ${C.pri}33`, borderRadius:12, fontWeight:800, fontSize:12, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:6, fontFamily:"'Nunito',sans-serif" }}>
              <MessageCircle size={13} /> Message
            </button>
          </div>
        </div>
      </div>

      {selStore.photos?.length > 1 && (
        <div style={{ display:"flex", gap:8, overflowX:"auto", padding:"14px 16px 0", scrollbarWidth:"none" }}>
          {selStore.photos.map((p,i) => (
            <img key={i} src={p} alt="" loading="lazy" onClick={() => setPhotoViewerIdx(i)} className="pressable" style={{ width:72, height:72, borderRadius:14, objectFit:"cover", flexShrink:0, cursor:"pointer", border:"2px solid #fff", boxShadow:"0 2px 8px rgba(0,0,0,0.1)" }} />
          ))}
        </div>
      )}
      <div style={{ padding:"16px 16px 100px" }}>
        {/* fallback={null} — same reasoning as BookingAssistant above:
            unconditionally mounted, so a visible fallback would flash on
            every store-detail visit regardless of whether chat is ever opened. */}
        <Suspense fallback={null}>
          <CustomerChatModal open={showChat} onClose={() => setShowChat(false)} store={selStore} />
        </Suspense>

        {/* Live deals stay above the tabs — they're the thing most
            likely to tip someone into booking, so they're never hidden
            behind a tap. */}
        {storeOffers.length > 0 && (
          <div style={{ marginBottom:14 }}>
            {storeOffers.map(o => (
              <div key={o._id} style={{ background:`linear-gradient(100deg,${C.pri}14,${C.priDark}0D)`, border:`1.5px dashed ${C.pri}55`, borderRadius:16, padding:"12px 14px", marginBottom:8, display:"flex", alignItems:"center", gap:12 }}>
                <div style={{ width:44, height:44, borderRadius:12, background:`linear-gradient(135deg,${C.pri},${C.priDark})`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  {o.discountType==="free" ? <Gift size={20} color="#fff" /> : o.discountType==="percentage" ? <Percent size={20} color="#fff" /> : <IndianRupee size={20} color="#fff" />}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <p style={{ fontSize:15, fontWeight:900, color:C.text }}>
                    {o.discountType==="free" ? "FREE" : o.discountType==="percentage" ? `${o.discountValue}% OFF` : `₹${o.discountValue} OFF`}
                    <span style={{ fontWeight:700, color:C.muted, fontSize:12 }}> · {o.title}</span>
                  </p>
                  <p style={{ fontSize:11, color:C.muted, marginTop:2 }}>
                    {o.description || "Applied automatically at checkout"}{o.minBookingValue > 0 ? ` · Min ₹${o.minBookingValue}` : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Services / Reviews / Info */}
        <div className="seg-tabs" style={{ marginBottom:14 }}>
          {[["services","Services"],["reviews",`Reviews${selStore.totalReviews?` (${selStore.totalReviews})`:""}`],["info","Info"]].map(([k,label]) => (
            <button key={k} className={detailTab===k?"active":undefined} onClick={() => { setDetailTab(k); if (k==="reviews" && storeReviews.length===0 && !reviewsLoading) fetchStoreReviews(selStore._id, 1); }}>{label}</button>
          ))}
        </div>

        {detailTab === "services" && (
          <div key="services" className="fade-in">
            {selStore.hasStaff && selStore.staff?.filter(s=>s.isActive).length > 0 && (
              <Card>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:12 }}>
                  <Users size={16} color={C.pri} />
                  <h3 style={{ fontSize:14, fontWeight:900, color:C.text }}>
                    {selStore.staff.filter(s=>s.isActive).length} {selStore.staff.filter(s=>s.isActive).length===1?"Specialist":"Specialists"} available
                  </h3>
                </div>
                <div style={{ display:"flex", gap:8, overflowX:"auto", scrollbarWidth:"none" }}>
                  {selStore.staff.filter(s=>s.isActive).map(s => (
                    <div key={s._id} style={{ flexShrink:0, background:C.inputBg, border:"1.5px solid #E8ECF5", borderRadius:12, padding:"8px 12px", display:"flex", alignItems:"center", gap:8 }}>
                      <div style={{ width:30, height:30, borderRadius:"50%", background:C.pri+"18", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:900, color:C.pri, fontSize:13 }}>
                        {s.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p style={{ fontSize:12, fontWeight:800, color:C.text, whiteSpace:"nowrap" }}>{s.name}</p>
                        {s.specialization && <p style={{ fontSize:10, color:C.muted, whiteSpace:"nowrap" }}>{s.specialization}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
            <Card style={{ padding:"4px 16px" }}>
              {selStore.services?.map((s,i) => (
                <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"13px 0", borderBottom:i<selStore.services.length-1?"1px solid #F0F2F8":"none" }}>
                  <div style={{ flex:1, minWidth:0 }}>
                    <p style={{ fontSize:14.5, fontWeight:800, color:C.text }}>{s.name}</p>
                    <p style={{ fontSize:11, color:C.muted, marginTop:3, display:"flex", alignItems:"center", gap:4 }}>
                      <Clock size={11} /> {s.duration} min{s.recurrenceDays ? ` · repeat every ${s.recurrenceDays} days` : ""}
                    </p>
                  </div>
                  {s.isPriceVariable ? (
                    <span style={{ fontSize:11, fontWeight:800, color:"#92610A", background:C.acc+"22", padding:"4px 9px", borderRadius:8, flexShrink:0 }}>On inspection</span>
                  ) : (
                    <span style={{ fontSize:15, fontWeight:900, color:C.text, flexShrink:0 }}>₹{s.price}</span>
                  )}
                </div>
              ))}
            </Card>
          </div>
        )}

        {detailTab === "reviews" && (
          <div key="reviews" className="fade-in">
            <Card>
              <div style={{ display:"flex", alignItems:"center", gap:14, paddingBottom:14, marginBottom:14, borderBottom:"1px solid #F0F2F8" }}>
                <div style={{ textAlign:"center" }}>
                  <p style={{ fontSize:34, fontWeight:900, color:C.text, lineHeight:1 }}>{selStore.rating || "–"}</p>
                  <div style={{ marginTop:6, display:"flex", justifyContent:"center" }}><StarRating rating={selStore.rating} size={13} /></div>
                </div>
                <div style={{ flex:1 }}>
                  <p style={{ fontSize:13, fontWeight:800, color:C.text }}>{selStore.totalReviews || 0} rating{selStore.totalReviews===1?"":"s"}</p>
                  <p style={{ fontSize:11, color:C.muted, marginTop:2 }}>From customers who booked through Sloty and completed their visit.</p>
                </div>
              </div>
              {reviewsLoading && storeReviews.length===0 ? (
                <Loader skeleton />
              ) : storeReviews.length > 0 ? (
                <>
                  {storeReviews.map((r,i) => (
                    <div key={r._id||i} style={{ paddingBottom:12, marginBottom:12, borderBottom: i<storeReviews.length-1?"1px solid #F0F2F8":"none" }}>
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4 }}>
                        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                          <div style={{ width:30, height:30, borderRadius:"50%", background:C.pri+"22", display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:900, color:C.pri }}>
                            {(r.name||"U").charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p style={{ fontSize:13, fontWeight:800, color:C.text }}>{r.name||"Customer"}</p>
                            {r.createdAt && <p style={{ fontSize:10, color:C.muted }}>{new Date(r.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</p>}
                          </div>
                        </div>
                        <RatingPill rating={r.rating} />
                      </div>
                      {r.comment && <p style={{ fontSize:12.5, color:"#3A4256", marginLeft:38, lineHeight:1.55 }}>{r.comment}</p>}
                    </div>
                  ))}
                  {reviewsHasMore && (
                    <button onClick={() => fetchStoreReviews(selStore._id, reviewsPage+1)} disabled={reviewsLoading} style={{ width:"100%", padding:"11px", background:"#F3F4F9", color:C.text, border:"none", borderRadius:12, fontWeight:800, fontSize:13, cursor:reviewsLoading?"not-allowed":"pointer", fontFamily:"'Nunito',sans-serif" }}>
                      {reviewsLoading ? "Loading..." : "Show more reviews"}
                    </button>
                  )}
                </>
              ) : (
                <p style={{ fontSize:12, color:C.muted, textAlign:"center", padding:"8px 0" }}>No reviews yet — be the first after your visit!</p>
              )}
            </Card>
          </div>
        )}

        {detailTab === "info" && (
          <div key="info" className="fade-in">
            <Card>
              <InfoRow icon={Home}   text={selStore.address} />
              <InfoRow icon={MapPin} text={`${selStore.area?selStore.area+", ":""}${selStore.city}${selStore.pincode?` – ${selStore.pincode}`:""}`} />
              <InfoRow icon={Phone}  text={selStore.phone} />
              <InfoRow icon={Clock}  text={`${selStore.workingHours?.open} – ${selStore.workingHours?.close} · ${(selStore.workingHours?.days||[]).join(", ")}`} />
              {selStore.description && <p style={{ fontSize:12.5, color:"#3A4256", lineHeight:1.6, marginTop:10 }}>{selStore.description}</p>}
            </Card>
          </div>
        )}
      </div>
      <div style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"var(--app-width)", padding:"12px 20px 24px", background:C.card, boxShadow:"0 -4px 20px rgba(0,0,0,0.08)" }}>
        <Btn onClick={() => openBooking(selStore)} disabled={!selStore.isOpen}>
          {selStore.isOpen?"Book a Slot":"Store is Closed"}
        </Btn>
      </div>

      {/* Full-screen photo viewer — tap a thumbnail or the count badge to
          open. Supports both tap-arrow navigation AND swipe gestures
          (drag left = next photo, drag right = previous), matching the
          familiar swipeable-gallery pattern from apps like Instagram. */}
      {photoViewerIdx !== null && selStore.photos?.length > 0 && (
        <div
          style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.95)", zIndex:300, display:"flex", flexDirection:"column" }}
          onTouchStart={e => { swipeStartXRef.current = e.touches[0].clientX; }}
          onTouchEnd={e => {
            if (swipeStartXRef.current === null) return;
            const deltaX = e.changedTouches[0].clientX - swipeStartXRef.current;
            const SWIPE_THRESHOLD = 50; // pixels — ignores small accidental drags/taps
            if (deltaX < -SWIPE_THRESHOLD && photoViewerIdx < selStore.photos.length - 1) {
              setPhotoViewerIdx(i => i + 1); // swiped left → next photo
            } else if (deltaX > SWIPE_THRESHOLD && photoViewerIdx > 0) {
              setPhotoViewerIdx(i => i - 1); // swiped right → previous photo
            }
            swipeStartXRef.current = null;
          }}
        >
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"46px 16px 12px" }}>
            <span style={{ color:"#fff", fontSize:13, fontWeight:800 }}>{photoViewerIdx+1} / {selStore.photos.length}</span>
            <button onClick={() => setPhotoViewerIdx(null)} style={{ background:"rgba(255,255,255,0.15)", border:"none", borderRadius:10, width:34, height:34, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}>
              <X size={18} color="#fff" />
            </button>
          </div>
          <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center", position:"relative" }}>
            {photoViewerIdx > 0 && (
              <button onClick={() => setPhotoViewerIdx(i => i-1)} style={{ position:"absolute", left:8, background:"rgba(255,255,255,0.15)", border:"none", borderRadius:"50%", width:38, height:38, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", zIndex:2 }}>
                <ChevronLeft size={20} color="#fff" />
              </button>
            )}
            <img src={selStore.photos[photoViewerIdx]} alt="" draggable={false} style={{ maxWidth:"100%", maxHeight:"100%", objectFit:"contain", userSelect:"none" }} />
            {photoViewerIdx < selStore.photos.length-1 && (
              <button onClick={() => setPhotoViewerIdx(i => i+1)} style={{ position:"absolute", right:8, background:"rgba(255,255,255,0.15)", border:"none", borderRadius:"50%", width:38, height:38, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", zIndex:2 }}>
                <ChevronRight size={20} color="#fff" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
