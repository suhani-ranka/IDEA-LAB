import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AIAssistantWidget from './components/AIAssistantWidget';
import LiveNotificationBanner from './components/LiveNotificationBanner';

import HomePage from './pages/HomePage';
import AuthPage from './pages/AuthPage';
import MenuPage from './pages/MenuPage';
import FoodDetailPage from './pages/FoodDetailPage';
import BookTablePage from './pages/BookTablePage';
import LiveQueuePage from './pages/LiveQueuePage';
import RecommendationsPage from './pages/RecommendationsPage';
import QrSmartMenuPage from './pages/QrSmartMenuPage';
import ProfilePage from './pages/ProfilePage';
import MyBookingsPage from './pages/MyBookingsPage';
import FeedbackPage from './pages/FeedbackPage';

import OwnerLoginPage from './pages/owner/OwnerLoginPage';
import OwnerLayout from './pages/owner/OwnerLayout';
import OwnerDashboardPage from './pages/owner/OwnerDashboardPage';
import OwnerBookingsPage from './pages/owner/OwnerBookingsPage';
import OwnerTablesPage from './pages/owner/OwnerTablesPage';
import OwnerQueuePage from './pages/owner/OwnerQueuePage';
import OwnerMenuPage from './pages/owner/OwnerMenuPage';
import OwnerQrPage from './pages/owner/OwnerQrPage';
import OwnerFeedbackPage from './pages/owner/OwnerFeedbackPage';

function CustomerLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <LiveNotificationBanner />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <AIAssistantWidget />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <BrowserRouter>
            <Routes>
              {/* Customer Interface */}
              <Route element={<CustomerLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/menu" element={<MenuPage />} />
                <Route path="/menu/:id" element={<FoodDetailPage />} />
                <Route path="/book" element={<BookTablePage />} />
                <Route path="/queue" element={<LiveQueuePage />} />
                <Route path="/recommendations" element={<RecommendationsPage />} />
                <Route path="/qr-menu" element={<QrSmartMenuPage />} />
                <Route path="/qr-menu/:tableNumber" element={<QrSmartMenuPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/my-bookings" element={<MyBookingsPage />} />
                <Route path="/feedback" element={<FeedbackPage />} />
                <Route path="/owner/login" element={<OwnerLoginPage />} />
              </Route>

              {/* Separate Restaurant Owner / Admin Interface */}
              <Route path="/owner" element={<OwnerLayout />}>
                <Route path="dashboard" element={<OwnerDashboardPage />} />
                <Route path="bookings" element={<OwnerBookingsPage />} />
                <Route path="tables" element={<OwnerTablesPage />} />
                <Route path="queue" element={<OwnerQueuePage />} />
                <Route path="menu" element={<OwnerMenuPage />} />
                <Route path="qr" element={<OwnerQrPage />} />
                <Route path="feedback" element={<OwnerFeedbackPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
