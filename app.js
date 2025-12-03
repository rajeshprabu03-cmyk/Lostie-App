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
const finderLanding = document.getElementById("finder-landing");
const finderFormCard = document.getElementById("finder-form-card");
const ownerMessagesCard = document.getElementById("owner-messages-card");
const codeRow = document.getElementById("code-row");
const openFinderFormBtn = document.getElementById("open-finder-form-btn");
const finderItemSummary = document.getElementById("finder-item-summary");

const statTotal = document.getElementById("stat-total-items");
const statLost = document.getElementById("stat-lost-items");
const statRecovered = document.getElementById("stat-recovered-items");
const statMessages = document.getElementById("stat-messages");
const dashboardLostList = document.getElementById("dashboard-lost-list");

const reportsTableBody = document.getElementById("reports-table-body");

const urlParams = new URLSearchParams(window.location.search);
const finderItemIdFromUrl = urlParams.get("itemId");
const finderMode = urlParams.get("mode") === "finder";

if (openFinderFormBtn) {
  openFinderFormBtn.addEventListener("click", () => {
    finderLanding.classList.add("hidden");
    finderFormCard.classList.remove("hidden");
  });
}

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

const openPrintWindowForItem = (item) => {
  const win = window.open("", "_blank", "width=400,height=500");
  if (!win) return;
  win.document.write(`
    <html>
      <head>
        <title>Print QR - ${item.name}</title>
        <style>
          body { font-family: system-ui, sans-serif; text-align: center; padding: 2rem; }
          h1 { font-size: 1.25rem; margin-bottom: 1.5rem; }
          img { width: 260px; height: 260px; object-fit: contain; }
        </style>
      </head>
      <body>
        <h1>${item.name}</h1>
        <img src="${item.qrUrl}" alt="QR for ${item.name}">
        <script>
          window.onload = function () {
            window.print();
          };
        <\/script>
      </body>
    </html>
  `);
  win.document.close();
};

const setActiveSection = (sectionId) => {
  sections.forEach((section) => {
    section.classList.toggle("hidden", section.id !== sectionId);
  });
};

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const sectionId = btn.dataset.section;

    // Highlight only the button the user actually clicked
    navButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    setActiveSection(sectionId);

    if (sectionId === "messages-section") {
      const view = btn.dataset.view || "owner";
      if (view === "finder") {
        finderLanding.classList.remove("hidden");
        finderFormCard.classList.remove("hidden");
        ownerMessagesCard.classList.add("hidden");
        codeRow.classList.remove("hidden");
      } else {
        finderLanding.classList.add("hidden");
        finderFormCard.classList.add("hidden");
        ownerMessagesCard.classList.remove("hidden");
        codeRow.classList.remove("hidden");
      }
    }
  });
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
  const qrData = `mailto:${state.user.email}?subject=${encodeURIComponent(
    "Found your item"
  )}&body=${encodeURIComponent(`Hi, I found your item: ${name}`)}`;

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
      const cartDisabled =
        state.cart.has(item.id) || item.status === "lost" ? "disabled" : "";
      const actions = [
        `<button data-action="cart" data-id="${item.id}" class="icon-button" title="Add to Cart" ${cartDisabled}>🛒</button>`,
        item.status !== "lost"
          ? `<button data-action="lost" data-id="${item.id}" class="icon-button ghost" title="Mark as Lost">📌</button>`
          : `<button data-action="recover" data-id="${item.id}" class="icon-button" title="Mark as Recovered">✔</button>`,
        `<button data-action="edit" data-id="${item.id}" class="icon-button ghost" title="Edit Item">✏</button>`,
        `<button data-action="delete" data-id="${item.id}" class="icon-button ghost" title="Delete Item">🗑</button>`,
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
          <td>
            <img src="${item.qrUrl}" alt="QR for ${item.name}" class="qr-thumb">
            <button data-action="print" data-id="${item.id}" class="icon-button ghost" title="Print QR">🖨</button>
          </td>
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
  } else if (action === "print") {
    openPrintWindowForItem(item);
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
          <td>
            <img src="${item.qrUrl}" alt="QR code" class="qr-thumb">
            <button data-action="print" data-id="${item.id}" class="icon-button ghost" title="Print QR">🖨</button>
            <p class="qr-hint">Scan this code to email the owner directly.</p>
          </td>
          <td>${item.messages.length} message(s)</td>
          <td>
            <button data-action="recover" data-id="${item.id}" class="icon-button" title="Mark as Recovered">✔</button>
          </td>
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
  if (finderMode && finderItemIdFromUrl) {
    itemIdFromCode = finderItemIdFromUrl;
  } else {
    try {
      // try to parse as URL and extract itemId query param
      const maybeUrl = new URL(code);
      const fromUrl = maybeUrl.searchParams.get("itemId");
      if (fromUrl) {
        itemIdFromCode = fromUrl;
      }
    } catch {
      // ignore parse errors and fall back to raw code
    }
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
  const relevant = state.messages.filter((msg) => {
    const item = state.items.find((it) => it.id === msg.itemId);
    return item && item.status === "lost";
  });

  if (!relevant.length) {
    messagesList.innerHTML =
      '<li class="empty-state">No messages yet.</li>';
    return;
  }

  messagesList.innerHTML = relevant
    .map((msg) => {
      const item = state.items.find((it) => it.id === msg.itemId);
      return `
        <li>
          <strong>${item?.name ?? "Unknown Item"}</strong>
          <p>${msg.text}</p>
          <small>Finder: ${msg.finderName} • ${formatDate(msg.createdAt)}</small>
          <div>
            ${
              msg.reply
                ? `<p><strong>Your reply:</strong> ${msg.reply}</p>`
                : `<button class="icon-button ghost" data-action="reply-message" data-id="${msg.id}" title="Respond to finder">↩</button>`
            }
          </div>
        </li>
      `;
    })
    .join("");

  messagesList
    .querySelectorAll('button[data-action="reply-message"]')
    .forEach((btn) => {
      btn.addEventListener("click", () => {
        const messageId = btn.dataset.id;
        const msg = state.messages.find((m) => m.id === messageId);
        if (!msg) return;
        const reply = prompt(
          "Type your response to the finder (this is stored locally for demo purposes):",
          msg.reply || ""
        );
        if (!reply) return;
        msg.reply = reply;
        updateAllViews();
      });
    });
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
updateAllViews();

if (finderMode && finderItemIdFromUrl) {
  // Finder came from QR scan
  setActiveSection("messages-section");
  finderLanding.classList.remove("hidden");
  finderFormCard.classList.add("hidden");
  ownerMessagesCard.classList.add("hidden");
  codeRow.classList.add("hidden");
  const targetItem = state.items.find((item) => item.id === finderItemIdFromUrl);
  if (!targetItem) {
    alert(
      "Item not found in this browser session. The owner may need to open this link on their device."
    );
  } else if (finderItemSummary) {
    finderItemSummary.textContent = `You are viewing the contact page for: “${targetItem.name}”. Please leave your contact details so the owner can reach you.`;
  }
} else {
  // Owner normal navigation
  setActiveSection("user-section");
  finderLanding.classList.add("hidden");
  finderFormCard.classList.add("hidden");
  ownerMessagesCard.classList.remove("hidden");
  codeRow.classList.remove("hidden");
}

