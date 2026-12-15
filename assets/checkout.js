/* Stargate Digital Store — checkout bridge (Paddle Billing) */
(function () {
  var PADDLE = {
    // Public client-side token issued by Paddle for this storefront.
    clientToken: "live_e5795311a8330d381c7d76b566a",
    environment: "production", // "sandbox" | "production"
    prices: {
      pro_monthly:   "pri_01m9wb9vak59tjty7wfczc9jkh",
      pro_annual:    "pri_01m9wbc09xmca7ewhvmdpny80b",
      koi_100:       "pri_01m9wbj9d1fh6myt2f7559qher",
      koi_solutions: "pri_01m9wbp4ycdtmndpjy77pgpakj"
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
      try {
        if (PADDLE.environment === "sandbox") {
          window.Paddle.Environment.set("sandbox");
        }
        window.Paddle.Initialize({ token: PADDLE.clientToken });
        loaded = true;
      } catch (err) { /* fall through to the e-mail route */ }
      cb();
    };
    s.onerror = function () { cb(); };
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

  function openCheckout(key, priceId) {
    try {
      window.Paddle.Checkout.open({
        items: [{ priceId: priceId, quantity: 1 }],
        settings: { displayMode: "overlay", theme: "light", locale: "en" }
      });
    } catch (err) {
      fallback(key);
    }
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest(".buy");
    if (!btn) return;
    e.preventDefault();
    var key = btn.getAttribute("data-product");
    var priceId = PADDLE.prices[key];
    if (PADDLE.clientToken && priceId) {
      loadPaddle(function () {
        if (window.Paddle && loaded) { openCheckout(key, priceId); }
        else { fallback(key); }
      });
    } else {
      fallback(key);
    }
  });
})();
