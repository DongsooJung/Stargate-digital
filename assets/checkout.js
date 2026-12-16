/* Stargate Digital Store — checkout bridge (PayPal) */
(function () {
  "use strict";

  var PAYPAL = {
    // Public client ID of the Byeoluimun Inc. (주식회사 별의문) PayPal business account.
    clientId: "BAAegTw4OIiLN0D3FixXyqhXbmqUVQrM1R259OhD3ANX7IEps_hYkPzTo2ldX9M3sl-FPwRnVCq36JDZmA",
    // One-time products: PayPal Payment Links. No shipping address is collected.
    links: {
      koi_100: "https://www.paypal.com/ncp/payment/6BD8ZT7SPRZU6",
      koi_solutions: "https://www.paypal.com/ncp/payment/PAPT2FFLWLGZ8"
    },
    // Recurring products: PayPal subscription plans (Subscriptions API).
    plans: {
      pro_monthly: "P-7W751973A4552680FNMQ7OPY",
      pro_annual: "P-8XC39761YL098823PNMQ7PMY"
    }
  };

  var NAMES = {
    pro_monthly: "Stargate Pro Membership (monthly)",
    pro_annual: "Stargate Pro Membership (annual)",
    koi_100: "KOI 100 Essential Algorithms Guide (PDF)",
    koi_solutions: "KOI Final Round Past Solutions 2016-2025 (PDF)"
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

  function mailtoFor(key) {
    var name = NAMES[key] || "Stargate Digital Store product";
    return "mailto:support@stargateedu.co.kr"
      + "?subject=" + encodeURIComponent("Order request — " + name)
      + "&body=" + encodeURIComponent(
          "Hello,\n\nI would like to order: " + name
          + "\nPlease send me a secure payment link.\n\nName:\nCountry:\n");
  }

  function prepareFallback(key) {
    var mail = $("modalMail");
    if (mail) { mail.href = mailtoFor(key); }
  }

  /* ---- one-time products: open the PayPal payment link ---- */
  function openPaymentLink(key) {
    var url = PAYPAL.links[key];
    if (!url) { subscriptionFallback(key, "This product is not available at the moment."); return; }
    var win = window.open(url, "_blank", "noopener");
    if (!win) { window.location.href = url; }
  }

  /* ---- recurring products: PayPal Subscriptions JS SDK inside the modal ---- */
  function loadSubscriptionSdk(cb) {
    if (sdkLoaded) { cb(true); return; }
    sdkWaiters.push(cb);
    if (sdkLoading) { return; }
    sdkLoading = true;

    var s = document.createElement("script");
    s.src = "https://www.paypal.com/sdk/js"
      + "?client-id=" + encodeURIComponent(PAYPAL.clientId)
      + "&vault=true&intent=subscription&components=buttons";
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

  function subscriptionFallback(key, reason) {
    var mail = $("modalMail");
    if (mail) { mail.href = mailtoFor(key); }
    var mailLink = "support@stargateedu.co.kr";
    setText("modalTitle", "Pay by PayPal");
    var text = $("modalText");
    if (text) {
      text.innerHTML = (reason ? reason + " " : "")
        + "The PayPal buttons could not be loaded here. E-mail "
        + "<a href=\"" + mailtoFor(key) + "\" style=\"color:#0B2A4A;font-weight:700\">"
        + mailLink + "</a> and we will send a secure payment link the same business day.";
    }
    var box = $("paypalButtons");
    if (box) { box.innerHTML = ""; }
    openModal();
  }

  function renderPlanButtons(key) {
    var planId = PAYPAL.plans[key];
    if (!planId) { subscriptionFallback(key, "This plan is not available at the moment."); return; }

    openModal();
    clearDone();

    setText("modalTitle", "Subscribe with PayPal");
    var text = $("modalText");
    if (text) {
      text.textContent = NAMES[key] + " — choose PayPal, a card or Apple Pay to complete the "
        + (key === "pro_annual" ? "annual" : "monthly") + " subscription. "
        + "You can cancel at any time from your PayPal account.";
    }

    loadSubscriptionSdk(function (ok) {
      var box = $("paypalButtons");
      if (!box) { return; }
      box.innerHTML = "";
      if (!ok) {
        subscriptionFallback(key, "");
        return;
      }

      var mount = document.createElement("div");
      mount.id = "paypalButtonMount";
      box.appendChild(mount);

      try {
        var buttons = window.paypal.Buttons({
          style: { shape: "rect", color: "gold", layout: "vertical", label: "subscribe" },
          createSubscription: function (data, actions) {
            return actions.subscription.create({ plan_id: planId });
          },
          onApprove: function (data) {
            setText("modalTitle", "Subscription created");
            var t = $("modalText");
            if (t) {
              t.textContent = "Thank you. Your PayPal subscription "
                + data.subscriptionID
                + " is active. We open Pro access on the Stargate account that uses your "
                + "PayPal e-mail address within one business day, usually much sooner.";
            }
            showDone("Keep this number: <b>" + data.subscriptionID + "</b><br>"
              + "Write to <a href=\"mailto:support@stargateedu.co.kr?subject="
              + encodeURIComponent("Subscription " + data.subscriptionID)
              + "\" style=\"color:#0B2A4A;font-weight:700\">support@stargateedu.co.kr</a> "
              + "with this number if access has not opened, or to cancel.");
            var box2 = $("paypalButtons");
            if (box2) { box2.innerHTML = ""; }
          },
          onCancel: function () {
            setText("modalTitle", "Payment cancelled");
            var t = $("modalText");
            if (t) {
              t.textContent = "Nothing was charged. You can start the subscription again at any time.";
            }
          },
          onError: function () {
            subscriptionFallback(key, "The payment window could not be completed.");
          }
        });
        var rendered = buttons.render(mount);
        if (rendered && typeof rendered.catch === "function") {
          rendered.catch(function () { subscriptionFallback(key, ""); });
        }
      } catch (err) {
        subscriptionFallback(key, "");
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

    var key = btn.getAttribute("data-product");
    if (PAYPAL.links[key]) { openPaymentLink(key); return; }
    if (PAYPAL.plans[key]) { prepareFallback(key); renderPlanButtons(key); return; }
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
