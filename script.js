// CONFIGURE AQUI: substitua pelo WhatsApp comercial com DDI e DDD, somente números.
const WHATSAPP_NUMBER = "5500000000000";

const colorOptions = [
  { name: "Preta", hex: "#171614" },
  { name: "Branca", hex: "#f5f2e9" },
  { name: "Cinza", hex: "#777a7a" },
  { name: "Marrom", hex: "#55463f" },
  { name: "Azul-marinho", hex: "#27384d" },
  { name: "Verde", hex: "#476454" }
];

// FOTOS DOS PRODUTOS
// Coloque as fotografias dentro de image/produtos/<categoria>/.
// "image" é a foto padrão do produto. "imagesByColor" é opcional e
// permite informar uma foto diferente para cada cor (use o nome da cor).
// Se a foto ainda não existir, o site mostra o mockup provisório automaticamente.
let products = [
 {id:1,name:"OVERSIZED LISA",category:"Streetwear",price:"R$ 99,00",description:"Camiseta oversized lisa, confortável e versátil.",badge:"ESSENCIAL",colors:[0,1,2,3,4,5],sizes:["P","M","G","GG","G1","G2"],image:"",imagesByColor:{}},
 {id:2,name:"KIT 3 OVERSIZED",category:"Streetwear",price:"R$ 199,00",description:"Kit com três camisetas oversized lisas. Escolha suas cores no atendimento.",badge:"KIT ECONÔMICO",colors:[0,1,2,3,4,5],sizes:["P","M","G","GG","G1","G2"],image:"",imagesByColor:{}},
 {id:3,name:"OVERSIZED PREMIUM",category:"Minimalistas",price:"R$ 99,00",description:"Camiseta oversized de visual minimalista e acabamento premium.",badge:"PREMIUM",colors:[0,1,2,3,4,5],sizes:["P","M","G","GG","G1","G2"],image:"",imagesByColor:{}},
 {id:4,name:"PERSONALIZADA DTF",category:"Personalize",price:"R$ 119,00",description:"Camiseta preta personalizada com sua estampa. O valor pode variar conforme a arte e o tamanho da impressão.",badge:"PERSONALIZE",colors:[0,1,2,3,4,5],sizes:["P","M","G","GG","G1","G2"],image:"",imagesByColor:{}},
 {id:5,name:"STREET GRAPHIC",category:"Streetwear",price:"A partir de R$ 119,00",description:"Camiseta streetwear com estampa autoral. Consulte opções de arte e cores.",badge:"ESTAMPA AUTORAL",colors:[0,1,2,3,4,5],sizes:["P","M","G","GG","G1","G2"],image:"",imagesByColor:{}},
 {id:6,name:"GEEK CULT",category:"Geek",price:"A partir de R$ 119,00",description:"Uma camiseta para mostrar suas referências e universos favoritos.",badge:"GEEK",colors:[0,1,2,3,4,5],sizes:["P","M","G","GG","G1","G2"],image:"",imagesByColor:{}},
 {id:7,name:"GARAGE CLUB",category:"Carros",price:"A partir de R$ 119,00",description:"Estampa inspirada na cultura automotiva. Personalização sob demanda.",badge:"AUTOMOTIVO",colors:[0,1,2,3,4,5],sizes:["P","M","G","GG","G1","G2"],image:"",imagesByColor:{}},
 {id:8,name:"FÉ E PROPÓSITO",category:"Religiosas",price:"A partir de R$ 119,00",description:"Camiseta com mensagem de fé, com opções de cor e estampa.",badge:"RELIGIOSA",colors:[0,1,2,3,4,5],sizes:["P","M","G","GG","G1","G2"],image:"image/produtos/religiosas/fe-e-proposito.jpg",imagesByColor:{}}
];

function shirtMockup(colorIndex, productId = 1) {
  const color = colorOptions[colorIndex] || colorOptions[0];
  const isLight = ["#f5f2e9"].includes(color.hex);
  const seam = isLight ? "#d5d1c7" : "#ffffff2b";
  const graphic = productId === 4 || productId >= 5;
  const print = graphic
    ? `<g fill="${isLight ? "#22221e" : "#f4f0e6"}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900"><text x="200" y="245" font-size="20">YOUR</text><text x="200" y="270" font-size="27">IDEA HERE</text><path d="M158 282h84" stroke="${isLight ? "#22221e" : "#d8ff3e"}" stroke-width="4"/></g>`
    : (productId === 3 ? `<text x="200" y="258" fill="${isLight ? "#22221e" : "#f4f0e6"}" text-anchor="middle" font-family="Arial" font-size="10" letter-spacing="3">IN.PRESS</text>` : "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 440">
  <rect width="400" height="440" fill="#eeece5"/>
  <ellipse cx="200" cy="389" rx="104" ry="12" fill="#000" opacity=".08"/>
  <path d="M139 55 L164 42 Q200 59 236 42 L261 55 L334 94 L301 164 L267 145 L267 365 Q200 380 133 365 L133 145 L99 164 L66 94 Z" fill="${color.hex}" stroke="${seam}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M164 43 Q164 77 200 78 Q236 77 236 43" fill="none" stroke="${seam}" stroke-width="5"/>
  <path d="M134 145 L155 158 M266 145 L245 158 M142 354 Q200 366 258 354" fill="none" stroke="${seam}" stroke-width="1.5" opacity=".8"/>
  ${print}
  </svg>`;
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

// Prioriza a foto específica da cor, depois a foto padrão e, por último, o mockup.
function productPhoto(product, colorIndex) {
  const colorName = colorOptions[colorIndex]?.name;
  return product.imagesByColor?.[colorName] || product.image || shirtMockup(colorIndex, product.id);
}

function setProductPhoto(img, product, colorIndex) {
  const fallback = shirtMockup(colorIndex, product.id);
  img.onerror = () => {
    img.onerror = null;
    img.src = fallback;
  };
  img.src = productPhoto(product, colorIndex);
  img.alt = `${product.name} na cor ${colorOptions[colorIndex].name}`;
}

// Supabase (configurado em supabase-config.js). Se ainda não estiver configurado,
// a loja continua funcionando com o catálogo local abaixo.
const supabaseReady = window.STORE_CONFIG?.supabaseUrl && window.STORE_CONFIG?.supabaseAnonKey
  && !window.STORE_CONFIG.supabaseUrl.includes("SEU-PROJETO");
const supabaseClient = supabaseReady
  ? window.supabase.createClient(window.STORE_CONFIG.supabaseUrl, window.STORE_CONFIG.supabaseAnonKey)
  : null;
const localProducts = products.slice();

function fromDatabaseProduct(row) {
  const colorNames = Array.isArray(row.colors) ? row.colors : colorOptions.map(c => c.name);
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    description: row.description || "",
    badge: row.badge || row.category.toUpperCase(),
    colors: colorNames.map(name => colorOptions.findIndex(c => c.name === name)).filter(i => i >= 0),
    sizes: Array.isArray(row.sizes) ? row.sizes : ["P","M","G","GG","G1","G2"],
    image: row.image_url || "",
    imagesByColor: row.images_by_color || {}
  };
}

async function loadCatalog() {
  if (!supabaseClient) return;
  try {
    const { data, error } = await supabaseClient
      .from("products")
      .select("id,name,category,price,description,badge,colors,sizes,image_url,images_by_color,is_active,sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) throw error;
    if (data && data.length) {
      products = data.map(fromDatabaseProduct);
    } else {
      products = [];
    }
    refreshCategoryFilters();
    renderProducts(document.querySelector(".filter.active")?.dataset.category || "Todas");
  } catch (error) {
    console.error("Não foi possível carregar o catálogo do Supabase:", error);
    products = localProducts;
    refreshCategoryFilters();
    renderProducts();
  }
}

function refreshCategoryFilters() {
  const filters = document.getElementById("filters");
  const known = new Set([...filters.querySelectorAll("[data-category]")].map(b => b.dataset.category));
  [...new Set(products.map(p => p.category).filter(Boolean))].forEach(category => {
    if (known.has(category)) return;
    const button = document.createElement("button");
    button.className = "filter";
    button.dataset.category = category;
    button.textContent = category;
    filters.appendChild(button);
  });
}

const grid = document.getElementById("productGrid");
const modal = document.getElementById("productModal");
let selectedProduct = null;

function renderProducts(category = "Todas") {
  const filtered = category === "Todas" ? products : products.filter(p => p.category === category);
  if (!filtered.length) {
    grid.innerHTML = '<p class="catalog-empty">Nenhum produto disponível nesta categoria no momento.</p>';
    return;
  }
  grid.innerHTML = filtered.map(p => {
    const initialColor = p.colors[0];
    return `
    <article class="product-card" data-product="${p.id}">
      <div class="product-image">
        <img class="catalog-shirt" src="${shirtMockup(initialColor, p.id)}" alt="${p.name} na cor ${colorOptions[initialColor].name}" loading="lazy">
        <span class="product-badge">${p.badge}</span>
        <button class="quick-view" type="button" data-open-product="${p.id}">VER DETALHES ↗</button>
      </div>
      <div class="product-meta"><span>${p.name}</span><strong>${p.price}</strong></div>
      <div class="product-subtitle">${p.category.toUpperCase()} · SOB DEMANDA</div>
      <div class="swatch-row" aria-label="Escolha uma cor">
        ${p.colors.map((ci, idx) => `<button class="swatch ${idx === 0 ? "selected" : ""}" type="button" data-swatch="${ci}" data-product-id="${p.id}" title="${colorOptions[ci].name}" aria-label="${colorOptions[ci].name}" style="--swatch:${colorOptions[ci].hex}"></button>`).join("")}
      </div>
      <div class="selected-color" id="selected-color-${p.id}">${colorOptions[initialColor].name}</div>
      <button class="size-button" type="button" data-open-product="${p.id}">${p.id === 4 ? "PERSONALIZAR" : "SELECIONAR TAMANHO"}</button>
    </article>`;
  }).join("");

  // Aplica as fotos reais configuradas em cada produto.
  filtered.forEach(product => {
    const card = grid.querySelector(`[data-product="${product.id}"]`);
    const img = card?.querySelector(".catalog-shirt");
    if (img) setProductPhoto(img, product, product.colors[0]);
  });
}
renderProducts();
loadCatalog();

grid.addEventListener("click", e => {
  const swatch = e.target.closest("[data-swatch]");
  if (swatch) {
    e.stopPropagation();
    const card = swatch.closest(".product-card");
    const product = products.find(p => String(p.id) === String(swatch.dataset.productId));
    const colorIndex = Number(swatch.dataset.swatch);
    setProductPhoto(card.querySelector(".catalog-shirt"), product, colorIndex);
    card.querySelectorAll(".swatch").forEach(s => s.classList.toggle("selected", s === swatch));
    card.querySelector(`#selected-color-${product.id}`).textContent = colorOptions[colorIndex].name;
    return;
  }
  const opener = e.target.closest("[data-open-product]");
  if (opener) openProduct(opener.dataset.openProduct);
});
document.getElementById("filters").addEventListener("click", e => {
  const button = e.target.closest("[data-category]");
  if (!button) return;
  document.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b === button));
  renderProducts(button.dataset.category);
});

function openProduct(id) {
  selectedProduct = products.find(p => String(p.id) === String(id));
  if (!selectedProduct) return;
  setProductPhoto(document.getElementById("modalImage"), selectedProduct, Number(document.getElementById("modalColor").value));
  document.getElementById("modalTitle").textContent = selectedProduct.name;
  document.getElementById("modalCategory").textContent = `CATÁLOGO / ${selectedProduct.category}`;
  document.getElementById("modalDescription").textContent = selectedProduct.description;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function closeModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}


document.getElementById("modalColor").addEventListener("change", () => {
  if (selectedProduct) {
    const colorIndex = Number(document.getElementById("modalColor").value);
    setProductPhoto(document.getElementById("modalImage"), selectedProduct, colorIndex);
  }
});

document.getElementById("modalClose").addEventListener("click", closeModal);
modal.addEventListener("click", e => { if (e.target.dataset.close === "true") closeModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

function openWhatsApp(message) {
  if (WHATSAPP_NUMBER === "5500000000000") {
    alert("Antes de usar o site, configure seu número comercial na variável WHATSAPP_NUMBER no arquivo script.js.");
    return;
  }
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
}
document.getElementById("orderProduct").addEventListener("click", () => {
  if (!selectedProduct) return;
  const model = document.getElementById("modalModel").value;
  const color = colorOptions[Number(document.getElementById("modalColor").value)].name;
  const size = document.getElementById("modalSize").value;
  openWhatsApp(`Olá! Tenho interesse na estampa "${selectedProduct.name}".\nCategoria: ${selectedProduct.category}\nModelo: ${model}\nCor: ${color}\nTamanho: ${size}\nPode me informar o valor e o prazo?`);
});

const fileInput = document.getElementById("artFile");
fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  const name = document.getElementById("fileName");
  if (!file) { name.textContent = "PNG, JPG, SVG ou PDF · até 10 MB"; return; }
  if (file.size > 10 * 1024 * 1024) {
    alert("O arquivo ultrapassa 10 MB. Escolha um arquivo menor.");
    fileInput.value = "";
    name.textContent = "PNG, JPG, SVG ou PDF · até 10 MB";
    return;
  }
  name.textContent = file.name;
});
document.getElementById("customForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = document.getElementById("customerName").value.trim();
  const phone = document.getElementById("customerPhone").value.trim();
  const model = document.getElementById("shirtModel").value;
  const size = document.getElementById("shirtSize").value;
  const description = document.getElementById("artDescription").value.trim() || "Ainda vou explicar melhor a ideia.";
  const file = fileInput.files[0];
  const message = `Olá! Quero solicitar um orçamento para uma camiseta personalizada.\n\nNome: ${name}\nMeu WhatsApp: ${phone}\nModelo: ${model}\nTamanho: ${size}\nIdeia: ${description}\nArquivo selecionado: ${file ? file.name : "Não anexei arquivo ainda"}\n\nMe orienta sobre valores e próximos passos?`;
  openWhatsApp(message);
});
document.getElementById("menuToggle").addEventListener("click", () => document.querySelector(".desktop-nav").classList.toggle("show"));
document.querySelectorAll(".desktop-nav a").forEach(a => a.addEventListener("click", () => document.querySelector(".desktop-nav").classList.remove("show")));
document.getElementById("year").textContent = new Date().getFullYear();