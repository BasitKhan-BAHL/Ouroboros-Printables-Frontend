import { useState } from "react";
import { Link } from "../navigation";
import { useSettings } from "../context/settings";

export function NotificationBanner() {
  const { settings, loading } = useSettings();
  const [isVisible, setIsVisible] = useState(true);

  if (loading) return null;

  // Default fallback settings
  const banner = settings.banner || {
    showDesktop: true,
    showMobile: true,
    text: "Special Event",
    description: "Enjoy 50% off all amazing printables until the end of the month!",
    buttonText: "Shop Now",
    buttonLink: "/shop"
  };

  const hasMessage = !!banner.description?.trim();

  if (!isVisible) return null;
  if (!banner.showDesktop && !banner.showMobile) return null;

  return (
    <div className={`relative isolate items-center justify-center gap-3 overflow-hidden bg-primary-900 px-6 py-3 transition-all duration-300 
      ${banner.showDesktop ? "lg:flex" : "lg:hidden"} 
      ${banner.showMobile ? "flex" : "hidden"}`}>
      
      {/* Decorative ambient blurred gradients */}
      <div
        className="absolute left-[max(-7rem,calc(50%-52rem))] top-1/2 -z-10 -translate-y-1/2 transform-gpu blur-2xl"
        aria-hidden="true"
      >
        <div
          className="aspect-[577/310] w-[36.0625rem] bg-gradient-to-r from-secondary-400 to-secondary-600 opacity-20"
          style={{
            clipPath:
              "polygon(74.8% 41.9%, 97.2% 73.2%, 100% 34.9%, 92.5% 0.4%, 87.5% 0%, 75% 28.6%, 58.5% 54.6%, 50.1% 56.8%, 46.9% 44%, 48.3% 17.4%, 24.7% 53.9%, 0% 27.9%, 11.9% 74.2%, 24.9% 54.1%, 68.6% 100%, 74.8% 41.9%)",
          }}
        />
      </div>
      <div
        className="absolute left-[max(45rem,calc(50%+8rem))] top-1/2 -z-10 -translate-y-1/2 transform-gpu blur-2xl"
        aria-hidden="true"
      >
        <div
          className="aspect-[577/310] w-[36.0625rem] bg-gradient-to-r from-secondary-400 to-secondary-600 opacity-20"
          style={{
            clipPath:
              "polygon(74.8% 41.9%, 97.2% 73.2%, 100% 34.9%, 92.5% 0.4%, 87.5% 0%, 75% 28.6%, 58.5% 54.6%, 50.1% 56.8%, 46.9% 44%, 48.3% 17.4%, 24.7% 53.9%, 0% 27.9%, 11.9% 74.2%, 24.9% 54.1%, 68.6% 100%, 74.8% 41.9%)",
          }}
        />
      </div>

      <p className={`text-center text-detail text-white flex flex-col sm:flex-row sm:items-center sm:gap-2 ${hasMessage ? "mr-1 sm:mr-3" : ""}`}>
        <strong className="font-semibold text-secondary-100">{banner.text}</strong>
        {banner.text && hasMessage && (
          <span className="hidden sm:inline opacity-50 text-secondary-200">&bull;</span>
        )}
        {hasMessage && <span className="opacity-90">{banner.description}</span>}
      </p>

      <Link
        to={banner.buttonLink}
        className="btn flex-none rounded-full bg-secondary-500 px-4 py-1.5 text-detail font-semibold text-white shadow-sm hover:scale-105 hover:bg-secondary-600 active:bg-secondary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {banner.buttonText}
      </Link>

      <button
        type="button"
        onClick={() => setIsVisible(false)}
        className="absolute right-2 top-2 sm:top-1/2 sm:-translate-y-1/2 btn rounded-full p-2 text-white/70 hover:bg-white/15 hover:text-white active:bg-white/30 active:text-white"
      >
        <span className="sr-only">Dismiss</span>
        <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
        </svg>
      </button>
    </div>
  );
}
