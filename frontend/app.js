
const API = "http://localhost:5000/api";

let properties = [];
let activeFilter = "all";
let selectedPropertyId = null;
let token = localStorage.getItem("horseed_token") || "";
let currentLanguage = "en";

const $ = (id) => document.getElementById(id);

async function apiRequest(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  const response = await fetch(`${API}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || data.error || "Request failed.");
  }

  return data;
}

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function formatPrice(price) {
  if (price === null || price === undefined || price === "") {
    return "Contact for price";
  }

  const number = Number(price);
  return Number.isFinite(number)
    ? "$" + number.toLocaleString("en-US")
    : safe(price);
}

// LOAD PROPERTIES
async function loadProperties() {
  const grid = $("propertyGrid");
  grid.innerHTML = "<p>Loading properties...</p>";

  try {
    const data = await apiRequest("/properties");
    properties = data.properties || [];
    renderProperties();
  } catch (error) {
    grid.innerHTML = `<p>Unable to load properties: ${safe(error.message)}</p>`;
  }
}

// DISPLAY PROPERTY CARDS
function renderProperties() {
  const grid = $("propertyGrid");
  const empty = $("emptyState");

  let filtered = [...properties];

  const purpose = $("purpose")?.value || "all";
  const type = $("type")?.value || "all";
  const location = $("location")?.value || "all";

  if (purpose !== "all") {
    filtered = filtered.filter(p => p.purpose === purpose);
  }

  if (type !== "all") {
    filtered = filtered.filter(p => p.property_type === type);
  }

  if (location !== "all") {
    filtered = filtered.filter(
      p => (p.district || "").toLowerCase() === location.toLowerCase()
    );
  }

  if (activeFilter === "rent" || activeFilter === "sale") {
    filtered = filtered.filter(p => p.purpose === activeFilter);
  }

  if (activeFilter === "land") {
    filtered = filtered.filter(p => p.property_type === "land");
  }

  filtered = filtered.filter(p => p.status === "available");

  if (!filtered.length) {
    grid.innerHTML = "";
    empty.hidden = false;
    return;
  }

  empty.hidden = true;

  grid.innerHTML = filtered.map(p => `
    <article class="property-card">
      <img
        src="${safe(p.image_url || "https://images.unsplash.com/photo-1600597235501-ecf7e2a6c7d4?auto=format&fit=crop&w=900&q=80")}"
        alt="${safe(p.title)}"
        onerror="this.src='https://images.unsplash.com/photo-1600597235501-ecf7e2a6c7d4?auto=format&fit=crop&w=900&q=80'"
      >
      <div class="card-body">
        <span class="tag">${safe(p.purpose)} · ${safe(p.property_type)}</span>
        <h3>${safe(p.title)}</h3>
        <p>${safe(p.district)}, Mogadishu</p>
        <strong>${formatPrice(p.price)}</strong>
        <button type="button" onclick="showProperty(${Number(p.id)})">
          View details
        </button>
      </div>
    </article>
  `).join("");
}

// PROPERTY DETAILS
async function showProperty(id) {
  const modal = $("propertyModal");
  const content = $("modalContent");

  selectedPropertyId = id;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  content.innerHTML = "<p>Loading property details...</p>";

  try {
    const data = await apiRequest(`/properties/${id}`);
    const p = data.property;

    const images = (p.images || [])
      .map(img => `<img src="${safe(img.image_url)}" alt="${safe(p.title)}" style="width:100%;max-height:220px;object-fit:cover;margin-top:8px">`)
      .join("");

    content.innerHTML = `
      <div class="property-details">
        <span class="tag">${safe(p.purpose)} · ${safe(p.property_type)}</span>
        <h2>${safe(p.title)}</h2>
        <h3>${formatPrice(p.price)}</h3>
        <p><strong>Location:</strong> ${safe(p.district)}, Mogadishu</p>
        <p>${safe(p.description || "Contact Horseed Deals for more information.")}</p>
        ${images}
        <a class="btn btn-primary" href="#contact" onclick="closePropertyModal();prepareEnquiry(${Number(p.id)}, '${safe(p.title).replace(/'/g, "\\'")}')">
          Enquire about this property
        </a>
      </div>
    `;
  } catch (error) {
    content.innerHTML = `<p>${safe(error.message)}</p>`;
  }
}

function closePropertyModal() {
  $("propertyModal").classList.remove("open");
  $("propertyModal").setAttribute("aria-hidden", "true");
}

function prepareEnquiry(id, title) {
  selectedPropertyId = id;
  const message = $("requestForm").elements.message;
  message.value = `I am interested in: ${title}. Please contact me.`;
}

// FILTERS AND SEARCH
$("searchForm").addEventListener("submit", event => {
  event.preventDefault();
  activeFilter = "all";
  renderProperties();
  $("properties").scrollIntoView({ behavior: "smooth" });
});

document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach(b => b.classList.remove("active"));
    button.classList.add("active");
    activeFilter = button.dataset.filter;
    renderProperties();
  });
});

$("resetFilters").addEventListener("click", () => {
  $("purpose").value = "all";
  $("type").value = "all";
  $("location").value = "all";
  activeFilter = "all";

  document.querySelectorAll(".filter").forEach(b => b.classList.remove("active"));
  document.querySelector('[data-filter="all"]').classList.add("active");

  renderProperties();
});

["purpose", "type", "location"].forEach(id => {
  $(id).addEventListener("change", renderProperties);
});

// CUSTOMER ENQUIRY FORM
$("requestForm").addEventListener("submit", async event => {
  event.preventDefault();

  const form = event.currentTarget;
  const messageBox = $("formMessage");
  const button = form.querySelector('button[type="submit"]');
  const values = new FormData(form);

  button.disabled = true;
  messageBox.textContent = "Sending your enquiry...";

  try {
    const interest = values.get("interest");

    await apiRequest("/enquiries", {
      method: "POST",
      body: JSON.stringify({
        property_id: selectedPropertyId,
        customer_name: values.get("name"),
        phone: values.get("phone"),
        message: `${interest}. ${values.get("message")}`
      })
    });

    messageBox.textContent = "Thank you! Your enquiry has been sent.";
    form.reset();
    selectedPropertyId = null;
  } catch (error) {
    messageBox.textContent = "Could not send enquiry: " + error.message;
  } finally {
    button.disabled = false;
  }
});

// LOGIN AND SIGN UP
function setAuthMode(mode) {
  const signup = mode === "signup";
  $("authForm").dataset.mode = mode;
  $("authNameField").hidden = !signup;
  $("authPhoneField").hidden = !signup;
  $("authTitle").textContent = signup ? "Create your account" : "Welcome back";
  $("authSubmit").textContent = signup ? "Create account" : "Login";
  $("authSwitchText").textContent = signup
    ? "Already have an account?"
    : "Don't have an account?";
  $("authSwitch").textContent = signup ? "Sign in" : "Sign up";

  document.querySelectorAll(".auth-tabs button").forEach(button => {
    button.classList.toggle("active", button.dataset.tab === mode);
  });

  $("authStatus").textContent = "";
}

document.querySelectorAll(".auth-tabs button").forEach(button => {
  button.addEventListener("click", () => setAuthMode(button.dataset.tab));
});

$("authSwitch").addEventListener("click", () => {
  setAuthMode($("authForm").dataset.mode === "signup" ? "login" : "signup");
});

$("authForm").addEventListener("submit", async event => {
  event.preventDefault();

  const form = event.currentTarget;
  const values = new FormData(form);
  const signup = form.dataset.mode === "signup";

  const body = signup
    ? {
        full_name: values.get("name"),
        phone: values.get("phone"),
        email: values.get("email"),
        password: values.get("password")
      }
    : {
        email: values.get("email"),
        password: values.get("password")
      };

  $("authSubmit").disabled = true;
  $("authStatus").textContent = "Please wait...";

  try {
    const data = await apiRequest(
      signup ? "/auth/register" : "/auth/login",
      {
        method: "POST",
        body: JSON.stringify(body)
      }
    );

    if (signup) {
      $("authStatus").textContent = "Account created. Please log in.";
      setAuthMode("login");
    } else {
      token = data.token;
      localStorage.setItem("horseed_token", token);
      $("authStatus").textContent = "Login successful.";
      $("authOpen").textContent = data.user.full_name;
      $("authNote")?.remove();
      setTimeout(() => {
        $("authModal").classList.remove("open");
        $("authModal").setAttribute("aria-hidden", "true");
      }, 1000);
    }
  } catch (error) {
    $("authStatus").textContent = error.message;
  } finally {
    $("authSubmit").disabled = false;
  }
});

// MODAL CONTROLS
$("authOpen").addEventListener("click", () => {
  $("authModal").classList.add("open");
  $("authModal").setAttribute("aria-hidden", "false");
});

$("authClose").addEventListener("click", () => {
  $("authModal").classList.remove("open");
  $("authModal").setAttribute("aria-hidden", "true");
});

$("modalClose").addEventListener("click", closePropertyModal);

// MOBILE MENU
$("menuToggle").addEventListener("click", () => {
  $("mainNav").classList.toggle("open");
});

document.querySelectorAll("#mainNav a").forEach(link => {
  link.addEventListener("click", () => $("mainNav").classList.remove("open"));
});

// ENGLISH / SOMALI SWITCH
$("langToggle").addEventListener("click", () => {
  currentLanguage = currentLanguage === "en" ? "so" : "en";

  document.querySelectorAll("[data-en][data-so]").forEach(element => {
    element.innerHTML = element.dataset[currentLanguage];
  });

  $("langToggle").textContent = currentLanguage === "en" ? "SO" : "EN";
});

// INITIAL LOAD
loadProperties();
