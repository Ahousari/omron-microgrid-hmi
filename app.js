const presets=[
{name:'Normal · grid connected',mode:'Grid connected',solar:240,wind:110,battery:-50,load:420,voltage:750,soc:72,temp:27,comm:'Online'},
{name:'Renewable surplus',mode:'Grid connected',solar:390,wind:190,battery:-120,load:380,voltage:752,soc:58,temp:29,comm:'Online'},
{name:'Planned islanding',mode:'Islanded',solar:180,wind:100,battery:140,load:420,voltage:746,soc:68,temp:30,comm:'Online'},
{name:'Unplanned grid outage',mode:'Islanded',solar:130,wind:70,battery:180,load:420,voltage:710,soc:48,temp:33,comm:'Degraded'},
{name:'High load / low battery',mode:'Grid connected',solar:90,wind:60,battery:70,load:620,voltage:738,soc:18,temp:34,comm:'Online'},
{name:'Battery over-temperature',mode:'Grid connected',solar:200,wind:120,battery:0,load:420,voltage:755,soc:65,temp:52,comm:'Online'},
{name:'Communication loss',mode:'Grid connected',solar:160,wind:80,battery:40,load:400,voltage:748,soc:61,temp:28,comm:'Offline'},
{name:'Solar row shading',mode:'Grid connected',solar:180,wind:110,battery:-20,load:420,voltage:749,soc:64,temp:29,comm:'Online',profile:'solar-shade'},
{name:'Wind turbine limited',mode:'Grid connected',solar:200,wind:85,battery:30,load:420,voltage:747,soc:58,temp:31,comm:'Online',profile:'wind-limited'}];
let custom=null;try{custom=JSON.parse(localStorage.getItem('microgrid-custom'))}catch(e){}let index=0,view='regional',ack=false,shutdown=false;
const $=id=>document.getElementById(id), esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const equipmentSelection = {}; 
const views={regional:['◉','Corporate level','South Carolina grid overview and example site status.'],grid:['◫','Grid level','Utility feeder, breaker and site power exchange.'],overview:['▤','Microgrid level','DC bus, local sources, site load and power balance.'],battery:['▣','BESS · Battery storage','See the racks, modules and individual battery cells.'],solar:['☼','Solar PV','Compare panel and row output across the array.'],wind:['⌁','Wind generation','Inspect individual turbine output and operating state.'],engineering:['⚙','Engineering','Simulated equipment states and measurements.']};
function data(){return {...(index===presets.length&&custom?custom:presets[index]), ...operatorValues}}
function alarms(d){let a=[];if(d.voltage<720||d.voltage>780)a.push(['danger','DC bus voltage outside demo range',`${d.voltage} V; illustrative range 720–780 V.`]);if(d.soc<20)a.push(['warn','Low battery charge',`${d.soc}% state of charge.`]);if(d.temp>=50)a.push(['danger','Battery temperature high',`${d.temp} °C; illustrative threshold 50 °C.`]);if(d.comm!=='Online')a.push([d.comm==='Offline'?'danger':'warn','Communication '+d.comm.toLowerCase(),'Simulated device communications need attention.']);if(d.mode==='Islanded'&&d.solar+d.wind+d.battery!==d.load)a.push([d.load>d.solar+d.wind+d.battery?'danger':'warn','Power imbalance',`${Math.abs(d.solar+d.wind+d.battery-d.load)} kW ${d.solar+d.wind+d.battery<d.load?'shortfall':'surplus'}; not balanced by the utility.`]);if(d.profile==='solar-shade')a.push(['warn','PV row C shaded','Row C is producing less power than the other rows.']);if(d.profile==='wind-limited')a.push(['warn','Wind output limited','WT-02 is derated and WT-03 is on standby.']);if(shutdown)a.push(['danger','Simulated BESS disconnected','Battery output is set to zero in this demo.']);return a}
function metric(label,value,unit,hint){return `<div class="card"><div class="metric-label">${label}</div><div class="value">${value} <small>${unit}</small></div><div class="hint">${hint}</div></div>`}
function row(label,value){return `<div class="row"><span>${label}</span><b>${value}</b></div>`}
function render(){let d={...data()};if(shutdown)d.battery=0;let a=alarms(d).filter(item => d.comm !== 'Offline' || ['Communication offline', 'Simulated BESS disconnected'].includes(item[1])).sort((first, second) => Number(second[0] === 'danger') - Number(first[0] === 'danger')),exchange=d.load-d.solar-d.wind-d.battery, status=a.some(x=>x[0]==='danger')?'Critical':a.length?'Attention':'Stable';$('nav').innerHTML=Object.entries(views).map(([k,v])=>`<button aria-label="${v[1]}" ${view===k ? 'aria-current="page"' : ''} data-view="${k}" class="${view===k?'active':''}">${v[0]} <span>${v[1]}</span></button>`).join('');$('scenario').innerHTML=presets.map((s,i)=>`<option value="${i}">${esc(s.name)}</option>`).join('')+(custom?`<option value="${presets.length}">${esc(custom.name)} · custom</option>`:'');$('scenario').value=index;$('title').textContent=views[view][1];$('subtitle').textContent=views[view][2];let badge=`<span class="badge ${status==='Critical'?'danger':status==='Attention'?'warn':''}">${status.toUpperCase()}</span>`;
let alarmPanel=`<div class="panel"><div class="panel-head"><div><h2>Active conditions</h2><p>Scenario-based simulated alarms</p></div>${badge}</div>${a.length?a.map(x=>`<div class="alarm ${x[0]}"><b>${x[1]}</b><p>${x[2]}</p></div>`).join(''):'<div class="alarm"><b>No active alarms</b><p>All demo values are within their illustrative ranges.</p></div>'}<div class="section">SIMULATED OPERATOR ACTIONS</div>${['grid', 'overview'].includes(view) ? operatorInputPanel(d) : ''}<div class="actions"><button class="btn" id="ack" ${ack || !a.length ? 'disabled' : ''}>${ack?'Acknowledged':'Acknowledge alarms'}</button><button class="btn" id="disconnect" ${d.comm === 'Offline' ? 'disabled' : ''}>${shutdown?'Restore BESS':'Disconnect BESS'}</button></div><p class="legend">Acknowledgment records a demo response; it does not clear an active condition. Disconnect affects simulation only.</p></div>`;
if (['grid', 'overview', 'battery', 'solar', 'wind'].includes(view)) {
  let panel = unavailablePanel();
  if (d.comm !== 'Offline') {
    const displays = {grid: gridLevelDisplay, overview: microgridDisplay, battery: batteryDisplay, solar: solarDisplay, wind: windDisplay};
    panel = displays[view](d, exchange);
  }
  $('content').innerHTML = statusStrip(d, exchange) + '<div class="layout"><div class="display-stack">' + panel + '</div>' + alarmPanel + '</div>';
}
else if (view === 'engineering' && d.comm === 'Offline') { $('content').innerHTML = statusStrip(d, exchange) + '<div class="layout">' + unavailablePanel() + alarmPanel + '</div>'; } 
else if(view==='engineering'){$('content').innerHTML=statusStrip(d, exchange)+`<div class="layout"><div class="panel"><div class="panel-head"><div><h2>Equipment and communications</h2><p>Engineering-level status and calculated measurements</p></div>${badge}</div>${row('PCC breaker',d.mode==='Islanded'?'Open (simulated)':'Closed (simulated)')}${row('BESS connection',shutdown?'Open (simulated)':'Closed (simulated)')}${row('DC bus current · load estimate',(d.voltage?(1000*d.load/d.voltage).toFixed(1):'—')+' A')}${row('Battery power',d.battery+' kW')}${row('Utility exchange',d.mode==='Islanded'?'Disconnected':exchange+' kW (+ import)')}${row('Device communication',esc(d.comm))}${row('Protection relay',a.some(x=>x[0]==='danger')?'Alarm indicated':'No simulated trip')}${row('DX100 / PLC link','Conceptual only · no hardware connected')}<p class="legend">Current is a simple load / bus voltage estimate; breaker and relay states are illustrative, not protection logic.</p></div>${alarmPanel}</div>`}
else { $('content').innerHTML = stateOverview(d, status); }
  document.querySelectorAll('[data-go]').forEach(button => {
    button.onclick = () => { view = button.dataset.go; render(); };
  });
  bindOperatorInputs(d);
  queueHmiFit();
}
function setSidebarCollapsed(collapsed) {
  document.body.classList.toggle('sidebar-collapsed', collapsed);
  const button = $('sidebar-toggle');
  button.textContent = collapsed ? 'Show sidebar' : 'Hide sidebar';
  button.setAttribute('aria-expanded', String(!collapsed));
  queueHmiFit();
}
let sidebarStartsCollapsed = false;
try { sidebarStartsCollapsed = localStorage.getItem('hmi-sidebar-collapsed') === 'true'; } catch {}
setSidebarCollapsed(sidebarStartsCollapsed);
$('sidebar-toggle').addEventListener('click', () => {
  const collapsed = !document.body.classList.contains('sidebar-collapsed');
  setSidebarCollapsed(collapsed);
  try { localStorage.setItem('hmi-sidebar-collapsed', String(collapsed)); } catch {}
});
$('content').addEventListener('click', event => {
  const site = event.target.closest('[data-site]');
  if (!site) return;
  selectedScSite = site.dataset.site;
  const parentClass = site.classList.contains('map-site') ? 'map-site' : 'state-row';
  render();
  const target = $('content').querySelector('.' + parentClass + '[data-site="' + selectedScSite + '"]');
  target?.focus({preventScroll: true});
});
$('content').addEventListener('click', event => {
  const tile = event.target.closest('[data-equipment]');
  if (!tile) return;
  equipmentSelection[view] = tile.dataset.equipment;
  render();
  for (const button of document.querySelectorAll('[data-equipment]')) {
    if (button.dataset.equipment === tile.dataset.equipment) {
      button.focus({preventScroll: true});
      break;
    }
  }
});
$('open-operator').onclick=()=>{view='overview';render();$('operator-demand')?.focus({preventScroll: true});};$('nav').onclick=e=>{let b=e.target.closest('[data-view]');if(b){view=b.dataset.view;render()}};$('scenario').onchange=e=>{index=Number(e.target.value);resetOperatorInputs();ack=false;shutdown=false;render()};$('edit').onclick=()=>{let d=data();for(let [k,v] of Object.entries(d))if($('form').elements[k])$('form').elements[k].value=v;$('modal').classList.remove('hidden')};$('cancel').onclick=()=>$('modal').classList.add('hidden');$('modal').onclick=e=>{if(e.target===$('modal'))$('modal').classList.add('hidden')};$('form').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target);custom=Object.fromEntries(f);for(let k of ['solar','wind','battery','load','voltage','soc','temp'])custom[k]=Number(custom[k]);try{localStorage.setItem('microgrid-custom',JSON.stringify(custom))}catch(e){}index=presets.length;resetOperatorInputs();ack=false;shutdown=false;$('modal').classList.add('hidden');render()};$('reset').onclick=()=>{if(confirm('Reset the demo and remove the saved custom scenario?')){custom=null;try{localStorage.removeItem('microgrid-custom')}catch(e){}index=0;resetOperatorInputs();view='regional';selectedScSite='columbia';for(const key of Object.keys(equipmentSelection))delete equipmentSelection[key];ack=false;shutdown=false;render()}};render();











