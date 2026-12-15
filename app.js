/* =========================================================
   EcoCampus Frontend
   ---------------------------------------------------------
   FUTURE IoT INTEGRATION:
   1. Keep the `bins` structure: { id, name, location, level, lastUpdated, sensorOnline }
   2. Call updateBins([{id: 1, level: 72}, ...]) whenever your
      backend receives fresh ESP32/IoT readings.
   3. Replace the demo interval at the bottom with your REST,
      WebSocket, MQTT bridge or Firebase listener.
   ========================================================= */

const bins = [
  {id:1, name:"BIN-B1-F1", location:"Block 1 - Floor 1", level:38, lastUpdated:"2 min ago", sensorOnline:true},
  {id:2, name:"BIN-B1-F2", location:"Block 1 - Floor 2", level:62, lastUpdated:"3 min ago", sensorOnline:true},
  {id:3, name:"BIN-B1-F3", location:"Block 1 - Floor 3", level:91, lastUpdated:"1 min ago", sensorOnline:true},
  {id:4, name:"BIN-B1-F4", location:"Block 1 - Floor 4", level:47, lastUpdated:"2 min ago", sensorOnline:true},
  {id:5, name:"BIN-B1-F5", location:"Block 1 - Floor 5", level:35, lastUpdated:"4 min ago", sensorOnline:true},
  {id:6, name:"BIN-B2-F1", location:"Block 2 - Floor 1", level:58, lastUpdated:"2 min ago", sensorOnline:true},
  {id:7, name:"BIN-B2-F2", location:"Block 2 - Floor 2", level:74, lastUpdated:"1 min ago", sensorOnline:true},
  {id:8, name:"BIN-B2-F3", location:"Block 2 - Floor 3", level:41, lastUpdated:"3 min ago", sensorOnline:true},
  {id:9, name:"BIN-B2-F4", location:"Block 2 - Floor 4", level:96, lastUpdated:"1 min ago", sensorOnline:true},
  {id:10,name:"BIN-B2-F5",location:"Block 2 - Floor 5",level:29,lastUpdated:"5 min ago",sensorOnline:true}
];

const $ = id => document.getElementById(id);

function getStatus(level){
  if(level >= 85) return {key:"full", label:"ACTION NEEDED", text:"Clear immediately"};
  if(level >= 70) return {key:"warning", label:"NEARLY FULL", text:"Collection soon"};
  return {key:"normal", label:"NORMAL", text:"Operating normally"};
}

/* Full bins always float to the top, then nearly-full, then normal.
   Within each group, the fullest bin comes first. This is the single
   sort function used everywhere so ordering stays consistent. */
const STATUS_RANK = {full:2, warning:1, normal:0};
function sortByPriority(list){
  return [...list].sort((a,b)=>{
    const rankDiff = STATUS_RANK[getStatus(b.level).key] - STATUS_RANK[getStatus(a.level).key];
    return rankDiff !== 0 ? rankDiff : b.level - a.level;
  });
}

function renderDashboard(){
  const ordered = sortByPriority(bins);
  $("dashboardBins").innerHTML = ordered.slice(0,6).map(binRow).join("");

  const alerts = ordered.filter(b=>getStatus(b.level).key !== "normal").slice(0,5);
  $("dashboardAlerts").innerHTML = alerts.length ? alerts.map(alertItem).join("") :
    `<div class="empty-state"><b>All clear 🎉</b>No bins currently need attention.</div>`;

  $("alertTotal").textContent = ordered.filter(b=>getStatus(b.level).key !== "normal").length;
  $("locationGrid").innerHTML = bins.map(b => `
    <div class="location-card">
      <strong>${escapeHtml(b.location)}</strong>
      <span>${b.name} • ${b.level}% full</span>
      <div class="location-meter"><i style="width:${b.level}%"></i></div>
    </div>`).join("");
}

function binRow(b){
  const s = getStatus(b.level);
  return `<div class="bin-row">
    <div class="bin-name"><div class="bin-symbol">♻</div><div><strong>${b.name}</strong><span>${escapeHtml(b.location)}</span></div></div>
    <div class="progress-wrap"><span><span>Filling level</span><b>${b.level}%</b></span><div class="progress"><i class="fill-${s.key}" style="width:${b.level}%"></i></div></div>
    <div class="level-number">${b.level}%</div>
    <div><span class="status ${s.key}">${s.label}</span></div>
  </div>`;
}

function alertItem(b){
  const s = getStatus(b.level);
  return `<div class="alert-item">
    <i class="alert-marker ${s.key}"></i>
    <div><strong>${b.name} • ${escapeHtml(b.location)}</strong><p>${s.text}. Sensor reading is ${b.level}%.</p></div>
    <span class="alert-level">${b.level}%</span>
  </div>`;
}

function renderTable(){
  const q = $("searchInput").value.trim().toLowerCase();
  const filter = $("filterSelect").value;
  const list = sortByPriority(bins.filter(b => {
    const matchText = !q || b.name.toLowerCase().includes(q) || b.location.toLowerCase().includes(q);
    const matchFilter = filter === "all" || getStatus(b.level).key === filter;
    return matchText && matchFilter;
  }));

  $("allBinsTable").innerHTML = list.length ? list.map(tableRow).join("") :
    `<tr><td colspan="7"><div class="empty-state"><b>No bins found</b>Try another search or filter.</div></td></tr>`;
}

function tableRow(b){
  const s = getStatus(b.level);
  return `<tr>
    <td><span class="table-bin">${b.name}</span></td>
    <td><span class="table-location">${escapeHtml(b.location)}</span></td>
    <td style="min-width:160px"><div class="progress-wrap"><span><span>Level</span><b>${b.level}%</b></span><div class="progress"><i class="fill-${s.key}" style="width:${b.level}%"></i></div></div></td>
    <td><span class="status ${s.key}">${s.label}</span></td>
    <td><span class="sensor-online"><i></i>${b.sensorOnline ? "Online" : "Offline"}</span></td>
    <td>${b.lastUpdated}</td>
    <td>${s.key !== "normal" ? `<button class="collect-btn" onclick="collectBin(${b.id})">Mark collected</button>` : "—"}</td>
  </tr>`;
}

function renderAlertsPage(){
  const counts = countStatuses();
  $("summaryFull").textContent = counts.full;
  $("summaryWarning").textContent = counts.warning;
  $("summaryNormal").textContent = counts.normal;

  const alerts = sortByPriority(bins.filter(b=>getStatus(b.level).key!=="normal"));
  $("alertsPageList").innerHTML = alerts.length ? alerts.map(pageAlert).join("") :
    `<div class="panel empty-state"><b>No active alerts</b>Every bin is within the normal range.</div>`;
}

function pageAlert(b){
  const s = getStatus(b.level);
  return `<article class="page-alert">
    <div class="big-marker ${s.key}"></div>
    <div class="page-alert-main"><h3>${b.name} • ${escapeHtml(b.location)}</h3><p>${s.text}. Current sensor reading: ${b.level}%. Last updated ${b.lastUpdated}.</p></div>
    <div class="page-alert-level">${b.level}%</div>
    <button class="collect-btn" onclick="collectBin(${b.id})">Mark collected</button>
  </article>`;
}

function countStatuses(){
  return bins.reduce((acc,b)=>{acc[getStatus(b.level).key]++;return acc},{normal:0,warning:0,full:0});
}

function updateStats(){
  const c = countStatuses();
  $("kpiTotal").textContent = bins.length;
  $("kpiNormal").textContent = c.normal;
  $("kpiWarning").textContent = c.warning;
  $("kpiFull").textContent = c.full;
  $("sideBinCount").textContent = bins.length;
  const active = c.warning+c.full;
  $("sideAlertCount").textContent = active;
  $("notificationBadge").textContent = active;
  $("notificationBadge").style.display = active ? "block" : "none";
  $("popoverCount").textContent = `${active} alert${active===1?"":"s"}`;
  $("networkStatus").textContent = "IoT Network Online";
}

function renderPopover(){
  const alerts = sortByPriority(bins.filter(b=>getStatus(b.level).key!=="normal"));
  $("popoverBody").innerHTML = alerts.length ? alerts.slice(0,5).map(b=>{
    const s=getStatus(b.level);
    return `<div class="popover-alert"><strong>${b.name} • ${s.label}</strong><span>${escapeHtml(b.location)} — ${b.level}% full</span></div>`;
  }).join("") : `<div class="empty-state"><b>No new alerts</b>Your campus is looking good.</div>`;
}

function render(){
  updateStats();
  renderDashboard();
  renderTable();
  renderAlertsPage();
  renderPopover();
  $("lastSync").textContent = "Updated just now";
}

function showPage(page){
  document.querySelectorAll(".page").forEach(p=>p.classList.remove("active-page"));
  $(page).classList.add("active-page");
  document.querySelectorAll(".nav-item").forEach(n=>n.classList.toggle("active", n.dataset.page===page));
  $("pageTitle").textContent = page==="dashboard" ? "Smart Waste Dashboard" :
    page==="bins" ? "All Campus Bins" :
    page==="alerts" ? "Alerts & Notifications" : "Sensor Network";
  window.scrollTo({top:0,behavior:"smooth"});
  $("sidebar").classList.remove("open");
}

function collectBin(id){
  const b=bins.find(x=>x.id===id);
  if(!b) return;
  b.level=0;
  b.lastUpdated="just now";
  render();
  showToast("Bin cleared", `${b.name} marked as collected.`);
}

function showToast(title,text){
  $("toastTitle").textContent=title;
  $("toastText").textContent=text;
  $("toast").classList.add("show");
  clearTimeout(window.__toast);
  window.__toast=setTimeout(()=>$("toast").classList.remove("show"),2600);
}

function updateBins(sensorData){
  sensorData.forEach(d=>{
    const b=bins.find(x=>x.id===Number(d.id));
    if(b && typeof d.level==="number"){
      const prevStatus = getStatus(b.level).key;
      b.level=Math.max(0,Math.min(100,Math.round(d.level)));
      b.lastUpdated="just now";
      if(typeof d.sensorOnline==="boolean") b.sensorOnline=d.sensorOnline;
      checkAndNotify(b, prevStatus);
    }
  });
  render();
}

/* =========================================================
   BROWSER / SYSTEM NOTIFICATIONS
   ---------------------------------------------------------
   Fires a real OS-level notification (Notification API) the
   moment a bin crosses INTO "full" or "nearly full", so staff
   get alerted even if the tab isn't in focus. This works fully
   offline in the demo simulator, and will keep working once
   real sensor data flows in through updateBins().
   ========================================================= */
let notificationsEnabled = false;

function initNotifications(){
  if(!("Notification" in window)) return;
  if(Notification.permission === "granted"){
    notificationsEnabled = true;
    setNotifyBtnState();
    return;
  }
  setNotifyBtnState();
}

function requestNotificationPermission(){
  if(!("Notification" in window)){
    showToast("Not supported","Your browser doesn't support notifications.");
    return;
  }
  Notification.requestPermission().then(perm=>{
    notificationsEnabled = perm === "granted";
    setNotifyBtnState();
    if(notificationsEnabled){
      showToast("Alerts enabled","You'll get a notification when a bin fills up.");
      new Notification("EcoCampus alerts enabled", {
        body: "You'll be notified the moment a bin needs collection.",
        icon: undefined
      });
    } else {
      showToast("Alerts blocked","Enable notifications in your browser settings to receive alerts.");
    }
  });
}

function setNotifyBtnState(){
  const btn = $("enableNotifyBtn");
  if(!btn) return;
  if(!("Notification" in window)){
    btn.textContent = "Alerts unsupported";
    btn.disabled = true;
  } else if(Notification.permission === "granted"){
    btn.textContent = "Alerts on ✓";
    btn.classList.add("enabled");
  } else if(Notification.permission === "denied"){
    btn.textContent = "Alerts blocked";
    btn.disabled = true;
  } else {
    btn.textContent = "Enable alerts";
  }
}

function checkAndNotify(bin, prevStatusKey){
  const status = getStatus(bin.level);
  const becameFull = status.key === "full" && prevStatusKey !== "full";
  const becameWarning = status.key === "warning" && prevStatusKey === "normal";
  if(!becameFull && !becameWarning) return;

  // Always surface it inside the app.
  showToast(
    becameFull ? "Bin full — action needed" : "Bin nearly full",
    `${bin.name} • ${bin.location} is at ${bin.level}%.`
  );

  // Also push a real OS notification if the user has allowed it.
  if(notificationsEnabled && "Notification" in window && Notification.permission === "granted"){
    const n = new Notification(
      becameFull ? `🗑️ ${bin.name} is full` : `⚠️ ${bin.name} is nearly full`,
      {
        body: `${bin.location} — currently ${bin.level}% full. ${status.text}.`,
        tag: `bin-${bin.id}`,
        renotify: true
      }
    );
    n.onclick = () => { window.focus(); n.close(); };
  }
}

/* ---------- Navigation ---------- */
document.querySelectorAll(".nav-item").forEach(btn=>btn.addEventListener("click",()=>showPage(btn.dataset.page)));
document.querySelectorAll("[data-page-jump]").forEach(btn=>btn.addEventListener("click",()=>showPage(btn.dataset.pageJump)));
$("mobileMenu").addEventListener("click",()=> $("sidebar").classList.toggle("open"));

$("searchInput").addEventListener("input",renderTable);
$("filterSelect").addEventListener("change",renderTable);

$("notificationBtn").addEventListener("click",e=>{
  e.stopPropagation();
  $("notificationPopover").classList.toggle("open");
  renderPopover();
});
document.addEventListener("click",e=>{
  if(!$("notificationPopover").contains(e.target) && e.target!==$("notificationBtn")) $("notificationPopover").classList.remove("open");
});

if($("enableNotifyBtn")) $("enableNotifyBtn").addEventListener("click", requestNotificationPermission);

$("clearAlertsBtn").addEventListener("click",()=>{
  bins.forEach(b=>{if(getStatus(b.level).key!=="normal") b.lastUpdated="reviewed just now";});
  render();
  showToast("Alerts reviewed","Active notifications have been reviewed.");
});

/* Escape HTML before inserting location text. */
function escapeHtml(value){
  return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[ch]));
}

/* ---------- Initial render ---------- */
initNotifications();
render();

/*
  DEMO SENSOR SIMULATOR
  ----------------------
  This makes the page look alive for your college demo.
  DELETE or comment out this interval when your real IoT backend is connected.
*/
const DEMO_MODE = true;
if(DEMO_MODE){
  setInterval(()=>{
    bins.forEach(b=>{
      const prevStatus = getStatus(b.level).key;
      const drift = Math.floor(Math.random()*5)-1;
      b.level = Math.max(5,Math.min(100,b.level+drift));
      b.lastUpdated="just now";
      checkAndNotify(b, prevStatus);
    });
    render();
  },12000);
}

/*
  REAL API EXAMPLE
  ----------------
  fetch("/api/bins")
    .then(r => r.json())
    .then(data => updateBins(data));

  EXPECTED JSON:
  [
    {"id":1,"level":72,"sensorOnline":true},
    {"id":2,"level":38,"sensorOnline":true}
  ]

  WEBSOCKET EXAMPLE:
  const socket = new WebSocket("wss://your-domain.com/ws/bins");
  socket.onmessage = event => updateBins(JSON.parse(event.data));
*/
