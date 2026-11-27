/* ==========================================================
   North Star Bakery - Touchstone 4
   1. Pre-order list (Products page): save favorite items
   2. localStorage: keep the list across pages and visits
   3. Contact form: pre-fill from the list + JavaScript validation
   Each page loads this one file; init() runs only the parts
   that match elements on the current page.
   ========================================================== */
"use strict";

/* ---------- Data ---------- */
const STORAGE_KEY = "northStarPreorderList";

// Array of objects: every item a visitor can add to a pre-order list.
const PRODUCTS = [
  { id: "signature-loaf", name: "Signature Loaf", category: "Breads",   priceRange: "$6 to $12 per loaf" },
  { id: "breads",         name: "Breads",         category: "Breads",   priceRange: "$6 to $12 per loaf" },
  { id: "pastries",       name: "Pastries",       category: "Pastries", priceRange: "$3 to $6 each" },
  { id: "cakes",          name: "Cakes",          category: "Cakes",    priceRange: "$30 to $80" }
];

// Object: the rules for each form field (limits come from one place).
const RULES = {
  name:    { min: 2,  max: 60 },
  details: { min: 10, max: 500 },
  allergy: { max: 300 },
  closedDay: 1 // Monday (Date.getDay() returns 1 for Monday)
};

/* ==========================================================
   Part 1 and 2: Pre-order list + localStorage
   ========================================================== */

function findProduct(id) {
  return PRODUCTS.find(function (product) { return product.id === id; });
}

// Read the saved list. Falls back to an empty list if nothing is saved,
// the data is damaged, or storage is blocked (e.g. private browsing).
function loadList() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(saved)) { return []; }
    return saved.filter(findProduct); // drop ids that no longer exist
  } catch (error) {
    return [];
  }
}

function saveList(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (error) {
    /* Storage unavailable: the page still works for this visit. */
  }
}

function clearList() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) { /* ignore */ }
}

function toggleItem(id) {
  const list = loadList();
  const position = list.indexOf(id);
  if (position === -1) {
    list.push(id);
  } else {
    list.splice(position, 1);
  }
  saveList(list);
  return list;
}

function listNames(list) {
  return list.map(function (id) { return findProduct(id).name; });
}

// Make every "Add to pre-order list" button match what is saved.
function updateButtons(list) {
  document.querySelectorAll(".fav-btn").forEach(function (button) {
    const selected = list.includes(button.dataset.productId);
    button.setAttribute("aria-pressed", String(selected));
    button.textContent = selected ? "✓ On your list (click to remove)" : "+ Add to pre-order list";
  });
}

// Rebuild the "Your Pre-Order List" section.
function renderList(list) {
  const status = document.getElementById("list-status");
  const items = document.getElementById("list-items");
  const continueLink = document.getElementById("list-continue");
  const clearButton = document.getElementById("list-clear");
  if (!status || !items) { return; }

  items.innerHTML = "";
  list.forEach(function (id) {
    const product = findProduct(id);
    const row = document.createElement("li");
    const label = document.createElement("span");
    label.textContent = product.name + " — " + product.priceRange;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-btn";
    remove.dataset.removeId = id;
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", "Remove " + product.name + " from your list");
    row.append(label, remove);
    items.appendChild(row);
  });

  const hasItems = list.length > 0;
  status.textContent = hasItems
    ? "You have " + list.length + (list.length === 1 ? " item" : " items") + " on your list. It is saved on this device."
    : "Your list is empty. Use the buttons above to add items.";
  continueLink.hidden = !hasItems;
  clearButton.hidden = !hasItems;
}

function refreshProductsPage() {
  const list = loadList();
  updateButtons(list);
  renderList(list);
}

function setUpProductsPage() {
  if (!document.getElementById("preorder-list")) { return; }

  document.addEventListener("click", function (event) {
    const addButton = event.target.closest(".fav-btn");
    const removeButton = event.target.closest(".remove-btn");
    const clearButton = event.target.closest("#list-clear");

    if (addButton) {
      toggleItem(addButton.dataset.productId);
    } else if (removeButton) {
      toggleItem(removeButton.dataset.removeId);
    } else if (clearButton) {
      clearList();
    } else {
      return;
    }
    refreshProductsPage();
  });

  refreshProductsPage();
}

/* ==========================================================
   Part 3a: Contact page - use the saved list
   ========================================================== */

function prefillFromList() {
  const note = document.getElementById("list-note");
  const details = document.getElementById("item-details");
  const requestType = document.getElementById("request-type");
  const list = loadList();
  if (!note || list.length === 0) { return; }

  const names = listNames(list).join(", ");
  note.textContent = "Your saved pre-order list: " + names + ". We filled in the form for you. You can change it before sending.";
  note.hidden = false;

  if (details.value.trim() === "") {
    details.value = "I would like to pre-order: " + names + ".";
    updateCounter(details);
  }
  if (requestType.value === "") {
    requestType.value = "pre-order";
  }
}

/* ==========================================================
   Part 3b: Contact page - validation
   Each validator returns an error message, or "" when valid.
   ========================================================== */

function validateName(value) {
  const text = value.trim();
  if (text === "") { return "Please enter your name."; }
  if (text.length < RULES.name.min) { return "Your name must be at least " + RULES.name.min + " characters."; }
  if (text.length > RULES.name.max) { return "Your name must be " + RULES.name.max + " characters or fewer."; }
  return "";
}

function validateEmail(value) {
  const text = value.trim();
  if (text === "") { return "Please enter your email address."; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text)) {
    return "Please enter a valid email address, like name@example.com.";
  }
  return "";
}

function validatePickupDate(value) {
  if (value === "") { return "Please choose a pickup date."; }
  const parts = value.split("-").map(Number);
  const picked = new Date(parts[0], parts[1] - 1, parts[2]);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (picked < today) { return "Please choose today or a future date."; }
  if (picked.getDay() === RULES.closedDay) { return "We are closed on Mondays. Please choose another day."; }
  return "";
}

function validateRequestType(value) {
  return value === "" ? "Please select a request type." : "";
}

function validateItemDetails(value) {
  const text = value.trim();
  if (text === "") { return "Please tell us what you would like."; }
  if (text.length < RULES.details.min) {
    return "Please add a little more detail (at least " + RULES.details.min + " characters).";
  }
  if (text.length > RULES.details.max) { return "Please keep this under " + RULES.details.max + " characters."; }
  return "";
}

function validateAllergyNotes(value) {
  return value.length > RULES.allergy.max ? "Please keep allergy notes under " + RULES.allergy.max + " characters." : "";
}

// Object: which validator checks which field.
const VALIDATORS = {
  "name": validateName,
  "email": validateEmail,
  "pickup-date": validatePickupDate,
  "request-type": validateRequestType,
  "item-details": validateItemDetails,
  "allergy-notes": validateAllergyNotes
};

function showError(field, message) {
  const holder = document.getElementById(field.id + "-error");
  holder.textContent = message ? "⚠ " + message : "";
  field.classList.toggle("invalid", message !== "");
  field.setAttribute("aria-invalid", String(message !== ""));
}

// Validate one field and show or clear its message. Returns true if valid.
function validateField(field) {
  const message = VALIDATORS[field.id](field.value);
  showError(field, message);
  return message === "";
}

function updateCounter(field) {
  const counter = document.getElementById(field.id + "-count");
  if (counter) { counter.textContent = field.value.length + " / " + field.maxLength; }
}

function showSuccess(form) {
  const box = document.getElementById("form-success");
  const name = form.elements["name"].value.trim();
  const type = form.elements["request-type"].value === "pre-order" ? "pre-order request" : "question";
  box.textContent = "Thank you, " + name + "! We received your " + type + " and will follow up by email.";
  box.hidden = false;
  box.focus();
}

function setUpContactForm() {
  const form = document.getElementById("request-form");
  if (!form) { return; }

  const fields = Array.from(form.querySelectorAll("input, select, textarea"));

  // Don't allow past dates in the date picker.
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  form.elements["pickup-date"].min = now.getFullYear() + "-" + month + "-" + day;

  fields.forEach(function (field) {
    // Check when leaving a field, then re-check as the user fixes it.
    field.addEventListener("blur", function (event) {
      // If the user is heading for the Send button, let the submit check handle it,
      // so a new message can't move the button out from under the click.
      const next = event.relatedTarget;
      if (next && next.type === "submit") { return; }
      validateField(field);
    });
    field.addEventListener("input", function () {
      updateCounter(field);
      if (field.classList.contains("invalid")) { validateField(field); }
    });
    field.addEventListener("change", function () {
      if (field.classList.contains("invalid")) { validateField(field); }
    });
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault(); // we decide when the form is allowed to go
    let firstInvalid = null;
    fields.forEach(function (field) {
      if (!validateField(field) && !firstInvalid) { firstInvalid = field; }
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    showSuccess(form);
    form.reset();
    fields.forEach(function (field) { showError(field, ""); updateCounter(field); });
    clearList();                                   // the list was sent with the request
    document.getElementById("list-note").hidden = true;
  });

  prefillFromList();
  fields.forEach(updateCounter);
}

/* ---------- Start ---------- */
function init() {
  setUpProductsPage();
  setUpContactForm();
}

init();
