import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { getCurrentUser } from "../services/userService";
import BrandLogo from "../components/BrandLogo";

const platformsKey="CodeVignexa-platforms";
export default function Settings(){
 const [user,setUser]=useState(null),[appearance,setAppearance]=useState(localStorage.getItem("CodeVignexa-appearance")||"system"),[difficulty,setDifficulty]=useState(localStorage.getItem("CodeVignexa-difficulty")||"ALL"),[platforms,setPlatforms]=useState(JSON.parse(localStorage.getItem(platformsKey)||"[]")),[platform,setPlatform]=useState("");
 useEffect(()=>{getCurrentUser().then(r=>setUser(r.data)).catch(()=>{})},[]);
 const saveAppearance=v=>{setAppearance(v);localStorage.setItem("CodeVignexa-appearance",v);document.documentElement.dataset.theme=v};
 const saveDifficulty=v=>{setDifficulty(v);localStorage.setItem("CodeVignexa-difficulty",v)};
 const addPlatform=()=>{if(!platform.trim())return;const next=[...platforms,platform.trim()].slice(0,8);setPlatforms(next);localStorage.setItem(platformsKey,JSON.stringify(next));setPlatform("")};
 const remove=p=>{const next=platforms.filter(x=>x!==p);setPlatforms(next);localStorage.setItem(platformsKey,JSON.stringify(next))};
 const name=user?.fullName||user?.username||"Coder";
 return <div className="app-shell"><Navbar/><main className="main-content"><div className="content-container">
  <div className="page-heading"><div><span className="eyebrow">ACCOUNT CONTROL</span><h1>Profile & settings</h1><p>Manage your identity, appearance and account security.</p></div></div>
  <section className="settings-layout">
   <div className="panel-card profile-card"><div className="profile-large">{name.charAt(0).toUpperCase()}</div><h2>{name}</h2><p>{user?.email||"—"}</p><div className="profile-info"><div><span>Username</span><strong>{user?.username||"—"}</strong></div><div><span>Role</span><strong>{user?.role||"USER"}</strong></div><div><span>Member since</span><strong>{user?.createdAt?new Date(user.createdAt).toLocaleDateString():"—"}</strong></div></div><Link to="/certificate" className="profile-certificate">◇ View certificate</Link></div>
   <div className="panel-card settings-sections">
    <Setting title="Website appearance"><p>Choose a clean light interface, dark interface, or follow your system setting.</p><div className="segmented">{["system","light","dark"].map(v=><button key={v} className={appearance===v?"selected":""} onClick={()=>saveAppearance(v)}>{v[0].toUpperCase()+v.slice(1)}</button>)}</div></Setting>
    <Setting title="Problem preference"><p>Set the default difficulty used by future recommendations.</p><select value={difficulty} onChange={e=>saveDifficulty(e.target.value)}><option value="ALL">All problems</option><option value="EASY">Only Easy</option><option value="MEDIUM">Only Medium</option><option value="HARD">Only Hard</option></select></Setting>
    <Setting title="Account security"><p>Your password controls are connected to the completed authentication backend.</p><Link to="/change-password" className="secondary-button">Change password →</Link></Setting>
    <Setting title="Other coding platforms"><p>Keep your external coding profiles together for your own reference.</p><div className="inline-form"><input value={platform} onChange={e=>setPlatform(e.target.value)} placeholder="e.g. LeetCode, CodeChef, HackerRank"/><button className="secondary-button" onClick={addPlatform}>Add</button></div><div className="tag-row">{platforms.map(p=><button className="tag removable" key={p} onClick={()=>remove(p)}>{p} ×</button>)}</div></Setting>
   </div>
  </section>
 </div></main></div>;
}
function Setting({title,children}){return <section className="setting-section"><h3>{title}</h3>{children}</section>}
