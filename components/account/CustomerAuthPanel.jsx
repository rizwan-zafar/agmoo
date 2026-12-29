"use client";

import { useEffect, useState } from "react";
import Input from "@/components/common/Input";
import Textarea from "@/components/common/Textarea";
import Button from "@/components/common/Button";
import { useToast } from "@/components/common/ToastContext";
import ShopPicUploader from "@/components/account/ShopPicUploader";

const loginEmpty = { email: "", password: "" };
const registerEmpty = {
  name: "",
  shopName: "",
  phone: "",
  email: "",
  address: "",
  shopPic: "",
  password: "",
  confirmPassword: "",
};

export default function CustomerAuthPanel({
  initialMode = "login",
  onSuccess,
  loginSubmitLabel = "Sign in",
  registerSubmitLabel = "Create account",
  showIntro = true,
}) {
  const { showToast } = useToast();
  const [authMode, setAuthMode] = useState(initialMode);
  const [signupRole, setSignupRole] = useState("RETAIL");
  const [loginForm, setLoginForm] = useState(loginEmpty);
  const [registerForm, setRegisterForm] = useState(registerEmpty);
  const [authErrors, setAuthErrors] = useState({});
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [shopPicUploading, setShopPicUploading] = useState(false);
  const [verifyStep, setVerifyStep] = useState(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [verifySubmitting, setVerifySubmitting] = useState(false);

  useEffect(() => {
    setAuthMode(initialMode);
  }, [initialMode]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthErrors({});
    setAuthSubmitting(true);
    try {
      const res = await fetch("/api/auth/customer/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.errors) setAuthErrors(data.errors);
        if (data.needsVerification) {
          setVerifyStep({ email: data.email || loginForm.email.trim().toLowerCase() });
          setVerifyCode("");
          showToast(data.error || "Check your email for a verification code.", "error");
          return;
        }
        showToast(data.error || "Could not sign in", "error");
        return;
      }
      showToast("Signed in");
      onSuccess?.(data.customer);
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setAuthErrors({});
    setAuthSubmitting(true);
    try {
      const res = await fetch("/api/auth/customer/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...registerForm, role: signupRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.errors) setAuthErrors(data.errors);
        showToast(data.error || "Could not create account", "error");
        return;
      }
      if (data.needsVerification) {
        setVerifyStep({ email: data.email || registerForm.email.trim().toLowerCase() });
        setVerifyCode("");
        showToast(data.message || "Check your email for a verification code.");
        return;
      }
      if (data.pendingApproval) {
        showToast(data.message || "Application submitted — await admin approval.", "success");
        setRegisterForm(registerEmpty);
        setAuthMode("login");
        return;
      }
      showToast("Account created");
      onSuccess?.(data.customer);
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const isDistributor = signupRole === "DISTRIBUTOR";

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    if (!verifyStep?.email) return;
    setVerifySubmitting(true);
    try {
      const res = await fetch("/api/auth/customer/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: verifyStep.email, code: verifyCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not verify email", "error");
        return;
      }
      if (data.pendingApproval) {
        showToast(data.message || "Application submitted — await admin approval.", "success");
        setVerifyStep(null);
        setVerifyCode("");
        setAuthMode("login");
        return;
      }
      showToast("Email verified");
      setVerifyStep(null);
      onSuccess?.(data.customer);
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setVerifySubmitting(false);
    }
  };

  const handleResendCode = async () => {
    if (!verifyStep?.email) return;
    try {
      await fetch("/api/auth/customer/resend-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: verifyStep.email }),
      });
      showToast("If your account needs verification, we sent a new code.");
    } catch {
      showToast("Network error. Please try again.", "error");
    }
  };

  if (verifyStep) {
    return (
      <div className="w-full max-w-md mx-auto">
        <p className="text-center text-[11px] font-bold uppercase tracking-[0.22em] text-red-600 mb-5">
          Verify email
        </p>
        <header className="text-center mb-8">
          <h1 className="font-display text-3xl font-bold text-ink-900 tracking-tight">Check your email</h1>
          <p className="text-slate-500 mt-2 text-sm leading-relaxed">
            We sent a 6-digit code to <span className="font-semibold text-slate-700">{verifyStep.email}</span>.
          </p>
        </header>
        <form onSubmit={handleVerifyEmail} className="flex flex-col gap-4">
          <Input
            label="Verification code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={verifyCode}
            onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="123456"
            className="rounded-xl py-3 tracking-[0.35em] text-center text-lg font-semibold"
            required
          />
          <Button type="submit" size="lg" loading={verifySubmitting} className="w-full rounded-xl">
            Verify email
          </Button>
          <button
            type="button"
            onClick={handleResendCode}
            className="text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            Send a new code
          </button>
          <button
            type="button"
            onClick={() => {
              setVerifyStep(null);
              setVerifyCode("");
            }}
            className="text-sm font-medium text-slate-500 hover:text-slate-800"
          >
            Back
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="w-full">
      <p className="text-center text-[11px] font-bold uppercase tracking-[0.22em] text-red-600 mb-5">
        Agmoo buyers
      </p>

      <fieldset className="flex justify-center mb-6">
        <legend className="sr-only">Account mode</legend>
        <div className="inline-flex p-1 rounded-2xl bg-slate-100/90 border border-slate-200/80">
          <ModeTab active={authMode === "login"} onClick={() => switchMode("login", setAuthMode, setAuthErrors)}>
            Sign in
          </ModeTab>
          <ModeTab active={authMode === "register"} onClick={() => switchMode("register", setAuthMode, setAuthErrors)}>
            Sign up
          </ModeTab>
        </div>
      </fieldset>

      {showIntro ? (
        <header className="text-center max-w-lg mx-auto mb-8">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink-900 tracking-tight">
            {authMode === "login" ? "Welcome back" : "Join Agmoo"}
          </h1>
          <p className="text-slate-500 mt-2 text-sm sm:text-base leading-relaxed">
            {authMode === "login"
              ? "Sign in with your email and password to checkout faster."
              : "Choose retail or distributor — one account for COD orders."}
          </p>
        </header>
      ) : null}

      {authMode === "login" ? (
        <div key="login" className="max-w-md mx-auto animate-fade-in">
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <FieldGroup>
              <Input
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                value={loginForm.email}
                onChange={(e) => setLoginForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="you@example.com"
                error={authErrors.email}
                className="rounded-xl py-3"
                required
              />
              <Input
                label="Password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={loginForm.password}
                onChange={(e) => setLoginForm((f) => ({ ...f, password: e.target.value }))}
                error={authErrors.password}
                className="rounded-xl py-3"
                required
              />
            </FieldGroup>
            <Button
              type="submit"
              size="lg"
              loading={authSubmitting}
              className="w-full mt-2 rounded-xl shadow-lg shadow-red-600/25"
            >
              {loginSubmitLabel}
            </Button>
          </form>
        </div>
      ) : (
        <form key="register" onSubmit={handleRegister} className="animate-fade-in flex flex-col gap-5 max-w-2xl mx-auto w-full">
          <fieldset className="flex justify-center">
            <legend className="sr-only">Account type</legend>
            <div className="inline-flex p-1 rounded-2xl bg-slate-100/90 border border-slate-200/80 w-full sm:w-auto">
              <ModeTab
                active={signupRole === "RETAIL"}
                onClick={() => {
                  setSignupRole("RETAIL");
                  setAuthErrors({});
                }}
                className="flex-1 sm:flex-none"
              >
                Single customer
              </ModeTab>
              <ModeTab
                active={signupRole === "DISTRIBUTOR"}
                onClick={() => {
                  setSignupRole("DISTRIBUTOR");
                  setAuthErrors({});
                }}
                className="flex-1 sm:flex-none"
              >
                Distributor
              </ModeTab>
            </div>
          </fieldset>

          <BentoSection title="You" subtitle="Who we should put on the order">
            <Input
              label="Full name"
              name="name"
              autoComplete="name"
              value={registerForm.name}
              onChange={(e) => setRegisterForm((f) => ({ ...f, name: e.target.value }))}
              error={authErrors.name}
              className="rounded-xl py-3"
              required
            />
            {isDistributor ? (
              <Input
                label="Shop name"
                name="shopName"
                value={registerForm.shopName}
                onChange={(e) => setRegisterForm((f) => ({ ...f, shopName: e.target.value }))}
                error={authErrors.shopName}
                className="rounded-xl py-3"
                required
              />
            ) : null}
          </BentoSection>

          <BentoSection title="Contact" subtitle="Phone on the box; email for sign-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={registerForm.phone}
                onChange={(e) => setRegisterForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="0300 1234567"
                error={authErrors.phone}
                className="rounded-xl py-3"
                required
              />
              <Input
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                value={registerForm.email}
                onChange={(e) => setRegisterForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="you@example.com"
                error={authErrors.email}
                className="rounded-xl py-3"
                required
              />
            </div>
          </BentoSection>

          <BentoSection title="Delivery" subtitle="Where we send your order">
            <Textarea
              label="Address"
              name="address"
              rows={2}
              autoComplete="street-address"
              value={registerForm.address}
              onChange={(e) => setRegisterForm((f) => ({ ...f, address: e.target.value }))}
              error={authErrors.address}
              className="rounded-xl"
              required
            />
            {isDistributor ? (
              <ShopPicUploader
                value={registerForm.shopPic}
                onChange={(url) => setRegisterForm((f) => ({ ...f, shopPic: url }))}
                error={authErrors.shopPic}
                onUploadingChange={setShopPicUploading}
              />
            ) : null}
          </BentoSection>

          <BentoSection title="Security" subtitle="Minimum 6 characters">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Password"
                name="password"
                type="password"
                autoComplete="new-password"
                value={registerForm.password}
                onChange={(e) => setRegisterForm((f) => ({ ...f, password: e.target.value }))}
                error={authErrors.password}
                className="rounded-xl py-3"
                required
              />
              <Input
                label="Confirm password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={registerForm.confirmPassword}
                onChange={(e) => setRegisterForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                error={authErrors.confirmPassword}
                className="rounded-xl py-3"
                required
              />
            </div>
          </BentoSection>

          {isDistributor ? (
            <p className="text-xs text-slate-500 text-center px-2">
              Distributor accounts need admin approval before you can sign in.
            </p>
          ) : null}

          <Button
            type="submit"
            size="lg"
            loading={authSubmitting || shopPicUploading}
            disabled={shopPicUploading}
            className="w-full rounded-xl shadow-lg shadow-red-600/25 mt-1"
          >
            {shopPicUploading
              ? "Uploading photo…"
              : isDistributor
                ? "Submit application"
                : registerSubmitLabel}
          </Button>
        </form>
      )}
    </div>
  );
}

function switchMode(mode, setAuthMode, setAuthErrors) {
  setAuthMode(mode);
  setAuthErrors({});
}

function ModeTab({ active, onClick, children, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-w-[7.5rem] rounded-xl px-5 sm:px-6 py-2.5 text-sm font-semibold transition-all duration-200 ${className} ${
        active ? "bg-white text-red-700 shadow-md shadow-red-600/10" : "text-slate-500 hover:text-slate-800"
      }`}
    >
      {children}
    </button>
  );
}

function BentoSection({ title, subtitle, children }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5">
      <div className="mb-4">
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink-900">{title}</h2>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

function FieldGroup({ children }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4 sm:p-5 flex flex-col gap-4">{children}</div>
  );
}