// client/src/pages/AdminTimeline.jsx
// CHANGES FROM PREVIOUS VERSION:
// 1. REMOVED the "How it works" yellow info box at the bottom
// 2. All other logic unchanged

import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import api from "../utils/api";

const WEEKS = [1, 2, 3, 4];

export default function AdminTimeline() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [entries, setEntries] = useState({ 1: null, 2: null, 3: null, 4: null });
  const [editing, setEditing] = useState(null);
  const [form, setForm]       = useState({ task: "", question: "", deadline: "" });
  const [saving, setSaving]   = useState(false);
  const [msg, setMsg]         = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchTimeline(); }, []);

  const fetchTimeline = async () => {
    try {
      const res = await api.get("/timeline/admin");
      const map = { 1: null, 2: null, 3: null, 4: null };
      (res.data.weeks || []).forEach(w => { map[w.week] = w; });
      setEntries(map);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (weekNo) => {
    setEditing(weekNo);
    const entry = entries[weekNo];
    setForm({
      task:     entry?.task     || "",
      question: entry?.question || "",
      deadline: entry?.deadline ? entry.deadline.slice(0, 10) : "",
    });
    setMsg("");
  };

  const cancelEdit = () => { setEditing(null); setForm({ task: "", question: "", deadline: "" }); };

  const saveWeek = async (weekNo) => {
    if (!form.task.trim()) { setMsg("Task cannot be empty"); return; }
    setSaving(true);
    try {
      await api.post("/timeline", { week: weekNo, task: form.task, question: form.question, deadline: form.deadline || null });
      setMsg(`✅ Week ${weekNo} saved!`);
      setEditing(null);
      fetchTimeline();
    } catch (err) {
      setMsg(err.response?.data?.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const clearWeek = async (weekNo) => {
    if (!window.confirm(`Clear Week ${weekNo} task?`)) return;
    try {
      await api.delete(`/timeline/${weekNo}`);
      fetchTimeline();
    } catch (err) { console.error(err); }
  };

  const sidebarTabs = [
    { label: "All Interns", path: "/admin/dashboard" },
    { label: "Overview",    path: "/admin/dashboard" },
    { label: "Timeline",    path: "/admin/timeline",  active: true },
  ];

  if (loading) return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:"#f0f4ff" }}>
      <div style={{ width:44, height:44, border:"4px solid #4f46e5", borderTopColor:"transparent", borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />
      <style>{`@keyframes spin { to { transform:rotate(360deg) } }`}</style>
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", display:"flex", background:"#f0f4ff", fontFamily:"'Inter',sans-serif" }}>
      {/* Sidebar */}
      <aside style={{ width:220, background:"#1e3a5f", color:"#fff", display:"flex", flexDirection:"column", padding:"24px 16px", gap:4 }}>
        <div style={{ marginBottom:24, display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:36, height:36, background:"#4f46e5", borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, fontSize:14 }}>IH</div>
          <div>
            <h1 style={{ fontSize:15, fontWeight:700, margin:0 }}>InternHub</h1>
            <p style={{ fontSize:10, color:"#93c5fd", margin:0 }}>Admin Portal</p>
          </div>
        </div>

        <div style={{ background:"#2d5a8e", borderRadius:10, padding:"12px 14px", marginBottom:16 }}>
          <p style={{ fontSize:13, fontWeight:700, margin:"0 0 2px" }}>Admin {user?.domain}</p>
          <p style={{ fontSize:11, color:"#93c5fd", margin:0 }}>{user?.domain}</p>
        </div>

        <p style={{ fontSize:10, color:"#64748b", textTransform:"uppercase", letterSpacing:1, margin:"8px 0 4px 2px" }}>Navigation</p>
        {sidebarTabs.map(tab => (
          <button key={tab.label} onClick={() => navigate(tab.path)}
            style={{
              textAlign:"left", padding:"10px 14px", borderRadius:10, border:"none", cursor:"pointer",
              fontSize:13, fontWeight:500,
              background: tab.active ? "#fff" : "transparent",
              color:       tab.active ? "#1e3a5f" : "#bfdbfe",
            }}>
            {tab.label}
          </button>
        ))}

        <div style={{ marginTop:"auto", paddingTop:20, borderTop:"1px solid #2d5a8e" }}>
          <p style={{ fontSize:11, color:"#93c5fd", margin:"0 0 8px" }}>{user?.employeeId}</p>
          <button onClick={() => { logout(); navigate("/admin-login"); }}
            style={{ width:"100%", background:"#dc2626", color:"#fff", border:"none", borderRadius:8, padding:"8px 0", fontSize:13, cursor:"pointer" }}>
            Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex:1, padding:32, overflowY:"auto" }}>
        <div style={{ maxWidth:720 }}>
          <h1 style={{ fontSize:24, fontWeight:700, color:"#1e3a5f", margin:"0 0 4px" }}>📅 Timeline Manager</h1>
          <p style={{ color:"#6b7280", fontSize:14, margin:"0 0 24px" }}>
            Domain: <strong style={{ color:"#4f46e5" }}>{user?.domain}</strong> — Set tasks and deadlines for each week. All interns in your domain will see these.
          </p>

          {msg && (
            <div style={{ marginBottom:16, padding:"10px 16px", borderRadius:10, background:"#eff6ff", border:"1px solid #bfdbfe", color:"#1e40af", fontSize:14, fontWeight:500 }}>
              {msg}
            </div>
          )}

          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
            {WEEKS.map(weekNo => {
              const entry = entries[weekNo];
              const isEditingThis = editing === weekNo;

              return (
                <div key={weekNo} style={{ background:"#fff", borderRadius:14, boxShadow:"0 1px 4px rgba(0,0,0,0.08)", overflow:"hidden" }}>
                  {/* Header */}
                  <div style={{
                    display:"flex", alignItems:"center", justifyContent:"space-between",
                    padding:"14px 20px",
                    background: entry ? "#f0f9ff" : "#f9fafb",
                    borderBottom:"1px solid #e5e7eb"
                  }}>
                    <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                      <span style={{ width:34, height:34, borderRadius:"50%", background: entry ? "#4f46e5" : "#d1d5db", display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontWeight:700, fontSize:14, flexShrink:0 }}>
                        {weekNo}
                      </span>
                      <span style={{ fontWeight:700, color:"#374151", fontSize:15 }}>WEEK {weekNo}</span>
                      {entry ? (
                        <span style={{ fontSize:11, background:"#dcfce7", color:"#16a34a", border:"1px solid #bbf7d0", padding:"2px 10px", borderRadius:20, fontWeight:600 }}>Task Set ✓</span>
                      ) : (
                        <span style={{ fontSize:11, background:"#f3f4f6", color:"#9ca3af", padding:"2px 10px", borderRadius:20, fontWeight:600 }}>NOT SET</span>
                      )}
                    </div>
                    <div style={{ display:"flex", gap:8 }}>
                      {!isEditingThis && (
                        <button onClick={() => startEdit(weekNo)}
                          style={{ background:"#4f46e5", color:"#fff", border:"none", borderRadius:8, padding:"6px 16px", fontSize:13, fontWeight:600, cursor:"pointer" }}>
                          {entry ? "Edit" : "Set Task"}
                        </button>
                      )}
                      {entry && !isEditingThis && (
                        <button onClick={() => clearWeek(weekNo)}
                          style={{ background:"#fee2e2", color:"#dc2626", border:"none", borderRadius:8, padding:"6px 16px", fontSize:13, fontWeight:600, cursor:"pointer" }}>
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Content */}
                  <div style={{ padding:"16px 20px" }}>
                    {isEditingThis ? (
                      <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                        <div>
                          <label style={{ display:"block", fontSize:12, fontWeight:700, color:"#374151", marginBottom:4 }}>
                            Task / Assignment <span style={{ color:"#dc2626" }}>*</span>
                          </label>
                          <input type="text" value={form.task} onChange={e => setForm(f => ({ ...f, task: e.target.value }))}
                            placeholder="e.g. Complete module 1 quiz"
                            style={{ width:"100%", border:"1px solid #d1d5db", borderRadius:8, padding:"9px 12px", fontSize:14, outline:"none", boxSizing:"border-box" }} />
                        </div>
                        <div>
                          <label style={{ display:"block", fontSize:12, fontWeight:700, color:"#374151", marginBottom:4 }}>Question (optional)</label>
                          <textarea value={form.question} onChange={e => setForm(f => ({ ...f, question: e.target.value }))}
                            placeholder="e.g. What did you learn this week?"
                            rows={2}
                            style={{ width:"100%", border:"1px solid #d1d5db", borderRadius:8, padding:"9px 12px", fontSize:14, resize:"none", outline:"none", boxSizing:"border-box" }} />
                        </div>
                        <div>
                          <label style={{ display:"block", fontSize:12, fontWeight:700, color:"#374151", marginBottom:4 }}>Deadline Date (optional)</label>
                          <input type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))}
                            style={{ border:"1px solid #d1d5db", borderRadius:8, padding:"9px 12px", fontSize:14, outline:"none" }} />
                        </div>
                        <div style={{ display:"flex", gap:8 }}>
                          <button onClick={() => saveWeek(weekNo)} disabled={saving}
                            style={{ background: saving ? "#93c5fd" : "#4f46e5", color:"#fff", border:"none", borderRadius:8, padding:"9px 24px", fontSize:14, fontWeight:600, cursor:"pointer" }}>
                            {saving ? "Saving..." : "Save"}
                          </button>
                          <button onClick={cancelEdit}
                            style={{ background:"#f3f4f6", color:"#374151", border:"none", borderRadius:8, padding:"9px 24px", fontSize:14, fontWeight:600, cursor:"pointer" }}>
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : entry ? (
                      <div>
                        <p style={{ margin:"0 0 4px", fontSize:14, color:"#1e3a5f" }}>
                          <span style={{ color:"#9ca3af", fontSize:11, textTransform:"uppercase", fontWeight:700 }}>Task: </span>
                          {entry.task}
                        </p>
                        {entry.question && (
                          <p style={{ margin:"0 0 4px", fontSize:14, color:"#374151" }}>
                            <span style={{ color:"#9ca3af", fontSize:11, textTransform:"uppercase", fontWeight:700 }}>Question: </span>
                            {entry.question}
                          </p>
                        )}
                        {entry.deadline && (
                          <p style={{ margin:"0 0 4px", fontSize:13, color:"#d97706", fontWeight:600 }}>
                            📅 Deadline: {new Date(entry.deadline).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" })}
                          </p>
                        )}
                        <p style={{ margin:0, fontSize:11, color:"#9ca3af" }}>
                          Updated: {new Date(entry.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                    ) : (
                      <div style={{ display:"flex", alignItems:"center", gap:12, padding:"10px 0", color:"#9ca3af" }}>
                        <span style={{ fontSize:24 }}>⏳</span>
                        <p style={{ margin:0, fontSize:14 }}>
                          No task set yet. Click <strong style={{ color:"#4f46e5" }}>"Set Task"</strong> to assign one to your interns.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {/* "How it works" box REMOVED as requested */}
        </div>
      </main>
      <style>{`@keyframes spin { to { transform:rotate(360deg) } }`}</style>
    </div>
  );
}