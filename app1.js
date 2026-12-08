const GAS_HOST = ["script", "google", "com"].join(".");
const GAS_ID = "AKfycbzvYxupazld-vYigpoNL07gNt-44th1mBHGTyyCMrWmF-5CIiDPjXZBF2S7n6yRAlpo";
const GAS_URL = "https://" + GAS_HOST + "/macros/s/" + GAS_ID + "/exec";

const DEF_HEADER = [
  "各位mBees🐝跑友大家好😁",
  "黎緊星期四晚(日/月/年)係我哋mBees🐝跑團第xx次例跑🏃🏻🏃🏻‍♀️🏃🏻‍♂️，今次同大家返去以下地點打卡，希望到時見到大家",
  "當晚活動如下：",
  "",
  "全城跑團 City Runners",
  "mBees🐝跑團2026年第XX次例跑 （第XX次例跑）詳情：",
  "🗓️ 日期：XXXX年XX月XX日（星期四）",
  "",
  "📍 集合地點：",
  "7:15 Mega Box 8樓 mBees🐝跑團專用更衣室對出近扶手梯位置（集合處告示牌）",
  "",
  "7:30 零碳天地中庭",
  "（跑首會穿着粉紅色T恤或白/粉紅色背心，讓跑友識別）",
  "",
  "🕢 集合及點名時間：",
  "7:15-7:30pm",
  "",
  "⏰ 活動時間：",
  "7:30 pm",
  "熱身+分組+起步前大合照（零碳天地中庭）",
  "",
  "7:50pm",
  "起步",
  "",
  "9:00pm",
  "返到終點 ",
  "Cool Down",
  "",
  "9:10pm",
  "解散",
  "～～～～～～～～～～～～～～～～"
].join("\n");

const DEF_FOOTER = [
  "🔐 寄存位置：",
  "Mega Box 8樓 MBees跑團專用更衣室（請自備掛鎖🔒）",
  "",
  "🚰水機：",
  "1）Mega Box 8樓 MBees跑團專用更衣室外",
  "2）啓德海濱長廊（有水機💦）",
  "",
  "由於近日日夜温差較大🥵🥶，如有需要大家可選擇帶備薄風樓、毛巾抹汗、水樽裝水補充水份。",
  "一齊跑🏃🏻‍♂️🏃🏻‍♀️🏃🏻🐝就係開心🫶🏻",
  "🐝Together Run•Together Fun🐝"
].join("\n");

let events = [];
let editingId = null;
let formIdx = 0;

function resetForm() {
  editingId = null;
  document.getElementById("formTitle").innerText = "➕ 新增路線方案";
  document.getElementById("cancelEditBtn").style.display = "none";
  document.getElementById("saveBtn").innerText = "☁️ 上傳至 Google 雲端";
  document.getElementById("evTitle").value = "";
  document.getElementById("evDate").value = new Date().toISOString().split("T")[0];
  document.getElementById("evMeet").value = "MegaBox 8/F";
  document.getElementById("evHeader").value = DEF_HEADER;
  document.getElementById("evFooter").value = DEF_FOOTER;
  document.getElementById("teamForms").innerHTML = "";
  formIdx = 0;
  addTeamForm("Team A");
  addTeamForm("Team B");
  addTeamForm("Team C");
}

function addTeamForm(defName, data) {
  defName = defName || "";
  data = data || {};
  formIdx++;
  const name = data.name || defName || ("Team " + String.fromCharCode(64 + formIdx));
  const div = document.createElement("div");
  div.className = "t-card";
  div.dataset.oldImg = data.imageUrl || "";
  div.dataset.oldGpx = data.gpxUrl || "";

  const delBtn = formIdx > 1
    ? '<button type="button" class="del" style="padding:2px 6px; font-size:11px;" onclick="this.closest(\'.t-card\').remove()">移除</button>'
    : "";
  const imgHint = data.imageUrl ? '<span style="color:#059669;">(已存舊圖，重選可覆蓋)</span>' : "(選填)";
  const gpxHint = data.gpxUrl ? '<span style="color:#2563eb;">(已存舊檔，重選可覆蓋)</span>' : "(選填)";

  div.innerHTML =
    '<div style="display:flex; justify-content:space-between; align-items:center;">' +
      '<strong style="font-size:13px; color:#059669;">組別 #' + formIdx + '</strong>' + delBtn +
    '</div>' +
    '<div class="row">' +
      '<div style="flex:1"><label>組別</label><input class="f-name" value="' + name + '" /></div>' +
      '<div style="flex:1"><label>距離 (km)</label><input class="f-dist" value="' + (data.dist || "") + '" placeholder="5.46" /></div>' +
    '</div>' +
    '<div class="row">' +
      '<div style="flex:1"><label>配速</label><input class="f-pace" value="' + (data.pace || "") + '" placeholder="7披半～8分披" /></div>' +
      '<div style="flex:1"><label>爬升</label><input class="f-elev" value="' + (data.elev || "") + '" placeholder="↗49m" /></div>' +
    '</div>' +
    '<label>路線描述</label>' +
    '<textarea class="f-route" rows="2" placeholder="綠在觀塘➡️承昌道天橋➡️...">' + (data.route || "") + '</textarea>' +
    '<label>路線截圖 ' + imgHint + '</label>' +
    '<input type="file" class="f-img" accept="image/*" />' +
    '<label>GPX 檔案 ' + gpxHint + '</label>' +
    '<input type="file" class="f-gpx" accept=".gpx" />';

  document.getElementById("teamForms").appendChild(div);
}

function startEdit(id) {
  const ev = events.find(function(x) { return String(x.id) === String(id); });
  if (!ev) return;
  editingId = ev.id;
  document.getElementById("formTitle").innerText = "✏️ 編輯現有路線";
  document.getElementById("cancelEditBtn").style.display = "inline-block";
  document.getElementById("saveBtn").innerText = "💾 更新並儲存修改";
  document.getElementById("evTitle").value = ev.title || "";
  document.getElementById("evDate").value = ev.date || "";
  document.getElementById("evMeet").value = ev.meet || "MegaBox 8/F";
  document.getElementById("evHeader").value = ev.header !== undefined ? ev.header : DEF_HEADER;
  document.getElementById("evFooter").value = ev.footer !== undefined ? ev.footer : DEF_FOOTER;

  document.getElementById("teamForms").innerHTML = "";
  formIdx = 0;
  if (Array.isArray(ev.teams) && ev.teams.length > 0) {
    ev.teams.forEach(function(t) { addTeamForm(t.name, t); });
  } else {
    addTeamForm("Team A");
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}
