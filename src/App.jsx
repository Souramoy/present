import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext.jsx';
import { PreferencesProvider } from './contexts/PreferencesContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Snowfall from './components/Snowfall.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import SendWishPage from './pages/SendWishPage.jsx';
import MailboxPage from './pages/MailboxPage.jsx';
import GiftsPage from './pages/GiftsPage.jsx';
import VillagePage from './pages/VillagePage.jsx';
import MarvelCardsPage from './pages/MarvelCardsPage.jsx';
import ArcadePage from './pages/ArcadePage.jsx';
import MemoriesPage from './pages/MemoriesPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AdminPage from './pages/AdminPage.jsx';

export default function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="relative flex min-h-screen flex-col">
            <Snowfall count={30} />
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/village" element={<VillagePage />} />
                <Route path="/marvel" element={<MarvelCardsPage />} />
                <Route path="/play" element={<ArcadePage />} />
                <Route path="/admin" element={<AdminPage />} />

                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/send"
                  element={
                    <ProtectedRoute>
                      <SendWishPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/mailbox"
                  element={
                    <ProtectedRoute>
                      <MailboxPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/gifts"
                  element={
                    <ProtectedRoute>
                      <GiftsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/memories"
                  element={
                    <ProtectedRoute>
                      <MemoriesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </PreferencesProvider>
  );
}
