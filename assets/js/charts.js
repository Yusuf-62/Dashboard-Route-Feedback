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
    textStyle: { fontFamily: "Inter, sans-serif", color: "#79685d" },
    grid: { left: 42, right: 18, top: 22, bottom: 58, containLabel: true },
    tooltip: { trigger: "axis", backgroundColor: "#fffdfa", borderColor: "#d7c4b5", textStyle: { color: "#493326", fontSize: 11 } },
    xAxis: { type: "category", axisLabel: { color: "#79685d", fontSize: 9, interval: 0, rotate: 0 }, axisLine: { lineStyle: { color: "#ddcbbc" } }, axisTick: { show: false } },
    yAxis: { type: "value", minInterval: 1, axisLabel: { color: "#99877a", fontSize: 9 }, splitLine: { lineStyle: { color: "rgba(111,70,49,.12)", type: "dashed" } } },
    series: []
  };
}
function shortLabel(value, max = 16) { return value && value.length > max ? value.slice(0, max - 1) + "…" : value; }


function timeLabel(seconds) {
  const n = Math.max(0, Math.round(seconds || 0));
  const h = Math.floor(n / 3600), m = Math.floor((n % 3600) / 60), s = n % 60;
  return [h,m,s].map(v => String(v).padStart(2,"0")).join(":");
}
function renderBar(id, rows, color = chartColors[0], horizontal = false, suffix = "") {
  const chart = getChart(id); if (!chart) return;
  if (!rows.length) {
    chart.clear();
    chart.setOption({ title: { text: "Tidak ada data pada filter ini", left: "center", top: "middle", textStyle: { color: "#79685d", fontSize: 11, fontWeight: 500 } } }, true);
    return;
  }
  const option = baseOption();
  const labels = rows.map(x => x.name);
  if (horizontal) {
    option.grid = { left: 112, right: 38, top: 12, bottom: 12, containLabel: true };
    option.xAxis = { type: "value", minInterval: 1, axisLabel: { color: "#79685d", fontSize: 9 }, splitLine: { lineStyle: { color: "rgba(111,70,49,.12)", type: "dashed" } } };
    option.yAxis = { type: "category", inverse: true, data: labels, axisLabel: { color: "#514239", fontSize: 9, width: 104, overflow: "break", lineHeight: 12, margin: 9 }, axisLine: { show: false }, axisTick: { show: false } };
  } else {
    option.grid = { left: 38, right: 18, top: 28, bottom: labels.length > 5 ? 92 : 66, containLabel: true };
    option.xAxis = {
      type: "category", data: labels, axisTick: { show: false },
      axisLabel: { color: "#514239", fontSize: 9, interval: 0, rotate: labels.length > 5 ? 28 : 0, hideOverlap: false, width: 88, overflow: "break", lineHeight: 12, margin: 11 },
      axisLine: { lineStyle: { color: "#ddcbbc" } }
    };
    option.yAxis = { type: "value", minInterval: 1, axisLabel: { color: "#99877a", fontSize: 9 }, splitLine: { lineStyle: { color: "rgba(111,70,49,.12)", type: "dashed" } } };
  }
  option.tooltip = { trigger: "axis", axisPointer: { type: "shadow" }, backgroundColor: "#fffdfa", borderColor: "#d7c4b5", textStyle: { color: "#493326", fontSize: 10 }, formatter: params => `${escapeTooltipText(params[0].name)}<br/><b>${escapeTooltipText(params[0].value)}${escapeTooltipText(suffix)}</b>` };
  option.series = [{ type: "bar", data: rows.map(x => x.value), barMaxWidth: horizontal ? 22 : 28, barCategoryGap: "28%", itemStyle: { color, borderRadius: horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0] }, label: { show: true, position: horizontal ? "right" : "top", color: "#493326", fontSize: 9, fontWeight: 700, formatter: p => `${p.value}${suffix}` } }];
  chart.setOption(option, true);
  requestAnimationFrame(() => chart.resize());
}
function renderReason(id, rows) {
  renderBar(id, rows, "#9a7b9d", true);
}
function renderLateChart(items) {
  const chart = getChart("lateChart");
  if (!chart) return;
  const sorted = [...items].sort((a,b) => (b.avgTime || 0) - (a.avgTime || 0));
  if (!sorted.length) {
    chart.clear();
    chart.setOption({ title: { text: "Tidak ada salesman terlambat", left: "center", top: "middle", textStyle: { color: "#79685d", fontSize: 11, fontWeight: 500 } } }, true);
    return;
  }
  const option = baseOption();
  option.grid = { left: 42, right: 24, top: 30, bottom: sorted.length > 4 ? 82 : 58, containLabel: true };
  option.xAxis = {
    type: "category", data: sorted.map(x => x.name), axisTick: { show: false },
    axisLabel: { color: "#514239", fontSize: 9, interval: 0, rotate: sorted.length > 3 ? 25 : 0, width: 100, overflow: "break", lineHeight: 12, margin: 10 },
    axisLine: { lineStyle: { color: "#ddcbbc" } }
  };
  option.yAxis = {
    type: "value", min: 0,
    axisLabel: { color: "#79685d", fontSize: 8, formatter: value => timeLabel(value) },
    splitLine: { lineStyle: { color: "rgba(111,70,49,.12)", type: "dashed" } }
  };
  option.tooltip = { trigger: "axis", backgroundColor: "#fffdfa", borderColor: "#d7c4b5", textStyle: { color: "#493326", fontSize: 10 }, formatter: p => {
    const item = sorted[p[0].dataIndex];
    return `${escapeTooltipText(item.name)}<br/>Avg 1st Outlet: <b>${timeLabel(item.avgTime)}</b><br/>Terlambat: <b>${item.lateCount} kali</b>`;
  }};
  option.series = [{
    type: "bar", data: sorted.map(x => x.avgTime || 0), barMaxWidth: 34,
    itemStyle: { color: "#9a6b4e", borderRadius: [6, 6, 0, 0] },
    label: { show: true, position: "top", color: "#493326", fontSize: 8, formatter: p => `${timeLabel(p.value)}\n${sorted[p.dataIndex].lateCount}×` }
  }];
  chart.setOption(option, true);
  requestAnimationFrame(() => chart.resize());
}
function renderEcPc(id, rows) {
  const chart = getChart(id); if (!chart) return;
  if (!rows.length) {
    chart.clear();
    chart.setOption({ title: { text: "Tidak ada data pada filter ini", left: "center", top: "middle", textStyle: { color: "#79685d", fontSize: 11, fontWeight: 500 } } }, true);
    return;
  }
  const option = baseOption();
  const labels = rows.map(x => x.name);
  option.grid = { left: 42, right: 42, top: 30, bottom: labels.length > 4 ? 96 : 70, containLabel: true };
  option.legend = { top: 2, right: 8, textStyle: { color: "#79685d", fontSize: 9 }, itemWidth: 10, itemHeight: 8 };
  option.xAxis = { type: "category", data: labels, axisTick: { show: false }, axisLabel: { color: "#514239", fontSize: 9, interval: 0, rotate: labels.length > 4 ? 22 : 0, width: 115, overflow: "break", lineHeight: 12 }, axisLine: { lineStyle: { color: "#ddcbbc" } } };
  option.yAxis = [
    { type: "value", name: "EC", nameTextStyle: { color: "#79685d", fontSize: 8 }, axisLabel: { color: "#99877a", fontSize: 8 }, splitLine: { lineStyle: { color: "rgba(111,70,49,.12)", type: "dashed" } } },
    { type: "value", name: "PC (%)", nameTextStyle: { color: "#79685d", fontSize: 8 }, axisLabel: { color: "#99877a", fontSize: 8, formatter: "{value}%" }, splitLine: { show: false } }
  ];
  option.tooltip = { trigger: "axis", axisPointer: { type: "shadow" }, backgroundColor: "#fffdfa", borderColor: "#d7c4b5", textStyle: { color: "#493326", fontSize: 10 } };
  option.series = [
    { name: "EC", type: "bar", yAxisIndex: 0, data: rows.map(x => x.ec), barMaxWidth: 24, itemStyle: { color: "#739b78", borderRadius: [5,5,0,0] }, label: { show: true, position: "top", color: "#493326", fontSize: 8, formatter: p => p.value == null ? "" : Math.round(p.value) } },
    { name: "PC", type: "bar", yAxisIndex: 1, data: rows.map(x => x.pc), barMaxWidth: 24, itemStyle: { color: "#9a7b9d", borderRadius: [5,5,0,0] }, label: { show: true, position: "top", color: "#493326", fontSize: 8, formatter: p => p.value == null ? "" : `${Math.round(p.value)}%` } }
  ];
  chart.setOption(option, true);
  requestAnimationFrame(() => chart.resize());
}
function renderDashboardCharts(data) {
  renderBar("failedSalesChart", data.failedSales.slice(0, 8), "#9a6b4e", false);
  renderBar("underTwoChart", data.underTwo.slice(0, 8), "#668eae", true);
  renderReason("reasonChart", data.reasons.slice(0, 8));
  renderBar("effectiveChart", data.effective.slice(0, 10), "#739b78", false);
  renderEcPc("pcChart", data.ecPc || []);
}
window.addEventListener("resize", () => Object.values(chartInstances).forEach(chart => chart.resize()));
window.RouteCharts = { renderDashboardCharts, renderLateChart };
