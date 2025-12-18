import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useStore } from '../contexts/StoreContext'
import { useState, useEffect } from 'react'

interface LayoutProps {
  children: React.ReactNode
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth()
  const { store } = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Close sidebar on mobile when route changes
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setSidebarOpen(false)
      }
    }
    
    // Close sidebar on mobile when location changes
    if (window.innerWidth < 1024) {
      setSidebarOpen(false)
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [location])

  // Get store colors or use defaults
  const primaryColor = store?.primaryColor || '#2563eb'
  const secondaryColor = store?.secondaryColor || '#1e40af'

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const isActive = (path: string) => location.pathname === path

  const menuItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/medicines', label: 'Medicines', icon: '💊' },
    { path: '/customers', label: 'Customers', icon: '👥' },
    { path: '/suppliers', label: 'Suppliers', icon: '🏢' },
    { path: '/purchases', label: 'Purchases', icon: '📦' },
    { path: '/returns', label: 'Returns', icon: '↩️' },
    { path: '/bills', label: 'Bills', icon: '🧾' },
    { path: '/reports', label: 'Reports', icon: '📈' },
    { path: '/settings', label: 'Settings', icon: '⚙️' },
  ]

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-gray-600 bg-opacity-50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${
          sidebarOpen ? 'w-64' : 'w-20'
        } text-white transition-all duration-300 flex flex-col fixed lg:fixed h-screen z-40`}
        style={{
          background: `linear-gradient(to bottom, ${primaryColor}, ${secondaryColor})`,
        }}
      >
        {/* Logo/Header */}
        <div className="p-4 border-b border-white/20 flex-shrink-0">
          <div className="flex items-center justify-between gap-2">
            {sidebarOpen && (
              <div className="flex items-center gap-3 flex-1 min-w-0">
                {store?.logoUrl && (
                  <img
                    src={store.logoUrl}
                    alt={store.name}
                    className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                    onError={(e) => {
                      // Hide image if it fails to load
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                )}
                <h1 className="text-xl font-bold truncate">{store?.name || user?.storeName || 'Medical Store'}</h1>
              </div>
            )}
            {!sidebarOpen && (
              <div className="w-full flex justify-center">
                {store?.logoUrl ? (
                  <img
                    src={store.logoUrl}
                    alt={store.name}
                    className="w-10 h-10 rounded-lg object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                ) : (
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                )}
              </div>
            )}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-blue-500 rounded-lg transition-colors flex-shrink-0"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d={sidebarOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'}
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => {
                // Close sidebar on mobile when menu item is clicked
                if (window.innerWidth < 1024) {
                  setSidebarOpen(false)
                }
              }}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                isActive(item.path)
                  ? 'bg-white shadow-lg'
                  : 'text-white/80 hover:bg-white/20 hover:text-white'
              }`}
              style={isActive(item.path) ? { color: primaryColor } : {}}
            >
              <span className="text-xl">{item.icon}</span>
              {sidebarOpen && (
                <span className="font-medium">{item.label}</span>
              )}
            </Link>
          ))}
        </nav>

        {/* User Info & Logout */}
        <div className="p-4 border-t border-blue-500 flex-shrink-0">
          {sidebarOpen && (
            <div className="mb-3">
              <p className="text-xs text-white/70 uppercase tracking-wide mb-1">User</p>
              <p className="text-sm text-white/90 font-medium truncate">{user?.username || 'Admin'}</p>
            </div>
          )}
          {!sidebarOpen && (
            <div className="mb-3 flex justify-center">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ backgroundColor: `${primaryColor}CC` }}
              >
                <span className="text-white text-xs font-bold">
                  {user?.username?.charAt(0).toUpperCase() || 'A'}
                </span>
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-3 px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg transition-colors text-white font-medium"
            title={!sidebarOpen ? 'Logout' : ''}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`flex-1 w-full transition-all duration-300 ${sidebarOpen ? 'lg:ml-64' : 'lg:ml-0 lg:ml-20'}`}>
        <main className="min-h-screen bg-gray-50">{children}</main>
      </div>

      {/* Floating New Bill Button */}
      {location.pathname !== '/billing' && (
        <button
          onClick={() => navigate('/billing')}
          className="fixed bottom-4 right-4 sm:bottom-8 sm:right-8 bg-green-600 hover:bg-green-700 text-white px-4 py-3 sm:px-6 sm:py-4 rounded-full shadow-2xl font-bold text-base sm:text-lg flex items-center gap-2 sm:gap-3 z-50 transition-all hover:scale-110"
        >
          <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <span className="hidden sm:inline">New Bill</span>
        </button>
      )}

      {/* Mobile Menu Toggle Button - Only show when sidebar is closed on mobile */}
      {!sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(true)}
          className="fixed top-4 left-4 lg:hidden bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-lg z-50 shadow-lg transition-colors"
          aria-label="Open menu"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>
      )}
    </div>
  )
}

export default Layout
