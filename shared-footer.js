/* AEmet Systems — one shared footer for every public page. */
(function () {
  "use strict";
  var markup = "<footer class=\"site-footer btx-footer btx-footer-compact btx-footer-mini\" id=\"aemetSharedFooter\">\n  <div class=\"container\">\n    <div class=\"btx-mini-row\">\n      <a class=\"btx-footer-logo\" href=\"/\" aria-label=\"AEmet Systems home\">\n        <img src=\"https://i.ibb.co/q3tBYPWT/IMG-20261127-WA2531.jpg\" alt=\"\" width=\"30\" height=\"30\">\n        <span>AEmet Systems</span>\n      </a>\n      <nav class=\"btx-mini-links\" aria-label=\"Quick links\">\n        <a href=\"/#services\">Services</a>\n        <a href=\"/#portfolio\">Portfolio</a>\n        <a href=\"/tools/\">Free Tools</a>\n        <a href=\"/about.html\">About</a>\n        <a href=\"/contact.html\">Contact</a>\n      </nav>\n    </div>\n    <div class=\"btx-mini-contact\" aria-label=\"Contact details\">\n      <a href=\"tel:+260979603741\"><i class=\"fas fa-phone-alt\" aria-hidden=\"true\"></i><span>+260 979 603 741</span></a>\n      <a href=\"mailto:singbless89@gmail.com\"><i class=\"fas fa-envelope\" aria-hidden=\"true\"></i><span>singbless89@gmail.com</span></a>\n      <a class=\"btx-mini-whatsapp\" href=\"https://wa.me/260979603741\" target=\"_blank\" rel=\"noopener noreferrer\"><i class=\"fab fa-whatsapp\" aria-hidden=\"true\"></i> WhatsApp</a>\n    </div>\n    <div class=\"btx-mini-bottom\">\n      <span>© 2026 AEmet Systems</span>\n      <span class=\"footer-legal\"><a href=\"/privacy.html\">Privacy</a><a href=\"/terms.html\">Terms</a></span>\n      <a class=\"aemet-footer-admin\" href=\"/command-centre-login.html\" aria-label=\"Open AEmet Command Centre\" title=\"AEmet Command Centre\">AS</a>\n    </div>\n  </div>\n</footer>";
  function mountFooter() {
    document.querySelectorAll("footer").forEach(function (item) { item.remove(); });
    var template = document.createElement("template");
    template.innerHTML = markup.trim();
    var footer = template.content.firstElementChild;
    var mobileBar = document.querySelector(".mobile-tab-bar");
    if (mobileBar) mobileBar.before(footer);
    else document.body.appendChild(footer);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountFooter, { once: true });
  } else {
    mountFooter();
  }
})();