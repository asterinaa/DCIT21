// ---------- SWITCH LOGIN / REGISTER ----------
function switchForm(formId) {
    const loginForm = document.getElementById("logBox");
    const registerForm = document.getElementById("authBox");
    if (!loginForm || !registerForm) return;

    if (formId === "authBox") {
        loginForm.classList.remove("active");
        registerForm.classList.add("active");
    } else {
        registerForm.classList.remove("active");
        loginForm.classList.add("active");
    }
}

// ---------- REGISTER ----------
const authForm = document.getElementById("authForm");
if (authForm) {
    authForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const name  = document.getElementById("userName").value.trim();
        const email = document.getElementById("userEmail").value.trim().toLowerCase();
        const role  = document.getElementById("userRole").value;
        const pass  = document.getElementById("userPass").value;

        const users = JSON.parse(localStorage.getItem("cvsuUsers") || "[]");

        if (users.some(u => u.email === email)) {
            alert("That email is already registered. Please log in.");
            switchForm("logBox");
            return;
        }

        users.push({ name, email, role, pass });
        localStorage.setItem("cvsuUsers", JSON.stringify(users));

        localStorage.setItem("cvsuUser", name);
        localStorage.setItem("cvsuRole", role);

        alert("Welcome to CVSU MARKET, " + name + "!");
        window.location.href = role.includes("Vendor") ? "owner.html" : "home.html";
    });
}

// ---------- LOGIN ----------
const loginForm = document.getElementById("loginForm");
if (loginForm) {
    loginForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim().toLowerCase();
        const pass  = document.getElementById("loginPass").value;

        const users = JSON.parse(localStorage.getItem("cvsuUsers") || "[]");
        const user  = users.find(u => u.email === email && u.pass === pass);

        if (!user) {
            alert("Incorrect email or password. Please try again, or register first.");
            return;
        }

        localStorage.setItem("cvsuUser", user.name);
        localStorage.setItem("cvsuRole", user.role);

        alert("Welcome back, " + user.name + "!");
        window.location.href = user.role.includes("Vendor") ? "owner.html" : "home.html";
    });
}

// ---------- WELCOME BANNER ----------
const welcomeBanner = document.getElementById("welcomeUser");
if (welcomeBanner) {
    const savedUser = localStorage.getItem("cvsuUser");
    const savedRole = localStorage.getItem("cvsuRole");

    if (!savedUser) {
        window.location.href = "index.html";
    } else {
        welcomeBanner.textContent = "Welcome, " + savedUser + " (" + savedRole + ")";
    }
}

// ---------- LOGOUT ----------
const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
    logoutBtn.addEventListener("click", function (event) {
        event.preventDefault();
        localStorage.removeItem("cvsuUser");
        localStorage.removeItem("cvsuRole");
        window.location.href = "index.html";
    });
}

// ---------- PRODUCT LISTINGS (add / edit / delete) ----------
const currentUser = localStorage.getItem("cvsuUser");

function escapeHTML(str) {
    return String(str ?? "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
}

function saveListings(list) {
    localStorage.setItem("cvsuListings", JSON.stringify(list));
}

function getListings() {
    const list = JSON.parse(localStorage.getItem("cvsuListings") || "[]");
    let changed = false;
    // Older listings had no id, so give them one
    list.forEach(function (item, i) {
        if (!item.id) { item.id = Date.now().toString() + i; changed = true; }
    });
    if (changed) saveListings(list);
    return list;
}

function createProductCard(item, showControls) {
    const card = document.createElement("div");
    card.className = "card";
    card.setAttribute("data-id", item.id);
    card.setAttribute("data-category", item.category);
    card.setAttribute("data-action", "Buy");

    const imgHTML = item.image
        ? `<img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}">`
        : "";

    const controlsHTML = showControls ? `
        <div class="card-actions">
            <button type="button" class="edit-btn">Edit</button>
            <button type="button" class="delete-btn">Delete</button>
        </div>` : "";

    card.innerHTML = `
        ${imgHTML}
        <span class="badge">${escapeHTML(item.category)}</span>
        <span class="badge badge-type">For Sale</span>
        <h3>${escapeHTML(item.business)}</h3>
        <p><strong>Product:</strong> ${escapeHTML(item.name)}</p>
        <p><strong>Price:</strong> ${escapeHTML(item.price)}</p>
        <p><strong>About:</strong> ${escapeHTML(item.desc)}</p>
        <p><strong>Contact:</strong> ${escapeHTML(item.contact)}</p>
        ${controlsHTML}
    `;
    return card;
}

const catalog = document.getElementById("businessCatalog");
const addProductForm = document.getElementById("addProductForm");
const isVendorPage = !!addProductForm;

// Show saved listings (vendors only see their own)
if (catalog) {
    getListings().forEach(function (item) {
        if (isVendorPage && item.owner && item.owner !== currentUser) return;
        catalog.prepend(createProductCard(item, isVendorPage));
    });
}

// Add / edit / delete (vendor dashboard only)
if (catalog && addProductForm) {
    let editingId = null;

    const submitBtn   = addProductForm.querySelector('button[type="submit"]');
    const formHeading = document.querySelector("#sellFormSection .section-heading");
    const defaultBtnText = submitBtn.textContent;
    const defaultHeading = formHeading ? formHeading.textContent : "";

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "cancel-edit-btn";
    cancelBtn.textContent = "Cancel Edit";
    cancelBtn.style.display = "none";
    submitBtn.after(cancelBtn);

    const exitEditMode = function () {
        editingId = null;
        addProductForm.reset();
        submitBtn.textContent = defaultBtnText;
        if (formHeading) formHeading.textContent = defaultHeading;
        cancelBtn.style.display = "none";
        catalog.querySelectorAll(".card.editing").forEach(c => c.classList.remove("editing"));
    };

    cancelBtn.addEventListener("click", exitEditMode);

    // ----- Publish or save changes -----
    addProductForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const data = {
            business: document.getElementById("prodBusiness").value.trim(),
            name:     document.getElementById("prodName").value.trim(),
            category: document.getElementById("prodCategory").value,
            price:    document.getElementById("prodPrice").value.trim(),
            image:    document.getElementById("prodImage").value.trim(),
            desc:     document.getElementById("prodDesc").value.trim(),
            contact:  document.getElementById("prodContact").value.trim()
        };

        const listings = getListings();

        if (editingId) {
            const index = listings.findIndex(l => l.id === editingId);
            if (index !== -1) {
                listings[index] = { ...listings[index], ...data };
                saveListings(listings);

                const oldCard = catalog.querySelector(`.card[data-id="${editingId}"]`);
                const newCard = createProductCard(listings[index], true);
                if (oldCard) oldCard.replaceWith(newCard);
                else catalog.prepend(newCard);

                alert("Your listing has been updated!");
            }
            exitEditMode();
        } else {
            const newItem = { id: Date.now().toString(), owner: currentUser, ...data };
            listings.push(newItem);
            saveListings(listings);
            catalog.prepend(createProductCard(newItem, true));
            addProductForm.reset();
            alert("Your business and product have been published to CVSU MARKET!");
        }

        filterCatalog();
    });

    // ----- Edit / Delete buttons (one listener for all cards) -----
    catalog.addEventListener("click", function (event) {
        const card = event.target.closest(".card");
        if (!card) return;
        const id = card.dataset.id;

        // DELETE
        if (event.target.closest(".delete-btn")) {
            if (!confirm("Delete this listing? This can't be undone.")) return;
            saveListings(getListings().filter(l => l.id !== id));
            card.remove();
            if (editingId === id) exitEditMode();
            filterCatalog();
            return;
        }

        // EDIT
        if (event.target.closest(".edit-btn")) {
            const item = getListings().find(l => l.id === id);
            if (!item) return;

            document.getElementById("prodBusiness").value = item.business;
            document.getElementById("prodName").value     = item.name;
            document.getElementById("prodCategory").value = item.category;
            document.getElementById("prodPrice").value    = item.price;
            document.getElementById("prodImage").value    = item.image || "";
            document.getElementById("prodDesc").value     = item.desc;
            document.getElementById("prodContact").value  = item.contact;

            editingId = id;
            submitBtn.textContent = "Save Changes";
            if (formHeading) formHeading.textContent = "Edit Your Listing";
            cancelBtn.style.display = "block";

            catalog.querySelectorAll(".card.editing").forEach(c => c.classList.remove("editing"));
            card.classList.add("editing");

            document.getElementById("sellFormSection").scrollIntoView({ behavior: "smooth", block: "start" });
        }
    });
}

// ---------- FILTERING ----------
let selectedCategory = localStorage.getItem("cvsuCategory") || "All";
localStorage.removeItem("cvsuCategory"); // use it once so it doesn't stick forever

const searchBox   = document.querySelector(".search-bar input");
const catPillBtns = document.querySelectorAll(".cat-pill-btn");   // big category cards
const filterBtns  = document.querySelectorAll(".action-btn");     // filter buttons

function filterCatalog() {
    if (!catalog) return;

    const searchText = searchBox ? searchBox.value.trim().toLowerCase() : "";
    const cards = catalog.querySelectorAll(".card");
    let visibleCount = 0;

    cards.forEach(function (card) {
        const matchCategory = selectedCategory === "All" || card.dataset.category === selectedCategory;
        const matchSearch   = card.textContent.toLowerCase().includes(searchText);

        const show = matchCategory && matchSearch;
        card.style.display = show ? "" : "none";
        if (show) visibleCount++;
    });

    // Keep both button groups highlighted in sync
    filterBtns.forEach(b => b.classList.toggle("active", b.dataset.category === selectedCategory));
    catPillBtns.forEach(b => b.classList.toggle("active", b.dataset.category === selectedCategory));

    // "No results" message
    let msg = document.getElementById("noResults");
    if (!msg) {
        msg = document.createElement("p");
        msg.id = "noResults";
        msg.style.cssText = "text-align:center; padding:20px; display:none;";
        msg.textContent = "No listings match your filters.";
        catalog.after(msg);
    }
    msg.style.display = visibleCount === 0 ? "block" : "none";
}

filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
        selectedCategory = btn.dataset.category;
        filterCatalog();
    });
});

catPillBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
        selectedCategory = btn.dataset.category;
        filterCatalog();
        document.getElementById("catalogSection").scrollIntoView({ behavior: "smooth" });
    });
});

if (searchBox) searchBox.addEventListener("input", filterCatalog);

filterCatalog();

// ---------- MOBILE MENU (hamburger) ----------
const menuIcon = document.querySelector(".home-header .menu-icon");
const mainHeader = document.querySelector(".home-header");

if (menuIcon && mainHeader) {
    menuIcon.setAttribute("role", "button");
    menuIcon.setAttribute("aria-label", "Toggle menu");

    menuIcon.addEventListener("click", function () {
        mainHeader.classList.toggle("nav-open");
    });

    // Close the menu after tapping a link
    mainHeader.querySelectorAll("nav a").forEach(function (link) {
        link.addEventListener("click", function () {
            mainHeader.classList.remove("nav-open");
        });
    });
}
