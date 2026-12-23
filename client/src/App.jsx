import React, { useEffect, useState } from 'react'
import { Routes, Route, Link, useLocation } from 'react-router-dom'
import Home from './pages/Home'
import Tour from './pages/Tour'
import GalleryPage from './pages/GalleryPage'
import Blogs from './pages/Blogs'
import BlogDetail from './pages/BlogDetail'
import About from './pages/About'
import TripsPage from './pages/TripsPage'
import AdminLogin from './pages/AdminLogin'
import ToursPage from './pages/admin/ToursPage'
import BlogsPage from './pages/admin/BlogsPage'
import ReviewsPage from './pages/admin/ReviewsPage'
import VouchersPage from './pages/admin/VouchersPage'
import BannerSettingsPage from './pages/admin/BannerSettingsPage'
import ContentManagementPage from './pages/admin/ContentManagementPage'
import MediaLibraryPage from './pages/admin/MediaLibraryPage'
import SEOSettingsPage from './pages/admin/SEOSettingsPage'
import ThemeSettingsPage from './pages/admin/ThemeSettingsPage'
import SettingsPage from './pages/admin/SettingsPage'
import ActivityLogsPage from './pages/admin/ActivityLogsPage'
import AboutUsPage from './pages/admin/AboutUsPage'
import WhatsAppButton from './components/WhatsAppButton'
import AdminRoute from './components/AdminRoute'
import SEOHead from './components/SEOHead'

const navItems = [
  { path: '/', label: 'Home', icon: '🏠' },
  { path: '/trips/all', label: 'Tips', icon: '🚶' },
  { path: '/gallery', label: 'Gallery', icon: '🖼️' },
  { path: '/blogs', label: 'Blogs', icon: '📖' },
  { path: '/about', label: 'About Us', icon: '👥' },
]

function getPageTitle(pathname) {
  if (pathname.startsWith('/trips/')) {
    const section = pathname.split('/')[2]
    if (section === 'upcoming') return 'Upcoming Trips'
    if (section === 'available') return 'Available Trips'
    return 'Trips'
  }
  if (pathname === '/gallery') return 'Gallery'
  if (pathname === '/blogs' || pathname.startsWith('/blog/')) return 'Blogs'
  if (pathname === '/about') return 'About Us'
  if (pathname.startsWith('/tour/')) return 'Trip Details'
  return ''
}

function BottomNav() {
  const { pathname } = useLocation()
  const [heroActive, setHeroActive] = useState(pathname === '/')
  const [footerActive, setFooterActive] = useState(false)

  useEffect(() => {
    if (pathname !== '/') {
      setHeroActive(false)
      return undefined
    }

    const hero = document.querySelector('.hero')
    if (!hero) {
      setHeroActive(false)
      return undefined
    }

    const observer = new IntersectionObserver(([entry]) => {
      setHeroActive(entry.isIntersecting)
    }, { threshold: 0.1 })

    observer.observe(hero)
    return () => observer.disconnect()
  }, [pathname])

  useEffect(() => {
    if (pathname !== '/') {
      setFooterActive(false)
      return undefined
    }

    const footer = document.querySelector('.home-page .site-footer')
    if (!footer) {
      setFooterActive(false)
      return undefined
    }

    const observer = new IntersectionObserver(([entry]) => {
      setFooterActive(entry.isIntersecting)
    }, { rootMargin: '0px 0px 110px 0px', threshold: 0 })

    observer.observe(footer)
    return () => observer.disconnect()
  }, [pathname])

  return (
    <nav className={`bottom-nav ${heroActive || (pathname === '/' && footerActive) ? 'bottom-nav--hidden' : ''}`}>
      {navItems.map(item => {
        const isActive = pathname === item.path
        const Tag = item.disabled ? 'button' : Link
        const props = item.disabled
          ? { type: 'button', disabled: true }
          : { to: item.path }

        return (
          <Tag
            key={item.path}
            className={`nav-btn ${isActive ? 'nav-btn--active' : ''}`}
            {...props}
          >
            <span className="icon" aria-hidden>{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </Tag>
        )
      })}
    </nav>
  )
}

export default function App() {
  const location = useLocation()
  const isAdminRoute = location.pathname === '/pukar-admin' || location.pathname.startsWith('/pukar-admin/')
  const isBlogDetailRoute = location.pathname.startsWith('/blog/')

  // Admin routes don't show public header/nav
  if (isAdminRoute) {
    return (
      <>
        <SEOHead page="admin" title="Admin | Batuwa Trip" noindex />
        <Routes>
        <Route path="/pukar-admin/login" element={<AdminLogin />} />
        <Route path="/pukar-admin" element={<AdminRoute><ToursPage /></AdminRoute>} />
        <Route path="/pukar-admin/tours" element={<AdminRoute><ToursPage /></AdminRoute>} />
        <Route path="/pukar-admin/blogs" element={<AdminRoute><BlogsPage /></AdminRoute>} />
        <Route path="/pukar-admin/reviews" element={<AdminRoute><ReviewsPage /></AdminRoute>} />
        <Route path="/pukar-admin/vouchers" element={<AdminRoute><VouchersPage /></AdminRoute>} />
        <Route path="/pukar-admin/banner" element={<AdminRoute><BannerSettingsPage /></AdminRoute>} />
        <Route path="/pukar-admin/content" element={<AdminRoute><ContentManagementPage /></AdminRoute>} />
        <Route path="/pukar-admin/media" element={<AdminRoute><MediaLibraryPage /></AdminRoute>} />
        <Route path="/pukar-admin/seo" element={<AdminRoute><SEOSettingsPage /></AdminRoute>} />
        <Route path="/pukar-admin/theme" element={<AdminRoute><ThemeSettingsPage /></AdminRoute>} />
        <Route path="/pukar-admin/settings" element={<AdminRoute><SettingsPage /></AdminRoute>} />
        <Route path="/pukar-admin/activity" element={<AdminRoute><ActivityLogsPage /></AdminRoute>} />
        <Route path="/pukar-admin/about" element={<AdminRoute><AboutUsPage /></AdminRoute>} />
        </Routes>
      </>
    )
  }

  // Public routes
  return (
    <div className="page">
      {location.pathname !== '/' && !isBlogDetailRoute && (
        <header className="logo-bar">
          <div className="page-header-title">{getPageTitle(location.pathname)}</div>
        </header>
      )}

      <main className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/tour/:slug" element={<Tour />} />
          <Route path="/trips/:section" element={<TripsPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/blogs" element={<Blogs />} />
          <Route path="/blog/:slug" element={<BlogDetail />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <BottomNav />
      <WhatsAppButton />
    </div>
  )
}

function NotFound() {
  return (
    <>
      <SEOHead page="404" title="Page Not Found | Batuwa Trip" description="The page you requested could not be found." noindex />
      <div style={{ padding: 40, color: '#fff', textAlign: 'center' }}>
        <h1>Page not found</h1>
        <p>The page you requested does not exist.</p>
        <Link to="/">Return to Batuwa Trip</Link>
      </div>
    </>
  )
}
