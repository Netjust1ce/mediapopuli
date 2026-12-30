'use client'
import {useState,useEffect} from 'react'
import {createBrowserClient} from '@supabase/ssr'
import '../crm.css'
export default function Invitation(){
 const [ready,setReady]=useState(false),[message,setMessage]=useState('Vérification de l’invitation…'),[password,setPassword]=useState(''),[busy,setBusy]=useState(false);
 const [client]=useState(()=>{const u=process.env.NEXT_PUBLIC_SUPABASE_URL,k=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;return u&&k?createBrowserClient(u,k):null})
 useEffect(()=>{if(!client){setMessage('Service non configuré');return}const code=new URL(window.location.href).searchParams.get('code');(async()=>{if(code){const {error}=await client.auth.exchangeCodeForSession(code);if(error){setMessage('Lien expiré ou invalide');return}}const {data}=await client.auth.getUser();setReady(!!data.user);setMessage(data.user?'Choisissez votre mot de passe.':'Lien expiré ou invalide')})()},[client])
 return <main className="login-screen"><section className="login-card"><img src="/assets/mediapopuli_logo_full.png" alt="MediaPopuli"/><h1>Activer mon compte</h1><p>{message}</p>{ready&&<form onSubmit={async e=>{e.preventDefault();if(!client)return;setBusy(true);const {error}=await client.auth.updateUser({password});setBusy(false);if(error)setMessage('Mot de passe refusé.');else window.location.assign('/admin')}}><label>Mot de passe<input required minLength={12} type="password" value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="primary" disabled={busy}>Activer le compte</button></form>}<a href="/admin">Revenir à la connexion</a></section></main>
}
