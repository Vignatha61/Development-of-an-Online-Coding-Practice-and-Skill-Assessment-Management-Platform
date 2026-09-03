import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { forgotPassword, verifyResetOtp, resetPassword } from "../services/authService";
import BrandLogo from "../components/BrandLogo";

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [passwords, setPasswords] = useState({ newPassword: "", confirmPassword: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const refs = useRef([]);

  const requestOtp = async (e) => {
    e.preventDefault(); setError("");
    try { setLoading(true); await forgotPassword({ email }); setStep(2); }
    catch (err) { setError(err.response?.data?.message || "Unable to send the reset code."); }
    finally { setLoading(false); }
  };

  const updateOtp = (i, value) => {
    const next = [...otp]; next[i] = value.replace(/\D/g, "").slice(-1); setOtp(next);
    if (next[i] && i < 5) refs.current[i + 1]?.focus();
  };

  const verify = async (e) => {
    e.preventDefault(); setError("");
    try { setLoading(true); await verifyResetOtp({ email, otp: otp.join("") }); setStep(3); }
    catch (err) { setError(err.response?.data?.message || "The reset code is invalid or expired."); }
    finally { setLoading(false); }
  };

  const reset = async (e) => {
    e.preventDefault(); setError("");
    if (passwords.newPassword !== passwords.confirmPassword) { setError("Passwords do not match."); return; }
    try { setLoading(true); await resetPassword({ email, newPassword: passwords.newPassword }); setStep(4); }
    catch (err) { setError(err.response?.data?.message || "Unable to reset your password."); }
    finally { setLoading(false); }
  };

  return <div className="auth-page single-auth">
    <section className="auth-panel full-auth">
      <div className="auth-card auth-card-narrow">
        <BrandLogo />
        <span className="eyebrow">ACCOUNT RECOVERY</span>
        <div className="auth-progress"><span className={step >= 1 ? "done" : ""}>01</span><i/><span className={step >= 2 ? "done" : ""}>02</span><i/><span className={step >= 3 ? "done" : ""}>03</span></div>
        <h2>{step === 1 ? "Forgot your password?" : step === 2 ? "Verify reset code" : step === 3 ? "Create a new password" : "Password updated"}</h2>
        <p className="auth-subtitle">{step === 1 ? "We'll send a secure one-time code to your registered email." : step === 2 ? `Enter the 6-digit code sent to ${email}.` : step === 3 ? "Choose a strong password to protect your account." : "Your password has been changed successfully."}</p>
        {error && <div className="alert error">{error}</div>}

        {step === 1 && <form onSubmit={requestOtp} className="form-stack"><label>Email address<input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} required autoFocus /></label><button className="primary-button wide" disabled={loading}>{loading ? "Sending code..." : "Send verification code"}</button></form>}
        {step === 2 && <form onSubmit={verify} className="form-stack"><div className="otp-grid">{otp.map((v,i)=><input key={i} ref={(el)=>{refs.current[i]=el}} value={v} onChange={(e)=>updateOtp(i,e.target.value)} inputMode="numeric" maxLength={1} />)}</div><button className="primary-button wide" disabled={loading || otp.join("").length !== 6}>{loading ? "Verifying..." : "Verify code"}</button><button type="button" className="text-button" onClick={()=>setStep(1)}>Use another email</button></form>}
        {step === 3 && <form onSubmit={reset} className="form-stack"><label>New password<input type="password" value={passwords.newPassword} onChange={(e)=>setPasswords({...passwords,newPassword:e.target.value})} required minLength={6} /></label><label>Confirm password<input type="password" value={passwords.confirmPassword} onChange={(e)=>setPasswords({...passwords,confirmPassword:e.target.value})} required minLength={6} /></label><button className="primary-button wide" disabled={loading}>{loading ? "Updating..." : "Reset password"}</button></form>}
        {step === 4 && <><div className="success-panel"><span>✓</span><strong>Password changed successfully.</strong><p>You can now sign in with your new password.</p></div><Link to="/" className="primary-button wide">Return to sign in</Link></>}
        {step < 4 && <p className="auth-bottom"><Link to="/">Back to sign in</Link></p>}
      </div>
    </section>
  </div>;
}
