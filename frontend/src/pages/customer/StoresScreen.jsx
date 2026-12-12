import { ArrowUpDown, List as ListIcon, Map as MapIconLucide, MapPin, Search, X } from "lucide-react";
import { Suspense } from "react";
import { BottomNav, EmptyState, Loader, StoreListSkeleton, TopBar } from "../../components/UI";
import { C, getCat } from "../../constants";
import StoreCard from "../../components/StoreCard";
import { StoreMapView } from "./customerShared";
import { formatDistance } from "../../utils/geo";

export default function StoresScreen({
  BOTTOM_TABS, ToastEl, activeQueuePill, ensureMyLocation, favoriteIds, fetchStores,
  filtStores, filter, handleSelectStore, loading, myLocation, onNavChange, openBooking,
  search, selCat, selGroup, setFilter, setScreen, setSearch, setSelCat, setSelGroup,
  setSelStore, setSortNearest, setTab, setViewMode, shareStore, sortNearest, sortedStores,
  storeOffersMap, storesByArea, tab, toggleFavorite, userArea, userCity, viewMode
}) {
  return (
    <div key="stores" className="screen-enter desk-wide" style={{ minHeight:"100vh", background:C.bg, fontFamily:"'Nunito',sans-serif", paddingBottom:100 }}>
      {ToastEl}
      <TopBar title={selCat?.name||selGroup?.name||"All Services"} sub={userArea||userCity||"Near You"} onBack={() => {setScreen("home");setTab("home");setSelCat(null);setSelGroup(null);setSearch("");}} />
      <div style={{ padding:"14px 16px 0" }}>
        <div className="search-wrap" style={{ background:C.card, borderRadius:14, padding:"12px 16px", display:"flex", gap:10, alignItems:"center", marginBottom:12, boxShadow:"0 2px 8px rgba(0,0,0,0.05)" }}>
          <Search size={16} color={C.muted} />
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search stores..." style={{ flex:1, border:"none", fontSize:13, outline:"none", background:"transparent", fontFamily:"'Nunito',sans-serif" }} />
          {search && <div onClick={()=>setSearch("")} style={{ display:"flex", cursor:"pointer" }}><X size={14} color={C.muted} /></div>}
        </div>
        {selGroup && (
          <div style={{ display:"flex", gap:8, overflowX:"auto", paddingBottom:10, scrollbarWidth:"none" }}>
            <button onClick={() => setSelCat(null)} style={{ flexShrink:0, padding:"7px 14px", borderRadius:20, border:`1.5px solid ${!selCat?selGroup.color:"#E8ECF5"}`, cursor:"pointer", background:!selCat?selGroup.color+"15":"#fff", color:!selCat?selGroup.color:C.muted, fontSize:12, fontWeight:800, fontFamily:"'Nunito',sans-serif" }}>
              All {selGroup.name}
            </button>
            {selGroup.categoryIds.map(catId => {
              const c = getCat(catId);
              const isActive = selCat?.id === catId;
              return (
                <button key={catId} onClick={() => setSelCat(c)} style={{ flexShrink:0, padding:"7px 14px", borderRadius:20, border:`1.5px solid ${isActive?selGroup.color:"#E8ECF5"}`, cursor:"pointer", background:isActive?selGroup.color+"15":"#fff", color:isActive?selGroup.color:C.muted, fontSize:12, fontWeight:800, fontFamily:"'Nunito',sans-serif" }}>
                  {c.name}
                </button>
              );
            })}
          </div>
        )}
        <div style={{ display:"flex", gap:8, overflowX:"auto", paddingBottom:8 }}>
          {["All","Open","Top Rated"].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{ flexShrink:0, padding:"7px 16px", borderRadius:20, border:"none", cursor:"pointer", background:filter===f?C.pri:"#fff", color:filter===f?"#fff":C.muted, fontSize:12, fontWeight:800, fontFamily:"'Nunito',sans-serif" }}>{f}</button>
          ))}
          <button onClick={async () => { if (!sortNearest) await ensureMyLocation(); setSortNearest(v=>!v); }} style={{ flexShrink:0, padding:"7px 16px", borderRadius:20, border:"none", cursor:"pointer", background:sortNearest?C.blue:"#fff", color:sortNearest?"#fff":C.muted, fontSize:12, fontWeight:800, fontFamily:"'Nunito',sans-serif", display:"flex", alignItems:"center", gap:5 }}>
            <ArrowUpDown size={12} /> Nearest First
          </button>
        </div>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
          <p style={{ fontSize:12, color:C.muted, fontWeight:700 }}>{filtStores.length} stores found</p>
          <div style={{ display:"flex", background:C.card, borderRadius:10, padding:3, boxShadow:"0 1px 4px rgba(0,0,0,0.06)" }}>
            <button onClick={() => setViewMode("list")} style={{ padding:"5px 10px", borderRadius:8, border:"none", cursor:"pointer", background:viewMode==="list"?C.pri:"transparent", color:viewMode==="list"?"#fff":C.muted, display:"flex", alignItems:"center", gap:4, fontSize:11, fontWeight:800, fontFamily:"'Nunito',sans-serif" }}>
              <ListIcon size={12} /> List
            </button>
            <button onClick={async () => { await ensureMyLocation(); setViewMode("map"); }} style={{ padding:"5px 10px", borderRadius:8, border:"none", cursor:"pointer", background:viewMode==="map"?C.pri:"transparent", color:viewMode==="map"?"#fff":C.muted, display:"flex", alignItems:"center", gap:4, fontSize:11, fontWeight:800, fontFamily:"'Nunito',sans-serif" }}>
              <MapIconLucide size={12} /> Map
            </button>
          </div>
        </div>
      </div>
      <div style={{ padding:"0 16px 16px" }}>
        {viewMode==="map" ? (
          <Suspense fallback={<Loader text="Loading map..." />}>
            <StoreMapView
              stores={sortedStores}
              userLocation={myLocation}
              onSelectStore={(s) => { setSelStore(s); setScreen("detail"); }}
            />
          </Suspense>
        ) : loading ? <StoreListSkeleton count={3} /> : filtStores.length===0 ? (
          <EmptyState
            icon={Search}
            title={search ? "No matching stores found" : "No stores in this category"}
            description={search ? `We couldn't find any results for "${search}". Try checking your spelling or searching for another service.` : "There are no stores listed under this category right now. Check back soon or explore all stores."}
            actionLabel={search || selCat || selGroup ? "Clear All Filters" : "Explore All Stores"}
            onAction={() => { setSearch(""); setSelCat(null); setSelGroup(null); fetchStores(); }}
          />
        ) : Object.entries(storesByArea).map(([area,areaStores]) => (
          <div key={area} className="store-grid store-group">
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10, marginTop:8 }}>
              <MapPin size={13} color={C.pri} />
              <h3 style={{ fontSize:14, fontWeight:900, color:C.text }}>{area}</h3>
              <div style={{ flex:1, height:1, background:"#E8ECF5" }} />
            </div>
            {areaStores.map(store => (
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
      <BottomNav tabs={BOTTOM_TABS} active={tab} onChange={onNavChange} activeBanner={activeQueuePill} />
    </div>
  );
}
