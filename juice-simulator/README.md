# 🥤 Juice Simulator Widget

An interactive **Virtual Blending Studio** for high-end juice & smoothie vendors. Built with React + SVG, featuring a physically-accurate CMY subtractive color mixing engine and animated fluid dynamics.

![Juice Simulator Preview](https://via.placeholder.com/820x540/F2EFE5/1A1A1A?text=Pressed+by+Nature+%E2%80%94+Virtual+Blending+Studio)

---

## ✨ Features

- **CMY Subtractive Color Mixing** — pigment-accurate blending (not flat RGB averaging). Beet + Kale = earthy garnet, not grey.
- **Animated SVG Bottle** — clip-path constrained fluid that rises/falls with cubic-bezier liquid inertia
- **12 Cold-Pressed Ingredients** — weighted ml-based volume controls with +/− buttons
- **Real-time Blend Naming** — algorithmically generated signature blend names
- **Capacity System** — 600ml max with visual fill indicator and overflow guard
- **Premium Aesthetic** — Cormorant Garamond + DM Sans, warm ivory palette, botanical backgrounds

---

## 🚀 Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### Build for Production

```bash
npm run build
npm run preview
```

---

## 🧪 Color Science: `mixColors()`

The core algorithm lives in `src/JuiceSimulator.jsx`. It uses **subtractive CMY blending** to simulate real juice pigment physics:

```js
// RGB → CMY absorption:  C = 1 − R/255,  M = 1 − G/255,  Y = 1 − B/255
// Volume-weighted blend:  C_blend = Σ(C_i × vol_i) / Σvol_i
// Back to RGB:            R = (1 − C_blend) × 255
// Saturation boost:       +30% to counteract CMY grey-shift
```

**Why CMY?** Juice pigments *absorb* light (subtractive). RGB blending emits light (additive). Mixing red and green in RGB gives yellow — but beet juice + kale = dark earthy brown. CMY gets this right.

---

## 🧱 Architecture

```
juice-simulator/
├── src/
│   ├── main.jsx            # React entry point
│   └── JuiceSimulator.jsx  # Single-component widget (embeddable)
├── index.html
├── vite.config.js
└── package.json
```

### Embedding as an iframe

```html
<iframe
  src="https://your-deploy-url.com"
  width="860"
  height="580"
  style="border:none;border-radius:20px;"
></iframe>
```

### Embedding as a React Component

```jsx
import JuiceSimulator from './JuiceSimulator'

export default function OrderPage() {
  return (
    <section>
      <JuiceSimulator />
    </section>
  )
}
```

---

## 🥭 Ingredient Database

| Ingredient    | Hex Color | Character         |
|---------------|-----------|-------------------|
| Mango         | `#FFAD1F` | Tropical sweetness |
| Beet          | `#8C1C3A` | Earthy & vivid    |
| Kale          | `#29691E` | Deep green vitality |
| Orange        | `#FF5B00` | Citrus burst      |
| Pineapple     | `#EEC000` | Golden & tangy    |
| Blueberry     | `#3A3D9E` | Antioxidant-rich  |
| Coconut Water | `#ADE8CE` | Pure hydration    |
| Carrot        | `#E8560A` | Beta-carotene     |
| Strawberry    | `#E8243C` | Sweet & vibrant   |
| Spinach       | `#1A6B30` | Iron-packed       |
| Ginger        | `#D49A20` | Warming spice     |
| Watermelon    | `#EF3E36` | Summer freshness  |

---

## 🛠 Tech Stack

- **React 18** — UI & state
- **Vite 5** — dev server & build
- **SVG** — bottle vessel with `clipPath` fluid containment
- **CSS Transforms** — `scaleY` fluid animation with `transform-box: fill-box`
- **No external UI libraries** — zero runtime dependencies beyond React

---

## 📄 License

MIT
