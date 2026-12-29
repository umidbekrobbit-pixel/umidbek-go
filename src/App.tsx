import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AppLayout } from './layouts/AppLayout';
import { ToastContainer } from './components/ToastContainer';
import { HomePage } from './pages/HomePage';
import { RidesPage } from './pages/RidesPage';
import { MessagesPage } from './pages/MessagesPage';
import { ProfilePage } from './pages/ProfilePage';
import { DriverDashboardPage } from './pages/DriverDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const AppRouter: React.FC = () => {
  const { route } = useApp();

  switch (route) {
    case 'rides':
      return <RidesPage />;
    case 'messages':
      return <MessagesPage />;
    case 'profile':
      return <ProfilePage />;
    case 'driver':
      return <DriverDashboardPage />;
    case 'admin':
      return <AdminDashboardPage />;
    case 'home':
    default:
      return <HomePage />;
  }
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <AppLayout>
        <AppRouter />
      </AppLayout>
      <ToastContainer />
    </AppProvider>
  );
};

export default App;
