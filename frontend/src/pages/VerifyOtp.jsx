import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { verifyOtp } from "../services/authService";
import BrandLogo from "../components/BrandLogo";

export default function VerifyOtp() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || localStorage.getItem("CodeVignexa-pending-email") || "";
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const refs = useRef([]);

  useEffect(() => { if (!email) navigate("/register", { replace: true }); }, [email, navigate]);

  const update = (index, value) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...otp]; next[index] = digit; setOtp(next);
    if (digit && index < 5) refs.current[index + 1]?.focus();
  };

  const keyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) refs.current[index - 1]?.focus();
  };

  const submit = async (e) => {
    e.preventDefault(); setError("");
    try {
      setLoading(true);
      const response = await verifyOtp({ email, otp: otp.join("") });
      if (response.data?.token) localStorage.setItem("token", response.data.token);
      localStorage.removeItem("CodeVignexa-pending-email");
      navigate("/home", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "The verification code is invalid or expired.");
    } finally { setLoading(false); }
  };

  return <AuthShell eyebrow="EMAIL VERIFICATION" title="Verify your account" subtitle={`Enter the 6-digit code sent to ${email || "your email address"}.`}>
    {error && <div className="alert error">{error}</div>}
    <form onSubmit={submit} className="form-stack">
      <div className="otp-label-row"><span>Verification code</span><span>6 digits</span></div>
      <div className="otp-grid">
        {otp.map((value, i) => <input key={i} ref={(el) => { refs.current[i] = el; }} value={value} onChange={(e) => update(i, e.target.value)} onKeyDown={(e) => keyDown(i, e)} inputMode="numeric" maxLength={1} aria-label={`OTP digit ${i + 1}`} />)}
      </div>
      <button className="primary-button wide" disabled={loading || otp.join("").length !== 6}>{loading ? "Verifying..." : "Verify email"}</button>
    </form>
    <p className="auth-bottom"><Link to="/register">Back to registration</Link></p>
  </AuthShell>;
}

function AuthShell({ eyebrow, title, subtitle, children }) {
  return <div className="auth-page single-auth">
    <section className="auth-panel full-auth">
      <div className="auth-card auth-card-narrow">
        <BrandLogo />
        <span className="eyebrow">{eyebrow}</span><h2>{title}</h2><p className="auth-subtitle">{subtitle}</p>
        {children}
      </div>
    </section>
  </div>;
}
