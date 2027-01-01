import { useState, useMemo, useEffect, useRef, lazy, Suspense } from "react";
import "./look.css";
import "./mobile.css";
import BasinDial from "./components/BasinDial";
import { useBasins } from "./data/useBasins";
import { estOf, cases, inCountry } from "./data/estimates";
import Rounds, { RoundList } from "./components/Rounds";
import { sortedRounds } from "./data/rounds";
import CopyLink from "./components/CopyLink";
import { readSet } from "./data/compare";
import Published from "./components/Published";
import { fromSlug, countryPath } from "./data/countries";
import { tourPath, readUrl, toUrl, briefPath, basinPath, FILTERED } from "./route";
import ErrorBoundary from "./components/ErrorBoundary";
import { useIsMobile } from "./components/useIsMobile";
import MobileNav from "./components/MobileNav";
import FieldNotes from "./components/FieldNotes";
import DataSources from "./components/DataSources";
import { useWatchlist, Star } from "./components/Watchlist";
import { Dashboard, Library } from "./components/Pages";
import { useFieldSignals, SignalBadge, SignalPanel } from "./components/Signals";
import { DevReadiness } from "./components/InfraOverlay";
import { STATUS_CLR, STATUS_ORDER } from "./data/status";
import { PRODUCTION } from "./data/production";

// Heavy pages load on demand, so a phone does not download the globe and 3D engine to read the dashboard.
const Changes = lazy(()=>import("./components/Changes"));
const OFSMetrics = lazy(()=>import("./components/OFSMetrics"));
const Reports = lazy(()=>import("./components/Reports"));
const Leads = lazy(()=>import("./components/Leads"));
const Flares = lazy(()=>import("./components/Flares"));
const Alerts = lazy(()=>import("./components/Alerts"));
const Compare = lazy(()=>import("./components/Compare"));
const PrivateData = lazy(()=>import("./components/PrivateData"));
const Site = lazy(()=>import("./components/Site"));
const Connections = lazy(()=>import("./components/Connections"));
const Tour = lazy(()=>import("./components/Tour"));
const Countries = lazy(()=>import("./components/Countries"));
const Ask = lazy(()=>import("./components/Ask"));
const Tools = lazy(()=>import("./components/Tools"));
const Start = lazy(()=>import("./components/Start"));
const Lab = lazy(()=>import("./components/Lab"));
const Forecasts = lazy(()=>import("./components/Forecasts"));
const MapPanel = lazy(()=>import("./components/MapGL"));
const BasinViewer3D = lazy(()=>import("./components/BasinViewer3D"));
const BasinContourMap = lazy(()=>import("./components/BasinContourMap"));
const WellLogViewer = lazy(()=>import("./components/WellLogViewer"));
const Loading = () => <div style={{padding:40,textAlign:"center",color:"#9aa3aa",fontSize:12}}>Loading...</div>;

const STATUSES = ["All",...STATUS_ORDER];
const ISO = {"Algeria": "DZ", "Angola": "AO", "Benin": "BJ", "Botswana": "BW", "Burkina Faso": "BF", "Burundi": "BI", "Cameroon": "CM", "Central African Republic": "CF", "Chad": "TD", "Côte d'Ivoire": "CI", "DR Congo": "CD", "Egypt": "EG", "Equatorial Guinea": "GQ", "Eritrea": "ER", "Ethiopia": "ET", "Gabon": "GA", "Gambia": "GM", "Ghana": "GH", "Guinea": "GN", "Guinea-Bissau": "GW", "Kenya": "KE", "Liberia": "LR", "Libya": "LY", "Madagascar": "MG", "Malawi": "MW", "Mali": "ML", "Mauritania": "MR", "Morocco": "MA", "Mozambique": "MZ", "Namibia": "NA", "Niger": "NE", "Nigeria": "NG", "Republic of the Congo": "CG", "Rwanda": "RW", "São Tomé and Príncipe": "ST", "Senegal": "SN", "Seychelles": "SC", "Sierra Leone": "SL", "Somalia": "SO", "South Africa": "ZA", "South Sudan": "SS", "Sudan": "SD", "Tanzania": "TZ", "Togo": "TG", "Tunisia": "TN", "Uganda": "UG", "Zambia": "ZM", "Zimbabwe": "ZW"};
const flag = c => (ISO[c]||"").replace(/./g,ch=>String.fromCodePoint(127397+ch.charCodeAt(0)));

const Ico = ({children,sz=18,c="currentColor"}) => <svg width={sz} height={sz} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{children}</svg>;

// ── NAV ITEMS
const NAV_ITEMS = [
  {id:"start",label:"Start Here",icon:<Ico sz={17} c="currentColor"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></Ico>},
  {id:"dash",label:"Dashboard",icon:<Ico sz={17} c="currentColor"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><path d="M9 22V12h6v10"/></Ico>},
  {id:"map",label:"Basin Map",icon:<Ico sz={17} c="currentColor"><path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z"/><path d="M8 2v16"/><path d="M16 6v16"/></Ico>},
  {id:"lib",label:"Data Library",icon:<Ico sz={17} c="currentColor"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></Ico>},
  {id:"countries",label:"Countries",icon:<Ico sz={17} c="currentColor"><path d="M4 22V4"/><path d="M4 4c5-3 8 3 16 0v11c-8 3-11-3-16 0"/></Ico>},
  {id:"compare",label:"Compare",icon:<Ico sz={17} c="currentColor"><rect x="3" y="4" width="7" height="16" rx="1.5"/><rect x="14" y="4" width="7" height="16" rx="1.5"/></Ico>},
  {id:"links",label:"Connections",icon:<Ico sz={17} c="currentColor"><circle cx="12" cy="12" r="3"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="6" cy="19" r="2"/><path d="M6.5 6.5l3.3 3.3M17.3 7.3l-3.1 2.8M7.4 17.6l2.6-3.3"/></Ico>},
  {id:"rounds",label:"Licensing Rounds",icon:<Ico sz={17} c="currentColor"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M9 15l2 2 4-4"/></Ico>},
  {id:"news",label:"What Changed",icon:<Ico sz={17} c="currentColor"><path d="M3 12a9 9 0 109-9 9 9 0 00-7 3.5"/><path d="M3 3v4h4"/><path d="M12 7v5l3 2"/></Ico>},
  {id:"alerts",label:"Alerts",icon:<Ico sz={17} c="currentColor"><path d="M18 8a6 6 0 00-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M10 20a2 2 0 004 0"/></Ico>},
  {id:"notes",label:"Field Notes",icon:<Ico sz={17} c="currentColor"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/></Ico>},
  {id:"ofs",label:"OFS Metrics",icon:<Ico sz={17} c="currentColor"><path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/></Ico>},
  {id:"leads",label:"Service Leads",icon:<Ico sz={17} c="currentColor"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3"/><path d="M3 13h18"/></Ico>},
  {id:"flares",label:"Flaring to Power",icon:<Ico sz={17} c="currentColor"><path d="M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z"/><path d="M8 21h8"/></Ico>},
  {id:"reports",label:"Reports",icon:<Ico sz={17} c="currentColor"><path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/></Ico>},
  {id:"private",label:"Private Data",icon:<Ico sz={17} c="currentColor"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></Ico>},
  {id:"sources",label:"Data & Sources",icon:<Ico sz={17} c="currentColor"><circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><path d="M12 16h.01"/></Ico>},
  {id:"ask",label:"Specialists",icon:<Ico sz={17} c="currentColor"><path d="M21 12a8 8 0 01-8 8H4l2.5-2.5A8 8 0 1121 12z"/><path d="M9 11h6"/><path d="M9 14h4"/></Ico>},
  {id:"site",label:"Walk a Site",icon:<Ico sz={17} c="currentColor"><path d="M3 21h18"/><path d="M5 21v-7h14v7"/><path d="M9 14l3-11 3 11"/><path d="M10.4 9h3.2"/></Ico>},
  {id:"tools",label:"Engineering Tools",icon:<Ico sz={17} c="currentColor"><path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4L15 12l-3-3z"/></Ico>},
  {id:"fore",label:"Forecasts",icon:<Ico sz={17} c="currentColor"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></Ico>},
];

// The menu, grouped. Every page in NAV_ITEMS belongs to one group.
const NAV_GROUPS = [["Explore",["start","ask","dash","countries","map","lib","compare","links"]],["Opportunities",["rounds","leads","flares","news","alerts"]],["Tools",["site","fore","ofs","tools","reports"]],["My data",["private"]],["About",["notes","sources"]]];

// ── PAGE META
const PAGE_META = {
  dash:{title:"Dashboard",crumb:"Overview \u00B7 All Africa"},
  map:{title:"Basin Map",crumb:"Basins \u00B7 All Africa"},
  lib:{title:"Data Library",crumb:"Reference data \u00B7 All Africa"},
  countries:{title:"Countries",crumb:"All 54 nations: history, economy, farming, mining, trade, people, oil and gas"},
  compare:{title:"Compare",crumb:"Two to four basins side by side"},
  site:{title:"Walk a Site",crumb:"Run a separator, take a valve apart, and replay a real upset"},
  links:{title:"Connections",crumb:"Companies, basins, projects and contracts, and how they are joined"},
  rounds:{title:"Licensing Rounds",crumb:"Bid deadlines \u00B7 All Africa"},
  news:{title:"What Changed",crumb:"News, deadlines and data updates \u00B7 All Africa"},
  alerts:{title:"Alerts",crumb:"Deadlines and changes for the places you follow"},
  notes:{title:"Field Notes",crumb:"Curated E&P news \u00B7 All Africa"},
  ofs:{title:"OFS Metrics",crumb:"Wells and project costs \u00B7 All Africa"},
  leads:{title:"Service Leads",crumb:"Upcoming work, contracts awarded and what may still be open"},
  flares:{title:"Flaring to Power",crumb:"Gas burned on land, and the power lines and towns nearby"},
  reports:{title:"Reports",crumb:"Country and basin reports to save as PDF"},
  private:{title:"Private Data",crumb:"Your own well data, kept private"},
  sources:{title:"Data & Sources",crumb:"Provenance and limits \u00B7 every dataset in GeoIndex"},
  fore:{title:"Forecasts",crumb:"Monte Carlo volumetrics"},
  ask:{title:"Specialists",crumb:"Ask by subject, or rank basins for a new venture"},
  tools:{title:"Engineering Tools",crumb:"First-pass sizes and sketches, for an engineer to check"},
  start:{title:"Start Here",crumb:"The quickest way in, by what you do"},
  lab:{title:"Lab",crumb:"Work in progress"}
};

// ── SIDEBAR
const PIN="geoindex.menu";
function Sidebar({active,onNav}) {
  const [pin,setPin]=useState(()=>{try{return localStorage.getItem(PIN)==="open";}catch{return false;}});
  // Choosing a page folds the menu away, even with the pointer still over it, so it does not cover what was opened.
  const [shut,setShut]=useState(false);
  const flip=()=>{const v=!pin;setPin(v);try{localStorage.setItem(PIN,v?"open":"");}catch{/* storage off: the choice lasts until the page is closed */}};
  return (
    <div className={"g-rail"+(pin?" pin":"")+(shut?" shut":"")} onMouseLeave={()=>setShut(false)}>
    <nav className="g-sidebar" aria-label="Main" style={S.sidebar} onKeyDown={()=>setShut(false)}>
      <div style={S.brand}>
        <div style={S.brandIcon}>
          <Ico sz={18} c="#34d399"><polygon points="12 2 2 7 12 12 22 7"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></Ico>
        </div>
        <div className="g-word"><div style={S.brandName}>GeoIndex</div><div style={S.brandTag}>All Africa</div></div>
      </div>
      {NAV_GROUPS.map((g,i)=><div key={g[0]} style={i?{borderTop:"1px solid #1c2023",marginTop:6,paddingTop:2}:undefined}><div className="g-word g-label" style={S.navGroup}>{g[0]}</div>{g[1].map(id=>NAV_ITEMS.find(n=>n.id===id)).map(n=>(
        <button key={n.id} className="g-navi" aria-current={active===n.id?"page":undefined} onClick={e=>{onNav(n.id);if(!pin&&e.detail){setShut(true);e.currentTarget.blur();}}} style={{...S.navItem,...(active===n.id?S.navItemActive:{})}}>
          <span style={{color:active===n.id?"#34d399":"inherit",display:"flex",flexShrink:0}}>{n.icon}</span>
          <span className="g-word">{n.label}</span>
        </button>
      ))}</div>)}
      <div style={{flex:1}}/>
      <button className="g-navi g-pin" aria-pressed={pin} onClick={flip} style={{...S.navItem,margin:"8px 0 12px"}}>
        <span style={{display:"flex",flexShrink:0}}><Ico sz={17} c="currentColor"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>{pin?<path d="M16 9l-3 3 3 3"/>:<path d="M13 9l3 3-3 3"/>}</Ico></span>
        <span className="g-word">{pin?"Fold the menu away":"Keep the menu open"}</span>
      </button>
    </nav>
    </div>
  );
}

// ── KPI ROW
function KPIs({data}) {
  // Only like-for-like USGS undiscovered volumes are added up. In-place and screening ranges are left out.
  const usgs = data.filter(b=>b.est==="undiscovered");
  const oil = usgs.reduce((a,b)=>a+(b.estimated_oil_mmbo.p50||0),0);
  const gas = Math.round(usgs.reduce((a,b)=>a+(b.estimated_gas_tcf.p50||0),0));
  const lands = new Set(data.flatMap(b=>[b.country].concat(b.also||[]))).size;
  const items = [
    {label:"Basins Indexed",val:data.length,unit:"",color:"#34d399"},
    {label:"Undiscovered Oil",val:oil.toLocaleString(),unit:"MMBO",color:"#fbbf24",note:`USGS F50, ${usgs.length} basins`},
    {label:"Undiscovered Gas",val:gas.toLocaleString(),unit:"Tcf",color:"#60a5fa",note:`USGS F50, ${usgs.length} basins`},
    {label:"Countries",val:lands,unit:"",color:"#a78bfa"},
  ];
  return (
    <div className="g-kpis" style={S.kpiGrid}>
      {items.map((k,i)=>(
        <div key={i} style={S.kpiCard}>
          <div style={S.kpiTop}>
            <span style={S.kpiLabel}>{k.label}</span>
            <div style={{...S.kpiDot,background:k.color,boxShadow:`0 0 10px ${k.color}80`}}/>
          </div>
          <div style={S.kpiBottom}>
            <span className="g-num" style={S.kpiVal}>{k.val}</span>
            {k.unit&&<span style={S.kpiUnit}>{k.unit}</span>}
          </div>
          {k.note&&<div style={{fontSize:10,color:"#9aa3aa",marginTop:4}}>{k.note}</div>}
        </div>
      ))}
    </div>
  );
}

// ── DETAIL DRAWER
const VIEW_MODES = [
  {id:"detail",label:"Detail",color:"#e4e8ea",icon:"M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"},
  {id:"contour",label:"Contour",color:"#34d399",icon:"M3 12c3-6 6 6 9 0s6 6 9 0M3 6c3-4 6 4 9 0s6 4 9 0M3 18c3-4 6 4 9 0s6 4 9 0"},
  {id:"welllog",label:"Well Log",color:"#60a5fa",icon:"M22 12h-4l-3 9L9 3l-3 9H2"},
  {id:"block3d",label:"3D Block",color:"#a78bfa",icon:"M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"},
];

function Drawer({basin:b,onClose,sig,wl,onRounds,onCompare}) {
  const [viewMode,setViewMode]=useState("detail");
  const mobile=useIsMobile();
  const [vw,setVw]=useState(window.innerWidth);
  const open=!!b;
  useEffect(()=>{setViewMode("detail");},[b?.id]);
  // The canvases size themselves once, so remount them when the width changes (phone rotation).
  useEffect(()=>{
    let t;
    const on=()=>{clearTimeout(t);t=setTimeout(()=>setVw(window.innerWidth),200);};
    window.addEventListener("resize",on);
    return ()=>{clearTimeout(t);window.removeEventListener("resize",on);};
  },[]);
  useEffect(()=>{
    if(!open) return undefined;
    const esc=e=>{if(e.key==="Escape")onClose();};
    window.addEventListener("keydown",esc);
    return ()=>window.removeEventListener("keydown",esc);
  },[open]);
  // The drawer covers the whole screen on phones: stop the page behind it from scrolling.
  useEffect(()=>{
    if(!open||!mobile) return undefined;
    document.body.style.overflow="hidden";
    return ()=>{document.body.style.overflow="";};
  },[open,mobile]);
  if(!b) return null;
  const c=STATUS_CLR[b.status];
  const isViz=viewMode!=="detail";
  const rounds=sortedRounds().filter(r=>r.basins.includes(b.id)&&r.status!=="past");
  const Bar=({label,p90,p50,p10,unit,accent})=>{if(p50===null)return <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"#9aa3aa",marginBottom:12}}><span>{label}</span><span>No published estimate</span></div>;const one=p90===null||p10===null,mx=one?p50*1.15:(p10*1.15)||1;return(
    <div style={{marginBottom:18}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
        <span style={{fontSize:11,color:"#9aa3aa"}}>{label}</span>
        <span style={{fontSize:13,fontWeight:700,color:accent}}>{p50.toLocaleString()} {unit}</span>
      </div>
      <div style={{position:"relative",height:6,background:"#24282c",borderRadius:3,overflow:"hidden"}}>
        {!one&&<div style={{position:"absolute",left:0,top:0,height:"100%",width:`${(p10/mx)*100}%`,background:`${accent}12`,borderRadius:3}}/>}
        <div style={{position:"absolute",left:0,top:0,height:"100%",width:`${(p50/mx)*100}%`,background:`${accent}35`,borderRadius:3}}/>
        {!one&&<div style={{position:"absolute",left:0,top:0,height:"100%",width:`${(p90/mx)*100}%`,background:accent,borderRadius:3,opacity:.65}}/>}
      </div>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:"#9aa3aa",marginTop:4}}>
        {one?<span>Single published figure, no range</span>:<><span>{cases(b)[0]}: {p90.toLocaleString()}</span><span>{cases(b)[2]}: {p10.toLocaleString()}</span></>}
      </div>
    </div>
  )};
  return(
    <div className="g-drawer" role="dialog" aria-label={b.name} style={{...S.drawer,width:isViz?560:420}}>
      <div className="g-drawer-inner" style={S.drawerInner}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16}}>
          <div>
            <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:6}}>
              <span style={{...S.pill,color:c,background:`${c}15`,border:`1px solid ${c}28`}}>{b.status}</span>
              <span style={{fontSize:11,color:"#9aa3aa"}}>{flag(b.country)} {[b.country].concat(b.also||[]).map((c,i)=><span key={c}>{i?", ":""}<a href={countryPath(c)} style={{color:"#60a5fa"}}>{c}</a></span>)}</span>
            </div>
            <h2 style={{margin:0,fontSize:22,fontWeight:700,color:"#f4f6f7"}}><Star on={wl.has(b.name)} onClick={()=>wl.toggle(b.name)} size={20}/> {b.name}</h2>
            <div style={{fontSize:12,color:"#9aa3aa",marginTop:3}}>{b.type} Basin</div>
          </div>
          <button className="g-close" aria-label="Close" onClick={onClose} style={S.xBtn}><Ico sz={15} c="#7d868d"><path d="M18 6L6 18M6 6l12 12"/></Ico></button>
        </div>
        <div style={{display:"flex",gap:8,marginBottom:14}}>
          <a href={"/site/basin-"+b.id} style={S.act}>Walk a site</a>
          <a href={briefPath(b.id)} target="_blank" rel="noopener" style={{...S.act,background:"#34d399",borderColor:"#34d399",color:"#06281d"}}>Brief (PDF)</a>
          <CopyLink path={basinPath(b.id)} style={S.act}/>
          <button onClick={()=>onCompare(b.id)} style={S.act}>Compare</button>
        </div>
        <div style={{display:"flex",gap:4,marginBottom:16,padding:3,background:"#0b0c0e",borderRadius:8,border:"1px solid #24282c"}}>
          {VIEW_MODES.map(m=>{const on=viewMode===m.id;return(
            <button key={m.id} onClick={()=>setViewMode(m.id)} style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",gap:5,padding:"7px 6px",borderRadius:6,border:"none",cursor:"pointer",fontSize:10,fontWeight:600,fontFamily:"inherit",background:on?"#24282c":"transparent",color:on?"#e4e8ea":"#9aa3aa",transition:"all .15s"}}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={on?m.color:"#9aa3aa"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={m.icon}/></svg>
              {m.label}
            </button>
          );})}
        </div>
        <ErrorBoundary>
        <Suspense fallback={<Loading/>}>
        {viewMode==="contour"?(
          <div key={vw} className="g-viz" style={{height:"calc(100vh - 200px)"}}><BasinContourMap basin={b}/></div>
        ):viewMode==="welllog"?(
          <div key={vw} className="g-viz" style={{height:"calc(100vh - 200px)"}}><WellLogViewer basin={b}/></div>
        ):viewMode==="block3d"?(
          <div key={vw} className="g-viz" style={{height:"calc(100vh - 200px)"}}><BasinViewer3D basin={b}/></div>
        ):(<>
        <BasinDial basin={b}/>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:1,marginBottom:20,background:"#24282c",border:"1px solid #24282c",borderRadius:12,overflow:"hidden"}}>
          {[{l:"Area",v:`${b.area_km2.toLocaleString()} km\u00B2`},{l:"Depth",v:`${b.depth_m[0]}\u2013${b.depth_m[1]}m`},{l:"Wells",v:b.wells_drilled ?? "\u2014"},{l:"Discovery",v:b.discovery_year||"\u2014"}].map(s=>(
            <div key={s.l} style={S.statBox}><div className="g-label" style={{fontSize:11,color:"#9aa3aa"}}>{s.l}</div><div className="g-num" style={{fontSize:15,color:"#f4f6f7",marginTop:3}}>{s.v}</div></div>
          ))}
        </div>
        {b.status==="Production"&&PRODUCTION[b.id]&&<div style={{...S.section,marginBottom:18}}>
          <div style={{...S.secTitle,marginBottom:6}}>Producing now: {PRODUCTION[b.id].kind.toLowerCase()}</div>
          <p style={{margin:0,fontSize:13,color:"#c8ced2",lineHeight:1.55}}>{PRODUCTION[b.id].text}</p>
          <div style={{fontSize:11,color:"#9aa3aa",marginTop:6}}>As of {PRODUCTION[b.id].asOf}. Source: <a href={PRODUCTION[b.id].url} target="_blank" rel="noopener noreferrer" style={{color:"#60a5fa"}}>{PRODUCTION[b.id].source}</a></div>
        </div>}
        <div style={{...S.section,marginBottom:18}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8,gap:8}}><span style={{...S.secTitle,marginBottom:0}}>Resource Range</span><span style={{...S.pill,color:estOf(b).color,border:`1px solid ${estOf(b).color}40`}}>{estOf(b).label}</span></div>
          <div style={{fontSize:11,color:"#9aa3aa",lineHeight:1.5,marginBottom:14}}>{estOf(b).text}</div>
          <Bar label="Oil" p90={b.estimated_oil_mmbo.p90} p50={b.estimated_oil_mmbo.p50} p10={b.estimated_oil_mmbo.p10} unit="MMBO" accent="#fbbf24"/>
          <Bar label={b.est==="in_place"?"Gas in place":"Gas"} p90={b.estimated_gas_tcf.p90} p50={b.estimated_gas_tcf.p50} p10={b.estimated_gas_tcf.p10} unit="Tcf" accent="#60a5fa"/>
          <Published id={b.id}/>
        </div>
        {rounds.length>0&&<div style={{...S.section,marginBottom:18,paddingBottom:6}}><div style={{...S.secTitle,marginBottom:4}}>Licensing in this region</div><RoundList rounds={rounds} onOpen={onRounds}/></div>}
        <SignalPanel basin={b} data={sig}/>
        <DevReadiness basin={b}/>
        <div style={{marginBottom:14}}>
          <div style={S.secTitle}>Key Formations</div>
          <div style={{display:"flex",flexWrap:"wrap",gap:5}}>{b.formations.map(f=><span key={f} style={S.tag}>{f}</span>)}</div>
        </div>
        <div style={{marginBottom:14}}>
          <div style={S.secTitle}>Play Types</div>
          <div style={{display:"flex",flexWrap:"wrap",gap:5}}>{b.plays.map(p=><span key={p} style={{...S.tag,color:c,background:`${c}10`,border:`1px solid ${c}20`}}>{p}</span>)}</div>
        </div>
        <div style={{marginBottom:14}}>
          <div style={S.secTitle}>Analyst Notes</div>
          <p style={{margin:0,fontSize:13,color:"#9aa3aa",lineHeight:1.7}}>{b.notes}</p>
        </div>
        <div style={{fontSize:10,color:"#9aa3aa",borderTop:"1px solid #24282c",paddingTop:12}}>Source: {b.source_url?<a href={b.source_url} target="_blank" rel="noopener noreferrer" style={{color:"#60a5fa"}}>{b.source}</a>:b.source}</div>
        </>)}
        </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}

// ── MAIN
export default function App() {
  const BASINS=useBasins();
  const COUNTRIES=useMemo(()=>["All"].concat([...new Set(BASINS.flatMap(b=>[b.country].concat(b.also||[])))].sort((a,b)=>a.localeCompare(b))),[BASINS]);
  // Page, filters and open basin start from the address bar and are written back to it (see route.js).
  const [first]=useState(()=>readUrl(window.location));
  const known=(list,v)=>list.includes(v)?v:"All";
  const [page,setPage]=useState(first.page);
  const [q,setQ]=useState(first.q);
  const [ctry,setCtry]=useState(()=>known(COUNTRIES,first.country));
  const [stat,setStat]=useState(()=>known(STATUSES,first.status));
  const [selId,setSelId]=useState(first.basin);
  const sel=useMemo(()=>BASINS.find(b=>b.id===selId)||null,[BASINS,selId]);
  const setSel=b=>setSelId(b?b.id:null);
  const [city,setCity]=useState(first.city||null);
  const [land,setLand]=useState(first.land||null);
  // The guided tour drives the ordinary pages. While it is on, the address holds the tour step and not the page.
  const [tour,setTour]=useState(first.tour||null);
  const [item,setItem]=useState(first.item||null);
  const [spot,setSpot]=useState(first.site||null);
  const [set,setSet]=useState(()=>readSet(first.set,BASINS));
  const last=useRef(null);
  useEffect(()=>{
    const url=toUrl({tour,item,site:spot,page,basin:sel&&sel.id,city,land,set:set.join(","),q,country:ctry,status:stat});
    const place=tour?tourPath(tour):page+"|"+(item||"")+(spot||"")+"|"+(sel?sel.id:"")+"|"+(land||"");
    // A new page or basin gets its own Back step. Typing in the search box does not.
    if(url!==window.location.pathname+window.location.search) window.history[last.current===null||last.current===place?"replaceState":"pushState"](null,"",url);
    last.current=place;
    document.title=sel?sel.name+" - GeoIndex":page==="dash"?"GeoIndex: Africa Basin Explorer":(land&&fromSlug(land,BASINS)?fromSlug(land,BASINS)+" oil and gas":PAGE_META[page].title)+" - GeoIndex";
  },[tour,item,spot,page,sel,city,land,set,q,ctry,stat]);
  useEffect(()=>{
    const back=()=>{
      const u=readUrl(window.location);setTour(u.tour||null);if(u.tour)return;setItem(u.item||null);setSpot(u.site||null);
      setPage(u.page);setSelId(u.basin);setCity(u.city||null);setLand(u.land||null);if(u.page==="compare")setSet(readSet(u.set,BASINS));
      if(FILTERED.includes(u.page)){setQ(u.q);setCtry(known(COUNTRIES,u.country));setStat(known(STATUSES,u.status));}
    };
    window.addEventListener("popstate",back);
    return ()=>window.removeEventListener("popstate",back);
  },[COUNTRIES]);
  const sig=useFieldSignals();
  const mobile=useIsMobile();
  const go=(id)=>{setPage(id);setSel(null);setCity(null);setLand(null);setItem(null);setSpot(null);window.scrollTo(0,0);};
  const show=v=>{setPage(v.page);setSelId(v.basin||null);setLand(v.land||null);setCity(null);setQ("");setCtry("All");setStat("All");window.scrollTo(0,0);};
  const guest=tour?fromSlug(tour.land,BASINS)||undefined:undefined;
  const wl=useWatchlist();
  const [onlyWatch,setOnlyWatch]=useState(false);

  const filtered=useMemo(()=>{
    let r=BASINS;
    if(q){const lq=q.toLowerCase();r=r.filter(b=>b.name.toLowerCase().includes(lq)||[b.country].concat(b.also||[]).some(c=>c.toLowerCase().includes(lq))||b.formations.some(f=>f.toLowerCase().includes(lq))||b.plays.some(p=>p.toLowerCase().includes(lq))||b.notes.toLowerCase().includes(lq));}
    if(ctry!=="All")r=r.filter(b=>inCountry(b,ctry));
    if(stat!=="All")r=r.filter(b=>b.status===stat);
    if(onlyWatch)r=r.filter(b=>wl.names.indexOf(b.name)>=0);
    return r;
  },[BASINS,q,ctry,stat,onlyWatch,wl.names]);

  return(
    <div className={"g-root"+(tour?" g-touring":"")} style={S.root}>
      <style>{`
        *{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:#0b0c0e}::-webkit-scrollbar-thumb{background:#24282c;border-radius:4px}
        @keyframes slideIn{from{opacity:0;transform:translateX(24px)}to{opacity:1;transform:translateX(0)}}
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
      `}</style>
      <Sidebar active={page} onNav={go}/>
      <main className={"g-main"+(page==="map"&&!mobile?" full":"")} style={S.main}>
        <ErrorBoundary>
        {/* Top bar */}
        <header className="g-header" style={S.header}>
          <div style={S.headerLeft}>
            <div className="g-label g-hide" style={{fontSize:11,color:"#9aa3aa",marginBottom:3}}>{(NAV_GROUPS.find(g=>g[1].includes(page))||["Work in progress"])[0]}{page==="countries"&&land?" \u203A Countries":""}</div>
            <h1 style={S.pageTitle}>{(page==="countries"&&land&&fromSlug(land,BASINS))||(PAGE_META[page]||PAGE_META.dash).title}</h1>
            <span className="g-crumb" style={S.breadcrumb}>{(PAGE_META[page]||PAGE_META.dash).crumb}</span>
          </div>
          {FILTERED.includes(page)&&<div className="g-filters" style={S.headerRight}>
            <div className="g-search" style={S.searchWrap}>
              <Ico sz={14} c="#6b747b"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></Ico>
              <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search basins, countries..." style={S.searchIn}/>
            </div>
            <select value={ctry} onChange={e=>setCtry(e.target.value)} style={S.sel}>{COUNTRIES.map(c=><option key={c} value={c} style={{background:"#121416"}}>{c==="All"?"All Countries":c}</option>)}</select>
            <button onClick={()=>setOnlyWatch(!onlyWatch)} style={{...S.sel,minWidth:0,color:onlyWatch?"#fbbf24":"#9aa3aa",borderColor:onlyWatch?"#fbbf2450":"#2d3237"}}>{"\u2605"} Watchlist{wl.names.length>0?" ("+wl.names.length+")":""}</button>
            <select value={stat} onChange={e=>setStat(e.target.value)} style={S.sel}>{STATUSES.map(s=><option key={s} value={s} style={{background:"#121416"}}>{s==="All"?"All Status":s}</option>)}</select>
          </div>}
        </header>
        {/* Content */}
        {!FILTERED.includes(page)?(
        <div className="g-body" style={S.body}><Suspense fallback={<Loading/>}>{page==="site"?<Site id={spot} onSite={x=>{setSpot(x);window.scrollTo(0,0);}}/>:page==="links"?<Connections item={item} onItem={x=>{setItem(x);window.scrollTo(0,0);}}/>:page==="countries"?<Countries basins={BASINS} land={land} onLand={x=>{setLand(x);window.scrollTo(0,0);}} onBasin={id=>setSel(BASINS.find(b=>b.id===id))} onNav={go} sig={sig}/>:page==="ask"?<Ask basins={BASINS} onNav={go} name={id=>PAGE_META[id].title} onBasin={id=>setSel(BASINS.find(b=>b.id===id))}/>:page==="start"?<Start basins={BASINS} onTour={l=>setTour({land:l,step:1})} onNav={go} name={id=>PAGE_META[id].title}/>:page==="tools"?<Tools/>:page==="lab"?<Lab basins={BASINS}/>:page==="rounds"?<Rounds basins={BASINS} onBasin={setSel}/>:page==="news"?<Changes onBasin={id=>setSel(BASINS.find(b=>b.id===id))} onRounds={()=>go("rounds")}/>:page==="notes"?<FieldNotes/>:page==="ofs"?<OFSMetrics key={guest||"all"} country={guest}/>:page==="leads"?<Leads key={guest||"all"} country={guest} onBasin={id=>setSel(BASINS.find(b=>b.id===id))}/>:page==="flares"?<Flares key={guest||"all"} country={guest}/>:page==="alerts"?<Alerts basins={BASINS} watched={wl.names}/>:page==="compare"?<Compare basins={BASINS} ids={set} onIds={setSet} onBasin={setSel}/>:page==="private"?<PrivateData/>:page==="reports"?<Reports key={guest||"all"} country={guest} basins={BASINS}/>:page==="fore"?<Forecasts basins={BASINS}/>:<DataSources/>}</Suspense></div>
        ):(
        <div className="g-body" style={S.body}>
          {page==="dash"&&<KPIs data={filtered}/>}
          {page==="dash"&&<Dashboard data={filtered} all={BASINS} sig={sig} wl={wl} onSel={setSel} onRounds={()=>go("rounds")}/>}
          {page==="map"&&<Suspense fallback={<Loading/>}><MapPanel data={filtered} all={BASINS} city={city} onCity={setCity} sel={sel} onSel={setSel} mobile={mobile} full={!mobile} height={mobile?"max(300px, calc(100dvh - 318px))":"100vh"}/></Suspense>}
          {page==="lib"&&<Library data={filtered} sel={sel} onSel={setSel} sig={sig} wl={wl} mobile={mobile}/>}
        </div>
        )}
        </ErrorBoundary>
      </main>
      {tour&&<Suspense fallback={null}><Tour basins={BASINS} tour={tour} onStep={setTour} onShow={show}/></Suspense>}
      <MobileNav items={NAV_ITEMS} groups={NAV_GROUPS} active={page} onNav={go}/>
      <Drawer basin={sel} onClose={()=>setSel(null)} sig={sig} wl={wl} onRounds={()=>go("rounds")} onCompare={id=>{setSet(s=>s.includes(id)?s:s.concat(id).slice(-4));go("compare");}}/>
    </div>
  );
}

// ── STYLES
const S={
  root:{display:"flex",width:"100%",minHeight:"100vh",color:"#c8ced2",fontFamily:"'Inter',sans-serif",fontSize:13},

  // sidebar
  sidebar:{background:"#0b0c0e",borderRight:"1px solid #24282c",display:"flex",flexDirection:"column",flexShrink:0},
  brand:{display:"flex",alignItems:"center",gap:10,padding:"16px 13px 14px"},
  brandIcon:{width:38,height:38,flexShrink:0,borderRadius:10,background:"linear-gradient(135deg,#064e3b 0%,#0d9488 100%)",display:"flex",alignItems:"center",justifyContent:"center"},
  brandName:{fontSize:17,fontWeight:800,color:"#f4f6f7",letterSpacing:"-.02em"},
  brandTag:{fontSize:11,color:"#9aa3aa",marginTop:1},
  navGroup:{fontSize:11,color:"#9aa3aa",padding:"6px 23px 4px"},
  navItem:{display:"flex",alignItems:"center",gap:14,width:"100%",padding:"7px 21px",borderTop:"none",borderRight:"none",borderBottom:"none",background:"transparent",cursor:"pointer",fontSize:13,fontFamily:"inherit",fontWeight:500,color:"#9aa3aa",borderLeftWidth:3,borderLeftStyle:"solid",borderLeftColor:"transparent",transition:"all .15s"},
  navItemActive:{background:"#171a1d",borderLeftColor:"#34d399",color:"#e4e8ea"},

  // header
  header:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"16px 28px",borderBottom:"1px solid #1c2023",background:"rgba(8,9,10,.86)",flexWrap:"wrap",gap:12},
  headerLeft:{},
  pageTitle:{fontSize:20,fontWeight:700,color:"#f4f6f7",letterSpacing:"-.01em"},
  breadcrumb:{fontSize:11,color:"#9aa3aa",marginTop:2,display:"block"},
  headerRight:{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"},
  searchWrap:{display:"flex",alignItems:"center",gap:7,background:"#171a1d",border:"1px solid #2d3237",borderRadius:8,padding:"7px 12px",minWidth:240},
  searchIn:{background:"transparent",border:"none",outline:"none",color:"#e4e8ea",fontSize:12,fontFamily:"inherit",width:"100%"},
  sel:{background:"#171a1d",border:"1px solid #2d3237",color:"#9aa3aa",padding:"7px 12px",borderRadius:8,fontSize:12,fontFamily:"inherit",cursor:"pointer",outline:"none",appearance:"none",WebkitAppearance:"none",minWidth:110},

  // main
  main:{flex:1,display:"flex",flexDirection:"column",minWidth:0},
  body:{flex:1,padding:24,overflowY:"auto"},

  // kpis
  kpiGrid:{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:1,marginBottom:18,background:"#24282c",border:"1px solid #24282c",borderRadius:14,overflow:"hidden"},
  kpiCard:{background:"#0f1113",padding:"16px 20px"},
  kpiTop:{display:"flex",justifyContent:"space-between",alignItems:"center"},
  kpiLabel:{fontSize:12,color:"#9aa3aa",fontWeight:500},
  kpiDot:{width:7,height:7,borderRadius:"50%"},
  kpiBottom:{marginTop:8,display:"flex",alignItems:"baseline",gap:6},
  kpiVal:{fontSize:26,fontWeight:500,letterSpacing:"-.03em",color:"#f4f6f7"},
  kpiUnit:{fontSize:11,color:"#9aa3aa",fontWeight:500},

  // cards
  card:{background:"#0f1113",border:"1px solid #24282c",borderRadius:14,overflow:"hidden"},
  cardHead:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"13px 18px",borderBottom:"1px solid #24282c"},
  cardLabel:{fontSize:14,fontWeight:600,color:"#e4e8ea"},
  cardBadge:{fontSize:10,fontWeight:600,color:"#34d399",background:"#34d39912",padding:"3px 9px",borderRadius:6,border:"1px solid #34d39920"},

  // legend
  legendRow:{display:"flex",gap:14,padding:"10px 18px",borderTop:"1px solid #24282c"},

  // grid
  grid2:{display:"grid",gridTemplateColumns:"420px 1fr",gap:18,alignItems:"start"},

  // table
  th:{textAlign:"left",padding:"10px 14px",color:"#9aa3aa",borderBottom:"1px solid #24282c",background:"#0b0c0e",position:"sticky",top:0,zIndex:2},
  td:{padding:"11px 14px",color:"#9aa3aa",whiteSpace:"nowrap"},
  pill:{fontSize:10,fontWeight:600,padding:"3px 9px",borderRadius:6,display:"inline-block"},

  // drawer
  drawer:{position:"fixed",top:0,right:0,bottom:0,width:420,background:"#0f1113",borderLeft:"1px solid #24282c",zIndex:2000,overflowY:"auto",animation:"slideIn .22s ease-out",boxShadow:"-12px 0 40px rgba(0,0,0,.5)"},
  drawerInner:{padding:26},
  act:{flex:1,display:"flex",alignItems:"center",justifyContent:"center",minHeight:38,padding:"0 12px",borderRadius:8,border:"1px solid #2d3237",background:"#171a1d",color:"#c8ced2",fontSize:12,fontWeight:600,fontFamily:"inherit",textDecoration:"none",cursor:"pointer"},
  xBtn:{background:"#171a1d",border:"1px solid #2d3237",borderRadius:8,width:32,height:32,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"},

  // detail
  statBox:{background:"#0f1113",padding:"10px 14px"},
  section:{background:"#0b0c0e",borderRadius:10,padding:16,border:"1px solid #24282c"},
  secTitle:{fontFamily:"var(--mono)",fontSize:12,fontWeight:500,color:"#9aa3aa",marginBottom:12},
  tag:{fontSize:11,padding:"4px 10px",borderRadius:6,background:"#171a1d",color:"#9aa3aa",border:"1px solid #2d323730",fontWeight:500},
};
