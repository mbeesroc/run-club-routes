function toBase64Img(file) {
  return new Promise(function(res) {
    if (!file) return res(null);
    const r = new FileReader();
    r.onload = function(e) {
      const img = new Image();
      img.onload = function() {
        const c = document.createElement("canvas");
        const scale = Math.min(1, 1000 / img.width);
        c.width = img.width * scale;
        c.height = img.height * scale;
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = function() { res(null); };
      img.src = e.target.result;
    };
    r.onerror = function() { res(null); };
    r.readAsDataURL(file);
  });
}

function toTextFile(file) {
  return new Promise(function(res) {
    if (!file) return res(null);
    const r = new FileReader();
    r.onload = function(e) { res(e.target.result); };
    r.onerror = function() { res(null); };
    r.readAsText(file);
  });
}

async function submitEvent() {
  const getVal = function(el, sel) {
    const target = sel ? el.querySelector(sel) : document.getElementById(el);
    return target ? target.value.trim() : "";
  };

  const title = getVal("evTitle");
  if (!title) return alert("請輸入活動名稱！");

  const btn = document.getElementById("saveBtn");
  btn.disabled = true;
  btn.innerText = "⏳ 儲存至雲端中...";

  try {
    const teams = [];
    const cards = document.querySelectorAll("#teamForms .t-card");
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const name = getVal(card, ".f-name");
      const route = getVal(card, ".f-route");
      const dist = getVal(card, ".f-dist");
      const pace = getVal(card, ".f-pace");
      const elev = getVal(card, ".f-elev");
      const imgInput = card.querySelector(".f-img");
      const gpxInput = card.querySelector(".f-gpx");
      const imgFile = imgInput && imgInput.files ? imgInput.files[0] : null;
      const gpxFile = gpxInput && gpxInput.files ? gpxInput.files[0] : null;

      if (!name && !route && !dist && !imgFile && !gpxFile && !card.dataset.oldImg) continue;

      teams.push({
        name: name, dist: dist, pace: pace, elev: elev, route: route,
        imageUrl: card.dataset.oldImg || "",
        gpxUrl: card.dataset.oldGpx || "",
        imgBase64: await toBase64Img(imgFile),
        gpxText: await toTextFile(gpxFile)
      });
    }

    const headerEl = document.getElementById("evHeader");
    const footerEl = document.getElementById("evFooter");

    const payload = {
      password: localStorage.getItem("mbees_admin_pwd") || "",
      action: editingId ? "update" : "create",
      data: {
        id: editingId || Date.now(),
        title: title,
        date: getVal("evDate"),
        meet: getVal("evMeet") || "MegaBox 8/F",
        header: headerEl ? headerEl.value : DEF_HEADER,
        footer: footerEl ? footerEl.value : DEF_FOOTER,
        teams: teams
      }
    };

    await fetch(GAS_URL, { method: "POST", mode: "no-cors", body: JSON.stringify(payload) });

    setTimeout(function() {
      alert(editingId ? "✅ 路線修改已儲存！（若密碼錯誤則不會寫入）" : "✅ 新路線已送出！（若密碼錯誤則不會寫入）");
      resetForm();
      loadEvents();
      btn.disabled = false;
    }, 1500);
  } catch (e) {
    alert("❌ 上傳失敗：" + e.message);
    btn.disabled = false;
    btn.innerText = editingId ? "💾 更新並儲存修改" : "☁️ 上傳至 Google 雲端";
  }
}
async function loadEvents() {
  const st = document.getElementById("status");
  st.innerText = "⏳ 正在從 Google Sheets 讀取路線...";
  try {
    const res = await fetch(GAS_URL);
    events = await res.json();
    st.innerText = "共載入 " + events.length + " 筆雲端路線";
    updateSelectBox();
    render();
  } catch (e) {
    st.innerText = "❌ 讀取失敗，請確認網路或 GAS 權限。";
  }
}

function updateSelectBox() {
  const sel = document.getElementById("routeSelect");
  const curVal = sel.value;
  sel.innerHTML = '<option value="ALL">📂 顯示全部已存路線 (' + events.length + ')</option>';
  events.forEach(function(ev) {
    const opt = document.createElement("option");
    opt.value = ev.id;
    opt.textContent = ev.date + " ｜ " + ev.title;
    sel.appendChild(opt);
  });
  if (Array.from(sel.options).some(function(o) { return o.value === curVal; })) sel.value = curVal;
}

async function delEvent(id) {
  if (!confirm("確定要從 Google Sheets 刪除此路線嗎？")) return;
  await fetch(GAS_URL, {
    method: "POST",
    mode: "no-cors",
    body: JSON.stringify({
      password: localStorage.getItem("mbees_admin_pwd") || "",
      action: "delete",
      id: id
    })
  });
  setTimeout(loadEvents, 1200);
}

function copyWA(id) {
  const ev = events.find(function(x) { return String(x.id) === String(id); });
  if (!ev) return;
  const head = (ev.header !== undefined ? ev.header : DEF_HEADER).trim();
  const foot = (ev.footer !== undefined ? ev.footer : DEF_FOOTER).trim();
  let mid = "";
  (ev.teams || []).forEach(function(t) {
    mid += "*" + t.name + (t.dist ? "（約" + t.dist + "km）" : "") + "*\n";
    if (t.pace) mid += "速度：" + t.pace + "\n";
    if (t.route) mid += "路線：\n" + t.route + "\n";
    if (t.gpxUrl) mid += "📥 GPX下載：" + t.gpxUrl + "\n";
    mid += "\n";
  });
  navigator.clipboard.writeText(head + "\n\n" + mid.trim() + "\n\n" + foot).then(function() {
    alert("📋 已複製完整 WhatsApp 活動文案（含頁首、路線與頁尾）！");
  });
}

function openModal(src) {
  document.getElementById("mImg").src = src;
  document.getElementById("modal").style.display = "flex";
}

function render() {
  const kw = document.getElementById("kw").value.toLowerCase();
  const selId = document.getElementById("routeSelect").value;
  const list = document.getElementById("list");
  list.innerHTML = "";

  events
    .filter(function(ev) { return selId === "ALL" || String(ev.id) === String(selId); })
    .filter(function(ev) { return JSON.stringify(ev).toLowerCase().includes(kw); })
    .forEach(function(ev) {
      const box = document.createElement("div");
      box.className = "box";

      const headerRow = document.createElement("div");
      headerRow.style.cssText = "display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap;";

      const infoDiv = document.createElement("div");
      const h3 = document.createElement("h3");
      h3.style.margin = "0";
      h3.innerText = ev.title;
      const meta = document.createElement("div");
      meta.style.cssText = "font-size:13px; color:#64748b; margin-top:4px;";
      meta.innerText = "📅 " + ev.date + " ｜ 📍 集合：" + ev.meet;
      infoDiv.appendChild(h3);
      infoDiv.appendChild(meta);

      const btnGroup = document.createElement("div");
      btnGroup.style.cssText = "display:flex; gap:6px;";

      const btnCopy = document.createElement("button");
      btnCopy.className = "out";
      btnCopy.innerText = "📋 複製文案";
      btnCopy.onclick = function() { copyWA(ev.id); };

      const btnEdit = document.createElement("button");
      btnEdit.className = "edit admin-only";
      btnEdit.innerText = "✏️ 編輯";
      btnEdit.onclick = function() { startEdit(ev.id); };

      const btnDel = document.createElement("button");
      btnDel.className = "del admin-only";
      btnDel.innerText = "刪除";
      btnDel.onclick = function() { delEvent(ev.id); };

      btnGroup.appendChild(btnCopy);
      btnGroup.appendChild(btnEdit);
      btnGroup.appendChild(btnDel);
      headerRow.appendChild(infoDiv);
      headerRow.appendChild(btnGroup);
      box.appendChild(headerRow);

      const grid = document.createElement("div");
      grid.className = "grid";

      (ev.teams || []).forEach(function(t) {
        const card = document.createElement("div");
        card.className = "t-card";

        const topRow = document.createElement("div");
        topRow.style.cssText = "display:flex; justify-content:space-between;";
        const strongName = document.createElement("strong");
        strongName.innerText = t.name;
        const spanStat = document.createElement("span");
        spanStat.style.cssText = "color:#059669; font-weight:600;";
        spanStat.innerText = (t.dist ? t.dist + " km" : "") + " " + (t.elev || "");
        topRow.appendChild(strongName);
        topRow.appendChild(spanStat);
        card.appendChild(topRow);

        const paceDiv = document.createElement("div");
        paceDiv.style.cssText = "font-size:13px; color:#475569;";
        paceDiv.innerText = "⚡ 速度：" + (t.pace || "未標註");
        card.appendChild(paceDiv);

        const routeDiv = document.createElement("div");
        routeDiv.className = "route-txt";
        routeDiv.innerText = t.route || "";
        card.appendChild(routeDiv);

        if (t.gpxUrl) {
          const link = document.createElement("a");
          link.className = "gpx-link";
          link.href = t.gpxUrl;
          link.target = "_blank";
          link.innerText = "📥 下載 " + t.name + ".gpx 軌跡檔";
          card.appendChild(link);
        }

        if (t.imageUrl) {
          const img = document.createElement("img");
          img.className = "preview-img";
          img.src = t.imageUrl;
          img.alt = t.name;
          img.onclick = function() { openModal(t.imageUrl); };
          card.appendChild(img);
        }

        grid.appendChild(card);
      });

      box.appendChild(grid);
      list.appendChild(box);
    });
}

function applyAdminUI() {
  const pwd = localStorage.getItem("mbees_admin_pwd");
  const wrap = document.getElementById("mainWrap");
  const btn = document.getElementById("authBtn");
  if (pwd) {
    document.body.classList.add("is-admin");
    wrap.classList.remove("viewer-only");
    btn.innerText = "🔓 登出幹事";
  } else {
    document.body.classList.remove("is-admin");
    wrap.classList.add("viewer-only");
    btn.innerText = "🔐 幹事登入";
  }
}

function toggleAdmin() {
  const cur = localStorage.getItem("mbees_admin_pwd");
  if (cur) {
    localStorage.removeItem("mbees_admin_pwd");
    alert("已登出幹事模式");
  } else {
    const input = prompt("請輸入 mBees 幹事管理密碼：");
    if (input) localStorage.setItem("mbees_admin_pwd", input.trim());
  }
  applyAdminUI();
}

resetForm();
loadEvents();
applyAdminUI();
