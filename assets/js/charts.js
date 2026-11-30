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
function renderBar(id, rows, color = chartColors[0], horizontal = false, suffix = "") {
  const chart = getChart(id); if (!chart) return;
  const option = baseOption();
  option.grid = horizontal ? { left: 112, right: 30, top: 16, bottom: 18, containLabel: true } : { left: 42, right: 18, top: 24, bottom: 82, containLabel: true };
  if (horizontal) {
    option.xAxis = { type: "value", minInterval: 1, axisLabel: { color: "#91a2b1", fontSize: 9 }, splitLine: { lineStyle: { color: "rgba(145,162,177,.12)", type: "dashed" } } };
    option.yAxis = { type: "category", inverse: true, data: rows.map(x => x.name), axisLabel: { color: "#b7c3cc", fontSize: 9, width: 105, overflow: "truncate" }, axisLine: { show: false }, axisTick: { show: false } };
  } else {
    option.xAxis.data = rows.map(x => shortLabel(x.name, 13));
    option.xAxis.axisLabel.rotate = rows.length > 5 ? 38 : 0;
    option.xAxis.axisLabel.fontSize = 9;
    option.xAxis.axisLabel.interval = 0;
  }
  option.tooltip.formatter = params => `${params[0].name}<br/><b>${params[0].value}${suffix}</b>`;
  option.series = [{ type: "bar", data: rows.map(x => x.value), barMaxWidth: 28, itemStyle: { color, borderRadius: horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0] }, label: { show: true, position: horizontal ? "right" : "top", color: "#e6edf2", fontSize: 10, fontWeight: 700 } }];
  chart.setOption(option, true);
}
function renderReason(id, rows) {
  const chart = getChart(id); if (!chart) return;
  chart.setOption({
    animationDuration: 650,
    tooltip: { trigger: "item", backgroundColor: "#1b2a36", borderColor: "#3c5263", textStyle: { color: "#edf2f6" }, formatter: p => `${p.name}<br/><b>${p.value}</b> (${p.percent}%)` },
    legend: { bottom: 0, type: "scroll", textStyle: { color: "#91a2b1", fontSize: 9 }, pageTextStyle: { color: "#91a2b1" } },
    series: [{ type: "pie", radius: ["42%", "72%"], center: ["50%", "44%"], avoidLabelOverlap: true, itemStyle: { borderColor: "#131f2a", borderWidth: 3 }, label: { color: "#dce5eb", fontSize: 9, formatter: p => p.percent > 7 ? `${p.percent}%` : "" }, data: rows.map((r, i) => ({ name: r.name, value: r.value, itemStyle: { color: chartColors[i % chartColors.length] } })) }]
  }, true);
}
function renderFirstOutletChart(items) {
  const chart = getChart("lateChart");
  const el = document.getElementById("lateChart");
  if (!chart || !el) return;
  const rows = [...items].filter(x => x.firstTime != null).sort((a,b) =>
    String(a.dayLabel).localeCompare(String(b.dayLabel)) || a.name.localeCompare(b.name));
  if (!rows.length) {
    chart.clear();
    chart.setOption({ title: { text: "Tidak ada data 1st Outlet", left: "center", top: "middle",
      textStyle: { color: "#8d7669", fontSize: 11, fontWeight: 500 } } }, true);
    return;
  }
  const fmt = value => {
    const n = Math.round(value), h = Math.floor(n/3600), m = Math.floor(n%3600/60), sec = n%60;
    return [h,m,sec].map(v=>String(v).padStart(2,"0")).join(":");
  };
  const option = baseOption();
  option.grid = { left: 42, right: 20, top: 26, bottom: rows.length > 8 ? 68 : 52, containLabel: true };
  option.xAxis = {
    type: "category",
    data: rows.map(x => `${x.dayLabel}\n${x.name}`),
    axisLabel: { color: "#5c463a", fontSize: rows.length > 12 ? 7 : 8, interval: 0, lineHeight: 10,
      formatter: value => value.split("\n").map((v,i)=>i===1 && v.length>13 ? v.slice(0,12)+"…" : v).join("\n") },
    axisLine: { lineStyle: { color: "#d8c8bd" } }, axisTick: { show: false }
  };
  option.yAxis = { type: "value", min: 0, axisLabel: { color: "#8a7467", fontSize: 8,
    formatter: v => `${String(Math.floor(v/3600)).padStart(2,"0")}:${String(Math.floor(v%3600/60)).padStart(2,"0")}` },
    splitLine: { lineStyle: { color: "#eee7e2" } } };
  option.tooltip = { trigger: "axis", backgroundColor: "#fffaf6", borderColor: "#b88c72",
    textStyle: { color: "#49352a", fontSize: 10 }, formatter: p => {
      const r = rows[p[0].dataIndex];
      return `${r.dayLabel} · ${r.name}<br/>1st Outlet: <b>${fmt(r.firstTime)}</b><br/>${r.isLate ? "Terlambat" : "Tepat waktu"}`;
    }};
  option.series = [{ type: "bar", data: rows.map(x => ({ value: x.firstTime,
    itemStyle: { color: x.isLate ? "#9a684d" : "#d2a27f", borderRadius: [4,4,0,0] } })),
    barMaxWidth: 24, label: { show: true, position: "top", color: "#5b4031", fontSize: 8,
      formatter: p => fmt(p.value) } }];
  chart.setOption(option, true);
  chart.resize();
}
function renderDashboardCharts(data) {
  renderBar("failedSalesChart", data.failedSales.slice(0, 8), "#9a684d", false);
  renderBar("underTwoChart", data.underTwo.slice(0, 8), "#9a684d", true);
  renderBar("reasonChart", data.reasons.slice(0, 8), "#9a684d", true);
  renderBar("effectiveChart", data.effective.slice(0, 10), "#9a684d", false);
  renderBar("pcChart", data.pc.slice(0, 10), "#9a684d", false, "%");
}
window.addEventListener("resize", () => Object.values(chartInstances).forEach(chart => chart.resize()));
window.RouteCharts = { renderDashboardCharts, renderFirstOutletChart };
