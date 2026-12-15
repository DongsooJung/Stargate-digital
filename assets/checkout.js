/* Stargate Digital Store — checkout bridge (Paddle Billing) */
(function () {
  // Filled in from the Paddle dashboard once the store is approved.
  // Leave empty until then: the buttons fall back to the e-mail order route.
  var PADDLE = {
    clientToken: "",           // e.g. "live_xxxxxxxxxxxxxxxxxxxxx"
    environment: "production", // "sandbox" | "production"
    prices: {
      pro_monthly:   "",
      pro_annual:    "",
      koi_100:       "",
      koi_solutions: ""
    }
  };

  var NAMES = {
    pro_monthly:   "Stargate Pro Membership (monthly)",
    pro_annual:    "Stargate Pro Membership (annual)",
    koi_100:       "KOI 100 Essential Algorithms Guide (PDF)",
    koi_solutions: "KOI Final Round Past Solutions 2016-2025 (PDF)"
  };

  var loaded = false;

  function loadPaddle(cb) {
    if (loaded) { cb(); return; }
    var s = document.createElement("script");
    s.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    s.onload = function () {
      if (PADDLE.environment === "sandbox") {
        window.Paddle.Environment.set("sandbox");
      }
      window.Paddle.Initialize({ token: PADDLE.clientToken });
      loaded = true;
      cb();
    };
    document.head.appendChild(s);
  }

  function fallback(key) {
    var name = NAMES[key] || "Stargate Digital Store product";
    var mail = document.getElementById("modalMail");
    if (mail) {
      mail.href = "mailto:support@stargateedu.co.kr"
        + "?subject=" + encodeURIComponent("Order request — " + name)
        + "&body=" + encodeURIComponent(
            "Hello,\n\nI would like to order: " + name
            + "\nPlease send me a secure payment link.\n\nName:\nCountry:\n");
    }
    var modal = document.getElementById("checkoutModal");
    if (modal) { modal.classList.add("on"); }
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest(".buy");
    if (!btn) return;
    var key = btn.getAttribute("data-product");
    var priceId = PADDLE.prices[key];
    if (PADDLE.clientToken && priceId) {
      e.preventDefault();
      loadPaddle(function () {
        window.Paddle.Checkout.open({
          items: [{ priceId: priceId, quantity: 1 }],
          settings: { displayMode: "overlay", theme: "light", locale: "en" }
        });
      });
    } else {
      e.preventDefault();
      fallback(key);
    }
  });
})();
