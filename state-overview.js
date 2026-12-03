const scSites = [
  {id:'greenville', city:'Greenville', area:'Upstate', x:23, y:24, state:'Normal'},
  {id:'rockhill', city:'Rock Hill', area:'Catawba', x:48, y:16, state:'Normal'},
  {id:'columbia', city:'Columbia', area:'Midlands', x:48, y:44},
  {id:'florence', city:'Florence', area:'Pee Dee', x:72, y:35, state:'Normal'},
  {id:'aiken', city:'Aiken', area:'Central Savannah River', x:32, y:57, state:'Normal'},
  {id:'charleston', city:'Charleston', area:'Lowcountry', x:61, y:72, state:'Normal'}
];
let selectedScSite = 'columbia';

function stateOverview(d, status) {
  const demoState = d.comm === 'Offline' ? 'Unverified'
    : status === 'Critical' ? 'Critical'
    : d.mode === 'Islanded' ? 'Islanded'
    : status === 'Attention' ? 'Attention' : 'Normal';
  const sites = scSites.map(site => ({...site, state: site.state || demoState}));
  const chosen = sites.find(site => site.id === selectedScSite) || sites[2];
  const normal = sites.filter(site => site.state === 'Normal').length;
  const tone = state => {
    if (state === 'Normal') return 'normal';
    if (state === 'Critical') return 'critical';
    if (state === 'Unverified') return 'unknown';
    return 'attention';
  };
  const chosenDemo = chosen.id === 'columbia';
  return `<section class="panel state-overview">
    ${panelHeader('South Carolina grid overview', 'Example sites · schematic locations and simulated status')}
    <div class="fleet-summary">
      <span><b>${sites.length}</b> example sites</span>
      <span><i class="site-dot normal"></i><b>${normal}</b> normal</span>
      <span><b>${sites.length - normal}</b> other status</span>
    </div>
    <div class="state-layout">
      <div class="state-map" role="group" aria-label="Schematic map of South Carolina example sites">
        <div class="state-map-canvas"><div class="state-outline" aria-hidden="true"></div>
        ${sites.map(site => `<button class="map-site ${tone(site.state)}" type="button" style="--map-x:${site.x}%;--map-y:${site.y}%" data-site="${site.id}" aria-pressed="${site.id === chosen.id}" aria-label="${site.city}, ${site.state}"><i class="site-dot ${tone(site.state)}"></i><b>${site.city}</b></button>`).join('')}
        </div>
      </div>
      <div class="state-side">
        <div class="state-list" aria-label="Site statuses">
          ${sites.map(site => `<button type="button" class="state-row" data-site="${site.id}" aria-pressed="${site.id === chosen.id}"><b>${site.city}</b><span><i class="site-dot ${tone(site.state)}"></i>${site.state}</span></button>`).join('')}
        </div>
        <section class="state-detail" aria-live="polite">
          <h3>${chosen.city} · ${chosen.area}</h3>
          <p>${chosenDemo ? 'This example site follows the selected HMI scenario.' : 'This example site has a fixed status for the statewide display.'}</p>
          ${chosenDemo ? '<button type="button" class="btn primary" data-go="grid">Open utility connection ›</button> <button type="button" class="btn" data-go="overview">Open microgrid ›</button>' : '<button type="button" class="text-link" data-site="columbia">Select the Columbia demo site ›</button>'}
        </section>
      </div>
    </div>
  </section>`;
}



