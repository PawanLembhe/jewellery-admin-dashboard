// 🔐 Protect page

if (localStorage.getItem("isLoggedIn") !== "true") {
  window.location.href = "login.html";
}

let products = JSON.parse(localStorage.getItem("products")) || [];

if (!Array.isArray(products)) {
  products = [];
}

console.log("Dashboard JS Loaded Successfully");
let totalOrders = Number(localStorage.getItem("totalOrders")) || 0;
let revenue = Number(localStorage.getItem("revenue")) || 0;
let billingRecords = JSON.parse(localStorage.getItem("billingRecords")) || [];
let invoiceItems = [];
// logout
function logout() {
  let confirmLogout = confirm("Are you sure you want to logout?");

  if (confirmLogout) {
    localStorage.removeItem("isLoggedIn");
    window.location.href = "login.html";
  }
}

// navigation
function showSection(section) {
  document.getElementById("dashboard").style.display = "none";
  document.getElementById("products").style.display = "none";
  document.getElementById("settings").style.display = "none";
  document.getElementById("invoice").style.display = "none";

  document.getElementById(section).style.display = "block";

  // 🔥 load dropdown when invoice opens
  if (section === "invoice") {
    loadProductOptions();
  }
}

// product system

function addProduct() {
  let name = document.getElementById("productName").value.trim();
  let price = Number(document.getElementById("productPrice").value);
  let qty = Number(document.getElementById("productQty").value);
  let imageFile = document.getElementById("productImage").files[0];

  if (!name || price <= 0 || qty < 0) {
    alert("Please enter valid product details");
    return;
  }

  let editIndex = localStorage.getItem("editIndex");

  function save(imageData) {

    let productData = {
      name,
      price,
      qty,
      image: imageData || ""
    };

    // 🔥 IF EDIT MODE
    if (editIndex !== null && editIndex !== undefined && editIndex !== "") {
      products[editIndex] = productData;
      localStorage.removeItem("editIndex");
    } 
    // ➕ ADD NEW PRODUCT
    else {
      products.push(productData);
    }

    localStorage.setItem("products", JSON.stringify(products));

    displayProducts();
    loadProductOptions();
    updateTotalProducts();
    loadChart();

    document.getElementById("productName").value = "";
    document.getElementById("productPrice").value = "";
    document.getElementById("productQty").value = "";
    document.getElementById("productImage").value = "";
  }

  if (imageFile) {
    let reader = new FileReader();
    reader.onload = function () {
      save(reader.result);
    };
    reader.readAsDataURL(imageFile);
  } else {
    save("");
  }
}


function displayProducts() {
  let list = document.getElementById("productList");
  list.innerHTML = "";

  products.forEach((p, index) => {
    let div = document.createElement("div");

    div.innerHTML = `
      <div style="border:1px solid #ccc; padding:10px; margin:10px;">
        ${p.image ? `<img src="${p.image}" width="80" height="80">` : ""}
        <h3>${p.name}</h3>
        <p>Price: ₹${p.price}</p>
        <p>Stock: ${p.qty}</p>

        <button onclick="editProduct(${index})">Edit</button>
        <button onclick="deleteProduct(${index})" style="background:red;color:white;">
          Delete
        </button>
      </div>
    `;

    list.appendChild(div);
  });
}

function changePassword() {
  let oldPass = document.getElementById("oldPass").value;
  let newPass = document.getElementById("newPass").value;
  let confirmPass = document.getElementById("confirmPass").value;

  let savedPass = localStorage.getItem("password");

  if (oldPass !== savedPass) {
    document.getElementById("passMessage").textContent = "Old password is incorrect";
    return;
  }

  if (newPass !== confirmPass) {
    document.getElementById("passMessage").textContent = "Passwords do not match";
    return;
  }

  if (newPass.length < 4) {
    document.getElementById("passMessage").textContent = "Password must be at least 4 characters";
    return;
  }

  localStorage.setItem("password", newPass);
  document.getElementById("passMessage").textContent = "Password updated successfully!";
}

function deleteProduct(index) {
  if (confirm("Are you sure you want to delete this product?")) {
    products.splice(index, 1);

    localStorage.setItem("products", JSON.stringify(products));

    displayProducts(); // refresh UI
    loadProductOptions(); // refresh invoice dropdown
  }
  updateTotalProducts();
loadChart();
}

function editProduct(index) {
  let product = products[index];

  document.getElementById("productName").value = product.name;
  document.getElementById("productPrice").value = product.price;
  document.getElementById("productQty").value = product.qty;

  localStorage.setItem("editIndex", index);
}

function saveAndRefresh() {
  localStorage.setItem("products", JSON.stringify(products));
  displayProducts();

  // clear inputs
  document.getElementById("name").value = "";
  document.getElementById("price").value = "";
  document.getElementById("image").value = "";
}

function searchProduct() {
  let search = document.getElementById("search").value.toLowerCase();

  let list = document.getElementById("productList");
  list.innerHTML = "";

  let found = false;

  products.forEach((p, index) => {
    if (p.name.toLowerCase().includes(search)) {

      let div = document.createElement("div");

      div.innerHTML = `
        <div style="border:1px solid #ccc; padding:10px; margin:10px;">
          ${p.image ? `<img src="${p.image}" width="80">` : ""}
          <h3>${p.name}</h3>
          <p>₹${p.price}</p>

          <button onclick="editProduct(${index})">Edit</button>
          <button onclick="deleteProduct(${index})">Delete</button>
        </div>
      `;

      list.appendChild(div);
      found = true;
    }
  });

  if (!found) {
    list.innerHTML = "<p>No products found</p>";
  }
}

let chart;

function loadChart() {
  let canvas = document.getElementById("productChart");
  if (!canvas) return;

  let ctx = canvas.getContext("2d");

  let names = products.map(p => p.name);
  let stock = products.map(p => p.qty);

  if (chart) chart.destroy();

  chart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: names,
      datasets: [{
        label: "Stock Remaining",
        data: stock
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: {
          beginAtZero: true
        }
      }
    }
  });
}

function generateInvoice() {
  const { jsPDF } = window.jspdf;
  let doc = new jsPDF();

  let name = document.getElementById("customerName").value;

  if (!name || invoiceItems.length === 0) {
    alert("Add customer and items");
    return;
  }

  doc.setFontSize(18);
  doc.text("JEWELLERY INVOICE", 20, 20);

  doc.setFontSize(12);
  doc.text(`Customer: ${name}`, 20, 40);
  doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, 50);

  // Table headers
  let y = 70;
  doc.text("Product", 20, y);
  doc.text("Price", 80, y);
  doc.text("Qty", 120, y);
  doc.text("Total", 160, y);

  doc.line(20, y + 2, 190, y + 2);

  y += 10;

  let subtotal = 0;

  invoiceItems.forEach(item => {
    doc.text(item.name, 20, y);
    doc.text(`₹${item.price}`, 80, y);
    doc.text(`${item.qty}`, 120, y);
    doc.text(`₹${item.total}`, 160, y);

    subtotal += item.total;
    y += 10;
  });

  let gst = subtotal * 0.18;
  let grandTotal = subtotal + gst;
  revenue += grandTotal;

billingRecords.push({
  customer: name,
  items: [...invoiceItems],
  total: grandTotal,
  date: new Date().toLocaleString()
});

// save to localStorage
localStorage.setItem("billingRecords", JSON.stringify(billingRecords));
localStorage.setItem("revenue", revenue);
totalOrders += 1;
localStorage.setItem("totalOrders", totalOrders);

  y += 10;
  doc.line(20, y, 190, y);

  y += 10;
  doc.text(`Subtotal: ₹${subtotal}`, 130, y);

  y += 10;
  doc.text(`GST (18%): ₹${gst.toFixed(2)}`, 130, y);

  y += 10;
  doc.setFontSize(14);
  doc.text(`Grand Total: ₹${grandTotal.toFixed(2)}`, 130, y);

  y += 20;
  doc.setFontSize(10);
  doc.text("Thank you for your purchase!", 20, y);

  doc.save("invoice.pdf");

// 1. update stock
updateStockFromInvoice();

// 2. update UI
displayProducts();
loadProductOptions();
updateTotalProducts();
loadChart();

// 3. save billing data
localStorage.setItem("products", JSON.stringify(products));

};




function fillProductDetails() {
  let index = document.getElementById("productSelect").value;

  if (index === "") return;

  let product = products[index];

  document.getElementById("productPrice").value = product.price;
  
}

function addToInvoice() {
  let index = document.getElementById("productSelect").value;
  let qty = Number(document.getElementById("quantity").value);

  if (index === "" || !qty) {
    alert("Select product and quantity");
    return;
  }

  let product = products[index];

  // ❌ STOCK CHECK (IMPORTANT)
  if (qty > product.qty) {
    alert("Not enough stock available!");
    return;
  }

  let item = {
    name: product.name,
    price: Number(product.price),
    qty: qty,
    total: product.price * qty
  };

  invoiceItems.push(item);
  displayInvoiceItems();
}

function displayInvoiceItems() {
  let list = document.getElementById("invoiceList");
  list.innerHTML = "";

  let subtotal = 0;

  invoiceItems.forEach((item, i) => {
    subtotal += item.total;

    let li = document.createElement("li");

    li.innerHTML = `
      ${item.name} - ₹${item.price} x ${item.qty} = ₹${item.total}
      <button onclick="removeItem(${i})">❌ Remove</button>
    `;

    list.appendChild(li);
  });

  let gst = subtotal * 0.18;
  let grandTotal = subtotal + gst;

  document.getElementById("subtotal").textContent = subtotal;
  document.getElementById("gst").textContent = gst.toFixed(2);
  document.getElementById("grandTotal").textContent = grandTotal.toFixed(2);
}

function loadProductOptions() {
  let select = document.getElementById("productSelect");

  if (!select) return; // prevents error if not on invoice page

  select.innerHTML = `<option value="">Select Product</option>`;

  products.forEach((p, index) => {
    let option = document.createElement("option");
    option.value = index;
    option.textContent = p.name;
    select.appendChild(option);
  });
}

function removeItem(index) {
  invoiceItems.splice(index, 1);
  displayInvoiceItems();
}

function clearInvoice() {
  if (confirm("Clear all invoice items?")) {
    invoiceItems = [];
    displayInvoiceItems();

    document.getElementById("subtotal").textContent = "0";
    document.getElementById("gst").textContent = "0";
    document.getElementById("grandTotal").textContent = "0";
  }
}

function updateRevenueUI() {
  document.getElementById("revenueDisplay").textContent = `₹${revenue}`;
}

function displayBills() {
  let list = document.getElementById("billList");
  list.innerHTML = "";

  billingRecords.forEach((bill) => {
    let li = document.createElement("li");
    li.innerHTML = `
      ${bill.customer} - ₹${bill.total} <br>
      <small>${bill.date}</small>
    `;
    list.appendChild(li);
  });
}

function updateOrdersUI() {
  document.getElementById("ordersDisplay").textContent = totalOrders;
}

function updateTotalProducts() {
  let count = products.length;

  let el = document.getElementById("totalProducts");

  if (el) {
    el.innerText = count;
  }
}

function updateTotalStock() {
  let totalStock = products.reduce((sum, p) => sum + (p.qty || 0), 0);

  let el = document.getElementById("totalStock");
  if (el) el.innerText = totalStock;
}

function updateStockFromInvoice() {
  invoiceItems.forEach(item => {
    let product = products.find(p => p.name === item.name);

    if (product) {
      product.qty -= item.qty;

      // prevent negative stock
      if (product.qty < 0) product.qty = 0;
    }
  });

  localStorage.setItem("products", JSON.stringify(products));
}

window.onload = function () {
  displayProducts();
  loadProductOptions();
  updateOrdersUI();
  updateRevenueUI();
  displayBills();
  loadChart();
  updateTotalProducts(); 
  updateTotalStock();
  updateStockFromInvoice();
};