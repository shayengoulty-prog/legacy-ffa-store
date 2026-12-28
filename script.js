import { firebaseConfig, firebaseConfigured, ownerUid } from "./firebase-config.js";

const defaultKits = [
  { id: "berserker", name: "Berserker", tagline: "Pure aggression", price: 4.99, category: "popular", badge: "Popular", glow: "rgba(255,105,52,.24)", icon: "sword" },
  { id: "warden", name: "Warden", tagline: "Built to last", price: 7.99, category: "premium", badge: "Premium", glow: "rgba(173,196,255,.16)", icon: "shield" },
  { id: "phantom", name: "Phantom", tagline: "Fast and lethal", price: 9.99, category: "popular", badge: "Popular", glow: "rgba(212,255,63,.13)", icon: "bow" },
  { id: "titan", name: "Titan", tagline: "Maximum defense", price: 14.99, category: "premium", badge: "Premium", glow: "rgba(255,198,61,.16)", icon: "hammer" }
];

const defaultStore = { name: "LEGACY FFA", heroTitle: "Choose your" };
let kits = defaultKits.map(kit => ({ ...kit }));
let storeSettings = { ...defaultStore };
let firebaseAuth;
let firebaseDb;
let isOwner = false;

const icons = {
  sword: `<svg viewBox="0 0 120 120"><g fill="none" stroke="#aeb5b1" stroke-width="5" stroke-linejoin="round"><path d="m85 18-12 12-42 58 12 12 42-58 12-12Z" fill="#3a403e"/><path d="m31 88 16 16M43 76l23 23"/><path d="m31 88 16 16" stroke="#d4ff3f"/></g><circle cx="39" cy="96" r="7" fill="#171918" stroke="#d4ff3f"/></svg>`,
  shield: `<svg viewBox="0 0 120 120"><path d="M60 11 99 27v27c0 25-15 43-39 55-24-12-39-30-39-55V27Z" fill="#343938" stroke="#8f9793" stroke-width="5"/><path d="m60 24 27 11v18c0 19-10 32-27 43-17-11-27-24-27-43V35Z" fill="#1b1e1d" stroke="#66706c" stroke-width="3"/><path d="m60 39 7 14 15 2-11 11 3 15-14-7-14 7 3-15-11-11 15-2Z" fill="#d4ff3f"/></svg>`,
  bow: `<svg viewBox="0 0 120 120"><path d="M34 103c45-20 62-62 49-88-20 19-28 43-34 71" fill="none" stroke="#aeb5b1" stroke-width="7"/><path d="M33 103 91 24M77 37l17-15-3 22M39 91l-10 15 18-4" fill="none" stroke="#d4ff3f" stroke-width="4"/></svg>`,
  hammer: `<svg viewBox="0 0 120 120"><g transform="rotate(38 60 60)"><path d="M28 25h64v24H28Z" fill="#3c4140" stroke="#9da49f" stroke-width="5"/><path d="M53 48h14v58H53Z" fill="#242726" stroke="#6d7471" stroke-width="5"/><path d="M57 54h6v43h-6Z" fill="#d4ff3f"/></g></svg>`
};

let cart = [];
const grid = document.getElementById("kitGrid");
const cartPanel = document.getElementById("cartPanel");
const overlay = document.getElementById("overlay");
const modal = document.getElementById("checkoutModal");
const adminPanel = document.getElementById("adminPanel");

function renderKits(filter = "all") {
  grid.innerHTML = kits.map(kit => {
    const hidden = filter !== "all" && kit.category !== filter;
    return `<article class="kit-card ${hidden ? "hidden" : ""}" style="--kit-glow:${kit.glow}">
      <div class="kit-top">
        <span class="kit-badge ${kit.category === "popular" ? "popular" : ""}">${escapeHtml(kit.badge)}</span>
        <div class="kit-icon">${icons[kit.icon]}</div>
      </div>
      <div class="kit-info">
        <h3>${escapeHtml(kit.name)}</h3>
        <p>${escapeHtml(kit.tagline)}</p>
        <strong class="kit-price">$${kit.price.toFixed(2)}</strong>
        <button class="add-button" type="button" data-add="${escapeHtml(kit.id)}">Add to cart</button>
      </div>
    </article>`;
  }).join("");
}

function openCart() {
  cartPanel.classList.add("open");
  cartPanel.setAttribute("aria-hidden", "false");
  overlay.classList.add("open");
  document.body.classList.add("locked");
  document.getElementById("closeCart").focus();
}

function closeAll() {
  cartPanel.classList.remove("open");
  adminPanel.classList.remove("open");
  modal.classList.remove("open");
  overlay.classList.remove("open");
  cartPanel.setAttribute("aria-hidden", "true");
  adminPanel.setAttribute("aria-hidden", "true");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("locked");
}

function applyStoreSettings() {
  document.title = `${storeSettings.name} — Kits`;
  const brand = document.querySelector(".brand span:last-child");
  if (brand) {
    const words = storeSettings.name.trim().split(/\s+/);
    if (words.length > 1) {
        brand.innerHTML = `${escapeHtml(words.slice(0, -1).join(" ").toUpperCase())} <b>${escapeHtml(words.at(-1).toUpperCase())}</b>`;
    } else {
      brand.textContent = words[0].toUpperCase();
    }
  }
  const heroTitle = document.querySelector(".hero h1");
  if (heroTitle) heroTitle.innerHTML = `${escapeHtml(storeSettings.heroTitle)}<br><em>kit.</em>`;
  document.getElementById("storeName").value = storeSettings.name;
  document.getElementById("heroTitle").value = storeSettings.heroTitle;
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}

function renderAdmin() {
  document.getElementById("adminKitList").innerHTML = kits.map((kit, index) => `
    <div class="admin-kit" data-kit-index="${index}">
      <input type="text" data-field="name" maxlength="20" value="${escapeHtml(kit.name)}" aria-label="${escapeHtml(kit.name)} kit name">
      <input type="number" data-field="price" min="0" step="0.01" value="${kit.price.toFixed(2)}" aria-label="${escapeHtml(kit.name)} kit price">
      <input type="text" data-field="tagline" maxlength="30" value="${escapeHtml(kit.tagline)}" aria-label="${escapeHtml(kit.name)} kit description">
      <input type="text" data-field="badge" maxlength="12" value="${escapeHtml(kit.badge)}" aria-label="${escapeHtml(kit.name)} kit badge">
      <select data-field="category" aria-label="${escapeHtml(kit.name)} kit category">
        <option value="popular" ${kit.category === "popular" ? "selected" : ""}>Popular</option>
        <option value="premium" ${kit.category === "premium" ? "selected" : ""}>Premium</option>
      </select>
      <div class="admin-kit-actions">
        <button class="remove-kit-button" type="button" data-remove-kit="${index}">Remove kit</button>
      </div>
    </div>
  `).join("");
  document.querySelector(".admin-kits-heading small")?.remove();
}

function openAdmin() {
  cartPanel.classList.remove("open");
  modal.classList.remove("open");
  document.getElementById("ownerLogin").hidden = isOwner;
  document.getElementById("ownerTools").hidden = !isOwner;
  adminPanel.classList.add("open");
  adminPanel.setAttribute("aria-hidden", "false");
  overlay.classList.add("open");
  document.body.classList.add("locked");
  if (isOwner) renderAdmin();
  document.getElementById(isOwner ? "closeAdmin" : "ownerEmail").focus();
}

function renderCart() {
  const count = cart.length;
  const total = cart.reduce((sum, kit) => sum + kit.price, 0);
  document.getElementById("cartCount").textContent = count;
  document.getElementById("cartItemsLabel").textContent = `${count} item${count === 1 ? "" : "s"}`;
  document.getElementById("cartTotal").textContent = `$${total.toFixed(2)}`;
  document.getElementById("modalTotal").textContent = `$${total.toFixed(2)}`;
  const container = document.getElementById("cartItems");
  if (!count) {
    container.innerHTML = `<div class="cart-empty"><svg viewBox="0 0 24 24"><path d="M3 3h2l2.4 11.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L21 7H6"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/></svg>Your cart is empty</div>`;
  } else {
    container.innerHTML = cart.map(kit => `<div class="cart-row">
      <div class="cart-thumb">${icons[kit.icon]}</div>
      <div><h4>${escapeHtml(kit.name)}</h4><span>FFA Kit</span></div>
      <strong>$${kit.price.toFixed(2)}</strong>
      <button class="remove-item" type="button" data-remove="${escapeHtml(kit.id)}" aria-label="Remove ${escapeHtml(kit.name)}">×</button>
    </div>`).join("");
  }
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 1800);
}

function validateStoreData(data) {
  if (!data || !data.settings || !Array.isArray(data.kits) || data.kits.length > 100) {
    throw new Error("The saved store data has an invalid format.");
  }
  const nextKits = data.kits.map(kit => {
    if (!kit || typeof kit.id !== "string" || typeof kit.name !== "string"
      || typeof kit.tagline !== "string" || typeof kit.badge !== "string"
      || typeof kit.price !== "number" || !Number.isFinite(kit.price) || kit.price < 0
      || !["popular", "premium"].includes(kit.category)) {
      throw new Error("A saved kit has invalid information.");
    }
    return {
      id: kit.id,
      name: kit.name.slice(0, 20),
      tagline: kit.tagline.slice(0, 30),
      badge: kit.badge.slice(0, 12),
      price: kit.price,
      category: kit.category,
      glow: typeof kit.glow === "string" && /^rgba\([\d., %]+\)$/.test(kit.glow) ? kit.glow : "rgba(212,255,63,.13)",
      icon: Object.hasOwn(icons, kit.icon) ? kit.icon : "sword"
    };
  });
  if (typeof data.settings.name !== "string" || typeof data.settings.heroTitle !== "string") {
    throw new Error("The saved store settings have an invalid format.");
  }
  return {
    kits: nextKits,
    settings: {
      name: data.settings.name.slice(0, 30),
      heroTitle: data.settings.heroTitle.slice(0, 30)
    }
  };
}

async function initializeFirebase() {
  const authStatus = document.getElementById("authStatus");
  if (!firebaseConfigured) {
    authStatus.textContent = "Firebase is not configured yet. Owner sign-in is unavailable.";
    return;
  }

  try {
    const appSdk = await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js");
    const authSdk = await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js");
    const firestoreSdk = await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js");
    const app = appSdk.initializeApp(firebaseConfig);
    firebaseAuth = authSdk.getAuth(app);
    firebaseDb = firestoreSdk.getFirestore(app);

    authSdk.onAuthStateChanged(firebaseAuth, user => {
      isOwner = Boolean(user && user.uid === ownerUid);
      document.getElementById("adminButton").textContent = isOwner ? "Edit kits" : "Owner sign in";
      document.getElementById("ownerLogin").hidden = isOwner;
      document.getElementById("ownerTools").hidden = !isOwner;
      if (isOwner) {
        document.getElementById("ownerIdentity").textContent = user.email || "Owner account";
        authStatus.textContent = "";
      } else if (user) {
        authStatus.textContent = "This account does not have owner access.";
      }
    });

    const storeRef = firestoreSdk.doc(firebaseDb, "storefront", "public");
    const snapshot = await firestoreSdk.getDoc(storeRef);
    if (snapshot.exists()) {
      const saved = validateStoreData(snapshot.data());
      kits = saved.kits;
      storeSettings = saved.settings;
      applyStoreSettings();
      renderKits();
      renderCart();
    }
  } catch (error) {
    authStatus.textContent = `Firebase setup error: ${error.message}`;
    showToast("Store settings could not be loaded");
  }
}

renderKits();
renderCart();
applyStoreSettings();

document.getElementById("adminButton").addEventListener("click", openAdmin);
document.getElementById("closeAdmin").addEventListener("click", closeAll);

document.getElementById("ownerLogin").addEventListener("submit", async event => {
  event.preventDefault();
  const authStatus = document.getElementById("authStatus");
  if (!firebaseAuth) {
    authStatus.textContent = "Firebase is not ready. Check the Firebase configuration.";
    return;
  }
  const email = document.getElementById("ownerEmail").value.trim();
  const password = document.getElementById("ownerPassword").value;
  try {
    const authSdk = await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js");
    await authSdk.signInWithEmailAndPassword(firebaseAuth, email, password);
    document.getElementById("ownerPassword").value = "";
  } catch {
    authStatus.textContent = "Sign-in failed. Check the owner email and password.";
  }
});

document.getElementById("ownerSignOut").addEventListener("click", async () => {
  try {
    const authSdk = await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js");
    await authSdk.signOut(firebaseAuth);
    closeAll();
  } catch (error) {
    document.getElementById("authStatus").textContent = `Could not sign out: ${error.message}`;
  }
});

document.getElementById("addKit").addEventListener("click", () => {
  const number = kits.length + 1;
  kits.push({
    id: `custom-${Date.now()}`,
    name: `Kit ${number}`,
    tagline: "New kit",
    price: 0,
    category: "popular",
    badge: "Popular",
    glow: "rgba(212,255,63,.13)",
    icon: "sword"
  });
  renderAdmin();
  showToast("New kit added — save changes");
});

document.getElementById("adminKitList").addEventListener("click", event => {
  const button = event.target.closest("[data-remove-kit]");
  if (!button) return;
  const index = Number(button.dataset.removeKit);
  const removed = kits[index];
  kits.splice(index, 1);
  cart = cart.filter(item => item.id !== removed.id);
  renderAdmin();
  renderCart();
  showToast("Kit removed — save changes");
});

document.getElementById("saveAdmin").addEventListener("click", async () => {
  if (!isOwner || !firebaseDb) {
    document.getElementById("authStatus").textContent = "Owner sign-in is required to save changes.";
    return;
  }
  storeSettings.name = document.getElementById("storeName").value.trim() || defaultStore.name;
  storeSettings.heroTitle = document.getElementById("heroTitle").value.trim() || defaultStore.heroTitle;

  document.querySelectorAll(".admin-kit").forEach(row => {
    const index = Number(row.dataset.kitIndex);
    const name = row.querySelector('[data-field="name"]').value.trim();
    const tagline = row.querySelector('[data-field="tagline"]').value.trim();
    const badge = row.querySelector('[data-field="badge"]').value.trim();
    const category = row.querySelector('[data-field="category"]').value;
    const price = Number(row.querySelector('[data-field="price"]').value);
    if (name) kits[index].name = name;
    if (tagline) kits[index].tagline = tagline;
    if (badge) kits[index].badge = badge;
    kits[index].category = category;
    if (Number.isFinite(price) && price >= 0) kits[index].price = price;
  });

  try {
    const firestoreSdk = await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js");
    await firestoreSdk.setDoc(firestoreSdk.doc(firebaseDb, "storefront", "public"), { settings: storeSettings, kits });
    applyStoreSettings();
    renderKits(document.querySelector("[data-filter].active")?.dataset.filter || "all");
    renderCart();
    closeAll();
    showToast("Store changes saved");
  } catch (error) {
    document.getElementById("ownerToolStatus").textContent = `Could not save changes: ${error.message}`;
  }
});

document.getElementById("resetAdmin").addEventListener("click", async () => {
  if (!isOwner || !firebaseDb) return;
  kits = defaultKits.map(kit => ({ ...kit }));
  storeSettings = { ...defaultStore };
  try {
    const firestoreSdk = await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js");
    await firestoreSdk.setDoc(firestoreSdk.doc(firebaseDb, "storefront", "public"), { settings: storeSettings, kits });
    applyStoreSettings();
    renderAdmin();
    renderKits("all");
    document.querySelectorAll("[data-filter]").forEach(button => button.classList.toggle("active", button.dataset.filter === "all"));
    showToast("Defaults restored");
  } catch (error) {
    document.getElementById("ownerToolStatus").textContent = `Could not reset store: ${error.message}`;
  }
});

document.querySelectorAll("[data-filter]").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-filter]").forEach(b => b.classList.remove("active"));
    button.classList.add("active");
    renderKits(button.dataset.filter);
  });
});

grid.addEventListener("click", event => {
  const button = event.target.closest("[data-add]");
  if (!button) return;
  const kit = kits.find(item => item.id === button.dataset.add);
  if (cart.some(item => item.id === kit.id)) {
    showToast("Already in your cart");
    openCart();
    return;
  }
  cart.push(kit);
  renderCart();
  showToast(`${kit.name} added to cart`);
  openCart();
});

document.getElementById("cartItems").addEventListener("click", event => {
  const button = event.target.closest("[data-remove]");
  if (!button) return;
  cart = cart.filter(item => item.id !== button.dataset.remove);
  renderCart();
});

document.getElementById("cartButton").addEventListener("click", openCart);
document.getElementById("closeCart").addEventListener("click", closeAll);
overlay.addEventListener("click", closeAll);

document.getElementById("checkoutButton").addEventListener("click", () => {
  if (!cart.length) return showToast("Your cart is empty");
  cartPanel.classList.remove("open");
  cartPanel.setAttribute("aria-hidden", "true");
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.getElementById("username").focus();
});
document.getElementById("closeModal").addEventListener("click", closeAll);

document.getElementById("checkoutForm").addEventListener("submit", event => {
  event.preventDefault();
  const username = document.getElementById("username").value.trim();
  const email = document.getElementById("email").value.trim();
  if (!username || !email) return;

  const total = cart.reduce((sum, kit) => sum + kit.price, 0);
  if (!total) return showToast("Your cart is empty");

  sessionStorage.setItem("legacy-ffa-purchase", JSON.stringify({
    username,
    email,
    total,
    kits: cart.map(kit => kit.name)
  }));

  const kitNames = cart.map(kit => kit.name).join(", ");
  const params = new URLSearchParams({
    cmd: "_xclick",
    business: "shaygoulty@icloud.com",
    item_name: `LEGACY FFA — ${kitNames}`,
    amount: total.toFixed(2),
    currency_code: "USD",
    no_shipping: "1",
    custom: JSON.stringify({ username, email })
  });
  window.location.href = `https://www.paypal.com/cgi-bin/webscr?${params.toString()}`;
});

initializeFirebase();
