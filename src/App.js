import React, { useState } from "react";

const CATEGORIES = ["Food & Dining","Shopping","Travel","Gas","Health","Entertainment","Utilities","Other"];
const CAT_ICONS = {"Food & Dining":"🍽️","Shopping":"🛍️","Travel":"✈️","Gas":"⛽","Health":"💊","Entertainment":"🎬","Utilities":"💡","Other":"📦"};
const CAT_COLORS = {"Food & Dining":"#1a56db","Shopping":"#7e3af2","Travel":"#057a55","Gas":"#e3a008","Health":"#e02424","Entertainment":"#0694a2","Utilities":"#ff5a1f","Other":"#6b7280"};

const navy = "#0a1628", navyMid = "#102040", gold = "#f5c842", accent = "#1a56db";

const EMAIL_RECEIPTS = [
  {id:"e1",merchant:"Apple",amount:0.99,category:"Entertainment",date:"2026-05-29",source:"email",preview:"Your receipt from Apple — Apple TV+ subscription"},
  {id:"e2",merchant:"DoorDash",amount:34.80,category:"Food & Dining",date:"2026-05-28",source:"email",preview:"Your DoorDash order from Panda Express has been delivered"},
  {id:"e3",merchant:"Nike",amount:129.99,category:"Shopping",date:"2026-05-27",source:"email",preview:"Order Confirmation #NK-88234 — Nike Air Max"},
  {id:"e4",merchant:"Lyft",amount:22.50,category:"Travel",date:"2026-05-26",source:"email",preview:"Your Lyft ride receipt — Portland to Airport"},
  {id:"e5",merchant:"Adobe",amount:54.99,category:"Shopping",date:"2026-05-25",source:"email",preview:"Invoice for Adobe Creative Cloud — May 2026"},
];

const SMS_RECEIPTS = [
  {id:"s1",merchant:"Chase Sapphire",amount:47.23,category:"Food & Dining",date:"2026-05-29",source:"sms",preview:"Chase: $47.23 at TENDER LOVING EMPIRE 05/29"},
  {id:"s2",merchant:"Venmo",amount:60.00,category:"Other",date:"2026-05-28",source:"sms",preview:"Venmo: You paid Jordan $60.00 for 'Dinner split'"},
  {id:"s3",merchant:"Shell",amount:58.40,category:"Gas",date:"2026-05-27",source:"sms",preview:"AMEX: $58.40 at SHELL OIL 05/27"},
  {id:"s4",merchant:"Costco",amount:211.34,category:"Shopping",date:"2026-05-25",source:"sms",preview:"BofA: Purchase $211.34 COSTCO WHOLESALE 05/25"},
];

const SAMPLE = [
  {id:1,merchant:"Whole Foods",amount:67.43,category:"Food & Dining",date:"2026-05-28",note:"Weekly groceries"},
  {id:2,merchant:"Shell Gas Station",amount:52.10,category:"Gas",date:"2026-05-27",note:""},
  {id:3,merchant:"Netflix",amount:15.99,category:"Entertainment",date:"2026-05-25",note:"Monthly subscription"},
  {id:4,merchant:"Walgreens",amount:23.50,category:"Health",date:"2026-05-24",note:"Prescriptions"},
  {id:5,merchant:"Amazon",amount:89.99,category:"Shopping",date:"2026-05-22",note:"Household items"},
  {id:6,merchant:"Uber",amount:18.75,category:"Travel",date:"2026-05-20",note:""},
  {id:7,merchant:"Starbucks",amount:12.40,category:"Food & Dining",date:"2026-05-19",note:""},
  {id:8,merchant:"Electric Bill",amount:110.00,category:"Utilities",date:"2026-05-18",note:""},
];

export default function App() {
  const [tab, setTab] = useState("home");
  const [receipts, setReceipts] = useState(SAMPLE);
  const [showAdd, setShowAdd] = useState(false);
  const [aiInsight, setAiInsight] = useState("");
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [form, setForm] = useState({merchant:"",amount:"",category:"Food & Dining",date:new Date().toISOString().split("T")[0],note:""});
  const [importedIds, setImportedIds] = useState(new Set());
  const [scanStep, setScanStep] = useState(null);
  const [scanSource, setScanSource] = useState(null);
  const [scanResults, setScanResults] = useState([]);
  const [selectedScan, setSelectedScan] = useState(new Set());

  const total = receipts.reduce((s,r)=>s+r.amount,0);
  const byCategory = CATEGORIES.map(c=>({cat:c,total:receipts.filter(r=>r.category===c).reduce((s,r)=>s+r.amount,0)})).filter(x=>x.total>0).sort((a,b)=>b.total-a.total);
  const topCat = byCategory[0];

  function addReceipt() {
    if (!form.merchant||!form.amount) return;
    setReceipts(prev=>[{id:Date.now(),...form,amount:parseFloat(form.amount)},...prev]);
    setForm({merchant:"",amount:"",category:"Food & Dining",date:new Date().toISOString().split("T")[0],note:""});
    setShowAdd(false);
  }

  function deleteReceipt(id){setReceipts(prev=>prev.filter(r=>r.id!==id));}

  function startScan(src) {
    setScanSource(src);
    setScanStep("scanning");
    setTimeout(()=>{
      const results = src==="email"?EMAIL_RECEIPTS:SMS_RECEIPTS;
      const newResults = results.filter(r=>!importedIds.has(r.id));
      setScanResults(newResults);
      setSelectedScan(new Set(newResults.map(r=>r.id)));
      setScanStep("review");
    },2400);
  }

  function importScanSelected() {
    const toImport = scanResults.filter(r=>selectedScan.has(r.id)).map(r=>({...r,note:`Scanned from ${r.source==="email"?"Email":"SMS"}`}));
    setReceipts(prev=>[...toImport,...prev]);
    setImportedIds(prev=>new Set([...prev,...toImport.map(r=>r.id)]));
    setScanStep(null);setScanSource(null);setScanResults([]);setSelectedScan(new Set());
  }

  function toggleScan(id){setSelectedScan(prev=>{const n=new Set(prev);n.has(id)?n.delete(id):n.add(id);return n;});}

  async function fetchInsight() {
    setLoadingInsight(true);setAiInsight("");
    try {
      const summary = byCategory.map(x=>`${x.cat}: $${x.total.toFixed(2)}`).join(", ");
      const res = await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,system:"You are a friendly personal finance coach. Give 2-3 short, specific, actionable tips based on the user's spending. Be encouraging and concise. Use plain text, no markdown.",messages:[{role:"user",content:`My spending this month: ${summary}. Total: $${total.toFixed(2)}. Give me 2-3 specific tips.`}]})});
      const data = await res.json();
      setAiInsight(data.content?.[0]?.text||"Unable to generate insights.");
    } catch(e){setAiInsight("Could not load insights. Please try again.");}
    setLoadingInsight(false);
  }

  return (
    <div style={{fontFamily:"system-ui,sans-serif",background:"#f3f4f6",minHeight:"100vh",maxWidth:420,margin:"0 auto",position:"relative"}}>

      {/* Header */}
      <div style={{background:navy,padding:"20px 20px 28px",color:"#fff"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
          <div>
            <div style={{fontSize:12,color:"#94a3b8",letterSpacing:1,textTransform:"uppercase"}}>Receipt Tracker</div>
            <div style={{fontSize:15,fontWeight:600,marginTop:2}}>Good morning, Alex</div>
          </div>
          <div style={{width:38,height:38,borderRadius:"50%",background:navyMid,border:"1.5px solid #1e3a5f",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,fontWeight:700,color:gold}}>A</div>
        </div>
        <div style={{background:navyMid,borderRadius:16,padding:"18px 20px"}}>
          <div style={{fontSize:12,color:"#94a3b8",marginBottom:4}}>Total spent this month</div>
          <div style={{fontSize:32,fontWeight:700,color:"#fff",letterSpacing:-1}}>${total.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}</div>
          <div style={{display:"flex",gap:16,marginTop:14}}>
            {[["Receipts",receipts.length],["Top",topCat?topCat.cat.split(" ")[0]:"—"],["Avg","$"+(receipts.length?(total/receipts.length).toFixed(0):"0")]].map(([l,v])=>(
              <div key={l} style={{flex:1,background:"rgba(255,255,255,0.06)",borderRadius:10,padding:"10px 12px"}}>
                <div style={{fontSize:11,color:"#64748b"}}>{l}</div>
                <div style={{fontSize:l==="Top"?13:18,fontWeight:600,color:"#fff",marginTop:2,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{padding:"16px 16px 80px"}}>

        {/* HOME */}
        {tab==="home"&&(
          <>
            <div style={{display:"flex",gap:8,marginBottom:14}}>
              <button onClick={()=>setScanStep("choose")} style={{flex:1,background:"#fff",color:navy,border:`1.5px solid ${navy}`,borderRadius:10,padding:"10px 8px",fontSize:12,fontWeight:600,cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                <span style={{fontSize:20}}>📧</span>Scan Inbox
              </button>
              <button onClick={()=>setShowAdd(true)} style={{flex:1,background:accent,color:"#fff",border:"none",borderRadius:10,padding:"10px 8px",fontSize:12,fontWeight:600,cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                <span style={{fontSize:20}}>➕</span>Add Manual
              </button>
            </div>

            <div style={{fontSize:15,fontWeight:600,color:"#111",marginBottom:12}}>Recent receipts</div>
            {receipts.slice(0,12).map(r=>(
              <div key={r.id} style={{background:"#fff",borderRadius:12,padding:"14px 16px",marginBottom:10,display:"flex",alignItems:"center",gap:12,boxShadow:"0 1px 3px rgba(0,0,0,0.06)"}}>
                <div style={{width:42,height:42,borderRadius:10,background:CAT_COLORS[r.category]+"18",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>{CAT_ICONS[r.category]}</div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <div style={{fontWeight:600,fontSize:14,color:"#111",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{r.merchant}</div>
                    {r.source==="email"&&<span style={{fontSize:10,background:"#eff6ff",color:"#1d4ed8",padding:"1px 6px",borderRadius:99,flexShrink:0}}>Email</span>}
                    {r.source==="sms"&&<span style={{fontSize:10,background:"#f0fdf4",color:"#15803d",padding:"1px 6px",borderRadius:99,flexShrink:0}}>SMS</span>}
                  </div>
                  <div style={{fontSize:12,color:"#6b7280",marginTop:1}}>{r.category} · {r.date}</div>
                </div>
                <div style={{textAlign:"right",flexShrink:0}}>
                  <div style={{fontWeight:700,fontSize:15,color:"#111"}}>−${r.amount.toFixed(2)}</div>
                  <button onClick={()=>deleteReceipt(r.id)} style={{background:"none",border:"none",fontSize:11,color:"#ef4444",cursor:"pointer",padding:0,marginTop:2}}>Remove</button>
                </div>
              </div>
            ))}
            {receipts.length===0&&<div style={{textAlign:"center",color:"#9ca3af",padding:"40px 0",fontSize:14}}>No receipts yet. Scan your inbox or add manually.</div>}
          </>
        )}

        {/* INSIGHTS */}
        {tab==="insights"&&(
          <>
            <div style={{fontSize:15,fontWeight:600,color:"#111",marginBottom:12}}>Spending breakdown</div>
            {byCategory.map(({cat,total:t})=>(
              <div key={cat} style={{background:"#fff",borderRadius:12,padding:"14px 16px",marginBottom:10,boxShadow:"0 1px 3px rgba(0,0,0,0.06)"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                  <div style={{display:"flex",alignItems:"center",gap:8}}><span style={{fontSize:18}}>{CAT_ICONS[cat]}</span><span style={{fontSize:14,fontWeight:600,color:"#111"}}>{cat}</span></div>
                  <span style={{fontSize:14,fontWeight:700,color:"#111"}}>${t.toFixed(2)}</span>
                </div>
                <div style={{background:"#f3f4f6",borderRadius:99,height:6,overflow:"hidden"}}>
                  <div style={{background:CAT_COLORS[cat],height:"100%",width:`${Math.min(100,(t/total)*100)}%`,borderRadius:99}}/>
                </div>
                <div style={{fontSize:12,marginTop:4,color:"#6b7280"}}>{Math.round((t/total)*100)}% of total</div>
              </div>
            ))}
            {byCategory.length===0&&<div style={{textAlign:"center",color:"#9ca3af",padding:"40px 0",fontSize:14}}>No spending data yet.</div>}
            <div style={{background:"#fff",borderRadius:14,padding:"18px 20px",marginTop:8,boxShadow:"0 2px 8px rgba(0,0,0,0.10)"}}>
              <div style={{fontSize:14,fontWeight:600,color:"#111",marginBottom:10}}>AI Budget Coach</div>
              {aiInsight?<div style={{fontSize:13,color:"#374151",lineHeight:1.7,whiteSpace:"pre-line",marginBottom:10}}>{aiInsight}</div>:<div style={{fontSize:13,color:"#6b7280",marginBottom:12}}>Get personalized tips based on your spending patterns.</div>}
              <button onClick={fetchInsight} disabled={loadingInsight} style={{background:navy,color:"#fff",border:"none",borderRadius:8,padding:"10px 20px",fontSize:13,fontWeight:600,cursor:"pointer",width:"100%"}}>{loadingInsight?"Analyzing...":"✨ Get AI Insights"}</button>
            </div>
          </>
        )}

        {/* ACCOUNT */}
        {tab==="account"&&(
          <>
            <div style={{background:"#fff",borderRadius:12,overflow:"hidden",marginBottom:12,boxShadow:"0 1px 3px rgba(0,0,0,0.06)"}}>
              <div style={{padding:"16px",borderBottom:"0.5px solid #f3f4f6"}}>
                <div style={{display:"flex",alignItems:"center",gap:12}}>
                  <div style={{width:50,height:50,borderRadius:"50%",background:navy,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,fontWeight:700,color:gold}}>A</div>
                  <div><div style={{fontWeight:600,fontSize:15,color:"#111"}}>Alex Johnson</div><div style={{fontSize:13,color:"#6b7280"}}>alex.johnson@email.com</div></div>
                </div>
              </div>
              {[["Receipts this month",receipts.length],["Member since","May 2026"]].map(([k,v])=>(
                <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"13px 16px",borderBottom:"0.5px solid #f3f4f6",fontSize:14}}>
                  <span style={{color:"#6b7280"}}>{k}</span><span style={{color:"#111",fontWeight:500}}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{background:"#fff",borderRadius:12,overflow:"hidden",boxShadow:"0 1px 3px rgba(0,0,0,0.06)"}}>
              {["Notifications","Currency (USD)","Privacy & Security","Help & Support"].map(item=>(
                <div key={item} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"14px 16px",borderBottom:"0.5px solid #f3f4f6",fontSize:14,cursor:"pointer",color:"#111"}}>
                  <span>{item}</span><span style={{color:"#d1d5db"}}>›</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Bottom Nav */}
      <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:420,background:"#fff",borderTop:"0.5px solid #e5e7eb",display:"flex",zIndex:50}}>
        {[["home","🏠","Home"],["insights","📊","Insights"],["account","👤","Account"]].map(([id,icon,label])=>(
          <button key={id} onClick={()=>setTab(id)} style={{flex:1,background:"none",border:"none",padding:"12px 0 10px",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
            <span style={{fontSize:20}}>{icon}</span>
            <span style={{fontSize:11,fontWeight:tab===id?700:400,color:tab===id?navy:"#9ca3af"}}>{label}</span>
            {tab===id&&<span style={{width:18,height:2,background:navy,borderRadius:99,marginTop:1}}/>}
          </button>
        ))}
      </div>

      {/* Add Receipt Modal */}
      {showAdd&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:100,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
          <div style={{background:"#fff",borderRadius:"20px 20px 0 0",padding:"24px 20px 40px",width:"100%",maxWidth:420}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
              <div style={{fontSize:16,fontWeight:700,color:"#111"}}>Add Receipt</div>
              <button onClick={()=>setShowAdd(false)} style={{background:"#f3f4f6",border:"none",borderRadius:"50%",width:30,height:30,fontSize:16,cursor:"pointer",color:"#6b7280"}}>×</button>
            </div>
            {[["Merchant name","merchant","text"],["Amount ($)","amount","number"],["Date","date","date"]].map(([label,field,type])=>(
              <div key={field} style={{marginBottom:14}}>
                <div style={{fontSize:12,color:"#6b7280",marginBottom:5,fontWeight:500}}>{label}</div>
                <input type={type} value={form[field]} onChange={e=>setForm(f=>({...f,[field]:e.target.value}))} placeholder={label} style={{width:"100%",padding:"11px 14px",border:"1px solid #e5e7eb",borderRadius:10,fontSize:14,boxSizing:"border-box",outline:"none",color:"#111"}}/>
              </div>
            ))}
            <div style={{marginBottom:14}}>
              <div style={{fontSize:12,color:"#6b7280",marginBottom:5,fontWeight:500}}>Category</div>
              <select value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))} style={{width:"100%",padding:"11px 14px",border:"1px solid #e5e7eb",borderRadius:10,fontSize:14,color:"#111",background:"#fff"}}>
                {CATEGORIES.map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
            <div style={{marginBottom:20}}>
              <div style={{fontSize:12,color:"#6b7280",marginBottom:5,fontWeight:500}}>Note (optional)</div>
              <input value={form.note} onChange={e=>setForm(f=>({...f,note:e.target.value}))} placeholder="e.g. Weekly groceries" style={{width:"100%",padding:"11px 14px",border:"1px solid #e5e7eb",borderRadius:10,fontSize:14,boxSizing:"border-box",color:"#111"}}/>
            </div>
            <button onClick={addReceipt} style={{width:"100%",background:navy,color:"#fff",border:"none",borderRadius:12,padding:"15px",fontSize:15,fontWeight:700,cursor:"pointer"}}>Save Receipt</button>
          </div>
        </div>
      )}

      {/* Scan — Choose */}
      {scanStep==="choose"&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:100,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
          <div style={{background:"#fff",borderRadius:"20px 20px 0 0",padding:"24px 20px 40px",width:"100%",maxWidth:420}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
              <div style={{fontSize:16,fontWeight:700,color:"#111"}}>Scan for receipts</div>
              <button onClick={()=>setScanStep(null)} style={{background:"#f3f4f6",border:"none",borderRadius:"50%",width:30,height:30,fontSize:16,cursor:"pointer",color:"#6b7280"}}>×</button>
            </div>
            <div style={{fontSize:13,color:"#6b7280",marginBottom:24}}>We'll scan for receipts and pull in the details automatically — no typing needed.</div>
            <button onClick={()=>startScan("email")} style={{width:"100%",background:"#fff",border:"1.5px solid #e5e7eb",borderRadius:14,padding:"18px 20px",marginBottom:12,display:"flex",alignItems:"center",gap:16,cursor:"pointer",textAlign:"left"}}>
              <div style={{width:48,height:48,borderRadius:12,background:"#eff6ff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,flexShrink:0}}>📧</div>
              <div>
                <div style={{fontSize:15,fontWeight:700,color:"#111"}}>Scan Email</div>
                <div style={{fontSize:12,color:"#6b7280",marginTop:2}}>Find order confirmations & receipts in Gmail or Outlook</div>
              </div>
              <span style={{color:"#d1d5db",fontSize:20,marginLeft:"auto"}}>›</span>
            </button>
            <button onClick={()=>startScan("sms")} style={{width:"100%",background:"#fff",border:"1.5px solid #e5e7eb",borderRadius:14,padding:"18px 20px",display:"flex",alignItems:"center",gap:16,cursor:"pointer",textAlign:"left"}}>
              <div style={{width:48,height:48,borderRadius:12,background:"#f0fdf4",display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,flexShrink:0}}>💬</div>
              <div>
                <div style={{fontSize:15,fontWeight:700,color:"#111"}}>Scan Text Messages</div>
                <div style={{fontSize:12,color:"#6b7280",marginTop:2}}>Find bank alerts and purchase notifications in your SMS</div>
              </div>
              <span style={{color:"#d1d5db",fontSize:20,marginLeft:"auto"}}>›</span>
            </button>
          </div>
        </div>
      )}

      {/* Scan — Scanning */}
      {scanStep==="scanning"&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:100,display:"flex",alignItems:"center",justifyContent:"center"}}>
          <div style={{background:"#fff",borderRadius:20,padding:"40px 32px",width:"100%",maxWidth:320,textAlign:"center"}}>
            <div style={{fontSize:48,marginBottom:16}}>{scanSource==="email"?"📧":"💬"}</div>
            <div style={{fontSize:16,fontWeight:700,color:"#111",marginBottom:8}}>Scanning your {scanSource==="email"?"emails":"messages"}…</div>
            <div style={{fontSize:13,color:"#6b7280",marginBottom:24}}>Looking for receipts, order confirmations, and purchase alerts</div>
            <div style={{background:"#f3f4f6",borderRadius:99,height:6,overflow:"hidden"}}>
              <div style={{background:accent,height:"100%",width:"65%",borderRadius:99}}/>
            </div>
            <div style={{fontSize:11,color:"#9ca3af",marginTop:10}}>This may take a moment…</div>
          </div>
        </div>
      )}

      {/* Scan — Review */}
      {scanStep==="review"&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:100,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
          <div style={{background:"#fff",borderRadius:"20px 20px 0 0",padding:"24px 20px 36px",width:"100%",maxWidth:420,maxHeight:"85vh",overflowY:"auto"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
              <div style={{fontSize:16,fontWeight:700,color:"#111"}}>Found {scanResults.length} receipt{scanResults.length!==1?"s":""}</div>
              <button onClick={()=>setScanStep(null)} style={{background:"#f3f4f6",border:"none",borderRadius:"50%",width:30,height:30,fontSize:16,cursor:"pointer",color:"#6b7280"}}>×</button>
            </div>
            <div style={{fontSize:13,color:"#6b7280",marginBottom:16}}>Select the ones you'd like to import.</div>
            {scanResults.length===0
              ?<div style={{textAlign:"center",padding:"30px 0",color:"#9ca3af",fontSize:14}}>No new receipts found.</div>
              :scanResults.map(r=>(
                <div key={r.id} onClick={()=>toggleScan(r.id)} style={{background:selectedScan.has(r.id)?"#eff6ff":"#fff",border:`1.5px solid ${selectedScan.has(r.id)?accent:"#e5e7eb"}`,borderRadius:12,padding:"14px 16px",marginBottom:10,cursor:"pointer",display:"flex",alignItems:"center",gap:12}}>
                  <div style={{width:22,height:22,borderRadius:6,border:`2px solid ${selectedScan.has(r.id)?accent:"#d1d5db"}`,background:selectedScan.has(r.id)?accent:"#fff",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:13,color:"#fff",fontWeight:700}}>{selectedScan.has(r.id)?"✓":""}</div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <div style={{fontWeight:600,fontSize:14,color:"#111"}}>{r.merchant}</div>
                      <div style={{fontWeight:700,fontSize:14,color:"#111",flexShrink:0}}>−${r.amount.toFixed(2)}</div>
                    </div>
                    <div style={{fontSize:11,color:"#6b7280",marginTop:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{r.preview}</div>
                    <div style={{fontSize:11,color:"#9ca3af",marginTop:3}}>{r.category} · {r.date}</div>
                  </div>
                </div>
              ))
            }
            {scanResults.length>0&&(
              <button onClick={importScanSelected} disabled={selectedScan.size===0} style={{width:"100%",background:selectedScan.size===0?"#e5e7eb":navy,color:selectedScan.size===0?"#9ca3af":"#fff",border:"none",borderRadius:12,padding:"15px",fontSize:15,fontWeight:700,cursor:selectedScan.size===0?"not-allowed":"pointer",marginTop:6}}>
                Import {selectedScan.size} receipt{selectedScan.size!==1?"s":""}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}