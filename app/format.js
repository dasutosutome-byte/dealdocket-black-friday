// DealDocket formatting helpers: money, discount math and check-time labels.
// One job only — turning raw deal numbers into the strings the cards show.
// Loaded as a classic script before data.js and app.js; exposes window.DDFormat.

// Format a dollar amount the way US store shelves write it: whole dollars get
// no cents ($249), anything with cents keeps two ($229.99).
function ddMoney(amount) {
  const hasCents = Math.round(amount * 100) % 100 !== 0;
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

// Whole dollars saved by a deal.
function ddSaving(deal) {
  return Math.round((deal.was - deal.price) * 100) / 100;
}

// The discount as a whole percent, derived from the two prices on the card so
// the badge can never disagree with the prices printed next to it.
function ddPercentOff(deal) {
  if (!deal.was || deal.was <= deal.price) return 0;
  return Math.round((1 - deal.price / deal.was) * 100);
}

// "08:31 UTC" from an ISO timestamp — the time of day the price was checked.
function ddCheckedTime(iso) {
  const d = new Date(iso);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return hh + ':' + mm + ' UTC';
}

// Verdict ordering for the "verdict first" sort: true lows lead the docket,
// inflated anchors sink to the bottom.
const DD_VERDICT_RANK = {
  'True low': 0,
  'Strong price': 1,
  'Routine sale': 2,
  'Inflated anchor': 3,
};

function ddVerdictRank(verdict) {
  return Object.prototype.hasOwnProperty.call(DD_VERDICT_RANK, verdict)
    ? DD_VERDICT_RANK[verdict]
    : 4;
}

// CSS class fragment for a verdict: "True low" -> "true-low".
function ddVerdictClass(verdict) {
  return verdict.toLowerCase().replace(/[^a-z]+/g, '-');
}

window.DDFormat = {
  money: ddMoney,
  saving: ddSaving,
  percentOff: ddPercentOff,
  checkedTime: ddCheckedTime,
  verdictRank: ddVerdictRank,
  verdictClass: ddVerdictClass,
};
