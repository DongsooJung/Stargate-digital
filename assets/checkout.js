/* Stargate Digital Store — checkout bridge (PayPal) */
(function () {
  "use strict";

  var PAYPAL = {
    // Public client ID of the Byeoluimun Inc. (주식회사 별의문) PayPal business account.
    clientId: "BAAegTw4OIiLN0D3FixXyqhXbmqUVQrM1R259OhD3ANX7IEps_hYkPzTo2ldX9M3sl-FPwRnVCq36JDZmA",
    currency: "USD",
    // Hosted Payment Links created in the PayPal dashboard, keyed by SKU.
    // None are set for the current lineup, so the PayPal JS SDK button below
    // charges the exact amount of the SKU. If a link is created later, add it as
    // "SGE-...": "https://www.paypal.com/ncp/payment/..." and it will be used instead.
    links: {}
  };

  // One-time products: SKU -> display name, USD amount and the delivery promise
  // shown after a completed payment.
  var PRODUCTS = {
    "SGE-EBOOK-KOI-25": {
      name: "KOI 100 Essential Algorithms Guide (PDF)",
      amount: "39.00",
      after: "Your PDF download link is e-mailed to the address you paid with within one business day."
    },
    "SGE-COURSE-KOI-INTRO": {
      name: "KOI Intro Course — C++ Basics",
      amount: "229.00",
      after: "Your course access link is e-mailed to the address you paid with within one business day."
    },
    "SGE-CONSULT-STRATEGY-90": {
      name: "1:1 Strategy Consulting — 90 minutes",
      amount: "189.00",
      after: "We e-mail the address you paid with within one business day to schedule your 90-minute session."
    }
  };

  var sdkLoaded = false;
  var sdkLoading = false;
  var sdkWaiters = [];

  function $(id) { return document.getElementById(id); }

  function openModal() { var m = $("checkoutModal"); if (m) { m.classList.add("on"); } }
  function closeModal() { var m = $("checkoutModal"); if (m) { m.classList.remove("on"); } }

  function setText(id, text) {
    var el = $(id);
    if (el && text != null) { el.textContent = text; }
  }

  function showDone(html) {
    var done = $("modalDone");
    if (!done) { return; }
    done.innerHTML = html;
    done.style.display = "block";
  }

  function clearDone() {
    var done = $("modalDone");
    if (done) { done.innerHTML = ""; done.style.display = "none"; }
  }

  function mailtoFor(sku) {
    var product = PRODUCTS[sku];
    var name = (product && product.name) || "Stargate Digital Store product";
    return "mailto:support@stargateedu.co.kr"
      + "?subject=" + encodeURIComponent("Order request — " + name + (sku ? " (" + sku + ")" : ""))
      + "&body=" + encodeURIComponent(
          "Hello,\n\nI would like to order: " + name
          + (sku ? "\nSKU: " + sku : "")
          + "\nPlease send me a secure payment link.\n\nName:\nCountry:\n");
  }

  function prepareFallback(sku) {
    var mail = $("modalMail");
    if (mail) { mail.href = mailtoFor(sku); }
  }

  /* ---- PayPal JS SDK (Checkout) ---- */
  function loadSdk(cb) {
    if (sdkLoaded) { cb(true); return; }
    sdkWaiters.push(cb);
    if (sdkLoading) { return; }
    sdkLoading = true;

    var s = document.createElement("script");
    s.src = "https://www.paypal.com/sdk/js"
      + "?client-id=" + encodeURIComponent(PAYPAL.clientId)
      + "&currency=" + encodeURIComponent(PAYPAL.currency)
      + "&intent=capture&components=buttons";
    s.async = true;
    s.onload = function () {
      sdkLoaded = !!(window.paypal && window.paypal.Buttons);
      flushSdkWaiters(sdkLoaded);
    };
    s.onerror = function () { flushSdkWaiters(false); };
    document.head.appendChild(s);
  }

  function flushSdkWaiters(ok) {
    sdkLoading = false;
    var waiters = sdkWaiters;
    sdkWaiters = [];
    for (var i = 0; i < waiters.length; i++) { waiters[i](ok); }
  }

  var LOAD_FAILED = "The PayPal buttons could not be loaded here.";

  function checkoutFallback(sku, reason) {
    var mail = $("modalMail");
    if (mail) { mail.href = mailtoFor(sku); }
    var mailLink = "support@stargateedu.co.kr";
    setText("modalTitle", "Pay by PayPal");
    var text = $("modalText");
    if (text) {
      text.innerHTML = (reason ? reason + " " : "")
        + "E-mail "
        + "<a href=\"" + mailtoFor(sku) + "\" style=\"color:#0B2A4A;font-weight:700\">"
        + mailLink + "</a> and we will send a secure payment link the same business day.";
    }
    var box = $("paypalButtons");
    if (box) { box.innerHTML = ""; }
    openModal();
  }

  function openPaymentLink(sku) {
    var url = PAYPAL.links[sku];
    if (!url) { renderPaypalButtons(sku); return; }
    var win = window.open(url, "_blank", "noopener");
    if (!win) { window.location.href = url; }
  }

  function renderPaypalButtons(sku) {
    var product = PRODUCTS[sku];
    if (!product) { checkoutFallback(sku, "This product is not available at the moment."); return; }

    openModal();
    clearDone();

    setText("modalTitle", "Pay with PayPal");
    var text = $("modalText");
    if (text) {
      text.textContent = product.name + " — $" + product.amount
        + " USD, one-time payment. Choose PayPal, a card or Apple Pay to complete the payment. "
        + "No shipping address is needed.";
    }

    loadSdk(function (ok) {
      var box = $("paypalButtons");
      if (!box) { return; }
      box.innerHTML = "";
      if (!ok) {
        checkoutFallback(sku, LOAD_FAILED);
        return;
      }

      var mount = document.createElement("div");
      mount.id = "paypalButtonMount";
      box.appendChild(mount);

      try {
        var buttons = window.paypal.Buttons({
          style: { shape: "rect", color: "gold", layout: "vertical", label: "pay" },
          createOrder: function (data, actions) {
            return actions.order.create({
              intent: "CAPTURE",
              purchase_units: [{
                reference_id: sku,
                description: product.name,
                custom_id: sku,
                amount: { currency_code: PAYPAL.currency, value: product.amount },
                items: [{
                  name: product.name,
                  sku: sku,
                  category: "DIGITAL_GOODS",
                  unit_amount: { currency_code: PAYPAL.currency, value: product.amount },
                  quantity: "1"
                }]
              }],
              application_context: {
                brand_name: "Stargate Digital Store",
                shipping_preference: "NO_SHIPPING",
                user_action: "PAY_NOW"
              }
            });
          },
          onApprove: function (data, actions) {
            return actions.order.capture().then(function (details) {
              var orderId = (details && details.id) || data.orderID || "";
              setText("modalTitle", "Payment received");
              var t = $("modalText");
              if (t) {
                t.textContent = "Thank you. Your payment of $" + product.amount
                  + " USD is complete. " + product.after
                  + " Keep the PayPal order ID below for any question about this order.";
              }
              showDone("PayPal order ID: <b>" + orderId + "</b><br>"
                + "Write to <a href=\"mailto:support@stargateedu.co.kr?subject="
                + encodeURIComponent("Order " + sku + " " + orderId)
                + "\" style=\"color:#0B2A4A;font-weight:700\">support@stargateedu.co.kr</a> "
                + "with this number if the link or booking e-mail has not arrived within one business day.");
              var box2 = $("paypalButtons");
              if (box2) { box2.innerHTML = ""; }
            }, function () {
              checkoutFallback(sku, "The payment could not be confirmed. If PayPal shows that it was completed, e-mail us with the transaction ID and we will finish your order.");
            });
          },
          onCancel: function () {
            setText("modalTitle", "Payment cancelled");
            var t = $("modalText");
            if (t) {
              t.textContent = "Nothing was charged. You can start the payment again at any time.";
            }
          },
          onError: function () {
            checkoutFallback(sku, "The payment window could not be completed.");
          }
        });
        var rendered = buttons.render(mount);
        if (rendered && typeof rendered.catch === "function") {
          rendered.catch(function () { checkoutFallback(sku, LOAD_FAILED); });
        }
      } catch (err) {
        checkoutFallback(sku, LOAD_FAILED);
      }
    });
  }

  /* ---- wire the buy buttons ---- */
  document.addEventListener("click", function (e) {
    var btn = e.target;
    while (btn && btn !== document) {
      if (btn.classList && btn.classList.contains("buy")) { break; }
      btn = btn.parentNode;
    }
    if (!btn || btn === document) { return; }
    e.preventDefault();

    var sku = btn.getAttribute("data-product");
    if (!sku) { return; }
    prepareFallback(sku);
    if (PAYPAL.links[sku]) { openPaymentLink(sku); return; }
    if (PRODUCTS[sku]) { renderPaypalButtons(sku); return; }
    checkoutFallback(sku, "This product is not available at the moment.");
  }, false);

  document.addEventListener("click", function (e) {
    var modal = $("checkoutModal");
    if (modal && e.target === modal) { closeModal(); }
  }, false);

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeModal(); }
  }, false);

  window.stargateCheckoutClose = closeModal;
})();
