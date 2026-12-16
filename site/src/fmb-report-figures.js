import traces from './fmb-report-traces.js?v=mt4-equity';

const ticks = values => values.map(([label, position]) =>
  `<span style="--position:${position}%"><span>${label}</span></span>`
).join('');
const scale = values => `<div class="fmb-report-scale">${ticks(values)}</div>`;
const axis = values => `<div class="fmb-report-timeline">${ticks(values)}</div>`;
const tracesPlot = (lines, top, height) =>
  `<svg class="fmb-report-traces" viewBox="0 ${top} 250 ${height}" preserveAspectRatio="none" aria-hidden="true">${lines.map(
    ([points, tone]) => `<polyline class="${tone}" points="${points}"/>`
  ).join('')}</svg>`;
const range = (labels, position) => labels.map((label, index) => [label, position(index)]);

export function reportFigures({ metric, layout, capitalSplit, bar, legend, note, text }) {
  // All supported translations use the middle dot before the terminal ratio.
  const capitalLabel = key => text(key, '50').replace(/^(.*?) · (\S+)$/, '<span class="fmb-capital-title">$1</span> <span class="fmb-capital-ratio">· $2</span>');
  const months = [text("jan"), text("feb"), text("mar"), text("apr"), text("may"), text("jun"), text("jul"), text("aug"), text("sep"), text("oct"), text("nov"), text("dec")];
  const dates = [text("january", "20"), text("february", "9"), text("march", "3"), text("june", "24")];
  const minutes = values => dates.map((date, i) => [date, text("minutes", values[i]), values[i]]);

  const metrics = entries => layout(entries.map(([label, value, tone]) =>
    metric(label, value, tone)), 'fmb-report-metrics');
  const bars = (rows, max, defaultTone = 'primary') =>
    `<div class="fmb-report-comparison">${rows.map(([label, display, value, tone = defaultTone]) =>
      `<div><div class="fmb-figure-value"><span>${label}</span><b>${display}</b></div>
      ${bar([[0, value, tone]], max)}</div>`
    ).join('')}</div>`;
  const growthScale = range(['250%', '200%', '150%', '100%', '50%', '0%'], i => i * 20);
  // Align the traced endpoints with the labeled 0% and +249.93% values.
  const growthHeight = (155.76 - 7.28) * 250 / 249.93;
  // The bottom gridline is two pixels below the sampled balance and equity traces.
  const balanceHeight = 158 * 127 / 125;
  const balanceScale = range(['66610', '46421', '26231', '6041'], i => (7 + i * 40) / 127 * 100);
  const tradeTicks = ['0', '362', '690', '1019', '1348', '1676', '2005', '2334', '2662', '2991', '3320', '3648',
    '3977', '4306', '4634', '4963', '5292', '5620', '5949', '6278'];
  // The trace was cropped to x=5…780. The source tick grid starts at x=4 with a 40 px step.
  const tradeAxis = range(tradeTicks, i => Math.max(0, i * 40 - 1) / 775 * 100);
  const monthly = ['35,9', '21,3', '24,0', '32,6', '8,1', '39,8', '5,7', '10,8', '15,0', '16,4', '36,5', '3,8'];

  const figures = [
    [text("historical-test-results"), () => metrics([
      [text("change-in-balance"), '+249,93%'], [text("final-balance"), '69 985,46'], [text("closed-trades"), '6 253'],
      [text("winning-trades"), '79,80%'], [text("profit-factor"), '2,33'], [text("recovery-factor"), '2,30'],
      [text("expected-payoff"), '+7,99'], [text("maximum-drawdown"), '77,79%', 'secondary'],
      [text("net-result"), '+49 985,46'],
    ])],
    [text("trade-outcomes-and-ratio-of-profit-to-loss"), () =>
      bar([[0, 79.8, 'primary'], [79.8, 20.2, 'secondary']], 100) +
      legend([text("winning", "4 990", "79,80"), text("losing", "1 263", "20,20")], ['primary', 'secondary']) +
      bars([[text("gross-profit"), '87 706,56', 87706.56], [text("gross-loss"), '37 721,10', 37721.1, 'secondary']], 87706.56)],
    [text("change-in-balance-since-the-start-of", "2026"), () =>
      `<div class="fmb-report-chart fmb-report-growth">
        <div class="fmb-report-panel">
          ${scale(growthScale)}
          ${tracesPlot([[traces.growth, 'primary']], 155.76 - growthHeight, growthHeight)}
          <strong class="fmb-report-result">+249,93%</strong>
        </div>
        ${axis(range([text("start"), ...months], i => i / 12 * 100))}
      </div>`],
    [text("periods-with-a-positive-result-on-closed-trades"), () => metrics([
      [text("days", "98,86"), '261 / 264'], [text("weeks", "100"), '49 / 49'], [text("full-months", "100"), '11 / 11'],
    ])],
    [text("balance-equity-every-tick"), () =>
      legend([text("balance"), text("equity")], ['neutral', 'primary']) +
      `<div class="fmb-report-chart fmb-report-tester">
        <div class="fmb-report-panel">
          ${scale(balanceScale)}
          ${tracesPlot([[traces.equity, 'primary'], [traces.balance, 'neutral']], 0, balanceHeight)}
        </div>
        <div class="fmb-report-volume">
          <strong>${text("volume")}</strong>
          ${tracesPlot([[traces.volume, 'primary']], 0, 160)}
        </div>
        ${axis(tradeAxis)}
      </div>` +
      note(text("visual-reconstruction-from-the-original-mt-strategy-tester-chart-image", "4"))],
    [text("monthly-result-relative-to", "20 000"), () =>
      `<div class="fmb-report-chart fmb-report-monthly">
        <div class="fmb-report-panel">
          ${scale(range(['40%', '30%', '20%', '10%', '0%'], i => i * 25))}
          <div class="fmb-report-columns">${monthly.map(value =>
            `<div class="fmb-report-column" style="--height:${Number(value.replace(',', '.')) / 40 * 100}%">
              <strong>${value}%</strong>
            </div>`
          ).join('')}</div>
        </div>
        ${axis(range(months, i => (i + 0.5) / 12 * 100))}
      </div>`],
    [text("performance-relative-to-capital-structure"), () => metrics([
      [text("relative-to-trading-capital-of-over-the-full-period", "20 000"), '+249,93%'],
      [text("relative-to-total-capital-of-over-the-full-period", "40 000"), '+124,96%'],
      [text("relative-to-trading-capital-average-per-full-month"), '22,37%'],
      [text("relative-to-total-capital-average-per-full-month"), '11,19%'],
    ])],
    [text("contribution-of-trading-mechanisms"), () =>
      bars([[text("identified-trend-following-trades"), '+1 654,35 · ≈3,3%', 3.3, 'secondary'],
        [text("other-trading-operations"), '+48 331,11 · ≈96,7%', 96.7]], 100)],
    [text("results-on-days-of-increased-trading-load"), () =>
      bars([['20.01', '+3 421,92', 3421.92], ['09.02', '+3 056,62', 3056.62], ['03.03', '+2 026,84', 2026.84],
        ['08.04', '+2 548,06', 2548.06], ['24.06', '+6 353,13', 6353.13], ['12.11', '+2 026,57', 2026.57]], 6353.13)],
    [text("combined-result-of-the-six-days"), () => metrics([
      [text("net-result"), '+19 433,14'], [text("share-of-the-final-result"), '38,88%'],
    ])],
    [text("time-to-close-trading-grids"), () => bars(minutes([60, 89, 57, 75]), 89)],
    [text("recovery-of-the-grids-studied"), () => metrics([
      [text("average-time-from-the-observed-peak-to-closure"), text("h-min", "1", "10")], [text("completed-trading-grids"), text("of", "4", "4")],
    ])],
    [text("fmb-capital-structure"), () => capitalSplit([
      metric(capitalLabel("trading-capital"), '20 000'),
      metric(capitalLabel("reserve-capital"), '20 000', 'secondary'),
    ], `${text("total-capital")} <strong>40 000</strong>`)],
    [text("estimated-duration-of-reserve-deployment"), () => bars(minutes([5, 8, 19, 43]), 43, 'secondary')],
    [text("reserve-deployment-estimated-intervals"), () => metrics([
      [text("episodes-identified"), '4'], [text("total-duration"), text("h-min-66", "1", "15")],
      [text("average-interval"), text("min-sec", "18", "45")], [text("completed-grids"), text("of", "4", "4")],
    ])],
    [text("buy-sell-performance"), () => metrics([
      [text("buy-closed-trades"), '3 236'], [text("sell-closed-trades"), '3 017', 'secondary'],
      [text("buy-winning-trades"), '77,87%'], [text("sell-winning-trades"), '81,87%', 'secondary'],
      [text("buy-of-result", "54,03"), '+27 009,21'], [text("sell-of-result", "45,97"), '+22 976,25', 'secondary'],
    ])],
    [text("position-holding-times"), () => bars([
      [text("under-one-hour"), '44,20% · 2 764', 44.2], [text("from-one-hour-to-one-day"), '41,98% · 2 625', 41.98, 'neutral'],
      [text("one-day-or-more"), '13,82% · 864', 13.82, 'secondary'],
    ], 100)],
    [text("trading-activity"), () => metrics([
      [text("median-holding-time"), text("h-min-83", "1", "35")], [text("closed-in-less-than-a-day"), '86,18%'],
      [text("closed-trades-per-active-day"), '23,7'], [text("average-holding-time"), text("h-min-87", "10", "51")],
    ])],
    [text("final-study-metrics"), () => metrics([
      [text("relative-to-trading-capital"), '+249,93%'], [text("relative-to-total-capital"), '+124,96%'],
      [text("positive-trading-days"), '98,86%'], [text("positive-weeks"), text("of-93", "49", "49")],
      [text("positive-full-months"), text("of-95", "11", "11")], [text("profit-factor"), '2,33'],
      [text("reserve-episodes-identified"), '4'], [text("average-time-to-close-the-grids-studied"), text("h-min", "1", "10")],
    ])],
  ];
  return figures.map(([title, render]) => `<figcaption>${title}</figcaption>${render()}`);
}
