/* StockFlow is a browser-only assessment demo. It uses localStorage, not production authentication or a server database. */
(() => {
  const KEY = "stockflow.mvp.v1";
  const app = document.getElementById("app");
  const toastEl = document.getElementById("toast");
  let toastTimer;
  let state = load();
  let page = "dashboard";
  let search = "";

  function fresh() { return { users: [], orgs: [], products: [], settings: {}, currentUserId: null }; }
  function load() { try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return fresh(); } }
  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
  function uid() { return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`; }
  function esc(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c])); }
  function money(n) { return new Intl.NumberFormat(undefined, { style:"currency", currency:"USD", maximumFractionDigits:2 }).format(Number(n) || 0); }
  function currentUser() { return state.users.find(u => u.id === state.currentUserId); }
  function org() { const u = currentUser(); return u && state.orgs.find(o => o.id === u.orgId); }
  function products() { const u = currentUser(); return u ? state.products.filter(p => p.orgId === u.orgId) : []; }
  function threshold(p) { const n = p.lowStockThreshold === "" || p.lowStockThreshold == null ? (state.settings[org()?.id]?.threshold ?? 5) : Number(p.lowStockThreshold); return Number.isFinite(n) ? n : 5; }
  function stockState(p) { if (Number(p.quantity) === 0) return "out"; return Number(p.quantity) <= threshold(p) ? "low" : "ok"; }
  function statusLabel(s) { return s === "out" ? "Out of stock" : s === "low" ? "Low stock" : "In stock"; }
  function toast(message) { toastEl.textContent = message; toastEl.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2500); }
  function icon(name) { return ({ grid:"▦", box:"▣", gear:"⚙", plus:"＋", search:"⌕", trend:"↗", alert:"!", check:"✓", logout:"↪", close:"×" })[name] || "·"; }
  function brand() { return `<div class="brand"><span class="brand-mark">${icon("box")}</span><span class="brand-name">stockflow</span></div>`; }

  function renderAuth(mode = "login") {
    const signup = mode === "signup";
    app.innerHTML = `<section class="auth-shell"><div class="auth-visual">${brand()}<div class="auth-copy"><div class="eyebrow">Inventory, in focus</div><h1>A clearer view of what you have.</h1><p>Keep your products organized, your stock levels visible, and your next decision simple.</p></div><div class="auth-foot">StockFlow · a simple inventory workspace</div></div><div class="auth-main"><div class="auth-card"><h2>${signup ? "Create your workspace" : "Welcome back"}</h2><p class="auth-sub">${signup ? "Start keeping your inventory in order." : "Sign in to your inventory workspace."}</p><form id="auth-form">${signup ? `<div class="field"><label for="org-name">Organization name</label><input id="org-name" name="orgName" required placeholder="e.g. Northstar Supply" /></div>` : ""}<div class="field"><label for="email">Email address</label><input id="email" name="email" type="email" required autocomplete="email" placeholder="you@company.com" /></div><div class="field"><label for="password">Password</label><input id="password" name="password" type="password" minlength="6" required autocomplete="${signup ? "new-password" : "current-password"}" placeholder="At least 6 characters" /></div>${signup ? `<div class="field"><label for="confirm">Confirm password</label><input id="confirm" name="confirm" type="password" required autocomplete="new-password" placeholder="Enter password again" /></div>` : ""}<button class="primary full" type="submit">${signup ? "Create account" : "Sign in"}</button></form><p class="auth-switch">${signup ? "Already have a workspace?" : "New to StockFlow?"} <button class="link-button" id="switch-auth">${signup ? "Sign in" : "Create an account"}</button></p><div class="demo-box"><strong>Want a quick look around?</strong><p>Open a sample workspace with example products. Your demo changes stay in this browser.</p><button class="secondary full" id="demo-login">Explore demo workspace</button></div></div></div></section>`;
    document.getElementById("switch-auth").onclick = () => renderAuth(signup ? "login" : "signup");
    document.getElementById("demo-login").onclick = enterDemo;
    document.getElementById("auth-form").onsubmit = e => {
      e.preventDefault(); const data = new FormData(e.currentTarget); const email = String(data.get("email")).trim().toLowerCase(); const password = String(data.get("password"));
      if (signup) {
        if (password !== data.get("confirm")) return toast("Passwords do not match.");
        if (state.users.some(u => u.email === email)) return toast("An account with that email already exists.");
        const organization = { id:uid(), name:String(data.get("orgName")).trim() };
        const user = { id:uid(), email, password, orgId:organization.id };
        state.orgs.push(organization); state.users.push(user); state.settings[organization.id] = { threshold:5 }; state.currentUserId = user.id; save(); page = "dashboard"; render(); toast("Workspace created. Welcome to StockFlow.");
      } else {
        const user = state.users.find(u => u.email === email && u.password === password);
        if (!user) return toast("Email or password is incorrect.");
        state.currentUserId = user.id; save(); page = "dashboard"; render();
      }
    };
  }

  function seedDemo() {
    const demoEmail = "demo@stockflow.local";
    let user = state.users.find(u => u.email === demoEmail);
    if (!user) {
      const organization = { id:"stockflow-demo-org", name:"Northstar Supply" };
      user = { id:"stockflow-demo-user", email:demoEmail, password:"demo-only", orgId:organization.id };
      state.orgs = state.orgs.filter(o => o.id !== organization.id); state.orgs.push(organization); state.users = state.users.filter(u => u.id !== user.id); state.users.push(user); state.settings[organization.id] = { threshold:5 };
      const demoProducts = [
        ["Wireless keyboard","ACC-1048","A compact keyboard with quiet keys.",18,42,79,8],
        ["Desk lamp","HOM-2081","Adjustable warm LED task lamp.",4,21.5,39,6],
        ["Notebook set","STN-3102","Three-pack, dotted pages.",32,5.75,12,""],
        ["USB-C hub","ACC-1150","Seven-port aluminum hub.",2,28,54,5],
        ["Canvas tote","APP-4407","Reusable natural cotton tote.",0,7.5,18,3],
        ["Ceramic mug","HOM-2214","Matte stoneware, 12 oz.",14,6,16,5]
      ];
      state.products = state.products.filter(p => p.orgId !== organization.id).concat(demoProducts.map(([name,sku,description,quantity,costPrice,sellingPrice,lowStockThreshold]) => ({ id:uid(),orgId:organization.id,name,sku,description,quantity,costPrice,sellingPrice,lowStockThreshold,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString() })));
    }
    state.currentUserId = user.id; save(); page = "dashboard"; render();
  }
  function enterDemo() { seedDemo(); }

  function shell(content) {
    const user=currentUser(), organization=org();
    app.innerHTML = `<div class="app-shell"><aside class="sidebar">${brand()}<div class="side-label">Workspace</div><nav class="nav"><button data-page="dashboard" class="${page === "dashboard" ? "active" : ""}"><span class="nav-icon">${icon("grid")}</span><span class="nav-text">Dashboard</span></button><button data-page="products" class="${page === "products" ? "active" : ""}"><span class="nav-icon">${icon("box")}</span><span class="nav-text">Products</span></button><button data-page="settings" class="${page === "settings" ? "active" : ""}"><span class="nav-icon">${icon("gear")}</span><span class="nav-text">Settings</span></button></nav><div class="sidebar-bottom"><div class="org-card"><div class="avatar">${esc((organization?.name||"S").slice(0,1).toUpperCase())}</div><div><strong>${esc(organization?.name)}</strong><small>${esc(user?.email)}</small></div></div></div></aside><section class="main"><header class="topbar"><div class="crumb">Workspace <span style="color:#c0c9c2"> / </span> ${page[0].toUpperCase()+page.slice(1)}</div><div class="top-right"><span class="top-date">${new Intl.DateTimeFormat(undefined,{weekday:"short",month:"short",day:"numeric",year:"numeric"}).format(new Date())}</span><button class="ghost" id="logout">${icon("logout")} Sign out</button></div></header><div class="content">${content}</div></section></div>`;
    app.querySelectorAll("[data-page]").forEach(btn => btn.onclick = () => { page=btn.dataset.page; search=""; render(); });
    document.getElementById("logout").onclick = () => { state.currentUserId=null; save(); renderAuth(); };
  }

  function dashboard() {
    const list=products(), low=list.filter(p=>["low","out"].includes(stockState(p))), units=list.reduce((a,p)=>a+Number(p.quantity),0), value=list.reduce((a,p)=>a+Number(p.quantity)*Number(p.costPrice||0),0);
    const recent=[...list].sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt)).slice(0,5);
    const tableRows=recent.length?recent.map(p=>`<tr><td><div class="product-name">${esc(p.name)}</div><div class="product-sub">${esc(p.sku)}</div></td><td>${Number(p.quantity)}</td><td><span class="badge ${stockState(p)}">${statusLabel(stockState(p))}</span></td><td>${money(p.sellingPrice)}</td></tr>`).join(""):`<tr><td colspan="4"><div class="empty"><div class="empty-icon">▣</div>No products yet. Add your first item to get started.</div></td></tr>`;
    const lowItems=low.length?low.slice(0,5).map(p=>`<div class="low-item"><div><strong>${esc(p.name)}</strong><small>${esc(p.sku)} · Threshold ${threshold(p)}</small></div><span class="qty-warn">${Number(p.quantity)} left</span></div>`).join(""):`<div class="empty"><div class="empty-icon">✓</div>Everything is looking healthy.<br>No low stock items right now.</div>`;
    shell(`<div class="page-heading"><div><h1>Good ${new Date().getHours()<12?"morning":new Date().getHours()<18?"afternoon":"evening"}, ${esc((currentUser()?.email.split("@")[0]||"there").split(/[._-]/)[0])}.</h1><p>Here’s what’s happening with your inventory today.</p></div><div class="actions"><button class="primary" id="add-product">${icon("plus")} Add product</button></div></div><section class="stats"><article class="stat-card"><div class="stat-top">Total products <span class="stat-icon">${icon("box")}</span></div><div class="stat-value">${list.length}</div><div class="stat-note">Active products in your workspace</div></article><article class="stat-card"><div class="stat-top">Units on hand <span class="stat-icon">▤</span></div><div class="stat-value">${units.toLocaleString()}</div><div class="stat-note">Across all ${list.length} products</div></article><article class="stat-card"><div class="stat-top">Inventory cost value <span class="stat-icon">${icon("trend")}</span></div><div class="stat-value">${money(value)}</div><div class="stat-note">Based on cost price and current stock</div></article></section><section class="dashboard-grid"><article class="panel"><div class="panel-head"><h3>Recently updated</h3><button class="link-button" id="view-all">View all products →</button></div><div class="table-wrap"><table class="table"><thead><tr><th>Product</th><th>Quantity</th><th>Status</th><th>Price</th></tr></thead><tbody>${tableRows}</tbody></table></div></article><article class="panel"><div class="panel-head"><h3>Needs attention</h3><span>${low.length} ${low.length===1?"item":"items"}</span></div><div class="panel-body"><div class="low-list">${lowItems}</div></div></article></section>`);
    document.getElementById("add-product").onclick=()=>openProduct(); document.getElementById("view-all").onclick=()=>{page="products";render();};
  }

  function productRow(p) {
    const s=stockState(p);
    return `<tr><td><div class="product-name">${esc(p.name)}</div><div class="product-sub">${esc(p.description||"No description")}</div></td><td>${esc(p.sku)}</td><td><strong>${Number(p.quantity)}</strong></td><td><span class="badge ${s}">${statusLabel(s)}</span></td><td>${money(p.sellingPrice)}</td><td><div class="row-actions"><button class="icon-btn" title="Edit ${esc(p.name)}" data-edit="${esc(p.id)}">✎</button><button class="icon-btn" title="Adjust stock for ${esc(p.name)}" data-adjust="${esc(p.id)}">±</button><button class="icon-btn" title="Delete ${esc(p.name)}" data-delete="${esc(p.id)}">×</button></div></td></tr>`;
  }
  function productsPage() {
    const list=products().filter(p=>`${p.name} ${p.sku}`.toLowerCase().includes(search.toLowerCase()));
    shell(`<div class="page-heading"><div><h1>Products</h1><p>Manage your catalog and keep stock levels up to date.</p></div><div class="actions"><button class="primary" id="add-product">${icon("plus")} Add product</button></div></div><div class="toolbar"><div class="search"><input id="search-products" placeholder="Search by product name or SKU" value="${esc(search)}" /></div></div><article class="panel table-panel"><div class="panel-head"><h3>All products</h3><span>${list.length} ${list.length===1?"product":"products"}</span></div><div class="table-wrap"><table class="table"><thead><tr><th>Product</th><th>SKU</th><th>On hand</th><th>Status</th><th>Selling price</th><th>Actions</th></tr></thead><tbody>${list.length?list.map(productRow).join(""):`<tr><td colspan="6"><div class="empty"><div class="empty-icon">⌕</div>${search?"No matching products found.":"Your catalog is empty. Add a product to get started."}</div></td></tr>`}</tbody></table></div></article>`);
    document.getElementById("add-product").onclick=()=>openProduct();
    const input=document.getElementById("search-products"); input.oninput=e=>{search=e.target.value; const pos=input.selectionStart; productsPage(); document.getElementById("search-products").focus(); document.getElementById("search-products").setSelectionRange(pos,pos);};
    app.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>openProduct(b.dataset.edit));
    app.querySelectorAll("[data-adjust]").forEach(b=>b.onclick=()=>openAdjust(b.dataset.adjust));
    app.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteProduct(b.dataset.delete));
  }
  function settingsPage() {
    const value=state.settings[org().id]?.threshold ?? 5;
    shell(`<div class="page-heading"><div><h1>Settings</h1><p>Set sensible defaults for your inventory workspace.</p></div></div><article class="panel settings-card"><h3>Inventory defaults</h3><p>Products without a custom stock threshold use this value when marked low.</p><form id="settings-form"><div class="field setting-row"><label for="default-threshold">Default low stock threshold</label><input id="default-threshold" type="number" min="0" step="1" value="${value}" required /><small style="color:var(--muted);font-size:10px">A product is low stock when quantity is at or below this number.</small></div><div class="setting-save"><small>Settings apply to ${esc(org().name)}.</small><button class="primary">Save settings</button></div></form></article>`);
    document.getElementById("settings-form").onsubmit=e=>{e.preventDefault();const n=Number(document.getElementById("default-threshold").value);if(!Number.isInteger(n)||n<0)return toast("Enter a whole number of 0 or higher.");state.settings[org().id]={threshold:n};save();render();toast("Settings saved.");};
  }
  function render() { if (!currentUser()) return renderAuth(); if (page === "products") return productsPage(); if (page === "settings") return settingsPage(); return dashboard(); }

  function openProduct(id) {
    const old=products().find(p=>p.id===id);
    const backdrop=document.createElement("div"); backdrop.className="modal-backdrop";
    backdrop.innerHTML=`<section class="modal" role="dialog" aria-modal="true" aria-labelledby="product-modal-title"><div class="modal-head"><h2 id="product-modal-title">${old?"Edit product":"Add a product"}</h2><button class="icon-btn" id="close-modal" aria-label="Close">×</button></div><form id="product-form"><div class="modal-body"><div class="form-grid"><div class="field"><label for="p-name">Product name *</label><input id="p-name" name="name" required maxlength="100" value="${esc(old?.name)}" placeholder="e.g. Wireless keyboard" /></div><div class="field"><label for="p-sku">SKU *</label><input id="p-sku" name="sku" required maxlength="60" value="${esc(old?.sku)}" placeholder="e.g. ACC-1048" /></div><div class="field"><label for="p-quantity">Quantity on hand *</label><input id="p-quantity" name="quantity" type="number" min="0" step="1" required value="${old?Number(old.quantity):0}" /></div><div class="field"><label for="p-threshold">Low stock threshold</label><input id="p-threshold" name="lowStockThreshold" type="number" min="0" step="1" value="${old?.lowStockThreshold ?? ""}" placeholder="Use workspace default" /></div><div class="field"><label for="p-cost">Cost price</label><input id="p-cost" name="costPrice" type="number" min="0" step="0.01" value="${old?.costPrice ?? ""}" placeholder="0.00" /></div><div class="field"><label for="p-selling">Selling price</label><input id="p-selling" name="sellingPrice" type="number" min="0" step="0.01" value="${old?.sellingPrice ?? ""}" placeholder="0.00" /></div></div><div class="field"><label for="p-description">Description</label><textarea id="p-description" name="description" maxlength="500" placeholder="A short note about this product">${esc(old?.description)}</textarea></div></div><div class="modal-foot"><button type="button" class="secondary" id="cancel-modal">Cancel</button><button class="primary">${old?"Save changes":"Add product"}</button></div></form></section>`;
    app.append(backdrop); const close=()=>backdrop.remove(); backdrop.querySelector("#close-modal").onclick=close; backdrop.querySelector("#cancel-modal").onclick=close; backdrop.onclick=e=>{if(e.target===backdrop)close();};
    backdrop.querySelector("#product-form").onsubmit=e=>{
      e.preventDefault(); const data=new FormData(e.currentTarget), name=String(data.get("name")).trim(), sku=String(data.get("sku")).trim();
      const duplicate=products().some(p=>p.sku.toLowerCase()===sku.toLowerCase()&&p.id!==id); if(duplicate){toast("SKU must be unique in your workspace.");return;}
      const quantity=Number(data.get("quantity")), cost=data.get("costPrice"), price=data.get("sellingPrice"), thresholdValue=data.get("lowStockThreshold");
      if(!Number.isInteger(quantity)||quantity<0){toast("Quantity must be a whole number of 0 or higher.");return;}
      const values={name,sku,quantity,costPrice:cost===""?"":Number(cost),sellingPrice:price===""?"":Number(price),lowStockThreshold:thresholdValue===""?"":Number(thresholdValue),description:String(data.get("description")).trim(),updatedAt:new Date().toISOString()};
      if(old) Object.assign(old,values); else state.products.push({id:uid(),orgId:currentUser().orgId,...values,createdAt:new Date().toISOString()});
      save(); close(); render(); toast(old?"Product updated.":"Product added.");
    };
    backdrop.querySelector("#p-name").focus();
  }
  function openAdjust(id) {
    const p=products().find(x=>x.id===id); if(!p)return;
    const backdrop=document.createElement("div"); backdrop.className="modal-backdrop";
    backdrop.innerHTML=`<section class="modal" role="dialog" aria-modal="true"><div class="modal-head"><h2>Adjust stock</h2><button class="icon-btn" id="close-modal" aria-label="Close">×</button></div><form id="adjust-form"><div class="modal-body"><p style="font-size:13px;margin:0 0 18px"><strong>${esc(p.name)}</strong><br><span style="font-size:11px;color:var(--muted)">${esc(p.sku)} · Currently ${p.quantity} on hand</span></p><div class="field"><label>Change quantity</label><div class="adjust-box"><button type="button" id="minus">−</button><input name="delta" type="number" step="1" value="1" required /><button type="button" id="plus">+</button></div></div><div class="field"><label for="adjust-note">Note <span style="font-weight:400;color:var(--muted)">(optional)</span></label><input id="adjust-note" placeholder="e.g. Restock received" /></div><p style="font-size:10px;color:var(--muted);margin:0">A negative number reduces stock. Quantity can’t go below zero.</p></div><div class="modal-foot"><button type="button" class="secondary" id="cancel-modal">Cancel</button><button class="primary">Save adjustment</button></div></form></section>`;
    app.append(backdrop); const close=()=>backdrop.remove(); backdrop.querySelector("#close-modal").onclick=close; backdrop.querySelector("#cancel-modal").onclick=close;
    const delta=backdrop.querySelector("[name=delta]"); backdrop.querySelector("#minus").onclick=()=>delta.value=String(Number(delta.value||0)-1); backdrop.querySelector("#plus").onclick=()=>delta.value=String(Number(delta.value||0)+1);
    backdrop.querySelector("#adjust-form").onsubmit=e=>{e.preventDefault();const d=Number(delta.value);if(!Number.isInteger(d)||d===0)return toast("Enter a non-zero whole number.");if(Number(p.quantity)+d<0)return toast("Stock cannot be reduced below zero.");p.quantity=Number(p.quantity)+d;p.updatedAt=new Date().toISOString();save();close();render();toast(`Stock updated${backdrop.querySelector("#adjust-note").value.trim()?` · ${backdrop.querySelector("#adjust-note").value.trim()}`:""}.`);};
  }
  function deleteProduct(id) { const p=products().find(x=>x.id===id);if(!p)return;if(!confirm(`Delete “${p.name}” (${p.sku})? This can’t be undone.`))return;state.products=state.products.filter(x=>x.id!==id);save();render();toast("Product deleted."); }
  if (!state.users.length && !state.orgs.length) seedDemo(); else render();
})();
