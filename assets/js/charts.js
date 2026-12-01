const chartInstances = Object.create(null);
const chartResizeObserver = typeof ResizeObserver === "function"
  ? new ResizeObserver(entries => entries.forEach(entry => {
      const chart = echarts.getInstanceByDom(entry.target);
      if (chart && entry.contentRect.width > 0 && entry.contentRect.height > 0) chart.resize();
    }))
  : null;
const chartColors = ["#9a6b4e", "#668eae", "#739b78", "#9a7b9d", "#bf7c70", "#6d9fa1", "#c69a58"];
const escapeTooltipText = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

function getChart(id) {
  const el = document.getElementById(id);
  if (!el) return null;
  if (!chartInstances[id]) {
    chartInstances[id] = echarts.init(el);
    if (chartResizeObserver) chartResizeObserver.observe(el);
  }
  return chartInstances[id];
}
function baseOption() {
  return {
    animationDuration: 650,
    textStyle: { fontFamily: "Inter, sans-serif", color: "#c5d1da" },
    grid: { left: 42, right: 18, top: 22, bottom: 58, containLabel: true },
    tooltip: { trigger: "axis", backgroundColor: "#172632", borderColor: "#536575", textStyle: { color: "#edf3f7", fontSize: 11 } },
    xAxis: { type: "category", axisLabel: { color: "#c5d1da", fontSize: 9, interval: 0, rotate: 0 }, axisLine: { lineStyle: { color: "#536575" } }, axisTick: { show: false } },
    yAxis: { type: "value", minInterval: 1, axisLabel: { color: "#91a3b1", fontSize: 9 }, splitLine: { lineStyle: { color: "rgba(174,194,209,.14)", type: "dashed" } } },
    series: []
  };
}
function shortLabel(value, max = 16) { return value && value.length > max ? value.slice(0, max - 1) + "…" : value; }
function wrapAxisLabel(value, maxChars = 12) {
  const words = String(value ?? "").trim().split(/\\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    if (!line) line = word;
    else if ((line + " " + word).length <= maxChars) line += " " + word;
    else { lines.push(line); line = word; }
    if (lines.length === 1 && line.length > maxChars) {
      line = line.slice(0, maxChars - 1) + "…";
      break;
    }
  }
  if (line) lines.push(line);
  if (lines.length > 2) lines[1] = shortLabel(lines.slice(1).join(" "), maxChars);
  return lines.slice(0, 2).join("\\n");
}


function timeLabel(seconds) {
  const n = Math.max(0, Math.round(seconds || 0));
  const h = Math.floor(n / 3600), m = Math.floor((n % 3600) / 60), s = n % 60;
  return [h,m,s].map(v => String(v).padStart(2,"0")).join(":");
}
function renderBar(id, rows, color = chartColors[0], horizontal = false, suffix = "") {
  const chart = getChart(id); if (!chart) return;
  if (!rows.length) {
    chart.clear();
    chart.setOption({ title: { text: "Tidak ada data pada filter ini", left: "center", top: "middle", textStyle: { color: "#c5d1da", fontSize: 11, fontWeight: 500 } } }, true);
    return;
  }
  const option = baseOption();
  const labels = rows.map(x => x.name);
  if (horizontal) {
    option.grid = { left: 112, right: 30, top: 20, bottom: 20, containLabel: true };
    option.xAxis = { type: "value", minInterval: 1, axisLabel: { color: "#c5d1da", fontSize: 9 }, splitLine: { lineStyle: { color: "rgba(174,194,209,.14)", type: "dashed" } } };
    option.yAxis = { type: "category", inverse: true, data: labels, axisLabel: { color: "#d9e2e9", fontSize: 9, width: 92, overflow: "break", lineHeight: 12, margin: 12, align: "center", formatter: value => wrapAxisLabel(value, 13) }, axisLine: { show: false }, axisTick: { show: false } };
  } else {
    option.grid = { left: 30, right: 16, top: 28, bottom: 58, containLabel: true };
    option.xAxis = {
      type: "category", data: labels, axisTick: { show: false },
      axisLabel: { color: "#d9e2e9", fontSize: 9, interval: 0, rotate: 0, hideOverlap: false, width: 78, overflow: "break", lineHeight: 12, margin: 9, align: "center", formatter: value => wrapAxisLabel(value, 12) },
      axisLine: { lineStyle: { color: "#536575" } }
    };
    option.yAxis = { type: "value", minInterval: 1, axisLabel: { color: "#91a3b1", fontSize: 9 }, splitLine: { lineStyle: { color: "rgba(174,194,209,.14)", type: "dashed" } } };
  }
  option.tooltip = { trigger: "axis", axisPointer: { type: "shadow" }, backgroundColor: "#172632", borderColor: "#536575", textStyle: { color: "#edf3f7", fontSize: 10 }, formatter: params => `${escapeTooltipText(params[0].name)}<br/><b>${escapeTooltipText(params[0].value)}${escapeTooltipText(suffix)}</b>` };
  option.series = [{ type: "bar", data: rows.map(x => x.value), barMaxWidth: horizontal ? 22 : 28, barCategoryGap: "28%", itemStyle: { color, borderRadius: horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0] }, label: { show: true, position: horizontal ? "right" : "top", color: "#edf3f7", fontSize: 9, fontWeight: 700, formatter: p => `${p.value}${suffix}` } }];
  chart.setOption(option, true);
  requestAnimationFrame(() => chart.resize());
}
function renderReason(id, rows) {
  renderBar(id, rows, "#9a7b9d", false);
}
function renderLateChart(items) {
  const chart = getChart("lateChart");
  if (!chart) return;
  const sorted = [...items].sort((a,b) => (b.avgTime || 0) - (a.avgTime || 0)).slice(0, 5);
  if (!sorted.length) {
    chart.clear();
    chart.setOption({ title: { text: "Tidak ada salesman terlambat", left: "center", top: "middle", textStyle: { color: "#c5d1da", fontSize: 11, fontWeight: 500 } } }, true);
    return;
  }
  const option = baseOption();
  option.grid = { left: 42, right: 24, top: 30, bottom: sorted.length > 4 ? 72 : 52, containLabel: true };
  option.xAxis = {
    type: "category", data: sorted.map(x => x.name), axisTick: { show: false },
    axisLabel: { color: "#d9e2e9", fontSize: 9, interval: 0, rotate: 0, width: 78, overflow: "break", lineHeight: 12, margin: 9, align: "center", formatter: value => wrapAxisLabel(value, 12) },
    axisLine: { lineStyle: { color: "#536575" } }
  };
  option.yAxis = {
    type: "value", min: 0,
    axisLabel: { color: "#c5d1da", fontSize: 8, formatter: value => timeLabel(value) },
    splitLine: { lineStyle: { color: "rgba(174,194,209,.14)", type: "dashed" } }
  };
  option.tooltip = { trigger: "axis", backgroundColor: "#172632", borderColor: "#536575", textStyle: { color: "#edf3f7", fontSize: 10 }, formatter: p => {
    const item = sorted[p[0].dataIndex];
    return `${escapeTooltipText(item.name)}<br/>Avg 1st Outlet: <b>${timeLabel(item.avgTime)}</b><br/>Terlambat: <b>${item.lateCount} kali</b>`;
  }};
  option.series = [{
    type: "bar", data: sorted.map(x => x.avgTime || 0), barMaxWidth: 34,
    itemStyle: { color: "#9a6b4e", borderRadius: [6, 6, 0, 0] },
    label: { show: true, position: "top", color: "#edf3f7", fontSize: 8, formatter: p => `${timeLabel(p.value)}\n${sorted[p.dataIndex].lateCount}×` }
  }];
  chart.setOption(option, true);
  requestAnimationFrame(() => chart.resize());
}
function renderEcPc(id, rows) {
  const chart = getChart(id); if (!chart) return;
  const validRows = rows.filter(row => row.pc != null && Number.isFinite(row.pc)).slice(0, 5);
  if (!validRows.length) {
    chart.clear();
    chart.setOption({ title: { text: "Tidak ada data persentase pada filter ini", left: "center", top: "middle", textStyle: { color: "#c5d1da", fontSize: 11, fontWeight: 500 } } }, true);
    return;
  }
  const option = baseOption();
  const labels = validRows.map(x => x.name);
  option.grid = { left: 24, right: 14, top: 28, bottom: 56, containLabel: true };
  option.legend = { show: false };
  option.xAxis = { type: "category", data: labels, axisTick: { show: false }, axisLabel: { color: "#d9e2e9", fontSize: 9, interval: 0, rotate: 0, width: 92, overflow: "break", lineHeight: 12, margin: 9, align: "center", formatter: value => wrapAxisLabel(value, 14) }, axisLine: { lineStyle: { color: "#536575" } } };
  option.yAxis = { type: "value", min: 0, max: 100, axisLabel: { color: "#91a3b1", fontSize: 8, formatter: "{value}%" }, splitLine: { lineStyle: { color: "rgba(174,194,209,.14)", type: "dashed" } } };
  option.tooltip = { trigger: "axis", backgroundColor: "#172632", borderColor: "#536575", textStyle: { color: "#edf3f7", fontSize: 10 }, formatter: params => `${escapeTooltipText(validRows[params[0].dataIndex].name)}<br/><b>${Math.round(params[0].value)}%</b>` };
  option.series = [{
    name: "%PC", type: "bar", data: validRows.map(x => x.pc), barMaxWidth: 34,
    itemStyle: { color: "#b19ce8", borderRadius: [5,5,0,0] },
    label: { show: true, position: "top", color: "#edf3f7", fontSize: 9, fontWeight: 700, formatter: p => p.value == null ? "" : `${Math.round(p.value)}%` }
  }];
  chart.setOption(option, true);
  requestAnimationFrame(() => chart.resize());
}
function renderDashboardCharts(data) {
  renderBar("failedSalesChart", data.failedSales.slice(0, 5), "#d9a16f", false);
  renderBar("underTwoChart", data.underTwo.slice(0, 5), "#7eafe0", false);
  renderReason("reasonChart", data.reasons.slice(0, 5));
  renderBar("effectiveChart", data.effective.slice(0, 5), "#60c69d", false);
  renderEcPc("pcChart", (data.ecPc || []).slice(0, 5));
}
window.addEventListener("resize", () => Object.values(chartInstances).forEach(chart => chart.resize()));
window.RouteCharts = { renderDashboardCharts, renderLateChart };
