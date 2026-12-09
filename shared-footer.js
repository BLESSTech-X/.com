/* AEmet Systems — one shared footer for every public page. */
(function () {
  "use strict";
  var markup = "<footer class=\"site-footer btx-footer btx-footer-compact btx-footer-mini\" id=\"aemetSharedFooter\">\n  <div class=\"container\">\n    <div class=\"btx-mini-row\">\n      <a class=\"btx-footer-logo\" href=\"/\" aria-label=\"AEmet Systems home\">\n        <img src=\"https://i.ibb.co/q3tBYPWT/IMG-20261127-WA2531.jpg\" alt=\"\" width=\"30\" height=\"30\">\n        <span>AEmet Systems</span>\n      </a>\n      <nav class=\"btx-mini-links\" aria-label=\"Quick links\">\n        <a href=\"/#services\">Services</a>\n        <a href=\"/#portfolio\">Portfolio</a>\n        <a href=\"/about.html\">About</a>\n        <a href=\"/contact.html\">Contact</a>\n      </nav>\n    </div>\n    <div class=\"btx-mini-contact\" aria-label=\"Contact details\">\n      <a href=\"tel:+260979603741\"><i class=\"fas fa-phone-alt\" aria-hidden=\"true\"></i><span>+260 979 603 741</span></a>\n      <a href=\"mailto:singbless89@gmail.com\"><i class=\"fas fa-envelope\" aria-hidden=\"true\"></i><span>singbless89@gmail.com</span></a>\n      <a class=\"btx-mini-whatsapp\" href=\"https://wa.me/260979603741\" target=\"_blank\" rel=\"noopener noreferrer\"><i class=\"fab fa-whatsapp\" aria-hidden=\"true\"></i> WhatsApp</a>\n    </div>\n    <div class=\"btx-mini-bottom\">\n      <span>© 2026 AEmet Systems</span>\n      <span class=\"footer-legal\"><a href=\"/privacy.html\">Privacy</a><a href=\"/terms.html\">Terms</a></span>\n      <a class=\"aemet-footer-admin\" href=\"/command-centre-login.html\" aria-label=\"Open AEmet Command Centre\" title=\"AEmet Command Centre\">AS</a>\n    </div>\n  </div>\n</footer>";
  function applyFooterBackground() {
    var footer = document.getElementById("aemetSharedFooter");
    if (!footer) return;
    fetch("/data.json", { cache: "no-store" })
      .then(function (response) { if (!response.ok) throw new Error("Could not load site visuals"); return response.json(); })
      .then(function (data) {
        var image = data && data.visuals && data.visuals.footer_background;
        if (typeof image !== "string" || !image.trim()) {
          footer.style.removeProperty("background-image");
          footer.style.removeProperty("background-size");
          footer.style.removeProperty("background-position");
          return;
        }
        var safeUrl = image.trim();
        if (!(safeUrl.startsWith("https://") || safeUrl.startsWith("http://") || (safeUrl.startsWith("/") && !safeUrl.startsWith("//")))) return;
        if (safeUrl.includes('"') || safeUrl.includes("'") || safeUrl.includes("(") || safeUrl.includes(")") || safeUrl.includes("\\")) return;
        footer.style.backgroundImage = 'linear-gradient(110deg, rgba(5,17,32,.88), rgba(12,24,43,.80)), url("' + safeUrl + '")';
        footer.style.backgroundSize = "cover";
        footer.style.backgroundPosition = "center";
        footer.style.backgroundRepeat = "no-repeat";
      })
      .catch(function (error) { console.warn("AEmet footer background could not be loaded:", error); });
  }
  function mountFooter() {
    document.querySelectorAll("footer").forEach(function (item) { item.remove(); });
    var template = document.createElement("template");
    template.innerHTML = markup.trim();
    var footer = template.content.firstElementChild;
    var mobileBar = document.querySelector(".mobile-tab-bar");
    if (mobileBar) mobileBar.before(footer);
    else document.body.appendChild(footer);
    applyFooterBackground();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountFooter, { once: true });
  } else {
    mountFooter();
  }
})();