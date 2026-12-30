import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { RouterProvider, useRouter } from './context/RouterContext';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { GroupBuyDetailPage } from './pages/GroupBuyDetailPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import {
  AboutPage,
  BecomeHubPage,
  BrandKitPage,
  ContactPage,
  FaqPage,
  ForFarmersPage,
  PrivacyPage,
  TermsPage,
} from './pages/InfoPages';
import { CustomerDashboard } from './pages/CustomerDashboard';
import { SupplierPortal } from './pages/SupplierPortal';
import { HubPortal } from './pages/HubPortal';
import { AdminDashboard } from './pages/AdminDashboard';

function AppRoutes() {
  const { path } = useRouter();

  let page: React.ReactNode;
  if (path === '/' || path === '') {
    page = <HomePage />;
  } else if (path === '/how-it-works') {
    page = <HowItWorksPage />;
  } else if (path === '/explore') {
    page = <ExplorePage />;
  } else if (path.startsWith('/group-buy/')) {
    const id = path.replace('/group-buy/', '').split('?')[0];
    page = <GroupBuyDetailPage groupBuyId={id} />;
  } else if (path === '/farmers') {
    page = <ForFarmersPage />;
  } else if (path === '/become-hub') {
    page = <BecomeHubPage />;
  } else if (path === '/about') {
    page = <AboutPage />;
  } else if (path === '/contact') {
    page = <ContactPage />;
  } else if (path === '/faq') {
    page = <FaqPage />;
  } else if (path === '/privacy') {
    page = <PrivacyPage />;
  } else if (path === '/terms') {
    page = <TermsPage />;
  } else if (path === '/brand') {
    page = <BrandKitPage />;
  } else if (path === '/dashboard') {
    page = <CustomerDashboard />;
  } else if (path === '/supplier') {
    page = <SupplierPortal />;
  } else if (path === '/hub') {
    page = <HubPortal />;
  } else if (path === '/admin') {
    page = <AdminDashboard />;
  } else {
    page = <HomePage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F5EA] text-[#18231D]">
      <Navbar />
      <main className="flex-1">{page}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <DataProvider>
          <RouterProvider>
            <AppRoutes />
          </RouterProvider>
        </DataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
