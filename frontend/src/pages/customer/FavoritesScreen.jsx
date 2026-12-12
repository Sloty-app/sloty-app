import { Heart } from "lucide-react";
import { BottomNav, EmptyState, StoreListSkeleton, TopBar } from "../../components/UI";
import { C } from "../../constants";
import StoreCard from "../../components/StoreCard";

export default function FavoritesScreen({
  BOTTOM_TABS, ToastEl, activeQueuePill, favLoading, favStores, favoriteIds, fetchStores,
  handleSelectStore, onNavChange, openBooking, setScreen, setTab, shareStore,
  storeOffersMap, tab, toggleFavorite
}) {
  return (
    <div key="favorites" className="screen-enter desk-wide" style={{ minHeight:"100vh", background:C.bg, fontFamily:"'Nunito',sans-serif", paddingBottom:100 }}>
      {ToastEl}
      <TopBar title="My Favorites" sub={`${favStores.filter(s=>favoriteIds.has(s._id)).length} saved stores`} onBack={() => {setScreen("home");setTab("profile");}} />
      <div className="store-grid" style={{ padding:"16px" }}>
        {favLoading ? <StoreListSkeleton count={2} /> : favStores.filter(s=>favoriteIds.has(s._id)).length===0 ? (
          <EmptyState
            icon={Heart}
            title="No favorites yet"
            description="Tap the heart icon on any store to save it here for fast, one-tap bookings."
            actionLabel="Explore Stores"
            onAction={() => { setTab("home"); setScreen("stores"); fetchStores(); }}
          />
        ) : favStores.filter(s=>favoriteIds.has(s._id)).map(store => (
          <StoreCard
            key={store._id}
            store={store}
            onSelect={handleSelectStore}
            onBook={openBooking}
            isFavorite={favoriteIds.has(store._id)}
            onToggleFavorite={toggleFavorite}
            onShare={shareStore}
            offer={storeOffersMap[store._id]}
          />
        ))}
      </div>
      <BottomNav tabs={BOTTOM_TABS} active={tab} onChange={onNavChange} activeBanner={activeQueuePill} />
    </div>
  );
}
