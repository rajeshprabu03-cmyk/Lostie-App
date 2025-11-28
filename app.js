const state = {
  user: null,
  items: [],
  cart: new Set(),
  messages: [],
};

const sections = document.querySelectorAll(".app-section");
const navButtons = document.querySelectorAll(".app-nav button");

const userForm = document.getElementById("user-form");
const userSummary = document.getElementById("user-summary");

const itemForm = document.getElementById("item-form");
const itemsTableBody = document.getElementById("items-table-body");
const clearCartBtn = document.getElementById("clear-cart-btn");
const cartCount = document.getElementById("cart-count");

const lostTableBody = document.getElementById("lost-table-body");
const messageForm = document.getElementById("message-form");
const messagesList = document.getElementById("messages-list");

const statTotal = document.getElementById("stat-total-items");
const statLost = document.getElementById("stat-lost-items");
const statRecovered = document.getElementById("stat-recovered-items");
const statMessages = document.getElementById("stat-messages");
const dashboardLostList = document.getElementById("dashboard-lost-list");

const reportsTableBody = document.getElementById("reports-table-body");

const formatDate = (date) =>
  new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);

const generateId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `item-${Date.now()}`);

const fileToDataUrl = (file) =>
  new Promise((resolve) => {
    if (!file) {
      resolve("");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });

const setActiveSection = (sectionId) => {
  sections.forEach((section) => {
    section.classList.toggle("hidden", section.id !== sectionId);
  });
  navButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.section === sectionId);
  });
};

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => setActiveSection(btn.dataset.section));
});

userForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.getElementById("userName").value.trim();
  const email = document.getElementById("userEmail").value.trim();
  const phone = document.getElementById("userPhone").value.trim();
  state.user = { name, email, phone };
  userSummary.innerHTML = `
    <h3>Saved Profile</h3>
    <p><strong>Name:</strong> ${name}</p>
    <p><strong>Email:</strong> ${email}</p>
    <p><strong>Phone:</strong> ${phone}</p>
  `;
});

itemForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.user) {
    alert("Save a user profile first to attach contact info.");
    return;
  }

  const name = document.getElementById("itemName").value.trim();
  const description = document.getElementById("itemDescription").value.trim();
  const category = document.getElementById("itemCategory").value;
  const file = document.getElementById("itemImage").files[0];
  const image = file ? await fileToDataUrl(file) : "";
  const id = generateId();
  const qrData = JSON.stringify({
    id,
    owner: state.user.email,
    name,
  });

  const item = {
    id,
    name,
    description,
    category,
    image,
    qrUrl: `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
      qrData
    )}`,
    status: "ready",
    createdAt: new Date(),
    lostAt: null,
    messages: [],
  };

  state.items.unshift(item);
  itemForm.reset();
  updateAllViews();
});

clearCartBtn.addEventListener("click", () => {
  state.cart.clear();
  updateAllViews();
});

const getStatusChip = (status) => {
  const map = {
    ready: "Ready",
    lost: "Lost",
    recovered: "Recovered",
  };
  return `<span class="status-chip ${status}">${map[status]}</span>`;
};

const renderItemsTable = () => {
  if (!state.items.length) {
    itemsTableBody.innerHTML =
      '<tr><td colspan="5" class="empty-state">No items tagged yet.</td></tr>';
    clearCartBtn.disabled = state.cart.size === 0;
    return;
  }

  itemsTableBody.innerHTML = state.items
    .map((item) => {
      const cartLabel = state.cart.has(item.id) ? "In Cart" : "Add to Cart";
      const cartDisabled =
        state.cart.has(item.id) || item.status === "lost" ? "disabled" : "";
      const actions = [
        `<button data-action="cart" data-id="${item.id}" ${cartDisabled}>${cartLabel}</button>`,
        item.status !== "lost"
          ? `<button data-action="lost" data-id="${item.id}" class="ghost">Mark Lost</button>`
          : `<button data-action="recover" data-id="${item.id}">Mark Recovered</button>`,
        `<button data-action="edit" data-id="${item.id}" class="ghost">Edit</button>`,
        `<button data-action="delete" data-id="${item.id}" class="ghost">Delete</button>`,
      ].join("");

      return `
        <tr>
          <td>${
            item.image
              ? `<img src="${item.image}" alt="${item.name}" class="item-preview">`
              : "No photo"
          }</td>
          <td>
            <strong>${item.name}</strong>
            <p>${item.description}</p>
          </td>
          <td>${getStatusChip(item.status)}</td>
          <td><img src="${item.qrUrl}" alt="QR for ${item.name}" class="qr-thumb"></td>
          <td class="actions">${actions}</td>
        </tr>
      `;
    })
    .join("");

  itemsTableBody.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", handleItemAction);
  });
  cartCount.textContent = `Cart: ${state.cart.size}`;
  clearCartBtn.disabled = state.cart.size === 0;
};

const handleItemAction = (event) => {
  const { action, id } = event.target.dataset;
  const item = state.items.find((it) => it.id === id);
  if (!item) return;

  if (action === "cart") {
    state.cart.add(id);
  } else if (action === "lost") {
    item.status = "lost";
    item.lostAt = new Date();
    state.cart.delete(id);
  } else if (action === "recover") {
    item.status = "recovered";
    state.cart.delete(id);
  } else if (action === "edit") {
    const updatedName = prompt("Update item name:", item.name);
    const updatedDesc = prompt("Update description:", item.description);
    if (updatedName) item.name = updatedName;
    if (updatedDesc) item.description = updatedDesc;
  } else if (action === "delete") {
    if (confirm("Delete this item?")) {
      state.items = state.items.filter((it) => it.id !== id);
      state.cart.delete(id);
    }
  }
  updateAllViews();
};

const renderLostTable = () => {
  const lostItems = state.items.filter((item) => item.status === "lost");
  if (!lostItems.length) {
    lostTableBody.innerHTML =
      '<tr><td colspan="5" class="empty-state">No lost items.</td></tr>';
    return;
  }

  lostTableBody.innerHTML = lostItems
    .map(
      (item) => `
        <tr>
          <td>${item.name}<p>${item.description}</p></td>
          <td>${item.lostAt ? formatDate(item.lostAt) : "-"}</td>
          <td><img src="${item.qrUrl}" alt="QR code" class="qr-thumb"></td>
          <td>${item.messages.length} message(s)</td>
          <td><button data-action="recover" data-id="${item.id}">Mark Recovered</button></td>
        </tr>
      `
    )
    .join("");

  lostTableBody.querySelectorAll("button").forEach((btn) =>
    btn.addEventListener("click", handleItemAction)
  );
};

messageForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const code = document.getElementById("messageItemCode").value.trim();
  const finderName = document.getElementById("finderName").value.trim();
  const finderContact = document.getElementById("finderContact").value.trim();
  const finderMessage = document.getElementById("finderMessage").value.trim();

  let itemIdFromCode = code;
  try {
    const parsed = JSON.parse(decodeURIComponent(code));
    if (parsed?.id) {
      itemIdFromCode = parsed.id;
    }
  } catch {
    // ignore parse errors and fall back to raw code
  }

  const targetItem = state.items.find((item) => item.id === itemIdFromCode);

  if (!targetItem) {
    alert("Item not found. Ensure the QR code data is correct.");
    return;
  }

  const message = {
    id: generateId(),
    itemId: targetItem.id,
    finderName,
    finderContact,
    text: finderMessage,
    createdAt: new Date(),
  };

  state.messages.unshift(message);
  targetItem.messages.push(message);
  messageForm.reset();
  updateAllViews();
  alert("Secure message sent to owner inbox.");
});

const renderMessages = () => {
  if (!state.messages.length) {
    messagesList.innerHTML =
      '<li class="empty-state">No messages yet.</li>';
    return;
  }

  messagesList.innerHTML = state.messages
    .map((msg) => {
      const item = state.items.find((it) => it.id === msg.itemId);
      return `
        <li>
          <strong>${item?.name ?? "Unknown Item"}</strong>
          <p>${msg.text}</p>
          <small>Finder: ${msg.finderName} • ${formatDate(msg.createdAt)}</small>
        </li>
      `;
    })
    .join("");
};

const renderDashboard = () => {
  const lostItems = state.items.filter((item) => item.status === "lost");
  const recoveredItems = state.items.filter(
    (item) => item.status === "recovered"
  );

  statTotal.textContent = state.items.length;
  statLost.textContent = lostItems.length;
  statRecovered.textContent = recoveredItems.length;
  statMessages.textContent = state.messages.length;

  if (!lostItems.length) {
    dashboardLostList.innerHTML =
      '<li class="empty-state">Nothing lost right now.</li>';
    return;
  }

  dashboardLostList.innerHTML = lostItems
    .map(
      (item) => `
        <li>
          <strong>${item.name}</strong>
          <p>${item.description}</p>
          <small>Lost on ${formatDate(item.lostAt)}</small>
        </li>
      `
    )
    .join("");
};

const renderReports = () => {
  const grouped = state.items
    .filter((item) => item.status !== "ready" && item.lostAt)
    .reduce((acc, item) => {
      const key = `${item.lostAt.getFullYear()}-${item.lostAt.getMonth() + 1}`;
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

  const entries = Object.entries(grouped).sort((a, b) => (a[0] > b[0] ? -1 : 1));
  if (!entries.length) {
    reportsTableBody.innerHTML =
      '<tr><td colspan="2" class="empty-state">No historical data.</td></tr>';
    return;
  }

  reportsTableBody.innerHTML = entries
    .map(([key, count]) => {
      const [year, month] = key.split("-");
      const date = new Date(year, month - 1);
      return `
        <tr>
          <td>${date.toLocaleString("default", {
            month: "long",
            year: "numeric",
          })}</td>
          <td>${count}</td>
        </tr>
      `;
    })
    .join("");
};

const updateAllViews = () => {
  renderItemsTable();
  renderLostTable();
  renderMessages();
  renderDashboard();
  renderReports();
};

// Initial render
setActiveSection("user-section");
updateAllViews();

