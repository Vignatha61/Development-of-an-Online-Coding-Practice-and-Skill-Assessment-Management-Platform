import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { getUserSubmissions } from "../services/submissionService";
import { getCurrentUser } from "../services/userService";
import { humanDate, statusMeta } from "../utils/uiUtils";

export default function Submissions(){
 const [items,setItems]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(""),[filter,setFilter]=useState("ALL");
 useEffect(()=>{let active=true;(async()=>{try{const u=await getCurrentUser();const r=await getUserSubmissions(u.data.id);if(active)setItems(Array.isArray(r.data)?r.data:[])}catch{if(active)setError("Unable to fetch your submissions.")}finally{if(active)setLoading(false)}})();return()=>{active=false}},[]);
 const sorted=useMemo(()=>items.filter(s=>filter==="ALL"||String(s.status).toUpperCase()===filter).sort((a,b)=>new Date(b.submittedAt||0)-new Date(a.submittedAt||0)),[items,filter]);
 const accepted=items.filter(s=>String(s.status).toUpperCase()==="ACCEPTED").length;
 return <div className="app-shell"><Navbar/><main className="main-content"><div className="content-container">
  <div className="page-heading"><div><span className="eyebrow">ACTIVITY CENTER</span><h1>My submissions</h1><p>Your latest evaluation appears first. Review every attempt by problem and result.</p></div><Link to="/problems" className="primary-button">Solve a problem</Link></div>
  <div className="submission-summary"><div><span>Total attempts</span><strong>{items.length}</strong></div><div><span>Accepted</span><strong>{accepted}</strong></div><div><span>Acceptance rate</span><strong>{items.length?Math.round(accepted/items.length*100):0}%</strong></div><div><span>Latest attempt</span><strong>{items[0]?.submittedAt?new Date(items.slice().sort((a,b)=>new Date(b.submittedAt)-new Date(a.submittedAt))[0].submittedAt).toLocaleDateString():"—"}</strong></div></div>
  <div className="submission-toolbar"><div><span className="toolbar-label">Filter</span>{["ALL","ACCEPTED","WRONG_ANSWER","TIME_LIMIT_EXCEEDED","COMPILATION_ERROR","RUNTIME_ERROR","MEMORY_LIMIT_EXCEEDED"].map(v=><button key={v} className={filter===v?"selected":""} onClick={()=>setFilter(v)}>{v==="ALL"?"All":v.replaceAll("_"," ")}</button>)}</div><span className="latest-note">Newest first</span></div>
  {error&&<div className="alert error">{error}</div>}{loading?<div className="loading-box large">Loading submission history...</div>:sorted.length===0?<div className="empty-state"><div>◷</div><h2>No matching submissions</h2><p>Your submission history will appear here after you submit a solution.</p><Link to="/problems" className="primary-button">Browse problems</Link></div>:<div className="panel-card"><div className="table-wrap"><table className="data-table"><thead><tr><th>Problem</th><th>Language</th><th>Status</th><th>Runtime</th><th>Memory</th><th>Submitted</th><th></th></tr></thead><tbody>{sorted.map(s=>{const [cls,icon,label]=statusMeta(s.status);return <tr key={s.id}><td><Link to={`/problems/${s.problemId}/submit`} className="table-link">{s.problemTitle||`Problem #${s.problemId}`}</Link><small className="table-subtext">Submission #{s.id}</small></td><td>{s.language||"—"}</td><td><span className={cls}>{icon} {label}</span></td><td>{s.executionTime??0} ms</td><td>{s.memoryUsed??0} KB</td><td>{humanDate(s.submittedAt)}</td><td><Link className="table-action" to={`/problems/${s.problemId}/submit`}>Open</Link></td></tr>})}</tbody></table></div></div>}
 </div></main></div>;
}
