import {useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {createClient} from '@supabase/supabase-js'
import './style.css'
const {VITE_SUPABASE_URL:url,VITE_SUPABASE_ANON_KEY:key}=import.meta.env
const db=url&&key?createClient(url,key):null
const inr=n=>'₹'+Number(n).toLocaleString('en-IN')
const today=()=>new Date().toLocaleDateString('en-CA')
const STAGES=['New','Contacted','Interested','Follow-up required','Demo scheduled','Admission completed','Lost']
const Logo=()=><div className="brand"><span className="brand-mark">CG</span><span>Coaching Growth OS</span></div>
const read=e=>{e.preventDefault();return Object.fromEntries(new FormData(e.target))}
function Auth({recovery,done}){
 const [mode,setMode]=useState('login'),[msg,setMsg]=useState(''),m=recovery?'update':mode
 async function submit(e){e.preventDefault();const {email,password}=read(e);const r=m==='login'?await db.auth.signInWithPassword({email,password}):m==='signup'?await db.auth.signUp({email,password}):m==='reset'?await db.auth.resetPasswordForEmail(email,{redirectTo:location.origin}):await db.auth.updateUser({password});if(r.error)return setMsg(r.error.message);if(m==='update')return done();setMsg(m==='login'?'':'Check your email.')}
 return <form className="box" onSubmit={submit}><Logo/>{m!=='update'&&<input name="email" type="email" placeholder="Email" required/>}{m!=='reset'&&<input name="password" type="password" placeholder="Password" minLength="8" required/>}<button>{{login:'Log in',signup:'Sign up',reset:'Send reset link',update:'Set new password'}[m]}</button><p role="status">{msg}</p>{!recovery&&['login','signup','reset'].filter(x=>x!==m).map(x=><a key={x} href="#" onClick={e=>{e.preventDefault();setMode(x);setMsg('')}}>{{login:'Log in',signup:'Create account',reset:'Forgot password?'}[x]}</a>)}</form>
}
function App(){
 const [session,setSession]=useState(),[recovery,setRecovery]=useState(false),[inst,setInst]=useState(),[err,setErr]=useState('')
 const [tab,setTab]=useState('Dashboard'),[d,setD]=useState({leads:[],students:[],payments:[]}),uid=session?.user.id
 useEffect(()=>{const {data}=db.auth.onAuthStateChange((ev,s)=>{setSession(s);if(ev==='PASSWORD_RECOVERY')setRecovery(true)});return()=>data.subscription.unsubscribe()},[])
 async function loadInst(){const r=await db.from('institutes').select().limit(1);r.error?setErr(r.error.message):setInst(r.data[0]||null)}
 useEffect(()=>{setInst(undefined);setD({leads:[],students:[],payments:[]});if(uid)loadInst()},[uid])
 async function load(){const names=['leads','students','payments'];const rs=await Promise.all(names.map(t=>db.from(t).select().eq('institute_id',inst.id).order('created_at',{ascending:false})));const bad=rs.find(r=>r.error);if(bad)return setErr(bad.error.message);setD(Object.fromEntries(names.map((t,i)=>[t,rs[i].data])))}
 useEffect(()=>{if(inst)load()},[inst])
 async function run(q,form){const {error}=await q;setErr(error?(error.code==='23505'?'That phone number already exists.':error.message):'');if(!error){form?.reset();load()}}
 const add=t=>e=>{const v=read(e);run(db.from(t).insert({...v,institute_id:inst.id,...(t==='leads'&&{follow_up:v.follow_up||null})}),e.target)}
 if(session===undefined)return <p className="box">Loading…</p>
 if(!session||recovery)return <Auth recovery={recovery} done={()=>setRecovery(false)}/>
 if(inst===undefined)return <p className="box">{err||'Loading…'}</p>
 if(!inst)return <form className="box" onSubmit={async e=>{const {name}=read(e);const {error}=await db.rpc('create_institute',{n:name});error?setErr(error.message):loadInst()}}><Logo/><input name="name" placeholder="Institute name" required/><button>Create workspace</button><p>{err}</p></form>
 const {leads,students,payments}=d,paid=id=>payments.filter(p=>p.student_id===id).reduce((a,p)=>a+Number(p.amount),0)
 const cards=[['Total students',students.length],['Active students',students.filter(s=>s.status==='Active').length],['New enquiries',leads.filter(l=>l.status==='New').length],['Lead conversion',leads.length?Math.round(100*leads.filter(l=>l.status==='Admission completed').length/leads.length)+'%':'—'],['Collected this month',inr(payments.filter(p=>p.paid_on.startsWith(today().slice(0,7))).reduce((a,p)=>a+Number(p.amount),0))],['Pending fees',inr(students.reduce((a,s)=>a+Math.max(0,s.total_fee-paid(s.id)),0))]]
 const person=<><input name="name" placeholder="Student name" required/><input name="phone" placeholder="10-digit mobile" pattern="[0-9]{10}" required/><input name="course" placeholder="Course"/></>
 return <div className="shell"><nav><Logo/>{['Dashboard','Leads','Students'].map(t=><button key={t} className={t===tab?'on':''} onClick={()=>{setTab(t);setErr('')}}>{t}</button>)}<button onClick={()=>db.auth.signOut()}>Log out</button></nav><main><h1>{tab}</h1><p>{inst.name}</p>{err&&<p className="err" role="alert">{err}</p>}
 {tab==='Dashboard'&&<div className="cards">{cards.map(([k,v])=><div key={k}><small>{k}</small><b>{v}</b></div>)}</div>}
 {tab==='Leads'&&<><form onSubmit={add('leads')}>{person}<input name="follow_up" type="date" aria-label="Follow-up date"/><button>Add lead</button></form><div className="scroll"><table><thead><tr><th>Name</th><th>Phone</th><th>Course</th><th>Follow-up</th><th>Status</th></tr></thead><tbody>{leads.map(l=><tr key={l.id}><td>{l.name}</td><td><a href={'https://wa.me/91'+l.phone} target="_blank" rel="noreferrer">{l.phone}</a></td><td>{l.course}</td><td>{l.follow_up}</td><td><select value={l.status} onChange={e=>run(db.from('leads').update({status:e.target.value}).eq('id',l.id))}>{STAGES.map(s=><option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table></div>{!leads.length&&<p>No leads yet.</p>}</>}
 {tab==='Students'&&<><form onSubmit={add('students')}>{person}<input name="total_fee" type="number" min="0" placeholder="Total fee ₹" required/><button>Add student</button></form><div className="scroll"><table><thead><tr><th>Name</th><th>Course</th><th>Fee</th><th>Due</th><th>Record payment</th></tr></thead><tbody>{students.map(s=><tr key={s.id}><td>{s.name}</td><td>{s.course}</td><td>{inr(s.total_fee)}</td><td>{inr(Math.max(0,s.total_fee-paid(s.id)))}</td><td><form onSubmit={e=>{const {amount}=read(e);run(db.from('payments').insert({institute_id:inst.id,student_id:s.id,amount,paid_on:today()}),e.target)}}><input name="amount" type="number" min="1" placeholder="₹" required/><button>Save</button></form></td></tr>)}</tbody></table></div>{!students.length&&<p>No students yet.</p>}</>}
 </main></div>
}
createRoot(document.getElementById('root')).render(db?<App/>:<div className="box"><Logo/><p>Add your Supabase keys to environment variables (see README).</p></div>)
