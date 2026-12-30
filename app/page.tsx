"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase, supabaseReady } from "@/lib/supabase";
import type { License, LicenseDevice } from "@/lib/types";
import {
  Activity, Ban, Check, CheckCircle2, Copy, KeyRound, LayoutDashboard,
  LogOut, Plus, RefreshCw, Search, Shield, ShieldCheck, Trash2, Users, X,
  Clock3, Laptop, CalendarDays
} from "lucide-react";

function makeKey() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const part = () => Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  return `CZR-${part()}-${part()}-${part()}`;
}
function isExpired(date: string | null) {
  return !!date && new Date(date).getTime() < Date.now();
}
function fmt(date: string | null) {
  if (!date) return "Không thời hạn";
  return new Date(date).toLocaleDateString("vi-VN");
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [email, setEmail] = useState("");
  const [licenses, setLicenses] = useState<License[]>([]);
  const [devices, setDevices] = useState<LicenseDevice[]>([]);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"all" | "active" | "blocked" | "expired">("all");
  const [showCreate, setShowCreate] = useState(false);
  const [newExpiry, setNewExpiry] = useState("");
  const [newMax, setNewMax] = useState("1");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<License | null>(null);

  async function load() {
    if (!supabase) { setLoading(false); return; }
    setLoading(true);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { window.location.href = "/login"; return; }
    setEmail(auth.user.email ?? "");
    const { data: admin, error: adminErr } = await supabase
      .from("admin_users").select("user_id").eq("user_id", auth.user.id).maybeSingle();
    if (adminErr || !admin) {
      await supabase.auth.signOut();
      window.location.href = "/login?error=not-admin";
      return;
    }
    setAuthorized(true);
    const [{ data: ls, error: le }, { data: ds }] = await Promise.all([
      supabase.from("licenses").select("*").order("created_at", { ascending: false }),
      supabase.from("license_devices").select("*").order("created_at", { ascending: false })
    ]);
    if (le) setNotice(`Không tải được license: ${le.message}`);
    setLicenses((ls ?? []) as License[]);
    setDevices((ds ?? []) as LicenseDevice[]);
    setLoading(false);
  }

  useEffect(() => { void load(); }, []);

  const enriched = useMemo(() => licenses.map(l => ({
    ...l,
    effectiveStatus: l.status === "blocked" ? "blocked" : isExpired(l.expires_at) ? "expired" : "active",
    used: devices.filter(d => d.license_id === l.id).length
  })), [licenses, devices]);

  const visible = enriched.filter(l => {
    const matches = l.license_key.toLowerCase().includes(search.toLowerCase());
    return matches && (tab === "all" || l.effectiveStatus === tab);
  });
  const counts = {
    all: licenses.length,
    active: enriched.filter(l => l.effectiveStatus === "active").length,
    blocked: enriched.filter(l => l.effectiveStatus === "blocked").length,
    expired: enriched.filter(l => l.effectiveStatus === "expired").length
  };

  async function createLicense() {
    if (!supabase) return;
    setBusy(true); setNotice("");
    const { error } = await supabase.from("licenses").insert({
      license_key: makeKey(),
      status: "active",
      expires_at: newExpiry ? new Date(`${newExpiry}T23:59:59`).toISOString() : null,
      max_devices: Math.max(1, Math.min(100, Number(newMax) || 1))
    });
    setBusy(false);
    if (error) setNotice(`Tạo key thất bại: ${error.message}`);
    else { setShowCreate(false); setNewExpiry(""); setNewMax("1"); setNotice("Đã tạo license mới."); await load(); }
  }

  async function toggleLicense(l: License & { effectiveStatus: string }) {
    if (!supabase) return;
    const next = l.status === "blocked" ? "active" : "blocked";
    const { error } = await supabase.from("licenses").update({ status: next }).eq("id", l.id);
    if (error) setNotice(error.message); else { setNotice(next === "blocked" ? "Đã khóa key." : "Đã mở khóa key."); await load(); }
  }

  async function deleteLicense(l: License) {
    if (!supabase || !confirm(`Xóa license ${l.license_key}? Thao tác này không thể hoàn tác.`)) return;
    const { error } = await supabase.from("licenses").delete().eq("id", l.id);
    if (error) setNotice(`Xóa thất bại: ${error.message}`);
    else { setSelected(null); setNotice("Đã xóa license."); await load(); }
  }

  async function removeDevice(d: LicenseDevice) {
    if (!supabase || !confirm("Gỡ thiết bị này khỏi license?")) return;
    const { error } = await supabase.from("license_devices").delete().eq("id", d.id);
    if (error) setNotice(error.message); else { setNotice("Đã gỡ thiết bị."); await load(); }
  }

  async function logout() {
    await supabase?.auth.signOut();
    window.location.href = "/login";
  }

  if (!supabaseReady) return <SetupMissing />;
  if (loading) return <div className="loading"><div className="spinner" />Đang tải ChillyZR...</div>;
  if (!authorized) return null;

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><ShieldCheck size={21}/></div><div><b>ChillyZR</b><small>LICENSE MANAGER</small></div></div>
        <div className="nav-label">WORKSPACE</div>
        <button className="nav-item active"><LayoutDashboard size={18}/> Tổng quan</button>
        <button className="nav-item" onClick={() => { setTab("all"); document.getElementById("license-table")?.scrollIntoView({behavior:"smooth"}); }}><KeyRound size={18}/> Quản lý License</button>
        <div className="sidebar-bottom">
          <div className="secure"><Shield size={17}/><span><b>Protected</b><small>Admin access only</small></span></div>
          <div className="profile"><div className="avatar">{email.slice(0,1).toUpperCase()}</div><div className="profile-text"><b>{email}</b><small>Administrator</small></div><button className="icon-btn" title="Đăng xuất" onClick={logout}><LogOut size={17}/></button></div>
        </div>
      </aside>

      <section className="main">
        <header className="topbar"><div><span className="crumb">WORKSPACE</span><span className="slash">/</span><b>Overview</b></div><div className="top-actions"><span className="live-dot"/>System operational<button className="icon-btn" onClick={() => void load()} title="Tải lại"><RefreshCw size={17}/></button></div></header>
        <div className="content">
          <div className="heading-row"><div><div className="eyebrow">CONTROL CENTER</div><h1>License overview</h1><p>Quản lý và theo dõi toàn bộ license của ChillyZR.</p></div><button className="primary" onClick={() => setShowCreate(true)}><Plus size={17}/> Tạo License</button></div>

          {notice && <div className="notice"><span>{notice}</span><button onClick={() => setNotice("")}><X size={16}/></button></div>}

          <div className="stats">
            <Stat icon={<KeyRound/>} label="Tổng License" value={counts.all} hint="Tất cả key đã tạo"/>
            <Stat icon={<CheckCircle2/>} label="Đang hoạt động" value={counts.active} hint="Có thể sử dụng" green/>
            <Stat icon={<Ban/>} label="Đã khóa" value={counts.blocked} hint="Bị vô hiệu hóa" red/>
            <Stat icon={<Clock3/>} label="Hết hạn" value={counts.expired} hint="Đã quá thời hạn" amber/>
          </div>

          <section className="panel" id="license-table">
            <div className="panel-head"><div><h2>License keys</h2><p>Danh sách key trong hệ thống</p></div><div className="search"><Search size={16}/><input placeholder="Tìm license key..." value={search} onChange={e=>setSearch(e.target.value)}/></div></div>
            <div className="tabs">
              {(["all","active","blocked","expired"] as const).map(t=><button key={t} className={tab===t?"tab selected":"tab"} onClick={()=>setTab(t)}>{({all:"Tất cả",active:"Hoạt động",blocked:"Đã khóa",expired:"Hết hạn"})[t]} <span>{counts[t]}</span></button>)}
            </div>
            <div className="table-wrap"><table><thead><tr><th>LICENSE KEY</th><th>TRẠNG THÁI</th><th>THIẾT BỊ</th><th>HẾT HẠN</th><th>NGÀY TẠO</th><th></th></tr></thead><tbody>
              {visible.map(l=><tr key={l.id}>
                <td><button className="key-link" onClick={()=>setSelected(l)}><KeyRound size={15}/>{l.license_key}</button></td>
                <td><Status status={l.effectiveStatus}/></td>
                <td><span className="device-count"><Laptop size={14}/>{l.used} / {l.max_devices}</span></td>
                <td>{fmt(l.expires_at)}</td><td>{fmt(l.created_at)}</td>
                <td><div className="row-actions"><button className="icon-btn" title="Sao chép" onClick={()=>{void navigator.clipboard.writeText(l.license_key);setNotice("Đã sao chép key.");}}><Copy size={15}/></button><button className="icon-btn" title={l.status==="blocked"?"Mở khóa":"Khóa"} onClick={()=>void toggleLicense(l)}>{l.status==="blocked"?<Check size={15}/>:<Ban size={15}/>}</button><button className="icon-btn danger" title="Xóa" onClick={()=>void deleteLicense(l)}><Trash2 size={15}/></button></div></td>
              </tr>)}
              {visible.length===0 && <tr><td colSpan={6} className="empty">Không tìm thấy license phù hợp.</td></tr>}
            </tbody></table></div>
            <div className="table-foot">Hiển thị {visible.length} / {licenses.length} license</div>
          </section>
          <div className="footer-note"><Shield size={14}/> ChillyZR License Manager <span>•</span> Kết nối được bảo vệ bằng Supabase Auth &amp; RLS</div>
        </div>
      </section>

      {showCreate && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowCreate(false);}}><div className="modal"><div className="modal-title"><div><div className="eyebrow">NEW LICENSE</div><h2>Tạo License Key</h2></div><button className="icon-btn" onClick={()=>setShowCreate(false)}><X/></button></div><p className="modal-desc">Key sẽ được tạo tự động và lưu vào Supabase.</p><label>Thời hạn sử dụng</label><input className="field" type="date" value={newExpiry} onChange={e=>setNewExpiry(e.target.value)}/><small className="field-hint">Để trống nếu key không có ngày hết hạn.</small><label>Giới hạn thiết bị</label><input className="field" type="number" min="1" max="100" value={newMax} onChange={e=>setNewMax(e.target.value)}/><div className="modal-actions"><button className="secondary" onClick={()=>setShowCreate(false)}>Hủy</button><button className="primary" disabled={busy} onClick={()=>void createLicense()}><Plus size={16}/>{busy?"Đang tạo...":"Tạo License"}</button></div></div></div>}

      {selected && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setSelected(null);}}><div className="modal wide"><div className="modal-title"><div><div className="eyebrow">LICENSE DETAILS</div><h2>Chi tiết License</h2></div><button className="icon-btn" onClick={()=>setSelected(null)}><X/></button></div><div className="key-box">{selected.license_key}<button className="icon-btn" onClick={()=>void navigator.clipboard.writeText(selected.license_key)}><Copy size={16}/></button></div><div className="detail-grid"><div><small>Trạng thái</small><Status status={selected.status==="blocked"?"blocked":isExpired(selected.expires_at)?"expired":"active"}/></div><div><small>Hết hạn</small><b>{fmt(selected.expires_at)}</b></div><div><small>Giới hạn thiết bị</small><b>{selected.max_devices}</b></div></div><h3 className="device-heading"><Users size={17}/> Thiết bị đã đăng ký</h3><div className="device-list">{devices.filter(d=>d.license_id===selected.id).map(d=><div className="device-row" key={d.id}><Laptop size={17}/><div><b>{d.device_name||"Thiết bị không tên"}</b><small>{d.device_id}</small></div><button className="icon-btn danger" title="Gỡ thiết bị" onClick={()=>void removeDevice(d)}><Trash2 size={15}/></button></div>)}{devices.filter(d=>d.license_id===selected.id).length===0&&<div className="empty">Chưa có thiết bị nào đăng ký.</div>}</div></div></div>}
    </main>
  );
}

function Stat({icon,label,value,hint,green,red,amber}:{icon:React.ReactNode,label:string,value:number,hint:string,green?:boolean,red?:boolean,amber?:boolean}) {
  return <div className="stat"><div className={`stat-icon ${green?"green":red?"red":amber?"amber":""}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-hint">{hint}</div></div>;
}
function Status({status}:{status:string}) {
  const map:Record<string,{label:string;cls:string}>={active:{label:"Hoạt động",cls:"good"},blocked:{label:"Đã khóa",cls:"bad"},expired:{label:"Hết hạn",cls:"warn"}};
  const s=map[status]??map.active;
  return <span className={`status ${s.cls}`}><i/>{s.label}</span>;
}
function SetupMissing() {
  return <div className="setup"><div className="brand-mark"><ShieldCheck/></div><h1>Chưa cấu hình Supabase</h1><p>Hãy thêm <code>NEXT_PUBLIC_SUPABASE_URL</code> và <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> trong Environment Variables của Vercel.</p></div>;
}
