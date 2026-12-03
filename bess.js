const bessLimits = {
  warm: 45,
  hot: 50,
  lowVoltage: 3.12,
  voltageSpread: 0.08
};

function bessCellMap(d) {
  const hotSpot = 28;
  const weakCell = 8;
  const baseVoltage = 3.05 + d.soc * 0.004;

  return Array.from({ length: 36 }, (_, i) => {
    const rack = Math.floor(i / 18) + 1;
    const module = Math.floor(i / 6) % 3 + 1;
    const cell = i % 6 + 1;
    // The scenario temperature is the hottest displayed sensor.
    const coolingOffset = d.temp >= bessLimits.hot ? 6 : 0;
    const temperature = i === hotSpot ? d.temp : d.temp - coolingOffset - 1 - ((i * 7) % 5);
    const weakCellDrop = d.soc < 20 && i === weakCell ? 0.10 : 0;
    const voltage = Number((baseVoltage + ((i * 7) % 9 - 4) * 0.006 - weakCellDrop).toFixed(3));
    let state = 'In range';
    let tone = '';
    if (temperature >= bessLimits.hot) {
      state = 'High temp';
      tone = 'danger';
    } else if (temperature >= bessLimits.warm) {
      state = 'Warm';
      tone = 'warn';
    } else if (voltage < bessLimits.lowVoltage) {
      state = 'Low voltage';
      tone = 'warn';
    }
    return { id: `rack-${rack}-module-${module}-cell-${cell}`, rack, module, cell, temperature, voltage, state, tone };
  });
}

function batteryDisplay(d) {
  const cells = bessCellMap(d);
  const hottest = cells.reduce((peak, cell) => cell.temperature > peak.temperature ? cell : peak);
  const lowest = cells.reduce((low, cell) => cell.voltage < low.voltage ? cell : low);
  const highest = cells.reduce((high, cell) => cell.voltage > high.voltage ? cell : high);
  const spread = Math.round((highest.voltage - lowest.voltage) * 1000);
  const defaultCell = hottest.tone === 'danger' || hottest.temperature >= bessLimits.warm ? hottest : lowest;
  const selected = cells.find(cell => cell.id === equipmentSelection.battery) || defaultCell;
  const selectedLabel = `R${selected.rack} · M${selected.module} · C${selected.cell}`;
  const spreadLimit = Math.round(bessLimits.voltageSpread * 1000);
  const heatTone = hottest.temperature >= bessLimits.hot ? 'danger' : hottest.temperature >= bessLimits.warm ? 'warn' : '';

  const rackMarkup = [1, 2].map(rack => `
    <section class="bess-rack" aria-label="Rack ${rack}">
      <div class="equipment-heading"><h3>Rack ${rack}</h3><span>3 modules</span></div>
      ${[1, 2, 3].map(module => {
        const group = cells.filter(cell => cell.rack === rack && cell.module === module);
        const peak = Math.max(...group.map(cell => cell.temperature));
        return `<div class="bess-module"><div class="bess-module-label">
          <b>Module ${module}</b><span>Peak ${peak} °C</span></div>
          <div class="bess-cells">${group.map(cell => equipmentTile(
            cell.id, `C${cell.cell}`, `${cell.temperature} °C`, cell.state, cell.tone, selected.id
          )).join('')}</div>
        </div>`;
      }).join('')}
    </section>`).join('');

  return `<section class="panel equipment-block bess-display">
    ${panelHeader('Battery energy storage system', batteryState(d))}
    <div class="bess-summary">
      ${metric('BESS POWER', Math.abs(d.battery), 'kW', d.battery > 0 ? 'Discharging' : d.battery < 0 ? 'Charging' : 'No power exchange')}
      ${metric('CELL VOLTAGE SPREAD', spread, 'mV', spread >= spreadLimit ? `High spread · demo threshold ${spreadLimit} mV` : `Within demo limit · below ${spreadLimit} mV`)}
    </div>
    <div class="readings">
      ${reserveReading(d)}
      ${meter('Hottest cell', hottest.temperature, '°C', `R${hottest.rack} · M${hottest.module} · C${hottest.cell} · alarm at ${bessLimits.hot} °C`, hottest.temperature, bessLimits.hot, heatTone)}
    </div>
    <div class="equipment-heading bess-map-heading"><h3>Cell map</h3><span>36 simulated cells</span></div>
    <p class="equipment-legend">Select a cell to inspect its voltage and temperature. Warm ≥ ${bessLimits.warm} °C · High temp ≥ ${bessLimits.hot} °C · Low voltage &lt; ${bessLimits.lowVoltage.toFixed(2)} V</p>
    <div class="bess-racks">${rackMarkup}</div>
    ${equipmentInspector(`Cell detail · ${selectedLabel}`, [
      ['Condition', selected.state],
      ['Voltage', `${selected.voltage.toFixed(3)} V`],
      ['Temperature', `${selected.temperature} °C`],
      ['Pack cell range', `${lowest.voltage.toFixed(3)}–${highest.voltage.toFixed(3)} V`]
    ])}
  </section>`;
}


