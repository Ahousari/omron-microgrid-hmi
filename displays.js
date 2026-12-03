function equipmentTile(id, title, value, state, tone = '', selectedId = equipmentSelection[view], utilization = null) {
  const selected = selectedId === id;
  return `<button type="button" class="equipment-tile ${tone}" data-equipment="${id}" aria-pressed="${selected}">
    <b>${title}</b><strong>${value}</strong><small>${state}</small>${utilization === null ? '' : `<span class="unit-output" aria-label="${utilization}% of rated power"><i style="width:${Math.max(0, Math.min(utilization, 100))}%"></i></span>`}
  </button>`;
}

function equipmentInspector(title, fields) {
  return `<section class="equipment-inspector" aria-live="polite"><h3>${title}</h3>
    <dl>${fields.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
  </section>`;
}

function gridLevelDisplay(d, exchange) {
  const islanded = d.mode === 'Islanded';
  const utilityFlow = islanded ? 'No power exchange' : exchange > 0 ? 'Importing' : exchange < 0 ? 'Exporting' : 'No net exchange';
  const direction = islanded || exchange === 0 ? '—' : exchange > 0 ? '→' : '←';
  const power = islanded ? 0 : Math.abs(exchange);
  return `<section class="panel">
    ${panelHeader('Utility interconnection', 'Follow the power exchange across the point of common coupling (PCC).')}
    <div class="grid-line" aria-label="Utility feeder to microgrid path">
      <div class="line-node"><span>UPSTREAM</span><b>Utility feeder</b><small>${islanded ? 'Isolated from site' : 'Tied to site'}</small></div>
      <div class="flow-arrow" aria-hidden="true">${direction}</div>
      <div class="line-node ${islanded ? 'warn' : ''}"><span>PCC-01</span><b>Breaker ${islanded ? 'open' : 'closed'}</b><small>${islanded ? 'Site is islanded' : 'Utility path connected'}</small></div>
      <div class="flow-arrow" aria-hidden="true">${direction}</div>
      <button type="button" class="line-node" data-go="overview"><span>SITE-01</span><b>DC microgrid ›</b><small>Open site one-line</small></button>
    </div>
    ${equipmentInspector('Grid interface', [
      ['Utility exchange', `${power} kW · ${utilityFlow}`],
      ['Site connection', islanded ? 'Islanded' : 'Grid connected'],
      ['Site load demand', `${d.load} kW`]
    ])}
    <p class="legend">Grid-level monitoring covers the utility tie and this demonstration site.</p>
  </section>`;
}

function microgridOneLine(d, exchange) {
  const islanded = d.mode === 'Islanded';
  const tie = islanded ? 'PCC open · islanded' : exchange > 0 ? `${exchange} kW into bus` : exchange < 0 ? `${-exchange} kW to utility` : 'No net exchange';
  const flow = output => output > 0 ? `${output} kW into bus` : 'No output';
  const edge = (view, title, status, direction) => `<div class="micro-branch">
    <button type="button" class="line-node" data-go="${view}"><b>${title} ›</b><small>${status}</small></button>
    <div class="branch-arrow" aria-hidden="true">${direction}</div></div>`;
  return `<div class="one-line">
    <div class="micro-branches">
      ${edge('solar', 'Solar PV', flow(d.solar), d.solar ? '↓' : '│')}
      ${edge('wind', 'Wind', flow(d.wind), d.wind ? '↓' : '│')}
      ${edge('battery', 'BESS', shutdown ? 'Disconnected' : d.battery < 0 ? `${-d.battery} kW charging` : flow(d.battery), d.battery < 0 ? '↑' : d.battery > 0 ? '↓' : '│')}
      ${edge('grid', 'Utility / PCC', tie, islanded || exchange === 0 ? '│' : exchange > 0 ? '↓' : '↑')}
    </div>
    <div class="dc-bus">DC BUS <strong>${d.voltage} V</strong></div>
    <div class="branch-arrow" aria-hidden="true">↓</div>
    <div class="line-node site-load"><b>Site load · ${d.load} kW demand</b><small>${islanded && exchange > 0 ? `${exchange} kW unmet` : 'Demand covered'}</small></div>
  </div>`;
}

function microgridDisplay(d, exchange) {
  return `<section class="panel">
    ${panelHeader('Microgrid one-line', 'Select a branch to inspect its equipment.')}
    ${microgridOneLine(d, exchange)}</section>
    ${gridPanel(d, exchange)}`;
}



