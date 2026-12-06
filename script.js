// ========================================
// CHARAN FRESH FRUITS - MAIN JAVASCRIPT
// ========================================

const WHATSAPP_NUMBER = "919390944513";

// Default fruit products
const defaultProducts = [
  {
    id: 1,
    name: "Fresh Apples",
    price: "₹120 / kg",
    category: "everyday",
    image: "https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=600"
  },
  {
    id: 2,
    name: "Fresh Oranges",
    price: "₹80 / kg",
    category: "citrus-berries",
    image: "https://images.unsplash.com/photo-1547514701-42782101795e?w=600"
  },
  {
    id: 3,
    name: "Fresh Mangoes",
    price: "₹100 / kg",
    category: "tropical",
    image: "https://images.unsplash.com/photo-1553279768-865429fa0078?w=600"
  },
  {
    id: 4,
    name: "Fresh Grapes",
    price: "₹90 / kg",
    category: "citrus-berries",
    image: "https://images.unsplash.com/photo-1537640538966-79f369143f8f?w=600"
  },
  {
    id: 5,
    name: "Fresh Strawberries",
    price: "₹180 / box",
    category: "citrus-berries",
    image: "https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=600"
  },
  {
    id: 6,
    name: "Fresh Bananas",
    price: "₹50 / dozen",
    category: "everyday",
    image: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600"
  },
  {
    id: 7,
    name: "Fresh Pineapples",
    price: "₹25 / each",
    category: "tropical",
    image: "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=600"
  },
  {
    id: 8,
    name: "Fresh Avocados",
    price: "₹150 / kg",
    category: "tropical",
    image: "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=600"
  }
];

const CATEGORY_LABELS = {
  tropical: "Tropical",
  "citrus-berries": "Citrus & Berries",
  everyday: "Orchard Staple"
};

function getProductCategory(product) {
  if (product.category && CATEGORY_LABELS[product.category]) {
    return product.category;
  }
  const lower = String(product.name || "").toLowerCase();
  if (/(mango|pineapple|avocado|papaya|coconut|guava)/.test(lower)) {
    return "tropical";
  }
  if (/(orange|lemon|lime|strawberr|berr|grape|kiwi|pomegranate)/.test(lower)) {
    return "citrus-berries";
  }
  return "everyday";
}

// ========================================
// STORAGE & API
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
const requestedFruitPrices = [
  { name: "Fresh Pineapples", price: "₹25 / each" },
  { name: "Fresh Avocados", price: "₹150 / kg" }
];

requestedFruitPrices.forEach(({ name, price }) => {
  const existing = products.find(
    product => product.name.toLowerCase() === name.toLowerCase()
  );
  if (existing) {
    existing.price = price;
  } else {
    const defaultProduct = defaultProducts.find(product => product.name === name);
    if (defaultProduct) products.push({ ...defaultProduct });
  }
});
localStorage.setItem("freshFruitsProducts", JSON.stringify(products));

let enquiries = loadData("freshFruitsEnquiries", []);
let enquiryBasket = loadData("freshFruitsBasket", []);
let adminToken = "";
let activeCategory = "all";

async function apiRequest(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
  const response = await fetch(path, { ...options, headers });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Server request failed");
  return result;
}

apiRequest("/api/products")
  .then(serverProducts => {
    products = serverProducts;
    renderProducts(searchInput.value);
  })
  .catch(() => {
    // Fallback to localStorage / defaultProducts when running purely static.
  });

function saveProducts() {
  localStorage.setItem("freshFruitsProducts", JSON.stringify(products));
}

function saveEnquiries() {
  localStorage.setItem("freshFruitsEnquiries", JSON.stringify(enquiries));
}

function saveBasket() {
  localStorage.setItem("freshFruitsBasket", JSON.stringify(enquiryBasket));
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
// HEADER SCROLL & MOBILE NAVIGATION
// ========================================

const siteHeader = document.getElementById("siteHeader");
const menuBtn = document.getElementById("menuBtn");
const nav = document.getElementById("nav");
const navLinks = Array.from(document.querySelectorAll(".nav-link"));

window.addEventListener("scroll", () => {
  siteHeader.classList.toggle("scrolled", window.scrollY > 16);

  const scrollPos = window.scrollY + 140;
  navLinks.forEach(link => {
    const targetId = link.getAttribute("href");
    if (!targetId || !targetId.startsWith("#")) return;
    const section = document.querySelector(targetId);
    if (!section) return;
    const top = section.offsetTop;
    const bottom = top + section.offsetHeight;
    link.classList.toggle("active", scrollPos >= top && scrollPos < bottom);
  });
}, { passive: true });

menuBtn.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", String(isOpen));
});

nav.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
  });
});

// ========================================
// PRODUCT DISPLAY & CATEGORY FILTERING
// ========================================

const productGrid = document.getElementById("productGrid");
const searchInput = document.getElementById("searchInput");
const resultsMeta = document.getElementById("resultsMeta");
const filterButtons = document.querySelectorAll(".filter-pill");

function isInBasket(productName) {
  return enquiryBasket.some(item => item.name.toLowerCase() === productName.toLowerCase());
}

function renderProducts(searchText = "") {
  const query = searchText.trim().toLowerCase();

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(query);
    const category = getProductCategory(product);
    const matchesCategory = activeCategory === "all" || category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  if (resultsMeta) {
    resultsMeta.textContent = `Showing ${filteredProducts.length} of ${products.length} fresh fruits`;
  }

  if (filteredProducts.length === 0) {
    productGrid.innerHTML =
      '<p class="empty-message">No matching fruits found. Try clearing your search or switching categories.</p>';
    return;
  }

  productGrid.innerHTML = filteredProducts.map(product => {
    const name = escapeHTML(product.name);
    const price = escapeHTML(product.price);
    const image = safeImage(product.image);
    const category = getProductCategory(product);
    const badgeLabel = escapeHTML(CATEGORY_LABELS[category] || "Fresh");
    const added = isInBasket(product.name);

    const message = encodeURIComponent(
      `Hello Charan Fresh Fruits! I am interested in ${product.name} (${product.price}). Please share wholesale/export details.`
    );

    return `
      <article class="product-card">
        <div class="product-media">
          <img
            src="${escapeHTML(image)}"
            alt="${name}"
            loading="lazy"
            onerror="this.style.display='none'"
          >
          <span class="product-badge">${badgeLabel}</span>
        </div>
        <div class="product-info">
          <h3>${name}</h3>
          <p>Export-grade ${name.toLowerCase()} packed carefully for wholesale and retail orders.</p>
          <div class="product-bottom">
            <span class="price">${price}</span>
            <div class="product-actions">
              <button
                type="button"
                class="add-basket-btn ${added ? "in-basket" : ""}"
                data-product-name="${name}"
                title="${added ? "Remove from enquiry list" : "Add to enquiry list"}"
                aria-label="${added ? `Remove ${name} from enquiry list` : `Add ${name} to enquiry list`}"
              >
                ${added ? "✓" : "+"}
              </button>
              <a
                class="enquire-link"
                href="https://wa.me/${WHATSAPP_NUMBER}?text=${message}"
                target="_blank"
                rel="noopener"
              >
                Enquire
              </a>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    filterButtons.forEach(btn => {
      btn.classList.remove("active");
      btn.setAttribute("aria-selected", "false");
    });
    button.classList.add("active");
    button.setAttribute("aria-selected", "true");
    activeCategory = button.dataset.category || "all";
    renderProducts(searchInput.value);
  });
});

searchInput.addEventListener("input", event => {
  renderProducts(event.target.value);
});

// ========================================
// ENQUIRY BASKET DRAWER
// ========================================

const basketTrigger = document.getElementById("basketTrigger");
const basketCount = document.getElementById("basketCount");
const basketDrawer = document.getElementById("basketDrawer");
const basketBackdrop = document.getElementById("basketBackdrop");
const closeBasketBtn = document.getElementById("closeBasket");
const basketItemsEl = document.getElementById("basketItems");
const sendBasketWhatsApp = document.getElementById("sendBasketWhatsApp");
const clearBasketBtn = document.getElementById("clearBasket");

function updateBasketUI() {
  basketCount.textContent = String(enquiryBasket.length);
  basketTrigger.hidden = enquiryBasket.length === 0;

  if (enquiryBasket.length === 0) {
    basketItemsEl.innerHTML = '<p class="empty-message">Your enquiry list is empty. Tap + on any fruit card to add it.</p>';
    return;
  }

  basketItemsEl.innerHTML = enquiryBasket.map(item => `
    <div class="basket-item">
      <div class="basket-item-info">
        <strong>${escapeHTML(item.name)}</strong>
        <small>${escapeHTML(item.price)}</small>
      </div>
      <button type="button" class="basket-remove" data-remove-name="${escapeHTML(item.name)}">Remove</button>
    </div>
  `).join("");
}

function toggleBasketDrawer(open) {
  basketDrawer.classList.toggle("open", open);
  basketDrawer.setAttribute("aria-hidden", String(!open));
}

productGrid.addEventListener("click", event => {
  const btn = event.target.closest(".add-basket-btn");
  if (!btn) return;
  const name = btn.dataset.productName;
  const product = products.find(p => p.name === name);
  if (!product) return;

  const existingIndex = enquiryBasket.findIndex(
    item => item.name.toLowerCase() === product.name.toLowerCase()
  );

  if (existingIndex >= 0) {
    enquiryBasket.splice(existingIndex, 1);
  } else {
    enquiryBasket.push({ name: product.name, price: product.price });
  }

  saveBasket();
  updateBasketUI();
  renderProducts(searchInput.value);
});

basketItemsEl.addEventListener("click", event => {
  const removeBtn = event.target.closest(".basket-remove");
  if (!removeBtn) return;
  const targetName = removeBtn.dataset.removeName;
  enquiryBasket = enquiryBasket.filter(item => item.name !== targetName);
  saveBasket();
  updateBasketUI();
  renderProducts(searchInput.value);
});

basketTrigger.addEventListener("click", () => toggleBasketDrawer(true));
closeBasketBtn.addEventListener("click", () => toggleBasketDrawer(false));
basketBackdrop.addEventListener("click", () => toggleBasketDrawer(false));

clearBasketBtn.addEventListener("click", () => {
  enquiryBasket = [];
  saveBasket();
  updateBasketUI();
  renderProducts(searchInput.value);
  toggleBasketDrawer(false);
});

sendBasketWhatsApp.addEventListener("click", () => {
  if (enquiryBasket.length === 0) return;
  const lines = enquiryBasket
    .map((item, idx) => `${idx + 1}. ${item.name} (${item.price})`)
    .join("\n");
  const text = encodeURIComponent(
    `Hello Charan Fresh Fruits! I would like a wholesale/export quote for:\n\n${lines}\n\nPlease share availability and bulk pricing.`
  );
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${text}`, "_blank", "noopener");
});

renderProducts();
updateBasketUI();

// ========================================
// GALLERY LIGHTBOX
// ========================================

const galleryGrid = document.getElementById("galleryGrid");
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
const lightboxCaption = document.getElementById("lightboxCaption");
const lightboxClose = document.getElementById("lightboxClose");

if (galleryGrid && lightbox) {
  galleryGrid.addEventListener("click", event => {
    const figure = event.target.closest(".gallery-item");
    if (!figure) return;
    const img = figure.querySelector("img");
    const caption = figure.querySelector("figcaption");
    if (!img) return;

    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightboxCaption.textContent = caption ? caption.textContent : img.alt;
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
  });

  function closeLightbox() {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
  }

  lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", event => {
    if (event.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      if (lightbox.classList.contains("open")) closeLightbox();
      if (basketDrawer.classList.contains("open")) toggleBasketDrawer(false);
    }
  });
}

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
    formStatus.textContent = "Enquiry sent successfully! Opening WhatsApp...";
  } catch {
    enquiries.push(enquiry);
    saveEnquiries();
    formStatus.textContent = "Enquiry saved! Opening WhatsApp to send your message...";
  }

  const whatsappMessage = encodeURIComponent(
    `Charan Fresh Fruits Enquiry\n\nName: ${name}\nEmail: ${email}\nSubject: ${subject}\nMessage: ${message}`
  );

  const whatsappURL = `https://wa.me/${WHATSAPP_NUMBER}?text=${whatsappMessage}`;
  window.open(whatsappURL, "_blank", "noopener");

  contactForm.reset();
});

// ========================================
// SCROLL ANIMATIONS
// ========================================

const revealElements = document.querySelectorAll(
  ".about-grid, .products, .gallery, .service-card, .contact-layout"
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
    threshold: 0.1
  });

  revealElements.forEach(element => observer.observe(element));
} else {
  revealElements.forEach(element => element.classList.add("visible"));
}

// ========================================
// FOOTER YEAR
// ========================================

document.getElementById("year").textContent = new Date().getFullYear();

console.log("Charan Fresh Fruits Website Loaded Successfully!");
