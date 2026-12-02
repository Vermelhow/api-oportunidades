import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import useFocusTrap from '../hooks/useFocusTrap';
import AccessibilityButton from './AccessibilityButton';
import '../styles/Header.css';

export default function Header() {
  const { user, signed, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuId = useId();
  const mobileMenuId = useId();

  // Enquanto abertos: move o foco para dentro, prende Tab/Shift+Tab,
  // fecha com Escape e devolve o foco ao botão que abriu o menu
  const userMenuRef = useFocusTrap(userMenuOpen, closeUserMenu);
  const mobileMenuRef = useFocusTrap(mobileMenuOpen, closeMobileMenu);

  // Com o menu aberto a página atrás não rola; ao ampliar a janela até o menu sumir, ele fecha para não travar a rolagem
  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    document.body.style.overflow = 'hidden';

    function closeIfHidden() {
      const menu = mobileMenuRef.current;
      if (menu && getComputedStyle(menu).display === 'none') setMobileMenuOpen(false);
    }
    window.addEventListener('resize', closeIfHidden);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('resize', closeIfHidden);
    };
  }, [mobileMenuOpen, mobileMenuRef]);

  function currentPage(path) {
    return location.pathname === path ? 'page' : undefined;
  }

  function handleLogout() {
    logout();
    navigate('/');
    setMobileMenuOpen(false);
  }

  function toggleMobileMenu() {
    setMobileMenuOpen(!mobileMenuOpen);
  }

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  function toggleUserMenu() {
    setUserMenuOpen(!userMenuOpen);
  }

  function closeUserMenu() {
    setUserMenuOpen(false);
  }

  function handleLogoutDesktop() {
    logout();
    navigate('/');
    closeUserMenu();
  }

  return (
    <header className="header">
      <div className="header-container">
        <Link to="/" className="logo" onClick={closeMobileMenu}>
          <span className="logo-icon" aria-hidden="true">🌟</span>
          <span className="logo-text">Oportunidades</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="nav desktop-nav" aria-label="Navegação principal">
          <Link to="/" className="nav-link" aria-current={currentPage('/')}>Home</Link>
          <Link to="/oportunidades" className="nav-link" aria-current={currentPage('/oportunidades')}>Oportunidades</Link>
          {signed && (
            <Link to="/dashboard" className="nav-link" aria-current={currentPage('/dashboard')}>Dashboard</Link>
          )}
        </nav>

        {/* Desktop Actions */}
        <div className="header-actions desktop-actions">
          <AccessibilityButton className="a11y-trigger--header" />
          {signed ? (
            <div className="user-menu-wrapper">
              <button
                onClick={toggleUserMenu}
                className="user-menu-trigger"
                aria-expanded={userMenuOpen}
                aria-controls={userMenuId}
              >
                <span className="user-avatar" aria-hidden="true">👤</span>
                <span className="user-name">Olá, {user?.nome?.split(' ')[0]}</span>
                <span className="dropdown-arrow" aria-hidden="true">{userMenuOpen ? '▲' : '▼'}</span>
              </button>
              {userMenuOpen && (
                <>
                  <div className="user-menu-overlay" onClick={closeUserMenu}></div>
                  <div className="user-menu-dropdown" id={userMenuId} ref={userMenuRef}>
                    <Link to="/perfil" className="dropdown-item" onClick={closeUserMenu} aria-current={currentPage('/perfil')}>
                      <span className="dropdown-icon" aria-hidden="true">👤</span>
                      Meu Perfil
                    </Link>
                    <Link to="/dashboard" className="dropdown-item" onClick={closeUserMenu} aria-current={currentPage('/dashboard')}>
                      <span className="dropdown-icon" aria-hidden="true">📊</span>
                      Dashboard
                    </Link>
                    <div className="dropdown-divider"></div>
                    <button onClick={handleLogoutDesktop} className="dropdown-item dropdown-logout">
                      <span className="dropdown-icon" aria-hidden="true">🚪</span>
                      Sair
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline">Login</Link>
              <Link to="/cadastro" className="btn btn-primary">Cadastrar</Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button 
          className={`mobile-menu-button ${mobileMenuOpen ? 'active' : ''}`}
          onClick={toggleMobileMenu}
          aria-label="Menu"
          aria-expanded={mobileMenuOpen}
          aria-controls={mobileMenuId}
        >
          <span className="hamburger-line"></span>
          <span className="hamburger-line"></span>
          <span className="hamburger-line"></span>
        </button>
      </div>

      {/* Menu e fundo escuro ficam no <body> (portal): fora do cabeçalho sticky, nenhum bloco da página
          nem o logo/botão do cabeçalho pode ficar por cima do menu aberto */}
      {createPortal(
        <>
          {mobileMenuOpen && (
            <div className="mobile-menu-overlay" onClick={closeMobileMenu}></div>
          )}

          <nav
            id={mobileMenuId}
            className={`mobile-menu ${mobileMenuOpen ? 'open' : ''}`}
            ref={mobileMenuRef}
            aria-label="Menu móvel"
            aria-hidden={!mobileMenuOpen}
          >
            <div className="mobile-menu-header">
              <div className="mobile-menu-topbar">
                <span className="mobile-menu-title">Menu</span>
                <button
                  type="button"
                  className="mobile-menu-close"
                  onClick={closeMobileMenu}
                  aria-label="Fechar menu"
                >
                  <span aria-hidden="true">✕</span>
                </button>
              </div>
              {signed && user && (
                <div className="mobile-user-info">
                  <span className="mobile-user-avatar" aria-hidden="true">👤</span>
                  <div>
                    <p className="mobile-user-name">{user.nome}</p>
                    <p className="mobile-user-email">{user.email}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="mobile-menu-links">
              <Link to="/" className="mobile-nav-link" onClick={closeMobileMenu} aria-current={currentPage('/')}>
                <span className="mobile-link-icon" aria-hidden="true">🏠</span>
                Home
              </Link>
              <Link to="/oportunidades" className="mobile-nav-link" onClick={closeMobileMenu} aria-current={currentPage('/oportunidades')}>
                <span className="mobile-link-icon" aria-hidden="true">📋</span>
                Oportunidades
              </Link>
              {signed && (
                <>
                  <Link to="/perfil" className="mobile-nav-link" onClick={closeMobileMenu} aria-current={currentPage('/perfil')}>
                    <span className="mobile-link-icon" aria-hidden="true">👤</span>
                    Meu Perfil
                  </Link>
                  <Link to="/dashboard" className="mobile-nav-link" onClick={closeMobileMenu} aria-current={currentPage('/dashboard')}>
                    <span className="mobile-link-icon" aria-hidden="true">📊</span>
                    Dashboard
                  </Link>
                </>
              )}
            </div>

            <div className="mobile-menu-actions">
              {/* O menu fecha ao abrir o painel: dois menus com foco preso ao mesmo tempo brigariam pelo Tab/Escape */}
              <AccessibilityButton className="a11y-trigger--menu" onOpen={closeMobileMenu} />
              {signed ? (
                <button onClick={handleLogout} className="btn btn-outline btn-block">
                  <span aria-hidden="true">🚪</span> Sair
                </button>
              ) : (
                <>
                  <Link to="/login" className="btn btn-outline btn-block" onClick={closeMobileMenu}>
                    Login
                  </Link>
                  <Link to="/cadastro" className="btn btn-primary btn-block" onClick={closeMobileMenu}>
                    Cadastrar
                  </Link>
                </>
              )}
            </div>
          </nav>
        </>,
        document.body
      )}
    </header>
  );
}
