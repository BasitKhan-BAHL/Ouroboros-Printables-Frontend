import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useAuth } from "../context/auth";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";

import { PRIVATE_PAGE_HEADERS } from "../utils/cacheHeaders";

// Never cached by Vercel's CDN: see utils/cacheHeaders.js.
export const headers = () => PRIVATE_PAGE_HEADERS;

export function meta() {
  return [
    { title: "Your Account – Ouroboros Printables" },
    { name: "description", content: "Sign in or create an account." },
  ];
}

// ─── Icons ────────────────────────────────────────────────────────────────────
function UserIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="20" height="20">
      <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z" />
      <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z" />
      <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z" />
      <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4 text-current inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  );
}

// ─── OTP Screen ───────────────────────────────────────────────────────────────
const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60; // seconds

function OtpScreen({ email, onSuccess, onBack }) {
  const { verifyOtp, resendOtp } = useAuth();
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMsg, setResendMsg] = useState("");
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const inputRefs = useRef([]);

  // Countdown timer for resend button
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const handleDigitChange = (idx, val) => {
    const cleaned = val.replace(/\D/g, "").slice(-1);
    const updated = [...digits];
    updated[idx] = cleaned;
    setDigits(updated);
    setError("");
    if (cleaned && idx < OTP_LENGTH - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;
    const updated = Array(OTP_LENGTH).fill("");
    pasted.split("").forEach((ch, i) => { updated[i] = ch; });
    setDigits(updated);
    inputRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleVerify = async () => {
    const otp = digits.join("");
    if (otp.length < OTP_LENGTH) {
      setError("Please enter all 6 digits.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const user = await verifyOtp(email, otp);
      onSuccess(user);
    } catch (err) {
      setError(err.message);
      setDigits(Array(OTP_LENGTH).fill(""));
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResendLoading(true);
    setResendMsg("");
    setError("");
    try {
      await resendOtp(email);
      setResendMsg("A new code has been sent!");
      setCountdown(RESEND_COOLDOWN);
      setDigits(Array(OTP_LENGTH).fill(""));
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(err.message);
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-6 py-16 sm:px-8">
      {/* Icon */}
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-100 text-primary-900">
        <MailIcon />
      </div>
      <h1 className="mt-6 font-primary text-title-page text-primary-900">Check your email</h1>
      <p className="mt-text text-center font-secondary text-primary-600">
        We sent a 6-digit code to <strong className="text-primary-900 wrap-anywhere">{email}</strong>.
        <br />Enter it below to verify your account.
      </p>

      <div className="mt-8 w-full rounded-xl border border-primary-200 bg-white p-5 shadow-sm sm:p-8">
        {/* Digit inputs */}
        <div className="flex justify-center gap-2 sm:gap-3" onPaste={handlePaste}>
          {digits.map((d, i) => (
            <input
              key={i}
              id={`otp-digit-${i}`}
              ref={(el) => (inputRefs.current[i] = el)}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={d}
              autoFocus={i === 0}
              onChange={(e) => handleDigitChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className={`h-14 w-full min-w-0 max-w-12 rounded-xl border-2 text-center font-primary text-title-section text-primary-900 outline-none transition-all focus:border-primary-900 focus:ring-2 focus:ring-primary-200 ${error ? "border-red-400 bg-red-50" : d ? "border-primary-400 bg-primary-50" : "border-primary-200 bg-white"
                }`}
            />
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 font-secondary text-detail text-red-600 text-center">
            {error}
          </div>
        )}

        {/* Resend success */}
        {resendMsg && !error && (
          <div className="mt-4 rounded-lg bg-green-50 border border-green-200 px-4 py-3 font-secondary text-detail text-green-700 text-center">
            {resendMsg}
          </div>
        )}

        {/* Verify button */}
        <button
          type="button"
          onClick={handleVerify}
          disabled={loading || digits.join("").length < OTP_LENGTH}
          className="mt-6 w-full flex justify-center items-center gap-2 rounded-lg bg-primary-900 py-3 font-secondary font-semibold text-white hover:bg-primary-800 disabled:opacity-60 disabled:cursor-not-allowed transition"
        >
          {loading && <Spinner />}
          {loading ? "Verifying…" : "Verify & Create Account"}
        </button>

        {/* Resend + Back */}
        <div className="mt-5 flex flex-col items-center gap-2 text-center">
          {countdown > 0 ? (
            <p className="font-secondary text-detail text-primary-500">
              Resend code in <span className="font-semibold text-primary-700">{countdown}s</span>
            </p>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              disabled={resendLoading}
              className="font-secondary text-detail font-semibold text-primary-700 hover:text-primary-900 underline underline-offset-2 disabled:opacity-60"
            >
              {resendLoading ? "Sending…" : "Resend code"}
            </button>
          )}
          <button
            type="button"
            onClick={onBack}
            className="font-secondary text-detail text-primary-500 hover:text-primary-800 transition"
          >
            ← Back to sign up
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Complete Profile Screen ──────────────────────────────────────────────────
function CompleteProfileScreen({ onComplete }) {
  const { completeProfile, logout } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    businessName: "",
    businessNature: "",
    businessSocial: "",
    businessLocation: "",
    phone: "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await completeProfile(formData);
      onComplete();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-6 py-16 sm:px-8">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-100 text-primary-900 shadow-sm">
        <UserIcon />
      </div>
      <h1 className="mt-6 font-primary text-title-page text-primary-900 text-center">Complete Your Profile</h1>
      <p className="mt-text text-center font-secondary text-primary-600">
        Please provide your business and contact details to proceed.
      </p>

      <div className="mt-8 w-full rounded-xl border border-primary-200 bg-white p-6 sm:p-8 shadow-sm">
        {error && (
          <div className="mb-6 rounded-lg bg-red-50 border border-red-200 px-4 py-3 font-secondary text-detail text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="block font-secondary text-detail font-semibold text-primary-900">Business Name</label>
              <input
                type="text"
                required
                value={formData.businessName}
                onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                placeholder="Ouroboros Inc."
                className="mt-text w-full rounded-lg border border-primary-200 bg-white px-4 py-2.5 font-secondary text-primary-900 outline-none transition focus:border-primary-900 focus:ring-2 focus:ring-primary-100"
              />
            </div>
            <div>
              <label className="block font-secondary text-detail font-semibold text-primary-900">Nature of Business</label>
              <input
                type="text"
                required
                value={formData.businessNature}
                onChange={(e) => setFormData({ ...formData, businessNature: e.target.value })}
                placeholder="E-commerce, Tech, etc."
                className="mt-text w-full rounded-lg border border-primary-200 bg-white px-4 py-2.5 font-secondary text-primary-900 outline-none transition focus:border-primary-900 focus:ring-2 focus:ring-primary-100"
              />
            </div>
          </div>

          <div>
            <label className="block font-secondary text-detail font-semibold text-primary-900">Social Link (Insta/Web/FB/TikTok)</label>
            <input
              type="text"
              required
              value={formData.businessSocial}
              onChange={(e) => setFormData({ ...formData, businessSocial: e.target.value })}
              placeholder="https://instagram.com/yourbusiness"
              className="mt-text w-full rounded-lg border border-primary-200 bg-white px-4 py-2.5 font-secondary text-primary-900 outline-none transition focus:border-primary-900 focus:ring-2 focus:ring-primary-100"
            />
          </div>

          <div>
            <label className="block font-secondary text-detail font-semibold text-primary-900">Location of Operation</label>
            <input
              type="text"
              required
              value={formData.businessLocation}
              onChange={(e) => setFormData({ ...formData, businessLocation: e.target.value })}
              placeholder="New York, USA (or Remote)"
              className="mt-text w-full rounded-lg border border-primary-200 bg-white px-4 py-2.5 font-secondary text-primary-900 outline-none transition focus:border-primary-900 focus:ring-2 focus:ring-primary-100"
            />
          </div>

          <div>
            <label className="block font-secondary text-detail font-semibold text-primary-900">Phone Number</label>
            <PhoneInput
              international
              defaultCountry="US"
              required
              value={formData.phone}
              onChange={(val) => setFormData({ ...formData, phone: val || "" })}
              placeholder="+1 (555) 000-0000"
              className="mt-text w-full rounded-lg border border-primary-200 bg-white px-4 py-2 font-secondary text-primary-900 focus-within:border-primary-900 focus-within:ring-2 focus-within:ring-primary-100 [&_.PhoneInputInput]:border-none [&_.PhoneInputInput]:pl-2 [&_.PhoneInputInput]:focus:outline-none [&_.PhoneInputInput]:focus:ring-0"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-4 w-full flex justify-center items-center gap-2 rounded-lg bg-primary-900 py-3.5 font-secondary font-bold text-white hover:bg-primary-800 disabled:opacity-60 transition shadow-lg hover:shadow-xl active:scale-[0.98]"
          >
            {loading && <Spinner />}
            {loading ? "Saving Profile..." : "Complete & Enter Store"}
          </button>
        </form>

        <div className="mt-6 flex flex-col items-center border-t border-primary-100 pt-6">
          <p className="font-secondary text-detail text-primary-500">Not your account? Or want to sign in later?</p>
          <button
            type="button"
            onClick={logout}
            className="mt-2 font-secondary text-detail font-bold text-primary-900 hover:text-primary-700 underline underline-offset-4"
          >
            Sign out and exit
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Account Component ───────────────────────────────────────────────────
// screen: "auth" | "otp"
export default function Account() {
  const [activeTab, setActiveTab] = useState("signin");
  const [screen, setScreen] = useState("auth"); // "auth" | "otp"
  const [pendingEmail, setPendingEmail] = useState("");

  const { user, login, register, loginWithToken, isProfileComplete } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const actionParam = searchParams.get("action");
  const productIdParam = searchParams.get("productId");
  const tokenParam = searchParams.get("token");
  const errorParam = searchParams.get("error");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessNature, setBusinessNature] = useState("");
  const [businessSocial, setBusinessSocial] = useState("");
  const [businessLocation, setBusinessLocation] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState(errorParam === "google_failed" ? "Google sign-in failed. Please try again." : "");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [verifyingToken, setVerifyingToken] = useState(!!tokenParam);

  // Handle Google OAuth callback token arriving in URL
  useEffect(() => {
    if (!tokenParam) { setVerifyingToken(false); return; }
    loginWithToken(tokenParam).catch((err) => {
      setError(err.message);
    }).finally(() => {
      // Signed in or not, the token never stays in the address.
      const url = new URL(window.location.href);
      url.searchParams.delete("token");
      window.history.replaceState({}, "", url.toString());
      setVerifyingToken(false);
    });
  }, [tokenParam]);

  const handleAuthSuccess = () => navigate(redirectParam || "/");

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await login(email, password);
      // If account not yet verified, redirect to OTP screen
      if (result?.requiresOtp) {
        setPendingEmail(result.email);
        setScreen("otp");
        return;
      }
      handleAuthSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await register({
        name, email, password,
        businessName, businessNature, businessSocial, businessLocation, phone
      });
      if (result.requiresOtp) {
        setPendingEmail(result.email);
        setScreen("otp");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    setGoogleLoading(true);
    const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
    window.location.href = `${apiUrl}/auth/google`;
  };

  // ── Redirect if already logged in and profile is complete ────────────────
  useEffect(() => {
    if (user && isProfileComplete && screen !== "otp") {
      navigate(redirectParam || "/");
    }
  }, [user, isProfileComplete, navigate, redirectParam]);

  // ── Verifying Google token spinner ───────────────────────────────────────
  if (verifyingToken) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-6 py-24 sm:px-8">
        <div className="text-primary-900 mb-4">
          <Spinner />
        </div>
        <p className="font-secondary text-primary-600 animate-pulse">Completing sign in...</p>
      </div>
    );
  }

  // ── Complete Profile Screen ──────────────────────────────────────────────
  if (user && !isProfileComplete) {
    return <CompleteProfileScreen onComplete={handleAuthSuccess} />;
  }

  // ── OTP Screen ────────────────────────────────────────────────────────────
  if (screen === "otp") {
    return (
      <OtpScreen
        email={pendingEmail}
        onSuccess={handleAuthSuccess}
        onBack={() => {
          setScreen("auth");
          setActiveTab("create");
          setError("");
        }}
      />
    );
  }

  // ── Auth forms ────────────────────────────────────────────────────────────
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center justify-center px-6 py-16 sm:px-8">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-100 text-primary-900">
        <UserIcon />
      </div>
      <h1 className="mt-6 font-primary text-title-page text-primary-900">Your Account</h1>
      <p className="mt-text text-center font-secondary text-primary-600">
        Sign in or create an account to manage licenses and subscriptions
      </p>

      {/* Google Sign In */}
      <div className="mt-8 w-full">
        <button
          id="btn-google-signin"
          type="button"
          disabled={googleLoading}
          onClick={handleGoogleSignIn}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-primary-200 bg-white px-4 py-3 font-secondary text-base font-semibold text-primary-900 shadow-sm transition hover:bg-primary-50 hover:shadow-md active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {googleLoading ? <Spinner /> : <GoogleIcon />}
          {googleLoading ? "Redirecting..." : "Continue with Google"}
        </button>
      </div>

      {/* Divider */}
      <div className="mt-6 flex w-full items-center gap-4">
        <div className="flex-1 border-t border-primary-200" />
        <span className="font-secondary text-detail text-primary-400">or continue with email</span>
        <div className="flex-1 border-t border-primary-200" />
      </div>

      <div className="mt-6 w-full overflow-hidden rounded-xl border border-primary-200 bg-white shadow-sm">
        {/* Tabs */}
        <div className="flex border-b border-primary-200 bg-primary-50">
          <button
            id="tab-signin"
            className={`flex-1 py-3 text-center font-secondary text-base font-semibold transition ${activeTab === "signin"
              ? "bg-white text-primary-900 shadow-[inset_0_2px_0_0_#18181b]"
              : "text-primary-600 hover:text-primary-900"
              }`}
            onClick={() => { setActiveTab("signin"); setError(""); }}
          >
            Sign In
          </button>
          <button
            id="tab-create"
            className={`flex-1 py-3 text-center font-secondary text-base font-semibold transition ${activeTab === "create"
              ? "bg-white text-primary-900 shadow-[inset_0_2px_0_0_#18181b]"
              : "text-primary-600 hover:text-primary-900"
              }`}
            onClick={() => { setActiveTab("create"); setError(""); }}
          >
            Create Account
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 font-secondary text-detail text-red-600 border border-red-200">
              {error}
            </div>
          )}

          {activeTab === "signin" ? (
            <form id="form-signin" onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="block font-secondary text-detail font-semibold text-primary-900">Email</label>
                <input
                  id="input-signin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-text w-full rounded-lg border border-primary-200 bg-white px-4 py-2 font-secondary text-primary-900 placeholder:text-primary-400 focus:border-primary-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-secondary text-detail font-semibold text-primary-900">Password</label>
                <input
                  id="input-signin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-text w-full rounded-lg border border-primary-200 bg-white px-4 py-2 font-secondary text-primary-900 placeholder:text-primary-400 focus:border-primary-400 focus:outline-none"
                />
              </div>
              <button
                id="btn-signin-submit"
                type="submit"
                disabled={loading}
                className="mt-6 w-full flex justify-center items-center gap-2 rounded-lg bg-primary-900 py-3 font-secondary font-semibold text-white hover:bg-primary-800 disabled:opacity-60 disabled:cursor-not-allowed transition"
              >
                {loading && <Spinner />}
                {loading ? "Signing in…" : "Sign In"}
              </button>
            </form>
          ) : (
            <form id="form-create" onSubmit={handleCreateAccount} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-secondary text-detail font-semibold text-primary-900">Email</label>
                  <input
                    id="input-create-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-text w-full rounded-lg border border-primary-200 bg-white px-4 py-2 font-secondary text-primary-900 placeholder:text-primary-400 focus:border-primary-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-secondary text-detail font-semibold text-primary-900">Password</label>
                  <input
                    id="input-create-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="mt-text w-full rounded-lg border border-primary-200 bg-white px-4 py-2 font-secondary text-primary-900 placeholder:text-primary-400 focus:border-primary-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-secondary text-detail font-semibold text-primary-900">Buyer Name</label>
                  <input
                    id="input-create-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                    className="mt-text w-full rounded-lg border border-primary-200 bg-white px-4 py-2 font-secondary text-primary-900 placeholder:text-primary-400 focus:border-primary-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-secondary text-detail font-semibold text-primary-900">Phone Number</label>
                  <PhoneInput
                    international
                    defaultCountry="US"
                    required
                    value={phone}
                    onChange={setPhone}
                    placeholder="+1 (555) 000-0000"
                    className="mt-text w-full rounded-lg border border-primary-200 bg-white px-4 py-2 font-secondary text-primary-900 focus-within:border-primary-400 focus-within:outline-none [&_.PhoneInputInput]:border-none [&_.PhoneInputInput]:pl-2 [&_.PhoneInputInput]:focus:outline-none [&_.PhoneInputInput]:focus:ring-0"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-secondary text-detail font-semibold text-primary-900">Business Name</label>
                  <input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Ouroboros Inc."
                    className="mt-text w-full rounded-lg border border-primary-200 bg-white px-4 py-2 font-secondary text-primary-900 placeholder:text-primary-400 focus:border-primary-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-secondary text-detail font-semibold text-primary-900">Nature of Business</label>
                  <input
                    type="text"
                    required
                    value={businessNature}
                    onChange={(e) => setBusinessNature(e.target.value)}
                    placeholder="E-commerce, etc."
                    className="mt-text w-full rounded-lg border border-primary-200 bg-white px-4 py-2 font-secondary text-primary-900 placeholder:text-primary-400 focus:border-primary-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-secondary text-detail font-semibold text-primary-900">Business Location</label>
                <input
                  type="text"
                  required
                  value={businessLocation}
                  onChange={(e) => setBusinessLocation(e.target.value)}
                  placeholder="City, Country"
                  className="mt-text w-full rounded-lg border border-primary-200 bg-white px-4 py-2 font-secondary text-primary-900 placeholder:text-primary-400 focus:border-primary-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-secondary text-detail font-semibold text-primary-900">Social Link (Instagram / Website / Facebook / TikTok)</label>
                <input
                  type="text"
                  required
                  value={businessSocial}
                  onChange={(e) => setBusinessSocial(e.target.value)}
                  placeholder="https://instagram.com/..."
                  className="mt-text w-full rounded-lg border border-primary-200 bg-white px-4 py-2 font-secondary text-primary-900 placeholder:text-primary-400 focus:border-primary-400 focus:outline-none"
                />
              </div>

              <p className="font-secondary text-detail text-primary-500">
                A 6-digit verification code will be sent to your email.
              </p>
              <button
                id="btn-create-submit"
                type="submit"
                disabled={loading}
                className="mt-2 w-full flex items-center justify-center gap-2 rounded-lg bg-primary-900 py-3 font-secondary font-semibold text-white hover:bg-primary-800 disabled:opacity-60 disabled:cursor-not-allowed transition"
              >
                {loading && <Spinner />}
                {loading ? "Sending code…" : "Send Verification Code"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
