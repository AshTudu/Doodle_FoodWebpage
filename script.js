/* ============================================================
   DOODLE BITES — script.js
   Vanilla JS: menu render, cart, category filter,
   scroll reveal, mobile nav, newsletter, toasts.
   ============================================================ */
(function () {
  "use strict";

  /* ---------------------------------------------------------
     0. LOADING SCREEN
     Fills a fake progress bar with cycling doodle messages,
     then fades out (waits for window load + a min show time).
  --------------------------------------------------------- */
  function setupLoader() {
    const loader = document.getElementById("loader");
    const fill = document.getElementById("loaderFill");
    const msgEl = document.getElementById("loaderMsg");
    if (!loader) return;

    const messages = [
      "Sharpening the markers…",
      "Doodling the menu…",
      "Whisking the watercolours…",
      "Plating your bites…",
      "Almost ready — yum!"
    ];

    let progress = 0;
    let msgIndex = 0;
    let pageLoaded = false;
    window.addEventListener("load", () => (pageLoaded = true));

    const timer = setInterval(() => {
      // ease toward 90% on its own, finish only once the page has loaded
      const cap = pageLoaded ? 100 : 90;
      const step = (cap - progress) * 0.18 + 1.5;
      progress = Math.min(cap, progress + step);
      fill.style.width = progress + "%";

      // swap the message at thresholds
      const idx = Math.min(messages.length - 1, Math.floor(progress / 20));
      if (idx !== msgIndex) {
        msgIndex = idx;
        msgEl.textContent = messages[idx];
      }

      if (progress >= 100) {
        clearInterval(timer);
        setTimeout(() => {
          loader.classList.add("hide");
          // remove from DOM after the fade so it can't trap focus
          setTimeout(() => loader.remove(), 700);
        }, 350);
      }
    }, 180);

    // hard safety net: never let the loader hang forever
    setTimeout(() => {
      pageLoaded = true;
    }, 6000);
  }

  /* ---------------------------------------------------------
     1. DATA — featured menu products
  --------------------------------------------------------- */
  const PRODUCTS = [
    { id: "pizza",    name: "Cheesy Pizza",    cat: "Pizza",    price: 9.5,  emoji: "🍕", color: "var(--orange)", tag: "popular" },
    { id: "burger",   name: "Classic Burger",  cat: "Burger",   price: 7.0,  emoji: "🍔", color: "var(--pink)",   tag: "fan fave" },
    { id: "pasta",    name: "Creamy Pasta",    cat: "Healthy",  price: 8.25, emoji: "🍝", color: "var(--green)",  tag: "new" },
    { id: "cake",     name: "Chocolate Cake",  cat: "Desserts", price: 5.5,  emoji: "🍰", color: "var(--brown)",  tag: "sweet" },
    { id: "smoothie", name: "Berry Smoothie",  cat: "Drinks",   price: 4.75, emoji: "🥤", color: "var(--pink)",   tag: "fresh" },
    { id: "salad",    name: "Garden Salad",    cat: "Healthy",  price: 6.0,  emoji: "🥗", color: "var(--green)",  tag: "vegan" },
    { id: "donut",    name: "Sprinkle Donut",  cat: "Desserts", price: 3.25, emoji: "🍩", color: "var(--yellow)", tag: "cute" },
    { id: "coffee",   name: "Cozy Latte",      cat: "Drinks",   price: 3.9,  emoji: "☕", color: "var(--brown)",  tag: "warm" }
  ];

  /* ---------------------------------------------------------
     2. CART STATE
  --------------------------------------------------------- */
  let cart = []; // { id, name, price, emoji, color, qty }

  /* ---------------------------------------------------------
     3. SHORTHAND HELPERS
  --------------------------------------------------------- */
  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const money = (n) => "$" + n.toFixed(2);

  /* ---------------------------------------------------------
     4. RENDER MENU CARDS
  --------------------------------------------------------- */
  const menuGrid = $("#menuGrid");

  function renderMenu(filter) {
    menuGrid.innerHTML = "";
    const list = filter
      ? PRODUCTS.filter((p) => p.cat === filter)
      : PRODUCTS;

    if (!list.length) {
      menuGrid.innerHTML =
        '<p class="cart-empty">No doodles in this category yet — try another! 🎨</p>';
      return;
    }

    list.forEach((p, i) => {
      const card = document.createElement("article");
      card.className = "card";
      card.style.transitionDelay = i * 60 + "ms";
      card.innerHTML = `
        <span class="card-tag">${p.tag}</span>
        <div class="card-art" style="--c:${p.color}">${p.emoji}</div>
        <div class="card-name">${p.name}</div>
        <div class="card-cat">${p.cat}</div>
        <div class="card-row">
          <span class="card-price">${money(p.price)}</span>
          <button class="card-add" aria-label="Add ${p.name} to cart"
            data-id="${p.id}">+</button>
        </div>`;
      menuGrid.appendChild(card);
      // pop-in shortly after insertion
      requestAnimationFrame(() => setTimeout(() => card.classList.add("in"), 20));
    });
  }

  /* ---------------------------------------------------------
     5. CART LOGIC
  --------------------------------------------------------- */
  const cartItemsEl = $("#cartItems");
  const cartCountEl = $("#cartCount");
  const cartTotalEl = $("#cartTotal");

  function findProduct(id) {
    return PRODUCTS.find((p) => p.id === id);
  }

  function addToCart(id) {
    const existing = cart.find((c) => c.id === id);
    if (existing) {
      existing.qty++;
    } else {
      const p = findProduct(id);
      if (!p) return;
      cart.push({ ...p, qty: 1 });
    }
    updateCart();
    bumpCartCount();
    toast(`${findProduct(id).name} added! 🎉`);
  }

  function changeQty(id, delta) {
    const item = cart.find((c) => c.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) cart = cart.filter((c) => c.id !== id);
    updateCart();
  }

  function removeItem(id) {
    cart = cart.filter((c) => c.id !== id);
    updateCart();
  }

  function cartTotals() {
    const count = cart.reduce((s, c) => s + c.qty, 0);
    const total = cart.reduce((s, c) => s + c.qty * c.price, 0);
    return { count, total };
  }

  function updateCart() {
    const { count, total } = cartTotals();
    cartCountEl.textContent = count;
    cartTotalEl.textContent = money(total);

    if (!cart.length) {
      cartItemsEl.innerHTML =
        '<p class="cart-empty">Your basket is empty — go doodle something tasty! 🍩</p>';
      return;
    }

    cartItemsEl.innerHTML = "";
    cart.forEach((c) => {
      const row = document.createElement("div");
      row.className = "cart-item";
      row.innerHTML = `
        <div class="ci-art" style="--c:${c.color}">${c.emoji}</div>
        <div class="ci-info">
          <div class="ci-name">${c.name}</div>
          <div class="ci-price">${money(c.price)} each</div>
        </div>
        <div class="ci-qty">
          <button data-act="dec" data-id="${c.id}" aria-label="Decrease">−</button>
          <span>${c.qty}</span>
          <button data-act="inc" data-id="${c.id}" aria-label="Increase">+</button>
        </div>
        <button class="ci-remove" data-act="rm" data-id="${c.id}" aria-label="Remove">🗑</button>`;
      cartItemsEl.appendChild(row);
    });
  }

  function bumpCartCount() {
    cartCountEl.classList.remove("pop");
    void cartCountEl.offsetWidth; // restart animation
    cartCountEl.classList.add("pop");
  }

  /* ---------------------------------------------------------
     6. CART SIDEBAR OPEN / CLOSE
  --------------------------------------------------------- */
  const cartPanel = $("#cartPanel");
  const cartOverlay = $("#cartOverlay");

  function openCart() {
    cartPanel.classList.add("open");
    cartOverlay.classList.add("open");
    cartPanel.setAttribute("aria-hidden", "false");
  }
  function closeCart() {
    cartPanel.classList.remove("open");
    cartOverlay.classList.remove("open");
    cartPanel.setAttribute("aria-hidden", "true");
  }

  /* ---------------------------------------------------------
     7. TOAST
  --------------------------------------------------------- */
  const toastEl = $("#toast");
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  /* ---------------------------------------------------------
     8. CATEGORY FILTER
  --------------------------------------------------------- */
  function setupCategories() {
    const pills = $$(".cat-pill");
    pills.forEach((pill) => {
      pill.addEventListener("click", () => {
        const cat = pill.dataset.cat;
        const isActive = pill.classList.contains("active");
        pills.forEach((p) => p.classList.remove("active"));
        if (isActive) {
          renderMenu(null); // toggle off -> show all
        } else {
          pill.classList.add("active");
          renderMenu(cat);
        }
        // scroll to menu so the filtered result is visible
        $("#menu").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  /* ---------------------------------------------------------
     9. MOBILE NAV
  --------------------------------------------------------- */
  function setupNav() {
    const burger = $("#hamburger");
    const links = $("#navLinks");
    burger.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      burger.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", open);
    });
    // close menu + set active state on link click
    $$(".nav-link").forEach((link) => {
      link.addEventListener("click", () => {
        links.classList.remove("open");
        burger.classList.remove("open");
        $$(".nav-link").forEach((l) => l.classList.remove("is-active"));
        link.classList.add("is-active");
      });
    });
  }

  /* ---------------------------------------------------------
     10. SCROLL REVEAL (IntersectionObserver)
  --------------------------------------------------------- */
  function setupReveal() {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
            obs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    $$(".reveal").forEach((el) => obs.observe(el));
  }

  /* ---------------------------------------------------------
     11. ACTIVE NAV ON SCROLL (scroll spy)
  --------------------------------------------------------- */
  function setupScrollSpy() {
    const sections = ["hero", "menu", "about", "specials", "blog", "contact"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    const map = { hero: "Home", menu: "Menu", about: "About", specials: "Specials", blog: "Blog", contact: "Contact" };

    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            const label = map[e.target.id];
            $$(".nav-link").forEach((l) =>
              l.classList.toggle("is-active", l.textContent.trim() === label)
            );
          }
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------------------------------------------------------
     12. NEWSLETTER
  --------------------------------------------------------- */
  function setupNewsletter() {
    const form = $("#newsForm");
    const input = $("#newsEmail");
    const msg = $("#newsMsg");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = input.value.trim();
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
      if (!ok) {
        msg.textContent = "Hmm, that email looks a bit doodly 🤔";
        msg.style.color = "#c0392b";
        return;
      }
      msg.textContent = "Yay! You're in the Doodle Club 🎉";
      msg.style.color = "#2e7d32";
      input.value = "";
      toast("Welcome to the club! 💌");
    });
  }

  /* ---------------------------------------------------------
     13. GLOBAL EVENT DELEGATION
  --------------------------------------------------------- */
  function setupEvents() {
    // add-to-cart (menu cards) + specials button
    document.addEventListener("click", (e) => {
      const addBtn = e.target.closest(".card-add");
      if (addBtn) {
        addToCart(addBtn.dataset.id);
        return;
      }
      // specials combo (uses data-add / data-price)
      const combo = e.target.closest("[data-add]");
      if (combo) {
        const name = combo.dataset.add;
        const price = parseFloat(combo.dataset.price);
        const existing = cart.find((c) => c.id === "combo");
        if (existing) existing.qty++;
        else cart.push({ id: "combo", name, price, emoji: "🎁", color: "var(--orange)", qty: 1 });
        updateCart();
        bumpCartCount();
        toast(`${name} added! 🎉`);
        return;
      }
      // cart item qty / remove buttons
      const act = e.target.closest("[data-act]");
      if (act) {
        const id = act.dataset.id;
        if (act.dataset.act === "inc") changeQty(id, 1);
        if (act.dataset.act === "dec") changeQty(id, -1);
        if (act.dataset.act === "rm") removeItem(id);
      }
    });

    // open / close cart
    $("#cartBtn").addEventListener("click", openCart);
    $("#cartClose").addEventListener("click", closeCart);
    cartOverlay.addEventListener("click", closeCart);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeCart();
    });

    // checkout
    $("#checkoutBtn").addEventListener("click", () => {
      if (!cart.length) {
        toast("Add something tasty first! 🍕");
        return;
      }
      const { total } = cartTotals();
      toast(`Order placed — ${money(total)}. Enjoy! 😋`);
      cart = [];
      updateCart();
      setTimeout(closeCart, 700);
    });
  }

  /* ---------------------------------------------------------
     14. INIT
  --------------------------------------------------------- */
  function init() {
    setupLoader();
    renderMenu(null);
    updateCart();
    setupCategories();
    setupNav();
    setupReveal();
    setupScrollSpy();
    setupNewsletter();
    setupEvents();
    console.log("🎨 Doodle Bites is ready — good food, good mood!");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
