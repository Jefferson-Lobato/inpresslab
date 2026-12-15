const config = window.STORE_CONFIG || {};
const configured = config.supabaseUrl && config.supabaseAnonKey && !config.supabaseUrl.includes("SEU-PROJETO") && !config.supabaseAnonKey.includes("SUA_CHAVE");
const client = configured && window.supabase ? window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey) : null;
const $ = id => document.getElementById(id);
const colors = ["Preta","Branca","Cinza","Marrom","Azul-marinho","Verde"];
const models = ["Oversized","Tradicional","Babylook","Dry fit","Infantil","Regata"];
const sizes = ["PP","P","M","G","GG","XG","G1","G2","G3"];
let editingProduct = null;
let currentUser = null;
let draftImagesByColor = {};

function message(element, text, error=false){element.textContent=text;element.classList.toggle("error",error)}
function escapeHTML(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function slug(value){return String(value).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
function asImageArray(value){if(Array.isArray(value))return value.filter(Boolean);return typeof value==="string"&&value?[value]:[]}

function buildChoices(){
  $("colorChoices").innerHTML=colors.map(color=>`<label class="check-item"><input type="checkbox" value="${escapeHTML(color)}">${escapeHTML(color)}</label>`).join("");
  $("modelChoices").innerHTML=models.map(model=>`<label class="check-item"><input type="checkbox" value="${escapeHTML(model)}">${escapeHTML(model)}</label>`).join("");
  $("sizeChoices").innerHTML=sizes.map(size=>`<label class="check-item"><input type="checkbox" value="${escapeHTML(size)}">${escapeHTML(size)}</label>`).join("");
}
buildChoices();
function checkedValues(id){return [...$(id).querySelectorAll("input:checked")].map(i=>i.value)}
function setChecked(id, values){$(id).querySelectorAll("input").forEach(i=>i.checked=(values||[]).includes(i.value))}
function selectedColors(){return checkedValues("colorChoices")}
function renderColorImageFields(){
  const selected=selectedColors();
  const host=$("colorImageFields");
  Object.keys(draftImagesByColor).forEach(c=>{if(!selected.includes(c))delete draftImagesByColor[c]});
  host.innerHTML=selected.map(color=>{
    const urls=asImageArray(draftImagesByColor[color]);
    return `<div class="color-image-card" data-color-images="${escapeHTML(color)}"><div class="color-image-heading"><strong>FOTOGRAFIAS — ${escapeHTML(color)}</strong><span>${urls.length} foto(s) já salva(s)</span></div><div class="image-thumb-list">${urls.map((url,i)=>`<div class="image-thumb"><img src="${escapeHTML(url)}" alt="Foto ${escapeHTML(color)}"><button type="button" data-remove-image="${i}" aria-label="Remover foto">×</button></div>`).join("")}</div><label class="upload-label">CLIQUE PARA ESCOLHER FOTOS DESTA COR<input type="file" data-color-upload="${escapeHTML(color)}" accept="image/jpeg,image/png,image/webp" multiple><small>Selecione uma ou mais imagens JPG, PNG ou WebP (máximo de 6 MB por arquivo).</small><span class="upload-status" data-upload-status>Nenhum arquivo novo selecionado.</span></label></div>`;
  }).join("") || '<p class="field-help">Marque uma ou mais cores para configurar as fotografias.</p>';
}
$("colorChoices").addEventListener("change",renderColorImageFields);
$("colorImageFields").addEventListener("change",e=>{
  const input=e.target.closest("input[type=file][data-color-upload]");
  if(!input)return;
  const status=input.closest(".upload-label")?.querySelector("[data-upload-status]");
  if(status){const files=[...(input.files||[])];status.textContent=files.length?`${files.length} arquivo(s) selecionado(s): ${files.map(f=>f.name).join(", ")}`:"Nenhum arquivo novo selecionado.";}
});
$("colorImageFields").addEventListener("click",e=>{
  const btn=e.target.closest("[data-remove-image]");if(!btn)return;
  const card=btn.closest("[data-color-images]");const color=card.dataset.colorImages;const index=Number(btn.dataset.removeImage);
  draftImagesByColor[color].splice(index,1);renderColorImageFields();
});
function showLogin(){$("loginPanel").hidden=false;$("dashboard").hidden=true}
function showDashboard(){$("loginPanel").hidden=true;$("dashboard").hidden=false}
async function verifyAdmin(user){const {data,error}=await client.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();if(error)throw error;if(!data)throw new Error("Seu usuário está autenticado, mas não foi autorizado como administrador.")}
async function start(){if(!client){message($("loginMessage"),"Configure a URL e a chave pública no arquivo supabase-config.js antes de acessar o painel.",true);return}const {data:{session}}=await client.auth.getSession();if(session){try{await verifyAdmin(session.user);currentUser=session.user;showDashboard();await loadProducts()}catch(error){await client.auth.signOut();showLogin();message($("loginMessage"),error.message,true)}}else showLogin();client.auth.onAuthStateChange((_event,session)=>{if(!session){currentUser=null;showLogin()}})}
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();if(!client)return;const button=e.submitter;button.disabled=true;message($("loginMessage"),"Verificando acesso...");try{const {data,error}=await client.auth.signInWithPassword({email:$("loginEmail").value.trim(),password:$("loginPassword").value});if(error)throw error;await verifyAdmin(data.user);currentUser=data.user;showDashboard();await loadProducts()}catch(error){await client.auth.signOut();message($("loginMessage"),error.message,true)}finally{button.disabled=false}});
$("logoutButton").addEventListener("click",async()=>{await client.auth.signOut();resetForm();showLogin()});
function resetForm(){
  $("productForm").reset();$("productId").value="";setChecked("colorChoices",[]);setChecked("modelChoices",[]);setChecked("sizeChoices",["P","M","G","GG"]);draftImagesByColor={};renderColorImageFields();
  $("productActive").checked=true;$("formTitle").textContent="Novo produto";editingProduct=null;message($("formMessage"),"");
}
$("resetButton").addEventListener("click",resetForm);
async function uploadImages(files,category,color){
  const urls=[];
  for(const file of files){if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error(`Formato inválido em ${file.name}. Use JPG, PNG ou WebP.`);if(file.size>6*1024*1024)throw new Error(`A imagem ${file.name} ultrapassa 6 MB.`);const ext=file.name.split(".").pop().toLowerCase();const path=`${slug(category)||"outros"}/${slug(color)}/${Date.now()}-${crypto.randomUUID()}-${slug(file.name.replace(/\.[^.]+$/,"imagem"))}.${ext}`;const {error}=await client.storage.from("product-images").upload(path,file,{cacheControl:"3600",upsert:false,contentType:file.type});if(error)throw error;const {data}=client.storage.from("product-images").getPublicUrl(path);urls.push(data.publicUrl)}return urls;
}
$("productForm").addEventListener("submit",async e=>{
  e.preventDefault();const button=$("saveButton");button.disabled=true;message($("formMessage"),"Salvando produto e fotografias...");
  try{
    const name=$("productName").value.trim(),category=$("productCategory").value.trim();
    const chosenColors=selectedColors(),chosenModels=checkedValues("modelChoices"),chosenSizes=checkedValues("sizeChoices");
    if(!chosenColors.length)throw new Error("Marque pelo menos uma cor.");if(!chosenModels.length)throw new Error("Marque pelo menos um modelo de camiseta.");if(!chosenSizes.length)throw new Error("Marque pelo menos um tamanho.");
    const images={};
    for(const color of chosenColors){const existing=asImageArray(draftImagesByColor[color]);const input=$("colorImageFields").querySelector(`[data-color-upload="${CSS.escape(color)}"]`);const added=await uploadImages([...(input?.files||[])],category,color);images[color]=[...existing,...added]}
    const firstPhoto=chosenColors.flatMap(c=>images[c]||[])[0]||editingProduct?.image_url||null;
    const payload={name,category,price:$("productPrice").value.trim(),description:$("productDescription").value.trim(),badge:$("productBadge").value.trim()||category.toUpperCase(),colors:chosenColors,models:chosenModels,sizes:chosenSizes,image_url:firstPhoto,images_by_color:images,is_active:$("productActive").checked};
    const result=editingProduct?await client.from("products").update(payload).eq("id",editingProduct.id):await client.from("products").insert(payload);
    if(result.error)throw result.error;message($("formMessage"),"Produto salvo com sucesso!");resetForm();await loadProducts();
  }catch(error){message($("formMessage"),error.message,true)}finally{button.disabled=false}
});
async function loadProducts(){const {data,error}=await client.from("products").select("*").order("sort_order",{ascending:true}).order("created_at",{ascending:false});if(error){$("productList").innerHTML=`<p class="empty">${escapeHTML(error.message)}</p>`;return}$("productCount").textContent=data.length;if(!data.length){$("productList").innerHTML='<p class="empty">Nenhum produto cadastrado. Use o formulário para adicionar o primeiro.</p>';return}$("productList").innerHTML=data.map(p=>{const first=asImageArray(p.images_by_color?.[p.colors?.[0]])[0]||p.image_url||"";return `<article class="admin-product" data-id="${escapeHTML(p.id)}"><img src="${escapeHTML(first)}" alt="" onerror="this.style.visibility='hidden'"><div><h3>${escapeHTML(p.name)}</h3><p>${escapeHTML(p.category)} · ${escapeHTML(p.price)}</p><p>${escapeHTML((p.models||[]).join(", "))} · ${(p.colors||[]).length} cor(es) · ${(p.sizes||[]).length} tamanho(s)</p><span class="status ${p.is_active?"":"off"}">${p.is_active?"ATIVO NA LOJA":"INATIVO"}</span></div><div class="actions"><button type="button" data-edit="${escapeHTML(p.id)}">EDITAR</button><button type="button" class="delete" data-delete="${escapeHTML(p.id)}">EXCLUIR</button></div></article>`}).join("");window.adminProducts=data}
$("productList").addEventListener("click",async e=>{
  const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");
  if(edit){const p=(window.adminProducts||[]).find(x=>String(x.id)===edit.dataset.edit);if(!p)return;editingProduct=p;$("productId").value=p.id;$("productName").value=p.name;$("productCategory").value=p.category;$("productPrice").value=p.price;$("productDescription").value=p.description||"";$("productBadge").value=p.badge||"";$("productActive").checked=p.is_active;setChecked("colorChoices",p.colors||[]);setChecked("modelChoices",p.models||["Tradicional"]);setChecked("sizeChoices",p.sizes||[]);draftImagesByColor={};(p.colors||[]).forEach(color=>{draftImagesByColor[color]=asImageArray(p.images_by_color?.[color])});if(!Object.values(draftImagesByColor).some(a=>a.length)&&p.image_url&&p.colors?.[0])draftImagesByColor[p.colors[0]]=[p.image_url];renderColorImageFields();$("formTitle").textContent="Editar produto";message($("formMessage"),"Adicione ou remova fotografias e atualize as opções disponíveis.");window.scrollTo({top:0,behavior:"smooth"})}
  if(del){const p=(window.adminProducts||[]).find(x=>String(x.id)===del.dataset.delete);if(!p||!confirm(`Excluir o produto “${p.name}”? Esta ação não pode ser desfeita.`))return;del.disabled=true;const {error}=await client.from("products").delete().eq("id",p.id);if(error){alert(error.message);del.disabled=false}else await loadProducts()}
});
start();
