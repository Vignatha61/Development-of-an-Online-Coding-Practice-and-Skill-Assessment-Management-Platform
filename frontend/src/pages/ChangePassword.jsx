import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import BrandLogo from "../components/BrandLogo";
import { changePassword } from "../services/authService";

export default function ChangePassword() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ currentPassword:"", newPassword:"", confirmPassword:"" });
  const [loading,setLoading]=useState(false); const [error,setError]=useState(""); const [success,setSuccess]=useState("");
  const submit=async(e)=>{e.preventDefault();setError("");setSuccess("");if(form.newPassword!==form.confirmPassword){setError("New password and confirmation do not match.");return;}try{setLoading(true);await changePassword(form);setSuccess("Password changed successfully.");setForm({currentPassword:"",newPassword:"",confirmPassword:""});}catch(err){setError(err.response?.data?.message||"Unable to change password.");}finally{setLoading(false);}};
  return <div className="app-shell"><Navbar/><main className="main-content"><div className="content-container narrow-page">
    <div className="page-heading"><div><span className="eyebrow">SECURITY</span><h1>Change password</h1><p>Update your account password securely.</p></div></div>
    <div className="panel-card security-card"><div className="security-brand"><BrandLogo compact/><span>JWT-protected account security</span></div>{error&&<div className="alert error">{error}</div>}{success&&<div className="alert success">{success}</div>}
      <form onSubmit={submit} className="form-stack"><label>Current password<input type="password" value={form.currentPassword} onChange={e=>setForm({...form,currentPassword:e.target.value})} required autoComplete="current-password"/></label><label>New password<input type="password" value={form.newPassword} onChange={e=>setForm({...form,newPassword:e.target.value})} required minLength={6} autoComplete="new-password"/></label><label>Confirm new password<input type="password" value={form.confirmPassword} onChange={e=>setForm({...form,confirmPassword:e.target.value})} required minLength={6} autoComplete="new-password"/></label><div className="security-note">Use a password you do not reuse on other services.</div><div className="form-actions"><button type="button" className="secondary-button" onClick={()=>navigate("/profile")}>Cancel</button><button className="primary-button" disabled={loading}>{loading?"Updating...":"Change password"}</button></div></form>
    </div>
  </div></main></div>;
}
