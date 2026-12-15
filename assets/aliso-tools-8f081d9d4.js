'use strict';
const format = n => n.toLocaleString('en-US', {maximumFractionDigits: 3});
const HCF = 748.05195;
for (const form of document.querySelectorAll('form[data-tool]')) {
  const out = form.querySelector('output');
  const result = text => { out.textContent = text; out.hidden = false; };
  form.addEventListener('reset', () => {out.textContent = ''; out.hidden = true;});
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    if (!form.reportValidity()) return;
    const d = new FormData(form);
    const raw = k => String(d.get(k) ?? '').trim();
    const n = k => Number(raw(k));
    const good = (...ns) => ns.every(x => Number.isFinite(x) && x >= 0);
    if (form.dataset.tool === 'meter') {
      const [start, end, hours] = ['start','end','hours'].map(n);
      if (!good(start,end,hours) || end < start || hours === 0) return result('Check the values, units and time. The second cumulative reading cannot be lower than the first.');
      const vol = (end - start) * (raw('unit') === 'hcf' ? HCF : 1);
      if (!Number.isFinite(vol/hours)) return result('Check that the readings and hours are within a usable range.');
      result(vol === 0 ? 'No change between these two readings. This check does not rule out intermittent use or a drain leak.' : `${format(vol)} US gal over ${format(hours)} h, or ${format(vol/hours)} gal/h on average. That is measured flow, not the amount from any one leak.`);
    } else if (form.dataset.tool === 'cost') {
      const flow = n('flow') * (raw('flowunit') === 'gpm' ? 60 : 1);
      const hours = n('active');
      if (!good(flow,hours) || hours > 24) return result('Enter nonnegative flow and 0 to 24 active hours per day.');
      const daily = flow * hours, monthly = daily * 30;
      if (!Number.isFinite(monthly)) return result('Check that the flow is within a usable range.');
      let text = `${format(daily)} gal per day; ${format(monthly)} gal in 30 days at those inputs.`;
      if (raw('rate') !== '') {
        const charge = monthly / (raw('rateunit') === 'hcf' ? HCF : 1000) * n('rate');
        if (!good(n('rate'),charge)) return result('Enter a usable water rate from your bill, or leave the rate blank.');
        text += ` Estimated water-use charge: ${charge.toLocaleString('en-US', {style:'currency',currency:'USD'})} per 30 days at the single rate entered. Fixed charges, tiers, sewer charges and credits are excluded.`;
      }
      result(text);
    } else if (form.dataset.tool === 'pool') {
      const [pool,bucket,area] = ['pool','bucket','area'].map(n);
      if (!good(pool,bucket,area)) return result('Enter nonnegative drops in inches, and leave area blank if you do not know it.');
      const difference = pool - bucket;
      if (difference <= 0) return result('The pool did not drop more than the bucket during this interval. This does not rule out a loss outside the test conditions.');
      const volume = difference / 12 * area * 7.4805195;
      if (!Number.isFinite(volume)) return result('Check the input values and units.');
      result(`The pool dropped ${format(difference)} in more than the bucket${area > 0 ? `, about ${format(volume)} extra US gal over the test interval` : ''}. This comparison does not locate the source.`);
    } else if (form.dataset.tool === 'slab') {
      const seen = [...form.querySelectorAll('input:checked')].map(x=>x.labels[0].innerText.trim());
      result(seen.length ? 'What I observed: ' + seen.join('; ') + '. These observations do not diagnose a slab leak.' : 'No observations selected. This does not rule out a leak.');
    }
  });
}
