'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import ExploreProgressBadge from './ExploreProgressBadge';
import ColorSchemeToggle from './ColorSchemeToggle';
import SocialShareMenu from './SocialShareMenu';
import { NAV_GROUPS, NAV_TOP_LINKS } from '../lib/navigation';

interface NavItem {
  href?: string;
  label: string;
  hubHref?: string;
  children?: { href: string; label: string }[];
}

const Navbar = () => {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const savedDarkMode = localStorage.getItem('isDarkMode');
      const hasDarkTheme = document.documentElement.getAttribute('data-theme') === 'dark';
      const hasDarkClass = document.body.classList.contains('dark');
      return (savedDarkMode && JSON.parse(savedDarkMode)) || hasDarkTheme || hasDarkClass;
    }
    return false;
  });

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const dropdownTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const updateThemeState = () => {
      const savedDarkMode = localStorage.getItem('isDarkMode');
      const htmlElement = document.documentElement;
      const hasDarkTheme = htmlElement.getAttribute('data-theme') === 'dark';
      const hasDarkClass = document.body.classList.contains('dark');
      const shouldBeDark = (savedDarkMode && JSON.parse(savedDarkMode)) || hasDarkTheme || hasDarkClass;
      setIsDarkMode(shouldBeDark);
    };

    updateThemeState();

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'isDarkMode' && e.newValue !== null) {
        setIsDarkMode(JSON.parse(e.newValue));
      }
    };

    const observer = new MutationObserver(updateThemeState);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });

    const handleThemeChange = () => updateThemeState();
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('themeChange', handleThemeChange);
    const interval = setInterval(updateThemeState, 1000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('themeChange', handleThemeChange);
      observer.disconnect();
      clearInterval(interval);
    };
  }, []);

  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);
  const closeMobileMenu = () => { setIsMobileMenuOpen(false); setOpenDropdown(null); };

  const handleDropdownEnter = (label: string) => {
    if (dropdownTimeout.current) clearTimeout(dropdownTimeout.current);
    setOpenDropdown(label);
  };
  const handleDropdownLeave = () => {
    dropdownTimeout.current = setTimeout(() => setOpenDropdown(null), 150);
  };

  const navItems: NavItem[] = [
    ...NAV_TOP_LINKS.map(link => ({ href: link.href, label: link.label })),
    ...NAV_GROUPS.map(group => ({
      label: group.label,
      hubHref: group.hub?.href,
      children: group.children.map(({ href, label }) => ({ href, label })),
    })),
  ];

  const linkClass = `text-sm px-2 2xl:px-3 py-2 transition-colors duration-200 whitespace-nowrap ${
    isDarkMode ? 'text-gray-300 hover:text-blue-400' : 'text-gray-700 hover:text-blue-600'
  }`;

  const dropdownBg = isDarkMode
    ? 'bg-gray-800 border-gray-700 shadow-lg shadow-black/30'
    : 'bg-white border-gray-200 shadow-lg shadow-black/10';

  return (
    <header className={`shadow-sm border-b transition-colors duration-200 ${
      isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
    }`}>
      <div className="w-full py-3 sm:py-4 px-3 sm:px-6 lg:px-8">
        <nav className="flex items-center justify-center">
          <div className="flex items-center">
            <div className={`flex items-center space-x-3 text-base sm:text-lg font-semibold transition-colors duration-200 flex-shrink-0 mr-4 2xl:mr-6 ${
              isDarkMode ? 'text-white' : 'text-gray-900'
            }`}>
              <Image
                src="/logo.png"
                alt="Global Economic Indicators Logo"
                width={40}
                height={40}
                priority
                className="w-8 h-8 sm:w-10 sm:h-10 object-contain"
              />
              <span>Global Economic Indicators</span>
            </div>

            <div className="hidden xl:flex items-center">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('cursor:cmd-palette:open'))}
                aria-label="Search (Ctrl+K)"
                className={`mr-3 flex items-center gap-2 text-xs px-2 py-1 rounded border ${
                  isDarkMode ? 'border-gray-700 text-gray-400 hover:text-white hover:border-gray-500' : 'border-gray-200 text-gray-500 hover:text-gray-900 hover:border-gray-400'
                } transition-colors`}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
                </svg>
                <span>Search</span>
                <kbd className={`hidden 2xl:inline text-[9px] px-1 py-0.5 rounded border ${isDarkMode ? 'border-gray-600' : 'border-gray-300'}`}>Ctrl K</kbd>
              </button>
              <div className="flex items-center space-x-0">
                {navItems.map((item, index) => (
                  <div key={item.label} className="flex items-center">
                    {item.href ? (
                      <a href={item.href} className={linkClass}>{item.label}</a>
                    ) : (
                      <div
                        className="relative group"
                        onMouseEnter={() => handleDropdownEnter(item.label)}
                        onMouseLeave={handleDropdownLeave}
                      >
                        {item.hubHref ? (
                          <a
                            href={item.hubHref}
                            className={`${linkClass} flex items-center gap-1`}
                            aria-haspopup="true"
                            aria-expanded={openDropdown === item.label}
                          >
                            {item.label}
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </a>
                        ) : (
                          <button
                            type="button"
                            className={`${linkClass} flex items-center gap-1`}
                            aria-haspopup="true"
                            aria-expanded={openDropdown === item.label}
                            onClick={() => setOpenDropdown(openDropdown === item.label ? null : item.label)}
                          >
                            {item.label}
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                        )}
                        {/* Always in the DOM so the links are crawlable; shown on hover or keyboard focus. */}
                        <div
                          className={`absolute top-full left-0 mt-1 py-1 rounded-lg border min-w-[200px] z-50 ${dropdownBg} ${
                            openDropdown === item.label ? 'block' : 'hidden'
                          } group-focus-within:block`}
                        >
                            {item.children!.map(child => (
                              <a
                                key={child.href}
                                href={child.href}
                                className={`block px-4 py-2 text-sm transition-colors ${
                                  isDarkMode
                                    ? 'text-gray-300 hover:text-white hover:bg-gray-700'
                                    : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
                                }`}
                              >
                                {child.label}
                              </a>
                            ))}
                            {item.label === 'Info' && (
                              <>
                                <ExploreProgressBadge isDarkMode={isDarkMode} />
                                <ColorSchemeToggle isDarkMode={isDarkMode} />
                              </>
                            )}
                        </div>
                      </div>
                    )}
                    {index < navItems.length - 1 && (
                      <div className={`hidden 2xl:block w-px h-4 mx-2 transition-colors duration-200 ${isDarkMode ? 'bg-gray-600' : 'bg-gray-300'}`} />
                    )}
                  </div>
                ))}
              </div>
              <SocialShareMenu subject="page" isDarkMode={isDarkMode} className="ml-3" />
            </div>
          </div>

          <div className="xl:hidden ml-auto flex items-center gap-1">
          <SocialShareMenu subject="page" isDarkMode={isDarkMode} iconOnly size="md" />
          <button
            onClick={toggleMobileMenu}
            className={`p-2 rounded-md transition-colors duration-200 ${
              isDarkMode ? 'text-gray-300 hover:text-white hover:bg-gray-700' : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
            }`}
            aria-label="Toggle mobile menu"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {isMobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
          </div>
        </nav>

        {isMobileMenuOpen && (
          <div className={`xl:hidden mt-3 pb-3 border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex flex-col space-y-0 pt-3">
              {navItems.map((item) => (
                <div key={item.label}>
                  {item.href ? (
                    <a
                      href={item.href}
                      onClick={closeMobileMenu}
                      className={`block text-sm px-3 py-2 transition-colors duration-200 ${
                        isDarkMode ? 'text-gray-300 hover:text-white hover:bg-gray-700' : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                      }`}
                    >
                      {item.label}
                    </a>
                  ) : (
                    <div>
                      <button
                        onClick={() => setOpenDropdown(openDropdown === item.label ? null : item.label)}
                        className={`w-full flex items-center justify-between text-sm px-3 py-2 transition-colors duration-200 ${
                          isDarkMode ? 'text-gray-300 hover:text-white hover:bg-gray-700' : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                        }`}
                      >
                        {item.label}
                        <svg className={`w-3 h-3 transition-transform ${openDropdown === item.label ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                      <div className={`pl-6 ${openDropdown === item.label ? 'block' : 'hidden'}`}>
                          {item.hubHref && (
                            <a
                              href={item.hubHref}
                              onClick={closeMobileMenu}
                              className={`block text-sm font-medium px-3 py-1.5 transition-colors duration-200 ${
                                isDarkMode ? 'text-blue-400 hover:bg-gray-700' : 'text-blue-600 hover:bg-gray-100'
                              }`}
                            >
                              All {item.label.toLowerCase()}
                            </a>
                          )}
                          {item.children!.map(child => (
                            <a
                              key={child.href}
                              href={child.href}
                              onClick={closeMobileMenu}
                              className={`block text-sm px-3 py-1.5 transition-colors duration-200 ${
                                isDarkMode ? 'text-gray-400 hover:text-white hover:bg-gray-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                              }`}
                            >
                              {child.label}
                            </a>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
