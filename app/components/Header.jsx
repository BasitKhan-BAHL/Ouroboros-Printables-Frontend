import { useState, useEffect } from "react";
import { useLocation } from "react-router";
import { NavLink, useNavigate } from "../navigation";
import logo from "../assets/logo.webp";
import { useCart } from "../context/cart";
import { useAuth } from "../context/auth";

function CartIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary-900">
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  );
}

/**
 * The cart icon with the number of items on its top right corner. The bubble is
 * placed in px because the icon's size is too, and from the left, so a longer
 * number grows away from the cart instead of over it. The ring is the header's
 * background color and keeps the two shapes apart.
 */
function CartIconWithCount({ count }) {
  return (
    <span className="relative block">
      <CartIcon />
      {count > 0 && (
        <span className="absolute -top-[6px] left-[14px] flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-secondary-500 px-[3px] text-badge leading-none tracking-normal text-white ring-2 ring-primary-50">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </span>
  );
}

function UserIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary-900">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary-900">
      <line x1="4" x2="20" y1="12" y2="12" />
      <line x1="4" x2="20" y1="6" y2="6" />
      <line x1="4" x2="20" y1="18" y2="18" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary-900">
      <line x1="18" x2="6" y1="6" y2="18" />
      <line x1="6" x2="18" y1="6" y2="18" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary-900">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

export function Header() {
  const { totalQuantity } = useCart();
  const cartLabel = totalQuantity > 0 ? `Cart, ${totalQuantity} ${totalQuantity === 1 ? "item" : "items"}` : "Cart";
  const { user } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);
  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  return (
    <header className={`site-header font-secondary sticky top-0 z-50 transition-all duration-300 ${
      isScrolled 
        ? "border-b border-primary-200 bg-primary-50/95 backdrop-blur-md shadow-sm" 
        : "max-md:border-none max-md:bg-transparent max-md:shadow-none border-b border-primary-200 bg-primary-50 shadow-sm"
    }`}>
      <nav className="mx-auto flex max-w-[90rem] items-center justify-between px-6 py-4 sm:px-8">
        <div className="flex items-center gap-1 sm:gap-2">
          {location.pathname !== '/' && (
            <button onClick={() => navigate(-1)} aria-label="Go Back" className="btn md:hidden flex h-10 w-10 -ml-3 items-center justify-center rounded-full text-primary-900 hover:bg-primary-200 active:bg-primary-300">
              <BackIcon />
            </button>
          )}
          <NavLink to="/" className="flex items-center gap-2 font-primary text-primary-900" onClick={closeMobileMenu}>
            <img src={logo} alt="Ouroboros Printables" width="160" height="160" className="h-10 w-10 rounded-full object-cover" />
            <span className="text-title-item hidden sm:inline-block">Ouroboros Printables</span>
          </NavLink>
        </div>

        {/* Desktop Navigation */}
        <ul className="hidden md:flex flex-1 items-center justify-center gap-8">
          <li>
            <NavLink
              to="/shop"
              className={({ isActive }) =>
                `text-base ${isActive ? "font-semibold text-primary-900" : "font-normal text-primary-700 hover:text-primary-900"}`
              }
            >
              Shop
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/about"
              className={({ isActive }) =>
                `text-base ${isActive ? "font-semibold text-primary-900" : "font-normal text-primary-700 hover:text-primary-900"}`
              }
            >
              About
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/policies"
              className={({ isActive }) =>
                `text-base ${isActive ? "font-semibold text-primary-900" : "font-normal text-primary-700 hover:text-primary-900"}`
              }
            >
              Policies
            </NavLink>
          </li>
        </ul>

        {/* Desktop Right Icons */}
        <ul className="hidden md:flex items-center gap-6">
          <li>
            <NavLink
              to={user ? "/profile" : "/account"}
              className="btn -m-2 block rounded-full p-2 text-primary-900 hover:bg-primary-200 active:bg-primary-300"
              aria-label="Account"
            >
              <UserIcon />
            </NavLink>
          </li>
          <li>
            <NavLink to="/cart" className="btn -m-2 block rounded-full p-2 text-primary-900 hover:bg-primary-200 active:bg-primary-300" aria-label={cartLabel}>
              <CartIconWithCount count={totalQuantity} />
            </NavLink>
          </li>
        </ul>

        {/* Mobile controls */}
        <div className="flex md:hidden items-center gap-5">
          <NavLink to="/cart" className="btn -m-2.5 rounded-full p-2.5 text-primary-900 hover:bg-primary-200 active:bg-primary-300" aria-label={cartLabel} onClick={closeMobileMenu}>
            <CartIconWithCount count={totalQuantity} />
          </NavLink>
          <button onClick={toggleMobileMenu} aria-label="Toggle Menu" aria-expanded={isMobileMenuOpen} className="btn -m-2.5 rounded-full p-2.5 hover:bg-primary-200 active:bg-primary-300">
            {isMobileMenuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </nav>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-primary-200 bg-primary-50 px-6 py-4 sm:px-8 absolute w-full shadow-lg">
          <ul className="flex flex-col gap-1">
            <li>
              <NavLink to="/shop" className={({ isActive }) => `block py-2.5 text-base ${isActive ? "font-semibold text-primary-900" : "font-normal text-primary-700"}`} onClick={closeMobileMenu}>
                Shop
              </NavLink>
            </li>
            <li>
              <NavLink to="/about" className={({ isActive }) => `block py-2.5 text-base ${isActive ? "font-semibold text-primary-900" : "font-normal text-primary-700"}`} onClick={closeMobileMenu}>
                About
              </NavLink>
            </li>
            <li>
              <NavLink to="/policies" className={({ isActive }) => `block py-2.5 text-base ${isActive ? "font-semibold text-primary-900" : "font-normal text-primary-700"}`} onClick={closeMobileMenu}>
                Policies
              </NavLink>
            </li>
            <li className="mt-2 border-t border-primary-200 pt-3">
              <NavLink to={user ? "/profile" : "/account"} className={({ isActive }) => `flex items-center gap-2 py-2.5 text-base ${isActive ? "font-semibold text-primary-900" : "font-normal text-primary-700"}`} onClick={closeMobileMenu}>
                <UserIcon />
                {user ? "Your Profile" : "Sign In / Create Account"}
              </NavLink>
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}
