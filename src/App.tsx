import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { lazy, Suspense, useEffect } from 'react';
import { Footer, Header, PageNotFound, ScrollToTopBtn, CookieBanner, LiveChat, RequireAdmin, RequireGuest, ErrorBoundary } from './components';
import AppUpdateBanner from './components/AppUpdateBanner';

// ── Eagerly loaded (on every visit) ──────────────────────────────────────────
import Home from './pages/Home';

// ── Lazy-loaded page chunks ───────────────────────────────────────────────────
const RoomDetails    = lazy(() => import('./pages/RoomDetails'));
const RoomsPage      = lazy(() => import('./pages/RoomsPage'));
const CareersPage    = lazy(() => import('./pages/CareersPage'));
const Restaurant     = lazy(() => import('./pages/Restaurant'));
const DigitalMenu    = lazy(() => import('./pages/restaurant/DigitalMenu'));
const Meetings       = lazy(() => import('./pages/Meetings'));
const Spa            = lazy(() => import('./pages/Spa'));
const Contact        = lazy(() => import('./pages/Contact'));
const BookingPage    = lazy(() => import('./pages/BookingPage'));
const ComparePage    = lazy(() => import('./pages/ComparePage'));
const GuestLogin     = lazy(() => import('./pages/guest/GuestLogin'));
const GuestRegister  = lazy(() => import('./pages/guest/GuestRegister'));
const GuestDashboard = lazy(() => import('./pages/guest/GuestDashboard'));
const AdminLogin          = lazy(() => import('./pages/admin/AdminLogin'));
const AdminDashboard      = lazy(() => import('./pages/admin/AdminDashboard'));
const RestaurantDashboard = lazy(() => import('./pages/restaurant/RestaurantDashboard'));
const RestaurantLogin     = lazy(() => import('./pages/restaurant/RestaurantLogin'));

// ── Minimal fallback ──────────────────────────────────────────────────────────
function PageFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="flex gap-1.5">
        {[0, 1, 2].map(i => (
          <span key={i} className="w-2 h-2 rounded-full bg-accent/60 animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
      </div>
    </div>
  );
}

// ── Prefetch likely next pages after initial paint ───────────────────────────
function usePrefetch() {
  useEffect(() => {
    // After 2s idle, prefetch the most-visited pages
    const id = setTimeout(() => {
      import('./pages/RoomsPage');
      import('./pages/guest/GuestLogin');
    }, 2000);
    return () => clearTimeout(id);
  }, []);
}

function App() {
  usePrefetch();

  // Hide the HTML splash screen after React's first paint
  useEffect(() => {
    const hide = (window as any).__hideSplash;
    if (typeof hide === 'function') hide();
  }, []);

  return (
    <main>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          {/* Admin: isolated, no site header/footer */}
          <Route path="/admin/login" element={
            <ErrorBoundary>
              <Suspense fallback={<PageFallback />}><AdminLogin /></Suspense>
            </ErrorBoundary>
          } />
          <Route path="/admin/*" element={
            <RequireAdmin>
              <ErrorBoundary>
                <Suspense fallback={<PageFallback />}><AdminDashboard /></Suspense>
              </ErrorBoundary>
            </RequireAdmin>
          } />

          {/* Digital menu — public QR scan page: MUST be above /restaurant/* */}
          <Route path="/restaurant/table/:number" element={
            <Suspense fallback={<PageFallback />}><DigitalMenu /></Suspense>
          } />

          {/* Restaurant room/pool QR scan pages */}
          <Route path="/restaurant/room/:number" element={
            <Suspense fallback={<PageFallback />}><DigitalMenu /></Suspense>
          } />
          <Route path="/restaurant/pool/:zone" element={
            <Suspense fallback={<PageFallback />}><DigitalMenu /></Suspense>
          } />
          <Route path="/restaurant/display" element={
            <Suspense fallback={<PageFallback />}><DigitalMenu /></Suspense>
          } />

          {/* Restaurant manager login */}
          <Route path="/restaurant/login" element={
            <Suspense fallback={<PageFallback />}><RestaurantLogin /></Suspense>
          } />

          {/* Restaurant manager portal — all sub-routes handled inside RestaurantDashboard */}
          <Route path="/restaurant/menu"              element={<Navigate to="/restaurant-portal/menu"    replace />} />
          <Route path="/restaurant-portal/*" element={
            <ErrorBoundary>
              <Suspense fallback={<PageFallback />}><RestaurantDashboard /></Suspense>
            </ErrorBoundary>
          } />

          {/* Public restaurant info page — visible to all guests, with site header/footer */}
          <Route path="/restaurant" element={
            <div className="flex flex-col min-h-screen">
              <Header />
              <div className="flex-1">
                <Suspense fallback={<PageFallback />}><Restaurant /></Suspense>
              </div>
              <Footer />
              <ScrollToTopBtn />
              <LiveChat />
              <CookieBanner />
            </div>
          } />

          {/* Everything else: site Header + Footer */}
          <Route path="/*" element={
            <div className="flex flex-col min-h-screen">
              <AppUpdateBanner />
              <Header />
              <div className="flex-1">
                <ErrorBoundary>
                  <Suspense fallback={<PageFallback />}>
                    <Routes>
                      <Route path="/"           element={<Home />} />
                      <Route path="/rooms"      element={<RoomsPage />} />
                      <Route path="/room/:id"   element={<RoomDetails />} />
                      <Route path="/book/:id"   element={<BookingPage />} />
                      <Route path="/compare"    element={<ComparePage />} />
                      <Route path="/meetings"   element={<Meetings />} />
                      <Route path="/spa"        element={<Spa />} />
                      <Route path="/contact"    element={<Contact />} />
                      <Route path="/careers"    element={<CareersPage />} />
                      <Route path="/guest/login"    element={<GuestLogin />} />
                      <Route path="/guest/register" element={<GuestRegister />} />
                      <Route path="/guest/*"        element={
                        <RequireGuest>
                          <GuestDashboard />
                        </RequireGuest>
                      } />
                      <Route path="*"           element={<PageNotFound />} />
                    </Routes>
                  </Suspense>
                </ErrorBoundary>
              </div>
              <Footer />
              <ScrollToTopBtn />
              <LiveChat />
              <CookieBanner />
            </div>
          } />
        </Routes>
      </BrowserRouter>
    </main>
  );
}

export default App;
