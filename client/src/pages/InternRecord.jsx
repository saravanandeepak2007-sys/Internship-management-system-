// client/src/pages/InternRecord.jsx
// CHANGES FROM PREVIOUS VERSION:
// 1. REMOVED "HOURS LOGGED VS. TARGET" chart from Overview tab entirely
// 2. Weekly Milestones now shows ONLY tasks sent by admin (from timeline DB) — not from submissions
// 3. Status: only "Completed" or "Not Completed" — removed "In Progress"
// 4. All Q&A, feedback, answer logic unchanged

import { useEffect, useState, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import api from "../utils/api";

export default function InternRecord() {
  const { id }    = useParams();
  const navigate  = useNavigate();
  const { user }  = useContext(AuthContext);

  const [intern,     setIntern]     = useState(null);
  const [timeline,   setTimeline]   = useState([]);   // admin-set weekly tasks
  const [loading,    setLoading]    = useState(true);
  const [activeTab,  setActiveTab]  = useState("overview");

  // Answer state
  const [answerText,    setAnswerText]    = useState("");
  const [selectedQ,     setSelectedQ]     = useState(null);
  const [answerLoading, setAnswerLoading] = useState(false);
  const [answerMsg,     setAnswerMsg]     = useState("");

  // Feedback state
  const [feedbackText,    setFeedbackText]    = useState("");
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackMsg,     setFeedbackMsg]     = useState("");

  useEffect(() => { fetchData(); }, [id]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [internRes, tlRes] = await Promise.all([
        api.get(`/admin/intern/${id}`),
        api.get("/timeline/admin"),
      ]);
      setIntern(internRes.data.intern);
      setTimeline(tlRes.data.weeks || []);
    } catch {
      navigate("/admin/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const sendAnswer = async () => {
    if (!answerText.trim()) return;
    setAnswerLoading(true); setAnswerMsg("");
    try {
      await api.post(`/admin/intern/${id}/answer`, {
        answerText: answerText.trim(),
        questionId:   selectedQ?._id   || null,
        questionText: selectedQ?.text  || ""
      });
      setAnswerMsg("✅ Answer sent successfully!");
      setAnswerText(""); setSelectedQ(null);
      fetchData();
    } catch (err) {
      setAnswerMsg("❌ " + (err.response?.data?.message || "Failed to send answer"));
    } finally {
      setAnswerLoading(false);
    }
  };

  const sendFeedback = async () => {
    if (!feedbackText.trim()) return;
    setFeedbackLoading(true); setFeedbackMsg("");
    try {
      await api.post(`/admin/intern/${id}/feedback`, { text: feedbackText.trim() });
      setFeedbackMsg("✅ Feedback sent successfully!");
      setFeedbackText("");
      fetchData();
    } catch (err) {
      setFeedbackMsg("❌ " + (err.response?.data?.message || "Failed to send feedback"));
    } finally {
      setFeedbackLoading(false);
    }
  };

  // Status: ONLY Completed or Not Completed — based on file upload
  const internStatus = intern?.aggregate === "Completed" ? "Completed" : "Not Completed";
  const statusColor  = internStatus === "Completed" ? "#16a34a" : "#dc2626";
  const statusBg     = internStatus === "Completed" ? "#dcfce7" : "#fee2e2";

  // Weekly milestones: only show weeks where admin SET a task
  const getMilestoneStatus = (weekNo) => {
    const hasSub = (intern?.submissions || []).some(s => s.week === weekNo && (s.fileName || s.originalName));
    return hasSub ? "Completed" : "Not Completed";
  };

  const tabs = [
    { key:"overview",  label:"📊 Overview"   },
    { key:"questions", label:"❓ Questions"  },
    { key:"answers",   label:"💬 Answers"    },
    { key:"feedback",  label:"📝 Feedback"   },
    { key:"files",     label:"📁 Files"      },
  ];

  if (loading) return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:"#f0f4ff" }}>
      <div style={{ width:44, height:44, border:"4px solid #4f46e5", borderTopColor:"transparent", borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />
      <style>{`@keyframes spin { to { transform:rotate(360deg) } }`}</style>
    </div>
  );

  const unansweredQs = (intern?.questionFromIntern || []).filter(q => !q.isAnswered);

  return (
    <div style={{ minHeight:"100vh", display:"flex", background:"#f0f4ff", fontFamily:"'Inter',sans-serif" }}>
      {/* Sidebar */}
      <aside style={{ width:220, background:"#1e3a5f", color:"#fff", display:"flex", flexDirection:"column", padding:"24px 16px", gap:4 }}>
        <button onClick={() => navigate("/admin/dashboard")}
          style={{ display:"flex", alignItems:"center", gap:8, background:"#2d5a8e", border:"none", color:"#fff", borderRadius:8, padding:"8px 12px", fontSize:13, cursor:"pointer", marginBottom:16 }}>
          ← Dashboard
        </button>

        <div style={{ marginBottom:16 }}>
          <h1 style={{ fontSize:15, fontWeight:700, margin:"0 0 2px" }}>{intern?.name}'s Record</h1>
          <p style={{ fontSize:11, color:"#93c5fd", margin:0 }}>{intern?.domain} Domain</p>
        </div>

        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            style={{
              textAlign:"left", padding:"10px 14px", borderRadius:10, border:"none", cursor:"pointer",
              fontSize:13, fontWeight:500, position:"relative",
              background: activeTab === tab.key ? "#fff" : "transparent",
              color:       activeTab === tab.key ? "#1e3a5f" : "#bfdbfe",
            }}>
            {tab.label}
            {tab.key === "questions" && unansweredQs.length > 0 && (
              <span style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", background:"#ef4444", color:"#fff", fontSize:10, borderRadius:20, padding:"1px 6px", fontWeight:700 }}>
                {unansweredQs.length}
              </span>
            )}
          </button>
        ))}

        <div style={{ marginTop:"auto", paddingTop:20, borderTop:"1px solid #2d5a8e" }}>
          <p style={{ fontSize:11, color:"#60a5fa", margin:"0 0 2px" }}>{user?.employeeId}</p>
          <p style={{ fontSize:11, color:"#93c5fd", margin:0 }}>{user?.domain} Admin</p>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex:1, padding:28, overflowY:"auto" }}>

        {/* ══ OVERVIEW TAB ══ */}
        {activeTab === "overview" && (
          <div>
            <h2 style={{ fontSize:22, fontWeight:700, color:"#1e3a5f", margin:"0 0 20px" }}>{intern?.name}'s Overview</h2>

            {/* Info cards */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:20 }}>
              {[
                { label:"Name",        value: intern?.name },
                { label:"Domain",      value: intern?.domain },
                { label:"Status",      value: internStatus, color: statusColor },
                { label:"Submissions", value: intern?.submissions?.length || 0 },
              ].map(c => (
                <div key={c.label} style={{ background:"#fff", borderRadius:12, padding:"16px 14px", boxShadow:"0 1px 4px rgba(0,0,0,0.08)" }}>
                  <p style={{ fontSize:11, color:"#9ca3af", textTransform:"uppercase", letterSpacing:1, margin:"0 0 6px" }}>{c.label}</p>
                  <p style={{ fontSize:16, fontWeight:700, color: c.color || "#1e3a5f", margin:0 }}>{c.value}</p>
                </div>
              ))}
            </div>

            {/* File link */}
            {intern?.uploadFile && (
              <div style={{ background:"#fff", borderRadius:12, padding:"14px 18px", boxShadow:"0 1px 4px rgba(0,0,0,0.08)", marginBottom:20, display:"flex", alignItems:"center", gap:12 }}>
                <span style={{ fontSize:28 }}>📄</span>
                <div style={{ flex:1 }}>
                  <p style={{ margin:"0 0 2px", fontWeight:600, fontSize:14, color:"#111827" }}>FILE LINK</p>
                  <p style={{ margin:0, fontSize:13, color:"#6b7280" }}>{intern.uploadFile}</p>
                </div>
                <a href={`/uploads/${intern.uploadFile}`} download
                  style={{ fontSize:13, color:"#4f46e5", fontWeight:600, textDecoration:"none", background:"#eff6ff", padding:"6px 14px", borderRadius:8 }}>
                  ⬇ Download
                </a>
              </div>
            )}

            {/* HOURS LOGGED VS TARGET — REMOVED as requested */}

            {/* Weekly Milestones — only admin-set tasks */}
            <div style={{ background:"#fff", borderRadius:12, padding:20, boxShadow:"0 1px 4px rgba(0,0,0,0.08)" }}>
              <h3 style={{ margin:"0 0 16px", fontSize:15, fontWeight:600, color:"#374151" }}>WEEKLY MILESTONES</h3>

              {timeline.length === 0 ? (
                <p style={{ color:"#9ca3af", fontSize:13, textAlign:"center", padding:"20px 0" }}>
                  No weekly tasks have been set yet. Go to Timeline to set tasks.
                </p>
              ) : (
                <table style={{ width:"100%", borderCollapse:"collapse" }}>
                  <thead>
                    <tr>
                      {["WEEK","TASK","STATUS","DEADLINE"].map(h => (
                        <th key={h} style={{ textAlign:"left", padding:"8px 12px", fontSize:11, color:"#9ca3af", textTransform:"uppercase", letterSpacing:1, borderBottom:"1px solid #e5e7eb" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {timeline.map(entry => {
                      const milestoneStatus = getMilestoneStatus(entry.week);
                      const isCompleted = milestoneStatus === "Completed";
                      return (
                        <tr key={entry.week} style={{ borderBottom:"1px solid #f3f4f6" }}>
                          <td style={{ padding:"12px", fontSize:14, color:"#374151", fontWeight:500 }}>Week {entry.week}</td>
                          <td style={{ padding:"12px", fontSize:14, color:"#374151" }}>{entry.task}</td>
                          <td style={{ padding:"12px" }}>
                            <span style={{
                              fontSize:12, fontWeight:700, padding:"4px 12px", borderRadius:20,
                              background: isCompleted ? "#dcfce7" : "#fee2e2",
                              color:       isCompleted ? "#16a34a" : "#dc2626"
                            }}>
                              {milestoneStatus}
                            </span>
                          </td>
                          <td style={{ padding:"12px", fontSize:13, color: entry.deadline ? "#d97706" : "#9ca3af" }}>
                            {entry.deadline
                              ? new Date(entry.deadline).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" })
                              : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* ══ QUESTIONS TAB ══ */}
        {activeTab === "questions" && (
          <div>
            <h2 style={{ fontSize:22, fontWeight:700, color:"#1e3a5f", margin:"0 0 20px" }}>Questions from {intern?.name}</h2>
            <div style={{ background:"#fff", borderRadius:12, padding:20, boxShadow:"0 1px 4px rgba(0,0,0,0.08)" }}>
              {(intern?.questionFromIntern || []).length === 0 ? (
                <p style={{ color:"#9ca3af", fontSize:13, textAlign:"center", padding:"30px 0" }}>No questions from this intern yet.</p>
              ) : (
                [...intern.questionFromIntern].reverse().map((q, i) => (
                  <div key={i} onClick={() => { setSelectedQ(q); setActiveTab("answers"); }}
                    style={{ padding:"12px 14px", background: q.isAnswered ? "#f0fdf4" : "#fff7ed", borderRadius:8, marginBottom:10, borderLeft:`3px solid ${q.isAnswered ? "#22c55e" : "#f59e0b"}`, cursor:"pointer" }}>
                    <p style={{ margin:"0 0 4px", fontSize:14, color:"#374151", fontWeight:500 }}>{q.text}</p>
                    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                      <p style={{ margin:0, fontSize:11, color:"#9ca3af" }}>{new Date(q.askedAt).toLocaleString()}</p>
                      <span style={{ fontSize:11, fontWeight:700, padding:"2px 8px", borderRadius:20, background: q.isAnswered ? "#dcfce7" : "#fef3c7", color: q.isAnswered ? "#16a34a" : "#d97706" }}>
                        {q.isAnswered ? "✅ Answered" : "⏳ Pending — Click to reply"}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ══ ANSWERS TAB ══ */}
        {activeTab === "answers" && (
          <div>
            <h2 style={{ fontSize:22, fontWeight:700, color:"#1e3a5f", margin:"0 0 20px" }}>Send Answer to {intern?.name}</h2>
            <div style={{ background:"#fff", borderRadius:12, padding:20, boxShadow:"0 1px 4px rgba(0,0,0,0.08)", marginBottom:20 }}>
              {selectedQ ? (
                <div style={{ background:"#f0f9ff", borderRadius:8, padding:"10px 14px", marginBottom:14, borderLeft:"3px solid #3b82f6" }}>
                  <p style={{ margin:"0 0 2px", fontSize:12, color:"#6b7280" }}>Replying to question:</p>
                  <p style={{ margin:0, fontSize:14, color:"#1e40af", fontWeight:500 }}>{selectedQ.text}</p>
                  <button onClick={() => setSelectedQ(null)} style={{ marginTop:6, fontSize:11, color:"#dc2626", background:"none", border:"none", cursor:"pointer", padding:0 }}>✕ Clear</button>
                </div>
              ) : (
                <p style={{ fontSize:13, color:"#9ca3af", marginBottom:12 }}>No question selected. Select from Questions tab or type a general reply.</p>
              )}
              <h3 style={{ margin:"0 0 10px", fontSize:15, fontWeight:600, color:"#374151" }}>📝 Your Answer</h3>
              <textarea value={answerText} onChange={e => setAnswerText(e.target.value)}
                placeholder="Type your answer here..." rows={5}
                style={{ width:"100%", padding:12, border:"1px solid #d1d5db", borderRadius:8, fontSize:14, resize:"vertical", outline:"none", boxSizing:"border-box" }} />
              {answerMsg && <p style={{ color: answerMsg.startsWith("✅") ? "#16a34a" : "#dc2626", fontSize:13, margin:"8px 0 0" }}>{answerMsg}</p>}
              <button onClick={sendAnswer} disabled={answerLoading || !answerText.trim()}
                style={{ marginTop:12, background: answerLoading || !answerText.trim() ? "#93c5fd" : "#2563eb", color:"#fff", border:"none", borderRadius:8, padding:"10px 24px", fontSize:14, fontWeight:600, cursor:"pointer" }}>
                {answerLoading ? "Sending..." : "Send Answer"}
              </button>
            </div>
            <div style={{ background:"#fff", borderRadius:12, padding:20, boxShadow:"0 1px 4px rgba(0,0,0,0.08)" }}>
              <h3 style={{ margin:"0 0 14px", fontSize:15, fontWeight:600, color:"#374151" }}>Answer History</h3>
              {(intern?.answerFromAdmin || []).length === 0 ? (
                <p style={{ color:"#9ca3af", fontSize:13 }}>No answers sent yet.</p>
              ) : (
                [...intern.answerFromAdmin].reverse().map((a, i) => (
                  <div key={i} style={{ padding:"12px 14px", background:"#f0fdf4", borderRadius:8, marginBottom:10, borderLeft:"3px solid #22c55e" }}>
                    {a.questionText && <p style={{ margin:"0 0 4px", fontSize:12, color:"#6b7280" }}>Q: {a.questionText}</p>}
                    <p style={{ margin:"0 0 4px", fontSize:14, color:"#166534", fontWeight:500 }}>A: {a.answerText}</p>
                    <p style={{ margin:0, fontSize:11, color:"#9ca3af" }}>{new Date(a.answeredAt).toLocaleString()}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ══ FEEDBACK TAB ══ */}
        {activeTab === "feedback" && (
          <div>
            <h2 style={{ fontSize:22, fontWeight:700, color:"#1e3a5f", margin:"0 0 20px" }}>Send Feedback to {intern?.name}</h2>
            <div style={{ background:"#fff", borderRadius:12, padding:20, boxShadow:"0 1px 4px rgba(0,0,0,0.08)", marginBottom:20 }}>
              <h3 style={{ margin:"0 0 10px", fontSize:15, fontWeight:600, color:"#374151" }}>📝 Write Feedback</h3>
              <textarea value={feedbackText} onChange={e => setFeedbackText(e.target.value)}
                placeholder="Write your feedback for this intern..." rows={5}
                style={{ width:"100%", padding:12, border:"1px solid #d1d5db", borderRadius:8, fontSize:14, resize:"vertical", outline:"none", boxSizing:"border-box" }} />
              {feedbackMsg && <p style={{ color: feedbackMsg.startsWith("✅") ? "#16a34a" : "#dc2626", fontSize:13, margin:"8px 0 0" }}>{feedbackMsg}</p>}
              <button onClick={sendFeedback} disabled={feedbackLoading || !feedbackText.trim()}
                style={{ marginTop:12, background: feedbackLoading || !feedbackText.trim() ? "#93c5fd" : "#2563eb", color:"#fff", border:"none", borderRadius:8, padding:"10px 24px", fontSize:14, fontWeight:600, cursor:"pointer" }}>
                {feedbackLoading ? "Sending..." : "Send Feedback"}
              </button>
            </div>
            <div style={{ background:"#fff", borderRadius:12, padding:20, boxShadow:"0 1px 4px rgba(0,0,0,0.08)" }}>
              <h3 style={{ margin:"0 0 14px", fontSize:15, fontWeight:600, color:"#374151" }}>Feedback History</h3>
              {(intern?.feedback || []).length === 0 ? (
                <p style={{ color:"#9ca3af", fontSize:13 }}>No feedback sent yet.</p>
              ) : (
                [...intern.feedback].reverse().map((f, i) => (
                  <div key={i} style={{ padding:"12px 14px", background:"#fefce8", borderRadius:8, marginBottom:10, borderLeft:"3px solid #f59e0b" }}>
                    <p style={{ margin:"0 0 4px", fontSize:14, color:"#78350f" }}>{f.text}</p>
                    <p style={{ margin:0, fontSize:11, color:"#9ca3af" }}>{new Date(f.createdAt).toLocaleString()}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ══ FILES TAB ══ */}
        {activeTab === "files" && (
          <div>
            <h2 style={{ fontSize:22, fontWeight:700, color:"#1e3a5f", margin:"0 0 20px" }}>{intern?.name}'s Submitted Files</h2>
            <div style={{ background:"#fff", borderRadius:12, padding:20, boxShadow:"0 1px 4px rgba(0,0,0,0.08)" }}>
              {(intern?.submissions || []).length === 0 ? (
                <p style={{ color:"#9ca3af", textAlign:"center", padding:"40px 0" }}>No files submitted yet.</p>
              ) : (
                [...intern.submissions].reverse().map((s, i) => {
                  const fileUploaded = !!(s.fileName || s.originalName);
                  return (
                    <div key={i} style={{ display:"flex", alignItems:"center", gap:12, padding:"12px 14px", background:"#f9fafb", borderRadius:8, marginBottom:10, border:"1px solid #e5e7eb" }}>
                      <span style={{ fontSize:28 }}>📄</span>
                      <div style={{ flex:1 }}>
                        <p style={{ margin:"0 0 3px", fontWeight:600, fontSize:14 }}>{s.originalName || s.fileName}</p>
                        <p style={{ margin:0, fontSize:12, color:"#9ca3af" }}>Week {s.week} · {new Date(s.submittedAt).toLocaleDateString()}</p>
                      </div>
                      <span style={{ fontSize:12, fontWeight:600, padding:"4px 10px", borderRadius:20, background: fileUploaded ? "#dcfce7" : "#fee2e2", color: fileUploaded ? "#16a34a" : "#dc2626" }}>
                        {fileUploaded ? "Completed" : "Not Completed"}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

      </main>
      <style>{`@keyframes spin { to { transform:rotate(360deg) } }`}</style>
    </div>
  );
}