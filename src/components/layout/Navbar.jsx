import { NavLink, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { Gamepad2, Trophy, UserRound, Pencil, ShoppingBag, LogOut, Menu, X, Search, ChevronDown } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotification } from '../../hooks/useNotification';
import { profileApi } from '../../api';
import Button from '../common/Button';
import akademiyaLogo from '../../../3.webp';
import './Navbar.css';

export default function Navbar() {
  const { isAuthenticated, isLoading, authCheckError, user, logout, refreshUser } = useAuth();
  const { notifySuccess, notifyError } = useNotification();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [profilePhoto, setProfilePhoto] = useState(user?.photo || user?.profile_info?.photo || null);
  const accountMenuRef = useRef(null);

  useEffect(() => {
    const existingPhoto = user?.photo || user?.profile_info?.photo;
    setProfilePhoto(existingPhoto || null);
    if (!isAuthenticated || !user?.id || existingPhoto) return undefined;

    let active = true;
    profileApi
      .fetchProfile(user.id)
      .then(({ data }) => {
        if (active) setProfilePhoto(data.profile_info?.photo || null);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [isAuthenticated, user?.id, user?.photo, user?.profile_info?.photo]);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!accountMenuRef.current?.contains(event.target)) setAccountMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setAccountMenuOpen(false);
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      setAccountMenuOpen(false);
      notifySuccess('Logged out successfully.');
      navigate('/login');
    } catch (err) {
      notifyError(err.message);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
    setMenuOpen(false);
  };

  const links = [
    { to: '/', label: 'Play', icon: <Gamepad2 size={18} /> },
    { to: '/leaderboard', label: 'Leaderboard', icon: <Trophy size={18} /> },
    { to: '/store', label: 'Store', icon: <ShoppingBag size={18} /> },
  ];

  return (
    <header className="ak-navbar">
      <div className="ak-navbar__inner page-container">
        <NavLink to="/" className="ak-navbar__brand">
          <img className="ak-navbar__brand-logo" src={akademiyaLogo} alt="" />
          <span>Akademiya</span>
        </NavLink>

        {/* Desktop search — hidden inside the dropdown breakpoint */}
        <form
          className="ak-navbar__search ak-navbar__search--desktop"
          onSubmit={handleSearchSubmit}
          role="search"
        >
          <input
            type="search"
            className="ak-navbar__search-input"
            placeholder="Search scholars..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search scholars by username or bio"
          />
          <button type="submit" className="ak-navbar__search-icon-btn" aria-label="Search">
            <Search size={16} />
          </button>
        </form>

        {menuOpen && (
          <button
            type="button"
            className="ak-navbar__backdrop"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
          />
        )}

        <nav className={`ak-navbar__links ${menuOpen ? 'ak-navbar__links--open' : ''}`}>
          {/* Mobile search — lives inside the hamburger dropdown */}
          <form
            className="ak-navbar__search ak-navbar__search--mobile"
            onSubmit={handleSearchSubmit}
            role="search"
          >
            <input
              type="search"
              className="ak-navbar__search-input"
              placeholder="Search scholars..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search scholars by username or bio"
            />
            <button type="submit" className="ak-navbar__search-icon-btn" aria-label="Search">
              <Search size={16} />
            </button>
          </form>

          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) => `ak-navbar__link ${isActive ? 'ak-navbar__link--active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              {link.icon}
              {link.label}
            </NavLink>
          ))}

          <div className="ak-navbar__drawer-head">
            {isAuthenticated && (
              <div className="ak-navbar__account" ref={accountMenuRef}>
                <button
                  type="button"
                  className="ak-navbar__account-toggle"
                  aria-label={accountMenuOpen ? 'Close account menu' : 'Open account menu'}
                  aria-haspopup="menu"
                  aria-expanded={accountMenuOpen}
                  onClick={() => setAccountMenuOpen((open) => !open)}
                >
                  {profilePhoto ? (
                    <img
                      className="ak-navbar__account-photo"
                      src={profilePhoto}
                      alt=""
                      onError={() => setProfilePhoto(null)}
                    />
                  ) : (
                    <span className="ak-navbar__account-fallback" aria-hidden="true">
                      {(user?.username || user?.email || '?').charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="ak-navbar__account-caret"><ChevronDown size={12} /></span>
                </button>
                {accountMenuOpen && (
                  <div className="ak-navbar__account-menu" role="menu">
                    <NavLink
                      to={user ? `/profile/${user.id}` : '/profile'}
                      className="ak-navbar__account-item"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setMenuOpen(false);
                      }}
                    >
                      <UserRound size={17} />
                      View profile
                    </NavLink>
                    <NavLink
                      to="/profile/edit"
                      className="ak-navbar__account-item"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setMenuOpen(false);
                      }}
                    >
                      <Pencil size={17} />
                      Edit profile
                    </NavLink>
                    <button
                      type="button"
                      className="ak-navbar__account-item"
                      role="menuitem"
                      onClick={handleLogout}
                    >
                      <LogOut size={17} />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}
            <button
              type="button"
              className="ak-navbar__drawer-close"
              aria-label="Close navigation menu"
              onClick={() => {
                setAccountMenuOpen(false);
                setMenuOpen(false);
              }}
            >
              <X size={21} />
            </button>
          </div>

          {!isAuthenticated && !isLoading && authCheckError && (
            <Button size="sm" variant="secondary" onClick={refreshUser}>
              Retry session check
            </Button>
          )}

          {!isAuthenticated && !isLoading && !authCheckError && (
            <Button size="sm" onClick={() => { setMenuOpen(false); navigate('/login'); }}>
              Log in
            </Button>
          )}
        </nav>

        <button
          className="ak-navbar__toggle"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  );
}
