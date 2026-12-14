const config = window.STORE_CONFIG || {};
const configured = config.supabaseUrl && config.supabaseAnonKey && !config.supabaseUrl.includes("SEU-PROJETO") && !config.supabaseAnonKey.includes("SUA_CHAVE");
const client = configured && window.supabase ? window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey) : null;
const $ = id => document.getElementById(id);
const colors = ["Preta","Branca","Cinza","Marrom","Azul-marinho","Verde"];
let editingProduct = null;
let currentUser = null;

function message(element, text, error=false){element.textContent=text;element.classList.toggle("error",error)}
function escapeHTML(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function slug(value){return String(value).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}

function buildColorChoices(){
  $("colorChoices").innerHTML=colors.map((color,i)=>`<label class="check-item"><input type="checkbox" value="${color}" ${i<6?"checked":""}>${color}</label>`).join("");
}
buildColorChoices();

function showLogin(){ $("loginPanel").hidden=false; $("dashboard").hidden=true; }
function showDashboard(){ $("loginPanel").hidden=true; $("dashboard").hidden=false; }

async function verifyAdmin(user){
  const {data,error}=await client.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();
  if(error) throw error;
  if(!data) throw new Error("Seu usuário está autenticado, mas ainda não foi autorizado como administrador. Siga a etapa de autorização no arquivo LEIA-ME-SUPABASE.txt.");
}

async function start(){
  if(!client){message($("loginMessage"),"Configure a URL e a chave pública no arquivo supabase-config.js antes de acessar o painel.",true);return;}
  const {data:{session}}=await client.auth.getSession();
  if(session){
    try{await verifyAdmin(session.user);currentUser=session.user;showDashboard();await loadProducts();}
    catch(error){await client.auth.signOut();showLogin();message($("loginMessage"),error.message,true);}
  }else showLogin();
  client.auth.onAuthStateChange((_event,session)=>{if(!session){currentUser=null;showLogin();}});
}

$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();if(!client)return;
  const button=e.submitter;button.disabled=true;message($("loginMessage"),"Verificando acesso...");
  try{
    const {data,error}=await client.auth.signInWithPassword({email:$("loginEmail").value.trim(),password:$("loginPassword").value});
    if(error)throw error;
    await verifyAdmin(data.user);currentUser=data.user;showDashboard();await loadProducts();
  }catch(error){await client.auth.signOut();message($("loginMessage"),error.message,true);}
  finally{button.disabled=false;}
});

$("logoutButton").addEventListener("click",async()=>{await client.auth.signOut();resetForm();showLogin();});

function selectedColors(){return [...$("colorChoices").querySelectorAll("input:checked")].map(i=>i.value)}
function resetForm(){
  $("productForm").reset();$("productId").value="";$("productSizes").value="P, M, G, GG, G1, G2";$("productActive").checked=true;
  $("colorChoices").querySelectorAll("input").forEach(i=>i.checked=true);
  $("formTitle").textContent="Novo produto";$("currentImageWrap").hidden=true;$("productImage").value="";editingProduct=null;message($("formMessage"),"");
}
$("resetButton").addEventListener("click",resetForm);

async function uploadImage(file,category){
  if(!file)return editingProduct?.image_url||null;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("Use uma imagem JPG, PNG ou WebP.");
  if(file.size>6*1024*1024)throw new Error("A imagem deve ter no máximo 6 MB.");
  const ext=file.name.split(".").pop().toLowerCase();
  const path=`${slug(category)||"outros"}/${Date.now()}-${slug(file.name.replace(/\.[^.]+$/,"imagem"))}.${ext}`;
  const {error}=await client.storage.from("product-images").upload(path,file,{cacheControl:"3600",upsert:false,contentType:file.type});
  if(error)throw error;
  const {data}=client.storage.from("product-images").getPublicUrl(path);
  return data.publicUrl;
}

$("productForm").addEventListener("submit",async e=>{
  e.preventDefault();const button=$("saveButton");button.disabled=true;message($("formMessage"),"Salvando produto...");
  try{
    const name=$("productName").value.trim(),category=$("productCategory").value.trim();
    const imageUrl=await uploadImage($("productImage").files[0],category);
    const payload={name,category,price:$("productPrice").value.trim(),description:$("productDescription").value.trim(),badge:$("productBadge").value.trim()||category.toUpperCase(),colors:selectedColors(),sizes:$("productSizes").value.split(",").map(x=>x.trim()).filter(Boolean),image_url:imageUrl,images_by_color:editingProduct?.images_by_color||{},is_active:$("productActive").checked};
    if(!payload.colors.length)throw new Error("Selecione pelo menos uma cor.");
    if(!payload.sizes.length)throw new Error("Informe pelo menos um tamanho.");
    let result;
    if(editingProduct){result=await client.from("products").update(payload).eq("id",editingProduct.id);}
    else{result=await client.from("products").insert(payload);}
    if(result.error)throw result.error;
    message($("formMessage"),"Produto salvo com sucesso!");resetForm();await loadProducts();
  }catch(error){message($("formMessage"),error.message,true);}
  finally{button.disabled=false;}
});

async function loadProducts(){
  const {data,error}=await client.from("products").select("*").order("sort_order",{ascending:true}).order("created_at",{ascending:false});
  if(error){$("productList").innerHTML=`<p class="empty">${escapeHTML(error.message)}</p>`;return;}
  $("productCount").textContent=data.length;
  if(!data.length){$("productList").innerHTML='<p class="empty">Nenhum produto cadastrado. Use o formulário para adicionar o primeiro.</p>';return;}
  $("productList").innerHTML=data.map(p=>`<article class="admin-product" data-id="${escapeHTML(p.id)}"><img src="${escapeHTML(p.image_url||"")}" alt="" onerror="this.style.visibility='hidden'"><div><h3>${escapeHTML(p.name)}</h3><p>${escapeHTML(p.category)} · ${escapeHTML(p.price)}</p><span class="status ${p.is_active?"":"off"}">${p.is_active?"ATIVO NA LOJA":"INATIVO"}</span></div><div class="actions"><button type="button" data-edit="${escapeHTML(p.id)}">EDITAR</button><button type="button" class="delete" data-delete="${escapeHTML(p.id)}">EXCLUIR</button></div></article>`).join("");
  window.adminProducts=data;
}

$("productList").addEventListener("click",async e=>{
  const edit=e.target.closest("[data-edit]");const del=e.target.closest("[data-delete]");
  if(edit){const p=(window.adminProducts||[]).find(x=>String(x.id)===edit.dataset.edit);if(!p)return;editingProduct=p;$("productId").value=p.id;$("productName").value=p.name;$("productCategory").value=p.category;$("productPrice").value=p.price;$("productDescription").value=p.description||"";$("productBadge").value=p.badge||"";$("productSizes").value=(p.sizes||[]).join(", ");$("productActive").checked=p.is_active;$("colorChoices").querySelectorAll("input").forEach(i=>i.checked=(p.colors||[]).includes(i.value));$("productImage").value="";$("formTitle").textContent="Editar produto";if(p.image_url){$("currentImage").src=p.image_url;$("currentImageWrap").hidden=false;}else{$("currentImageWrap").hidden=true;}message($("formMessage"),"Edite os campos e salve as alterações.");window.scrollTo({top:0,behavior:"smooth"});}
  if(del){const p=(window.adminProducts||[]).find(x=>String(x.id)===del.dataset.delete);if(!p||!confirm(`Excluir o produto “${p.name}”? Esta ação não pode ser desfeita.`))return;del.disabled=true;const {error}=await client.from("products").delete().eq("id",p.id);if(error){alert(error.message);del.disabled=false;}else await loadProducts();}
});

start();
