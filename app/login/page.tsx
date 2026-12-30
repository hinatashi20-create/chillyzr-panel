"use client";

import { useEffect, useState } from "react";
import { supabase, supabaseReady } from "@/lib/supabase";
import { ShieldCheck, LockKeyhole, Mail, ArrowRight } from "lucide-react";

export default function Login() {
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{ if(supabase) void supabase.auth.getUser().then(({data})=>{if(data.user)window.location.href="/";}); },[]);
  async function submit(e:React.FormEvent) {
    e.preventDefault(); if(!supabase)return;
    setBusy(true);setError("");
    const {data,error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
    if(error){setError("Email hoặc mật khẩu không chính xác.");setBusy(false);return;}
    const {data:admin}=await supabase.from("admin_users").select("user_id").eq("user_id",data.user.id).maybeSingle();
    if(!admin){await supabase.auth.signOut();setError("Tài khoản này không có quyền quản trị.");setBusy(false);return;}
    window.location.href="/";
  }
  return <main className="login-page"><div className="login-glow"/><div className="login-card"><div className="login-brand"><div className="brand-mark"><ShieldCheck size={23}/></div><div><b>ChillyZR</b><small>LICENSE MANAGER</small></div></div><div className="login-intro"><div className="eyebrow">SECURE ACCESS</div><h1>Welcome back.</h1><p>Đăng nhập vào khu vực quản trị license.</p></div>
    {!supabaseReady?<div className="error-box">Chưa cấu hình Supabase. Hãy thêm hai biến môi trường trong Vercel.</div>:null}
    {error&&<div className="error-box">{error}</div>}
    <form onSubmit={submit}><label>Email quản trị</label><div className="login-input"><Mail size={17}/><input type="email" required autoComplete="username" placeholder="admin@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></div><label>Mật khẩu</label><div className="login-input"><LockKeyhole size={17}/><input type="password" required autoComplete="current-password" placeholder="Nhập mật khẩu" value={password} onChange={e=>setPassword(e.target.value)}/></div><button className="primary login-submit" disabled={!supabaseReady||busy}>{busy?"Đang đăng nhập...":"Đăng nhập"} <ArrowRight size={17}/></button></form>
    <div className="login-foot"><ShieldCheck size={15}/> Chỉ tài khoản Admin được cấp quyền mới có thể truy cập.</div></div><div className="copyright">© {new Date().getFullYear()} CHILLYZR • LICENSE CONTROL</div></main>;
}
