let operatorValues = {};
let operatorFeedback = '';

function resetOperatorInputs() {
  operatorValues = {};
  operatorFeedback = '';
  $('operator-announcement').textContent = '';
}

function operatorInputPanel(d) {
  if (d.comm === 'Offline') {
    return '<p class="operator-feedback">Commands unavailable while telemetry is offline.</p>';
  }
  const islanded = d.mode === 'Islanded';
  return `<form id="operator-load-form" class="operator-load">
    <label for="operator-demand">Site demand (kW)</label>
    <div><input id="operator-demand" type="number" min="0" max="10000" step="1" required value="${d.load}">
      <button type="submit" class="btn">Apply demand</button></div>
  </form>
  <button type="button" class="btn operator-breaker" id="operator-utility">${islanded ? 'Close' : 'Open'} utility breaker</button>
  <p class="operator-feedback">${operatorFeedback || 'Change demand or switch the utility to see the simulated response.'}</p>`;
}

function operatorPowerResponse(d) {
  const battery = shutdown ? 0 : d.battery;
  const balance = d.load - d.solar - d.wind - battery;
  if (!balance) return 'Supply balances demand.';
  if (d.mode === 'Islanded') {
    return balance > 0 ? `${balance} kW unmet.` : `${-balance} kW surplus on the island.`;
  }
  return balance > 0 ? `Utility imports ${balance} kW.` : `Utility exports ${-balance} kW.`;
}

function commitOperatorInput(key, value, action, focusId) {
  operatorValues[key] = value;
  ack = false;
  operatorFeedback = `${action} ${operatorPowerResponse(data())}`;
  $('operator-announcement').textContent = operatorFeedback;
  render();
  $(focusId)?.focus({preventScroll: true});
}

function bindOperatorInputs(d) {
  const acknowledge = $('ack');
  if (acknowledge) {
    acknowledge.onclick = () => {
      ack = true;
      $('operator-announcement').textContent = 'Alarms acknowledged. Active conditions remain visible.';
      render();
    };
  }
  const battery = $('disconnect');
  if (battery && d.comm !== 'Offline') {
    battery.onclick = () => {
      const command = shutdown ? 'Restore' : 'Disconnect';
      if (!confirm(`${command} the simulated BESS?`)) return;
      shutdown = !shutdown;
      ack = false;
      operatorFeedback = (shutdown ? 'BESS disconnected. ' : 'BESS restored. ') + operatorPowerResponse(data());
      $('operator-announcement').textContent = operatorFeedback;
      render();
      $('disconnect')?.focus({preventScroll: true});
    };
  }
  const loadForm = $('operator-load-form');
  const breaker = $('operator-utility');
  if (!loadForm || !breaker || d.comm === 'Offline') return;

  loadForm.onsubmit = event => {
    event.preventDefault();
    const load = $('operator-demand').valueAsNumber;
    if (!Number.isInteger(load) || load < 0 || load > 10000) return;
    commitOperatorInput('load', load, `Demand set to ${load} kW.`, 'operator-demand');
  };
  breaker.onclick = () => {
    const open = d.mode !== 'Islanded';
    const command = open ? 'Open' : 'Close';
    if (!confirm(`${command} the simulated utility breaker?`)) return;
    commitOperatorInput('mode', open ? 'Islanded' : 'Grid connected',
      open ? 'Breaker opened. Site is islanded.' : 'Breaker closed. Site is grid connected.',
      'operator-utility');
  };
}


