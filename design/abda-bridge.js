/* ABDA portal bridge — the only addition to the graphic portfolio.
   Injects a discreet link back to the shared home page.
   It does not read, move or restyle any existing element. */
(function () {
  "use strict";

  if (document.querySelector(".abda-bridge")) return;

  var style = document.createElement("style");
  style.textContent = [
    ".abda-bridge{position:fixed;z-index:60;left:18px;bottom:calc(18px + env(safe-area-inset-bottom,0px));display:inline-flex;align-items:center;gap:9px;",
    "padding:11px 16px;border:1px solid rgba(240,238,231,.42);border-radius:999px;",
    "color:#f0eee7;background:rgba(21,22,19,.94);font:11px/1 'DM Mono',monospace;",
    "letter-spacing:.1em;text-transform:uppercase;text-decoration:none;",
    "box-shadow:0 12px 28px rgba(0,0,0,.34);",
    "backdrop-filter:blur(12px);transition:border-color .25s ease,background .25s ease,transform .35s cubic-bezier(.16,1,.3,1)}",
    ".abda-bridge:hover,.abda-bridge:focus-visible{border-color:#f05a36;background:#151613;transform:translateY(-2px)}",
    ".abda-bridge span{color:#f05a36;font-size:13px;line-height:1}",
    ".abda-bridge em{font-style:normal;color:rgba(240,238,231,.4)}",
    "@media(max-width:560px){.abda-bridge{left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));padding:10px 13px;font-size:10px}}",
    "@media(prefers-reduced-motion:reduce){.abda-bridge{transition:none}.abda-bridge:hover{transform:none}}"
  ].join("");
  document.head.appendChild(style);

  var link = document.createElement("a");
  link.className = "abda-bridge";
  link.href = "/";
  link.setAttribute("aria-label", "ABDA — retour à l'accueil, les deux univers");
  link.setAttribute("title", "Retour à l'accueil ABDA");
  link.innerHTML = "<span aria-hidden=\"true\">←</span> Accueil <em>/</em> ABDA";
  document.body.appendChild(link);
})();
