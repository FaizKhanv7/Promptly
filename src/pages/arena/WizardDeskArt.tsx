// Hand-built pixel scenery. A shared four-pixel grid, flat material shades and
// transparent outer canvas keep the book separate from the full-width desk.
// Polish direction informed by unslop, Damir Sokolovsky (@heydamir), CC BY 4.0.
export default function WizardDeskArt() {
  return (
    <svg className="wz-scene" viewBox="0 0 2000 1125" aria-hidden="true" focusable="false" shapeRendering="crispEdges">
      <g transform="scale(4)">
        {/* A low, solid contact shadow gives the book weight without a glow. */}
        <path fill="#2b211c" d="M77 39h169l7 4 7-4h165v8h7v208h-7v10H263l-10 3-10-3H77v-6h-8V47h8z" />
        {/* Leather cover and brass corner fittings. */}
        <path fill="#2d211e" d="M78 27h165l9 6 9-6h163v6h7v219h-7v7H263l-11 5-11-5H78v-6h-7V34h7z" />
        <path fill="#5b3b2d" d="M78 31h164l10 6 10-6h162v222H261l-9 5-10-5H78z" />
        <path fill="#8c633e" d="M80 33h160l12 6 12-6h158v3H264l-12 6-13-6H83v213h157l12 6 12-6h155V36h3v216H263l-11 6-12-6H80z" />
        <path fill="#b18b53" d="M73 31h20v3H78v15h-5zM410 31h17v18h-3V34h-14zM73 234h5v17h15v4H73zM424 234h3v21h-17v-4h14z" />
        <path fill="#d0ac6e" d="M78 34h5v5h-5zM417 34h5v5h-5zM78 245h5v5h-5zM417 245h5v5h-5z" />
        {/* Page blocks: a few visible leaves, all on the same pixel grid. */}
        <path fill="#9b815e" d="M85 39h149l18 7 18-7h146v206H270l-18 7-18-7H85z" />
        <path fill="#c3aa7f" d="M85 38h149l18 7 18-7h146v203H270l-18 7-18-7H85z" />
        <path fill="#e4d5b2" d="M87 36h144l13 3 8 5 8-5 13-3h141v202H274l-14 3-8 4-8-4-14-3H87z" />
        <path fill="#eee2c3" d="M91 39h137l14 3 7 4v192l-7-3-13-2H91zM255 46l7-4 13-3h135v194H275l-13 2-7 3z" />
        {/* Broad gutter and outer-edge shading, with no texture over the text. */}
        <path fill="#d8c49d" d="M239 41l5 2 5 3v192l-5-2-5-1zM255 46l5-3 5-2v194l-5 1-5 2z" />
        <path fill="#baa078" d="M249 45h3v198h-3zM252 45h3v198h-3z" />
        <path fill="#d9c7a4" d="M87 39h4v198h-4zM410 39h4v198h-4zM91 233h138l11 2v3l-11-2H91zM265 235l10-2h135v3H275l-10 2z" />
        <path fill="#f7edda" d="M94 41h132v2H94zM276 41h131v2H276z" />
        {/* Quiet printed frames and small square corner marks. */}
        <path fill="#b9a17b" d="M99 49h29v1H99zM227 49h8v1h-8zM99 50h1v173h-1zM99 223h136v1H99zM235 50h1v173h-1zM258 49h40v1h-40zM358 49h47v1h-47zM258 50h1v182h-1zM258 232h147v1H258zM405 50h1v182h-1z" />
        {[100, 230].map((x) => <g key={x} fill="#a98f66"><path d={`M${x} 50h5v2h-3v3h-2zM${x} 218h2v3h3v2h-5z`} /></g>)}
        {[259, 400].map((x) => <g key={x} fill="#a98f66"><path d={`M${x} 50h5v2h-3v3h-2zM${x} 227h2v3h3v2h-5z`} /></g>)}
        {/* One restrained sigil on the preview page, in faded verdigris ink. */}
        <g fill="none" stroke="#a1b5a4" strokeWidth="1" opacity="0.7">
          <path d="M177 87l38 16 16 38-16 38-38 16-38-16-16-38 16-38z" />
          <path d="M177 96l32 13 13 32-13 32-32 13-32-13-13-32 13-32z" />
          <path d="M177 83v10m0 96v10M119 141h10m96 0h10M136 100l7 7m68 68 7 7M136 182l7-7m68-68 7-7" />
        </g>
        <g fill="#a1b5a4" opacity="0.7"><path d="M174 85h6v6h-6zM174 191h6v6h-6zM121 138h6v6h-6zM227 138h6v6h-6z" /></g>
        {/* A short cloth bookmark, tucked into the spine. */}
        <path fill="#38251f" d="M276 242h11v27l-5-4-6 4z" />
        <path fill="#a56b3b" d="M277 243h8v22l-3-3-5 3z" />
        <path fill="#c58e4b" d="M278 243h2v19h-2z" />
        {/* Candle: separate wax, brass and flame pixels, no bloom. */}
        <path fill="#2a211d" d="M33 53h23v4h7v12h-7v4H32v-4h-7V57h8z" />
        <path fill="#8b6b43" d="M32 56h24v3h5v8h-6v3H32v-3h-5v-8h5z" />
        <path fill="#b6955c" d="M32 57h24v3H32zM29 64h5v3h20v-3h5v4h-5v2H34v-2h-5z" />
        <path fill="#49372a" d="M37 31h14v31H37z" />
        <path fill="#d9c38e" d="M38 30h12v30H38z" />
        <path fill="#f0dfad" d="M39 30h8v5h-2v8h-3v-8h-3zM39 44h3v14h-3z" />
        <path fill="#bfa26c" d="M47 35h3v25h-3z" />
        <path fill="#34271e" d="M43 26h2v6h-2z" />
        <path fill="#bd7737" d="M43 14h3v5h3v7h-3v3h-6v-3h-2v-6h3v-4h2z" />
        <path fill="#f1c366" d="M43 18h2v4h2v5h-6v-5h2z" />
        <path fill="#fff0b7" d="M43 23h2v4h-2z" />
        {/* One rolled chart. The tied cord is a few straight dark pixels. */}
        <g transform="translate(29 189) rotate(-24)">
          <path fill="#2d231e" d="M0 0h23v5h5v49h-5v5H0v-5h-5V5h5z" />
          <path fill="#b99c6e" d="M0 3h23v52H0z" />
          <path fill="#e2cda0" d="M1 5h20v46H1z" />
          <path fill="#f0deba" d="M2 5h7v46H2z" />
          <path fill="#89673f" d="M0 2h22v3H0zM0 51h22v4H0zM-3 7h5v9h-5zM-3 42h5v9h-5z" />
          <path fill="#5d4430" d="M-2 27h27v3H-2zM11 24h3v9h-3z" />
        </g>
        {/* Crystal facets stay within the object; their color never washes the desk. */}
        <path fill="#2a2725" d="M449 43h20v4h7v8h-7v4h-20v-4h-7v-8h7z" />
        <path fill="#596c60" d="M447 46h25v8h-25z" />
        <path fill="#344e4c" d="M455 14h7v5h5v25l-7 8-10-10V23h5z" />
        <path fill="#85b4a5" d="M457 16h4v5h4v22l-6 6-7-9V24h5z" />
        <path fill="#b7d8c1" d="M457 17h3v23l-6-4V24h3z" />
        <path fill="#598e84" d="M460 21h4v21l-5 5 1-8z" />
        {/* Inkwell and a single feather quill. */}
        <path fill="#292421" d="M449 208h17v5h5v15h-5v4h-17v-4h-5v-15h5z" />
        <path fill="#3e5350" d="M449 213h17v15h-17z" />
        <path fill="#68786a" d="M450 214h3v11h-3zM453 211h9v3h-9z" />
        <path fill="#1f2929" d="M453 207h9v6h-9z" />
        <path fill="#b6ab85" d="M459 212v-7h3v-7h3v-7h3v-7h3v-7h3v-6h3v-6h3v-5h3v8h-2v7h-3v7h-3v7h-3v7h-3v7h-3v7h-3v5z" />
        <path fill="#e0cda1" d="M464 193v-10h3v-7h4v-6h4v-5h4v9h-3v6h-3v7h-4v6z" />
        <path fill="#806f4e" d="M465 195h3v-6h3v-7h3v-7h3v-6h2v7h-3v7h-3v7h-3v7h-5z" />
      </g>
    </svg>
  );
}
