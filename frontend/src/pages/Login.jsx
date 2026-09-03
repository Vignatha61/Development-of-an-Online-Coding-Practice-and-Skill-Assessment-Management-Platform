import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { login } from "../services/authService";
import BrandLogo from "../components/BrandLogo";

export default function Login(){
  const navigate=useNavigate(),location=useLocation();
  const [form,setForm]=useState({email:"",password:""}),[loading,setLoading]=useState(false),[error,setError]=useState("");
  const submit=async(e)=>{e.preventDefault();setError("");try{setLoading(true);const r=await login(form);if(!r.data?.token)throw new Error("No login token returned.");localStorage.setItem("token",r.data.token);navigate(location.state?.from||"/home",{replace:true});}catch(err){setError(err.response?.data?.message||(err.response?.status===401?"Invalid email or password.":"Unable to connect to the backend."));}finally{setLoading(false)}};
  return <AuthLayout eyebrow="CODING PERFORMANCE PLATFORM" title={<>Build skills that<br/><em>stand up to pressure.</em></>} copy="A focused environment to solve problems, execute code, track performance, and build interview-ready confidence.">
    <div className="auth-card"><BrandLogo/><span className="eyebrow">WELCOME BACK</span><h2>Sign in to CodeVignexa</h2><p className="auth-subtitle">Continue your practice from where you left off.</p>{error&&<div className="alert error">{error}</div>}
      <form onSubmit={submit} className="form-stack"><label>Email address<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required autoComplete="email"/></label><label>Password<input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required autoComplete="current-password"/></label><div className="auth-links"><Link to="/forgot-password">Forgot password?</Link></div><button className="primary-button wide" disabled={loading}>{loading?"Signing in...":"Sign in"}</button></form>
      <p className="auth-bottom">New to CodeVignexa? <Link to="/register">Create an account</Link></p>
    </div>
  </AuthLayout>;
}
function AuthLayout({eyebrow,title,copy,children}){return <div className="auth-page"><section className="auth-visual"><BrandLogo light/><div className="visual-content"><span className="eyebrow light">{eyebrow}</span><h1>{title}</h1><p>{copy}</p><div className="visual-points"><span>✓ Structured DSA practice</span><span>✓ Secure code execution</span><span>✓ Progress, streaks & rewards</span></div></div><div className="visual-footer">CodeVignexa • CODE • SOLVE • EXECUTE • ACHIEVE</div></section><section className="auth-panel">{children}</section></div>}
