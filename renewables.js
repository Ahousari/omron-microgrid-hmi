const PV_STRING_RATING = 25;
const WIND_TURBINE_RATING = 80;
const PV_ROW_WEIGHTS = [
  [100, 97, 101, 98, 99, 96],
  [98, 96, 99, 95, 96, 94],
  [96, 94, 97, 93, 94, 92]
];

// Distribute whole kW without losing power to rounding.
function apportionGeneration(total, weights) {
  const sum = weights.reduce((result, weight) => result + weight, 0);
  let cumulative = 0;
  let assigned = 0;
  return weights.map(weight => {
    cumulative += weight;
    const next = Math.round(total * cumulative / sum);
    const output = next - assigned;
    assigned = next;
    return output;
  });
}

function solarStrings(d) {
  const shaded = d.profile === 'solar-shade';
  const weights = PV_ROW_WEIGHTS.map((row, i) => shaded && i === 2
    ? [32, 25, 18, 20, 26, 35]
    : row);
  const outputs = apportionGeneration(d.solar, weights.flat());
  return weights.map((row, rowIndex) => row.map((_, stringIndex) => {
    const rowId = String.fromCharCode(65 + rowIndex);
    const id = `${rowId}${stringIndex + 1}`;
    const output = outputs[rowIndex * row.length + stringIndex];
    const percent = Math.round(100 * output / PV_STRING_RATING);
    const shadow = shaded && rowIndex === 2 && d.solar > 0;

    let state = 'Generating';
    let tone = '';
    if (!output && !shadow) [state, tone] = ['No output', 'offline'];
    if (percent >= 70) [state, tone] = ['Strong output', 'good'];
    if (shadow) [state, tone] = ['Shaded', 'warn'];
    if (percent > 100) [state, tone] = ['Above demo rating', 'warn'];

    return {id, rowId, output, percent, state, tone};
  }));
}

function solarDisplay(d) {
  const rows = solarStrings(d);
  const strings = rows.flat();
  const selected = strings.find(item => item.id === equipmentSelection.solar) || (d.profile === 'solar-shade' ? rows[2][2] : strings[0]);

  const rating = strings.length * PV_STRING_RATING;
  const rowTotals = rows.map(group => group.reduce((sum, string) => sum + string.output, 0));
  const strongest = Math.max(...rowTotals);
  const weakest = Math.min(...rowTotals);
  const rowName = i => String.fromCharCode(65 + i);
  const rowSummary = d.solar > 0
    ? `Row ${rowName(rowTotals.indexOf(strongest))} leads at ${strongest} kW. Row ${rowName(rowTotals.indexOf(weakest))} is lowest at ${weakest} kW.`
    : 'The field is producing no power in this scenario.';

  return `<section class="panel equipment-block" aria-label="Solar field display">
    ${panelHeader('PV field performance', 'Three PV rows feed the solar converter. Select a string for details.')}
    <div class="equipment-facts readings">
      <div class="reading"><b>PV field output</b><strong>${d.solar} <small>kW</small></strong><p>${Math.round(100 * d.solar / rating)}% of ${rating} kW demo nameplate</p></div>
      <div class="reading"><b>Row comparison</b><p>${rowSummary}</p></div>
    </div>
    <div class="equipment-legend">Each tile is a 25 kW PV string. Strong output means at least 70% of string rating.</div>
    ${rows.map((group, i) => `<div class="equipment-block">
      <div class="equipment-heading"><b>Row ${group[0].rowId}</b> <span>${rowTotals[i]} kW / 150 kW rated</span></div>
      <div class="equipment-map pv-map">${group.map(string => equipmentTile(string.id, string.id, `${string.output} kW`, string.state, string.tone, selected.id, string.percent)).join('')}</div>
    </div>`).join('')}
    ${equipmentInspector(`PV string ${selected.id}`, [
      ['Row', selected.rowId],
      ['Output', `${selected.output} kW`],
      ['Nameplate share', `${selected.percent}% of ${PV_STRING_RATING} kW`],
      ['Condition', selected.state],
    ])}
  </section>`;
}

function windTurbines(d) {
  const limited = d.profile === 'wind-limited';
  const outputs = apportionGeneration(d.wind, limited ? [100, 35, 0] : [100, 94, 87]);
  return outputs.map((output, i) => {
    const percent = Math.round(100 * output / WIND_TURBINE_RATING);

    let state = output ? 'Generating' : 'No generation';
    let tone = output ? 'good' : 'offline';
    if (limited && i === 1) [state, tone] = ['Derated', 'warn'];
    if (limited && i === 2) [state, tone] = ['Standby', 'offline'];
    if (percent > 100) [state, tone] = ['Above demo rating', 'warn'];

    return {id: `WT-0${i + 1}`, output, percent, state, tone};
  });
}

function windDisplay(d) {
  const turbines = windTurbines(d);
  const selected = turbines.find(turbine => turbine.id === equipmentSelection.wind) || (d.profile === 'wind-limited' ? turbines[1] : turbines[0]);

  const rating = turbines.length * WIND_TURBINE_RATING;
  const producing = turbines.filter(turbine => turbine.output > 0).length;
  const detail = d.profile === 'wind-limited'
    ? 'WT-02 is operating at reduced power. WT-03 is on standby.'
    : 'The three turbines feed the wind converter in parallel.';

  return `<section class="panel equipment-block" aria-label="Wind generation display">
    ${panelHeader('Wind farm performance', 'Select a turbine to compare its operating state and output with its rating.')}
    <div class="equipment-facts readings">
      <div class="reading"><b>Wind farm output</b><strong>${d.wind} <small>kW</small></strong><p>${Math.round(100 * d.wind / rating)}% of ${rating} kW demo nameplate</p></div>
      <div class="reading"><b>Generating units</b><strong>${producing} <small>/ ${turbines.length}</small></strong><p>${detail}</p></div>
    </div>
    <div class="equipment-heading"><b>Turbine lineup</b> <span>${WIND_TURBINE_RATING} kW rated per turbine</span></div>
    <div class="equipment-map wind-map">${turbines.map(turbine => equipmentTile(turbine.id, turbine.id, `${turbine.output} kW`, turbine.state, turbine.tone, selected.id, turbine.percent)).join('')}</div>
    ${equipmentInspector(`Turbine ${selected.id}`, [
      ['Operating state', selected.state],
      ['Output', `${selected.output} kW`],
      ['Nameplate share', `${selected.percent}% of ${WIND_TURBINE_RATING} kW`],
      ['Farm output share', d.wind ? `${Math.round(100 * selected.output / d.wind)}%` : 'No farm output'],
    ])}
  </section>`;
}





