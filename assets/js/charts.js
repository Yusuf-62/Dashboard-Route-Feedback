const chartInstances = {};
const chartColors = ["#d49a67", "#79a9d8", "#62c59b", "#b09be7", "#e58d83", "#79c6cd", "#e6bd73"];

function getChart(id) {
  const el = document.getElementById(id);
  if (!el) return null;
  if (!chartInstances[id]) chartInstances[id] = echarts.init(el);
  return chartInstances[id];
}
function baseOption() {
  return {
    animationDuration: 650,
    textStyle: { fontFamily: "DM Sans, sans-serif", color: "#a9b7c3" },
    grid: { left: 42, right: 18, top: 22, bottom: 58, containLabel: true },
    tooltip: { trigger: "axis", backgroundColor: "#1b2a36", borderColor: "#3c5263", textStyle: { color: "#edf2f6", fontSize: 11 } },
    xAxis: { type: "category", axisLabel: { color: "#91a2b1", fontSize: 9, interval: 0, rotate: 0 }, axisLine: { lineStyle: { color: "#354653" } }, axisTick: { show: false } },
    yAxis: { type: "value", minInterval: 1, axisLabel: { color: "#8193a2", fontSize: 9 }, splitLine: { lineStyle: { color: "rgba(145,162,177,.12)", type: "dashed" } } },
    series: []
  };
}
function shortLabel(value, max = 16) { return value && value.length > max ? value.slice(0, max - 1) + "…" : value; }

function renderBar(id, rows, color = chartColors[0], horizontal = true, suffix = "") {
  const chart = getChart(id); if (!chart) return;
  const option = baseOption();
  const labels = rows.map(x => x.name);
  if (horizontal) {
    option.grid = { left: 142, right: 48, top: 12, bottom: 12, containLabel: true };
    option.xAxis = { type: "value", minInterval: 1, axisLabel: { color: "#91a2b1", fontSize: 9 }, splitLine: { lineStyle: { color: "rgba(145,162,177,.12)", type: "dashed" } } };
    option.yAxis = { type: "category", inverse: true, data: labels, axisLabel: { color: "#b7c3cc", fontSize: 10, width: 132, overflow: "break", lineHeight: 13, margin: 12 }, axisLine: { show: false }, axisTick: { show: false } };
  } else {
    option.grid = { left: 42, right: 22, top: 26, bottom: 90, containLabel: true };
    option.xAxis.data = labels;
    option.xAxis.axisLabel = { color: "#b7c3cc", fontSize: 9, interval: 0, rotate: labels.length > 5 ? 28 : 0, hideOverlap: false, width: 95, overflow: "break", lineHeight: 12 };
  }
  option.tooltip = { trigger: "axis", axisPointer: { type: "shadow" }, formatter: params => `${params[0].name}<br/><b>${params[0].value}${suffix}</b>` };
  option.series = [{ type: "bar", data: rows.map(x => x.value), barMaxWidth: 24, barCategoryGap: "28%", itemStyle: { color, borderRadius: horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0] }, label: { show: true, position: horizontal ? "right" : "top", color: "#e6edf2", fontSize: 9, fontWeight: 700 } }];
  chart.setOption(option, true);
  requestAnimationFrame(() => chart.resize());
}
function renderReason(id, rows) {
  // Bar horizontal lebih mudah dibanding pie untuk membandingkan alasan dan nilainya.
  renderBar(id, rows, "#b09be7", true);
}
function renderLateChart(items) {
  const chart = getChart("lateChart");
  if (!chart) return;
  const sorted = [...items].sort((a,b) => (b.avgTime || 0) - (a.avgTime || 0));
  const el = document.getElementById("lateChart");
  if (!sorted.length) {
    chart.clear();
    chart.setOption({ title: { text: "Tidak ada salesman terlambat", left: "center", top: "middle", textStyle: { color: "#91a2b1", fontSize: 11, fontWeight: 500 } } }, true);
    return;
  }
  const rowHeight = 27;
  el.style.height = `${Math.max(210, Math.min(440, sorted.length * rowHeight + 38))}px`;
  const option = baseOption();
  option.grid = { left: 145, right: 82, top: 10, bottom: 12, containLabel: true };
  option.xAxis = { type: "value", min: 0, axisLabel: { color: "#91a2b1", fontSize: 8, formatter: value => {
    const h = Math.floor(value / 3600), m = Math.floor((value % 3600) / 60);
    return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
  }}, axisLine: { lineStyle: { color: "#354653" } }, splitLine: { lineStyle: { color: "rgba(145,162,177,.12)", type: "dashed" } } };
  option.yAxis = { type: "category", inverse: true, data: sorted.map(x => x.name), axisLabel: { color: "#b7c3cc", fontSize: 10, width: 132, overflow: "break", lineHeight: 13 }, axisLine: { show: false }, axisTick: { show: false } };
  option.tooltip = { trigger: "axis", backgroundColor: "#1b2a36", borderColor: "#3c5263", textStyle: { color: "#edf2f6", fontSize: 10 }, formatter: p => {
    const item = sorted[p[0].dataIndex];
    const t = item.avgTime == null ? "—" : (() => { const n=Math.round(item.avgTime), h=Math.floor(n/3600), m=Math.floor(n%3600/60), sec=n%60; return [h,m,sec].map(v=>String(v).padStart(2,"0")).join(":"); })();
    return `${item.name}<br/>Avg 1st Outlet: <b>${t}</b><br/>Terlambat: <b>${item.lateCount} kali</b>`;
  }};
  option.series = [{ type: "bar", data: sorted.map(x => x.avgTime || 0), barMaxWidth: 18, itemStyle: { color: "#d49a67", borderRadius: [0, 5, 5, 0] }, label: { show: true, position: "right", color: "#e6edf2", fontSize: 8, formatter: p => {
    const item = sorted[p.dataIndex], n=Math.round(item.avgTime || 0), h=Math.floor(n/3600), m=Math.floor(n%3600/60), sec=n%60;
    return `${[h,m,sec].map(v=>String(v).padStart(2,"0")).join(":")} · ${item.lateCount}x`;
  }} }];
  chart.setOption(option, true);
  requestAnimationFrame(() => chart.resize());
}
function renderDashboardCharts(data) {
  renderBar("failedSalesChart", data.failedSales.slice(0, 8), "#d49a67", true);
  renderBar("underTwoChart", data.underTwo.slice(0, 8), "#79a9d8", true);
  renderReason("reasonChart", data.reasons.slice(0, 8));
  renderBar("effectiveChart", data.effective.slice(0, 10), "#62c59b", true);
  renderBar("pcChart", data.pc.slice(0, 10), "#b09be7", true, "%");
}
window.addEventListener("resize", () => Object.values(chartInstances).forEach(chart => chart.resize()));
window.RouteCharts = { renderDashboardCharts, renderLateChart };
