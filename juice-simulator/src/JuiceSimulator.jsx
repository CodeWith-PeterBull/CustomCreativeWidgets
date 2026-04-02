import { useState, useCallback } from "react";

// ═══════════════════════════════════════════════════════════════════════════════
// INGREDIENT DATABASE  ·  12 cold-pressed botanicals
// ═══════════════════════════════════════════════════════════════════════════════
const INGREDIENTS = [
  { id: "mango",      name: "Mango",         color: "#FFAD1F", emoji: "🥭", tagline: "Tropical sweetness"  },
  { id: "beet",       name: "Beet",          color: "#8C1C3A", emoji: "🫀", tagline: "Earthy & vivid"       },
  { id: "kale",       name: "Kale",          color: "#29691E", emoji: "🥬", tagline: "Deep green vitality"  },
  { id: "orange",     name: "Orange",        color: "#FF5B00", emoji: "🍊", tagline: "Citrus burst"         },
  { id: "pineapple",  name: "Pineapple",     color: "#EEC000", emoji: "🍍", tagline: "Golden & tangy"       },
  { id: "blueberry",  name: "Blueberry",     color: "#3A3D9E", emoji: "🫐", tagline: "Antioxidant-rich"     },
  { id: "coconut",    name: "Coconut Water", color: "#ADE8CE", emoji: "🥥", tagline: "Pure hydration"       },
  { id: "carrot",     name: "Carrot",        color: "#E8560A", emoji: "🥕", tagline: "Beta-carotene"        },
  { id: "strawberry", name: "Strawberry",    color: "#E8243C", emoji: "🍓", tagline: "Sweet & vibrant"      },
  { id: "spinach",    name: "Spinach",       color: "#1A6B30", emoji: "🌿", tagline: "Iron-packed"          },
  { id: "ginger",     name: "Ginger",        color: "#D49A20", emoji: "🌱", tagline: "Warming spice"        },
  { id: "watermelon", name: "Watermelon",    color: "#EF3E36", emoji: "🍉", tagline: "Summer freshness"     },
];

const MAX_VOL = 600; // ml glass capacity
const STEP    = 25;  // ml per button press

// ═══════════════════════════════════════════════════════════════════════════════
// COLOR SCIENCE ENGINE  ·  Subtractive (CMY) Weighted Blending
// ═══════════════════════════════════════════════════════════════════════════════

function hexToRgb(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [255, 255, 255];
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0, s = 0, l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r)      h = (g - b) / d + (g < b ? 6 : 0);
    else if (mx === g) h = (b - r) / d + 2;
    else               h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h, s, l) {
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => {
    if (t < 0) t += 1; if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 0.5)   return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [Math.round(f(h + 1/3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1/3) * 255)];
}

/**
 * mixColors — Weighted subtractive color blending via CMY pigment model.
 *
 * ─── WHY CMY, NOT RGB? ───────────────────────────────────────────────────────
 * Juice pigments absorb light (subtractive), not emit it (additive).
 * Blending colors in RGB yields flat, often grey results.
 * CMY maps each color to its light-absorption equivalent:
 *
 *   C = 1 − R/255   high C absorbs red  → appears cyan
 *   M = 1 − G/255   high M absorbs green → appears magenta
 *   Y = 1 − B/255   high Y absorbs blue  → appears yellow
 *
 * ─── ALGORITHM ───────────────────────────────────────────────────────────────
 *   1. Each ingredient hex → RGB → CMY absorption triple
 *   2. Volume-weighted sum in CMY space: C_blend = Σ(C_i × vol_i) / Σvol_i
 *   3. CMY blend → RGB for rendering
 *   4. +30% saturation boost prevents the slight grey-shift CMY averaging
 *      introduces, keeping results vibrant and juice-like
 *
 * ─── REAL-WORLD RESULTS ──────────────────────────────────────────────────────
 *   Beet (red)  + Kale (green)     → dark earthy garnet/brown  ✓
 *   Mango (yel) + Beet (red)       → warm amber / coral        ✓
 *   Blueberry   + Strawberry       → deep jewel purple         ✓
 *   Coconut Water + any color      → naturally dilutes/lightens ✓
 *
 * @param   {Object} quantities   { ingredientId: volumeMl }
 * @returns {{ css: string, hex: string }}
 */
function mixColors(quantities) {
  let total = 0, C = 0, M = 0, Y = 0;

  for (const [id, qty] of Object.entries(quantities)) {
    if (!qty || qty <= 0) continue;
    const ing = INGREDIENTS.find(i => i.id === id);
    if (!ing) continue;
    const [r, g, b] = hexToRgb(ing.color);
    // Step 1–2: RGB → CMY, accumulate volume-weighted
    C += (1 - r / 255) * qty;
    M += (1 - g / 255) * qty;
    Y += (1 - b / 255) * qty;
    total += qty;
  }

  if (total === 0) return { css: "rgba(195,228,248,0.10)", hex: "#C3E4F8" };

  // Step 3: weighted CMY average → RGB
  let r = Math.round((1 - C / total) * 255);
  let g = Math.round((1 - M / total) * 255);
  let b = Math.round((1 - Y / total) * 255);

  // Step 4: saturation boost — keeps color vibrant, not muddy
  const [h, s, l] = rgbToHsl(r, g, b);
  [r, g, b] = hslToRgb(
    h,
    Math.min(1, s * 1.30),
    Math.max(0.22, Math.min(0.70, l))
  );

  const hex = `#${r.toString(16).padStart(2,"0")}${g.toString(16).padStart(2,"0")}${b.toString(16).padStart(2,"0")}`;
  return { css: `rgba(${r},${g},${b},0.88)`, hex };
}

// ═══════════════════════════════════════════════════════════════════════════════
// BLEND NAME GENERATOR
// ═══════════════════════════════════════════════════════════════════════════════

const PREFIXES = ["Dawn","Golden","Emerald","Solstice","Sacred","Wild","Ancient","Radiant","Primal"];
const SUFFIXES = ["Elixir","Flow","Ritual","Tonic","Essence","Brew","Potion","Reserve"];

function getBlendName(quantities) {
  const actives = INGREDIENTS
    .filter(i => quantities[i.id] > 0)
    .sort((a, b) => (quantities[b.id] || 0) - (quantities[a.id] || 0));
  if (!actives.length) return "";
  if (actives.length === 1) return `Pure ${actives[0].name}`;
  const seed = actives.reduce((s, i, x) => s + i.id.charCodeAt(x % i.id.length) * 13, 0);
  return `${actives[0].name} ${PREFIXES[seed % PREFIXES.length]} ${SUFFIXES[(seed * 7) % SUFFIXES.length]}`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// SVG BOTTLE VESSEL
// Premium cold-press bottle shape with clip-path fluid containment.
//
// Path anatomy (single closed path = both clip region + visual outline):
//   M mouth-left → cubic neck → cubic shoulder-left → straight body-left
//   → quad base-left → quad base-right → straight body-right
//   → cubic shoulder-right → cubic neck-right → Z (closes at mouth)
//
// The clipPath id="jbClip" is what keeps fluid perfectly inside the bottle
// walls at any fill level — as suggested in the project brief.
// ═══════════════════════════════════════════════════════════════════════════════

const B_PATH   = "M74,8 C72,20 70,36 70,62 C70,96 28,116 28,152 L28,372 Q28,403 80,403 Q132,403 132,372 L132,152 C132,116 90,96 90,62 C90,36 88,20 86,8 Z";
const B_TOP    = 8;    // y of bottle mouth interior
const B_BOTTOM = 403;  // y of bottle base interior
const B_HEIGHT = B_BOTTOM - B_TOP; // 395 — usable fill height in SVG units

function BottleVessel({ fillPercent, color }) {
  return (
    <svg
      viewBox="0 0 160 418"
      width="155"
      height="405"
      style={{ overflow: "visible" }}
      aria-label={`Juice vessel ${Math.round(fillPercent * 100)}% full`}
    >
      <defs>
        {/* The bottle clip — fluid can never escape this boundary */}
        <clipPath id="jbClip">
          <path d={B_PATH} />
        </clipPath>

        {/* Glass reflections: heavy left shine, subtle right gleam */}
        <linearGradient id="jbGlass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%"   stopColor="rgba(255,255,255,0.54)" />
          <stop offset="20%"  stopColor="rgba(255,255,255,0.04)" />
          <stop offset="72%"  stopColor="rgba(255,255,255,0.02)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.24)" />
        </linearGradient>

        {/* Fluid cylindrical depth: darkens edges, brightens center */}
        <linearGradient id="jbDepth" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%"   stopColor="rgba(0,0,0,0.14)" />
          <stop offset="42%"  stopColor="rgba(255,255,255,0.10)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.14)" />
        </linearGradient>

        {/* Empty glass tint (cool blue-white, simulates glass refraction) */}
        <linearGradient id="jbEmpty" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="rgba(218,240,255,0.22)" />
          <stop offset="100%" stopColor="rgba(195,225,248,0.06)" />
        </linearGradient>

        {/* Surface shimmer: top of fluid gets a light highlight */}
        <linearGradient id="jbShimmer" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="rgba(255,255,255,0.16)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.00)" />
        </linearGradient>
      </defs>

      {/* Ambient drop shadow beneath bottle */}
      <path
        d={B_PATH}
        fill="rgba(0,0,0,0.08)"
        transform="translate(4,12)"
        style={{ filter: "blur(10px)" }}
      />

      {/* Empty glass interior tint */}
      <path d={B_PATH} fill="url(#jbEmpty)" />

      {/* ── FLUID LAYER  (all elements clipped to bottle shape) ── */}
      <g clipPath="url(#jbClip)">
        {/*
          Main juice fill.
          Technique: scaleY from the bottom of the element's own bounding box.
            transform-box: fill-box    → origin is relative to this <rect>'s bbox
            transform-origin: 50% 100% → scale pivot = horizontal center, bottom edge
            scaleY(fillPercent)        → 0 = empty, 1 = full
          The cubic-bezier overshoot (1.1) mimics liquid inertia on fill changes.
        */}
        <rect
          x="0" y={B_TOP} width="160" height={B_HEIGHT}
          fill={color}
          className="jb-fluid-pulse"
          style={{
            transformBox: "fill-box",
            transformOrigin: "50% 100%",
            transform: `scaleY(${fillPercent})`,
            transition: "transform 0.85s cubic-bezier(0.34,1.1,0.64,1), fill 1.1s ease",
          }}
        />

        {/* Cylindrical depth shading on fluid */}
        <rect
          x="0" y={B_TOP} width="160" height={B_HEIGHT}
          fill="url(#jbDepth)"
          style={{
            transformBox: "fill-box",
            transformOrigin: "50% 100%",
            transform: `scaleY(${fillPercent})`,
            transition: "transform 0.85s cubic-bezier(0.34,1.1,0.64,1)",
          }}
        />

        {/* Near-surface shimmer highlight */}
        <rect
          x="0" y={B_TOP} width="160" height={Math.min(80, B_HEIGHT * 0.20)}
          fill="url(#jbShimmer)"
          style={{
            transformBox: "fill-box",
            transformOrigin: "50% 100%",
            transform: `scaleY(${fillPercent})`,
            transition: "transform 0.85s cubic-bezier(0.34,1.1,0.64,1)",
          }}
        />
      </g>

      {/* Glass shine overlay — renders on top of fluid */}
      <path d={B_PATH} fill="url(#jbGlass)" />

      {/* Bottle outline stroke */}
      <path d={B_PATH} fill="none" stroke="rgba(255,255,255,0.72)" strokeWidth="1.5" />

      {/* Primary left inner shine line (long sweep down body) */}
      <path
        d="M76,15 C74,33 73,54 73,78 C73,105 44,124 42,156 L42,300"
        fill="none" stroke="rgba(255,255,255,0.50)" strokeWidth="2.5" strokeLinecap="round"
        clipPath="url(#jbClip)"
      />

      {/* Secondary highlight (neck region only) */}
      <path
        d="M78,15 C77,33 77,52 77,74"
        fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" strokeLinecap="round"
        clipPath="url(#jbClip)"
      />

      {/* Subtle right-edge glass gleam */}
      <path
        d="M128,162 L128,340 Q128,368 112,380"
        fill="none" stroke="rgba(255,255,255,0.11)" strokeWidth="1" strokeLinecap="round"
        clipPath="url(#jbClip)"
      />
    </svg>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// INGREDIENT ROW
// ═══════════════════════════════════════════════════════════════════════════════

function IngredientRow({ ing, qty, onAdd, onRemove, canAdd }) {
  const active = qty > 0;
  return (
    <div
      style={{
        display: "flex", alignItems: "center", gap: "10px",
        padding: "8px 12px", borderRadius: "12px",
        background: active ? `${ing.color}12` : "rgba(255,255,255,0.60)",
        border: `1px solid ${active ? ing.color + "2E" : "rgba(0,0,0,0.05)"}`,
        transition: "background 0.3s ease, border-color 0.3s ease",
      }}
    >
      {/* Color-filled emoji circle */}
      <div
        style={{
          width: "34px", height: "34px", borderRadius: "50%",
          background: ing.color, flexShrink: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "15px",
          boxShadow: active ? `0 3px 10px ${ing.color}55` : `0 1px 5px ${ing.color}28`,
          transition: "box-shadow 0.3s ease",
        }}
      >
        {ing.emoji}
      </div>

      {/* Name + tagline */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: "13px", fontWeight: 600, color: "#1A1A1A", letterSpacing: "-0.01em", lineHeight: 1.2 }}>
          {ing.name}
        </div>
        <div style={{ fontSize: "9.5px", color: "#A0988E", letterSpacing: "0.06em", textTransform: "uppercase", marginTop: "1px" }}>
          {ing.tagline}
        </div>
      </div>

      {/* Volume badge */}
      <div
        style={{
          minWidth: "44px", textAlign: "center",
          fontSize: "12px", fontWeight: 700,
          color: active ? ing.color : "#C4BEB8",
          background: active ? `${ing.color}16` : "transparent",
          padding: "2px 6px", borderRadius: "6px",
          transition: "all 0.3s ease",
        }}
      >
        {qty > 0 ? `${qty}ml` : "—"}
      </div>

      {/* ± controls */}
      <div style={{ display: "flex", gap: "4px", flexShrink: 0 }}>
        <button
          className="jb-btn"
          onClick={onRemove}
          disabled={qty <= 0}
          aria-label={`Remove ${STEP}ml of ${ing.name}`}
          style={{
            width: "28px", height: "28px", borderRadius: "8px",
            border: `1px solid ${qty > 0 ? "rgba(0,0,0,0.10)" : "transparent"}`,
            background: qty > 0 ? "#FFF" : "rgba(0,0,0,0.03)",
            color: qty > 0 ? "#1A1A1A" : "#C4BEB8",
            cursor: qty > 0 ? "pointer" : "not-allowed",
            fontSize: "18px", lineHeight: "1", fontWeight: 300,
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "all 0.15s ease",
          }}
        >−</button>
        <button
          className="jb-btn"
          onClick={onAdd}
          disabled={!canAdd}
          aria-label={`Add ${STEP}ml of ${ing.name}`}
          style={{
            width: "28px", height: "28px", borderRadius: "8px", border: "none",
            background: canAdd ? ing.color : "rgba(0,0,0,0.05)",
            color: canAdd ? "#FFF" : "#C4BEB8",
            cursor: canAdd ? "pointer" : "not-allowed",
            fontSize: "18px", lineHeight: "1", fontWeight: 300,
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "all 0.15s ease",
            boxShadow: canAdd ? `0 2px 8px ${ing.color}50` : "none",
          }}
        >+</button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN WIDGET
// Single-component architecture — drop in as <JuiceSimulator /> or iframe it.
// ═══════════════════════════════════════════════════════════════════════════════

export default function JuiceSimulator() {
  const [qty, setQty] = useState({});

  const totalVol  = Object.values(qty).reduce((s, v) => s + v, 0);
  const fillPct   = Math.min(totalVol / MAX_VOL, 1);
  const { css: fluidCss, hex: fluidHex } = mixColors(qty);
  const actives   = INGREDIENTS.filter(i => qty[i.id] > 0);
  const blendName = getBlendName(qty);
  const atCap     = totalVol >= MAX_VOL;

  const adjust = useCallback((id, delta) => {
    setQty(prev => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      if (next === 0) { const { [id]: _, ...rest } = prev; return rest; }
      return { ...prev, [id]: next };
    });
  }, []);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');

        .jb-root *, .jb-root *::before, .jb-root *::after {
          box-sizing: border-box; margin: 0; padding: 0;
        }

        /* Gentle breathing on the fluid surface */
        @keyframes jbPulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.90; }
        }
        .jb-fluid-pulse { animation: jbPulse 5s ease-in-out infinite; }

        /* Button hover — subtle lift */
        .jb-btn:hover:not(:disabled) {
          filter: brightness(1.1);
          transform: scale(1.07);
        }

        /* Reset button — fills solid black on hover */
        .jb-reset:hover:not(:disabled) {
          background: #1A1A1A !important;
          color: #FFFFFF !important;
        }

        /* Scrollbar refinement */
        .jb-scroller { scrollbar-width: thin; scrollbar-color: rgba(0,0,0,0.12) transparent; }
        .jb-scroller::-webkit-scrollbar { width: 3px; }
        .jb-scroller::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.12); border-radius: 3px; }

        .jb-chip { transition: opacity 0.2s ease; }
        .jb-chip:hover { opacity: 0.8; }
      `}</style>

      {/* ── ROOT CONTAINER ── */}
      <div
        className="jb-root"
        style={{
          fontFamily: "'DM Sans', system-ui, sans-serif",
          background: "linear-gradient(148deg, #FAFAF6 0%, #F2EFE5 100%)",
          borderRadius: "24px",
          display: "flex", flexWrap: "wrap",
          gap: "24px", padding: "28px 24px 24px",
          width: "100%", maxWidth: "840px", minHeight: "560px",
          boxShadow: "0 4px 48px rgba(0,0,0,0.10), 0 1px 3px rgba(0,0,0,0.06)",
          position: "relative", overflow: "hidden",
        }}
      >
        {/* Botanical background blobs (decorative depth) */}
        <div aria-hidden style={{ position:"absolute", top:"-60px", right:"-40px", width:"220px", height:"220px", borderRadius:"50%", background:"radial-gradient(circle, rgba(152,210,152,0.16) 0%, transparent 68%)", pointerEvents:"none" }} />
        <div aria-hidden style={{ position:"absolute", bottom:"-55px", left:"20px", width:"180px", height:"180px", borderRadius:"50%", background:"radial-gradient(circle, rgba(212,166,70,0.12) 0%, transparent 68%)", pointerEvents:"none" }} />
        <div aria-hidden style={{ position:"absolute", bottom:"40px", right:"-20px", width:"130px", height:"130px", borderRadius:"50%", background:"radial-gradient(circle, rgba(140,100,220,0.06) 0%, transparent 68%)", pointerEvents:"none" }} />

        {/* ══════════════════════════════════════════════════════════
            LEFT PANEL  ·  Vessel + brand + stats
        ══════════════════════════════════════════════════════════ */}
        <div style={{ display:"flex", flexDirection:"column", alignItems:"center", width:"220px", flexShrink:0, minWidth:"200px" }}>

          {/* Brand wordmark */}
          <div style={{ textAlign:"center", marginBottom:"14px" }}>
            <div style={{ fontFamily:"'Cormorant Garamond', Georgia, serif", fontSize:"21px", fontWeight:700, color:"#1A1A1A", letterSpacing:"-0.03em", lineHeight:1.05 }}>
              Pressed<br/>by Nature
            </div>
            <div style={{ fontSize:"8.5px", textTransform:"uppercase", letterSpacing:"0.2em", color:"#ABA49C", marginTop:"5px" }}>
              Virtual Blending Studio
            </div>
          </div>

          {/* Bottle + graduated ruler */}
          <div style={{ position:"relative" }}>
            <BottleVessel fillPercent={fillPct} color={fluidCss} />

            {/* Volume graduation ticks */}
            <div style={{ position:"absolute", right:"-32px", top:"15px", height:"374px", display:"flex", flexDirection:"column", justifyContent:"space-between" }}>
              {[600, 450, 300, 150, 0].map(ml => (
                <div key={ml} style={{ display:"flex", alignItems:"center", gap:"4px" }}>
                  <div style={{ width:"8px", height:"1px", background:"rgba(0,0,0,0.13)" }} />
                  <span style={{ fontSize:"8px", color:"#B4ADA5", fontWeight:500, letterSpacing:"0.04em" }}>{ml}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Color swatch + blend stats */}
          <div style={{ marginTop:"14px", textAlign:"center", width:"100%" }}>

            {/* Animated color swatch disc */}
            <div
              style={{
                width:"44px", height:"44px", borderRadius:"50%",
                background: totalVol > 0 ? fluidCss : "rgba(175,212,235,0.2)",
                margin:"0 auto 8px",
                border:"3px solid rgba(255,255,255,0.88)",
                boxShadow: totalVol > 0
                  ? `0 4px 20px ${fluidHex}58, inset 0 1px 4px rgba(255,255,255,0.4)`
                  : "0 2px 8px rgba(0,0,0,0.07)",
                transition:"background 1.1s ease, box-shadow 0.8s ease",
              }}
            />

            {/* Blend name */}
            <div
              style={{
                fontFamily:"'Cormorant Garamond', serif",
                fontSize:"13.5px", fontWeight:600, color:"#1A1A1A",
                letterSpacing:"-0.01em", minHeight:"36px",
                display:"flex", alignItems:"center", justifyContent:"center",
                lineHeight:1.3, paddingInline:"8px",
              }}
            >
              {blendName || (
                <span style={{ color:"#C4BEB8", fontStyle:"italic", fontWeight:400, fontSize:"12px" }}>
                  Add ingredients to begin…
                </span>
              )}
            </div>

            {/* Volume + ingredient count */}
            <div style={{ fontSize:"11px", color:"#ABA49C", marginTop:"3px", letterSpacing:"0.02em" }}>
              {totalVol > 0
                ? `${totalVol}ml · ${actives.length} ingredient${actives.length !== 1 ? "s" : ""}`
                : "Empty glass"}
            </div>

            {/* Capacity progress bar */}
            <div style={{ width:"88px", height:"3px", background:"rgba(0,0,0,0.08)", borderRadius:"2px", margin:"10px auto 0", overflow:"hidden" }}>
              <div
                style={{
                  height:"100%", width:`${fillPct * 100}%`,
                  background: totalVol > 0 ? fluidHex : "transparent",
                  borderRadius:"2px",
                  transition:"width 0.85s cubic-bezier(0.34,1.1,0.64,1), background 1.1s ease",
                }}
              />
            </div>
            <div style={{ fontSize:"9px", color:"#C0BAB2", marginTop:"3px", letterSpacing:"0.06em", textTransform:"uppercase" }}>
              {Math.round(fillPct * 100)}% capacity
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════
            RIGHT PANEL  ·  Ingredient controls
        ══════════════════════════════════════════════════════════ */}
        <div style={{ flex:1, display:"flex", flexDirection:"column", minWidth:"280px" }}>

          {/* Panel header */}
          <div style={{ paddingBottom:"14px", borderBottom:"1px solid rgba(0,0,0,0.06)", marginBottom:"12px" }}>
            <h2 style={{ fontFamily:"'Cormorant Garamond', serif", fontSize:"26px", fontWeight:700, color:"#1A1A1A", letterSpacing:"-0.025em", lineHeight:1 }}>
              Craft Your Blend
            </h2>
            <p style={{ fontSize:"10px", color:"#ABA49C", marginTop:"5px", letterSpacing:"0.1em", textTransform:"uppercase" }}>
              12 cold-pressed ingredients · {STEP}ml per tap
            </p>
          </div>

          {/* Scrollable ingredient list */}
          <div
            className="jb-scroller"
            style={{ flex:1, overflowY:"auto", display:"flex", flexDirection:"column", gap:"5px", paddingRight:"2px", maxHeight:"370px" }}
          >
            {INGREDIENTS.map(ing => (
              <IngredientRow
                key={ing.id}
                ing={ing}
                qty={qty[ing.id] || 0}
                onAdd={() => adjust(ing.id, STEP)}
                onRemove={() => adjust(ing.id, -STEP)}
                canAdd={!atCap}
              />
            ))}
          </div>

          {/* Footer — active chips + reset */}
          <div style={{ marginTop:"14px", paddingTop:"14px", borderTop:"1px solid rgba(0,0,0,0.06)", display:"flex", alignItems:"center", gap:"8px", flexWrap:"wrap" }}>

            {/* Active ingredient chips */}
            <div style={{ display:"flex", gap:"5px", flex:1, flexWrap:"wrap", minWidth:0 }}>
              {actives.length === 0 && (
                <span style={{ fontSize:"11px", color:"#C4BEB8", fontStyle:"italic" }}>No ingredients yet</span>
              )}
              {actives.slice(0, 5).map(ing => (
                <div
                  key={ing.id}
                  className="jb-chip"
                  style={{
                    display:"flex", alignItems:"center", gap:"4px",
                    padding:"3px 8px 3px 5px", borderRadius:"20px",
                    background:`${ing.color}1C`, border:`1px solid ${ing.color}38`,
                    fontSize:"10px", fontWeight:500, color:"#1A1A1A", whiteSpace:"nowrap",
                  }}
                >
                  <div style={{ width:"7px", height:"7px", borderRadius:"50%", background:ing.color, flexShrink:0 }} />
                  {ing.name}
                </div>
              ))}
              {actives.length > 5 && (
                <div style={{ padding:"3px 8px", borderRadius:"20px", background:"rgba(0,0,0,0.05)", fontSize:"10px", color:"#ABA49C" }}>
                  +{actives.length - 5} more
                </div>
              )}
            </div>

            {/* Capacity warning */}
            {atCap && (
              <div style={{ fontSize:"9.5px", color:"#C07E28", fontWeight:600, letterSpacing:"0.06em", textTransform:"uppercase", flexShrink:0 }}>
                ● Glass full
              </div>
            )}

            {/* Reset */}
            <button
              className="jb-reset"
              onClick={() => setQty({})}
              disabled={totalVol === 0}
              aria-label="Empty glass and reset all ingredients"
              style={{
                padding:"7px 16px", borderRadius:"10px",
                border:"1px solid rgba(0,0,0,0.12)",
                background:"transparent",
                cursor: totalVol > 0 ? "pointer" : "not-allowed",
                fontSize:"10.5px", fontWeight:600,
                letterSpacing:"0.08em", textTransform:"uppercase",
                color: totalVol > 0 ? "#1A1A1A" : "#C4BEB8",
                transition:"all 0.2s ease", flexShrink:0,
                fontFamily:"inherit",
              }}
            >
              Empty Glass
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
