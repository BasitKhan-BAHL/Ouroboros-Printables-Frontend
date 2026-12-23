import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { useNavigate } from "../navigation";
import PhoneInput, { isPossiblePhoneNumber } from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { Field, FormError } from "../components/form";
import { useAuth } from "../context/auth";
import { PRIVATE_PAGE_HEADERS } from "../utils/cacheHeaders";

// Never cached by Vercel's CDN: see utils/cacheHeaders.js.
export const headers = () => PRIVATE_PAGE_HEADERS;

export function meta() {
  return [
    { title: "Your Account - Ouroboros Printables" },
    { name: "description", content: "Sign in or create an account." },
  ];
}

// ─── Parts ────────────────────────────────────────────────────────────────────
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-900";
const BUTTON = `flex min-h-12 items-center justify-center gap-2.5 rounded-lg px-4 font-secondary font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS}`;
const PRIMARY = `${BUTTON} bg-primary-900 text-white hover:bg-primary-700`;
const SECONDARY = `${BUTTON} border border-primary-300 bg-white text-primary-900 hover:bg-primary-100`;
const LINK = `rounded-sm font-semibold text-primary-900 underline underline-offset-4 hover:text-primary-600 ${FOCUS}`;
const FIELD_BOX = "min-h-12 w-full rounded-lg border border-primary-300 bg-white px-3.5 text-base text-primary-900 transition-colors hover:border-primary-400";
const INPUT = `${FIELD_BOX} block focus:border-primary-900 focus:ring-2 focus:ring-primary-200 focus:outline-none`;

function GoogleIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z" />
      <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z" />
      <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z" />
      <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

/** The one card every step is shown in. */
function AccountCard({ title, description, footer, children }) {
  return (
    <>
      <div className="p-6 sm:p-8">
        {/* Focusable, so a new step can be announced where no field is focused. */}
        <h1 tabIndex={-1} className="font-primary text-title-section text-primary-900 outline-none">{title}</h1>
        <p className="mt-text font-secondary text-detail text-primary-600">{description}</p>
        <div className="mt-6 space-y-4">{children}</div>
      </div>
      {footer && (
        <p className="border-t border-primary-200 bg-primary-50 px-6 py-4 text-center font-secondary text-detail text-primary-600">
          {footer}
        </p>
      )}
    </>
  );
}

function TextField({ label, hint, ...props }) {
  return <Field label={label} hint={hint}>{(ids) => <input className={INPUT} {...ids} {...props} />}</Field>;
}

function PasswordField({ label = "Password", hint, ...props }) {
  const [isShown, setIsShown] = useState(false);
  return (
    <Field label={label} hint={hint}>
      {(ids) => (
        <span className="relative block">
          {/* Edge adds its own show button. */}
          <input type={isShown ? "text" : "password"} required className={`${INPUT} pr-16 [&::-ms-reveal]:hidden`} {...ids} {...props} />
          <button
            type="button"
            aria-label={isShown ? "Hide password" : "Show password"}
            onClick={() => setIsShown(!isShown)}
            className="absolute inset-y-1 right-1 rounded-md px-3 text-detail font-medium text-primary-600 transition-colors hover:text-primary-900 focus-visible:outline-2 focus-visible:outline-primary-900"
          >
            {isShown ? "Hide" : "Show"}
          </button>
        </span>
      )}
    </Field>
  );
}

function SubmitButton({ isBusy, busyLabel, className = "w-full", children }) {
  return (
    <button type="submit" disabled={isBusy} className={`${PRIMARY} ${className}`}>
      {isBusy && <Spinner />}
      {isBusy ? busyLabel : children}
    </button>
  );
}

// Where to go after signing in with Google. Google's way back drops it from the address.
const GOOGLE_REDIRECT = "googleRedirect";

function GoogleSignIn({ redirect }) {
  const [isLeaving, setIsLeaving] = useState(false);
  const handleClick = () => {
    setIsLeaving(true);
    window.sessionStorage.setItem(GOOGLE_REDIRECT, redirect);
    window.location.href = `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/auth/google`;
  };
  return (
    <>
      <button type="button" disabled={isLeaving} onClick={handleClick} className={`${SECONDARY} w-full`}>
        {isLeaving ? <Spinner /> : <GoogleIcon />}
        {isLeaving ? "Opening Google…" : "Continue with Google"}
      </button>
      <div className="flex items-center gap-3 font-secondary text-label text-primary-600">
        <span className="h-px flex-1 bg-primary-200" />
        or use your email
        <span className="h-px flex-1 bg-primary-200" />
      </div>
    </>
  );
}

const EMPTY_BUSINESS = { businessName: "", businessNature: "", businessLocation: "", businessSocial: "", phone: "" };

const phoneProblem = (phone) =>
  isPossiblePhoneNumber(phone) ? "" : "Enter your full phone number, including the country code.";

/** The business details every account needs, from sign-up or after signing in with Google. */
function BusinessFields({ values, onChange }) {
  const bind = (name) => ({ required: true, value: values[name], onChange: (e) => onChange({ [name]: e.target.value }) });
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Business name" autoComplete="organization" {...bind("businessName")} />
        <TextField label="Type of business" placeholder="Print shop" {...bind("businessNature")} />
      </div>
      <TextField label="Location" placeholder="City, country" {...bind("businessLocation")} />
      <TextField label="Website or social media link" inputMode="url" autoCapitalize="none" placeholder="instagram.com/yourshop" {...bind("businessSocial")} />
      <Field label="Phone number">
        {(ids) => (
          <PhoneInput
            {...ids}
            international
            defaultCountry="US"
            required
            autoComplete="tel"
            // The field's own word for empty is undefined. Handing it "" would
            // make it start over while someone is typing.
            value={values.phone || undefined}
            onChange={(phone) => onChange({ phone: phone || "" })}
            className={`${FIELD_BOX} focus-within:border-primary-900 focus-within:ring-2 focus-within:ring-primary-200 [&_.PhoneInputInput]:min-w-0 [&_.PhoneInputInput]:pl-1 [&_.PhoneInputInput]:outline-none`}
          />
        )}
      </Field>
    </>
  );
}

// ─── Emailed codes ────────────────────────────────────────────────────────────
const CODE_LENGTH = 6;
const RESEND_COOLDOWN = 60; // seconds
const toCode = (text) => text.replace(/\D/g, "").slice(0, CODE_LENGTH);

/** One real field, drawn as six boxes, so pasting and the phone's own code suggestions work. */
function CodeField({ value, onChange, isBusy, hasError, ...props }) {
  const [isFocused, setIsFocused] = useState(false);
  const current = Math.min(value.length, CODE_LENGTH - 1);
  const boxColor = (i) => {
    if (hasError) return "border-red-400 bg-red-50";
    if (isFocused && i === current) return "border-primary-900 ring-2 ring-primary-200";
    return value[i] ? "border-primary-400" : "border-primary-300";
  };
  return (
    <div className="relative">
      <div aria-hidden="true" className="grid grid-cols-6 gap-2">
        {Array.from({ length: CODE_LENGTH }, (_, i) => (
          <span key={i} className={`flex h-14 items-center justify-center rounded-lg border bg-white font-primary text-title-section text-primary-900 tabular-nums transition-colors ${boxColor(i)}`}>
            {value[i]}
          </span>
        ))}
      </div>
      <input
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label="6-digit code"
        // Not disabled while checking: that would close the phone's keyboard.
        readOnly={isBusy}
        value={value}
        onChange={(e) => onChange(toCode(e.target.value))}
        onPaste={(e) => {
          e.preventDefault();
          const pasted = toCode(e.clipboardData.getData("text"));
          if (pasted && !isBusy) onChange(pasted);
        }}
        // Typing always continues at the end, where the marked box is.
        onSelect={(e) => e.target.setSelectionRange(value.length, value.length)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className="absolute inset-0 h-full w-full cursor-text opacity-0"
        {...props}
      />
    </div>
  );
}

/** Waits a minute between codes. onResend says whether the code was sent. */
function ResendButton({ onResend, disabled }) {
  const [isSending, setIsSending] = useState(false);
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleClick = async () => {
    setIsSending(true);
    if (await onResend()) setCountdown(RESEND_COOLDOWN);
    setIsSending(false);
  };

  return (
    <button type="button" onClick={handleClick} disabled={disabled || isSending || countdown > 0} className={`${SECONDARY} w-full tabular-nums`}>
      {isSending ? "Sending…" : countdown > 0 ? `Send a new code in ${countdown}s` : "Send a new code"}
    </button>
  );
}

function CodeStep({ email, onBack }) {
  const { verifyOtp, resendOtp } = useAuth();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [isResent, setIsResent] = useState(false);
  const codeRef = useRef(null);

  const verify = async (fullCode) => {
    setIsBusy(true);
    try {
      await verifyOtp(email, fullCode); // The page moves on once there's a user.
    } catch (err) {
      // The server calls it an OTP; this page calls it a code.
      setError(messageFor(err).replace(/^OTP/, "This code").replace("OTP", "code"));
      setCode("");
      setIsBusy(false);
    }
  };

  const handleChange = (nextCode) => {
    setCode(nextCode);
    setError("");
    setIsResent(false);
    if (nextCode.length === CODE_LENGTH) verify(nextCode);
  };

  const handleResend = async () => {
    setError("");
    try {
      await resendOtp(email);
      setCode("");
      setIsResent(true);
      codeRef.current?.focus();
      return true;
    } catch (err) {
      setError(messageFor(err));
      return false;
    }
  };

  return (
    <AccountCard
      title="Check your email"
      description={<>Enter the 6-digit code we sent to <strong className="font-semibold wrap-anywhere text-primary-900">{email}</strong>.</>}
      footer={<button type="button" onClick={onBack} className={LINK}>Use a different email</button>}
    >
      <div>
        <CodeField ref={codeRef} value={code} onChange={handleChange} isBusy={isBusy} hasError={!!error} />
        <p role="status" className="flex items-center justify-center gap-2 font-secondary text-detail text-primary-600 not-empty:mt-4">
          {isBusy && <><Spinner /> Checking your code…</>}
          {!isBusy && isResent && "We sent you a new code."}
        </p>
      </div>
      <FormError>{error}</FormError>
      <ResendButton onResend={handleResend} disabled={isBusy} />
    </AccountCard>
  );
}

/** Forgotten password: the emailed code and the new password together. */
function NewPasswordStep({ email, onBack }) {
  const { requestPasswordReset, resetPassword } = useAuth();
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isCodeWrong, setIsCodeWrong] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isResent, setIsResent] = useState(false);
  const codeRef = useRef(null);
  const passwordRef = useRef(null);

  const showCodeError = (message) => {
    setError(message);
    setIsCodeWrong(true);
    codeRef.current?.focus();
  };

  const handleCodeChange = (nextCode) => {
    setCode(nextCode);
    setError("");
    setIsCodeWrong(false);
    setIsResent(false);
    if (nextCode.length === CODE_LENGTH) passwordRef.current?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (code.length < CODE_LENGTH) return showCodeError("Enter all 6 digits of the code.");
    setError("");
    setIsBusy(true);
    try {
      await resetPassword(email, code, password); // The page moves on once there's a user.
    } catch (err) {
      setIsBusy(false);
      if (err instanceof TypeError) return setError(messageFor(err));
      setCode("");
      showCodeError(err.message);
    }
  };

  const handleResend = async () => {
    setError("");
    setIsCodeWrong(false);
    try {
      await requestPasswordReset(email);
      setCode("");
      setIsResent(true);
      codeRef.current?.focus();
      return true;
    } catch (err) {
      setError(messageFor(err));
      return false;
    }
  };

  return (
    <AccountCard
      title="Choose a new password"
      description={<>If <strong className="font-semibold wrap-anywhere text-primary-900">{email}</strong> has an account, we've sent it a 6-digit code. If you can't find it, check your spam folder.</>}
      footer={<button type="button" onClick={onBack} className={LINK}>Use a different email</button>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="6-digit code">
          {(ids) => <CodeField {...ids} ref={codeRef} value={code} onChange={handleCodeChange} isBusy={isBusy} hasError={isCodeWrong} />}
        </Field>
        <PasswordField ref={passwordRef} label="New password" autoComplete="new-password" minLength={6} hint="At least 6 characters." value={password} onChange={(e) => setPassword(e.target.value)} />
        <FormError>{error}</FormError>
        <SubmitButton isBusy={isBusy} busyLabel="Saving…">Save and sign in</SubmitButton>
      </form>
      <div>
        <ResendButton onResend={handleResend} disabled={isBusy} />
        <p role="status" className="text-center font-secondary text-detail text-primary-600 not-empty:mt-3">
          {isResent && "We sent a new code."}
        </p>
      </div>
    </AccountCard>
  );
}

// ─── Steps ────────────────────────────────────────────────────────────────────
// fetch reports "no connection" as a TypeError with the browser's own wording.
const messageFor = (err) =>
  err instanceof TypeError ? "We can't reach the shop right now. Please try again." : err.message;

function signInReason(redirect) {
  if (redirect.startsWith("/checkout")) return "Sign in to continue to checkout.";
  if (redirect === "/cart") return "Your item is in your cart. Sign in to continue.";
  return "See your license, orders and downloads.";
}

function SignInStep({ details, onChange, redirect, googleError, onCreate, onForgot, onCodeSent }) {
  const { login, resendOtp } = useAuth();
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsBusy(true);
    try {
      const result = await login(details.email, details.password);
      if (result.requiresOtp) {
        // Signed up before, but never entered the code. It lasts 10 minutes, so send a new one.
        await resendOtp(result.email);
        onCodeSent(result.email);
      }
    } catch (err) {
      setError(messageFor(err));
      setIsBusy(false);
    }
  };

  return (
    <AccountCard
      title="Sign in"
      description={signInReason(redirect)}
      footer={<>New here? <button type="button" onClick={onCreate} className={LINK}>Create an account</button></>}
    >
      <FormError>{googleError}</FormError>
      <GoogleSignIn redirect={redirect} />
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormError>{error}</FormError>
        <TextField label="Email" type="email" required autoComplete="username" value={details.email} onChange={(e) => onChange({ email: e.target.value })} />
        <div className="relative">
          <PasswordField autoComplete="current-password" value={details.password} onChange={(e) => onChange({ password: e.target.value })} />
          {/* On the label's line, but after the field for the Tab key. */}
          <button type="button" onClick={onForgot} className={`absolute top-0 right-0 rounded-sm font-secondary text-detail text-primary-600 underline underline-offset-4 hover:text-primary-900 ${FOCUS}`}>
            Forgot password?
          </button>
        </div>
        <SubmitButton isBusy={isBusy} busyLabel="Signing in…">Sign in</SubmitButton>
      </form>
    </AccountCard>
  );
}

function ForgotStep({ details, onChange, onBack, onCodeSent }) {
  const { requestPasswordReset } = useAuth();
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsBusy(true);
    try {
      await requestPasswordReset(details.email);
      onCodeSent(details.email);
    } catch (err) {
      setError(messageFor(err));
      setIsBusy(false);
    }
  };

  return (
    <AccountCard
      title="Forgot your password?"
      description="We'll email you a 6-digit code to choose a new one."
      footer={<button type="button" onClick={onBack} className={LINK}>Back to sign in</button>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormError>{error}</FormError>
        <TextField label="Email" type="email" required autoComplete="username" value={details.email} onChange={(e) => onChange({ email: e.target.value })} />
        <SubmitButton isBusy={isBusy} busyLabel="Sending…">Send code</SubmitButton>
      </form>
    </AccountCard>
  );
}

function CreateStep({ details, onChange, redirect, error, onSignIn, onContinue }) {
  return (
    <AccountCard
      title="Create your account"
      description="Step 1 of 2: your sign-in details."
      footer={<>Already have an account? <button type="button" onClick={onSignIn} className={LINK}>Sign in</button></>}
    >
      <GoogleSignIn redirect={redirect} />
      <form onSubmit={(e) => { e.preventDefault(); onContinue(); }} className="space-y-4">
        <FormError>{error}</FormError>
        <TextField label="Your name" required autoComplete="name" value={details.name} onChange={(e) => onChange({ name: e.target.value })} />
        <TextField label="Email" type="email" required autoComplete="username" value={details.email} onChange={(e) => onChange({ email: e.target.value })} />
        <PasswordField autoComplete="new-password" minLength={6} hint="At least 6 characters." value={details.password} onChange={(e) => onChange({ password: e.target.value })} />
        <SubmitButton>Continue</SubmitButton>
      </form>
    </AccountCard>
  );
}

function BusinessStep({ details, onChange, onBack, onEmailTaken, onCodeSent }) {
  const { register } = useAuth();
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = phoneProblem(details.phone);
    setError(problem);
    if (problem) return;
    setIsBusy(true);
    try {
      const { email } = await register(details);
      onCodeSent(email);
    } catch (err) {
      if (err.isEmailTaken) return onEmailTaken(err.message);
      setError(messageFor(err));
      setIsBusy(false);
    }
  };

  return (
    <AccountCard title="About your business" description="Step 2 of 2. Next, we'll email you a 6-digit code.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <BusinessFields values={details} onChange={onChange} />
        <FormError>{error}</FormError>
        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onBack} disabled={isBusy} className={SECONDARY}>Back</button>
          <SubmitButton isBusy={isBusy} busyLabel="Creating…" className="flex-1">Create account</SubmitButton>
        </div>
      </form>
    </AccountCard>
  );
}

/** After signing in with Google, which doesn't know about the business. */
function CompleteProfileStep() {
  const { completeProfile, logout } = useAuth();
  const [details, setDetails] = useState(EMPTY_BUSINESS);
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = phoneProblem(details.phone);
    setError(problem);
    if (problem) return;
    setIsBusy(true);
    try {
      await completeProfile(details); // The page moves on once the profile is complete.
    } catch (err) {
      setError(messageFor(err));
      setIsBusy(false);
    }
  };

  return (
    <AccountCard
      title="About your business"
      description="One last step before you can shop."
      footer={<>Not your account? <button type="button" onClick={logout} className={LINK}>Sign out</button></>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <BusinessFields values={details} onChange={(patch) => setDetails((all) => ({ ...all, ...patch }))} />
        <FormError>{error}</FormError>
        <SubmitButton isBusy={isBusy} busyLabel="Saving…">Save and continue</SubmitButton>
      </form>
    </AccountCard>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function Account() {
  const { user, loginWithToken, isProfileComplete } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [googleRedirect, setGoogleRedirect] = useState("/");
  const redirect = searchParams.get("redirect") || googleRedirect;
  const token = searchParams.get("token");
  const googleFailed = searchParams.get("error") === "google_failed";

  const [step, setStep] = useState("signin"); // "signin" | "create" | "business" | "code" | "forgot" | "newPassword"
  const [details, setDetails] = useState({ name: "", email: "", password: "", ...EMPTY_BUSINESS });
  const [code, setCode] = useState(null); // { email, from }: where the code went, and the step to go back to
  const [createError, setCreateError] = useState("");
  const [googleError, setGoogleError] = useState(
    googleFailed ? "Google sign-in failed. Please try again." : ""
  );
  const [isCheckingToken, setIsCheckingToken] = useState(!!token);

  const needsProfile = !!user && !isProfileComplete;
  const shownStep = needsProfile ? "profile" : step;

  // Google sends people back here with a token in the address, or an error.
  useEffect(() => {
    if (!token && !googleFailed) return;
    const savedRedirect = window.sessionStorage.getItem(GOOGLE_REDIRECT) || "/";
    setGoogleRedirect(savedRedirect);
    // The token never stays in the address. Where they were going does, for a reload.
    const url = new URL(window.location.href);
    url.searchParams.delete("token");
    url.searchParams.set("redirect", savedRedirect);
    window.history.replaceState({}, "", url.toString());

    if (!token) return;
    loginWithToken(token)
      .catch((err) => setGoogleError(messageFor(err)))
      .finally(() => setIsCheckingToken(false));
  }, [token, googleFailed]);

  // Signed in, by any route: carry on to where they were going.
  useEffect(() => {
    if (user && isProfileComplete) navigate(redirect, { replace: true });
  }, [user, isProfileComplete, navigate, redirect]);

  // Each new step starts at its top, in its first field. Not on phones, where
  // that would open the keyboard over the form.
  const cardRef = useRef(null);
  const lastStep = useRef(shownStep);
  useEffect(() => {
    if (lastStep.current === shownStep) return;
    lastStep.current = shownStep;
    window.scrollTo(0, 0);
    if (shownStep === "code" || shownStep === "newPassword") return; // The code field focuses itself.
    const canType = window.matchMedia("(pointer: fine)").matches;
    cardRef.current?.querySelector(canType ? "form input" : "h1")?.focus({ preventScroll: true });
  }, [shownStep]);

  const updateDetails = (patch) => setDetails((all) => ({ ...all, ...patch }));
  const goTo = (nextStep) => {
    setCreateError("");
    setGoogleError("");
    setStep(nextStep);
  };
  const showCode = (email, from, nextStep = "code") => {
    setCode({ email, from });
    goTo(nextStep);
  };

  const renderStep = () => {
    if (needsProfile) return <CompleteProfileStep />;
    if (step === "code") return <CodeStep email={code.email} onBack={() => goTo(code.from)} />;
    if (step === "newPassword") return <NewPasswordStep email={code.email} onBack={() => goTo(code.from)} />;
    if (step === "forgot") {
      return (
        <ForgotStep
          details={details}
          onChange={updateDetails}
          onBack={() => goTo("signin")}
          onCodeSent={(email) => showCode(email, "forgot", "newPassword")}
        />
      );
    }
    if (step === "business") {
      return (
        <BusinessStep
          details={details}
          onChange={updateDetails}
          onBack={() => goTo("create")}
          onEmailTaken={(message) => {
            goTo("create");
            setCreateError(message);
          }}
          onCodeSent={(email) => showCode(email, "create")}
        />
      );
    }
    if (step === "create") {
      return (
        <CreateStep
          details={details}
          onChange={updateDetails}
          redirect={redirect}
          error={createError}
          onSignIn={() => goTo("signin")}
          onContinue={() => goTo("business")}
        />
      );
    }
    return (
      <SignInStep
        details={details}
        onChange={updateDetails}
        redirect={redirect}
        googleError={googleError}
        onCreate={() => goTo("create")}
        onForgot={() => goTo("forgot")}
        onCodeSent={(email) => showCode(email, "signin")}
      />
    );
  };

  if (isCheckingToken || (user && isProfileComplete)) {
    return (
      <p role="status" className="flex items-center justify-center gap-2.5 px-6 py-24 font-secondary text-primary-600">
        <Spinner /> Signing you in…
      </p>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
      <div ref={cardRef} className="overflow-hidden rounded-xl border border-primary-200 bg-white shadow-sm">
        {renderStep()}
      </div>
    </div>
  );
}
