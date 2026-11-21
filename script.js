
// ========================================
// FRESH FRUITS - MAIN JAVASCRIPT
// ========================================

const WHATSAPP_NUMBER = "919390944513";

// Default fruit products
const defaultProducts = [
  {
    id: 1,
    name: "Fresh Apples",
    price: "₹120 / kg",
    image: "https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=600"
  },
  {
    id: 2,
    name: "Fresh Oranges",
    price: "₹80 / kg",
    image: "https://images.unsplash.com/photo-1547514701-42782101795e?w=600"
  },
  {
    id: 3,
    name: "Fresh Mangoes",
    price: "₹100 / kg",
    image: "https://images.unsplash.com/photo-1553279768-865429fa0078?w=600"
  },
  {
    id: 4,
    name: "Fresh Grapes",
    price: "₹90 / kg",
    image: "https://images.unsplash.com/photo-1537640538966-79f369143f8f?w=600"
  },
  {
    id: 5,
    name: "Fresh Strawberries",
    price: "₹180 / box",
    image: "https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=600"
  },
  {
    id: 6,
    name: "Fresh Bananas",
    price: "₹50 / dozen",
    image: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600"
  },
  {
    id: 7,
    name: "Fresh Pineapples",
    price: "₹25 / each",
    image: "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=600"
  },
  {
    id: 8,
    name: "Fresh Avocados",
    price: "₹150 / kg",
    image: "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=600"
  }
];

// ========================================
// STORAGE
// ========================================

function loadData(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (error) {
    console.error("Storage error:", error);
    return fallback;
  }
}

let products = loadData("freshFruitsProducts", defaultProducts);
// Apply these requested prices for visitors who already have saved products.
const requestedFruitPrices = [
  { name: "Fresh Pineapples", price: "₹25 / each" },
  { name: "Fresh Avocados", price: "₹150 / kg" }
];
requestedFruitPrices.forEach(({ name, price }) => {
  const existing = products.find(product => product.name.toLowerCase() === name.toLowerCase());
  if (existing) {
    existing.price = price;
  } else {
    const defaultProduct = defaultProducts.find(product => product.name === name);
    if (defaultProduct) products.push({ ...defaultProduct });
  }
});
localStorage.setItem("freshFruitsProducts", JSON.stringify(products));
let enquiries = loadData("freshFruitsEnquiries", []);
let adminToken = "";

async function apiRequest(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
  const response = await fetch(path, { ...options, headers });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Server request failed");
  return result;
}

apiRequest("/api/products").then(serverProducts => {
  products = serverProducts;
  renderProducts(searchInput.value);
}).catch(error => console.error("Could not load products from Python backend:", error));

function saveProducts() {
  localStorage.setItem("freshFruitsProducts", JSON.stringify(products));
}

function saveEnquiries() {
  localStorage.setItem("freshFruitsEnquiries", JSON.stringify(enquiries));
}

// ========================================
// SECURITY HELPERS
// ========================================

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function safeImage(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" ? parsed.href : "";
  } catch {
    return "";
  }
}

// ========================================
// MOBILE NAVIGATION
// ========================================

const menuBtn = document.getElementById("menuBtn");
const nav = document.getElementById("nav");

menuBtn.addEventListener("click", () => {
  nav.classList.toggle("open");
});

nav.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
  });
});

// ========================================
// PRODUCT DISPLAY
// ========================================

const productGrid = document.getElementById("productGrid");
const searchInput = document.getElementById("searchInput");

function renderProducts(searchText = "") {
  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchText.toLowerCase())
  );

  if (filteredProducts.length === 0) {
    productGrid.innerHTML =
      '<p class="empty-message">No fruits found. Try another search.</p>';
    return;
  }

  productGrid.innerHTML = filteredProducts.map(product => {
    const name = escapeHTML(product.name);
    const price = escapeHTML(product.price);
    const image = safeImage(product.image);

    const message = encodeURIComponent(
      `Hello Fresh Fruits! I am interested in ${product.name}. Please share details.`
    );

    return `
      <article class="product-card">
        <img
          src="${escapeHTML(image)}"
          alt="${name}"
          loading="lazy"
          onerror="this.style.display='none'"
        >
        <div class="product-info">
          <h3>${name}</h3>
          <p>Fresh quality fruit for your business requirements.</p>
          <div class="product-bottom">
            <span class="price">${price}</span>
            <a href="https://wa.me/${WHATSAPP_NUMBER}?text=${message}"
               target="_blank" rel="noopener">
              Enquire
            </a>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

searchInput.addEventListener("input", event => {
  renderProducts(event.target.value);
});

renderProducts();

// ========================================
// CONTACT FORM
// ========================================

const contactForm = document.getElementById("contactForm");
const formStatus = document.getElementById("formStatus");

contactForm.addEventListener("submit", async event => {
  event.preventDefault();

  const name = document.getElementById("customerName").value.trim();
  const email = document.getElementById("customerEmail").value.trim();
  const subject = document.getElementById("customerSubject").value.trim();
  const message = document.getElementById("customerMessage").value.trim();

  if (!name || !email || !subject || !message) {
    formStatus.textContent = "Please complete all fields.";
    return;
  }

  if (name.length > 100 || subject.length > 150 ||
      message.length > 3000 || email.length > 254) {
    formStatus.textContent = "Please shorten your entered information.";
    return;
  }

  const enquiry = {
    id: Date.now(),
    name,
    email,
    subject,
    message,
    date: new Date().toLocaleString()
  };

  try {
    await apiRequest("/api/enquiries", { method: "POST", body: JSON.stringify(enquiry) });
    formStatus.textContent = "Enquiry sent successfully! We will contact you soon.";
  } catch (error) {
    formStatus.textContent = "Could not send your enquiry. Please start the Python server and try again.";
    return;
  }

  // Prepare a WhatsApp message
  const whatsappMessage = encodeURIComponent(
    `Fresh Fruits Enquiry\n\nName: ${name}\nEmail: ${email}\nSubject: ${subject}\nMessage: ${message}`
  );

  const whatsappURL =
    `https://wa.me/${WHATSAPP_NUMBER}?text=${whatsappMessage}`;

  window.open(whatsappURL, "_blank", "noopener");

  contactForm.reset();
});

// ========================================
// ADMIN DASHBOARD
// ========================================

const adminModal = document.getElementById("adminModal");
const adminOpen = document.getElementById("adminOpen");
const adminClose = document.getElementById("adminClose");
const loginArea = document.getElementById("loginArea");
const dashboard = document.getElementById("dashboard");

let isAdminLoggedIn = false;

adminOpen.addEventListener("click", () => {
  adminModal.classList.add("active");
  nav.classList.remove("open");
});

adminClose.addEventListener("click", closeAdmin);

adminModal.addEventListener("click", event => {
  if (event.target === adminModal) {
    closeAdmin();
  }
});

function closeAdmin() {
  adminModal.classList.remove("active");
}

function showDashboard() {
  loginArea.hidden = true;
  dashboard.hidden = false;
  updateDashboard();
}

document.getElementById("loginBtn").addEventListener("click", async () => {
  const username = document.getElementById("adminUser").value;
  const password = document.getElementById("adminPass").value;
  const status = document.getElementById("loginStatus");

  try {
    const session = await apiRequest("/api/login", {
      method: "POST",
      body: JSON.stringify({ username, password })
    });
    adminToken = session.token;
    enquiries = await apiRequest("/api/enquiries");
    isAdminLoggedIn = true;
    status.textContent = "";
    showDashboard();
  } catch (error) {
    status.textContent = error.message;
  }
});

// Add new fruit
document.getElementById("addFruitBtn").addEventListener("click", async () => {
  if (!isAdminLoggedIn) return;

  const nameInput = document.getElementById("newFruit");
  const priceInput = document.getElementById("newPrice");
  const imageInput = document.getElementById("newImage");

  const name = nameInput.value.trim();
  const price = priceInput.value.trim();
  const image = imageInput.value.trim();

  if (!name || !price) {
    alert("Please enter fruit name and price.");
    return;
  }

  if (name.length > 80 || price.length > 50) {
    alert("Please enter shorter product details.");
    return;
  }

  try {
    const newProduct = await apiRequest("/api/products", {
      method: "POST",
      body: JSON.stringify({ name, price, image: safeImage(image) || "https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=600" })
    });
    products.push(newProduct);
  } catch (error) {
    alert(error.message);
    return;
  }

  nameInput.value = "";
  priceInput.value = "";
  imageInput.value = "";

  renderProducts(searchInput.value);
  updateDashboard();

  alert("New fruit added successfully!");
});

// Update dashboard
function updateDashboard() {
  document.getElementById("totalProducts").textContent =
    products.length;

  document.getElementById("totalEnquiries").textContent =
    enquiries.length;

  const adminProducts = document.getElementById("adminProducts");

  if (products.length === 0) {
    adminProducts.textContent = "No products available.";
  } else {
    adminProducts.innerHTML = products.map(product => `
      <div class="admin-product">
        <span>
          ${escapeHTML(product.name)}
          <br>
          <small>${escapeHTML(product.price)}</small>
        </span>
        <button class="delete-btn"
          data-delete="${Number(product.id)}">Delete</button>
      </div>
    `).join("");
  }

  const adminEnquiries = document.getElementById("adminEnquiries");

  if (enquiries.length === 0) {
    adminEnquiries.textContent = "No enquiries received yet.";
  } else {
    adminEnquiries.innerHTML = [...enquiries].reverse().map(item => `
      <div class="enquiry-item">
        <strong>${escapeHTML(item.name)}</strong>
        <p>${escapeHTML(item.email)}</p>
        <p>${escapeHTML(item.subject)}</p>
        <p>${escapeHTML(item.message)}</p>
        <small>${escapeHTML(item.date)}</small>
      </div>
    `).join("");
  }
}

// Delete products
document.getElementById("adminProducts").addEventListener("click", event => {
  const button = event.target.closest("[data-delete]");

  if (!button || !isAdminLoggedIn) return;

  const productId = Number(button.dataset.delete);

  if (confirm("Are you sure you want to delete this fruit?")) {
    apiRequest(`/api/products/${productId}`, { method: "DELETE" }).then(() => {
      products = products.filter(product => product.id !== productId);
    renderProducts(searchInput.value);
    updateDashboard();
    }).catch(error => alert(error.message));
  }
});

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
  isAdminLoggedIn = false;
  adminToken = "";
  loginArea.hidden = false;
  dashboard.hidden = true;

  document.getElementById("adminUser").value = "";
  document.getElementById("adminPass").value = "";

  closeAdmin();
});

// ========================================
// SCROLL ANIMATIONS
// ========================================

const revealElements = document.querySelectorAll(
  ".about, .products, .gallery, .services, .contact, .service-card"
);

revealElements.forEach(element => {
  element.classList.add("reveal");
});

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12
  });

  revealElements.forEach(element => observer.observe(element));
} else {
  revealElements.forEach(element => element.classList.add("visible"));
}

// ========================================
// FOOTER YEAR
// ========================================

document.getElementById("year").textContent =
  new Date().getFullYear();

console.log("Fresh Fruits Website Loaded Successfully!");
