import { useState, useReducer, useMemo, useCallback } from "react";
import axios from "axios";

const API = "http://localhost:5000/api";

// Helpers
const pct = (g) => (g.score / g.totalMarks) * 100;
const passed = (g) => pct(g) >= 50;
const barColor = (p) => (p >= 75 ? "#36d399" : p >= 50 ? "#6c63ff" : "#ff4d6d");
const TOPICS = ["Algebra", "Biology", "Chemistry", "Physics", "History", "English"];

// Reducer 
function gradesReducer(state, action) {
  switch (action.type) {
    case "SET":    return action.payload;
    case "ADD":    return [action.payload, ...state];
    case "UPDATE": return state.map((g) => (g._id === action.payload._id ? action.payload : g));
    case "DELETE": return state.filter((g) => g._id !== action.id);
    default:       return state;
  }
}

// Stats (uses map, filter, reduce, find)
function computeStats(grades) {
  if (!grades.length) return null;
  const percentages   = grades.map((g) => pct(g));
  const passedList    = grades.filter((g) => passed(g));
  const failedList    = grades.filter((g) => !passed(g));
  const avg           = percentages.reduce((s, p) => s + p, 0) / percentages.length;

  const topicMap = grades.reduce((acc, g) => {
    if (!acc[g.topic]) acc[g.topic] = { total: 0, count: 0 };
    acc[g.topic].total += pct(g);
    acc[g.topic].count += 1;
    return acc;
  }, {});

  const topicAverages = Object.entries(topicMap)
    .map(([topic, d]) => ({ topic, average: d.total / d.count, count: d.count }))
    .sort((a, b) => a.average - b.average);

  const strugglingTopic = topicAverages.find(
    (t) => t.average === Math.min(...topicAverages.map((x) => x.average))
  );

  return { total: grades.length, passedCount: passedList.length, failedCount: failedList.length, avg, topicAverages, strugglingTopic };
}

// Main App 
export default function App() {
  const [grades, dispatch]   = useReducer(gradesReducer, []);
  const [view, setView]      = useState("dashboard");
  const [search, setSearch]  = useState("");
  const [filterTopic, setFilterTopic] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [modal, setModal]    = useState(null);
  const [alert, setAlert]    = useState(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm]      = useState({ studentName: "", topic: "", quizName: "", score: "", totalMarks: "100" });
  const [formErr, setFormErr] = useState("");

  const stats    = useMemo(() => computeStats(grades), [grades]);
  const topics   = [...new Set(grades.map((g) => g.topic))];

  const filtered = useMemo(() =>
    grades
      .filter((g) => !search || g.studentName.toLowerCase().includes(search.toLowerCase()))
      .filter((g) => !filterTopic || g.topic === filterTopic)
      .filter((g) => filterStatus === "pass" ? passed(g) : filterStatus === "fail" ? !passed(g) : true),
    [grades, search, filterTopic, filterStatus]
  );

  const showAlert = useCallback((msg, type = "ok") => {
    setAlert({ msg, type });
    setTimeout(() => setAlert(null), 3000);
  }, []);

  // API Calls
  const fetchGrades = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await axios.get(`${API}/grades`);
      dispatch({ type: "SET", payload: data.grades });
    } catch (err) {
      showAlert("Failed to load grades. Is the server running?", "err");
    } finally {
      setLoading(false);
    }
  }, [showAlert]);

  // Load grades on first render
  useState(() => { fetchGrades(); }, []);

  async function handleSave() {
    if (!form.studentName.trim() || !form.topic || !form.quizName.trim()) {
      setFormErr("Please fill in all fields.");
      return;
    }
    const score = parseFloat(form.score), totalMarks = parseFloat(form.totalMarks);
    if (isNaN(score) || isNaN(totalMarks) || score < 0 || totalMarks <= 0 || score > totalMarks) {
      setFormErr("Score must be between 0 and total marks.");
      return;
    }
    try {
      if (modal === "add") {
        const { data } = await axios.post(`${API}/grades`, { ...form, score, totalMarks });
        dispatch({ type: "ADD", payload: data });
        showAlert("Grade added!");
      } else {
        const { data } = await axios.put(`${API}/grades/${form._id}`, { ...form, score, totalMarks });
        dispatch({ type: "UPDATE", payload: data });
        showAlert("Grade updated!");
      }
      setModal(null);
    } catch (err) {
      setFormErr(err.response?.data?.error || "Something went wrong.");
    }
  }

  async function handleDelete(id) {
    try {
      await axios.delete(`${API}/grades/${id}`);
      dispatch({ type: "DELETE", id });
      showAlert("Record deleted.", "err");
    } catch (err) {
      showAlert("Delete failed.", "err");
    }
  }

  function openAdd() {
    setForm({ studentName: "", topic: "", quizName: "", score: "", totalMarks: "100" });
    setFormErr("");
    setModal("add");
  }

  function openEdit(g) {
    setForm({ ...g, score: String(g.score), totalMarks: String(g.totalMarks) });
    setFormErr("");
    setModal("edit");
  }

  // Styles (inline)
  const s = {
    app:       { display:"flex", minHeight:"100vh", fontFamily:"'DM Sans',sans-serif", background:"#0f1117", color:"#e8eaf0" },
    sidebar:   { width:220, background:"#181c27", borderRight:"1px solid rgba(255,255,255,0.08)", padding:"24px 0", display:"flex", flexDirection:"column", flexShrink:0 },
    logo:      { padding:"0 20px 24px", borderBottom:"1px solid rgba(255,255,255,0.08)" },
    logoIcon:  { width:36, height:36, background:"#6c63ff", borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", marginBottom:10 },
    nav:       { padding:"16px 12px", flex:1 },
    navItem:   (active) => ({ display:"flex", alignItems:"center", gap:10, padding:"10px 12px", borderRadius:8, cursor:"pointer", fontSize:13, color: active?"#6c63ff":"#8892a4", background: active?"rgba(108,99,255,0.18)":"none", fontWeight: active?500:400, border:"none", width:"100%", textAlign:"left", marginBottom:2, fontFamily:"inherit" }),
    main:      { flex:1, overflowY:"auto" },
    topbar:    { padding:"20px 28px", borderBottom:"1px solid rgba(255,255,255,0.08)", display:"flex", alignItems:"center", justifyContent:"space-between", background:"#181c27", position:"sticky", top:0, zIndex:10 },
    content:   { padding:"24px 28px" },
    addBtn:    { background:"#6c63ff", color:"#fff", border:"none", borderRadius:8, padding:"9px 18px", fontSize:13, fontWeight:500, cursor:"pointer", fontFamily:"inherit" },
    statsGrid: { display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:24 },
    statCard:  { background:"#1e2235", border:"1px solid rgba(255,255,255,0.08)", borderRadius:12, padding:"18px 20px" },
    tableWrap: { background:"#1e2235", border:"1px solid rgba(255,255,255,0.08)", borderRadius:12, overflow:"hidden" },
    th:        { padding:"12px 16px", textAlign:"left", fontSize:11, textTransform:"uppercase", letterSpacing:"0.06em", color:"#8892a4", fontWeight:500, borderBottom:"1px solid rgba(255,255,255,0.08)" },
    td:        { padding:"13px 16px", borderBottom:"1px solid rgba(255,255,255,0.04)", verticalAlign:"middle" },
    badge:     (pass) => ({ display:"inline-block", padding:"3px 10px", borderRadius:20, fontSize:11, fontWeight:500, background: pass?"rgba(54,211,153,0.15)":"rgba(255,77,109,0.15)", color: pass?"#36d399":"#ff4d6d" }),
    callout:   { background:"rgba(251,191,36,0.08)", border:"1px solid rgba(251,191,36,0.25)", borderRadius:12, padding:"16px 20px", marginBottom:24, display:"flex", gap:14 },
    modal:     { position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:100, padding:20 },
    modalBox:  { background:"#1e2235", border:"1px solid rgba(255,255,255,0.08)", borderRadius:16, padding:28, width:"100%", maxWidth:480 },
    input:     { width:"100%", background:"#181c27", border:"1px solid rgba(255,255,255,0.08)", borderRadius:8, padding:"10px 14px", fontSize:14, color:"#e8eaf0", fontFamily:"inherit", outline:"none" },
    alert:     (type) => ({ padding:"12px 18px", borderRadius:8, fontSize:13, marginBottom:18, background: type==="ok"?"rgba(54,211,153,0.12)":"rgba(255,77,109,0.12)", border:`1px solid ${type==="ok"?"rgba(54,211,153,0.3)":"rgba(255,77,109,0.3)"}`, color: type==="ok"?"#36d399":"#ff7a92" }),
  };

  const NAV = [
    { id:"dashboard", label:"Dashboard",       icon:"◈" },
    { id:"grades",    label:"All Grades",       icon:"≡" },
    { id:"analysis",  label:"Topic Analysis",   icon:"⬡" },
    { id:"alerts",    label:"At-Risk Students", icon:"◉" },
  ];

  return (
    <div style={s.app}>
      {/* Sidebar */}
      <aside style={s.sidebar}>
        <div style={s.logo}>
          <div style={s.logoIcon}>
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.5}>
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          <h2 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:14, fontWeight:600 }}>Grade Manager</h2>
          <p style={{ fontSize:11, color:"#8892a4", marginTop:2 }}>School Analytics</p>
        </div>
        <nav style={s.nav}>
          {NAV.map(({ id, label, icon }) => (
            <button key={id} style={s.navItem(view === id)} onClick={() => setView(id)}>
              <span style={{ width:16, textAlign:"center" }}>{icon}</span> {label}
            </button>
          ))}
        </nav>
        <div style={{ padding:"12px 20px", borderTop:"1px solid rgba(255,255,255,0.08)", fontSize:11, color:"#8892a4" }}>
          {grades.length} records
        </div>
      </aside>

      {/* Main */}
      <main style={s.main}>
        <div style={s.topbar}>
          <div>
            <h1 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:18, fontWeight:600 }}>
              {NAV.find((n) => n.id === view)?.label}
            </h1>
            <p style={{ fontSize:12, color:"#8892a4", marginTop:2 }}>Academic Year 2026 · {grades.length} entries</p>
          </div>
          <div style={{ display:"flex", gap:10 }}>
            <button style={{ ...s.addBtn, background:"transparent", border:"1px solid rgba(255,255,255,0.1)", color:"#8892a4" }} onClick={fetchGrades}>
              ↻ Refresh
            </button>
            <button style={s.addBtn} onClick={openAdd}>+ Add Grade</button>
          </div>
        </div>

        <div style={s.content}>
          {loading && <p style={{ color:"#8892a4", marginBottom:16 }}>Loading...</p>}
          {alert && <div style={s.alert(alert.type)}>{alert.msg}</div>}

          {/* DASHBOARD */}
          {view === "dashboard" && stats && (
            <>
              <div style={s.statsGrid}>
                {[
                  { label:"Total Students",  value: stats.total, color:"#6c63ff", sub:"Recorded entries" },
                  { label:"Passed (≥50%)",   value: stats.passedCount, color:"#36d399", sub:`${((stats.passedCount/stats.total)*100).toFixed(0)}% pass rate` },
                  { label:"Below 50%",       value: stats.failedCount, color:"#ff4d6d", sub:"Need attention" },
                  { label:"Class Average",   value: `${stats.avg.toFixed(1)}%`, color:"#fbbf24", sub:"Across all quizzes" },
                ].map((c) => (
                  <div key={c.label} style={s.statCard}>
                    <div style={{ fontSize:11, color:"#8892a4", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:8 }}>{c.label}</div>
                    <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:28, fontWeight:700, color:c.color }}>{c.value}</div>
                    <div style={{ fontSize:11, color:"#8892a4", marginTop:6 }}>{c.sub}</div>
                  </div>
                ))}
              </div>

              {stats.strugglingTopic && (
                <div style={s.callout}>
                  <span style={{ fontSize:20 }}>⚠</span>
                  <div>
                    <div style={{ fontSize:13, fontWeight:600, color:"#fbbf24", marginBottom:3 }}>
                      Students struggling most with: {stats.strugglingTopic.topic}
                    </div>
                    <div style={{ fontSize:13, color:"#8892a4" }}>
                      Average score is {stats.strugglingTopic.average.toFixed(1)}% across {stats.strugglingTopic.count} student(s). Consider reviewing this topic.
                    </div>
                  </div>
                </div>
              )}

              <div style={{ background:"#1e2235", border:"1px solid rgba(255,255,255,0.08)", borderRadius:12, padding:20 }}>
                <h3 style={{ fontSize:13, color:"#8892a4", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:16 }}>Topic performance</h3>
                {stats.topicAverages.map((t) => (
                  <div key={t.topic} style={{ marginBottom:14 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", fontSize:13, marginBottom:5 }}>
                      <span>{t.topic}</span>
                      <span style={{ color: barColor(t.average), fontWeight:500 }}>{t.average.toFixed(1)}%</span>
                    </div>
                    <div style={{ height:6, background:"rgba(255,255,255,0.07)", borderRadius:10, overflow:"hidden" }}>
                      <div style={{ width:`${t.average}%`, height:"100%", background: barColor(t.average), borderRadius:10 }} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* ALL GRADES */}
          {view === "grades" && (
            <>
              <div style={{ display:"flex", gap:10, marginBottom:18, flexWrap:"wrap" }}>
                <input style={{ ...s.input, flex:1, minWidth:160 }} placeholder="Search student..." value={search} onChange={(e) => setSearch(e.target.value)} />
                <select style={s.input} value={filterTopic} onChange={(e) => setFilterTopic(e.target.value)}>
                  <option value="">All topics</option>
                  {topics.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                {["", "pass", "fail"].map((f) => (
                  <button key={f} onClick={() => setFilterStatus(f)}
                    style={{ padding:"8px 14px", borderRadius:8, border:"1px solid", fontSize:12, cursor:"pointer", fontFamily:"inherit", background: filterStatus===f?"rgba(108,99,255,0.2)":"#1e2235", borderColor: filterStatus===f?"#6c63ff":"rgba(255,255,255,0.08)", color: filterStatus===f?"#6c63ff":"#8892a4" }}>
                    {f === "" ? "All" : f === "pass" ? "Passed" : "Failed"}
                  </button>
                ))}
              </div>
              <div style={s.tableWrap}>
                <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
                  <thead style={{ background:"rgba(255,255,255,0.03)" }}>
                    <tr>{["Student","Topic","Quiz","Score","Status","Actions"].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0
                      ? <tr><td colSpan={6} style={{ padding:48, textAlign:"center", color:"#8892a4" }}>No records found</td></tr>
                      : filtered.map((g) => (
                        <tr key={g._id}>
                          <td style={{ ...s.td, fontWeight:500 }}>{g.studentName}</td>
                          <td style={{ ...s.td, color:"#8892a4" }}>{g.topic}</td>
                          <td style={{ ...s.td, color:"#8892a4" }}>{g.quizName}</td>
                          <td style={s.td}>
                            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                              <div style={{ width:80, height:5, background:"rgba(255,255,255,0.08)", borderRadius:10, overflow:"hidden" }}>
                                <div style={{ width:`${pct(g)}%`, height:"100%", background: barColor(pct(g)) }} />
                              </div>
                              <span style={{ color: barColor(pct(g)), fontWeight:500 }}>{pct(g).toFixed(0)}%</span>
                            </div>
                          </td>
                          <td style={s.td}><span style={s.badge(passed(g))}>{passed(g) ? "Pass" : "Fail"}</span></td>
                          <td style={s.td}>
                            <button onClick={() => openEdit(g)} style={{ background:"none", border:"none", color:"#8892a4", cursor:"pointer", padding:"4px 8px", borderRadius:6, fontSize:13 }}>✎</button>
                            <button onClick={() => handleDelete(g._id)} style={{ background:"none", border:"none", color:"#ff4d6d", cursor:"pointer", padding:"4px 8px", borderRadius:6, fontSize:13 }}>✕</button>
                          </td>
                        </tr>
                      ))
                    }
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* TOPIC ANALYSIS */}
          {view === "analysis" && stats && (
            <>
              <div style={{ ...s.statsGrid, gridTemplateColumns:"repeat(3,1fr)", marginBottom:24 }}>
                {stats.topicAverages.map((t) => (
                  <div key={t.topic} style={s.statCard}>
                    <div style={{ fontSize:11, color:"#8892a4", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:8 }}>{t.topic}</div>
                    <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:24, fontWeight:700, color: barColor(t.average) }}>{t.average.toFixed(1)}%</div>
                    <div style={{ fontSize:11, color:"#8892a4", marginTop:6 }}>{t.count} student{t.count !== 1 ? "s" : ""}</div>
                  </div>
                ))}
              </div>
              <div style={{ background:"#1e2235", border:"1px solid rgba(255,255,255,0.08)", borderRadius:12, padding:20 }}>
                <h3 style={{ fontSize:13, color:"#8892a4", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:16 }}>Breakdown by topic</h3>
                {stats.topicAverages.map((t) => (
                  <div key={t.topic} style={{ marginBottom:14 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", fontSize:13, marginBottom:5 }}>
                      <span>{t.topic}</span>
                      <div>
                        <span style={{ color: barColor(t.average), fontWeight:500, marginRight:12 }}>{t.average.toFixed(1)}%</span>
                        <span style={{ color:"#8892a4", fontSize:12 }}>{t.count} student{t.count !== 1 ? "s" : ""}</span>
                      </div>
                    </div>
                    <div style={{ height:6, background:"rgba(255,255,255,0.07)", borderRadius:10, overflow:"hidden" }}>
                      <div style={{ width:`${t.average}%`, height:"100%", background: barColor(t.average), borderRadius:10 }} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* AT-RISK */}
          {view === "alerts" && (
            <>
              <div style={s.callout}>
                <span style={{ fontSize:20 }}>⚠</span>
                <div>
                  <div style={{ fontSize:13, fontWeight:600, color:"#fbbf24", marginBottom:3 }}>Students below 50% need immediate attention</div>
                  <div style={{ fontSize:13, color:"#8892a4" }}>{grades.filter((g) => !passed(g)).length} student record(s) with failing scores.</div>
                </div>
              </div>
              <div style={s.tableWrap}>
                <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
                  <thead style={{ background:"rgba(255,255,255,0.03)" }}>
                    <tr>{["Student","Topic","Quiz","Score","Gap to Pass"].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {grades.filter((g) => !passed(g)).sort((a, b) => pct(a) - pct(b)).map((g) => (
                      <tr key={g._id}>
                        <td style={{ ...s.td, fontWeight:500 }}>{g.studentName}</td>
                        <td style={{ ...s.td, color:"#8892a4" }}>{g.topic}</td>
                        <td style={{ ...s.td, color:"#8892a4" }}>{g.quizName}</td>
                        <td style={s.td}><span style={{ color:"#ff4d6d", fontWeight:500 }}>{pct(g).toFixed(0)}%</span></td>
                        <td style={s.td}><span style={{ color:"#fbbf24", fontSize:12 }}>+{(50 - pct(g)).toFixed(1)}% needed</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Modal */}
      {modal && (
        <div style={s.modal} onClick={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
          <div style={s.modalBox}>
            <h3 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:17, fontWeight:600, marginBottom:20 }}>
              {modal === "add" ? "Add grade record" : "Edit grade record"}
            </h3>
            {formErr && <div style={{ ...s.alert("err"), marginBottom:16 }}>{formErr}</div>}
            <div style={{ marginBottom:16 }}>
              <label style={{ display:"block", fontSize:12, color:"#8892a4", marginBottom:6 }}>Student name</label>
              <input style={s.input} value={form.studentName} onChange={(e) => setForm((f) => ({ ...f, studentName: e.target.value }))} placeholder="e.g. John Doe" />
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:16 }}>
              <div>
                <label style={{ display:"block", fontSize:12, color:"#8892a4", marginBottom:6 }}>Topic</label>
                <select style={s.input} value={form.topic} onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))}>
                  <option value="">Select topic</option>
                  {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display:"block", fontSize:12, color:"#8892a4", marginBottom:6 }}>Quiz name</label>
                <input style={s.input} value={form.quizName} onChange={(e) => setForm((f) => ({ ...f, quizName: e.target.value }))} placeholder="e.g. Quiz 1" />
              </div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              <div>
                <label style={{ display:"block", fontSize:12, color:"#8892a4", marginBottom:6 }}>Score</label>
                <input style={s.input} type="number" value={form.score} onChange={(e) => setForm((f) => ({ ...f, score: e.target.value }))} placeholder="0–100" />
              </div>
              <div>
                <label style={{ display:"block", fontSize:12, color:"#8892a4", marginBottom:6 }}>Total marks</label>
                <input style={s.input} type="number" value={form.totalMarks} onChange={(e) => setForm((f) => ({ ...f, totalMarks: e.target.value }))} />
              </div>
            </div>
            <div style={{ display:"flex", gap:10, marginTop:22, justifyContent:"flex-end" }}>
              <button onClick={() => setModal(null)} style={{ background:"none", border:"1px solid rgba(255,255,255,0.1)", color:"#8892a4", borderRadius:8, padding:"9px 18px", fontSize:13, cursor:"pointer", fontFamily:"inherit" }}>Cancel</button>
              <button onClick={handleSave} style={{ background:"#6c63ff", color:"#fff", border:"none", borderRadius:8, padding:"9px 18px", fontSize:13, fontWeight:500, cursor:"pointer", fontFamily:"inherit" }}>
                {modal === "add" ? "Add Record" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}