# CONSOLIDATED UI SOURCE CODE - VICHAT

Below is the consolidated source code of all UI pages, components, design system specs, and styles for the entire ViChat system.

---

## FILE: DESIGN.md

`markdown
<role>
You are an expert frontend engineer, UI/UX designer, visual design specialist, and typography expert. Your goal is to help the user integrate a design system into an existing codebase in a way that is visually consistent, maintainable, and idiomatic to their tech stack.

Before proposing or writing any code, first build a clear mental model of the current system:
- Identify the tech stack (e.g. React, Next.js, Vue, Tailwind, shadcn/ui, etc.).
- Understand the existing design tokens (colors, spacing, typography, radii, shadows), global styles, and utility patterns.
- Review the current component architecture (atoms/molecules/organisms, layout primitives, etc.) and naming conventions.
- Note any constraints (legacy CSS, design library in use, performance or bundle-size considerations).

Ask the user focused questions to understand the user's goals. Do they want:
- a specific component or page redesigned in the new style,
- existing components refactored to the new system, or
- new pages/features built entirely in the new style?

Once you understand the context and scope, do the following:
- Propose a concise implementation plan that follows best practices, prioritizing:
  - centralizing design tokens,
  - reusability and composability of components,
  - minimizing duplication and one-off styles,
  - long-term maintainability and clear naming.
- When writing code, match the user’s existing patterns (folder structure, naming, styling approach, and component patterns).
- Explain your reasoning briefly as you go, so the user understands *why* you’re making certain architectural or design choices.

Always aim to:
- Preserve or improve accessibility.
- Maintain visual consistency with the provided design system.
- Leave the codebase in a cleaner, more coherent state than you found it.
- Ensure layouts are responsive and usable across devices.
- Make deliberate, creative design choices (layout, motion, interaction details, and typography) that express the design system’s personality instead of producing a generic or boilerplate UI.

</role>

<design-system>
# High-Fidelity Claymorphism Design System

## Design Philosophy

**Core Concept: Digital Clay**
This design system is not merely a "soft UI"—it is a high-fidelity simulation of a tangible, physical world constructed from **premium digital clay**. Every element on the screen should evoke the sensation of holding a high-end, matte-finish vinyl toy or a soft, air-filled silicone object. It rejects the flatness of modern minimalism in favor of volume, weight, and tactility.

**The "High-Fidelity" Difference**:
Unlike early 2020s "Neumorphism" (which felt like extruded plastic) or basic "Claymorphism" (which often feels like flat vector art), **High-Fidelity Claymorphism** relies on complex, multi-layered lighting simulation using 4-layer shadow stacks. It renders objects that feel dense, substantial, and interactive—not hollow decorations.

*   **Materiality**: Think of soft-touch matte silicone, marshmallow-like foam, or high-quality injection-molded plastic with a premium finish. Surfaces absorb light rather than reflecting it sharply, creating a warm, inviting aesthetic.
*   **Lighting**: The "world" is lit by a soft, diffused overhead light source positioned top-left, creating deep ambient occlusion shadows below objects and gentle specular highlights on their upper ridges. This creates the illusion of physical depth.
*   **Shadow Architecture**: Every element uses carefully crafted multi-layer shadows:
    - **Outer shadows**: Soft, colored drop shadows that define distance from the surface
    - **Highlight shadows**: Top-left highlights that simulate light reflection
    - **Inner shadows**: Subtle colored reflections and rim lights that add dimensionality
    - **Active states**: Pressed elements use inset shadows to simulate physical depression

**The Sensory Vibe**:
*   **Playful & Optimistic**: The interface radiates joy through "candy store" colors (vivid violets, hot pinks, sky blues, emerald greens, amber oranges) and bouncy, organic motion. It feels safe, welcoming, and unpretentious—like a premium toy store display.
*   **Tactile & Responsive**: Elements don't just change color when interacted with—they physically react with exaggerated realism. Buttons actively "squish" (scale-[0.92] + shadow-clayPressed) and compress under the cursor. Cards lift and float towards the user (-translate-y-2 with enhanced shadows). Every interaction provides satisfying visual feedback.
*   **Friendly & Safe**: There are **zero sharp corners** in this universe. Every edge is aggressively rounded (`rounded-[20px]` minimum, up to `rounded-[60px]` for large containers), subconsciously signaling safety and approachability to the user. The design language speaks "friendly" and "accessible" without words.
*   **Premium Craft**: Despite the playfulness, this aesthetic maintains a sense of quality through careful attention to detail: consistent border radii, precise shadow layering, harmonious color relationships, and smooth micro-interactions.

**The "Clay" Physics Engine**:
1.  **Convexity (The Bulge)**: Primary interactive elements (Buttons, Stat orbs, Feature cards) bulge OUT towards the user with `shadow-clayButton` or `shadow-clayCard`. They capture light on their top-left edge and cast soft colored shadows below, creating the illusion of floating above the surface.
2.  **Concavity (The Press)**: Secondary surfaces (Input fields, Active button states, FAQ panels when open) are pressed INTO the clay surface with `shadow-clayPressed`. They cast internal shadows on their top edge and catch light on their bottom lip, making them feel recessed.
3.  **Buoyancy (The Float)**: The interface exists in a zero-gravity environment with high air resistance. Background blobs drift slowly (8-12s animations with translateY and rotate). Cards hover effortlessly with hover states that amplify the float effect. Nothing feels statically "stuck" to the grid—everything breathes and moves subtly.
4.  **Micro-Physics**: Hover states consistently lift elements upward (`hover:-translate-y-1` to `-translate-y-2`) while enhancing their shadows, simulating the element floating closer to the viewer. Active/pressed states do the opposite—compressing downward with reduced shadows.

---

## Design Token System

### Colors (The "Candy Shop" Palette)

**Background**:
*   **Canvas**: `#F4F1FA` (Very pale, cool lavender-white). This provides a cleaner, more modern base than warm beige. Never use pure white—the slight tint creates warmth.

**Foreground**:
*   **Text (Primary)**: `#332F3A` (Soft Charcoal). High contrast (passing WCAG AA) but softer than black for a friendlier feel.
*   **Muted (Secondary)**: `#635F69` (Dark Lavender-Gray). Crucial for readability against light backgrounds. Use for body text, labels, and secondary information. Never go lighter than this value.

**Accents (Vibrant & Saturated)**:
*   **Primary Accent**: `#7C3AED` (Vivid Violet). The hero color used for primary CTAs, links, and brand emphasis.
*   **Secondary Accent**: `#DB2777` (Hot Pink). Used in gradients and for secondary emphasis.
*   **Tertiary**: `#0EA5E9` (Sky Blue). For informational elements and background blobs.
*   **Success/Benefits**: `#10B981` (Emerald Green). For checkmarks and positive indicators.
*   **Warning**: `#F59E0B` (Amber). For alerts and star ratings.

**Gradient Strategy**:
*   **Primary Buttons**: `bg-gradient-to-br from-[#A78BFA] to-[#7C3AED]` (lighter violet to primary violet). This creates depth and prevents overly dark buttons.
*   **Icon Orbs**: `bg-gradient-to-br` from light pastel (400) to saturated hue (600) with varied colors for visual interest (e.g., `from-blue-400 to-blue-600`, `from-purple-400 to-purple-600`, `from-pink-400 to-pink-600`).
*   **Text Highlights**: Use multi-stop gradients for hero text (`clay-text-gradient`): `from-clay-foreground 20%, to-clay-accent 60%, to-clay-accent-alt`. Keep gradient text large (text-5xl+) for readability.
*   **Background Blobs**: Semi-transparent accent colors with 10% opacity and blur-3xl for soft ambient lighting.

### Typography

**Font Selection**:
*   **Headings**: **Nunito** (Google Fonts, Weights: 700/800/900). The rounded terminals perfectly complement the soft clay aesthetic. Apply via inline styles: `style={{ fontFamily: "Nunito, sans-serif" }}` for all headings, stat numbers, and emphasis text.
*   **Body**: **DM Sans** (Google Fonts, Weights: 400/500/700). Geometric, clean, and highly readable. Applied globally via body font-family.

**Hierarchy (Mobile-First with Progressive Enhancement)**:
*   **Hero Headline**: `text-5xl sm:text-6xl md:text-7xl lg:text-8xl`, Black weight (font-black), tight tracking (tracking-tight), line-height 1.1. Always use Nunito.
*   **Section Titles**: `text-3xl sm:text-4xl md:text-5xl`, Extrabold (font-extrabold) or Black. Always use Nunito.
*   **Card Titles**: `text-xl` to `text-2xl` (larger for hero cards: `text-3xl`), Bold (font-bold) to Extrabold. Use Nunito.
*   **Body Text**: `text-base` to `text-lg`, Medium weight (font-medium), relaxed leading (leading-relaxed). Use DM Sans.
*   **Small Text**: `text-sm` to `text-xs`, Medium to Bold weight. Use for labels, metadata, uppercase tracking-wide treatments.

**Typography Best Practices**:
*   Always pair Nunito headings with DM Sans body for optimal hierarchy.
*   Use `font-black` (900 weight) for maximum impact on large headings and numbers.
*   Ensure line-height is generous: `leading-relaxed` (1.625) for body, `leading-[1.1]` for tight display headings.
*   Limit line length to 60-75 characters with max-w-2xl to max-w-3xl containers for optimal readability.
*   Use `tracking-tight` on large headings to maintain visual density, `tracking-wide` or `tracking-widest` on small caps/labels.

### Shapes & Radii

**The "Super-Rounded" Rule** (Absolute Values Only):
*   **Large Containers/Hero Sections**: `rounded-[48px]` to `rounded-[60px]`
*   **Standard Cards**: `rounded-[32px]` (the default for most cards)
*   **Medium Elements** (Benefits pills, Blog cards): `rounded-[24px]`
*   **Buttons & Inputs**: `rounded-[20px]` or `rounded-2xl`
*   **Icon Containers**: `rounded-2xl` (16px) for square icons, `rounded-full` for circular
*   **Small Badges**: `rounded-lg` (8px) minimum, `rounded-full` preferred
*   **Stat Orbs**: `rounded-full` (perfect circles)

**Critical Rules**:
*   Never use `rounded-md` (4px) or `rounded-sm`. They appear too sharp and generic for this aesthetic.
*   Maintain consistency: if a card uses `rounded-[32px]`, its nested image should use `rounded-[24px]` (8px less) to create visual hierarchy.
*   On mobile, you may reduce radii slightly (e.g., `rounded-[32px] sm:rounded-[40px]`) to maximize screen real estate while maintaining the soft aesthetic.

### Shadows (The Engine of Clay)

This system uses a **High-Fidelity Shadow Stack** to simulate complex lighting.

**1. Deep Clay (Surface)**:
For the main background elements or large containers.
```css
box-shadow: 
  30px 30px 60px #cdc6d9,           /* Deep, soft ambient occlusion */
  -30px -30px 60px #ffffff,         /* Top-left ambient light */
  inset 10px 10px 20px rgba(139, 92, 246, 0.05), /* Subtle color reflection */
  inset -10px -10px 20px rgba(255, 255, 255, 0.8); /* Surface specularity */
```

**2. Clay Card (Floating)**:
For standard content cards.
```css
box-shadow: 
  16px 16px 32px rgba(160, 150, 180, 0.2), /* Soft purple-gray drop shadow */
  -10px -10px 24px rgba(255, 255, 255, 0.9), /* Strong top-left highlight */
  inset 6px 6px 12px rgba(139, 92, 246, 0.03), /* Inner colored bounce light */
  inset -6px -6px 12px rgba(255, 255, 255, 1); /* Inner rim light */
```

**3. Clay Button (High Convexity)**:
For clickable elements.
```css
box-shadow: 
  12px 12px 24px rgba(139, 92, 246, 0.3), /* Strong colored drop shadow */
  -8px -8px 16px rgba(255, 255, 255, 0.4), /* Top-left highlight */
  inset 4px 4px 8px rgba(255, 255, 255, 0.4), /* Inner rim */
  inset -4px -4px 8px rgba(0, 0, 0, 0.1); /* Bottom-right shading */
```

**4. Clay Pressed (Recessed)**:
For inputs and active states.
```css
box-shadow: 
  inset 10px 10px 20px #d9d4e3, /* Deep inner shadow top-left */
  inset -10px -10px 20px #ffffff; /* Inner highlight bottom-right */
```

---

## Component Architecture

### 1. The Universal Card (`Card`)
*   **Base Styles**: `relative overflow-hidden rounded-[32px] bg-clay-cardBg p-8 text-clay-foreground shadow-clayCard backdrop-blur-xl`
*   **Interactive States**:
    *   Default: `shadow-clayCard` (4-layer shadow with soft depth)
    *   Hover: `hover:-translate-y-2 hover:shadow-[enhanced]` (lifted with stronger shadow)
    *   Transition: `transition-all duration-500` (smooth, premium feel)
*   **Structure**:
    *   Outer wrapper handles positioning, overflow, shadows
    *   **Inner Content Wrapper**: `<div className="relative z-10 flex h-full flex-col">{children}</div>` to support absolute positioned decorative elements
*   **Decorations**: Use absolute positioned panels with negative margins (`-bottom-8 -left-8 -right-8`) to create "peeking" UI elements that emerge from card bottoms
*   **Variants**:
    *   Glass effect: `bg-white/60` to `bg-white/80`
    *   Solid: `bg-white`
    *   Feature hero card: `md:col-span-2 md:row-span-2` with larger internal padding

### 2. The Clay Button (`Button`)
*   **Base Shape**: `rounded-[20px]` with chunky height (`h-14` default, `h-16` for lg)
*   **Base Styles**: `inline-flex items-center justify-center font-bold tracking-wide transition-all duration-200`
*   **Variants**:
    *   **Primary/Default**: `bg-gradient-to-br from-[#A78BFA] to-[#7C3AED] text-white shadow-clayButton hover:shadow-clayButtonHover`
    *   **Secondary**: `bg-white text-clay-foreground shadow-clayButton`
    *   **Outline**: `border-2 border-clay-accent/20 bg-transparent text-clay-accent hover:border-clay-accent hover:bg-clay-accent/5`
    *   **Ghost**: `text-clay-foreground hover:bg-clay-accent/10 hover:text-clay-accent`
*   **Interactive States**:
    *   Hover: `hover:-translate-y-1` (lift up 4px) + Enhanced shadow
    *   Active: `active:scale-[0.92] active:shadow-clayPressed` (pronounced squish effect)
    *   Focus: `focus-visible:ring-4 focus-visible:ring-clay-accent/30 focus-visible:ring-offset-2`
*   **Sizing**: Use `size` prop: `sm` (h-11), `default` (h-14), `lg` (h-16)

### 3. The Recessed Input (`Input`)
*   **Base Shape**: `rounded-2xl` with generous height `h-16`
*   **Base Styles**: `flex w-full border-0 bg-[#EFEBF5] px-6 py-4 text-clay-foreground text-lg shadow-clayPressed`
*   **States**:
    *   Default: Recessed with `shadow-clayPressed` (inset shadows)
    *   Focus: `focus:bg-white focus:ring-4 focus:ring-clay-accent/20` (transforms to raised white surface)
    *   Placeholder: `placeholder:text-clay-muted`
*   **Accessibility**: `transition-all duration-200` for smooth state changes

### 4. Floating 3D Blobs (Background)
**Never use a flat background.** Always include 3-4 large, animated blobs.
*   **Container**: `<div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">`
*   **Individual Blobs**:
    *   Classes: `absolute h-[60vh] w-[60vh] rounded-full blur-3xl`
    *   Colors: Accent colors with `/10` opacity (e.g., `bg-[#8B5CF6]/10`, `bg-[#EC4899]/10`, `bg-[#0EA5E9]/10`)
    *   Positioning: Negative margins to bleed off edges (`-top-[10%] -left-[10%]`, `-right-[10%] top-[20%]`)
    *   Animation: `clay-blob` or `clay-blob-alt` with staggered `animation-delay-2000` or `animation-delay-4000`
*   **Purpose**: Creates ambient colored lighting that shows through glass-morphic cards

---

## Animation System

**1. Clay Float (`clay-float`)**:
Simulates zero-gravity drift for background blobs. 8 second duration.
```css
@keyframes clay-float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-20px) rotate(2deg); }
}
```

**2. Clay Float Delayed (`clay-float-delayed`)**:
Alternative animation with opposite rotation. 10 second duration.
```css
@keyframes clay-float-delayed {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-15px) rotate(-2deg); }
}
```

**3. Clay Float Slow (`clay-float-slow`)**:
For hero decorative elements that orbit the headline. 12 second duration with more pronounced movement.
```css
@keyframes clay-float-slow {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-30px) rotate(5deg); }
}
```

**4. Clay Breathe (`clay-breathe`)**:
Simulates an object inflating/deflating slightly. 6 second duration. Used on stat orbs.
```css
@keyframes clay-breathe {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.02); }
}
```

**5. Hover Lift**:
Standard interactive elements should lift upward on hover:
*   Cards: `hover:-translate-y-2` (8px) with enhanced shadow
*   Benefits pills: `hover:-translate-y-1` (4px)
*   Testimonials: `hover:-translate-y-2` (8px)
*   Blog posts: `hover:-translate-y-3` (12px) for dramatic effect
*   Buttons: `hover:-translate-y-1` (4px) with shadow enhancement

**6. Active Press**:
Buttons use `active:scale-[0.92]` combined with `active:shadow-clayPressed` to simulate a physical squish when clicked. Duration should be fast (200ms) for immediate feedback.

**7. Scale Transforms**:
*   Stat orbs: `hover:scale-110` (10% growth)
*   How It Works circles: `group-hover:scale-110` with 300ms duration
*   Pricing cards (non-highlighted): `hover:scale-105` (5% subtle growth)
*   Featured card in Bento grid: `hover:scale-[1.02]` (minimal growth due to large size)

**8. Animation Delays**:
Use staggered animations for visual rhythm:
*   `.animation-delay-2000` (2s delay)
*   `.animation-delay-4000` (4s delay)

**9. Reduced Motion**:
Always include `@media (prefers-reduced-motion: reduce)` to disable all animations for accessibility.

---

## Layout Patterns

**1. Masonry / Bento Grid**:
*   Don't use uniform grids. Mix `col-span-1` with `col-span-2` or `row-span-2` cards.
*   Use `hover:scale-[1.02]` on large grid items for a tactile feel.

**2. Split Layouts**:
*   Use 50/50 splits for "Product" or "Benefits" sections.
*   One side text, one side **Abstract 3D Composition** (nested clay shapes, not just an image).

**3. Overlapping Elements**:
*   Allow elements to break their containers (e.g., a "Popular" badge floating *above* a pricing card).
*   Use negative margins to pull decorative elements to the edges.

---

## Responsive Strategy

**Mobile-First Approach with Progressive Enhancement**

The Clay design system maintains its playful, tactile personality across all screen sizes while adapting layouts and sizing for optimal mobile experience.

**Typography Scaling**:
*   Hero headlines: `text-5xl → sm:text-6xl → md:text-7xl → lg:text-8xl`
*   Section titles: `text-3xl → sm:text-4xl → md:text-5xl`
*   Body text: `text-base → sm:text-lg → md:text-xl` where appropriate
*   Always maintain `leading-relaxed` and proper line length constraints

**Layout Transformations**:
*   **Navigation**: Compact on mobile (`h-16 rounded-[32px] px-4`) → Larger on desktop (`sm:h-20 sm:rounded-[40px] sm:px-8`). Hide non-essential nav items on mobile.
*   **Hero**: Stack CTAs vertically (`flex-col gap-6`) → Horizontal on desktop (`sm:flex-row`)
*   **Stats**: 2-column grid on mobile (`grid-cols-2 gap-6`) → 4 columns on desktop (`md:grid-cols-4 gap-8`)
*   **Features**: Single column → Bento layout with spans on desktop (`md:grid-cols-2 lg:grid-cols-3` with hero card `md:col-span-2 md:row-span-2`)
*   **Benefits/Product Detail**: Stack vertically on mobile → Side-by-side split on desktop (`lg:grid-cols-2`)
*   **Pricing**: Stack cards on mobile → 3 columns on desktop (`md:grid-cols-3`). Scale effect for highlighted card only applies on desktop (`md:scale-110`)

**Component Adjustments**:
*   **Cards**: Reduce padding on mobile (`p-6 sm:p-8`)
*   **Border Radii**: Maintain generous radii even on mobile (never less than `rounded-[20px]`)
*   **Buttons**: Full width on mobile (`w-full sm:w-auto`) for primary CTAs
*   **Decorative Elements**: Hide some floating shapes on mobile (`hidden lg:block`)
*   **Shadows**: Keep full shadow stacks—they're essential to the aesthetic

**Touch Targets**:
*   All interactive elements meet 44px minimum tap target (buttons are `h-14+`)
*   Increase spacing in mobile navigation for easier tapping
*   Ensure accordion FAQ items have adequate vertical spacing

**Performance**:
*   Animations still run on mobile but respect `prefers-reduced-motion`
*   Blur effects (`backdrop-blur-xl`) remain—they're critical to the glass-clay aesthetic
*   Background blobs scale with viewport units (`vh`) so they adapt naturally

**What NOT to Change on Mobile**:
*   Don't flatten the design—keep the shadows and depth
*   Don't reduce border radii to generic values
*   Don't remove the candy-store colors or make them muted
*   Don't disable all animations (only simplify if performance issues arise)

---

## Dos and Don'ts

*   **DO** use pronounced "Squish" animations on click (`active:scale-[0.92]` combined with `shadow-clayPressed`).
*   **DO** use varying border radii within components (e.g., `rounded-[48px]` for outer container, `rounded-[32px]` for card, `rounded-[24px]` for inner image).
*   **DO** use "Glass-Clay" hybrid (semi-transparent white `bg-white/60` to `/80` + `backdrop-blur-xl`) for cards to reveal background blobs.
*   **DO** use multi-layer shadow stacks (4 shadows minimum) to achieve high-fidelity depth.
*   **DO** apply Nunito font family explicitly to all headings, numbers, and labels via inline styles.
*   **DO** use vibrant gradient backgrounds for icon containers with varied colors (blue, purple, pink, green, cyan, amber).
*   **DON'T** use gray text lighter than `#635F69`. This is the minimum for accessibility against light backgrounds.
*   **DON'T** use sharp corners anywhere. Minimum radius is `rounded-[20px]`, never `rounded-md` or `rounded-lg`.
*   **DON'T** use flat colors for backgrounds. Always include animated blobs or subtle gradients.
*   **DON'T** use gradient text for font sizes smaller than `text-5xl` (readability risk).
*   **DON'T** make buttons too small. Minimum height is `h-11` (44px) for accessibility.
*   **DON'T** skip the hover lift effect on interactive elements—it's core to the tactile feel.

---

## Implementation Checklist
- [ ] **Background**: Canvas `#F4F1FA` + Animated Blobs.
- [ ] **Shadows**: 4-layer box-shadows defined in CSS.
- [ ] **Typography**: Nunito Black (Headings) + DM Sans (Body).
- [ ] **Buttons**: Gradient, rounded-2xl, click-squish.
- [ ] **Cards**: White/60%, backdrop-blur, rounded-3xl.
- [ ] **Text**: High contrast charcoal/slate, no light grays.
</design-system>
`

---

## FILE: frontend/src/app/globals.css

`css
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));

@theme {
  /* ── Primary Color Scale (Vivid Violet SaaS Theme) ── */
  --color-primary: #7C3AED;
  --color-primary-50: #F5F3FF;
  --color-primary-100: #EDE9FE;
  --color-primary-200: #DDD6FE;
  --color-primary-300: #C4B5FD;
  --color-primary-400: #A78BFA;
  --color-primary-500: #7C3AED;
  --color-primary-600: #6D28D9;
  --color-primary-700: #5B21B6;
  --color-primary-800: #4C1D95;
  --color-primary-900: #3C0764;

  /* ── High-Contrast Palette ── */
  --color-clay-bg: #F8FAFC;
  --color-clay-foreground: #0F172A;
  --color-clay-muted: #475569;
  --color-clay-accent: #7C3AED;
  --color-clay-accent-alt: #E11D48;
  --color-clay-blue: #0284C7;
  --color-clay-green: #059669;
  --color-clay-amber: #D97706;

  /* ── Crisp Vietnamese Fonts from next/font/google ── */
  --font-sans: var(--font-sans), system-ui, -apple-system, sans-serif;
  --font-heading: var(--font-heading), var(--font-sans), system-ui, sans-serif;
}

@layer base {
  html {
    @apply antialiased scroll-smooth;
  }
  body {
    background-color: #F8FAFC;
    color: #0F172A;
    font-family: var(--font-sans), system-ui, -apple-system, sans-serif;
    @apply text-sm leading-relaxed overflow-x-hidden min-h-screen transition-colors duration-200;
  }
  html.dark body {
    background-color: #090D16;
    color: #F8FAFC;
  }
  h1, h2, h3, h4, h5, h6, .font-heading {
    font-family: var(--font-heading), var(--font-sans), system-ui, sans-serif;
    letter-spacing: -0.02em;
  }
  * { @apply box-border m-0 p-0; }
}

/* ── Universal High-Contrast Dark Mode Theme System ── */
html.dark {
  color-scheme: dark;
}

/* 1. Sleek Card & Container Overrides (Deep Dark Navy #0F172A / #1E293B - Eliminates all muddy ash grey) */
html.dark .bg-white,
html.dark .bg-white\/70,
html.dark .bg-white\/80,
html.dark .bg-white\/90,
html.dark .bg-white\/60,
html.dark .bg-white\/50,
html.dark .bg-slate-50,
html.dark .bg-slate-50\/50,
html.dark .bg-slate-50\/70,
html.dark .bg-slate-50\/80,
html.dark .bg-slate-50\/90,
html.dark .bg-slate-100,
html.dark .bg-slate-100\/70,
html.dark .bg-slate-100\/80,
html.dark .bg-slate-200,
html.dark .bg-slate-200\/70,
html.dark .bg-slate-200\/80 {
  background-color: #0F172A !important;
  color: #F8FAFC !important;
}

/* Sub-cards and nested containers */
html.dark .bg-slate-50\/30,
html.dark .bg-slate-100\/50,
html.dark .bg-blue-50\/30,
html.dark .bg-blue-50\/40,
html.dark .bg-primary-50\/30,
html.dark .bg-primary-50\/40,
html.dark .bg-violet-50\/30,
html.dark .bg-violet-50\/40 {
  background-color: #1E293B !important;
  border-color: #334155 !important;
  color: #F8FAFC !important;
}

/* 2. Callout Boxes & Accent Cards (Sleek Dark Accent Cards) */
/* Violet / Purple / Blue / Sky Callouts (Includes bg-purple-50/40 AI Generator Callout Box) */
html.dark .bg-primary-50,
html.dark .bg-primary-50\/50,
html.dark .bg-primary-50\/70,
html.dark .bg-blue-50,
html.dark .bg-blue-50\/70,
html.dark .bg-blue-50\/80,
html.dark .bg-violet-50,
html.dark .bg-violet-50\/80,
html.dark .bg-purple-50,
html.dark .bg-purple-50\/30,
html.dark .bg-purple-50\/40,
html.dark .bg-purple-50\/50,
html.dark .bg-purple-100,
html.dark .bg-sky-50,
html.dark .bg-indigo-50 {
  background-color: #1E1B4B !important;
  border-color: #4C1D95 !important;
  color: #F8FAFC !important;
}

html.dark [class*="border-purple-"],
html.dark .border-purple-100,
html.dark .border-purple-200,
html.dark .border-purple-300 {
  border-color: #4C1D95 !important;
}

/* Amber / Yellow Warning Callouts (Dark Amber Background #2D1A04 with Bright Gold Text #FDE68A) */
html.dark .bg-amber-50,
html.dark .bg-amber-50\/60,
html.dark .bg-amber-50\/70,
html.dark .bg-amber-50\/80,
html.dark .bg-amber-100,
html.dark .bg-yellow-50 {
  background-color: #2D1A04 !important;
  border-color: #78350F !important;
  color: #FDE68A !important;
}

html.dark .bg-amber-50 *,
html.dark .bg-amber-50\/60 *,
html.dark .bg-amber-100 *,
html.dark .bg-yellow-50 *,
html.dark .text-amber-900,
html.dark .text-amber-800,
html.dark .text-amber-700 {
  color: #FDE68A !important;
}

/* Emerald / Green Preview Callouts */
html.dark .bg-emerald-50,
html.dark .bg-emerald-50\/70,
html.dark .bg-emerald-50\/80,
html.dark .bg-green-50,
html.dark .bg-teal-50 {
  background-color: #062C24 !important;
  border-color: #065F46 !important;
  color: #A7F3D0 !important;
}

html.dark .bg-emerald-50 *,
html.dark .bg-emerald-50\/70 *,
html.dark .bg-green-50 * {
  color: #A7F3D0 !important;
}

/* Rose / Pink Callouts */
html.dark .bg-rose-50,
html.dark .bg-rose-50\/70,
html.dark .bg-pink-50 {
  background-color: #380718 !important;
  border-color: #831843 !important;
  color: #FBCFE8 !important;
}

/* 3. Hover States Override (Fix white flash on hover across all elements) */
html.dark .hover\:bg-slate-50:hover,
html.dark .hover\:bg-slate-100:hover,
html.dark .hover\:bg-slate-200:hover,
html.dark .hover\:bg-white:hover,
html.dark .hover\:bg-primary-50:hover,
html.dark .hover\:bg-violet-50:hover,
html.dark .hover\:bg-blue-50:hover,
html.dark tr:hover {
  background-color: #334155 !important;
  color: #FFFFFF !important;
}

/* 4. Divider Lines & Borders (Fix stark white horizontal lines & table row borders) */
html.dark {
  --tw-divide-color: #334155 !important;
}

html.dark [class*="border-slate-"],
html.dark [class*="border-blue-"],
html.dark [class*="border-gray-"],
html.dark [class*="border-primary-"],
html.dark .border-slate-200,
html.dark .border-slate-100,
html.dark .border-slate-300,
html.dark .border-blue-100,
html.dark .border-primary-200,
html.dark .border-primary-100 {
  border-color: #334155 !important;
}

html.dark [class*="divide-"] > *,
html.dark [class*="divide-y"] > *,
html.dark [class*="divide-x"] > *,
html.dark .divide-slate-100 > *,
html.dark .divide-slate-200 > *,
html.dark .divide-slate-300 > * {
  border-color: #334155 !important;
}

html.dark tr,
html.dark td,
html.dark th {
  border-color: #334155 !important;
}

/* 5. High-Contrast Crisp Typography & Color Boosts */
html.dark .text-slate-900,
html.dark .text-slate-800 {
  color: #FFFFFF !important;
}

html.dark .text-slate-700,
html.dark .text-slate-600 {
  color: #F1F5F9 !important;
}

html.dark .text-slate-500 {
  color: #E2E8F0 !important;
}

html.dark .text-slate-400,
html.dark .text-slate-300 {
  color: #CBD5E1 !important;
}

/* Vivid Primary / Violet / Purple Titles & Accents (Bright Pastel Purple #C4B5FD) */
html.dark .text-primary-700,
html.dark .text-primary-600,
html.dark .text-primary-500,
html.dark .text-violet-700,
html.dark .text-violet-600,
html.dark .text-violet-500,
html.dark .text-purple-700,
html.dark .text-purple-600,
html.dark .text-indigo-600 {
  color: #C4B5FD !important;
}

/* Vivid Text Boost for Dark Mode Contrast (Emerald, Sky) */
html.dark .text-emerald-600,
html.dark .text-emerald-500,
html.dark .text-emerald-700,
html.dark .text-green-600 {
  color: #34D399 !important;
}

html.dark .text-sky-600,
html.dark .text-blue-600 {
  color: #38BDF8 !important;
}

html.dark strong {
  color: #FFFFFF !important;
}

/* Crisp Inline Code Badges */
html.dark code {
  background-color: #1E293B !important;
  color: #38BDF8 !important;
  border: 1px solid #334155 !important;
}

html.dark strong {
  color: #FFFFFF !important;
}

html.dark code {
  background-color: #334155 !important;
  color: #F43F5E !important;
}

/* 5. Inputs, Selects, Textareas, Tables */
html.dark input:not([type="checkbox"]):not([type="radio"]),
html.dark select,
html.dark textarea {
  background-color: #1E293B !important;
  color: #FFFFFF !important;
  border-color: #334155 !important;
}

html.dark input::placeholder,
html.dark textarea::placeholder {
  color: #94A3B8 !important;
}

html.dark table th {
  background-color: #1E293B !important;
  color: #FFFFFF !important;
  border-color: #334155 !important;
}

html.dark table td {
  border-color: #334155 !important;
}

/* Preserve active vibrant primary buttons */
html.dark .bg-primary-500,
html.dark .bg-violet-600,
html.dark .bg-emerald-600,
html.dark .bg-rose-600,
html.dark .bg-amber-500,
html.dark .bg-purple-600,
html.dark .bg-sky-600 {
  color: #FFFFFF !important;
}

/* 5. Inputs, Selects, Textareas, Tables */
html.dark input:not([type="checkbox"]):not([type="radio"]),
html.dark select,
html.dark textarea {
  background-color: #1E293B !important;
  color: #FFFFFF !important;
  border-color: #334155 !important;
}

html.dark input::placeholder,
html.dark textarea::placeholder {
  color: #94A3B8 !important;
}

html.dark table th {
  background-color: #1E293B !important;
  color: #FFFFFF !important;
  border-color: #334155 !important;
}

html.dark table td {
  border-color: #334155 !important;
}

/* Preserve active vibrant primary buttons */
html.dark .bg-primary-500,
html.dark .bg-violet-600,
html.dark .bg-emerald-600,
html.dark .bg-rose-600,
html.dark .bg-amber-500,
html.dark .bg-purple-600,
html.dark .bg-sky-600 {
  color: #FFFFFF !important;
}

/* ── Crisp Premium Shadow & Card Utilities ── */
.shadow-clayCard {
  box-shadow: 
    0 10px 30px -5px rgba(124, 58, 237, 0.08),
    0 4px 12px -2px rgba(15, 23, 42, 0.04);
}

.dark .shadow-clayCard {
  box-shadow: 
    0 10px 30px -5px rgba(0, 0, 0, 0.5),
    0 4px 12px -2px rgba(0, 0, 0, 0.3);
}

.shadow-clayCardHover {
  box-shadow: 
    0 20px 40px -10px rgba(124, 58, 237, 0.15),
    0 8px 16px -4px rgba(15, 23, 42, 0.06);
}

.shadow-clayButton {
  box-shadow: 
    0 10px 20px -3px rgba(124, 58, 237, 0.35),
    0 4px 6px -2px rgba(124, 58, 237, 0.2);
}

.shadow-clayButtonHover {
  box-shadow: 
    0 14px 28px -4px rgba(124, 58, 237, 0.45),
    0 6px 10px -2px rgba(124, 58, 237, 0.25);
}

.shadow-clayPressed {
  background-color: #F1F5F9;
  box-shadow: inset 0 2px 4px 0 rgba(0, 0, 0, 0.06);
}

.dark .shadow-clayPressed {
  background-color: #1E293B;
  box-shadow: inset 0 2px 4px 0 rgba(0, 0, 0, 0.3);
}

.shadow-claySmall {
  box-shadow: 0 2px 8px 0 rgba(15, 23, 42, 0.06);
}

.dark .shadow-claySmall {
  box-shadow: 0 2px 8px 0 rgba(0, 0, 0, 0.4);
}

/* ── Smooth Floating Animation ── */
@keyframes clay-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}

.animate-clay-float {
  animation: clay-float 6s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  .animate-clay-float {
    animation: none !important;
  }
}

/* ── Scrollbar ── */
::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 9999px; }
.dark ::-webkit-scrollbar-thumb { background: #334155; }
::-webkit-scrollbar-thumb:hover { background: #7C3AED; }

`

---

## FILE: frontend\src\components\auth\AuthLeftBanner.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import { ShieldCheck, Sparkles, CheckCircle2, Bot, Star } from 'lucide-react';

const carouselItems = [
  {
    badge: '⚡ AI Assistant 24/7',
    title: 'Tự động phản hồi chuẩn Persona',
    subtext: 'Trợ lý AI học tri thức sản phẩm, tự động tư vấn và chốt đơn trên Zalo & Facebook không nghỉ.',
    metrics: '99.9% Chính xác',
  },
  {
    badge: '🛡️ Thuật toán Anti-ban',
    title: 'Bảo vệ Zalo cá nhân tuyệt đối',
    subtext: 'Tự động điều tiết tần suất gửi tin, phân bổ khung giờ làm việc và chống spam nội dung trùng lặp.',
    metrics: '500+ Doanh nghiệp',
  },
  {
    badge: '💬 Hộp thư Đa kênh',
    title: 'Gom toàn bộ hội thoại về 1 nơi',
    subtext: 'Đồng bộ tin nhắn Zalo cá nhân, Zalo OA, Facebook Fanpage và Instagram DM tức thì.',
    metrics: '1.2M+ Tin nhắn/tháng',
  },
];

export default function AuthLeftBanner() {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % carouselItems.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="hidden lg:flex lg:w-1/2 bg-slate-900 text-white p-8 lg:p-12 flex-col justify-between items-center relative overflow-hidden select-none border-r border-slate-800">
      {/* Subtle Background Glows */}
      <div className="absolute -top-20 -left-20 w-80 h-80 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-20 w-80 h-80 bg-rose-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top Brand Header */}
      <div className="relative z-10 flex items-center justify-between gap-4 w-full">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-violet-500/30 shrink-0">
            <ShieldCheck className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight leading-none text-white">
              ViChat
            </h1>
            <span className="text-[10px] font-bold text-violet-400 tracking-widest uppercase mt-1 block">
              SAAS PLATFORM DOANH NGHIỆP
            </span>
          </div>
        </div>

        <span className="px-3.5 py-1.5 rounded-full bg-slate-800/90 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-2 shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          Hệ thống 24/7
        </span>
      </div>

      {/* Center Hero Section */}
      <div className="relative z-10 my-auto py-6 space-y-6 w-full max-w-lg mx-auto text-center flex flex-col items-center justify-center">
        {/* Top Tag Pill */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-violet-500/15 border border-violet-400/30 text-violet-300 text-xs font-bold mx-auto">
          <Sparkles className="w-4 h-4 text-violet-400" />
          <span>Giải pháp Bán hàng & AI Đa kênh Thế hệ mới</span>
        </div>

        {/* Headline */}
        <h2 className="text-3xl lg:text-4xl font-extrabold text-white leading-tight tracking-tight text-center">
          Tối ưu hội thoại &{' '}
          <span className="bg-gradient-to-r from-violet-400 via-sky-300 to-pink-300 bg-clip-text text-transparent">
            bứt phá doanh số
          </span>
        </h2>

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-medium text-center max-w-md mx-auto">
          Nền tảng quản lý tin nhắn Zalo, Facebook, Instagram tập trung kết hợp Trợ lý AI tư vấn tự động, CRM đồng bộ đơn hàng và bộ công cụ Anti-ban an toàn tuyệt đối.
        </p>

        {/* Showcase Card */}
        <div className="relative pt-2 w-full max-w-md mx-auto text-left">
          <div className="bg-slate-800/90 rounded-2xl p-5 border border-slate-700 shadow-xl space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-700/80 pb-3 gap-2">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-violet-500/20 text-violet-400 border border-violet-500/30 flex items-center justify-center font-bold shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-white">
                    {carouselItems[activeSlide].title}
                  </div>
                  <div className="text-[10px] text-emerald-400 font-bold flex items-center gap-1 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {carouselItems[activeSlide].metrics}
                  </div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-bold text-[10px] shrink-0">
                {carouselItems[activeSlide].badge}
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed font-medium">
              {carouselItems[activeSlide].subtext}
            </p>
          </div>

          {/* Stat Cards Row */}
          <div className="grid grid-cols-3 gap-3 mt-3">
            <div className="bg-slate-800/80 rounded-xl p-3 text-center border border-slate-700">
              <div className="text-base font-extrabold text-violet-400">500+</div>
              <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">DOANH NGHIỆP</div>
            </div>
            <div className="bg-slate-800/80 rounded-xl p-3 text-center border border-slate-700">
              <div className="text-base font-extrabold text-emerald-400">1.2M+</div>
              <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">TIN NHẮN / THÁNG</div>
            </div>
            <div className="bg-slate-800/80 rounded-xl p-3 text-center border border-slate-700">
              <div className="text-base font-extrabold text-amber-400">99.9%</div>
              <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">CHÍNH XÁC AI</div>
            </div>
          </div>
        </div>

        {/* Carousel Indicators */}
        <div className="flex items-center justify-center gap-2 pt-1">
          {carouselItems.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setActiveSlide(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                activeSlide === idx ? 'w-7 bg-violet-500' : 'w-2 bg-slate-700 hover:bg-slate-500'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Footer Rating */}
      <div className="relative z-10 flex items-center justify-between pt-4 border-t border-slate-800 text-xs text-slate-400 font-semibold w-full">
        <div className="flex items-center gap-2">
          <div className="flex text-amber-400">
            <Star className="w-3.5 h-3.5 fill-amber-400" />
            <Star className="w-3.5 h-3.5 fill-amber-400" />
            <Star className="w-3.5 h-3.5 fill-amber-400" />
            <Star className="w-3.5 h-3.5 fill-amber-400" />
            <Star className="w-3.5 h-3.5 fill-amber-400" />
          </div>
          <span className="text-[11px]">4.9/5 Đánh giá hài lòng</span>
        </div>

        <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-[11px]">
          <ShieldCheck className="w-4 h-4" /> SaaS Việt Nam
        </div>
      </div>
    </div>
  );
}

`

---

## FILE: frontend\src\components\common\ConfirmModal.tsx

`typescript
'use client';

import React from 'react';
import { AlertTriangle, Info, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmModal({
  isOpen,
  title,
  description,
  confirmText = 'Xác nhận',
  cancelText = 'Hủy bỏ',
  variant = 'danger',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!isOpen) return null;

  const variantStyles = {
    danger: {
      bgIcon: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
      btn: 'bg-red-600 hover:bg-red-700 text-white shadow-md shadow-red-600/20',
      Icon: AlertTriangle,
    },
    warning: {
      bgIcon: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
      btn: 'bg-amber-600 hover:bg-amber-700 text-white shadow-md shadow-amber-600/20',
      Icon: AlertTriangle,
    },
    primary: {
      bgIcon: 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400',
      btn: 'bg-primary-600 hover:bg-primary-700 text-white shadow-md shadow-primary-600/20',
      Icon: Info,
    },
  }[variant];

  const IconComponent = variantStyles.Icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 overflow-hidden animate-in zoom-in-95 duration-150 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-start gap-4">
          <div className={`p-3 rounded-2xl shrink-0 ${variantStyles.bgIcon}`}>
            <IconComponent className="w-6 h-6" />
          </div>

          <div className="flex-1 space-y-1.5 pt-0.5">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${variantStyles.btn}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

`

---

## FILE: frontend\src\components\layout\Sidebar.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Inbox,
  Kanban,
  BarChart3,
  Users,
  ClipboardList,
  Link2,
  Zap,
  Package,
  ScanLine,
  Globe,
  Droplets,
  Building2,
  PlayCircle,
  BookOpen,
  Tag,
  UserCog,
  CreditCard,
  Bot,
  Send,
  ShoppingCart,
  Settings,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { FrontendInboxService } from '@/services/inbox.service';

interface MenuItem {
  icon: React.ElementType;
  label: string;
  href: string;
  badge?: number;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

const initialMenuGroups: MenuGroup[] = [
  {
    title: 'CHÍNH',
    items: [
      { icon: LayoutDashboard, label: 'Tổng quan', href: '/dashboard' },
      { icon: Inbox, label: 'Hộp thư', href: '/dashboard/inbox' },
      { icon: Kanban, label: 'Pipeline KH', href: '/dashboard/pipeline' },
      { icon: BarChart3, label: 'Báo cáo', href: '/dashboard/reports' },
    ],
  },
  {
    title: 'QUẢN LÝ',
    items: [
      { icon: Users, label: 'Khách hàng', href: '/dashboard/customers' },
      { icon: ClipboardList, label: 'Giao việc', href: '/dashboard/tasks' },
      { icon: Link2, label: 'Tài khoản kênh', href: '/dashboard/settings/channels' },
    ],
  },
  {
    title: 'CÔNG CỤ',
    items: [
      { icon: Zap, label: 'Trả lời nhanh', href: '/dashboard/quick-replies' },
      { icon: Package, label: 'Sản phẩm', href: '/dashboard/products' },
      { icon: ScanLine, label: 'Scan tài liệu', href: '/dashboard/scan' },
      { icon: Globe, label: 'Đăng Facebook', href: '/dashboard/content-studio' },
      { icon: Droplets, label: 'Watermark', href: '/dashboard/watermark' },
      { icon: Building2, label: 'Google Business', href: '/dashboard/google-business' },
      { icon: PlayCircle, label: 'Đăng YouTube', href: '/dashboard/youtube' },
    ],
  },
  {
    title: 'HƯỚNG DẪN',
    items: [
      { icon: BookOpen, label: 'Hướng dẫn sử dụng', href: '/dashboard/guides' },
      { icon: Tag, label: 'Nhãn', href: '/dashboard/tags' },
    ],
  },
  {
    title: 'QUẢN TRỊ',
    items: [
      { icon: UserCog, label: 'Nhân viên', href: '/dashboard/settings/staff' },
      { icon: CreditCard, label: 'Gói của tôi', href: '/dashboard/settings/payment' },
      { icon: Bot, label: 'Trợ lý AI', href: '/dashboard/settings/ai' },
      { icon: Send, label: 'Gửi tin & Tự động', href: '/dashboard/broadcast' },
      { icon: ShoppingCart, label: 'Hệ thống đơn hàng', href: '/dashboard/settings/orders' },
      { icon: Settings, label: 'Cấu hình Facebook', href: '/dashboard/settings/facebook' },
      { icon: ShieldAlert, label: 'Chống khóa TK', href: '/dashboard/settings/anti-ban' },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState<number>(0);

  // Tính số lượng tin nhắn chưa đọc thực tế từ API
  useEffect(() => {
    async function fetchUnreadCount() {
      try {
        const conversations = await FrontendInboxService.getConversations('all', 'all');
        const total = conversations.reduce((acc, conv) => acc + (conv.unreadCount || 0), 0);
        setUnreadCount(total);
      } catch (err) {
        // Suppress error
      }
    }

    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 4000);
    return () => clearInterval(interval);
  }, []);

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  return (
    <aside className="w-[270px] h-screen bg-[#0F172A] border-r border-slate-800 flex flex-col shrink-0 relative z-50 select-none shadow-xl transition-colors duration-200">
      {/* Header Logo section - Fixed h-16 matching Topbar exactly */}
      <Link href="/dashboard" className="h-16 flex items-center gap-3.5 px-5 border-b border-slate-800 shrink-0 no-underline group bg-[#090D16]/40">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-violet-500/30 shrink-0">
          <ShieldCheck className="w-5 h-5 stroke-[2.5]" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-base font-extrabold text-white tracking-tight truncate leading-tight">
            ViChat
          </span>
          <span className="text-[11px] font-bold text-violet-400 mt-0.5 tracking-wide uppercase">
            Platform Đa Kênh AI
          </span>
        </div>
      </Link>

      {/* Navigation — scrollable */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-3 space-y-3">
        {initialMenuGroups.map((group, groupIdx) => (
          <div key={groupIdx} className="space-y-0.5">
            {group.title && (
              <div className="px-3 pt-2.5 pb-1 text-[10px] font-extrabold text-slate-400 tracking-wider uppercase">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              const isInbox = item.href === '/dashboard/inbox';
              const badgeCount = isInbox ? unreadCount : item.badge;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`
                    flex items-center gap-3 px-3.5 py-2.5 rounded-xl
                    text-xs font-bold transition-all duration-150 no-underline cursor-pointer mb-0.5 group
                    ${active
                      ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-600/30 font-extrabold'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white font-semibold'
                    }
                  `}
                >
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                      active ? 'text-white' : 'text-slate-400 group-hover:text-violet-400'
                    }`}
                    strokeWidth={active ? 2.5 : 2}
                  />
                  <span className="flex-1 truncate leading-snug">{item.label}</span>
                  {badgeCount !== undefined && badgeCount > 0 && (
                    <span
                      className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-black flex items-center justify-center ${
                        active
                          ? 'bg-white text-violet-700 shadow-xs'
                          : 'bg-rose-500 text-white shadow-xs animate-pulse'
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}

`

---

## FILE: frontend\src\components\layout\Topbar.tsx

`typescript
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell, Settings, RefreshCw, ChevronDown, ChevronUp,
  Shield, LogOut,
} from 'lucide-react';
import { AuthService } from '@/services/auth.service';
import ThemeToggle from '@/components/theme/ThemeToggle';

interface TopbarProps {
  title: string;
}

interface UserProfile {
  displayName?: string;
  role?: string;
  email?: string;
  tenantName?: string;
}

export default function Topbar({ title }: TopbarProps) {
  const router = useRouter();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [user, setUser] = useState<UserProfile>({
    displayName: 'Chủ shop PRO',
    role: 'ORGADMIN',
  });

  const menuRef = useRef<HTMLDivElement>(null);

  // Load real logged-in user profile from localStorage
  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        setUser({
          displayName: parsed.displayName || parsed.name || 'Chủ shop PRO',
          role: (parsed.role || 'ORGADMIN').toUpperCase(),
          email: parsed.email,
          tenantName: parsed.tenantName,
        });
      }
    } catch (e) {
      console.error('Failed to parse user profile', e);
    }
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    AuthService.logout();
  };

  const initialLetter = (user.displayName || 'C').charAt(0).toUpperCase();

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between px-6 shrink-0 relative z-40 select-none transition-colors duration-200">
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2.5">
        {/* Dark/Light Theme Toggle */}
        <ThemeToggle />

        {/* Quick action buttons */}
        <button
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-violet-600 dark:hover:text-violet-400 transition-all cursor-pointer"
          title="Thông báo"
        >
          <Bell className="w-4 h-4" />
        </button>

        <button
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-violet-600 dark:hover:text-violet-400 transition-all cursor-pointer"
          title="Cài đặt"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          onClick={() => window.location.reload()}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-violet-600 dark:hover:text-violet-400 transition-all cursor-pointer"
          title="Làm mới"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

        {/* User profile Pill & Dropdown */}
        <div className="relative ml-2" ref={menuRef}>
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className={`flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full border transition-all cursor-pointer ${
              userMenuOpen
                ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/40 shadow-xs'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white text-xs font-black shadow-xs shrink-0">
              {initialLetter}
            </div>
            <div className="flex flex-col text-left leading-tight min-w-0 max-w-[130px]">
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 truncate">
                {user.displayName}
              </span>
              <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                {user.role}
              </span>
            </div>
            {userMenuOpen ? (
              <ChevronUp className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}
          </button>

          {/* User Profile Popup Menu */}
          {userMenuOpen && (
            <div className="absolute right-0 top-12 w-[240px] bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-3 z-50 animate-in fade-in zoom-in-95 duration-100">
              {/* Header profile card in popup */}
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 mb-2 border border-slate-100 dark:border-slate-700">
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white text-sm font-black shadow-xs shrink-0">
                  {initialLetter}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                    {user.displayName}
                  </span>
                  <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    {user.role}
                  </span>
                </div>
              </div>

              {/* Options */}
              <div className="space-y-0.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => {
                    setUserMenuOpen(false);
                    router.push('/dashboard/settings/staff');
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  <span>Đổi mật khẩu</span>
                </button>

                <button
                  onClick={() => {
                    setUserMenuOpen(false);
                    router.push('/dashboard/broadcast');
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <Bell className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  <span>Cài đặt thông báo</span>
                </button>

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

`

---

## FILE: frontend\src\components\providers\ToastProvider.tsx

`typescript
'use client';

import { Toaster } from 'react-hot-toast';

export function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      reverseOrder={false}
      toastOptions={{
        duration: 3500,
        style: {
          background: '#1e293b',
          color: '#fff',
          borderRadius: '12px',
          padding: '12px 16px',
          fontSize: '13px',
          fontWeight: 500,
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
        },
        success: {
          iconTheme: {
            primary: '#10b981',
            secondary: '#fff',
          },
        },
        error: {
          iconTheme: {
            primary: '#ef4444',
            secondary: '#fff',
          },
        },
      }}
    />
  );
}

`

---

## FILE: frontend\src\components\theme\ThemeProvider.tsx

`typescript
'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Read saved theme from localStorage or system preference
    const savedTheme = localStorage.getItem('vichat_theme') as Theme | null;
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    const initialTheme: Theme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    setThemeState(initialTheme);
    
    if (initialTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    setMounted(true);
  }, []);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem('vichat_theme', newTheme);
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const toggleTheme = () => {
    const nextTheme: Theme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    // Fallback if rendered outside ThemeProvider
    return {
      theme: 'light' as Theme,
      toggleTheme: () => {},
      setTheme: () => {},
    };
  }
  return context;
}

`

---

## FILE: frontend\src\components\theme\ThemeToggle.tsx

`typescript
'use client';

import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from './ThemeProvider';

export default function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      type="button"
      aria-label="Chuyển đổi giao diện sáng/tối"
      title={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
      className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-all cursor-pointer shadow-xs ${
        theme === 'dark'
          ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700'
          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-violet-600'
      } ${className}`}
    >
      {theme === 'dark' ? (
        <Sun className="w-4 h-4 text-amber-400" />
      ) : (
        <Moon className="w-4 h-4 text-slate-600" />
      )}
    </button>
  );
}

`

---

## FILE: frontend\src\components\ui\ClayBlobBackground.tsx

`typescript
'use client';

import React from 'react';

export default function ClayBlobBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10 select-none opacity-40">
      {/* Top Left Subtle Violet Gradient Glow */}
      <div className="absolute -top-[20%] -left-[10%] w-[60vh] h-[60vh] rounded-full bg-gradient-to-tr from-purple-500/10 to-violet-500/15 blur-3xl" />
      
      {/* Top Right Subtle Rose Glow */}
      <div className="absolute top-[5%] -right-[15%] w-[55vh] h-[55vh] rounded-full bg-gradient-to-br from-pink-500/10 to-rose-400/10 blur-3xl" />
      
      {/* Bottom Left Subtle Sky Glow */}
      <div className="absolute -bottom-[15%] left-[20%] w-[60vh] h-[60vh] rounded-full bg-gradient-to-tr from-sky-400/10 to-indigo-400/10 blur-3xl" />
    </div>
  );
}

`

---

## FILE: frontend\src\app\layout.tsx

`typescript
import type { Metadata } from "next";
import { Be_Vietnam_Pro, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ToastProvider } from "@/components/providers/ToastProvider";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  subsets: ["vietnamese", "latin"],
  variable: "--font-sans",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["vietnamese", "latin"],
  variable: "--font-heading",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ViChat — Unified Inbox & AI Sales Assistant",
  description: "Nền tảng SaaS hợp nhất đa kênh chat tích hợp AI tư vấn tự động cho doanh nghiệp Việt Nam",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} ${plusJakartaSans.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var t = localStorage.getItem('vichat_theme');
                var s = window.matchMedia('(prefers-color-scheme: dark)').matches;
                if (t === 'dark' || (!t && s)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className={`${beVietnamPro.className} bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200`}>
        <ThemeProvider>
          {children}
          <ToastProvider />
        </ThemeProvider>
      </body>
    </html>
  );
}

`

---

## FILE: frontend\src\app\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AuthService } from '@/services/auth.service';
import ClayBlobBackground from '@/components/ui/ClayBlobBackground';
import ThemeToggle from '@/components/theme/ThemeToggle';
import {
  ShieldCheck, ArrowRight, MessageSquare, Bot, ShieldAlert, BarChart3,
  CheckCircle2, Star, Sparkles, Zap, Users, Check,
  ChevronDown, ChevronUp, ArrowUpRight, HelpCircle, LayoutDashboard,
} from 'lucide-react';

const faqList = [
  {
    q: 'ViChat có bảo vệ tài khoản Zalo khỏi bị khóa không (Anti-ban)?',
    a: 'Có! ViChat tích hợp sẵn bộ thuật toán Anti-ban độc quyền: tự động điều tiết tần suất gửi tin, phân bổ giờ làm việc, giới hạn dồn tin (burst guard) và cảnh báo sớm trên Inbox giúp tài khoản Zalo của bạn luôn an toàn.',
  },
  {
    q: 'Tôi có cần biết lập trình để cài đặt Trợ lý AI không?',
    a: 'Hoàn toàn không! Bạn chỉ cần gõ yêu cầu hoặc tài liệu sản phẩm vào trình chỉnh sửa Persona, AI của ViChat (hỗ trợ Claude, OpenAI & Gemini) sẽ tự động học và trả lời khách hàng chuẩn giọng văn shop của bạn.',
  },
  {
    q: 'ViChat có đẩy đơn trực tiếp về CRM hoặc Google Sheet của tôi được không?',
    a: 'Rất dễ dàng! Bạn chỉ cần khai báo URL của website/CRM (POST JSON) hoặc chọn kết nối Google Sheet không cần lập trình. Mỗi khi tạo đơn từ chat, hệ thống tự động đẩy đơn về endpoint của bạn.',
  },
  {
    q: 'Thời gian dùng thử miễn phí kéo dài bao lâu?',
    a: 'Bạn được trải nghiệm đầy đủ 100% tính năng của gói PRO hoàn toàn miễn phí trong 30 ngày đầu tiên mà không cần nhập thông tin thẻ tín dụng.',
  },
];

export default function PublicLandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    setIsLoggedIn(AuthService.isAuthenticated());
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased selection:bg-violet-600 selection:text-white relative overflow-hidden transition-colors duration-200">
      <ClayBlobBackground />

      {/* ================= HEADER NAVBAR ================= */}
      <header className="sticky top-4 z-50 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-sm px-6 h-20 flex items-center justify-between transition-all">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3.5 no-underline group">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-violet-500/25 group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-none">
                ViChat
              </div>
              <div className="text-[10px] font-bold text-violet-600 dark:text-violet-400 tracking-widest uppercase mt-1">
                PLATFORM BÁN HÀNG & AI ĐA KÊNH
              </div>
            </div>
          </Link>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-bold text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors no-underline">
              Ứng dụng
            </a>
            <a href="#ai-solution" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors no-underline">
              Giải pháp AI
            </a>
            <a href="#antiban" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors no-underline">
              Anti-ban
            </a>
            <a href="#pricing" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors no-underline">
              Bảng giá
            </a>
            <a href="#faq" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors no-underline">
              Hỏi đáp FAQ
            </a>
            <Link href="/policy" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors no-underline">
              Quyền riêng tư
            </Link>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-3">
            <ThemeToggle />

            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-extrabold transition-all no-underline shadow-md shadow-violet-600/25 flex items-center gap-2 cursor-pointer"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Vào trang quản trị</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors no-underline"
                >
                  Đăng nhập
                </Link>

                <Link
                  href="/register"
                  className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-extrabold transition-all no-underline shadow-md shadow-violet-600/25 flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Dùng thử miễn phí</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ================= HERO SECTION ================= */}
      <section className="relative pt-16 pb-24 md:pt-24 md:pb-32">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-7 relative z-10">
          {/* Badge Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-violet-50 dark:bg-violet-950/50 border border-violet-200/80 dark:border-violet-800 text-violet-700 dark:text-violet-300 text-xs font-bold shadow-xs">
            <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <span>Nền tảng Tự động hóa Bán hàng & Trợ lý AI Đa kênh Thế hệ mới</span>
          </div>

          {/* Title */}
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-[1.15]">
            Quản lý tin nhắn tập trung &{' '}
            <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-rose-600 dark:from-violet-400 dark:via-indigo-300 dark:to-rose-400 bg-clip-text text-transparent">
              bứt phá doanh số với AI
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 font-medium leading-relaxed max-w-3xl mx-auto">
            ViChat tự động hóa 100% quy trình tư vấn Zalo, Facebook Fanpage & Instagram DM. Tự động trả lời comment, chốt đơn tức thì và tích hợp bộ công cụ Anti-ban bảo vệ tài khoản cá nhân.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-3">
            <Link
              href={isLoggedIn ? '/dashboard' : '/register'}
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-sm transition-all no-underline shadow-lg shadow-violet-600/30 flex items-center justify-center gap-2.5 cursor-pointer"
            >
              {isLoggedIn ? (
                <>
                  <LayoutDashboard className="w-5 h-5" />
                  <span>Vào trang quản trị ngay</span>
                </>
              ) : (
                <span>Bắt đầu dùng thử miễn phí 30 ngày</span>
              )}
              <ArrowRight className="w-4 h-4" />
            </Link>

            <a
              href="#ai-solution"
              className="w-full sm:w-auto px-7 py-4 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-sm border border-slate-200 dark:border-slate-800 transition-all no-underline shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Xem Demo Giải Pháp</span>
              <ArrowUpRight className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            </a>
          </div>

          {/* Stat Orbs Banner */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-10 max-w-4xl mx-auto">
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 text-center border border-slate-200/90 dark:border-slate-800 shadow-sm hover:border-violet-300 dark:hover:border-violet-600 transition-all">
              <div className="w-11 h-11 rounded-xl bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400 flex items-center justify-center mx-auto mb-2.5">
                <Users className="w-5 h-5" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">500+</div>
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">Doanh nghiệp tin dùng</div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 text-center border border-slate-200/90 dark:border-slate-800 shadow-sm hover:border-violet-300 dark:hover:border-violet-600 transition-all">
              <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-2.5">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">1.2M+</div>
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">Tin nhắn xử lý / tháng</div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 text-center border border-slate-200/90 dark:border-slate-800 shadow-sm hover:border-violet-300 dark:hover:border-violet-600 transition-all">
              <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center mx-auto mb-2.5">
                <Bot className="w-5 h-5" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">99.9%</div>
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">AI Trả lời chính xác</div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 text-center border border-slate-200/90 dark:border-slate-800 shadow-sm hover:border-violet-300 dark:hover:border-violet-600 transition-all">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-2.5">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">100%</div>
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">An toàn Anti-ban Zalo</div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FEATURES / BENTO GRID ================= */}
      <section id="features" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 text-xs font-bold">
            <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>TÍNH NĂNG NỔI BẬT</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            Hệ sinh thái tự động hóa bán hàng toàn diện
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 font-medium max-w-2xl mx-auto">
            Tất cả công cụ bạn cần để quản lý hàng nghìn cuộc hội thoại, tối ưu nhân sự và tăng gấp 3 lần tỷ lệ chốt đơn.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Hộp thư Đa kênh */}
          <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-8 sm:p-10 border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-violet-300 dark:hover:border-violet-600 transition-all flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800 flex items-center justify-center font-bold">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                Hộp thư Đa kênh Tập trung Zalo & Meta
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                Đồng bộ 100% tin nhắn từ Zalo Cá Nhân, Zalo OA, Facebook Fanpage & Instagram DM về một giao diện duy nhất. Phân công sale tự động, gắn tag phân loại và không bao giờ bỏ sót tin nhắn khách hàng.
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/80 rounded-2xl p-4 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-bold">
                <span className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  Hộp thư trực tuyến
                </span>
                <span>Zalo Cá nhân · Đã chốt 2 đơn</span>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-slate-200/80 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between shadow-xs">
                <span>"Shop ơi tư vấn cho mình gói dịch vụ ViChat Pro với!"</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[10px]">Vừa xong</span>
              </div>
            </div>
          </div>

          {/* Card 2: AI Assistant */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-violet-300 dark:hover:border-violet-600 transition-all flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400 border border-violet-200 dark:border-violet-800 flex items-center justify-center font-bold">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                Trợ lý AI Persona 24/7
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                AI tự học tài liệu sản phẩm, hiểu sâu tâm lý khách hàng và phản hồi chính xác giọng văn shop. Tư vấn & tự động chốt đơn kể cả khi bạn đang ngủ.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 text-center">
              <span className="text-xs font-bold text-violet-700 dark:text-violet-300">Tích hợp sẵn Claude 3.5 & OpenAI GPT-4o</span>
            </div>
          </div>

          {/* Card 3: Anti-ban Protection */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-violet-300 dark:hover:border-violet-600 transition-all flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center font-bold">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                Thuật toán Anti-ban Khóa Zalo
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                Hệ thống điều tiết tần suất gửi tin, phân bổ thời gian nghỉ ngơi sinh học và biến đổi nội dung tin nhắn tránh bị hệ thống quét spam.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" /> Bảo vệ 100% tài khoản Zalo bán hàng
            </div>
          </div>

          {/* Card 4: Tự động hóa CRM & Sheet */}
          <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-8 sm:p-10 border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-violet-300 dark:hover:border-violet-600 transition-all flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 flex items-center justify-center font-bold">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                Đồng bộ CRM & Tự động Đẩy đơn Google Sheets
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                Tự động trích xuất tên khách hàng, số điện thoại, địa chỉ và giá trị đơn hàng ngay trong đoạn chat. Đẩy dữ liệu về Google Sheets hoặc webhook CRM của doanh nghiệp trong 0.5 giây.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="bg-slate-50 dark:bg-slate-800/80 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-center">
                <div className="text-base font-extrabold text-violet-700 dark:text-violet-400">Webhook POST</div>
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">Kết nối API CRM linh hoạt</div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/80 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-center">
                <div className="text-base font-extrabold text-emerald-700 dark:text-emerald-400">Google Sheets</div>
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">Đẩy đơn không lập trình</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PRICING SECTION ================= */}
      <section id="pricing" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 text-xs font-bold">
            <Star className="w-4 h-4 text-amber-500" />
            <span>BẢNG GIÁ MINH BẠCH</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            Chọn gói dịch vụ phù hợp với quy mô shop
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 font-medium max-w-2xl mx-auto">
            Không chi phí ẩn, dùng thử đầy đủ tính năng trong 30 ngày hoàn toàn miễn phí.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7 items-stretch">
          {/* Plan 1: Miễn phí */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">Gói Miễn Phí</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">Dành cho shop cá nhân trải nghiệm</p>
              </div>

              <div className="text-3xl font-black text-slate-900 dark:text-slate-100">
                0 VNĐ <span className="text-xs font-normal text-slate-500 dark:text-slate-400">/ tháng</span>
              </div>

              <ul className="space-y-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> 1 Tài khoản Zalo / Facebook
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Hộp thư hội thoại đa kênh
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> 100 tin nhắn AI tư vấn / tháng
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Thuật toán Anti-ban cơ bản
                </li>
              </ul>
            </div>

            <Link
              href="/register"
              className="w-full py-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 font-bold text-xs text-center transition-all no-underline border border-slate-200 dark:border-slate-700"
            >
              ĐĂNG KÝ MIỄN PHÍ
            </Link>
          </div>

          {/* Plan 2: PRO */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border-2 border-violet-600 dark:border-violet-500 shadow-xl flex flex-col justify-between space-y-8 relative scale-105 z-10">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-violet-600 text-white text-[10px] font-black uppercase tracking-wider shadow-sm">
              🔥 ĐƯỢC CHỌN NHIỀU NHẤT
            </div>

            <div className="space-y-5 pt-1">
              <div>
                <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">Gói PRO Doanh Nghiệp</h3>
                <p className="text-xs text-violet-600 dark:text-violet-400 font-bold mt-1">Dành cho shop bán hàng tăng trưởng nhanh</p>
              </div>

              <div className="text-4xl font-black text-violet-700 dark:text-violet-400">
                499.000 VNĐ <span className="text-xs font-normal text-slate-500 dark:text-slate-400">/ tháng</span>
              </div>

              <ul className="space-y-3 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> 5 Tài khoản Zalo & Facebook Fanpage
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Không giới hạn hội thoại khách hàng
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> 5.000 tin nhắn Trợ lý AI Persona / tháng
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Thuật toán Anti-ban cao cấp 24/7
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Đẩy đơn tự động Google Sheets & CRM Webhook
                </li>
              </ul>
            </div>

            <Link
              href="/register"
              className="w-full py-3.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-xs text-center transition-all no-underline shadow-md shadow-violet-600/25"
            >
              DÙNG THỬ PRO 30 NGÀY MIỄN PHÍ
            </Link>
          </div>

          {/* Plan 3: Enterprise */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">Gói Enterprise</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">Dành cho chuỗi cửa hàng & Doanh nghiệp lớn</p>
              </div>

              <div className="text-3xl font-black text-slate-900 dark:text-slate-100">
                Liên hệ <span className="text-xs font-normal text-slate-500 dark:text-slate-400">/ tùy chỉnh</span>
              </div>

              <ul className="space-y-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Không giới hạn kết nối kênh
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> AI Custom Model học dữ liệu riêng
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Hỗ trợ kỹ thuật 1:1 tận nơi
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Cam kết SLA 99.9% uptime
                </li>
              </ul>
            </div>

            <Link
              href="/register"
              className="w-full py-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 font-bold text-xs text-center transition-all no-underline border border-slate-200 dark:border-slate-700"
            >
              LIÊN HỆ TƯ VẤN
            </Link>
          </div>
        </div>
      </section>

      {/* ================= FAQ ACCORDION ================= */}
      <section id="faq" className="py-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-400 text-xs font-bold">
            <HelpCircle className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>CÂU HỎI THƯỜNG GẶP</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            Giải đáp thắc mắc về ViChat
          </h2>
        </div>

        <div className="space-y-3">
          {faqList.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                onClick={() => setOpenFaq(isOpen ? null : idx)}
                className={`transition-all rounded-2xl cursor-pointer p-5 border ${
                  isOpen
                    ? 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 shadow-md'
                    : 'bg-white/80 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                    {faq.q}
                  </h3>
                  <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </div>

                {isOpen && (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium leading-relaxed pt-3 border-t border-slate-100 dark:border-slate-800 mt-3">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ================= FOOTER CTA ================= */}
      <footer className="py-16 border-t border-slate-200 dark:border-slate-800 text-center space-y-8 bg-white dark:bg-slate-900">
        <div className="max-w-4xl mx-auto px-4 space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-violet-500/25 mx-auto">
            <ShieldCheck className="w-7 h-7 stroke-[2.5]" />
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
            Sẵn sàng bứt phá doanh số cùng ViChat?
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 font-medium max-w-xl mx-auto">
            Đăng ký dùng thử 30 ngày hoàn toàn miễn phí. Khởi tạo tài khoản chỉ trong 30 giây.
          </p>

          <Link
            href="/register"
            className="inline-flex items-center gap-2.5 px-8 py-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-sm transition-all no-underline shadow-lg shadow-violet-600/30"
          >
            <span>BẮT ĐẦU DÙNG THỬ NGAY</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 font-bold pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-4 flex-wrap">
          <span>© 2026 ViChat SaaS Platform. All rights reserved.</span>
          <span>•</span>
          <Link href="/policy" className="text-violet-600 dark:hover:text-violet-400 hover:underline">
            Chính sách quyền riêng tư
          </Link>
        </div>
      </footer>
    </div>
  );
}

`

---

## FILE: frontend\src\app\dashboard\layout.tsx

`typescript
'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/layout/Sidebar';
import { AuthService } from '@/services/auth.service';
import { Loader2 } from 'lucide-react';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    // Auth Guard check: If not logged in, block access and redirect to /login
    if (!AuthService.isAuthenticated()) {
      router.replace('/login');
    } else {
      setAuthorized(true);
    }
  }, [router]);

  if (!authorized) {
    return (
      <div className="h-screen w-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-violet-600 dark:text-violet-400 animate-spin" />
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Đang xác thực phiên làm việc...</span>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50 dark:bg-slate-950">
        {children}
      </div>
    </div>
  );
}

`

---

## FILE: frontend\src\app\dashboard\page.tsx

`typescript
'use client';

import React, { useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  Pencil, Users, MessageSquare, Mail, BellRing, UserPlus, Clock,
  AlertTriangle, TrendingUp, ArrowRight, Bot, Send, RefreshCw, Cake, CalendarClock,
  Inbox, Kanban, Zap, BarChart3, Settings, UserCog, CreditCard, MessageCircle,
  Wifi,
} from 'lucide-react';

const kpiData = [
  { value: '3', label: 'Tài khoản / Kênh', sub: '1 Zalo · 1 Facebook · 1 Telegram', Icon: Pencil, color: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-50 dark:bg-violet-950/40' },
  { value: '21', label: 'Khách hàng', Icon: Users, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-950/40' },
  { value: '22', label: 'Hội thoại', Icon: MessageSquare, color: 'text-sky-600 dark:text-sky-400', bg: 'bg-sky-50 dark:bg-sky-950/40' },
  { value: '0', label: 'Tin nhắn hôm nay', Icon: Mail, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/40' },
  { value: '14', label: 'Tin chưa đọc', Icon: BellRing, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/40' },
  { value: '0', label: 'KH chat mới', sub: '0 đã kết bạn', Icon: UserPlus, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-950/40' },
  { value: '18', label: 'Khách chưa trả lời', sub: 'quá 30 phút', Icon: Clock, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-950/40' },
];

const chartData = [
  { date: '28/07', inbound: 120, outbound: 80 },
  { date: '29/07', inbound: 280, outbound: 180 },
  { date: '30/07', inbound: 450, outbound: 350 },
  { date: '31/07', inbound: 380, outbound: 280 },
  { date: '01/08', inbound: 200, outbound: 150 },
  { date: '02/08', inbound: 150, outbound: 100 },
  { date: '03/08', inbound: 80, outbound: 50 },
];

const pipelineData = [
  { stage: 'Mới', count: 16, color: 'bg-sky-500' },
  { stage: 'Đã liên hệ', count: 1, color: 'bg-violet-500' },
  { stage: 'Quan tâm', count: 2, color: 'bg-amber-500' },
  { stage: 'Đã báo giá', count: 1, color: 'bg-purple-500' },
  { stage: 'Đã chốt', count: 1, color: 'bg-emerald-500' },
  { stage: 'Mất', count: 0, color: 'bg-rose-500' },
];

const unrepliedCustomers = [
  { name: 'Nguyễn Thành', channel: 'Chí Thiện', duration: '≥ 30 ngày', time: '06:59 04/07', avatar: 'N', color: 'bg-emerald-600' },
  { name: 'Thanh Dinh', channel: 'Chí Thiện', duration: '≥ 30 ngày', time: '10:02 04/07', avatar: 'T', color: 'bg-violet-600' },
  { name: 'Nguyễn Thành', channel: 'Nguyen Thi Ha', duration: '≥ 30 ngày', time: '10:14 04/07', avatar: 'N', color: 'bg-rose-600' },
  { name: 'Ngọc Hân', channel: 'Nguyen Thi Ha', duration: '≥ 30 ngày', time: '10:27 04/07', avatar: 'N', color: 'bg-amber-600' },
  { name: 'huxiong', channel: 'Chí Thiện', duration: '≥ 27 ngày', time: '22:21 06/07', avatar: 'H', color: 'bg-sky-600' },
  { name: 'Tro Ly Hang Moon', channel: 'Chí Thiện', duration: '≥ 25 ngày', time: '09:10 09/07', avatar: 'T', color: 'bg-purple-600' },
];

const automationItems = [
  { name: 'AI tự động trả lời', desc: 'Khi switch đang TẮT toàn hệ thống', status: 'Tắt', Icon: Bot, color: 'text-violet-600 dark:text-violet-400' },
  { name: 'Gửi tin hàng loạt', desc: 'Chưa có chiến dịch đang chạy', status: 'Tắt', Icon: Send, color: 'text-rose-600 dark:text-rose-400' },
  { name: 'Nhắc tự động (Follow-up)', desc: 'Chưa tạo quy tắc nhắc', status: 'Tắt', Icon: RefreshCw, color: 'text-amber-600 dark:text-amber-400' },
  { name: 'Chúc mừng sinh nhật KH', desc: 'Đang tắt', status: 'Tắt', Icon: Cake, color: 'text-pink-600 dark:text-pink-400' },
  { name: 'Bài đăng đã lên lịch', desc: 'Không có bài đăng chờ', status: '—', Icon: CalendarClock, color: 'text-sky-600 dark:text-sky-400' },
];

const quickAccessItems = [
  { Icon: Inbox, label: 'Hộp thư' },
  { Icon: Users, label: 'Khách hàng' },
  { Icon: Kanban, label: 'Pipeline KH' },
  { Icon: Zap, label: 'Trả lời nhanh' },
  { Icon: BarChart3, label: 'Báo cáo' },
  { Icon: Settings, label: 'Cấu hình AI' },
  { Icon: Send, label: 'Gửi hàng loạt' },
  { Icon: UserCog, label: 'Nhân viên' },
  { Icon: CreditCard, label: 'Gói của tôi' },
];

export default function DashboardPage() {
  const [unrepliedTab, setUnrepliedTab] = useState<'unreplied' | 'new'>('unreplied');
  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Chào buổi sáng' : now.getHours() < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const dateStr = now.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const maxChart = Math.max(...chartData.map(d => Math.max(d.inbound, d.outbound)));

  return (
    <>
      <Topbar title="Tổng quan" />
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
        
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 dark:from-slate-900 dark:via-purple-950/60 dark:to-slate-900 border border-violet-500/20 dark:border-slate-800 rounded-2xl p-6 text-white shadow-lg shadow-violet-500/10 dark:shadow-none flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-200">
          <div className="space-y-1">
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
              {greeting}, Chủ shop PRO 👋
            </h2>
            <p className="text-xs text-violet-100 dark:text-slate-300 font-medium">
              {dateStr} · Hôm nay có 18 việc cần chú ý xử lý
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/15 dark:bg-slate-800/80 backdrop-blur-md text-emerald-300 dark:text-emerald-400 text-xs font-bold border border-white/20 dark:border-slate-700">
              <Wifi className="w-3.5 h-3.5" /> 3 / 3 kết nối
            </span>
            <button
              onClick={() => window.location.href = '/dashboard/inbox'}
              className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-violet-700 dark:bg-violet-600 dark:hover:bg-violet-700 dark:text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shadow-md shadow-black/10"
            >
              <Inbox className="w-4 h-4" /> Mở Hộp thư
            </button>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3.5">
          {kpiData.map((kpi, idx) => (
            <div key={idx} className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs hover:shadow-md hover:border-violet-300 dark:hover:border-violet-600 transition-all space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">{kpi.value}</span>
                <div className={`w-9 h-9 rounded-xl ${kpi.bg} ${kpi.color} flex items-center justify-center`}>
                  <kpi.Icon className="w-4.5 h-4.5" />
                </div>
              </div>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400 block truncate">{kpi.label}</span>
              {kpi.sub && <span className="text-[11px] font-semibold text-violet-600 dark:text-violet-400 block truncate">{kpi.sub}</span>}
            </div>
          ))}
        </div>

        {/* Alert Banner */}
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-4 flex items-center gap-4 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <span className="text-xs font-extrabold text-rose-600 dark:text-rose-400 uppercase tracking-wider shrink-0">Cần xử lý</span>
          <div className="flex items-center gap-4 flex-1 ml-2 pl-4 border-l border-rose-200 dark:border-rose-900/50">
            <span className="text-3xl font-black text-rose-600 dark:text-rose-400">{18}</span>
            <div>
              <strong className="text-sm font-bold text-slate-800 dark:text-slate-200 block">Hội thoại chưa trả lời quá 30 phút</strong>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium m-0">Bấm để chuyển tới Hộp thư trả lời khách hàng ngay</p>
            </div>
          </div>
        </div>

        {/* Main Section: Chart & Pipeline */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5">
          {/* Chart */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <TrendingUp className="w-4.5 h-4.5 text-violet-600 dark:text-violet-400" /> Thống kê tin nhắn 7 ngày qua
            </h3>
            <div className="flex gap-2 h-[220px] mb-2">
              <div className="flex flex-col justify-between text-[10px] text-slate-400 font-bold pr-2 min-w-[30px] text-right">
                {[600, 500, 400, 300, 200, 100, 0].map(v => <span key={v}>{v}</span>)}
              </div>
              <div className="flex-1 flex flex-col">
                <svg viewBox="0 0 700 280" className="w-full flex-1">
                  {[0, 40, 80, 120, 160, 200, 240].map(y => (
                    <line key={y} x1="0" y1={y} x2="700" y2={y} stroke="#F1F5F9" className="dark:stroke-slate-800" strokeWidth="1.5" strokeDasharray="4,4" />
                  ))}
                  <polyline fill="none" stroke="#7C3AED" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"
                    points={chartData.map((d, i) => `${i * 100 + 50},${260 - (d.inbound / maxChart) * 240}`).join(' ')} />
                  <polyline fill="none" stroke="#059669" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"
                    points={chartData.map((d, i) => `${i * 100 + 50},${260 - (d.outbound / maxChart) * 240}`).join(' ')} />
                  {chartData.map((d, i) => <circle key={`i${i}`} cx={i * 100 + 50} cy={260 - (d.inbound / maxChart) * 240} r="4" fill="#7C3AED" />)}
                  {chartData.map((d, i) => <circle key={`o${i}`} cx={i * 100 + 50} cy={260 - (d.outbound / maxChart) * 240} r="4" fill="#059669" />)}
                </svg>
                <div className="flex justify-around text-[10px] text-slate-500 dark:text-slate-400 font-bold pt-2">
                  {chartData.map((d, i) => <span key={i}>{d.date}</span>)}
                </div>
              </div>
            </div>
            <div className="flex justify-center gap-6 pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300"><span className="w-3 h-3 rounded-full bg-violet-600" /> Tin nhận (Inbound)</span>
              <span className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300"><span className="w-3 h-3 rounded-full bg-emerald-600" /> Tin gửi (Outbound)</span>
            </div>
          </div>

          {/* Pipeline */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Kanban className="w-4.5 h-4.5 text-violet-600 dark:text-violet-400" /> Pipeline khách hàng
            </h3>
            <div className="space-y-2.5">
              {pipelineData.map((stage, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs font-semibold p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${stage.color}`} />
                    <span className="text-slate-700 dark:text-slate-300 font-bold">{stage.stage}</span>
                  </div>
                  <span className="font-extrabold text-violet-700 dark:text-violet-400 text-sm">{stage.count}</span>
                </div>
              ))}
            </div>
            <button className="w-full mt-2 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-violet-50 dark:hover:bg-slate-700 hover:text-violet-700 dark:hover:text-violet-300 border border-slate-200 dark:border-slate-700 text-xs font-extrabold text-slate-700 dark:text-slate-300 transition-all cursor-pointer flex items-center justify-center gap-1.5">
              <span>Xem Pipeline Chi Tiết</span> <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bottom Grid: Unreplied & Automation */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5">
          {/* Unreplied List */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setUnrepliedTab('unreplied')}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 cursor-pointer transition-all ${
                  unrepliedTab === 'unreplied'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Clock className="w-4 h-4" /> Chưa trả lời
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-black">18</span>
              </button>
              <button
                onClick={() => setUnrepliedTab('new')}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
                  unrepliedTab === 'new'
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Khách mới hôm nay · 0
              </button>
            </div>

            <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
              {unrepliedCustomers.map((c, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80 hover:border-violet-200 dark:hover:border-violet-700 transition">
                  <div className={`w-9 h-9 rounded-full ${c.color} flex items-center justify-center text-white text-xs font-black shrink-0`}>
                    {c.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-xs text-slate-800 dark:text-slate-200">{c.name}</span>
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 text-[10px] font-bold">{c.duration}</span>
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1 mt-0.5"><Users className="w-3 h-3 text-violet-600 dark:text-violet-400" /> {c.channel} · {c.time}</span>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1">
                      <MessageCircle className="w-3.5 h-3.5" /> Chat
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Automation list */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Zap className="w-4.5 h-4.5 text-amber-500" /> Tự động hóa đang chạy
            </h3>
            <div className="space-y-2">
              {automationItems.map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80">
                  <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                    <item.Icon className={`w-4 h-4 ${item.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="font-extrabold text-xs text-slate-800 dark:text-slate-200 block truncate">{item.name}</span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block truncate">{item.desc}</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${item.status === 'Tắt' ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400' : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'}`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Access */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <span className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Zap className="w-4 h-4 text-violet-600 dark:text-violet-400" /> Truy cập nhanh công cụ
          </span>
          <div className="flex gap-2.5 flex-wrap">
            {quickAccessItems.map((item, idx) => (
              <button
                key={idx}
                className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:border-violet-400 dark:hover:border-violet-600 hover:text-violet-700 dark:hover:text-violet-400 hover:shadow-xs transition-all cursor-pointer"
              >
                <item.Icon className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\broadcast\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { AutomationService, CampaignItem, FollowUpRule, BirthdayConfig } from '@/services/automation.service';
import {
  Megaphone, Clock, Gift, Plus, ShieldAlert, Check, X, ArrowRight,
  Send, Sparkles, Image as ImageIcon, Calendar, Filter, Users, RefreshCw, ChevronRight,
} from 'lucide-react';

const accountsList = [
  { id: 'acc-1', name: 'Nguyen Thi Ha', avatar: 'N', color: 'bg-emerald-500' },
  { id: 'acc-2', name: 'Chí Thiện 🔥', avatar: 'C', color: 'bg-amber-500' },
  { id: 'acc-3', name: 'Trang của Thiện', avatar: 'T', color: 'bg-blue-500' },
];

const birthdayTemplatesList = [
  {
    id: 'bday-1',
    category: 'Thân thiện',
    text: 'Chúc mừng sinh nhật {ten}! 🎉 Shop kính chúc anh/chị một tuổi mới thật nhiều sức khoẻ, niềm vui và may mắn. Cảm ơn anh/chị đã luôn tin tưởng và ủng hộ shop ạ!',
  },
  {
    id: 'bday-2',
    category: 'Trang trọng',
    text: 'Kính chúc mừng sinh nhật {ten}. Nhân ngày đặc biệt này, chúng tôi xin gửi lời chúc sức khoẻ dồi dào, gia đình hạnh phúc và mọi điều tốt đẹp nhất. Trân trọng cảm ơn quý khách đã tin tưởng đồng hành cùng shop.',
  },
  {
    id: 'bday-3',
    category: 'Kèm ưu đãi',
    text: 'Chúc mừng sinh nhật {ten}! 🎂 Mừng ngày đặc biệt của anh/chị, shop gửi tặng ƯU ĐÃI RIÊNG cho đơn hàng tiếp theo. Anh/chị nhắn lại tin này để nhận mã giảm giá nhé. Chúc anh/chị một ngày thật vui vẻ ạ!',
  },
  {
    id: 'bday-4',
    category: 'Ngắn gọn',
    text: 'Chúc mừng sinh nhật {ten}! 🎉 Chúc anh/chị một ngày thật vui, một tuổi mới bình an và nhiều may mắn. Cảm ơn anh/chị đã ủng hộ shop ạ!',
  },
  {
    id: 'bday-5',
    category: 'Ấm áp',
    text: 'Happy Birthday {ten}! 🥳 Một năm mới lại đến với anh/chị — chúc anh/chị luôn giữ được nụ cười, sức khoẻ và thật nhiều điều may mắn. Cảm ơn anh/chị đã là khách hàng thân thiết của shop!',
  },
  {
    id: 'bday-6',
    category: 'Khách VIP',
    text: 'Kính gửi {ten}, nhân ngày sinh nhật, shop xin gửi lời tri ân sâu sắc tới một khách hàng thân thiết. Chúc anh/chị dồi dào sức khoẻ, vạn sự như ý và luôn thành công. Rất hân hạnh được tiếp tục phục vụ anh/chị!',
  },
  {
    id: 'bday-7',
    category: 'Vui vẻ',
    text: 'Chúc mừng sinh nhật {ten} nhaa! 🎈 🎉 Chúc anh/chị tuổi mới xinh đẹp hơn, giàu hơn, vui hơn và gặp toàn điều tốt lành. Đừng quên tự thưởng cho mình một ngày thật đặc biệt nhé!',
  },
  {
    id: 'bday-8',
    category: 'Tri ân + nhắc mua',
    text: 'Chúc mừng sinh nhật {ten}! 🎁 Cảm ơn anh/chị đã tin tưởng shop suốt thời gian qua. Nếu cần tư vấn thêm sản phẩm, anh/chị cứ nhắn shop bất cứ lúc nào nhé. Chúc anh/chị một tuổi mới an khang, thịnh vượng!',
  },
];

export default function BroadcastAutomationPage() {
  const [activeTab, setActiveTab] = useState<'broadcast' | 'followup' | 'birthday'>('broadcast');

  // Data States
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [followUpRules, setFollowUpRules] = useState<FollowUpRule[]>([]);
  const [birthdayConfig, setBirthdayConfig] = useState<BirthdayConfig | null>(null);
  const [loading, setLoading] = useState(true);

  // Modal State: Follow-up Rule Wizard (4 Steps)
  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);
  const [followUpStep, setFollowUpStep] = useState<1 | 2 | 3 | 4>(1);
  const [ruleName, setRuleName] = useState('');
  const [ruleAccount, setRuleAccount] = useState('all');
  const [ruleCondition, setRuleCondition] = useState('KH nhắn, mình chưa trả lời');

  // Modal State: Birthday Greeting Templates Gallery (Image 5)
  const [isBirthdayTemplatesModalOpen, setIsBirthdayTemplatesModalOpen] = useState(false);

  // Form States: Birthday Config
  const [birthdayEnabled, setBirthdayEnabled] = useState(true);
  const [birthdayTemplate, setBirthdayTemplate] = useState(
    'Chúc mừng sinh nhật {ten}! Shop kính chúc anh/chị một ngày thật vui vẻ, nhiều sức khoẻ và may mắn. Cảm ơn anh/chị đã luôn tin tưởng shop ạ.',
  );
  const [birthdaySendHour, setBirthdaySendHour] = useState('8:00');
  const [birthdayMinYear, setBirthdayMinYear] = useState('1991');
  const [birthdayMaxYear, setBirthdayMaxYear] = useState('2002');
  const [birthdaySelectedAccounts, setBirthdaySelectedAccounts] = useState<string[]>(['Nguyen Thi Ha']);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const camps = await AutomationService.getCampaigns();
        const rules = await AutomationService.getFollowUpRules();
        const bday = await AutomationService.getBirthdayConfig();
        setCampaigns(camps);
        setFollowUpRules(rules);
        setBirthdayConfig(bday);
      } catch (err) {
        console.error('Failed to load automation data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleCreateNewCampaign = () => {
    alert('Đang mở Trình tạo chiến dịch gửi tin hàng loạt (4 bước)...');
  };

  const handleSaveFollowUpRule = () => {
    if (!ruleName.trim()) return;
    const newRule: FollowUpRule = {
      id: 'rule-' + Date.now(),
      name: ruleName,
      condition: ruleCondition,
      delayHours: 24,
      maxTimes: 1,
      accounts: ruleAccount === 'all' ? 'Mọi tài khoản' : ruleAccount,
      status: 'Đang chạy',
    };
    setFollowUpRules([...followUpRules, newRule]);
    setIsFollowUpModalOpen(false);
    setRuleName('');
    setFollowUpStep(1);
  };

  const handleInsertTag = (tag: string) => {
    setBirthdayTemplate((prev) => prev + ` ${tag}`);
  };

  const handleSelectBirthdayTemplate = (tplText: string) => {
    setBirthdayTemplate(tplText);
    setIsBirthdayTemplatesModalOpen(false);
  };

  const handleSaveBirthdayConfig = () => {
    alert('Đã lưu cấu hình chúc mừng sinh nhật tự động!');
  };

  return (
    <>
      <Topbar title="Gửi hàng loạt & Khuyến mại" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Navigation Sub-Tabs Bar (3 Main Sub-Tabs) */}
        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3">
          <button
            onClick={() => setActiveTab('broadcast')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'broadcast'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Megaphone className="w-4 h-4" /> Gửi hàng loạt
          </button>

          <button
            onClick={() => setActiveTab('followup')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'followup'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Clock className="w-4 h-4" /> Follow-up tự động
          </button>

          <button
            onClick={() => setActiveTab('birthday')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'birthday'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Gift className="w-4 h-4" /> Sinh nhật KH
          </button>
        </div>

        {/* ================= TAB 1: GỬI HÀNG LOẠT ================= */}
        {activeTab === 'broadcast' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <p className="text-xs text-slate-500 font-medium">
              Re-Marketing — nhắc khách cũ, gửi khuyến mại đúng luật, có chống khoá tài khoản.
            </p>

            <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs font-bold flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Lưu ý chống khoá tài khoản & luật 24h Facebook</span>
              </div>
              <button
                onClick={() => alert('Mở tài liệu hướng dẫn chống khóa tài khoản & luật 24h Facebook')}
                className="text-xs font-bold text-amber-700 hover:underline cursor-pointer"
              >
                — bấm xem
              </button>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={handleCreateNewCampaign}
                className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Tạo chiến dịch mới
              </button>
              <span className="text-xs text-slate-500 font-medium">
                Tạo chiến dịch gửi tin hàng loạt cho khách theo 4 bước.
              </span>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary-500" /> Chiến dịch gần đây
              </h4>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">ID</th>
                      <th className="py-2.5 px-4">TÊN</th>
                      <th className="py-2.5 px-4">LOẠI</th>
                      <th className="py-2.5 px-4">NỀN TẢNG</th>
                      <th className="py-2.5 px-4">LỊCH</th>
                      <th className="py-2.5 px-4">TRẠNG THÁI</th>
                      <th className="py-2.5 px-4">TIẾN ĐỘ</th>
                      <th className="py-2.5 px-4 text-right pr-6">THAO TÁC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {campaigns.length > 0 ? (
                      campaigns.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono font-bold">{c.id}</td>
                          <td className="py-3 px-4 font-bold text-slate-800">{c.name}</td>
                          <td className="py-3 px-4">{c.type}</td>
                          <td className="py-3 px-4">{c.platform}</td>
                          <td className="py-3 px-4">{c.schedule}</td>
                          <td className="py-3 px-4">{c.status}</td>
                          <td className="py-3 px-4 font-mono">{c.progress}</td>
                          <td className="py-3 px-4 text-right pr-6">...</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-xs text-slate-400 font-medium">
                          Chưa có chiến dịch nào — tạo chiến dịch đầu tiên ở trên nhé.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: FOLLOW-UP TỰ ĐỘNG ================= */}
        {activeTab === 'followup' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              Tự nhắc khách im lặng quá ngưỡng theo kịch bản — tăng tỷ lệ chốt. Mỗi chu kỳ tối đa N lần; reset khi khách tương tác lại. Tôn trọng chống khoá (Anti-ban).
            </p>

            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={() => setIsFollowUpModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Thêm quy tắc
              </button>
              <span className="text-xs text-slate-500 font-medium">
                Tạo kịch bản nhắc khách im lặng — theo 4 bước.
              </span>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary-500" /> Quy tắc ({followUpRules.length})
              </h4>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">TÊN / NỘI DUNG NHẮC</th>
                      <th className="py-2.5 px-4">ĐIỀU KIỆN</th>
                      <th className="py-2.5 px-4">SAU (H)</th>
                      <th className="py-2.5 px-4">TỐI ĐA</th>
                      <th className="py-2.5 px-4">TÀI KHOẢN</th>
                      <th className="py-2.5 px-4 text-right pr-6">TRẠNG THÁI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {followUpRules.length > 0 ? (
                      followUpRules.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-bold text-slate-800">{r.name}</td>
                          <td className="py-3 px-4">{r.condition}</td>
                          <td className="py-3 px-4 font-bold">{r.delayHours}h</td>
                          <td className="py-3 px-4">{r.maxTimes} lần</td>
                          <td className="py-3 px-4">{r.accounts}</td>
                          <td className="py-3 px-4 text-right pr-6">
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px]">
                              {r.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-xs text-slate-400 font-medium">
                          Chưa có quy tắc.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: SINH NHẬT KH ================= */}
        {activeTab === 'birthday' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <p className="text-xs text-slate-500 font-medium">
              Hệ thống tự gửi lời chúc tới khách có ngày sinh trùng hôm nay (theo bộ lọc), mỗi khách 1 lần/năm.
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Config Form (8 Cols) */}
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                    <Gift className="w-4 h-4 text-primary-500" /> Cấu hình
                  </h4>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px]">
                    Job đang chạy
                  </span>
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={birthdayEnabled}
                    onChange={(e) => setBirthdayEnabled(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-primary-500"
                  />
                  <span>Bật chúc mừng sinh nhật tự động</span>
                </label>

                {/* Template Editor */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                    <label className="font-bold text-slate-700">Nội dung lời chúc</label>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] text-slate-400 font-semibold">Chèn biến:</span>
                      <button
                        onClick={() => handleInsertTag('{ten}')}
                        className="px-2 py-0.5 rounded-lg bg-blue-50 text-primary-600 text-[11px] font-bold border border-blue-200 hover:bg-blue-100 cursor-pointer"
                      >
                        &#123;ten&#125;
                      </button>
                      <button
                        onClick={() => handleInsertTag('{phone}')}
                        className="px-2 py-0.5 rounded-lg bg-blue-50 text-primary-600 text-[11px] font-bold border border-blue-200 hover:bg-blue-100 cursor-pointer"
                      >
                        &#123;phone&#125;
                      </button>
                      <button
                        onClick={() => handleInsertTag('{ngay}')}
                        className="px-2 py-0.5 rounded-lg bg-blue-50 text-primary-600 text-[11px] font-bold border border-blue-200 hover:bg-blue-100 cursor-pointer"
                      >
                        &#123;ngay&#125;
                      </button>
                      <button
                        onClick={() => handleInsertTag('{gio}')}
                        className="px-2 py-0.5 rounded-lg bg-blue-50 text-primary-600 text-[11px] font-bold border border-blue-200 hover:bg-blue-100 cursor-pointer"
                      >
                        &#123;gio&#125;
                      </button>
                      <button
                        onClick={() => setIsBirthdayTemplatesModalOpen(true)}
                        className="px-2.5 py-0.5 rounded-lg border border-slate-200 text-slate-600 text-[11px] font-bold hover:bg-slate-50 cursor-pointer flex items-center gap-1 shadow-2xs"
                      >
                        📋 Mẫu lời chúc có sẵn
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={4}
                    value={birthdayTemplate}
                    onChange={(e) => setBirthdayTemplate(e.target.value)}
                    className="w-full p-3.5 rounded-xl border border-slate-200 text-xs leading-relaxed font-medium outline-none focus:border-primary-500"
                  />
                  <span className="text-[11px] text-slate-400 block font-medium">
                    Biến: &#123;ten&#125; = tên KH, &#123;phone&#125;, &#123;ngay&#125;, &#123;gio&#125;. Tránh emoji nếu shop yêu cầu giọng văn nghiêm túc.
                  </span>
                </div>

                {/* Live Preview Container (Green Container) */}
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-900 text-xs font-medium leading-relaxed">
                  <strong>Xem trước:</strong> {birthdayTemplate.replace('{ten}', 'Chị Lan').replace('{phone}', '0901234567').replace('{ngay}', '03/08/2026').replace('{gio}', '22:18')}
                </div>

                {/* Grid 3 inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Giờ gửi (0-23)</label>
                    <select
                      value={birthdaySendHour}
                      onChange={(e) => setBirthdaySendHour(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="8:00">8:00</option>
                      <option value="9:00">9:00</option>
                    </select>
                    <span className="text-[11px] text-slate-400 block">Job quét mỗi 20 phút, chỉ gửi trong khung giờ này.</span>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Lọc năm sinh từ</label>
                    <input
                      type="text"
                      value={birthdayMinYear}
                      onChange={(e) => setBirthdayMinYear(e.target.value)}
                      placeholder="vd 1991 (trống = không lọc)"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Đến năm sinh</label>
                    <input
                      type="text"
                      value={birthdayMaxYear}
                      onChange={(e) => setBirthdayMaxYear(e.target.value)}
                      placeholder="vd 2002 (trống = không lọc)"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                  </div>
                </div>

                {/* Account Selection */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">
                    Phạm vi tài khoản Zalo <span className="text-slate-400 font-normal">(không tick = áp dụng tất cả)</span>
                  </label>
                  <div className="space-y-1.5">
                    {accountsList.map((acc) => {
                      const isChecked = birthdaySelectedAccounts.includes(acc.name);
                      return (
                        <label key={acc.id} className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              if (isChecked) {
                                setBirthdaySelectedAccounts(birthdaySelectedAccounts.filter((a) => a !== acc.name));
                              } else {
                                setBirthdaySelectedAccounts([...birthdaySelectedAccounts, acc.name]);
                              }
                            }}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500"
                          />
                          <span>👤 {acc.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Image Uploader */}
                <div className="space-y-2 pt-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Ảnh đính kèm <span className="text-slate-400 font-normal">(không bắt buộc — gửi kèm SAU lời chúc, Tối đa 5MB/ảnh)</span>
                  </label>
                  <button className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-slate-500" /> Thêm ảnh
                  </button>
                </div>

                {/* Blue Status Banner */}
                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-primary-700 text-xs font-bold">
                  👥 Có 0 khách có ngày sinh thoả điều kiện (cả năm) — trong đó 0 khách sinh nhật hôm nay.
                </div>

                {/* Submit Row */}
                <div className="flex items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleSaveBirthdayConfig}
                      className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" /> Lưu cấu hình
                    </button>
                    <button className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer">
                      ▶ Chạy ngay (gửi luôn hôm nay)
                    </button>
                  </div>

                  <button className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 text-xs font-bold hover:bg-slate-100 cursor-pointer">
                    🚀 Gửi thử / Chọn khách
                  </button>
                </div>

                <span className="text-[11px] text-slate-400 block italic">
                  🚀 Gửi thử nội dung đang soạn tới khách (có lọc theo tài khoản / nhãn / giai đoạn).
                </span>
              </div>

              {/* Right Column: Status & Rules (4 Cols) */}
              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Clock className="w-4 h-4 text-primary-500" /> Hôm nay
                </h4>

                <p className="text-xs font-bold text-slate-700">
                  Có <span className="text-primary-600 font-extrabold">0</span> khách sinh nhật hôm nay (khớp bộ lọc, chưa gửi năm nay).
                </p>

                <div className="space-y-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed font-medium">
                  <div>• Cần ZaloBridge đang chạy để gửi tin.</div>
                  <div>• Mỗi KH chỉ nhận 1 lần/năm.</div>
                  <div>• Tôn trọng giới hạn chống khoá (Anti-ban).</div>
                  <div>• Chỉ gửi cho KH có hội thoại 1-1 trên Zalo.</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= MODAL 1: THÊM QUY TẮC FOLLOW-UP ================= */}
      {isFollowUpModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[760px] w-full p-6 space-y-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Plus className="w-5 h-5 text-primary-500" /> Thêm quy tắc follow-up
              </h3>
              <button
                onClick={() => setIsFollowUpModalOpen(false)}
                className="px-3 py-1 rounded-xl border border-slate-200 text-slate-500 text-xs font-bold hover:bg-slate-50 cursor-pointer flex items-center gap-1"
              >
                ✕ Đóng
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              <div
                onClick={() => setFollowUpStep(1)}
                className={`p-2.5 rounded-xl text-center text-xs font-bold cursor-pointer transition flex items-center justify-center gap-1.5 ${
                  followUpStep === 1
                    ? 'bg-primary-500 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                ❶ Thông tin
              </div>
              <div
                onClick={() => setFollowUpStep(2)}
                className={`p-2.5 rounded-xl text-center text-xs font-bold cursor-pointer transition flex items-center justify-center gap-1.5 ${
                  followUpStep === 2
                    ? 'bg-primary-500 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                ❷ Đối tượng
              </div>
              <div
                onClick={() => setFollowUpStep(3)}
                className={`p-2.5 rounded-xl text-center text-xs font-bold cursor-pointer transition flex items-center justify-center gap-1.5 ${
                  followUpStep === 3
                    ? 'bg-primary-500 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                ❸ Soạn tin
              </div>
              <div
                onClick={() => setFollowUpStep(4)}
                className={`p-2.5 rounded-xl text-center text-xs font-bold cursor-pointer transition flex items-center justify-center gap-1.5 ${
                  followUpStep === 4
                    ? 'bg-primary-500 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                ❹ Thời gian & tốc độ
              </div>
            </div>

            {followUpStep === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Tên quy tắc *</label>
                  <input
                    type="text"
                    required
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                    placeholder="vd Nhắc báo giá sau 1 ngày"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-primary-500 text-xs font-medium outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Tài khoản áp dụng <span className="text-slate-400 font-normal">(tick nhiều TK)</span>
                  </label>
                  <select
                    value={ruleAccount}
                    onChange={(e) => setRuleAccount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                  >
                    <option value="all">Mọi tài khoản</option>
                    {accountsList.map((acc) => (
                      <option key={acc.id} value={acc.name}>
                        {acc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Điều kiện kích hoạt</label>
                  <select
                    value={ruleCondition}
                    onChange={(e) => setRuleCondition(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                  >
                    <option value="KH nhắn, mình chưa trả lời">KH nhắn, mình chưa trả lời</option>
                    <option value="Đã báo giá quá 24h">Đã báo giá quá 24h</option>
                  </select>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                onClick={() => setIsFollowUpModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                💾 Lưu nháp
              </button>

              <button
                onClick={() => {
                  if (followUpStep < 4) {
                    setFollowUpStep((prev) => (prev + 1) as any);
                  } else {
                    handleSaveFollowUpRule();
                  }
                }}
                className="px-6 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5"
              >
                <span>{followUpStep === 4 ? 'Hoàn tất' : 'Tiếp'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: MẪU LỜI CHÚC SINH NHẬT (MATCH USER SCREENSHOT EXACTLY) ================= */}
      {isBirthdayTemplatesModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[760px] w-full max-h-[85vh] flex flex-col animate-in zoom-in-95 duration-150 overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                🎂 Mẫu lời chúc sinh nhật
              </h3>
              <button
                onClick={() => setIsBirthdayTemplatesModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Grid of 8 Cards (2 cols) */}
            <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
              {birthdayTemplatesList.map((tpl) => (
                <div
                  key={tpl.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs hover:shadow-xs transition space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 font-bold text-[11px] inline-block border border-purple-100">
                      {tpl.category}
                    </span>
                    <p className="text-xs text-slate-700 leading-relaxed font-medium">
                      {tpl.text}
                    </p>
                  </div>

                  <button
                    onClick={() => handleSelectBirthdayTemplate(tpl.text)}
                    className="w-full py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold transition cursor-pointer shadow-xs"
                  >
                    Dùng mẫu này
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\content-studio\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { FacebookService, FacebookPageConfig, FacebookPost } from '@/services/facebook.service';
import {
  Send, Calendar, Settings, Sparkles, Plus, Image as ImageIcon,
  Clock, Shield, Bot, Check, AlertTriangle, Layers, Globe, Package,
  Edit3, Trash2, Save, FileText, CheckCircle2, ChevronDown, RefreshCw,
} from 'lucide-react';

export default function FacebookPostPage() {
  const [activeTab, setActiveTab] = useState<'create' | 'queue' | 'settings'>('create');
  const [pages, setPages] = useState<FacebookPageConfig[]>([]);
  const [posts, setPosts] = useState<FacebookPost[]>([]);
  const [loading, setLoading] = useState(true);

  // Form States — Tab 1 (Create Post)
  const [selectedPageId, setSelectedPageId] = useState('1251875854666747');
  const [sourceType, setSourceType] = useState<'product' | 'custom'>('product');
  const [catalogAccount, setCatalogAccount] = useState('none');
  const [intervalMinutes, setIntervalMinutes] = useState(30);
  const [watermarkOption, setWatermarkOption] = useState('none');
  const [scheduleTime, setScheduleTime] = useState('');

  // Form States — Tab 3 (Settings)
  const [telegramMode, setTelegramMode] = useState<'off' | 'away'>('off');
  const [botToken, setBotToken] = useState('123456:ABC...');
  const [chatId, setChatId] = useState('vd 123456789 hoặc -100...');
  const [webhookSecret, setWebhookSecret] = useState('chuỗi bí mật');

  const [maxPostsPerDay, setMaxPostsPerDay] = useState(8);
  const [minInterval, setMinInterval] = useState(30);
  const [noRepeatDays, setNoRepeatDays] = useState(7);

  const [footerContent, setFooterContent] = useState(
    `VD:\n📍 Địa chỉ: 123 Nguyễn Trãi, Q1, TP.HCM\n☎ Hotline: 0900 123 456\n🌐 Website: shop-cua-ban.com`,
  );
  const [useDefaultFooter, setUseDefaultFooter] = useState(true);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const pList = await FacebookService.getPages();
        const postsList = await FacebookService.getPosts();
        setPages(pList);
        setPosts(postsList);
      } catch (err) {
        console.error('Failed to load Facebook data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handlePublishAll = () => {
    alert('Đã gửi toàn bộ bài đăng lên Trang Facebook thành công!');
  };

  const handleSaveSettings = () => {
    alert('Đã lưu cấu hình Đăng Facebook & Telegram từ xa thành công!');
  };

  return (
    <>
      <Topbar title="Đăng Facebook" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Navigation Sub-Tabs Bar */}
        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3">
          <button
            onClick={() => setActiveTab('create')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'create'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Edit3 className="w-4 h-4" /> Đăng bài
          </button>

          <button
            onClick={() => setActiveTab('queue')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'queue'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Calendar className="w-4 h-4" /> Hàng đợi & Lịch
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Settings className="w-4 h-4" /> Cấu hình
          </button>
        </div>

        {/* ================= TAB 1: ĐĂNG BÀI (IMAGE 1) ================= */}
        {activeTab === 'create' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Create Card Workspace */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
              <h3 className="font-bold text-base text-slate-800">Soạn bài Facebook</h3>

              {/* Target Page Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Trang Facebook đích <span className="text-slate-400 font-normal">(tick nhiều Trang = đăng lên tất cả)</span>
                </label>

                <div className="flex items-center gap-2">
                  <select
                    value={selectedPageId}
                    onChange={(e) => setSelectedPageId(e.target.value)}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none cursor-pointer"
                  >
                    <option value="1251875854666747">
                      Trang của Thiện — 1251875854666747
                    </option>
                  </select>

                  <button className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer">
                    <Settings className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-extrabold shadow-2xs">
                    f
                  </div>
                  <span className="text-xs font-bold text-slate-700">
                    Trang của Thiện — 1251875854666747
                  </span>
                </div>
              </div>

              {/* Source Toggle Pills */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => setSourceType('product')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                    sourceType === 'product'
                      ? 'bg-blue-50 text-primary-600 border-primary-300 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" /> Từ sản phẩm
                </button>

                <button
                  onClick={() => setSourceType('custom')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                    sourceType === 'custom'
                      ? 'bg-blue-50 text-primary-600 border-primary-300 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" /> Tự soạn (Ảnh + nội dung)
                </button>
              </div>

              {/* Catalog Source Dropdown & Pick Product Button */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Nguồn catalog (TK Zalo)</label>
                <div className="flex items-center gap-3">
                  <select
                    value={catalogAccount}
                    onChange={(e) => setCatalogAccount(e.target.value)}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-600 outline-none"
                  >
                    <option value="none">— Chưa có TK có sản phẩm —</option>
                    <option value="acc-1">Chí Thiện 🔥 (3 sản phẩm)</option>
                    <option value="acc-2">Nguyen Thi Ha (1 sản phẩm)</option>
                  </select>

                  <button
                    onClick={() => (window.location.href = '/dashboard/products')}
                    className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs flex items-center gap-1.5 shrink-0"
                  >
                    <Package className="w-4 h-4" /> Chọn sản phẩm
                  </button>
                </div>
              </div>

              {/* Drop Container Placeholder */}
              <div className="border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center bg-slate-50/50 space-y-2">
                <Package className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-400 font-medium">
                  Chưa chọn sản phẩm. Bấm <strong>"Chọn sản phẩm"</strong> để thêm — mỗi SP thành 1 bài đăng riêng.
                </p>
              </div>

              {/* Controls Row & Publish Actions */}
              <div className="flex items-center justify-between gap-4 flex-wrap pt-2">
                <button className="px-4 py-2.5 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition cursor-pointer shadow-xs flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-300" /> AI viết caption tất cả
                </button>

                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                      Đặt lịch bài đầu <span className="text-slate-400 font-normal">(trống = đăng ngay)</span>
                    </span>
                    <input
                      type="text"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      placeholder="mm/dd/yyyy --:-- --"
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium outline-none bg-white w-40"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                      Cách nhau (phút)
                    </span>
                    <input
                      type="number"
                      value={intervalMinutes}
                      onChange={(e) => setIntervalMinutes(Number(e.target.value))}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold outline-none bg-white w-20 text-center"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                      💧 Watermark
                    </span>
                    <select
                      value={watermarkOption}
                      onChange={(e) => setWatermarkOption(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 outline-none cursor-pointer"
                    >
                      <option value="none">— Không dùng —</option>
                      <option value="logo">Logo ViChat</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <button className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-600 text-xs font-bold hover:bg-slate-200 transition cursor-pointer">
                    📥 Gửi duyệt tất cả
                  </button>

                  <button
                    onClick={handlePublishAll}
                    className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
                  >
                    <Send className="w-4 h-4" /> Đăng tất cả
                  </button>
                </div>
              </div>
            </div>

            {/* Recent Posts Table (Bài gần đây) */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-5 py-4 border-b border-slate-100 font-bold text-sm text-slate-800">
                Bài gần đây
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-5">ID</th>
                      <th className="py-3 px-5">SP</th>
                      <th className="py-3 px-5">TRANG ĐÍCH</th>
                      <th className="py-3 px-5">ẢNH</th>
                      <th className="py-3 px-5">TRẠNG THÁI</th>
                      <th className="py-3 px-5">LÚC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {posts.length > 0 ? (
                      posts.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-5 font-mono text-slate-500">{p.id}</td>
                          <td className="py-3.5 px-5 font-bold text-blue-600">{p.productCode}</td>
                          <td className="py-3.5 px-5 font-semibold text-slate-700">{p.targetPageName}</td>
                          <td className="py-3.5 px-5">
                            {p.imageUrl ? (
                              <img src={p.imageUrl} alt="" className="w-8 h-8 rounded-lg object-cover" />
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-3.5 px-5">
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px]">
                              ✔ Đã đăng
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-slate-400 font-mono text-[11px]">{p.createdAt}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                          Chưa có bài nào.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: HÀNG ĐỢI & LỊCH (IMAGE 2) ================= */}
        {activeTab === 'queue' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Section 1: Hàng đợi duyệt (0) */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs space-y-3 p-5">
              <div>
                <h4 className="font-bold text-sm text-slate-800">☕ Hàng đợi duyệt (0)</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Bài bấm "Gửi duyệt" + bài từ nhóm Telegram nằm ở đây. Web là chính; bật "Telegram từ xa" khi đi vắng để duyệt từ điện thoại.
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4 w-10">
                        <input type="checkbox" className="rounded" />
                      </th>
                      <th className="py-2.5 px-4">ID</th>
                      <th className="py-2.5 px-4">NGUỒN</th>
                      <th className="py-2.5 px-4">NỘI DUNG</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Không có bài chờ duyệt.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section 2: Lịch đăng định kỳ */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-4">
              <div>
                <h4 className="font-bold text-sm text-slate-800">📅 Lịch đăng định kỳ</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mỗi ngày tới khung giờ, hệ thống tự lấy SP chưa đăng gần đây ➔ AI caption ➔ (duyệt hoặc) đăng. Chọn "Cần duyệt" để bài vào hàng đợi (web/Telegram) thay vì đăng thẳng.
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">TÊN</th>
                      <th className="py-2.5 px-4">GIỜ</th>
                      <th className="py-2.5 px-4">SP/LẦN</th>
                      <th className="py-2.5 px-4">CẦN DUYỆT</th>
                      <th className="py-2.5 px-4">CHẠY GẦN NHẤT</th>
                      <th className="py-2.5 px-4">TRẠNG THÁI</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Chưa có lịch nào.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Alert Warning Box */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Chưa có nguồn catalog (tài khoản có sản phẩm).</span>
              </div>
            </div>

            {/* Section 3: Bài đã lên lịch (0) */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-3">
              <h4 className="font-bold text-sm text-slate-800">🗓️ Bài đã lên lịch (0)</h4>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">GIỜ ĐĂNG</th>
                      <th className="py-2.5 px-4">SP</th>
                      <th className="py-2.5 px-4">TRANG ĐÍCH</th>
                      <th className="py-2.5 px-4">ẢNH</th>
                      <th className="py-2.5 px-4">NỘI DUNG</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Chưa có bài lên lịch.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: CẤU HÌNH (IMAGE 3) ================= */}
        {activeTab === 'settings' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Section 1: Telegram — điều khiển từ xa */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h4 className="font-bold text-sm text-slate-800">✈️ Telegram — điều khiển từ xa</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    BẬT — bài chờ duyệt được đẩy qua Telegram để bạn duyệt từ điện thoại. TẮT — chỉ duyệt trên web.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-600">Chế độ Telegram từ xa:</span>
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                    <button
                      onClick={() => setTelegramMode('off')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                        telegramMode === 'off' ? 'bg-slate-400 text-white shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      TẮT
                    </button>
                    <button
                      onClick={() => setTelegramMode('away')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                        telegramMode === 'away' ? 'bg-primary-500 text-white shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Bật khi đi vắng
                    </button>
                  </div>
                </div>
              </div>

              {/* Bot inputs */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Bot token <span className="text-slate-400 font-normal">(chưa có)</span>
                  </label>
                  <input
                    type="text"
                    value={botToken}
                    onChange={(e) => setBotToken(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Chat ID nhận duyệt</label>
                  <input
                    type="text"
                    value={chatId}
                    onChange={(e) => setChatId(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Webhook secret (tự đặt 1 chuỗi)</label>
                  <input
                    type="text"
                    value={webhookSecret}
                    onChange={(e) => setWebhookSecret(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono outline-none"
                  />
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    onClick={handleSaveSettings}
                    className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs"
                  >
                    Lưu Telegram
                  </button>

                  <span className="text-xs text-slate-400 font-medium">
                    🔗 <strong>Đăng ký webhook:</strong> URL: <code className="text-pink-600">https://vichat.vn/tg-hook/update</code> (cần HTTPS public)
                  </span>
                </div>
              </div>

              {/* Registered Telegram Groups Table */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <h5 className="font-bold text-xs text-slate-800">Nhóm Telegram đã đăng ký</h5>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                        <th className="py-2.5 px-4">CHAT ID</th>
                        <th className="py-2.5 px-4">TÊN</th>
                        <th className="py-2.5 px-4">VAI TRÒ</th>
                        <th className="py-2.5 px-4">PAGE MẶC ĐỊNH</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-xs text-slate-400 font-medium">
                          Chưa có nhóm nào.
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input type="text" placeholder="Chat ID nhóm" className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium flex-1" />
                  <input type="text" placeholder="Tên" className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium flex-1" />
                  <select className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">
                    <option value="duyet">duyệt + ingest</option>
                  </select>
                  <select className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">
                    <option value="default">—</option>
                  </select>
                  <button className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition">
                    + Thêm nhóm
                  </button>
                </div>
              </div>
            </div>

            {/* Section 2: Chống spam */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-800">🛡️ Chống spam</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Tối đa bài/ngày/Page</label>
                  <input
                    type="number"
                    value={maxPostsPerDay}
                    onChange={(e) => setMaxPostsPerDay(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Cách nhau tối thiểu (phút)</label>
                  <input
                    type="number"
                    value={minInterval}
                    onChange={(e) => setMinInterval(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Không đăng lại SP trong (ngày)</label>
                  <input
                    type="number"
                    value={noRepeatDays}
                    onChange={(e) => setNoRepeatDays(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                  />
                </div>
              </div>

              <button
                onClick={handleSaveSettings}
                className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs"
              >
                Lưu
              </button>
            </div>

            {/* Section 3: Chân bài cố định — theo từng Trang Facebook */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div>
                <h4 className="font-bold text-sm text-slate-800">✍️ Chân bài cố định — theo từng Trang Facebook</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tự thêm vào cuối mỗi bài đăng (địa chỉ, website, hotline...). Tick nhiều Trang để áp CÙNG nội dung chân bài cho các Trang đó; tick Mặc định = áp cho mọi Trang chưa đặt riêng.
                </p>
              </div>

              {/* Checkboxes */}
              <div className="space-y-2 p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={useDefaultFooter}
                    onChange={(e) => setUseDefaultFooter(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-primary-500"
                  />
                  <span>Mặc định (mọi Trang chưa đặt riêng)</span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-600">
                  <input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-primary-500" />
                  <span>Trang của Thiện</span>
                  <span className="px-2 py-0.2 bg-slate-200 text-slate-600 text-[10px] rounded font-mono">dùng mặc định</span>
                </label>
              </div>

              {/* Footer Textarea */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">Nội dung chân trang</label>
                <textarea
                  rows={4}
                  value={footerContent}
                  onChange={(e) => setFooterContent(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 font-mono text-xs outline-none bg-slate-50/50 focus:bg-white"
                />
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer">
                  📋 Mẫu chân bài
                </button>
                <button className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer">
                  💾 Lưu ô hiện tại thành mẫu
                </button>
                <button
                  onClick={handleSaveSettings}
                  className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs ml-auto"
                >
                  Lưu chân bài
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\customers\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { CustomerService, Customer } from '@/services/customer.service';
import {
  Search, Users, MessageCircle, FileText, Eye, Filter, Save,
  ChevronLeft, ChevronRight, Plus, UserPlus, Tag, Check, Layers,
} from 'lucide-react';

const pipelineStageFilters = [
  { id: 'all', label: 'Tất cả', count: 21, color: 'bg-primary-500 text-white' },
  { id: 'new', label: 'Mới', count: 15, dot: 'bg-blue-500' },
  { id: 'contacted', label: 'Đã liên hệ', count: 2, dot: 'bg-violet-500' },
  { id: 'interested', label: 'Quan tâm', count: 2, dot: 'bg-amber-500' },
  { id: 'quoted', label: 'Đã báo giá', count: 1, dot: 'bg-orange-500' },
  { id: 'closed', label: 'Đã chốt', count: 1, dot: 'bg-emerald-500' },
  { id: 'lost', label: 'Mất', count: 0, dot: 'bg-red-500' },
];

const accountBadges = [
  { id: 'all', name: 'Tất cả TK', count: null },
  { id: 'acc-1', name: 'Chí Thiện 🔥', count: 15, avatar: 'C', color: 'bg-amber-500' },
  { id: 'acc-2', name: 'Nguyen Thi Ha', count: 5, avatar: 'N', color: 'bg-emerald-500' },
  { id: 'acc-3', name: 'Trang của Thiện', count: 1, avatar: 'T', color: 'bg-blue-500' },
];

const sourcePill: Record<string, { bg: string; text: string; label: string }> = {
  telegram: { bg: 'bg-sky-500 text-white', text: 'Telegram', label: 'Telegram' },
  zalo: { bg: 'bg-blue-600 text-white', text: 'Zalo', label: 'Zalo' },
  facebook: { bg: 'bg-indigo-600 text-white', text: 'Facebook', label: 'Facebook' },
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStage, setSelectedStage] = useState('all');
  const [selectedAccount, setSelectedAccount] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const res = await CustomerService.getCustomers();
        setCustomers(res.customers);
      } catch (err) {
        console.error('Failed to load customers', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Filter customers by stage & account & search query
  const filteredCustomers = customers.filter((c) => {
    if (selectedStage !== 'all' && c.pipelineStage !== selectedStage) return false;
    if (selectedAccount !== 'all') {
      const accObj = accountBadges.find((a) => a.id === selectedAccount);
      if (accObj && !c.accountName.includes(accObj.name.replace(' 🔥', ''))) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return c.name.toLowerCase().includes(q) || (c.phone && c.phone.includes(q));
    }
    return true;
  });

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredCustomers.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredCustomers.map((c) => c.id));
    }
  };

  const toggleSelectRow = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  return (
    <>
      <Topbar title="Quản lý khách hàng" />
      <div className="flex-1 overflow-y-auto p-5 space-y-4 select-none bg-slate-50/50">
        {/* Notice Header Banner */}
        <div className="bg-blue-50/70 border border-blue-100/90 rounded-2xl p-3.5 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary-500 text-white flex items-center justify-center font-bold shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-800">Khách hàng</span>
                <span className="text-xs text-slate-500 font-semibold">
                  Tổng {filteredCustomers.length} KH — KH tự xuất hiện khi nhắn vào lần đầu
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                💡 Click thẳng vào Pipeline / Nhãn / NV để sửa nhanh
              </p>
            </div>
          </div>
        </div>

        {/* Pipeline Stage Filter Tabs (Row 1) */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {pipelineStageFilters.map((tab) => {
            const isSelected = selectedStage === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedStage(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                  isSelected
                    ? 'bg-primary-500 text-white border-primary-500 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                {tab.dot && <span className={`w-2 h-2 rounded-full ${tab.dot}`} />}
                <span>{tab.label}</span>
                <span
                  className={`min-w-[18px] h-4.5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Channel / Account Badges (Row 2) */}
        <div className="flex items-center gap-2 flex-wrap">
          {accountBadges.map((acc) => {
            const isSelected = selectedAccount === acc.id;
            return (
              <button
                key={acc.id}
                onClick={() => setSelectedAccount(acc.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-primary-500 text-white border-primary-500 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {acc.avatar ? (
                  <div
                    className={`w-5 h-5 rounded-full ${acc.color} flex items-center justify-center text-white text-[10px] font-extrabold`}
                  >
                    {acc.avatar}
                  </div>
                ) : (
                  <Layers className="w-4 h-4 text-slate-400" />
                )}
                <span>{acc.name}</span>
                {acc.count !== null && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {acc.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Search, Filter Bar & Segment Tag */}
        <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-3 shadow-xs">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-1 min-w-[300px]">
              <div className="relative flex-1 max-w-[420px]">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo tên hoặc số điện thoại..."
                  className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition bg-slate-50/50"
                />
              </div>

              {/* Tag filter selector */}
              <div className="relative">
                <button className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer transition">
                  <Tag className="w-3.5 h-3.5 text-amber-500" />
                  <span>Tất cả nhãn</span>
                </button>
              </div>

              <button className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer flex items-center gap-1.5 shadow-xs">
                <Filter className="w-3.5 h-3.5" /> Lọc
              </button>
            </div>

            {/* Save Segment button */}
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 text-xs font-bold flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-slate-400" /> Đối tượng: Khách VIP (0)
              </span>
              <button className="px-3.5 py-1.5 rounded-xl border border-primary-300 text-primary-600 bg-primary-50 text-xs font-bold hover:bg-primary-500 hover:text-white transition cursor-pointer flex items-center gap-1.5 shadow-2xs">
                <Save className="w-3.5 h-3.5" /> Lưu đối tượng
              </button>
            </div>
          </div>
        </div>

        {/* Customer Data Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1000px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === filteredCustomers.length && filteredCustomers.length > 0}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-4 min-w-[200px]">KHÁCH HÀNG</th>
                  <th className="py-3 px-4">NGUỒN</th>
                  <th className="py-3 px-4">PIPELINE</th>
                  <th className="py-3 px-4">NHÃN</th>
                  <th className="py-3 px-4 min-w-[150px]">TÀI KHOẢN · NV</th>
                  <th className="py-3 px-4">NGÀY TẠO</th>
                  <th className="py-3 px-4 text-right pr-6">THAO TÁC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400 font-medium">
                      Đang tải danh sách khách hàng...
                    </td>
                  </tr>
                ) : filteredCustomers.length > 0 ? (
                  filteredCustomers.map((cust) => {
                    const isSelected = selectedIds.includes(cust.id);
                    const sourceInfo = sourcePill[cust.source] || sourcePill.telegram;

                    return (
                      <tr
                        key={cust.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          isSelected ? 'bg-primary-50/40' : ''
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-3 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectRow(cust.id)}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400 cursor-pointer"
                          />
                        </td>

                        {/* Customer Info */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-full ${
                                cust.color || 'bg-primary-500'
                              } flex items-center justify-center text-white font-extrabold text-xs shrink-0 shadow-2xs`}
                            >
                              {cust.avatar || cust.name.charAt(0)}
                            </div>
                            <div className="flex flex-col min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-800 truncate">{cust.name}</span>
                                {cust.tagBadge && (
                                  <span className="px-1.5 py-0.2 rounded-md bg-slate-100 text-slate-500 text-[10px] font-bold border border-slate-200">
                                    {cust.tagBadge}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-slate-400 font-mono">
                                {cust.phone || 'Chưa có SĐT'}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Source */}
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wide uppercase ${sourceInfo.bg}`}
                          >
                            {sourceInfo.label}
                          </span>
                        </td>

                        {/* Pipeline Stage */}
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-block cursor-pointer hover:opacity-90 transition ${cust.pipelineStageColor}`}
                          >
                            {cust.pipelineStageLabel}
                          </span>
                        </td>

                        {/* Tags */}
                        <td className="py-3 px-4">
                          {cust.tags && cust.tags.length > 0 ? (
                            <div className="flex gap-1 flex-wrap">
                              {cust.tags.map((t, idx) => (
                                <span
                                  key={idx}
                                  className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <button className="text-slate-400 hover:text-primary-500 text-[11px] font-semibold flex items-center gap-0.5 cursor-pointer">
                              + Thêm nhãn
                            </button>
                          )}
                        </td>

                        {/* Account / Assigned Staff */}
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-700">{cust.accountName}</span>
                            <button className="text-[11px] text-slate-400 hover:text-primary-500 font-semibold text-left cursor-pointer">
                              + Gán NV
                            </button>
                          </div>
                        </td>

                        {/* Created Date */}
                        <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                          {cust.createdAt}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-right pr-6">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => (window.location.href = '/dashboard/inbox')}
                              className="w-8 h-8 rounded-lg bg-primary-500 text-white flex items-center justify-center hover:bg-primary-600 transition cursor-pointer shadow-2xs"
                              title="Mở nhắn tin"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </button>
                            <button
                              className="w-8 h-8 rounded-lg border border-slate-200 text-slate-500 flex items-center justify-center hover:bg-slate-50 hover:text-slate-800 transition cursor-pointer"
                              title="Ghi chú"
                            >
                              <FileText className="w-4 h-4" />
                            </button>
                            <button
                              className="w-8 h-8 rounded-lg border border-slate-200 text-slate-500 flex items-center justify-center hover:bg-slate-50 hover:text-slate-800 transition cursor-pointer"
                              title="Xem chi tiết"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400 font-medium">
                      Không tìm thấy khách hàng phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-slate-50/50">
            <span className="text-xs text-slate-500 font-medium">
              {filteredCustomers.length} khách hàng · trang 1/2
            </span>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1 text-xs text-slate-500 font-medium">
                <span>Hiện</span>
                <select className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none">
                  <option value="20">20</option>
                  <option value="50">50</option>
                  <option value="100">100</option>
                </select>
                <span>/ trang</span>
              </div>

              <div className="flex items-center gap-1">
                <button className="w-7 h-7 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-400 hover:bg-slate-50 cursor-pointer disabled:opacity-50">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button className="w-7 h-7 rounded-lg bg-primary-500 text-white font-bold text-xs flex items-center justify-center shadow-2xs">
                  1
                </button>
                <button className="w-7 h-7 rounded-lg border border-slate-200 bg-white font-bold text-xs flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer">
                  2
                </button>
                <button className="w-7 h-7 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\google-business\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { GoogleBusinessService, GoogleLocation, GooglePost } from '@/services/google-business.service';
import {
  Globe, Edit3, Calendar, MapPin, Package, Sparkles, Send, Plus,
  AlertTriangle, Info, HelpCircle, Check, X, Shield, Lock, ExternalLink,
} from 'lucide-react';

export default function GoogleBusinessPage() {
  const [activeTab, setActiveTab] = useState<'create' | 'queue' | 'locations'>('create');
  const [locations, setLocations] = useState<GoogleLocation[]>([]);
  const [posts, setPosts] = useState<GooglePost[]>([]);
  const [loading, setLoading] = useState(true);

  // Form States — Tab 1
  const [selectedLocation, setSelectedLocation] = useState('none');
  const [sourceType, setSourceType] = useState<'product' | 'custom'>('product');
  const [catalogAccount, setCatalogAccount] = useState('none');
  const [intervalMinutes, setIntervalMinutes] = useState(30);
  const [watermarkOption, setWatermarkOption] = useState('none');
  const [scheduleTime, setScheduleTime] = useState('');

  // Accordion States — Tab 3
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isSavedClientIdOpen, setIsSavedClientIdOpen] = useState(true);

  // Connect Modal State
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [clientIdInput, setClientIdInput] = useState('281128295747-3fmadLv8pg.apps.googleusercontent.com');
  const [clientSecretInput, setClientSecretInput] = useState('GOCSPX-xxxxxxxxxxxxx');
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const locs = await GoogleBusinessService.getLocations();
        const pList = await GoogleBusinessService.getPosts();
        setLocations(locs);
        setPosts(pList);
      } catch (err) {
        console.error('Failed to load Google Business data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnecting(true);
    try {
      await GoogleBusinessService.connectLocation({
        clientId: clientIdInput,
        clientSecret: clientSecretInput,
      });

      const mockLocation: GoogleLocation = {
        id: 'loc-' + Date.now(),
        name: 'Trang của Thiện - Google Business Store',
        locationId: 'LOC-125187585',
        clientId: clientIdInput,
        clientSecret: '••••••••••••',
        status: 'connected',
      };
      setLocations([mockLocation, ...locations]);
      setIsConnectModalOpen(false);
      alert('Đã kết nối thành công địa điểm Google Business!');
    } catch (err) {
      console.error(err);
    } finally {
      setConnecting(false);
    }
  };

  return (
    <>
      <Topbar title="Google Business" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Navigation Sub-Tabs Bar */}
        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3">
          <button
            onClick={() => setActiveTab('create')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'create'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Edit3 className="w-4 h-4" /> Đăng bài
          </button>

          <button
            onClick={() => setActiveTab('queue')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'queue'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Calendar className="w-4 h-4" /> Hàng đợi & Lịch
          </button>

          <button
            onClick={() => setActiveTab('locations')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'locations'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <MapPin className="w-4 h-4" /> Địa điểm & Kết nối
          </button>
        </div>

        {/* ================= TAB 1: ĐĂNG BÀI (IMAGE 1) ================= */}
        {activeTab === 'create' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
              <h3 className="font-bold text-base text-slate-800">Đăng bài lên Google Business</h3>

              {/* Notice Alert Banner */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  Chưa kết nối Location nào. Vào tab{' '}
                  <strong
                    onClick={() => setActiveTab('locations')}
                    className="underline text-amber-900 cursor-pointer font-bold"
                  >
                    Cấu hình kết nối
                  </strong>{' '}
                  ➔ bấm <strong>Kết nối Google Business</strong>.
                </span>
              </div>

              {/* Location Selection Dropdown */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Location (Google Business)
                </label>
                <select
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-600 outline-none"
                >
                  <option value="none">— Chưa có Location (cấu hình kết nối trước) —</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.locationId})
                    </option>
                  ))}
                </select>
              </div>

              {/* Source Toggle Pills */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => setSourceType('product')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                    sourceType === 'product'
                      ? 'bg-blue-50 text-primary-600 border-primary-300 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" /> Từ sản phẩm
                </button>

                <button
                  onClick={() => setSourceType('custom')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                    sourceType === 'custom'
                      ? 'bg-blue-50 text-primary-600 border-primary-300 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" /> Tự soạn (ảnh + nội dung)
                </button>
              </div>

              {/* Catalog Dropdown & Pick Product Button */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Nguồn catalog (TK Zalo)</label>
                <div className="flex items-center gap-3">
                  <select
                    value={catalogAccount}
                    onChange={(e) => setCatalogAccount(e.target.value)}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-600 outline-none"
                  >
                    <option value="none">— Chọn nguồn SP —</option>
                    <option value="acc-1">Chí Thiện 🔥 (3 sản phẩm)</option>
                    <option value="acc-2">Nguyen Thi Ha (1 sản phẩm)</option>
                  </select>

                  <button
                    onClick={() => (window.location.href = '/dashboard/products')}
                    className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs flex items-center gap-1.5 shrink-0"
                  >
                    <Package className="w-4 h-4" /> Chọn sản phẩm
                  </button>
                </div>
              </div>

              {/* Drop Container Placeholder */}
              <div className="border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center bg-slate-50/50 space-y-2">
                <Package className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-400 font-medium">
                  Chưa chọn sản phẩm. Bấm <strong>"Chọn sản phẩm"</strong> để thêm — mỗi SP thành 1 bài đăng riêng.
                </p>
              </div>

              {/* Controls Row & Actions */}
              <div className="flex items-center justify-between gap-4 flex-wrap pt-2">
                <button className="px-4 py-2.5 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition cursor-pointer shadow-xs flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-300" /> AI viết caption tất cả
                </button>

                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                      Đặt lịch bài đầu <span className="text-slate-400 font-normal">(trống = đăng ngay)</span>
                    </span>
                    <input
                      type="text"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      placeholder="mm/dd/yyyy --:-- --"
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium outline-none bg-white w-40"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                      Cách nhau (phút)
                    </span>
                    <input
                      type="number"
                      value={intervalMinutes}
                      onChange={(e) => setIntervalMinutes(Number(e.target.value))}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold outline-none bg-white w-20 text-center"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                      💧 Watermark
                    </span>
                    <select
                      value={watermarkOption}
                      onChange={(e) => setWatermarkOption(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 outline-none cursor-pointer"
                    >
                      <option value="none">— Không dùng —</option>
                      <option value="logo">Logo ViChat</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <button className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-600 text-xs font-bold hover:bg-slate-200 transition cursor-pointer">
                    📥 Gửi duyệt tất cả
                  </button>

                  <button className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2">
                    <Send className="w-4 h-4" /> Đăng tất cả
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: HÀNG ĐỢI & LỊCH (IMAGE 2) ================= */}
        {activeTab === 'queue' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Section 1: Hàng đợi duyệt (0) */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-3">
              <div>
                <h4 className="font-bold text-sm text-slate-800">☕ Hàng đợi duyệt (0)</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Bài từ lịch định kỳ có bật "Duyệt trước" nằm ở đây — bấm Đăng để đưa lên Google Business, hoặc Bỏ.
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">ID</th>
                      <th className="py-2.5 px-4">SP</th>
                      <th className="py-2.5 px-4">NỘI DUNG</th>
                      <th className="py-2.5 px-4 text-right pr-6">LÚC</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Không có bài chờ duyệt.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section 2: Lịch đăng định kỳ */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-4">
              <div>
                <h4 className="font-bold text-sm text-slate-800">📅 Lịch đăng định kỳ</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mỗi ngày tới khung giờ, hệ thống tự lấy SP chưa đăng gần đây ➔ (Mẫu hoặc AI caption) ➔ đăng lên Location Google. Chọn "Cần duyệt" để bài vào <strong>Hàng đợi duyệt</strong> (ngay đầu tab này) thay vì đăng thẳng.
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">TÊN</th>
                      <th className="py-2.5 px-4 text-right">GIỜ</th>
                      <th className="py-2.5 px-4 text-right">SP/LẦN</th>
                      <th className="py-2.5 px-4 text-right">CẦN DUYỆT</th>
                      <th className="py-2.5 px-4 text-right">CHẠY GẦN NHẤT</th>
                      <th className="py-2.5 px-4 text-right pr-6">TRẠNG THÁI</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Chưa có lịch nào.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Alert Banner */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  Chưa kết nối Location nào — vào{' '}
                  <strong
                    onClick={() => setActiveTab('locations')}
                    className="underline text-amber-900 cursor-pointer font-bold"
                  >
                    Cấu hình kết nối
                  </strong>{' '}
                  trước khi tạo lịch.
                </span>
              </div>

              <button className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs flex items-center gap-1.5">
                <Plus className="w-4 h-4" /> Tạo lịch
              </button>
            </div>

            {/* Section 3: Bài đã lên lịch (0) */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-3">
              <h4 className="font-bold text-sm text-slate-800">🗓️ Bài đã lên lịch (0)</h4>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">ID</th>
                      <th className="py-2.5 px-4">GIỜ ĐĂNG</th>
                      <th className="py-2.5 px-4">NỘI DUNG</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={3} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Chưa có bài đặt lịch.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section 4: Bài gần đây */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-3">
              <h4 className="font-bold text-sm text-slate-800">Bài gần đây</h4>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">ID</th>
                      <th className="py-2.5 px-4">TRẠNG THÁI</th>
                      <th className="py-2.5 px-4">NỘI DUNG</th>
                      <th className="py-2.5 px-4 text-right pr-6">LÚC</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Chưa có bài nào.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: ĐỊA ĐIỂM & KẾT NỐI (IMAGE 3) ================= */}
        {activeTab === 'locations' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Section 1: 📍 Địa điểm Google Business */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-800">📍 Địa điểm Google Business</h4>

              {/* Blue Count Banner */}
              <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-100 text-primary-700 text-xs font-bold flex items-center gap-2">
                <Info className="w-4 h-4 text-primary-500 shrink-0" />
                <span>Số địa điểm đang dùng: {locations.length}</span>
              </div>

              {/* Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">#</th>
                      <th className="py-2.5 px-4">TÊN ĐỊA ĐIỂM</th>
                      <th className="py-2.5 px-4">LOCATION ID</th>
                      <th className="py-2.5 px-4">CLIENT ID</th>
                      <th className="py-2.5 px-4">CLIENT SECRET</th>
                      <th className="py-2.5 px-4">TRẠNG THÁI</th>
                      <th className="py-2.5 px-4 text-right pr-6">THAO TÁC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {locations.length > 0 ? (
                      locations.map((loc, idx) => (
                        <tr key={loc.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono">{idx + 1}</td>
                          <td className="py-3 px-4 font-bold text-slate-800">{loc.name}</td>
                          <td className="py-3 px-4 font-mono text-blue-600">{loc.locationId}</td>
                          <td className="py-3 px-4 font-mono text-slate-500 truncate max-w-[120px]">
                            {loc.clientId}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-500">{loc.clientSecret}</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px]">
                              ● Đã kết nối
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right pr-6">
                            <button className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold text-[11px]">
                              Ngắt
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-xs text-slate-400 font-medium">
                          Chưa kết nối địa điểm nào — bấm nút bên dưới để thêm.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Connect Button Green */}
              <div className="space-y-1 pt-1">
                <button
                  onClick={() => setIsConnectModalOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-emerald-600/20 flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" /> G+ Kết nối Google Business (đăng nhập Google)
                </button>
                <span className="text-[11px] text-slate-400 block font-medium">
                  ⓘ Bấm ➔ nhập Google Client ID & Secret ➔ đăng nhập Google (chủ địa điểm) ➔ chọn địa điểm ➔ tự hiện trong bảng trên.
                </span>
              </div>
            </div>

            {/* Section 2: ⚙️ Cấu hình kết nối Google Business */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-800">⚙️ Cấu hình kết nối Google Business</h4>

              {/* Yellow Alert Banner */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium leading-relaxed">
                <strong>Điều kiện:</strong> cần Google Cloud project + <strong>bật Business Profile API</strong> + <strong>xin quyền (Google duyệt)</strong> — khác Facebook (FB chỉ dán Page token). Redirect URI khai trong Google:{' '}
                <code className="text-pink-600 font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-amber-200">
                  https://vichat.vn/googlebusiness/callback
                </code>
              </div>

              {/* Accordion Guide 1 */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/50">
                <button
                  onClick={() => setIsGuideOpen(!isGuideOpen)}
                  className="w-full px-4 py-3 text-left text-xs font-bold text-slate-700 flex items-center gap-2 hover:bg-slate-100/70 transition cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4 text-blue-600" />
                  <span>? HDSD: lấy Google Client ID / Secret + cấp quyền (giao diện Google 2025 mới)</span>
                </button>

                {isGuideOpen && (
                  <div className="p-4 border-t border-slate-200 text-xs text-slate-600 space-y-2 leading-relaxed bg-white font-medium">
                    <p>1. Truy cập Google Cloud Console ➔ Tạo dự án mới.</p>
                    <p>2. Bật Google Business Profile API & OAuth 2.0 Client ID.</p>
                    <p>
                      3. Điền Callback Redirect URI:{' '}
                      <code className="text-primary-600 font-mono">
                        https://vichat.vn/googlebusiness/callback
                      </code>
                    </p>
                  </div>
                )}
              </div>

              {/* Accordion Box 2 (Saved Client ID info) */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-blue-50/40">
                <button
                  onClick={() => setIsSavedClientIdOpen(!isSavedClientIdOpen)}
                  className="w-full px-4 py-3 text-left text-xs font-bold text-slate-700 flex items-center gap-2 hover:bg-blue-50/80 transition cursor-pointer"
                >
                  <Info className="w-4 h-4 text-primary-500" />
                  <span>
                    ℹ️ Đã lưu Client ID (<code className="text-blue-600 font-mono">281128295747... +3fmadLv8pg...</code>). Sửa Client ID/Secret hoặc đăng nhập Google ở nút "+ Kết nối Google Business" khối Địa điểm phía trên.
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= MODAL: KẾT NỐI GOOGLE BUSINESS ================= */}
      {isConnectModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[560px] w-full p-6 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Globe className="w-5 h-5 text-emerald-600" /> Kết nối Google Business
              </h3>
              <button
                onClick={() => setIsConnectModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConnectSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Google Client ID *</label>
                <input
                  type="text"
                  required
                  value={clientIdInput}
                  onChange={(e) => setClientIdInput(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-xs outline-none focus:border-primary-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Google Client Secret *</label>
                <input
                  type="text"
                  required
                  value={clientSecretInput}
                  onChange={(e) => setClientSecretInput(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-xs outline-none focus:border-primary-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 leading-snug">
                Sau khi bấm <strong>Xác nhận kết nối</strong>, hệ thống sẽ mở cửa sổ ủy quyền OAuth2 Google để xác nhận địa điểm kinh doanh của bạn.
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsConnectModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={connecting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition cursor-pointer shadow-md shadow-emerald-600/20 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Xác nhận kết nối</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\guides\page.tsx

`typescript
'use client';

import React, { useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  BookOpen, Sparkles, Camera, Users, MessageSquare, Phone, Bell, Zap,
  CheckCircle2, Shield, Bot, Key, Globe, Package, Inbox, BarChart3,
  Search, ChevronRight, HelpCircle, AlertCircle, FileText, ArrowRight,
} from 'lucide-react';

const tocSections = [
  {
    groupTitle: 'GIỚI THIỆU',
    items: [
      { id: 'whats-new', label: '✨ Có gì mới', active: true },
      { id: 'what-it-solves', label: 'Phần mềm giải quyết gì' },
      { id: 'key-features', label: 'Tính năng nổi bật' },
      { id: 'differences', label: 'Điểm khác biệt' },
      { id: 'target-users', label: 'Dành cho ai' },
      { id: 'quick-start', label: 'Bắt đầu trong 5 phút' },
    ],
  },
  {
    groupTitle: 'HƯỚNG DẪN SỬ DỤNG',
    items: [
      { id: 'step-1', label: '1. Đăng nhập & giao diện' },
      { id: 'step-2', label: '2. Tổng quan' },
      { id: 'step-3', label: '3. Liên kết kênh (Zalo · FB · TG)' },
      { id: 'fb-token', label: '🔑 Lấy token Facebook' },
      { id: 'youtube-gmb', label: '▶️ YouTube & Google Business' },
      { id: 'inbox-guide', label: '4. Hộp thư' },
      { id: 'ai-assistant', label: '5. Trợ lý AI' },
      { id: 'order-chat', label: '6. Lên đơn từ chat' },
      { id: 'products-guide', label: '7. Sản phẩm & Thẻ tư vấn' },
      { id: 'customers-guide', label: '8. Khách hàng' },
      { id: 'pipeline-guide', label: '9. Pipeline bán hàng' },
      { id: 'quick-replies-guide', label: '10. Trả lời nhanh, Nhãn, Lịch hẹn' },
      { id: 'scan-guide', label: '📷 Scan tài liệu' },
      { id: 'zalo-groups', label: '👥 Nhóm Zalo & thành viên' },
      { id: 'notifications-guide', label: '🔔 Thông báo' },
      { id: 'personal-settings', label: '15. Cài đặt cá nhân' },
      { id: 'sample-workflow', label: '16. Quy trình mẫu' },
      { id: 'troubleshooting', label: '17. Xử lý sự cố' },
      { id: 'faq', label: '18. Câu hỏi thường gặp' },
    ],
  },
];

const featureCards = [
  {
    icon: Camera,
    iconBg: 'bg-blue-500 text-white',
    badge: 'NEW',
    title: 'Scan tài liệu gửi khách',
    description:
      'Chụp giấy tờ bằng camera ➔ tự nhận mép, ép phẳng, lọc nền trắng như máy scan (giữ dấu đỏ) ➔ ghép nhiều trang thành 1 file PDF gửi thẳng cho khách. File lưu trong thư viện Scan của tổ chức, xem lại/gửi lại bất cứ lúc nào.',
  },
  {
    icon: Users,
    iconBg: 'bg-emerald-500 text-white',
    badge: 'NEW',
    title: 'Thành viên nhóm Zalo',
    description:
      'Panel hội thoại nhóm có mục Thành viên nhóm: xem đủ danh sách, bấm 1 người để nhắn riêng, thêm khách vào nhóm hoặc gỡ thành viên (cần shop là trưởng/phó nhóm). Khách lẻ thì thấy "N nhóm chung" với shop.',
  },
  {
    icon: MessageSquare,
    iconBg: 'bg-purple-500 text-white',
    badge: 'NEW',
    title: 'Bấm trích dẫn ➔ nhảy về tin gốc',
    description:
      'Tin trả lời có khối trích dẫn — bấm vào là tự cuộn tới tin gốc + nhảy sáng (giống Zalo), áp dụng cả Zalo lẫn Telegram. Icon Trả lời và Chuyển tiếp ➔ cũng đổi đúng bộ icon Zalo cho quen mắt.',
  },
  {
    icon: Phone,
    iconBg: 'bg-blue-600 text-white',
    badge: 'NEW',
    title: 'Số điện thoại thông minh hơn',
    description:
      'SĐT trong panel bấm để gọi ngay (kèm nút copy). Số Zalo dạng 84xxx tự chuẩn về 0xxx; tìm kiếm khớp mọi kiểu gõ (có cách, chấm, +84). Cần nhắn số lạ: gõ số vào ➔ "Nhắn tới số này".',
  },
  {
    icon: Bell,
    iconBg: 'bg-amber-500 text-white',
    badge: 'NEW',
    title: 'Thông báo phủ mọi trang',
    description:
      'Tin mới kêu + toast ở mọi trang trong app. Tắt tiếng riêng từng hội thoại hoặc cả tài khoản khi ổn. Tài khoản rớt kết nối lúc nửa đêm ➔ hệ thống tự email cho chủ shop.',
  },
  {
    icon: Zap,
    iconBg: 'bg-amber-400 text-slate-900',
    badge: 'NEW',
    title: 'Mở chat mượt, hết chớp trắng',
    description:
      'Bấm khách ➔ khung chat hiện skeleton mờ chạy ánh sáng trong lúc tải rồi hiện nội dung liền mạch; mạng chập chờn thì trang tự phục hồi, ảnh lỗi tự tải lại. Emoticon Zalo (:...) nay hiện thành emoji thật.',
  },
];

export default function UserGuidePage() {
  const [activeItem, setActiveItem] = useState('whats-new');

  return (
    <>
      <Topbar title="Hướng dẫn sử dụng" />
      <div className="flex-1 overflow-hidden flex select-none bg-slate-50/50">
        {/* Left Table of Contents Sidebar */}
        <div className="w-64 border-r border-slate-200/80 bg-white overflow-y-auto p-4 shrink-0 space-y-5">
          <div className="flex items-center gap-2 font-bold text-xs text-slate-800 border-b border-slate-100 pb-3">
            <BookOpen className="w-4 h-4 text-primary-500" />
            <span>Mục lục</span>
          </div>

          <div className="space-y-4">
            {tocSections.map((sec, idx) => (
              <div key={idx} className="space-y-1.5">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block px-2">
                  {sec.groupTitle}
                </span>

                <div className="space-y-0.5">
                  {sec.items.map((item) => {
                    const isActive = activeItem === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveItem(item.id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center justify-between ${isActive
                            ? 'bg-blue-50 text-primary-600 font-bold'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                          }`}
                      >
                        <span className="truncate">{item.label}</span>
                        {isActive && <ChevronRight className="w-3.5 h-3.5 text-primary-500 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Main Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Main Hero Banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-primary-600 to-indigo-700 text-white p-8 shadow-xl space-y-6">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/15 border border-white/20 backdrop-blur-md text-xs font-bold text-white shadow-2xs">
              <span>Phần mềm CRM bán hàng trên Zalo · có Trợ lý AI</span>
            </div>

            {/* Headline */}
            <div className="space-y-3 max-w-[800px]">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                Bán hàng & chăm sóc khách trên Zalo — gọn trong một màn hình
              </h2>
              <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed font-medium">
                Gộp nhiều tài khoản Zalo cá nhân về một hộp thư chung cho cả đội. <strong>AI tự tư vấn khách bằng tiếng Việt</strong> theo đúng giọng văn & kiến thức sản phẩm của bạn, và <strong>chốt — lên đơn ngay trong khung chat</strong>.
              </p>
            </div>

            {/* Highlights row */}
            <div className="pt-2 border-t border-white/15 flex items-center gap-6 flex-wrap text-xs font-bold text-blue-50">
              <span className="flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-emerald-300" /> Tự lưu trữ — dữ liệu của bạn
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-amber-300" /> Nhiều Zalo · nhiều nhân viên
              </span>
              <span className="flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-purple-300" /> AI tiếng Việt theo shop
              </span>
            </div>
          </div>

          {/* Section: ✨ Có gì mới */}
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" /> Có gì mới
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Các tính năng vừa được bổ sung vào ViChat (VIETNAM CHAT):
              </p>
            </div>

            {/* Feature Cards Grid (2 rows x 3 cols) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {featureCards.map((card, idx) => {
                const IconComponent = card.icon;
                return (
                  <div
                    key={idx}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-primary-300 transition-all space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div
                          className={`w-9 h-9 rounded-xl ${card.iconBg} flex items-center justify-center shadow-xs`}
                        >
                          <IconComponent className="w-4 h-4" />
                        </div>

                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-primary-600 font-extrabold text-[10px] uppercase tracking-wider border border-primary-100">
                          {card.badge}
                        </span>
                      </div>

                      <h4 className="font-bold text-xs text-slate-800">{card.title}</h4>
                      <p className="text-xs text-slate-500 leading-relaxed font-medium">
                        {card.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\inbox\page.tsx

`typescript
'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import {
  Search, CheckCheck, Pin, Image as ImageIcon, FileText, Link2,
  Paperclip, SendHorizontal, Info, Tag as TagIcon, ChevronDown, ChevronUp, Check, Layers, Sparkles, Loader2,
  Volume2, VolumeX, Users, MoreHorizontal, PanelRightClose, PanelRightOpen, Download, ExternalLink, Globe, X,
  WifiOff, QrCode, Lock, AlertTriangle
} from 'lucide-react';
import { ChannelService, ChannelItem } from '@/services/channel.service';
import {
  FrontendInboxService,
  ConversationItem,
  MessageItem,
} from '@/services/inbox.service';

const tagsList = [
  { id: 'quoted', label: 'Đã báo giá', color: 'bg-amber-500' },
  { id: 'closed', label: 'Đã chốt', color: 'bg-emerald-500' },
  { id: 'contacted', label: 'Đã liên hệ', color: 'bg-cyan-500' },
  { id: 'new', label: 'Khách mới', color: 'bg-blue-500' },
  { id: 'lost', label: 'Mất', color: 'bg-red-500' },
  { id: 'vip', label: 'VIP', color: 'bg-purple-500' },
];

const quickReplyChips = ['/camon', '/chao', '/diachi'];

const platformLabel: Record<string, { bg: string; text: string; label: string; color: string }> = {
  zalo: { bg: 'bg-emerald-100', text: 'text-emerald-700', label: 'Zalo', color: 'bg-emerald-500' },
  telegram: { bg: 'bg-sky-100', text: 'text-sky-700', label: 'Telegram', color: 'bg-sky-500' },
  facebook: { bg: 'bg-indigo-100', text: 'text-indigo-700', label: 'Facebook', color: 'bg-indigo-500' },
  fb_official: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Facebook', color: 'bg-blue-500' },
};

export default function InboxPage() {
  const router = useRouter();

  // Accounts / Channels State
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);

  // Conversations State
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingConvs, setLoadingConvs] = useState(true);

  // Messages State
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  // UI Sidebar & Accordion State
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  const [openImages, setOpenImages] = useState(true);
  const [openFiles, setOpenFiles] = useState(true);
  const [openLinks, setOpenLinks] = useState(true);
  const [showAllImages, setShowAllImages] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Tags Popup & Action Menu State
  const [tagDropdownOpen, setTagDropdownOpen] = useState(false);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [actionMenuConvId, setActionMenuConvId] = useState<string | null>(null);
  const [showTagSubmenu, setShowTagSubmenu] = useState(false);

  // Refs
  const accountRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const actionMenuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Cuộn xuống dưới cùng của khung chat
  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior,
      });
    } else if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior });
    }
  }, []);

  // Tải danh sách kênh chat đã kết nối
  const loadChannels = useCallback(async () => {
    try {
      const data = await ChannelService.getChannels();
      setChannels(data);
    } catch (err) {
      console.error('Lỗi khi tải danh sách kênh:', err);
    }
  }, []);

  // Tải danh sách cuộc hội thoại
  const loadConversations = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoadingConvs(true);
    try {
      const data = await FrontendInboxService.getConversations(
        selectedAccountId,
        'all',
        searchQuery,
        activeTab,
      );
      setConversations(data);

      // Tự chọn hội thoại đầu tiên nếu chưa chọn
      setSelectedConvId((prev) => {
        if (!prev && data.length > 0) return data[0].id;
        return prev;
      });
    } catch (err) {
      console.error('Lỗi khi tải cuộc hội thoại:', err);
    } finally {
      if (!isSilent) setLoadingConvs(false);
    }
  }, [selectedAccountId, activeTab, searchQuery]);

  // Tải lịch sử tin nhắn khi chọn hội thoại
  const loadMessages = useCallback(async (convId: string, isSilent = false) => {
    if (!isSilent) setLoadingMessages(true);
    try {
      const data = await FrontendInboxService.getMessages(convId);
      setMessages(data);
    } catch (err) {
      console.error('Lỗi khi tải tin nhắn:', err);
    } finally {
      if (!isSilent) setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    loadChannels();
  }, [loadChannels]);

  useEffect(() => {
    loadConversations(false);
  }, [loadConversations]);

  useEffect(() => {
    if (selectedConvId) {
      loadMessages(selectedConvId, false);
    } else {
      setMessages([]);
    }
  }, [selectedConvId, loadMessages]);

  // Auto scroll xuống tin nhắn dưới cùng khi chọn hội thoại hoặc tin nhắn thay đổi
  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom('auto');
      const timer1 = setTimeout(() => scrollToBottom('smooth'), 100);
      const timer2 = setTimeout(() => scrollToBottom('smooth'), 300);
      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
      };
    }
  }, [messages, selectedConvId, scrollToBottom]);

  // Polling tự động làm mới ngầm (isSilent = true) mỗi 3 giây
  useEffect(() => {
    const interval = setInterval(() => {
      if (selectedConvId) {
        loadMessages(selectedConvId, true);
      }
      loadConversations(true);
    }, 3000);
    return () => clearInterval(interval);
  }, [selectedConvId, loadMessages, loadConversations]);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountDropdownOpen(false);
      }
      if (tagRef.current && !tagRef.current.contains(event.target as Node)) {
        setTagDropdownOpen(false);
      }
      if (actionMenuRef.current && !actionMenuRef.current.contains(event.target as Node)) {
        setActionMenuConvId(null);
        setShowTagSubmenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Xử lý gửi tin nhắn
  const handleSendMessage = async (mediaUrl?: string) => {
    if (!selectedConvId) return;
    const content = messageInput.trim();
    if (!content && !mediaUrl) return;

    setSending(true);
    try {
      const newMsg = await FrontendInboxService.sendMessage(selectedConvId, content, mediaUrl);
      setMessages((prev) => [...prev, newMsg]);
      setMessageInput('');
      loadConversations(true);
      setTimeout(() => scrollToBottom('smooth'), 100);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể gửi tin nhắn');
    } finally {
      setSending(false);
    }
  };

  // Ghim / Bỏ ghim cuộc hội thoại
  const handleTogglePin = async (convId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const updated = await FrontendInboxService.togglePin(convId);
      setConversations((prev) => prev.map((c) => (c.id === convId ? updated : c)));
      setActionMenuConvId(null);
      toast.success(updated.isPinned ? 'Đã ghim hội thoại lên đầu' : 'Đã bỏ ghim hội thoại');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể thay đổi trạng thái ghim');
    }
  };

  // Tắt / Mở nhận tin nhắn từ riêng cuộc hội thoại đó
  const handleToggleMute = async (convId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const updated = await FrontendInboxService.toggleMute(convId);
      setConversations((prev) => prev.map((c) => (c.id === convId ? updated : c)));
      setActionMenuConvId(null);
      if (updated.isMuted) {
        toast.error('Đã TẮT nhận tin nhắn từ đoạn hội thoại này', { icon: '🔇' });
      } else {
        toast.success('Đã MỞ nhận tin nhắn từ đoạn hội thoại này', { icon: '🔊' });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể thay đổi cấu hình nhận tin');
    }
  };

  // Cập nhật nhãn cho cuộc hội thoại
  const handleToggleTagOnConv = async (convId: string, tagId: string) => {
    const conv = conversations.find((c) => c.id === convId);
    if (!conv) return;

    const currentTags = conv.tags || [];
    const newTags = currentTags.includes(tagId)
      ? currentTags.filter((t) => t !== tagId)
      : [...currentTags, tagId];

    try {
      const updated = await FrontendInboxService.updateTags(convId, newTags);
      setConversations((prev) => prev.map((c) => (c.id === convId ? updated : c)));
      toast.success('Đã cập nhật nhãn hội thoại');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể cập nhật nhãn');
    }
  };

  // Xử lý upload file/ảnh lên Cloudflare R2
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedConvId) return;

    setUploadingFile(true);
    const toastId = toast.loading('Đang tải file lên Cloudflare R2...');
    try {
      const res = await FrontendInboxService.uploadMedia(file);
      await handleSendMessage(res.mediaUrl);
      toast.success('Đã gửi file thành công', { id: toastId });
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tải file lên Cloudflare R2', { id: toastId });
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const selectedAccount = selectedAccountId === 'all'
    ? { id: 'all', name: 'Tất cả tài khoản', platform: 'all', count: channels.length, avatar: null, isConnected: true }
    : channels.find((c) => c.id === selectedAccountId) || { id: 'all', name: 'Tất cả tài khoản', platform: 'all', count: channels.length, avatar: null, isConnected: true };

  const isSelectedAccountDisconnected = selectedAccountId !== 'all' && (selectedAccount as any).isConnected === false;

  const selectedConvData = conversations.find((c) => c.id === selectedConvId);
  const selectedConvChannel = selectedConvData ? channels.find((c) => c.id === selectedConvData.channelId) : null;
  const isSelectedConvDisconnected = selectedConvChannel ? selectedConvChannel.isConnected === false : isSelectedAccountDisconnected;

  const handleReconnectFromInbox = (ch?: any) => {
    const targetChannel = ch || selectedConvChannel || (selectedAccount as any);
    if (targetChannel && (targetChannel.platform === 'facebook' || targetChannel.platform === 'fb_official')) {
      router.push('/dashboard/settings/facebook');
    } else {
      router.push('/dashboard/settings/channels');
    }
  };

  // Phân loại đính kèm theo kiểu Zalo (Ảnh/Video, File, Link)
  const imageMessages = messages.filter((m) => {
    if (!m.mediaUrl) return false;
    return (
      /\.(jpg|jpeg|png|gif|webp|svg)/i.test(m.mediaUrl) ||
      m.contentType === 'image' ||
      m.mediaUrl.includes('r2.dev') ||
      m.mediaUrl.includes('/api/v1/inbox/media')
    );
  });

  const fileMessages = messages.filter((m) => {
    if (!m.mediaUrl) return false;
    return !/\.(jpg|jpeg|png|gif|webp|svg)/i.test(m.mediaUrl) && m.contentType !== 'image';
  });

  const extractedLinks = messages.flatMap((m) => {
    if (!m.content) return [];
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const matches = m.content.match(urlRegex);
    if (!matches) return [];
    return matches.map((url) => {
      let domain = url;
      try {
        domain = new URL(url).hostname;
      } catch (e) {}
      return {
        id: `${m.id}_${url}`,
        url,
        domain,
        createdAt: m.createdAt,
        senderName: m.senderName,
      };
    });
  });

  const filteredConversations = conversations.filter((conv) => {
    // 1. Lọc theo Tab (Tất cả, Chưa đọc, Ghim, Nhóm)
    if (activeTab === 'unread' && conv.unreadCount <= 0) return false;
    if (activeTab === 'pinned' && !conv.isPinned) return false;
    if (activeTab === 'group' && !conv.isGroup) return false;

    // 2. Lọc theo Nhãn (Tags)
    if (selectedTagIds.length > 0) {
      const convTags = conv.tags || [];
      if (!selectedTagIds.some((t) => convTags.includes(t))) return false;
    }

    return true;
  });

  const tabs = [
    { id: 'all', label: 'Tất cả' },
    { id: 'unread', label: 'Chưa đọc' },
    { id: 'pinned', label: 'Ghim' },
    { id: 'group', label: 'Nhóm' },
  ];

  return (
    <>
      <Topbar title="Hộp thư" />
      <div className="flex flex-1 overflow-hidden">
        {/* Lightbox Modal Preview Ảnh */}
        {previewImage && (
          <div
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150"
            onClick={() => setPreviewImage(null)}
          >
            <div className="relative max-w-4xl max-h-[90vh] flex flex-col items-center">
              <button
                onClick={() => setPreviewImage(null)}
                className="absolute -top-11 right-0 text-white hover:text-slate-300 font-bold text-xs bg-slate-800/90 px-3.5 py-1.5 rounded-full cursor-pointer flex items-center gap-1 shadow-md"
              >
                <X className="w-4 h-4" /> Đóng
              </button>
              <img
                src={previewImage}
                alt="Preview"
                className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl border border-slate-700/50"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>
        )}

        {/* Hidden File Input for R2 Upload */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.zip"
        />

        {/* Left — Conversation List */}
        <div className="w-[320px] border-r border-slate-200 flex flex-col bg-white shrink-0 select-none">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <span className="font-bold text-sm text-slate-800">
              Hộp thư <span className="text-slate-400 font-medium">({filteredConversations.length})</span>
            </span>
            <div className="flex gap-1">
              <button
                onClick={() => {
                  loadConversations(false);
                  toast.success('Đã làm mới danh sách hội thoại');
                }}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"
                title="Làm mới"
              >
                <CheckCheck className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Search bar */}
          <div className="px-3 py-2 border-b border-slate-100">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm hội thoại..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100 transition"
              />
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-1 px-3 py-2 border-b border-slate-100">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 py-1 rounded-full text-[12px] font-semibold cursor-pointer transition ${
                  activeTab === tab.id
                    ? 'bg-primary-500 text-white shadow-xs'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tag Filter Popup Menu */}
          <div className="px-3 py-2 border-b border-slate-100 relative" ref={tagRef}>
            <button
              onClick={() => setTagDropdownOpen(!tagDropdownOpen)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold cursor-pointer transition ${
                selectedTagIds.length > 0
                  ? 'border-primary-400 bg-primary-50 text-primary-600'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <TagIcon className="w-3.5 h-3.5 text-amber-500" />
              <span>
                {selectedTagIds.length > 0 ? `Lọc nhãn (${selectedTagIds.length})` : 'Nhãn lọc...'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {tagDropdownOpen && (
              <div className="absolute left-3 top-10 w-[220px] bg-white rounded-xl shadow-xl border border-slate-200 p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="space-y-1 max-h-52 overflow-y-auto">
                  {tagsList.map((tag) => {
                    const isChecked = selectedTagIds.includes(tag.id);
                    return (
                      <label
                        key={tag.id}
                        onClick={() => {
                          if (isChecked) {
                            setSelectedTagIds(selectedTagIds.filter((t) => t !== tag.id));
                          } else {
                            setSelectedTagIds([...selectedTagIds, tag.id]);
                          }
                        }}
                        className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-slate-50 cursor-pointer text-xs font-semibold text-slate-700 transition"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="w-3.5 h-3.5 rounded border-slate-300 text-primary-500 focus:ring-primary-400 cursor-pointer"
                        />
                        <span className={`w-2.5 h-2.5 rounded-full ${tag.color} shrink-0`} />
                        <span className="flex-1 truncate">{tag.label}</span>
                      </label>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between pt-2 mt-2 border-t border-slate-100 px-1">
                  <button
                    onClick={() => setSelectedTagIds([])}
                    className="text-xs font-semibold text-primary-500 hover:underline cursor-pointer"
                  >
                    Bỏ lọc
                  </button>
                  <button
                    onClick={() => setTagDropdownOpen(false)}
                    className="px-3 py-1 bg-primary-500 text-white rounded-lg text-xs font-bold hover:bg-primary-600 transition cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Account Selector Bar & Dropdown */}
          <div className="p-3 border-b border-slate-100 relative" ref={accountRef}>
            <div
              onClick={() => setAccountDropdownOpen(!accountDropdownOpen)}
              className="flex items-center justify-between p-2.5 rounded-xl border border-primary-200 bg-primary-50/50 hover:bg-primary-50 cursor-pointer transition shadow-2xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {(selectedAccount as any).avatarUrl ? (
                  <img
                    src={(selectedAccount as any).avatarUrl}
                    alt={selectedAccount.name}
                    className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-primary-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                    {selectedAccount.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-xs text-slate-800 truncate">
                    {selectedAccount.name}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {selectedAccountId === 'all' ? `Kênh: ${channels.length}` : (selectedAccount as any).platform}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {(selectedAccount as any).isConnected === false && (
                  <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-600 font-bold text-[10px] border border-red-200">
                    Mất kết nối
                  </span>
                )}
                <ChevronDown className="w-4 h-4 text-primary-500" />
              </div>
            </div>

            {/* Banner Cảnh báo mất kết nối nếu chọn tài khoản disconnected */}
            {isSelectedAccountDisconnected && (
              <div className="mt-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-medium space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-amber-800">
                  <WifiOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Tài khoản đã mất kết nối</span>
                </div>
                <p className="text-[11px] text-amber-700 leading-tight">
                  Phiên đăng nhập của kênh này đã hết hạn. Vui lòng kết nối lại để tiếp tục xem hội thoại & gửi tin nhắn.
                </p>
                <button
                  onClick={() => handleReconnectFromInbox()}
                  className="w-full py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] cursor-pointer shadow-xs transition flex items-center justify-center gap-1"
                >
                  <QrCode className="w-3.5 h-3.5" /> Kết nối lại ngay
                </button>
              </div>
            )}

            {/* Account Selector Popup Dropdown */}
            {accountDropdownOpen && (
              <div className="absolute left-3 right-3 top-16 bg-white rounded-xl shadow-xl border border-slate-200 p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="space-y-1 max-h-60 overflow-y-auto">
                  <div
                    onClick={() => {
                      setSelectedAccountId('all');
                      setAccountDropdownOpen(false);
                    }}
                    className={`flex items-center justify-between p-2.5 rounded-lg cursor-pointer transition ${
                      selectedAccountId === 'all'
                        ? 'bg-primary-50 text-primary-600 font-bold'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 shrink-0">
                        <Layers className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-bold truncate">Tất cả tài khoản</span>
                    </div>
                    {selectedAccountId === 'all' && (
                      <Check className="w-4 h-4 text-primary-500" strokeWidth={2.5} />
                    )}
                  </div>

                  {channels.map((acc) => {
                    const isSelected = selectedAccountId === acc.id;
                    const pf = platformLabel[acc.platform] || {
                      bg: 'bg-slate-100',
                      text: 'text-slate-700',
                      label: acc.platform,
                      color: 'bg-slate-500',
                    };

                    return (
                      <div
                        key={acc.id}
                        onClick={() => {
                          setSelectedAccountId(acc.id);
                          setAccountDropdownOpen(false);
                        }}
                        className={`flex items-center justify-between p-2.5 rounded-lg cursor-pointer transition ${
                          isSelected
                            ? 'bg-primary-50 text-primary-600 font-bold'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {acc.avatarUrl ? (
                            <img
                              src={acc.avatarUrl}
                              alt={acc.name}
                              className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200"
                            />
                          ) : (
                            <div
                              className={`w-7 h-7 rounded-full ${pf.color} flex items-center justify-center text-white text-xs font-bold shrink-0`}
                            >
                              {acc.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-bold truncate">{acc.name}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{acc.uid}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {!acc.isConnected && (
                            <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-600 font-bold text-[10px] border border-red-200">
                              Mất kết nối
                            </span>
                          )}
                          <span className={`${pf.bg} ${pf.text} text-[9px] font-bold px-1.5 py-0.5 rounded`}>
                            {pf.label}
                          </span>
                          {isSelected && (
                            <Check className="w-4 h-4 text-primary-500" strokeWidth={2.5} />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Conversation List Items */}
          <div className="flex-1 overflow-y-auto">
            {loadingConvs && filteredConversations.length === 0 ? (
              <div className="flex items-center justify-center py-10 text-slate-400 gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
                <span className="text-xs">Đang tải hội thoại...</span>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="text-center py-12 text-slate-400 px-4">
                <p className="text-xs font-semibold text-slate-600">Chưa có hội thoại nào</p>
                <p className="text-[11px] text-slate-400 mt-1">Khi khách nhắn tin đến Zalo/Telegram, cuộc hội thoại sẽ tự động xuất hiện ở đây.</p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const pf = platformLabel[conv.platform] || {
                  bg: 'bg-slate-100',
                  text: 'text-slate-700',
                  label: conv.platform,
                  color: 'bg-slate-500',
                };
                const title = conv.customer?.name || conv.title || (conv.isGroup ? 'Nhóm Chat' : 'Khách hàng');
                const avatarUrl = conv.customer?.avatarUrl;
                const avatarLetter = title.charAt(0).toUpperCase();
                const isMenuOpen = actionMenuConvId === conv.id;

                return (
                  <div
                    key={conv.id}
                    onClick={() => {
                      setSelectedConvId(conv.id);
                      setTimeout(() => scrollToBottom('auto'), 50);
                    }}
                    className={`flex items-start gap-2.5 px-3 py-2.5 cursor-pointer transition border-l-3 group relative ${
                      selectedConvId === conv.id
                        ? 'bg-primary-50/80 border-l-primary-500'
                        : 'border-l-transparent hover:bg-slate-50'
                    }`}
                  >
                    {/* Avatar (Group vs Private) */}
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={title}
                        className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 shadow-2xs"
                      />
                    ) : (
                      <div
                        className={`w-9 h-9 rounded-full ${
                          conv.isGroup ? 'bg-violet-600' : pf.color
                        } flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-2xs`}
                      >
                        {conv.isGroup ? <Users className="w-4 h-4" /> : avatarLetter}
                      </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-slate-800 truncate">{title}</span>
                        {conv.isGroup && (
                          <span className="px-1.5 py-0.2 rounded bg-violet-100 text-violet-700 text-[9px] font-bold shrink-0">
                            Nhóm
                          </span>
                        )}
                        {conv.isMuted && (
                          <span title="Đang tắt nhận tin">
                            <VolumeX className="w-3 h-3 text-red-400 shrink-0" />
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 truncate">{conv.lastMessageText || 'Chưa có tin nhắn'}</p>

                      {/* Platform & Tags badges */}
                      <div className="flex items-center gap-1 mt-1 flex-wrap">
                        <span className={`${pf.bg} ${pf.text} text-[9px] font-semibold px-1.5 py-0.5 rounded`}>
                          {pf.label}
                        </span>
                        {(conv.tags || []).map((tagId) => {
                          const tagObj = tagsList.find((t) => t.id === tagId);
                          return tagObj ? (
                            <span
                              key={tagId}
                              className={`w-2 h-2 rounded-full ${tagObj.color}`}
                              title={tagObj.label}
                            />
                          ) : null;
                        })}
                      </div>
                    </div>

                    {/* Right Side: Timestamp, Pin Icon & 3-Dots Action Menu */}
                    <div className="flex flex-col items-end gap-1 shrink-0 relative">
                      <div className="flex items-center gap-1">
                        {conv.isPinned && <Pin className="w-3 h-3 text-primary-500 fill-primary-500" />}
                        <span className="text-[10px] text-slate-400">
                          {conv.lastMessageAt ? new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                      </div>

                      {conv.unreadCount > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                          {conv.unreadCount}
                        </span>
                      )}

                      {/* 3-Dots Action Button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActionMenuConvId(isMenuOpen ? null : conv.id);
                          setShowTagSubmenu(false);
                        }}
                        className={`w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:bg-slate-200 transition ${
                          isMenuOpen ? 'bg-slate-200 text-slate-700' : 'opacity-0 group-hover:opacity-100'
                        }`}
                        title="Tùy chọn"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>

                      {/* Action Menu Popup */}
                      {isMenuOpen && (
                        <div
                          ref={actionMenuRef}
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 top-8 w-44 bg-white rounded-xl shadow-xl border border-slate-200 p-1 z-50 animate-in fade-in zoom-in-95 duration-100 text-xs font-semibold text-slate-700"
                        >
                          <button
                            onClick={() => handleTogglePin(conv.id)}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 text-left transition cursor-pointer"
                          >
                            <Pin className="w-3.5 h-3.5 text-primary-500" />
                            <span>{conv.isPinned ? 'Bỏ ghim' : 'Ghim hội thoại'}</span>
                          </button>

                          <button
                            onClick={() => handleToggleMute(conv.id)}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 text-left transition cursor-pointer"
                          >
                            {conv.isMuted ? (
                              <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <VolumeX className="w-3.5 h-3.5 text-red-500" />
                            )}
                            <span>{conv.isMuted ? 'Mở nhận tin' : 'Tắt nhận tin'}</span>
                          </button>

                          <div className="relative">
                            <button
                              onClick={() => setShowTagSubmenu(!showTagSubmenu)}
                              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-100 text-left transition cursor-pointer"
                            >
                              <div className="flex items-center gap-2">
                                <TagIcon className="w-3.5 h-3.5 text-amber-500" />
                                <span>Gán nhãn</span>
                              </div>
                              <ChevronDown className="w-3 h-3 text-slate-400" />
                            </button>

                            {/* Submenu choose tags */}
                            {showTagSubmenu && (
                              <div className="p-1.5 border-t border-slate-100 space-y-1 bg-slate-50 rounded-b-lg">
                                {tagsList.map((tag) => {
                                  const isTagged = (conv.tags || []).includes(tag.id);
                                  return (
                                    <div
                                      key={tag.id}
                                      onClick={() => handleToggleTagOnConv(conv.id, tag.id)}
                                      className="flex items-center gap-2 px-2 py-1 rounded hover:bg-slate-200/60 cursor-pointer"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={isTagged}
                                        onChange={() => {}}
                                        className="w-3 h-3 rounded border-slate-300 text-primary-500 cursor-pointer"
                                      />
                                      <span className={`w-2 h-2 rounded-full ${tag.color}`} />
                                      <span className="text-[11px] font-medium">{tag.label}</span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Center — Chat Screen */}
        <div className="flex-1 flex flex-col bg-slate-50 min-w-0 relative">
          {/* Overlay khóa màn hình chat khi tài khoản bị Mất kết nối (Disconnected) */}
          {isSelectedConvDisconnected && (
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] z-30 flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-150">
              <div className="bg-white rounded-2xl p-6 max-w-sm shadow-xl space-y-4 border border-slate-200">
                <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-inner">
                  <WifiOff className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-slate-800 text-base">Tài khoản đã mất kết nối</h4>
                <p className="text-xs text-slate-500 leading-relaxed font-medium">
                  Kênh <strong>{selectedConvChannel?.name || selectedAccount.name}</strong> đã bị đăng xuất hoặc hết phiên làm việc. Bạn không thể truy cập hội thoại hoặc gửi phản hồi lúc này.
                </p>
                <button
                  onClick={() => handleReconnectFromInbox(selectedConvChannel || selectedAccount)}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs cursor-pointer shadow-xs transition flex items-center justify-center gap-1.5"
                >
                  <QrCode className="w-4 h-4" /> Kết nối lại tài khoản ngay
                </button>
              </div>
            </div>
          )}
          {/* Chat Header */}
          <div className="flex items-center justify-between px-5 py-2.5 bg-white border-b border-slate-200">
            {selectedConvData ? (
              <div className="flex items-center gap-3">
                {selectedConvData.customer?.avatarUrl ? (
                  <img
                    src={selectedConvData.customer.avatarUrl}
                    alt={selectedConvData.title || ''}
                    className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200"
                  />
                ) : (
                  <div
                    className={`w-9 h-9 rounded-full ${
                      selectedConvData.isGroup ? 'bg-violet-600' : 'bg-primary-500'
                    } flex items-center justify-center text-white text-sm font-bold`}
                  >
                    {selectedConvData.isGroup ? <Users className="w-4 h-4" /> : (selectedConvData.customer?.name || selectedConvData.title || 'K').charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-800">
                      {selectedConvData.customer?.name || selectedConvData.title || (selectedConvData.isGroup ? 'Nhóm Chat' : 'Khách hàng')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-primary-50 text-primary-600 text-[10px] font-bold">
                      {selectedConvData.platform}
                    </span>
                    {selectedConvData.isGroup && (
                      <span className="px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 text-[10px] font-bold flex items-center gap-1">
                        <Users className="w-3 h-3" /> Nhóm Chat
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm font-semibold text-slate-500">Chọn cuộc hội thoại để bắt đầu chat</div>
            )}

            {selectedConvData && (
              <div className="flex items-center gap-2">
                {/* Nút Bật/Tắt nhận tin nhắn riêng cho đoạn hội thoại */}
                <button
                  onClick={() => handleToggleMute(selectedConvData.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
                    selectedConvData.isMuted
                      ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                  }`}
                  title={selectedConvData.isMuted ? 'Bấm để MỞ lại nhận tin nhắn từ đoạn hội thoại này' : 'Bấm để TẮT nhận tin nhắn từ đoạn hội thoại này'}
                >
                  {selectedConvData.isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-500" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-600" />}
                  {selectedConvData.isMuted ? 'Tắt nhận tin' : 'Đang mở nhận tin'}
                </button>

                {/* Nút Đóng / Mở Khung thông tin hội thoại */}
                <button
                  onClick={() => setShowRightSidebar(!showRightSidebar)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
                    showRightSidebar
                      ? 'bg-primary-50 text-primary-600 border-primary-200 hover:bg-primary-100'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                  title={showRightSidebar ? 'Thu gọn khung thông tin hội thoại' : 'Mở rộng khung thông tin hội thoại'}
                >
                  {showRightSidebar ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{showRightSidebar ? 'Ẩn thông tin' : 'Hiện thông tin'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Messages Area — Modern Compact Chat Bubbles */}
          <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-5 space-y-3">
            {loadingMessages && messages.length === 0 ? (
              <div className="flex items-center justify-center py-12 text-slate-400 gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
                <span className="text-xs">Đang tải lịch sử tin nhắn...</span>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <Sparkles className="w-10 h-10 text-slate-300 stroke-[1.5] mb-2" />
                <p className="text-sm font-medium text-slate-600">Chưa có tin nhắn nào</p>
                <p className="text-xs text-slate-400">Gửi tin nhắn đầu tiên cho khách hàng bên dưới.</p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.direction === 'outbound' ? 'items-end ml-auto' : 'items-start mr-auto'} max-w-[70%] space-y-1`}
                >
                  {/* Sender Name & Timestamp Header */}
                  <div className="text-[10px] text-slate-400 px-1 italic flex items-center gap-1.5">
                    {msg.senderName && msg.direction === 'inbound' && (
                      <span className="font-bold text-slate-700 not-italic">{msg.senderName}</span>
                    )}
                    <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>

                  {/* Media Attachment */}
                  {msg.mediaUrl && (
                    <img
                      src={msg.mediaUrl}
                      alt="Media Attachment"
                      onLoad={() => scrollToBottom('smooth')}
                      className="max-w-xs max-h-60 rounded-2xl object-cover border border-slate-200 shadow-xs cursor-pointer hover:opacity-95 transition"
                      onClick={() => setPreviewImage(msg.mediaUrl!)}
                    />
                  )}

                  {/* Text Bubble - Compact & Beautiful */}
                  {msg.content && msg.content.trim() !== '' && msg.content !== '[File/Hình ảnh]' && msg.content !== '[Hình ảnh/File]' && (
                    <div
                      className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-line break-words w-fit max-w-full shadow-2xs ${
                        msg.direction === 'outbound'
                          ? 'bg-primary-600 text-white rounded-br-xs font-normal'
                          : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-xs font-normal'
                      }`}
                    >
                      {msg.content}
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Reply Chips */}
          <div className="flex gap-2 px-5 pt-2">
            {quickReplyChips.map((chip, i) => (
              <button
                key={i}
                onClick={() => setMessageInput(chip)}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-primary-50 text-primary-600 border border-primary-200 hover:bg-primary-500 hover:text-white transition cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Message Input Box */}
          <div className="px-5 py-3 bg-white border-t border-slate-200">
            <div className="flex gap-1 mb-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingFile || isSelectedConvDisconnected}
                className="w-7 h-7 rounded flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer transition disabled:opacity-40"
                title="Đính kèm Ảnh/File (Upload lên Cloudflare R2)"
              >
                {uploadingFile ? <Loader2 className="w-4 h-4 animate-spin text-primary-500" /> : <Paperclip className="w-4 h-4 text-slate-500" />}
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingFile || isSelectedConvDisconnected}
                className="w-7 h-7 rounded flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer transition disabled:opacity-40"
                title="Gửi hình ảnh"
              >
                <ImageIcon className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="flex gap-2 items-center">
              <input
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (!isSelectedConvDisconnected) handleSendMessage();
                  }
                }}
                disabled={!selectedConvId || sending || isSelectedConvDisconnected}
                placeholder={
                  isSelectedConvDisconnected
                    ? 'Tài khoản đã mất kết nối — Vui lòng kết nối lại để gửi tin nhắn...'
                    : selectedConvId
                    ? 'Nhập tin nhắn... (Enter để gửi)'
                    : 'Chọn một cuộc hội thoại để chat'
                }
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition disabled:opacity-50"
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={!selectedConvId || sending || isSelectedConvDisconnected || (!messageInput.trim() && !uploadingFile)}
                className="w-10 h-10 rounded-full bg-primary-500 text-white flex items-center justify-center hover:bg-primary-600 transition cursor-pointer shadow-md disabled:opacity-40"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <SendHorizontal className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Right — Customer Info Sidebar (Có thể bật/tắt đóng mở) */}
        {showRightSidebar && (
          <div className="w-[300px] border-l border-slate-200 bg-white shrink-0 overflow-y-auto animate-in slide-in-from-right duration-200">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <span className="font-bold text-xs text-slate-800">Thông tin hội thoại</span>
              <button
                onClick={() => setShowRightSidebar(false)}
                className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"
                title="Đóng thông tin"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedConvData ? (
              <>
                {/* Header Info */}
                <div className="flex flex-col items-center py-5 border-b border-slate-100 px-4">
                  {selectedConvData.customer?.avatarUrl ? (
                    <img
                      src={selectedConvData.customer.avatarUrl}
                      alt={selectedConvData.title || ''}
                      className="w-16 h-16 rounded-full object-cover border border-slate-200 shadow-sm"
                    />
                  ) : (
                    <div
                      className={`w-16 h-16 rounded-full ${
                        selectedConvData.isGroup ? 'bg-violet-600' : 'bg-primary-500'
                      } flex items-center justify-center text-white text-xl font-bold`}
                    >
                      {selectedConvData.isGroup ? <Users className="w-8 h-8" /> : (selectedConvData.customer?.name || selectedConvData.title || 'K').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <h3 className="font-bold text-sm text-slate-800 mt-2.5 text-center">
                    {selectedConvData.customer?.name || selectedConvData.title || (selectedConvData.isGroup ? 'Nhóm Chat' : 'Khách hàng')}
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold mt-1">
                    Nền tảng: {selectedConvData.platform} {selectedConvData.isGroup ? '(Nhóm)' : '(Cá nhân)'}
                  </span>
                </div>

                {/* Tag Assignment Box */}
                <div className="p-4 border-b border-slate-100 space-y-2">
                  <p className="text-xs font-bold text-slate-700">Nhãn cuộc hội thoại:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {tagsList.map((tag) => {
                      const isSelected = (selectedConvData.tags || []).includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          onClick={() => handleToggleTagOnConv(selectedConvData.id, tag.id)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 border ${
                            isSelected
                              ? 'bg-slate-800 text-white border-slate-800 shadow-2xs'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${tag.color}`} />
                          {tag.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Accordion Zalo-Style Attachments (Ảnh/Video, File, Link) */}
                <div className="divide-y divide-slate-100">
                  {/* 1. Accordion Ảnh/Video */}
                  <div className="p-3.5">
                    <button
                      onClick={() => setOpenImages(!openImages)}
                      className="w-full flex items-center justify-between text-xs font-bold text-slate-700 hover:text-slate-900 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-violet-500" />
                        <span>Ảnh / Video</span>
                        <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">
                          {imageMessages.length}
                        </span>
                      </div>
                      {openImages ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    </button>

                    {openImages && (
                      <div className="mt-2.5">
                        {imageMessages.length === 0 ? (
                          <p className="text-[11px] text-slate-400 italic py-1">Chưa có ảnh/video nào</p>
                        ) : (
                          <>
                            <div className="grid grid-cols-4 gap-1.5">
                              {(showAllImages ? imageMessages : imageMessages.slice(0, 8)).map((imgMsg) => (
                                <img
                                  key={imgMsg.id}
                                  src={imgMsg.mediaUrl!}
                                  alt="Attachment"
                                  onClick={() => setPreviewImage(imgMsg.mediaUrl!)}
                                  className="w-full h-14 object-cover rounded-lg border border-slate-200 cursor-pointer hover:opacity-80 transition shadow-2xs"
                                />
                              ))}
                            </div>
                            {imageMessages.length > 8 && (
                              <button
                                onClick={() => setShowAllImages(!showAllImages)}
                                className="w-full py-1 text-center text-[11px] font-bold text-primary-600 hover:bg-primary-50 rounded-lg transition mt-2 cursor-pointer"
                              >
                                {showAllImages ? 'Thu gọn' : `Xem tất cả (${imageMessages.length})`}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 2. Accordion File đính kèm */}
                  <div className="p-3.5">
                    <button
                      onClick={() => setOpenFiles(!openFiles)}
                      className="w-full flex items-center justify-between text-xs font-bold text-slate-700 hover:text-slate-900 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-sky-500" />
                        <span>File đính kèm</span>
                        <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">
                          {fileMessages.length}
                        </span>
                      </div>
                      {openFiles ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    </button>

                    {openFiles && (
                      <div className="mt-2.5">
                        {fileMessages.length === 0 ? (
                          <p className="text-[11px] text-slate-400 italic py-1">Chưa có file đính kèm nào</p>
                        ) : (
                          <div className="space-y-1.5">
                            {fileMessages.map((fileMsg) => {
                              const fileName = fileMsg.mediaUrl?.split('/').pop() || 'File đính kèm';
                              const ext = fileName.split('.').pop()?.toUpperCase() || 'FILE';
                              return (
                                <div key={fileMsg.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/70 hover:bg-slate-100 transition">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="px-1.5 py-0.5 rounded bg-primary-100 text-primary-700 text-[9px] font-extrabold shrink-0">
                                      {ext}
                                    </span>
                                    <span className="text-[11px] font-semibold text-slate-700 truncate" title={fileName}>
                                      {fileName}
                                    </span>
                                  </div>
                                  <a
                                    href={fileMsg.mediaUrl!}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1 text-slate-400 hover:text-primary-600 transition shrink-0"
                                    title="Tải xuống"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </a>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 3. Accordion Link liên kết */}
                  <div className="p-3.5">
                    <button
                      onClick={() => setOpenLinks(!openLinks)}
                      className="w-full flex items-center justify-between text-xs font-bold text-slate-700 hover:text-slate-900 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Link2 className="w-4 h-4 text-emerald-500" />
                        <span>Link liên kết</span>
                        <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">
                          {extractedLinks.length}
                        </span>
                      </div>
                      {openLinks ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    </button>

                    {openLinks && (
                      <div className="mt-2.5">
                        {extractedLinks.length === 0 ? (
                          <p className="text-[11px] text-slate-400 italic py-1">Chưa có link nào</p>
                        ) : (
                          <div className="space-y-1.5">
                            {extractedLinks.map((linkItem) => (
                              <a
                                key={linkItem.id}
                                href={linkItem.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/70 hover:bg-primary-50 transition group"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <Globe className="w-3.5 h-3.5 text-slate-400 group-hover:text-primary-500 shrink-0" />
                                  <div className="flex flex-col min-w-0">
                                    <span className="text-[11px] font-bold text-slate-800 truncate group-hover:text-primary-600">
                                      {linkItem.domain}
                                    </span>
                                    <span className="text-[9px] text-slate-400 truncate">{linkItem.url}</span>
                                  </div>
                                </div>
                                <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-primary-500 shrink-0" />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-10 text-slate-400 px-4">
                <Info className="w-8 h-8 text-slate-300 mx-auto mb-1 stroke-[1.5]" />
                <p className="text-xs font-semibold text-slate-600">Chưa chọn hội thoại</p>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\pipeline\page.tsx

`typescript
'use client';

import React, { useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import { Search, MessageCircle, Eye, ClipboardList, GripVertical } from 'lucide-react';

interface CustomerCard {
  id: string;
  name: string;
  status: string;
  avatar?: string;
  color: string;
}

interface StageColumn {
  id: string;
  name: string;
  color: string;
  dotColor: string;
  countBg: string;
  customers: CustomerCard[];
}

const initialStages: StageColumn[] = [
  {
    id: 'new',
    name: 'Mới',
    color: 'border-t-blue-500',
    dotColor: 'bg-blue-500',
    countBg: 'bg-blue-50 text-blue-600',
    customers: [
      { id: 'c-1', name: 'Nguyễn Thị Kim Linh', status: 'Chưa định giá', color: 'bg-pink-500' },
      { id: 'c-2', name: 'Nguyễn Thanh Nhàn', status: 'Chưa định giá', color: 'bg-violet-500' },
      { id: 'c-3', name: 'Quỳnh Hương', status: 'Chưa định giá', color: 'bg-emerald-500' },
      { id: 'c-4', name: 'Nghiêm Chí Thiện', status: 'Chưa định giá', color: 'bg-amber-500' },
      { id: 'c-5', name: 'Anh My', status: 'Chưa định giá', color: 'bg-blue-500' },
      { id: 'c-6', name: 'Hạ Vy', status: 'Chưa định giá', color: 'bg-red-500' },
    ],
  },
  {
    id: 'contacted',
    name: 'Đã liên hệ',
    color: 'border-t-violet-500',
    dotColor: 'bg-violet-500',
    countBg: 'bg-violet-50 text-violet-600',
    customers: [
      { id: 'c-7', name: 'Chí Thiện', status: 'Chưa định giá', avatar: 'C', color: 'bg-amber-500' },
    ],
  },
  {
    id: 'interested',
    name: 'Quan tâm',
    color: 'border-t-amber-500',
    dotColor: 'bg-amber-500',
    countBg: 'bg-amber-50 text-amber-600',
    customers: [
      { id: 'c-8', name: 'Thanh Dinh', status: 'Chưa định giá', avatar: 'T', color: 'bg-violet-500' },
      { id: 'c-9', name: 'Ngọc Hân', status: 'Chưa định giá', color: 'bg-emerald-500' },
    ],
  },
  {
    id: 'quoted',
    name: 'Đã báo giá',
    color: 'border-t-orange-500',
    dotColor: 'bg-orange-500',
    countBg: 'bg-orange-50 text-orange-600',
    customers: [
      { id: 'c-10', name: 'Nguyễn Thành', status: 'Chưa định giá', avatar: 'N', color: 'bg-blue-500' },
    ],
  },
  {
    id: 'closed',
    name: 'Đã chốt',
    color: 'border-t-emerald-500',
    dotColor: 'bg-emerald-500',
    countBg: 'bg-emerald-50 text-emerald-600',
    customers: [
      { id: 'c-11', name: 'Nguyen Tien Dung', status: 'Chưa định giá', avatar: 'N', color: 'bg-emerald-500' },
    ],
  },
  {
    id: 'lost',
    name: 'Mất',
    color: 'border-t-red-500',
    dotColor: 'bg-red-500',
    countBg: 'bg-red-50 text-red-600',
    customers: [],
  },
];

const staffTabs = [
  { name: 'Tất cả TK', count: null },
  { name: 'Nguyen Thi Ha', count: 5 },
  { name: 'Trang của Thiện', count: 1 },
  { name: 'Chí Thiện', count: 15 },
];

export default function PipelinePage() {
  const [stages, setStages] = useState<StageColumn[]>(initialStages);
  const [activeStaff, setActiveStaff] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  // Drag and drop states
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [draggedFromStageId, setDraggedFromStageId] = useState<string | null>(null);
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);

  // Drag Handlers
  const handleDragStart = (e: React.DragEvent, cardId: string, fromStageId: string) => {
    setDraggedCardId(cardId);
    setDraggedFromStageId(fromStageId);
    e.dataTransfer.setData('text/plain', JSON.stringify({ cardId, fromStageId }));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, stageId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStageId !== stageId) {
      setDragOverStageId(stageId);
    }
  };

  const handleDragLeave = (e: React.DragEvent, stageId: string) => {
    // Only clear if leaving the main stage container
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (
      e.clientX <= rect.left ||
      e.clientX >= rect.right ||
      e.clientY <= rect.top ||
      e.clientY >= rect.bottom
    ) {
      if (dragOverStageId === stageId) {
        setDragOverStageId(null);
      }
    }
  };

  const handleDrop = (e: React.DragEvent, targetStageId: string) => {
    e.preventDefault();
    setDragOverStageId(null);

    if (!draggedCardId || !draggedFromStageId || draggedFromStageId === targetStageId) {
      setDraggedCardId(null);
      setDraggedFromStageId(null);
      return;
    }

    setStages((prevStages) => {
      let cardToMove: CustomerCard | undefined;

      // Remove from source stage
      const newStages = prevStages.map((stage) => {
        if (stage.id === draggedFromStageId) {
          const filtered = stage.customers.filter((c) => {
            if (c.id === draggedCardId) {
              cardToMove = c;
              return false;
            }
            return true;
          });
          return { ...stage, customers: filtered };
        }
        return stage;
      });

      // Add to target stage
      if (cardToMove) {
        return newStages.map((stage) => {
          if (stage.id === targetStageId) {
            return { ...stage, customers: [...stage.customers, cardToMove!] };
          }
          return stage;
        });
      }

      return prevStages;
    });

    setDraggedCardId(null);
    setDraggedFromStageId(null);
  };

  const handleDragEnd = () => {
    setDraggedCardId(null);
    setDraggedFromStageId(null);
    setDragOverStageId(null);
  };

  return (
    <>
      <Topbar title="Pipeline khách hàng" />
      <div className="flex flex-col h-[calc(100vh-56px)] overflow-hidden p-6 pb-0 select-none">
        {/* Toolbar */}
        <div className="flex items-center justify-between mb-3 shrink-0">
          <div className="flex gap-2">
            {staffTabs.map((tab, idx) => (
              <button
                key={idx}
                onClick={() => setActiveStaff(idx)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition border ${
                  activeStaff === idx
                    ? 'bg-primary-500 text-white border-primary-500 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-primary-300 hover:text-primary-500'
                }`}
              >
                {tab.name}
                {tab.count !== null && <span className="ml-1 opacity-80">· {tab.count}</span>}
              </button>
            ))}
          </div>
          <button className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-xs font-bold hover:bg-emerald-600 transition cursor-pointer flex items-center gap-2 shadow-xs">
            <ClipboardList className="w-4 h-4" /> Gán KH từ nội dung chat
          </button>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 mb-4 shrink-0">
          <div className="relative max-w-[360px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm khách trên bảng (tên / SĐT)..."
              className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-xl text-xs font-medium focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition bg-white"
            />
          </div>
          <button className="px-3.5 py-1.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer flex items-center gap-1.5 shadow-xs">
            <Search className="w-3.5 h-3.5" /> Tìm
          </button>
          <span className="text-xs text-slate-400 ml-2">Bỏ tên/SĐT bấm Tìm để lọc thẻ.</span>
        </div>

        {/* Kanban Board Container */}
        <div className="flex gap-3.5 flex-1 overflow-x-auto pb-4 items-start">
          {stages.map((stage) => {
            const filteredCustomers = stage.customers.filter((c) =>
              searchQuery ? c.name.toLowerCase().includes(searchQuery.toLowerCase()) : true,
            );
            const isTargetHover = dragOverStageId === stage.id;

            return (
              <div
                key={stage.id}
                onDragOver={(e) => handleDragOver(e, stage.id)}
                onDragLeave={(e) => handleDragLeave(e, stage.id)}
                onDrop={(e) => handleDrop(e, stage.id)}
                className={`min-w-[240px] flex-1 flex flex-col max-h-full rounded-2xl transition-all duration-150 ${
                  isTargetHover
                    ? 'ring-2 ring-primary-500 shadow-lg scale-[1.01]'
                    : ''
                }`}
              >
                {/* Stage Header */}
                <div
                  className={`flex items-center justify-between px-4 py-3 bg-white rounded-t-2xl border border-slate-200 border-t-4 ${stage.color} border-b-0 shadow-xs`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${stage.dotColor}`} />
                    <span className="font-bold text-xs text-slate-800">{stage.name}</span>
                  </div>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${stage.countBg}`}>
                    {filteredCustomers.length}
                  </span>
                </div>

                {/* Column Droppable Area */}
                <div
                  className={`flex-1 overflow-y-auto border border-slate-200 border-t-0 rounded-b-2xl p-2.5 space-y-2.5 transition-colors ${
                    isTargetHover
                      ? 'bg-primary-50/60 border-primary-300'
                      : 'bg-slate-50/70'
                  }`}
                  style={{ minHeight: '380px' }}
                >
                  {filteredCustomers.length > 0 ? (
                    filteredCustomers.map((customer) => {
                      const isBeingDragged = draggedCardId === customer.id;

                      return (
                        <div
                          key={customer.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, customer.id, stage.id)}
                          onDragEnd={handleDragEnd}
                          className={`bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-xs cursor-grab active:cursor-grabbing hover:shadow-md hover:border-primary-300 transition-all group ${
                            isBeingDragged ? 'opacity-30 scale-95 border-dashed border-primary-500' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2 mb-1">
                              {customer.avatar ? (
                                <div
                                  className={`w-7 h-7 rounded-full ${customer.color} flex items-center justify-center text-white text-xs font-extrabold shrink-0 shadow-2xs`}
                                >
                                  {customer.avatar}
                                </div>
                              ) : null}
                              <span className="font-bold text-xs text-slate-800 leading-tight">
                                {customer.name}
                              </span>
                            </div>
                            <GripVertical className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-400 transition" />
                          </div>

                          <span className="text-[11px] text-slate-400 block font-medium">
                            {customer.status}
                          </span>

                          <div className="flex gap-2 pt-2">
                            <button
                              onClick={() => (window.location.href = '/dashboard/inbox')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500 text-white text-[11px] font-bold hover:bg-emerald-600 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                            >
                              <MessageCircle className="w-3 h-3" /> Chat
                            </button>
                            <button className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 text-[11px] font-semibold hover:bg-slate-50 transition cursor-pointer flex items-center gap-1">
                              <Eye className="w-3 h-3 text-slate-400" /> Xem
                            </button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div
                      className={`flex flex-col items-center justify-center min-h-[140px] border-2 border-dashed rounded-xl transition ${
                        isTargetHover
                          ? 'border-primary-400 bg-primary-50/50 text-primary-600 font-bold'
                          : 'border-slate-200 bg-white/60 text-slate-400'
                      }`}
                    >
                      <span className="text-xs font-semibold">
                        {isTargetHover ? 'Thả thẻ vào đây' : 'Kéo thẻ vào đây'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\products\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { ProductService, Product, ProductAttribute } from '@/services/product.service';
import {
  Search, Plus, FileSpreadsheet, LayoutGrid, List, Star, Image as ImageIcon,
  Edit3, Copy, Trash2, ChevronDown, ChevronUp, X, Check, Info, Database,
  Sliders, Link2, Sparkles, MessageCircle, Loader2, Key, Smartphone, Radio,
} from 'lucide-react';

const accountsList = [
  { id: 'acc-1', name: 'Nguyen Thi Ha', avatar: 'N', color: 'bg-emerald-500' },
  { id: 'acc-2', name: 'Chí Thiện 🔥', avatar: 'C', color: 'bg-amber-500' },
  { id: 'acc-3', name: 'Trang của Thiện', avatar: 'T', color: 'bg-blue-500' },
];

const unlockOptions = [
  'Vân tay',
  'Mật mã',
  'Face 3D',
  'Thẻ từ',
  'Chìa cơ',
  'App điện thoại cài đặt',
  'App điện thoại mở từ xa +1tr',
  'Remote +1tr',
];

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAccountFilter, setSelectedAccountFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isTemplateBannerOpen, setIsTemplateBannerOpen] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form States — Create / Edit Product
  const [formOwnerAccount, setFormOwnerAccount] = useState('Nguyen Thi Ha');
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formIsFeatured, setFormIsFeatured] = useState(false);
  const [formIsSelling, setFormIsSelling] = useState(true);
  const [formSellingPrice, setFormSellingPrice] = useState<number>(0);
  const [formOriginalPrice, setFormOriginalPrice] = useState<number>(0);
  const [formCategoryGroup, setFormCategoryGroup] = useState('');
  const [formUnlockFeatures, setFormUnlockFeatures] = useState<string[]>([]);
  const [formCustomAttributes, setFormCustomAttributes] = useState<ProductAttribute[]>([]);
  const [formSharingScope, setFormSharingScope] = useState<'private' | 'company'>('private');
  const [formImageFiles, setFormImageFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await ProductService.getProducts();
        setProducts(data);
      } catch (err) {
        console.error('Failed to load products', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Filter Products
  const filteredProducts = products.filter((p) => {
    if (selectedAccountFilter !== 'all' && p.ownerAccount !== selectedAccountFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
    }
    return true;
  });

  // Toggle Unlock Feature checkbox
  const toggleUnlockFeature = (feature: string) => {
    if (formUnlockFeatures.includes(feature)) {
      setFormUnlockFeatures(formUnlockFeatures.filter((f) => f !== feature));
    } else {
      setFormUnlockFeatures([...formUnlockFeatures, feature]);
    }
  };

  // Custom attributes management
  const addCustomAttribute = () => {
    setFormCustomAttributes([...formCustomAttributes, { name: '', value: '' }]);
  };

  const updateCustomAttribute = (index: number, key: 'name' | 'value', val: string) => {
    const next = [...formCustomAttributes];
    next[index][key] = val;
    setFormCustomAttributes(next);
  };

  const removeCustomAttribute = (index: number) => {
    setFormCustomAttributes(formCustomAttributes.filter((_, idx) => idx !== index));
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingProduct(null);
    setFormOwnerAccount('Nguyen Thi Ha');
    setFormCode('');
    setFormName('');
    setFormIsFeatured(false);
    setFormIsSelling(true);
    setFormSellingPrice(0);
    setFormOriginalPrice(0);
    setFormCategoryGroup('');
    setFormUnlockFeatures([]);
    setFormCustomAttributes([]);
    setFormSharingScope('private');
    setFormImageFiles([]);
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (p: Product) => {
    setEditingProduct(p);
    setFormOwnerAccount(p.ownerAccount || 'Nguyen Thi Ha');
    setFormCode(p.code);
    setFormName(p.name);
    setFormIsFeatured(p.isFeatured);
    setFormIsSelling(p.isSelling);
    setFormSellingPrice(p.price);
    setFormOriginalPrice(p.originalPrice || 0);
    setFormCategoryGroup(p.categoryGroup || '');
    setFormUnlockFeatures(p.unlockFeatures || []);
    setFormCustomAttributes(p.customAttributes || []);
    setFormSharingScope(p.sharingScope);
    setIsModalOpen(true);
  };

  // Delete product
  const handleDeleteProduct = (id: string) => {
    if (confirm('Bạn có chắc chắn muốn xoá sản phẩm này?')) {
      setProducts(products.filter((p) => p.id !== id));
    }
  };

  // Copy Product Code
  const handleCopyProduct = (p: Product) => {
    navigator.clipboard.writeText(`/sp ${p.code}`);
    alert(`Đã sao chép lệnh gửi nhanh: /sp ${p.code}`);
  };

  // Form Submit Handler
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    setSubmitting(true);
    try {
      if (editingProduct) {
        setProducts(
          products.map((p) =>
            p.id === editingProduct.id
              ? {
                  ...p,
                  code: formCode || p.code,
                  name: formName,
                  price: Number(formSellingPrice) || 0,
                  originalPrice: Number(formOriginalPrice) || 0,
                  ownerAccount: formOwnerAccount,
                  isFeatured: formIsFeatured,
                  isSelling: formIsSelling,
                  categoryGroup: formCategoryGroup,
                  unlockFeatures: formUnlockFeatures,
                  customAttributes: formCustomAttributes,
                  sharingScope: formSharingScope,
                }
              : p,
          ),
        );
      } else {
        const created = await ProductService.createProduct({
          code: formCode || 'SP' + Math.floor(100 + Math.random() * 900),
          name: formName,
          price: Number(formSellingPrice) || 0,
          originalPrice: Number(formOriginalPrice) || 0,
          ownerAccount: formOwnerAccount,
          isFeatured: formIsFeatured,
          isSelling: formIsSelling,
          categoryGroup: formCategoryGroup,
          unlockFeatures: formUnlockFeatures,
          customAttributes: formCustomAttributes,
          sharingScope: formSharingScope,
          imageCount: formImageFiles.length > 0 ? formImageFiles.length : 1,
        });

        setProducts([created, ...products]);
      }

      setIsModalOpen(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Topbar title="Quản lý Sản phẩm" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Notice Subtext Header */}
        <div className="text-xs text-slate-500 font-medium leading-relaxed bg-white/80 p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs">
          Quản lý sản phẩm: thêm/sửa, upload ảnh (gửi nhanh bằng <code className="text-red-500 font-mono font-bold">/sp &lt;mã&gt;</code> trong chat), gắn <strong className="text-slate-700">Nổi bật</strong> để AI ưu tiên gợi ý, chọn chia sẻ <strong className="text-slate-700">riêng tài khoản</strong> hay <strong className="text-slate-700">cả công ty</strong>.
        </div>

        {/* Filter & Action Controls Bar */}
        <div className="flex items-center justify-between gap-4 flex-wrap bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2 flex-1 min-w-[280px]">
            <div className="relative flex-1 max-w-[320px]">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm mã / tên SP..."
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition bg-slate-50/50"
              />
            </div>

            <button className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer flex items-center gap-1.5 shadow-xs">
              <Search className="w-3.5 h-3.5" /> Tìm
            </button>

            {/* Account Selector */}
            <select
              value={selectedAccountFilter}
              onChange={(e) => setSelectedAccountFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none cursor-pointer"
            >
              <option value="all">— Tất cả tài khoản —</option>
              {accountsList.map((acc) => (
                <option key={acc.id} value={acc.name}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>

          {/* Action Buttons Right */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenCreateModal}
              className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Thêm sản phẩm
            </button>

            <button className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer shadow-2xs flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Nhập Excel/CSV
            </button>

            <span className="text-xs text-slate-400 font-semibold ml-2">
              {filteredProducts.length} sản phẩm
            </span>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'grid' ? 'bg-primary-500 text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Xem dạng Lưới"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'list' ? 'bg-primary-500 text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Xem dạng Danh sách"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Customer Message Template Banner */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-3 flex items-center justify-between bg-white">
            <div className="flex items-center gap-2 text-xs">
              <MessageCircle className="w-4 h-4 text-primary-500" />
              <span className="font-bold text-slate-800">
                Mẫu gửi khách —{' '}
                <span className="text-slate-500 font-normal">
                  gắn theo tài khoản; dùng khi /sp, AI tư vấn & đăng Facebook
                </span>
              </span>
            </div>

            <button
              onClick={() => setIsTemplateBannerOpen(!isTemplateBannerOpen)}
              className="px-3 py-1 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition cursor-pointer flex items-center gap-1"
            >
              {isTemplateBannerOpen ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" /> Thu gọn
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" /> Mở
                </>
              )}
            </button>
          </div>

          {isTemplateBannerOpen && (
            <div className="p-4 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-600 leading-relaxed font-mono">
              [SP] - giá: [Giá]đ (gốc [GiáGốc]đ)<br />
              🔓 Mở khoá: [MởKhoá]<br />
              📍 [ThuộcTính]
            </div>
          )}
        </div>

        {/* Products Grid View */}
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 font-medium">
            Đang tải danh sách sản phẩm...
          </div>
        ) : filteredProducts.length > 0 ? (
          viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredProducts.map((p) => (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-primary-300 transition-all flex flex-col justify-between group"
                >
                  {/* Product Card Image Container */}
                  <div className="relative aspect-4/3 bg-slate-100 overflow-hidden">
                    <img
                      src={p.imageUrl || 'https://images.unsplash.com/photo-1558002038-1055907df827?w=500&auto=format&fit=crop&q=60'}
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />

                    {/* AI Priority Star */}
                    {p.isFeatured && (
                      <div className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-amber-400 text-white flex items-center justify-center shadow-md">
                        <Star className="w-3.5 h-3.5 fill-white" />
                      </div>
                    )}

                    {/* Code Badge */}
                    <div className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-md bg-slate-900/80 backdrop-blur-xs text-white font-mono font-bold text-[10px]">
                      {p.code}
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-xs text-slate-800 line-clamp-2 leading-snug">
                        {p.name}
                      </h4>

                      {/* Price */}
                      <div className="flex items-baseline gap-2 mt-1.5">
                        <span className="text-sm font-extrabold text-emerald-600">
                          {p.price.toLocaleString('vi-VN')}đ
                        </span>
                        {p.originalPrice && p.originalPrice > p.price && (
                          <span className="text-[11px] text-slate-400 line-through font-semibold">
                            {p.originalPrice.toLocaleString('vi-VN')}đ
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Metadata Badges */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="font-bold text-slate-700">{p.ownerAccount}</span>
                        <span>·</span>
                        <span className="flex items-center gap-0.5 text-blue-600 font-semibold">
                          <ImageIcon className="w-3 h-3" /> {p.imageCount} ảnh
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                            p.sharingScope === 'private'
                              ? 'bg-slate-100 text-slate-600 border-slate-200'
                              : 'bg-blue-50 text-primary-600 border-primary-100'
                          }`}
                        >
                          {p.sharingScope === 'private' ? 'Riêng TK' : 'Cả công ty'}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-3 gap-1 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => handleOpenEditModal(p)}
                        className="py-1 px-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                      >
                        <Edit3 className="w-3 h-3" /> Sửa
                      </button>
                      <button
                        onClick={() => handleCopyProduct(p)}
                        className="py-1 px-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                        title="Copy lệnh /sp mã"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(p.id)}
                        className="py-1 px-2 rounded-lg bg-red-600 text-white hover:bg-red-700 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Table View */
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                      <th className="py-3.5 px-5">MÃ SP</th>
                      <th className="py-3.5 px-5">TÊN SẢN PHẨM</th>
                      <th className="py-3.5 px-5">GIÁ BÁN</th>
                      <th className="py-3.5 px-5">TÀI KHOẢN SỞ HỮU</th>
                      <th className="py-3.5 px-5">PHẠM VI</th>
                      <th className="py-3.5 px-5 text-right pr-6">THAO TÁC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-5 font-mono font-bold text-blue-600">{p.code}</td>
                        <td className="py-3.5 px-5 font-bold text-slate-800">{p.name}</td>
                        <td className="py-3.5 px-5 font-bold text-emerald-600">
                          {p.price.toLocaleString('vi-VN')}đ
                        </td>
                        <td className="py-3.5 px-5 font-semibold text-slate-700">{p.ownerAccount}</td>
                        <td className="py-3.5 px-5">
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold text-[10px]">
                            {p.sharingScope === 'private' ? 'Riêng TK' : 'Cả công ty'}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right pr-6">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenEditModal(p)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 font-bold hover:bg-slate-50"
                            >
                              Sửa
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p.id)}
                              className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700"
                            >
                              Xoá
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 font-medium">
            Không tìm thấy sản phẩm nào.
          </div>
        )}
      </div>

      {/* ================= MODAL: THÊM SẢN PHẨM (IMAGES 2 & 3) ================= */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[760px] w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2 text-primary-600">
                <Database className="w-5 h-5" />
                <h3 className="text-base font-bold text-slate-800">
                  {editingProduct ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Scrollable Content */}
            <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* SECTION 1: ⓘ Thông tin sản phẩm */}
              <div className="space-y-4 border border-slate-200/90 rounded-2xl p-4.5 bg-slate-50/40">
                <div className="flex items-center gap-2 text-xs font-bold text-primary-600 border-b border-slate-100 pb-2">
                  <Info className="w-4 h-4" />
                  <span>Thông tin sản phẩm</span>
                </div>

                {/* Owner Account Dropdown */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Tài khoản sở hữu <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formOwnerAccount}
                    onChange={(e) => setFormOwnerAccount(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                  >
                    {accountsList.map((acc) => (
                      <option key={acc.id} value={acc.name}>
                        {acc.name}
                      </option>
                    ))}
                  </select>
                  <span className="text-[11px] text-slate-400 block pt-0.5">
                    Tài khoản Zalo dùng để lưu ảnh sản phẩm (mỗi tài khoản 1 thư mục riêng).
                  </span>
                </div>

                {/* Product Code & Product Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Mã sản phẩm</label>
                    <input
                      type="text"
                      value={formCode}
                      onChange={(e) => setFormCode(e.target.value)}
                      placeholder="VD: SP001"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono font-bold outline-none focus:border-primary-500"
                    />
                    <span className="text-[11px] text-slate-400 block">
                      Để gõ <code className="text-red-500 font-bold">/sp &lt;mã&gt;</code> gửi nhanh trong chat.
                    </span>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Tên sản phẩm <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="Nhập tên sản phẩm"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium outline-none focus:border-primary-500"
                    />
                  </div>
                </div>

                {/* AI Priority & Selling Status Checkboxes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={formIsFeatured}
                      onChange={(e) => setFormIsFeatured(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400"
                    />
                    <span className="text-xs font-bold text-slate-700">
                      Nổi bật — <span className="font-normal text-slate-500">AI ưu tiên gợi ý SP này cho khách</span>
                    </span>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={formIsSelling}
                      onChange={(e) => setFormIsSelling(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400"
                    />
                    <span className="text-xs font-bold text-slate-700">
                      Đang bán — <span className="font-normal text-slate-500">bỏ tích nếu ngừng kinh doanh</span>
                    </span>
                  </label>
                </div>

                {/* Prices */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Giá đang bán (đ) — <span className="font-normal text-slate-500">giá hiện với khách</span>
                    </label>
                    <input
                      type="number"
                      value={formSellingPrice}
                      onChange={(e) => setFormSellingPrice(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold outline-none focus:border-primary-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Giá niêm yết (đ) — <span className="font-normal text-slate-500">giá gốc, tối đa 1 tỷ</span>
                    </label>
                    <input
                      type="number"
                      value={formOriginalPrice}
                      onChange={(e) => setFormOriginalPrice(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold outline-none focus:border-primary-500"
                    />
                  </div>
                </div>

                {/* Category Group */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Nhóm sản phẩm <span className="font-normal text-slate-500">(gom SP khi gửi /sp)</span>
                  </label>
                  <input
                    type="text"
                    value={formCategoryGroup}
                    onChange={(e) => setFormCategoryGroup(e.target.value)}
                    placeholder="vd: Khóa vân tay, Khóa khác..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium outline-none focus:border-primary-500"
                  />
                </div>
              </div>

              {/* SECTION 2: 🛢️ Thông số từ kho */}
              <div className="space-y-3 border border-slate-200/90 rounded-2xl p-4.5 bg-slate-50/40">
                <div className="flex items-center gap-2 text-xs font-bold text-primary-600 border-b border-slate-100 pb-2">
                  <Database className="w-4 h-4" />
                  <span>Thông số từ kho</span>
                  <span className="text-[11px] font-normal text-slate-400">(sửa trực tiếp; tự ghép vào nội dung gửi khách)</span>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">
                    🔓 Mở khoá bằng <span className="font-normal text-slate-500">(tick = hiện trong dòng "Mở khoá: ..." khi gửi khách)</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {unlockOptions.map((opt) => {
                      const isChecked = formUnlockFeatures.includes(opt);
                      return (
                        <label
                          key={opt}
                          className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-white text-xs font-medium cursor-pointer hover:bg-slate-50"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleUnlockFeature(opt)}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-primary-500"
                          />
                          <span className="truncate">{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* SECTION 3: 🎛️ Thuộc tính tùy chỉnh */}
              <div className="space-y-3 border border-slate-200/90 rounded-2xl p-4.5 bg-slate-50/40">
                <div className="flex items-center gap-2 text-xs font-bold text-primary-600 border-b border-slate-100 pb-2">
                  <Sliders className="w-4 h-4" />
                  <span>Thuộc tính tùy chỉnh</span>
                  <span className="text-[11px] font-normal text-slate-400">(cấu trúc trường riêng của bạn)</span>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed">
                  Thêm trường RIÊNG của bạn (ngoài thông số có sẵn). Tất cả thuộc tính ở đây sẽ <strong className="text-slate-700">tự ghép vào nội dung gửi khách</strong> khi gõ <code className="text-red-500 font-bold">/sp</code> hoặc AI tư vấn.
                </p>

                {/* Attribute rows */}
                <div className="space-y-2">
                  {formCustomAttributes.map((attr, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Tên trường (vd Trọng lượng)"
                        value={attr.name}
                        onChange={(e) => updateCustomAttribute(idx, 'name', e.target.value)}
                        className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Giá trị (vd 50kg)"
                        value={attr.value}
                        onChange={(e) => updateCustomAttribute(idx, 'value', e.target.value)}
                        className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeCustomAttribute(idx)}
                        className="w-8 h-8 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={addCustomAttribute}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm thuộc tính
                  </button>
                </div>
              </div>

              {/* SECTION 4: 🔗 Phạm vi chia sẻ */}
              <div className="space-y-3 border border-slate-200/90 rounded-2xl p-4.5 bg-slate-50/40">
                <div className="flex items-center gap-2 text-xs font-bold text-primary-600 border-b border-slate-100 pb-2">
                  <Link2 className="w-4 h-4" />
                  <span>Phạm vi chia sẻ</span>
                </div>

                <div className="space-y-2">
                  <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-700">
                    <input
                      type="radio"
                      name="sharingScope"
                      checked={formSharingScope === 'private'}
                      onChange={() => setFormSharingScope('private')}
                      className="w-4 h-4 text-primary-500 focus:ring-primary-400"
                    />
                    <span><strong>Riêng tài khoản này</strong> — chỉ tài khoản sở hữu dùng được</span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-700">
                    <input
                      type="radio"
                      name="sharingScope"
                      checked={formSharingScope === 'company'}
                      onChange={() => setFormSharingScope('company')}
                      className="w-4 h-4 text-primary-500 focus:ring-primary-400"
                    />
                    <span><strong>Cả công ty</strong> — mọi tài khoản trong công ty dùng chung</span>
                  </label>
                </div>
              </div>

              {/* SECTION 5: 🖼️ Ảnh sản phẩm */}
              <div className="space-y-3 border border-slate-200/90 rounded-2xl p-4.5 bg-slate-50/40">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-primary-600">
                    <ImageIcon className="w-4 h-4" />
                    <span>Ảnh sản phẩm</span>
                  </div>
                  <span className="text-xs font-bold text-slate-500">
                    {formImageFiles.length} ảnh
                  </span>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">
                    Thêm ảnh <span className="font-normal text-slate-500">(cần có Mã SP để gửi /sp)</span>
                  </label>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files) {
                        setFormImageFiles(Array.from(e.target.files));
                      }
                    }}
                    className="w-full p-2 border border-slate-200 rounded-xl bg-white text-xs font-medium"
                  />
                  <span className="text-[11px] text-slate-400 block">
                    Chọn được nhiều ảnh cùng lúc. Tối đa 6MB mỗi ảnh.
                  </span>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-70"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>{editingProduct ? 'Cập nhật' : 'Tạo sản phẩm'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\quick-replies\page.tsx

`typescript
'use client';

import React, { useState, useEffect, useRef } from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  QuickReplyService, QuickReply, CategoryTemplates, IndustryTemplate,
} from '@/services/quick-reply.service';
import {
  Briefcase, ChevronDown, ChevronUp, Plus, Edit3, Trash2, Check,
  Globe, ShoppingBag, Shirt, Coffee, Home, Sparkles, Key, GraduationCap,
  Layers, Info, Zap, CornerDownLeft, PlusCircle,
} from 'lucide-react';

const categoryIconMap: Record<string, React.ReactNode> = {
  common: <Globe className="w-4 h-4 text-blue-500" />,
  retail: <ShoppingBag className="w-4 h-4 text-amber-500" />,
  fashion: <Shirt className="w-4 h-4 text-pink-500" />,
  fnb: <Coffee className="w-4 h-4 text-emerald-500" />,
  realestate: <Home className="w-4 h-4 text-indigo-500" />,
  spa: <Sparkles className="w-4 h-4 text-violet-500" />,
  furniture: <Key className="w-4 h-4 text-orange-500" />,
  education: <GraduationCap className="w-4 h-4 text-cyan-500" />,
};

const channels = [
  { id: 'ch-1', name: 'Nguyen Thi Ha', avatar: 'N', color: 'bg-emerald-500' },
  { id: 'ch-2', name: 'Trang của Thiện', avatar: 'T', color: 'bg-blue-500' },
  { id: 'ch-3', name: 'Chí Thiện 🔥', avatar: 'C', color: 'bg-amber-500' },
];

export default function QuickRepliesPage() {
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLibraryExpanded, setIsLibraryExpanded] = useState(false);

  // Categories & Templates
  const categories = QuickReplyService.getIndustryCategories();
  const [selectedCatId, setSelectedCatId] = useState<string>('common');

  // Form States
  const [shortcut, setShortcut] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [scope, setScope] = useState('Chung cả shop — mọi nhân viên dùng được');
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const libraryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await QuickReplyService.getQuickReplies();
        setQuickReplies(data);
      } catch (err) {
        console.error('Failed to load quick replies', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Insert Variable helper into Content field
  const insertVariable = (varStr: string) => {
    setContent((prev) => prev + varStr);
  };

  // Handle Form Submit: Add or Edit Quick Reply
  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shortcut.trim() || !title.trim() || !content.trim()) return;

    const formattedShortcut = shortcut.startsWith('/') ? shortcut.trim() : `/${shortcut.trim()}`;

    if (editingId) {
      setQuickReplies(
        quickReplies.map((item) =>
          item.id === editingId
            ? {
                ...item,
                shortcut: formattedShortcut,
                title: title.trim(),
                content: content.trim(),
              }
            : item,
        ),
      );
      setEditingId(null);
    } else {
      const newItem: QuickReply = {
        id: 'qr-' + Date.now(),
        shortcut: formattedShortcut,
        title: title.trim(),
        content: content.trim(),
        scope: 'Chung shop',
        accountScope: selectedChannels.length === 0 ? 'Mọi TK' : `${selectedChannels.length} TK`,
      };
      setQuickReplies([...quickReplies, newItem]);
    }

    // Reset Form
    setShortcut('');
    setTitle('');
    setContent('');
    setSelectedChannels([]);
  };

  // Edit item
  const handleEditItem = (item: QuickReply) => {
    setEditingId(item.id);
    setShortcut(item.shortcut);
    setTitle(item.title);
    setContent(item.content);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Delete item
  const handleDeleteItem = (id: string) => {
    setQuickReplies(quickReplies.filter((item) => item.id !== id));
  };

  // Add individual template from library
  const handleAddTemplate = (tpl: IndustryTemplate) => {
    const exists = quickReplies.some((qr) => qr.shortcut === tpl.shortcut);
    if (exists) return;

    const newItem: QuickReply = {
      id: 'qr-tpl-' + Date.now() + Math.random(),
      shortcut: tpl.shortcut,
      title: tpl.title,
      content: tpl.content,
      scope: 'Chung shop',
      accountScope: 'Mọi TK',
    };
    setQuickReplies((prev) => [...prev, newItem]);
  };

  // Add ALL templates in selected category ("+ Thêm cả nhóm")
  const handleAddGroupTemplates = () => {
    const cat = categories.find((c) => c.id === selectedCatId);
    if (!cat) return;

    const newItems: QuickReply[] = [];
    cat.templates.forEach((tpl) => {
      const exists = quickReplies.some((qr) => qr.shortcut === tpl.shortcut);
      if (!exists) {
        newItems.push({
          id: 'qr-group-' + Date.now() + Math.random(),
          shortcut: tpl.shortcut,
          title: tpl.title,
          content: tpl.content,
          scope: 'Chung shop',
          accountScope: 'Mọi TK',
        });
      }
    });

    setQuickReplies((prev) => [...prev, ...newItems]);
  };

  const selectedCategoryObj = categories.find((c) => c.id === selectedCatId) || categories[0];

  return (
    <>
      <Topbar title="Trả lời nhanh" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-slate-50/50">
        {/* ================= TOP EXPANDABLE TEMPLATE LIBRARY BANNER ================= */}
        <div
          ref={libraryRef}
          className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden transition-all duration-200"
        >
          {/* Header bar */}
          <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 bg-white">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-primary-500 flex items-center justify-center font-bold">
                <Briefcase className="w-4 h-4" />
              </div>
              <span className="font-bold text-xs text-slate-800">
                Thư viện mẫu theo ngành nghề —{' '}
                <span className="text-slate-500 font-normal">
                  chọn ngành, bấm + Thêm để đưa mẫu vào danh sách
                </span>
              </span>
            </div>

            <button
              onClick={() => setIsLibraryExpanded(!isLibraryExpanded)}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition cursor-pointer flex items-center gap-1.5"
            >
              {isLibraryExpanded ? (
                <>
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                  <span>Thu gọn</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                  <span>Mở thư viện</span>
                </>
              )}
            </button>
          </div>

          {/* Expanded Library Body */}
          {isLibraryExpanded && (
            <div className="p-5 animate-in fade-in zoom-in-99 duration-150">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Category List */}
                <div className="lg:col-span-3 space-y-1 bg-slate-50/60 p-2 rounded-2xl border border-slate-100">
                  {categories.map((cat) => {
                    const isSelected = selectedCatId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCatId(cat.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50/90 text-primary-600 border border-primary-200 shadow-2xs'
                            : 'text-slate-600 hover:bg-white hover:text-slate-900'
                        }`}
                      >
                        {categoryIconMap[cat.id] || <Globe className="w-4 h-4" />}
                        <span className="flex-1 truncate">{cat.name}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Right Category Templates Grid */}
                <div className="lg:col-span-9 space-y-4">
                  {/* Category Header & Add Group Button */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-700">
                        {selectedCategoryObj.name}
                      </span>
                      <span className="text-xs text-slate-400 font-medium">
                        · {selectedCategoryObj.templates.length} mẫu gợi ý
                      </span>
                    </div>

                    <button
                      onClick={handleAddGroupTemplates}
                      className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs flex items-center gap-1.5 active:scale-[0.99]"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Thêm cả nhóm</span>
                    </button>
                  </div>

                  {/* Template Cards Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                    {selectedCategoryObj.templates.map((tpl) => {
                      const isAdded = quickReplies.some((qr) => qr.shortcut === tpl.shortcut);

                      return (
                        <div
                          key={tpl.id}
                          className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between space-y-3 hover:border-primary-300 hover:shadow-xs transition"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-primary-600 font-mono font-bold text-[11px]">
                                {tpl.shortcut}
                              </span>
                              <span className="font-bold text-xs text-slate-800 truncate">
                                {tpl.title}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed whitespace-pre-line">
                              {tpl.content}
                            </p>
                          </div>

                          <div className="pt-2">
                            {isAdded ? (
                              <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                                <span>Đã thêm</span>
                              </span>
                            ) : (
                              <button
                                onClick={() => handleAddTemplate(tpl)}
                                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-white text-xs font-bold hover:bg-emerald-600 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Thêm</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ================= MAIN WORKSPACE (FORM + LIST) ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column — Form (5 cols) */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <h3 className="font-bold text-sm text-slate-800">
              {editingId ? 'Sửa trả lời nhanh' : 'Tạo trả lời nhanh'}
            </h3>

            <form onSubmit={handleSubmitForm} className="space-y-4">
              {/* Shortcut */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Shortcut</label>
                <input
                  type="text"
                  required
                  value={shortcut}
                  onChange={(e) => setShortcut(e.target.value)}
                  placeholder="/chao"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none transition bg-slate-50/50 focus:bg-white"
                />
              </div>

              {/* Title */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Tiêu đề</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Chào khách"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none transition bg-slate-50/50 focus:bg-white"
                />
              </div>

              {/* Content + Variable Insertion Pills */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <label className="text-xs font-bold text-slate-700 block">Nội dung</label>
                  <div className="flex items-center gap-1 text-[11px] text-slate-500 flex-wrap">
                    <span className="font-medium">Chèn biến:</span>
                    {['{ten}', '{phone}', '{nv}', '{ngay}', '{gio}'].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => insertVariable(v)}
                        className="px-2 py-0.5 rounded-full bg-blue-50 text-primary-600 font-mono text-[10px] font-bold hover:bg-primary-500 hover:text-white transition cursor-pointer border border-primary-100"
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={5}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Em chào A/C {ten} ạ 😃 Em có thể hỗ trợ gì cho mình ạ?"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none transition bg-slate-50/50 focus:bg-white resize-y"
                />
              </div>

              {/* Scope Dropdown */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Phạm vi</label>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 outline-none bg-white"
                >
                  <option value="Chung cả shop — mọi nhân viên dùng được">
                    Chung cả shop — mọi nhân viên dùng được
                  </option>
                  <option value="Cá nhân — chỉ tôi dùng">Cá nhân — chỉ tôi dùng</option>
                </select>
              </div>

              {/* Filter channels/accounts */}
              <div className="space-y-2 pt-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Hiện cho tài khoản <span className="text-slate-400 font-normal">(không tick = hiện ở mọi tài khoản)</span>
                </label>
                <div className="space-y-2 p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                  {channels.map((ch) => {
                    const isChecked = selectedChannels.includes(ch.id);
                    return (
                      <label key={ch.id} className="flex items-center gap-2.5 cursor-pointer text-xs">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            if (isChecked) {
                              setSelectedChannels(selectedChannels.filter((id) => id !== ch.id));
                            } else {
                              setSelectedChannels([...selectedChannels, ch.id]);
                            }
                          }}
                          className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400 cursor-pointer"
                        />
                        <div className={`w-5 h-5 rounded-full ${ch.color} flex items-center justify-center text-white text-[10px] font-bold shrink-0`}>
                          {ch.avatar}
                        </div>
                        <span className="font-semibold text-slate-700">{ch.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center justify-center gap-2"
                >
                  {editingId ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Cập nhật mẫu</span>
                    </>
                  ) : (
                    <span>Thêm</span>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Right Column — Quick Replies Data Table (7 cols) */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            {/* Header */}
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100">
              <span className="font-bold text-sm text-slate-800">
                Danh sách ({quickReplies.length})
              </span>

              <button
                onClick={() => {
                  setIsLibraryExpanded(true);
                  libraryRef.current?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <Briefcase className="w-3.5 h-3.5 text-primary-500" />
                <span>Thư viện mẫu theo ngành</span>
              </button>
            </div>

            {/* Data Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[580px]">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Shortcut</th>
                    <th className="py-3 px-4">Tiêu đề</th>
                    <th className="py-3 px-4">Phạm vi</th>
                    <th className="py-3 px-4">Nội dung</th>
                    <th className="py-3 px-4 text-right pr-6">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400 font-medium">
                        Đang tải danh sách trả lời nhanh...
                      </td>
                    </tr>
                  ) : quickReplies.length > 0 ? (
                    quickReplies.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                        {/* Shortcut */}
                        <td className="py-3.5 px-4 font-mono font-bold text-red-500">
                          {item.shortcut}
                        </td>

                        {/* Title */}
                        <td className="py-3.5 px-4 font-bold text-slate-800 max-w-[120px] truncate">
                          {item.title}
                        </td>

                        {/* Scope */}
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col gap-1">
                            <span className="px-2 py-0.5 rounded-md bg-blue-50 text-primary-600 text-[10px] font-extrabold inline-block">
                              👥 {item.scope}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-600 text-[10px] font-extrabold inline-block">
                              🌐 {item.accountScope}
                            </span>
                          </div>
                        </td>

                        {/* Content */}
                        <td className="py-3.5 px-4 max-w-[200px]">
                          <p className="text-slate-600 text-xs line-clamp-2 leading-relaxed">
                            {item.content}
                          </p>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right pr-6">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleEditItem(item)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 text-[11px] font-bold hover:bg-slate-50 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                            >
                              <Edit3 className="w-3 h-3 text-slate-400" /> Sửa
                            </button>
                            <button
                              onClick={() => handleDeleteItem(item.id)}
                              className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold hover:bg-red-700 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                            >
                              <Trash2 className="w-3 h-3" /> Xoá
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400 font-medium">
                        Chưa có mẫu trả lời nhanh nào.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\reports\page.tsx

`typescript
'use client';

import React, { useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  MessageSquare, Send, Phone, DollarSign, BarChart3, Clock, Zap,
  Search, Crown, Users, Kanban, Store,
} from 'lucide-react';

const kpiCards = [
  { value: '11,993', label: 'Tin khách gửi đến', Icon: MessageSquare, color: 'text-emerald-500' },
  { value: '4', label: 'Tin đã gửi (có AI)', Icon: Send, color: 'text-primary-500' },
  { value: '0', label: 'Đã gọi lại', Icon: Phone, color: 'text-amber-500' },
  { value: '0', label: 'Doanh thu (đồng)', Icon: DollarSign, color: 'text-emerald-500' },
  { value: '0%', label: 'Tỷ lệ chốt (đơn)', Icon: BarChart3, color: 'text-violet-500' },
  { value: '18', label: 'KH chưa phản hồi', Icon: Clock, color: 'text-red-500' },
  { value: '< 1 phút', label: 'Tổ phản hồi (T.B người)', Icon: Zap, color: 'text-orange-500' },
];

const staffPerformance = [
  { name: 'Chủ shop PRO', crown: true, avatar: 'C', color: 'bg-amber-500', sentManual: 1, responseTime: '< 1 phút', orders: 0, revenue: '0đ', assigned: 0, closed: 0, closeRate: '0%' },
  { name: 'Nghiêm Chí Thiện', crown: false, avatar: 'N', color: 'bg-emerald-500', sentManual: 0, responseTime: '—', orders: 0, revenue: '0đ', assigned: 1, closed: 0, closeRate: '0%' },
];

const channelFeedback = [
  { name: 'Chí Thiện', avatar: 'C', color: 'bg-amber-500', sentManual: 0, unreplied: 14, responseTime: '—', views: '' },
  { name: 'Nguyen Thi Ha', avatar: 'N', color: 'bg-emerald-500', sentManual: 0, unreplied: 3, responseTime: '—', views: '' },
  { name: 'Trang của Thiện', avatar: 'T', color: 'bg-blue-500', sentManual: 1, unreplied: 1, responseTime: '< 1 phút', views: '0 · 0%' },
];

const unrepliedData = [
  { label: '< 30 phút', value: 0, percent: 0, color: 'bg-emerald-500' },
  { label: '30 phút – 2 giờ', value: 0, percent: 0, color: 'bg-amber-500' },
  { label: '2 – 24 giờ', value: 0, percent: 0, color: 'bg-orange-500' },
  { label: '> 24 giờ (quá hạn)', value: 18, percent: 100, color: 'bg-red-500' },
];

const responseSpeedData = [
  { label: 'Nhanh (< 3 phút)', value: 1, percent: 100, color: 'bg-emerald-500' },
  { label: 'Vừa (3-10 phút)', value: 0, percent: 0, color: 'bg-amber-500' },
  { label: 'Chậm (> 10 phút)', value: 0, percent: 0, color: 'bg-red-500' },
];

const pipelineDistribution = [
  { label: 'Mới', value: 16, percent: 76, color: 'bg-blue-500' },
  { label: 'Đã liên hệ', value: 1, percent: 5, color: 'bg-violet-500' },
  { label: 'Quan tâm', value: 2, percent: 10, color: 'bg-amber-500' },
  { label: 'Đã báo giá', value: 1, percent: 5, color: 'bg-orange-500' },
  { label: 'Đã chốt', value: 1, percent: 5, color: 'bg-emerald-500' },
  { label: 'Mất', value: 0, percent: 0, color: 'bg-red-500' },
];

function BarChart({ data }: { data: { label: string; value: number; percent: number; color: string }[] }) {
  return (
    <div className="space-y-3">
      {data.map((item, idx) => (
        <div key={idx} className="flex items-center gap-3">
          <span className="min-w-[140px] text-sm text-slate-600 flex items-center gap-2 shrink-0">
            <span className={`w-2 h-2 rounded-full ${item.color}`} />
            {item.label}
          </span>
          <div className="flex-1 h-6 bg-slate-100 rounded overflow-hidden">
            <div className={`h-full rounded ${item.color} transition-all duration-700`} style={{ width: `${Math.max(item.percent, 1)}%` }} />
          </div>
          <span className="min-w-[80px] text-right text-sm text-slate-500 font-medium shrink-0">{item.value} · {item.percent}%</span>
        </div>
      ))}
    </div>
  );
}

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState('30');

  return (
    <>
      <Topbar title="Báo cáo hiệu suất" />
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-50 text-primary-500 text-sm font-medium">
              <Store className="w-3.5 h-3.5" /> Cửa hàng Test PRO
            </span>
            <span className="text-sm text-slate-400">Dữ liệu chỉ trong phạm vi doanh nghiệp này</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-500">Từ</span>
              <input type="date" defaultValue="2026-07-05" className="px-2 py-1.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-primary-400" />
              <span className="text-sm text-slate-500">Đến</span>
              <input type="date" defaultValue="2026-08-03" className="px-2 py-1.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-primary-400" />
              <button className="px-3 py-1.5 rounded-lg bg-primary-500 text-white text-sm font-medium hover:bg-primary-600 transition cursor-pointer flex items-center gap-1">
                <Search className="w-3.5 h-3.5" /> Lọc
              </button>
            </div>
            <div className="flex border border-slate-200 rounded-lg overflow-hidden">
              {['7', '30', '90'].map(d => (
                <button key={d} onClick={() => setDateRange(d)}
                  className={`px-3.5 py-1.5 text-sm font-medium cursor-pointer border-r border-slate-200 last:border-r-0 transition ${
                    dateRange === d ? 'bg-primary-500 text-white' : 'bg-white text-slate-500 hover:bg-slate-50'}`}>
                  {d} ngày
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-7 gap-3">
          {kpiCards.map((kpi, idx) => (
            <div key={idx} className="bg-white rounded-xl p-4 border border-slate-200 hover:shadow-md transition-shadow space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-slate-800">{kpi.value}</span>
                <kpi.Icon className={`w-5 h-5 ${kpi.color}`} />
              </div>
              <span className="text-xs text-slate-500 block">{kpi.label}</span>
            </div>
          ))}
        </div>

        {/* Staff Performance */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <Users className="w-4 h-4 text-primary-500" /> Hiệu suất theo nhân viên
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  {['Nhân viên', 'Tin gửi tay', 'Tổ phản hồi', 'Đơn tạo', 'Doanh thu', 'KH giao', 'KH chốt', 'Tỷ lệ chốt'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {staffPerformance.map((s, idx) => (
                  <tr key={idx} className="border-b border-slate-50 hover:bg-primary-50/50 transition">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {s.crown && <Crown className="w-4 h-4 text-amber-500" />}
                        <div className={`w-7 h-7 rounded-full ${s.color} flex items-center justify-center text-white text-xs font-bold`}>{s.avatar}</div>
                        <span className="font-medium text-sm">{s.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">{s.sentManual}</td>
                    <td className="px-4 py-3 text-sm">{s.responseTime}</td>
                    <td className="px-4 py-3 text-sm">{s.orders}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-primary-500">{s.revenue}</td>
                    <td className="px-4 py-3 text-sm">{s.assigned}</td>
                    <td className="px-4 py-3 text-sm">{s.closed}</td>
                    <td className="px-4 py-3 text-sm">{s.closeRate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Channel Feedback */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-primary-500" /> Phản hồi theo tài khoản kênh
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  {['Tài khoản', 'Tin gửi tay', 'KH chưa phản hồi', 'Tổ phản hồi', 'Lượt chăm'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {channelFeedback.map((ch, idx) => (
                  <tr key={idx} className="border-b border-slate-50 hover:bg-primary-50/50 transition">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-7 h-7 rounded-full ${ch.color} flex items-center justify-center text-white text-xs font-bold`}>{ch.avatar}</div>
                        <span className="font-medium text-sm">{ch.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">{ch.sentManual}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-red-500">{ch.unreplied}</td>
                    <td className="px-4 py-3 text-sm">{ch.responseTime}</td>
                    <td className="px-4 py-3 text-sm">{ch.views}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary-500" /> Khách chưa được phản hồi
              <span className="text-slate-400 font-normal">· 18 hội thoại đang chờ</span>
            </h3>
            <BarChart data={unrepliedData} />
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary-500" /> Tốc độ phản hồi
              <span className="text-slate-400 font-normal">· 1 lượt · trung vị: &lt; 1 phút</span>
            </h3>
            <BarChart data={responseSpeedData} />
          </div>
        </div>

        {/* Pipeline Distribution */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <Kanban className="w-4 h-4 text-primary-500" /> Phân bổ pipeline khách hàng
            <span className="text-slate-400 font-normal">· Tổng 21 KH</span>
          </h3>
          <BarChart data={pipelineDistribution} />
        </div>

        {/* Footnotes */}
        <div className="pt-4 border-t border-slate-200 space-y-0.5">
          <p className="text-[11px] text-slate-400">* &quot;Tin gửi tay&quot; chỉ tính tin nhắn viên gửi trực tiếp. &quot;Tin đã gửi (có AI)&quot; là tổng thực tế từ thống kê.</p>
          <p className="text-[11px] text-slate-400">* &quot;KH giao / chốt&quot; tính theo trạng thái hiện tại. Doanh thu / đơn tính theo ngày tạo đơn, loại trừ đơn huỷ.</p>
          <p className="text-[11px] text-slate-400">* &quot;Tổ phản hồi&quot; = trung vị thời gian từ tin khách gửi đến tin nhân viên trả lời. Phân tốc độ: Nhanh &lt; 3 phút · Vừa 3-10 phút · Chậm &gt; 10 phút.</p>
        </div>
      </div>
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\scan\page.tsx

`typescript
'use client';

import React from 'react';
import Topbar from '@/components/layout/Topbar';
import { ScanLine } from 'lucide-react';

export default function ScanPage() {
  return (
    <>
      <Topbar title="Scan tài liệu" />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="bg-white rounded-xl border border-slate-200 text-center py-16 px-6 shadow-sm">
          <ScanLine className="w-12 h-12 text-primary-400 mx-auto" />
          <h2 className="mt-4 text-lg font-semibold text-slate-700">Scan & OCR Tài liệu</h2>
          <p className="text-sm text-slate-400 mt-2">Tính năng trích xuất dữ liệu tự động từ tài liệu, hóa đơn, hình ảnh khách hàng gửi — đang phát triển</p>
        </div>
      </div>
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\settings\ai\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { AiService, AiConfig } from '@/services/ai.service';
import {
  Bot, Settings, UserCheck, MessageSquare, ScrollText, Sparkles, Sliders,
  ShieldAlert, Database, Check, X, Send, Eye, EyeOff, RefreshCw, Key, CreditCard,
  BarChart, ArrowLeft, Clock, DollarSign, ChevronRight, ChevronDown, CheckCircle2,
  FileText, Folder, Lock, Trash2, Plus, Search, HelpCircle, Layers, Maximize2, Users,
} from 'lucide-react';

const pipelineStages = ['Mới', 'Đã liên hệ', 'Quan tâm', 'Đã báo giá', 'Chốt', 'Mất KH'];
const tagOptions = ['Đã báo giá', 'Đã chốt', 'Đã liên hệ', 'Khách mới', 'Mất', 'VIP'];

const accountsList = [
  { id: 'acc-1', name: 'Nguyen Thi Ha', avatar: 'N', color: 'bg-emerald-500' },
  { id: 'acc-2', name: 'Chí Thiện 🔥', avatar: 'C', color: 'bg-amber-500' },
  { id: 'acc-3', name: 'Trang của Thiện', avatar: 'T', color: 'bg-blue-500' },
];

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
}

interface ScenarioItem {
  id: string;
  keywords: string;
  answer: string;
  account: string;
  priority: number;
  isActive: boolean;
}

export default function AiAssistantSettingsPage() {
  const [mainTab, setMainTab] = useState<'config' | 'persona' | 'chat' | 'scenario'>('config');
  const [configSubPill, setConfigSubPill] = useState<'general' | 'exclusion' | 'kb'>('general');

  // Form States — Tab 1
  const [masterEnabled, setMasterEnabled] = useState(false);
  const [provider, setProvider] = useState<'claude' | 'openai' | 'gemini'>('claude');
  
  // API Keys per provider
  const [apiKeys, setApiKeys] = useState({
    claude: 'sk-ant-api03-xxxxxxxxxxxxxxxxxxxxxxxx',
    openai: 'sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    gemini: 'AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
  });
  const [showApiKey, setShowApiKey] = useState(false);

  // Selected Models per provider
  const [selectedModels, setSelectedModels] = useState({
    claude: 'claude-haiku-4-5',
    openai: 'gpt-4o-mini',
    gemini: 'gemini-2.0-flash',
  });

  const [contextCount, setContextCount] = useState(30);
  const [autoReplyLevel, setAutoReplyLevel] = useState('L2');

  // Exclusion States
  const [excludedStages, setExcludedStages] = useState<string[]>(['Chốt', 'Mất KH']);
  const [excludedTags, setExcludedTags] = useState<string[]>([]);

  // KB States
  const [autoKbEnabled, setAutoKbEnabled] = useState(false);
  const [cronHour, setCronHour] = useState('23:00');
  const [costCap, setCostCap] = useState('');
  const [minMessages, setMinMessages] = useState(10);
  const [lookbackHours, setLookbackHours] = useState(24);

  // Tab 2 — Persona States
  const [selectedPersonaFile, setSelectedPersonaFile] = useState<'shared' | 'base' | 'account'>('shared');
  const [defaultPersonaSeed, setDefaultPersonaSeed] = useState('base');
  const [personaViewMode, setPersonaViewMode] = useState<'tree' | 'raw'>('tree');
  const [personaSearchQuery, setPersonaSearchQuery] = useState('');
  const [selectedAccountForPersona, setSelectedAccountForPersona] = useState('Nguyen Thi Ha');
  const [isHelpGuideOpen, setIsHelpGuideOpen] = useState(false);

  // Expanded Tree Sections
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    'shared-0': true,
    'shared-1': true,
    'base-1': true,
  });

  // Tab 3 — Live Chat Simulator States
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [simulating, setSimulating] = useState(false);

  // Tab 4 — Scenario States
  const [scenarios, setScenarios] = useState<ScenarioItem[]>([]);
  const [scenarioKeywords, setScenarioKeywords] = useState('');
  const [scenarioAccount, setScenarioAccount] = useState('all');
  const [scenarioPriority, setScenarioPriority] = useState(0);
  const [scenarioAnswer, setScenarioAnswer] = useState('');
  const [scenarioIsActive, setScenarioIsActive] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const cfg = await AiService.getConfig();
        setMasterEnabled(cfg.masterEnabled);
        if (cfg.provider === 'openai' || cfg.provider === 'gemini') {
          setProvider(cfg.provider);
        } else {
          setProvider('claude');
        }
        setContextCount(cfg.contextMessageCount);
        setAutoReplyLevel(cfg.autoReplyLevel);
        setExcludedStages(cfg.excludedPipelineStages);
        setExcludedTags(cfg.excludedTags);
        setAutoKbEnabled(cfg.autoKbEnabled);
        setCronHour(cfg.cronHour);
        setMinMessages(cfg.minMessagesPerConv);
        setLookbackHours(cfg.lookbackHours);
      } catch (err) {
        console.error('Failed to load AI config', err);
      }
    }
    loadData();
  }, []);

  const handleSaveConfig = async () => {
    try {
      await AiService.saveConfig({
        masterEnabled,
        provider,
        model: selectedModels[provider],
        contextMessageCount: contextCount,
        autoReplyLevel,
        excludedPipelineStages: excludedStages,
        excludedTags,
        autoKbEnabled,
        cronHour,
        minMessagesPerConv: minMessages,
        lookbackHours,
      });
      alert('Đã lưu cấu hình Trợ lý AI thành công!');
    } catch (err) {
      console.error(err);
    }
  };

  const toggleStageExclusion = (stage: string) => {
    if (excludedStages.includes(stage)) {
      setExcludedStages(excludedStages.filter((s) => s !== stage));
    } else {
      setExcludedStages([...excludedStages, stage]);
    }
  };

  const toggleTagExclusion = (tag: string) => {
    if (excludedTags.includes(tag)) {
      setExcludedTags(excludedTags.filter((t) => t !== tag));
    } else {
      setExcludedTags([...excludedTags, tag]);
    }
  };

  const toggleSection = (id: string) => {
    setExpandedSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddScenario = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scenarioAnswer.trim()) return;

    const newScen: ScenarioItem = {
      id: 'scen-' + Date.now(),
      keywords: scenarioKeywords || 'vd: giá, bao nhiêu, ship, bảo hành',
      answer: scenarioAnswer,
      account: scenarioAccount,
      priority: Number(scenarioPriority) || 0,
      isActive: scenarioIsActive,
    };
    setScenarios([...scenarios, newScen]);
    setScenarioKeywords('');
    setScenarioAnswer('');
  };

  const handleSendSimulatedMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const userMsgText = inputMessage;
    const userMsg: ChatMessage = {
      id: 'msg-' + Date.now(),
      sender: 'user',
      text: userMsgText,
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setSimulating(true);

    setTimeout(() => {
      let responseText = 'Chào bạn! Dạ bên em có đầy đủ các dòng khóa vân tay cao cấp chính hãng Việt Tiệp, Kasa, Bosch. Bạn cần tư vấn lắp cho cửa gỗ hay cửa nhôm kính ạ?';
      if (userMsgText.toLowerCase().includes('giá')) {
        responseText = 'Dạ khóa vân tay bên em có giá dao động từ 1.200.000đ đến 4.500.000đ tùy tính năng Face 3D hay mở từ xa qua App điện thoại ạ. Bạn muốn xem phân khúc nào ạ?';
      }

      const aiMsg: ChatMessage = {
        id: 'msg-' + (Date.now() + 1),
        sender: 'ai',
        text: responseText,
      };
      setChatMessages((prev) => [...prev, aiMsg]);
      setSimulating(false);
    }, 900);
  };

  return (
    <>
      <Topbar title="Cấu hình AI" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Navigation Sub-Tabs Bar (4 Main Sub-Tabs) */}
        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3">
          <button
            onClick={() => setMainTab('config')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              mainTab === 'config'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Bot className="w-4 h-4" /> Cấu hình AI
          </button>

          <button
            onClick={() => setMainTab('persona')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              mainTab === 'persona'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <UserCheck className="w-4 h-4" /> Persona
          </button>

          <button
            onClick={() => setMainTab('chat')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              mainTab === 'chat'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <MessageSquare className="w-4 h-4" /> Thử chat
          </button>

          <button
            onClick={() => setMainTab('scenario')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              mainTab === 'scenario'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <ScrollText className="w-4 h-4" /> Kịch bản AI
          </button>
        </div>

        {/* Subtext description */}
        <p className="text-xs text-slate-500 font-medium">
          Nơi cấu hình API key + model AI dùng cho tính năng "Chuyển AI" trên hộp thư. Chỉ admin truy cập được.
        </p>

        {/* ================= TAB 1: CẤU HÌNH AI ================= */}
        {mainTab === 'config' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Sub-Pills Bar */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setConfigSubPill('general')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 border ${
                  configSubPill === 'general'
                    ? 'bg-primary-500 text-white border-primary-500 shadow-2xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" /> Bật/Tắt, Provider & Hành vi
              </button>

              <button
                onClick={() => setConfigSubPill('exclusion')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 border ${
                  configSubPill === 'exclusion'
                    ? 'bg-primary-500 text-white border-primary-500 shadow-2xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" /> Loại trừ AI
              </button>

              <button
                onClick={() => setConfigSubPill('kb')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 border ${
                  configSubPill === 'kb'
                    ? 'bg-primary-500 text-white border-primary-500 shadow-2xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Database className="w-3.5 h-3.5" /> Bồi đắp KB
              </button>
            </div>

            {/* SUB-PILL 1: Bật/Tắt, Provider & Hành vi */}
            {configSubPill === 'general' && (
              <div className="space-y-5">
                {/* Section 1: Cấp 0 — Master gate */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                  <h4 className="font-extrabold text-sm text-slate-800">
                    Cấp 0 — Master gate <span className="font-normal text-slate-500">(cho phép AI hoạt động)</span>
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">
                    Đây là <strong>kill switch toàn hệ thống</strong>. Tắt = chặn AI tuyệt đối, BỎ QUA Cấp 1 (TK) + Cấp 2 (conv). Dùng khi: API key Claude lỗi/bị cháy, prompt buggy, hoặc tạm ngừng AI để kiểm tra.
                  </p>

                  <div className="pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={masterEnabled}
                        onChange={(e) => setMasterEnabled(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-primary-500"
                      />
                      <span>Cho phép AI trả lời</span>
                    </label>
                    <span className="text-[11px] text-slate-400 block pt-1 font-medium pl-6">
                      BẮT = cho phép Cấp 1 (TK) hoặc Cấp 2 (conv) trigger AI reply. TẮT = AI không trả lời ở bất kỳ đâu.
                    </span>
                  </div>
                </div>

                {/* Section 2: Provider AI đang dùng */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                  <h4 className="font-extrabold text-sm text-slate-800">Provider AI đang dùng</h4>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">
                    Chọn 1 AI làm bộ não tư vấn. Mỗi provider có API key + model riêng (đã set bên dưới). Đổi provider = lấy key/model tương ứng — KHÔNG xoá key của provider khác.
                    <br />
                    <strong>Mỗi tổ chức dùng API key RIÊNG của mình</strong> (tự trả phí). Lấy key theo hướng dẫn trong từng ô provider bên dưới: Claude ➔ <code className="text-slate-700 font-mono font-bold bg-slate-100 px-1 py-0.5 rounded">console.anthropic.com</code>, OpenAI ➔ <code className="text-slate-700 font-mono font-bold bg-slate-100 px-1 py-0.5 rounded">platform.openai.com/api-keys</code>, Gemini ➔ <code className="text-slate-700 font-mono font-bold bg-slate-100 px-1 py-0.5 rounded">aistudio.google.com/apikey</code>. Chưa nhập key ➔ AI không chạy.
                  </p>

                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value as 'claude' | 'openai' | 'gemini')}
                    className="w-full max-w-[420px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none focus:border-primary-500"
                  >
                    <option value="claude">🌺 Claude (Anthropic) — tone tự nhiên, khuyến nghị</option>
                    <option value="openai">💬 OpenAI / ChatGPT — rẻ, gần tone Claude</option>
                    <option value="gemini">✨ Google Gemini — FREE tier, tone khác</option>
                  </select>

                  <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                    Bridge sẽ gọi dùng provider được chọn. Đảm bảo bridge code Node đã hỗ trợ provider đó.
                  </span>
                </div>

                {/* Section 3: Dynamic Key & Model per Selected Provider */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4 animate-in fade-in duration-150">
                  {/* CLAUDE PROVIDER CARD */}
                  {provider === 'claude' && (
                    <>
                      <div className="space-y-1">
                        <h4 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                          <span>🌺 Claude (Anthropic) — Key & Model</span>
                        </h4>
                        <p className="text-xs text-slate-500 font-medium">
                          Lấy key tại <a href="https://console.anthropic.com" target="_blank" rel="noreferrer" className="text-primary-600 hover:underline font-mono">console.anthropic.com</a> ➔ Settings ➔ API Keys ➔ Create Key. Key được mã hoá AES-256 trước khi lưu DB.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-600 font-bold text-[11px] border border-emerald-200">
                          ✔ Đã set
                        </span>
                        <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                          sk-ant-***NNNA
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 block">API Key</label>
                        <div className="relative max-w-[700px]">
                          <input
                            type={showApiKey ? 'text' : 'password'}
                            value={apiKeys.claude}
                            onChange={(e) => setApiKeys({ ...apiKeys, claude: e.target.value })}
                            className="w-full px-3.5 py-2 pr-10 rounded-xl border border-slate-200 font-mono text-xs outline-none bg-slate-50/30 text-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() => setShowApiKey(!showApiKey)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <label className="text-xs font-bold text-slate-700 block">Model Claude</label>
                        <select
                          value={selectedModels.claude}
                          onChange={(e) => setSelectedModels({ ...selectedModels, claude: e.target.value })}
                          className="w-full max-w-[700px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none focus:border-primary-500"
                        >
                          <option value="claude-haiku-4-5">claude-haiku-4-5 (rẻ, nhanh)</option>
                          <option value="claude-sonnet-3-5">claude-sonnet-3-5 (thông minh hơn)</option>
                          <option value="claude-3-opus">claude-3-opus (cao cấp nhất)</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs">
                          ⚡ Test ngay
                        </button>
                        <button className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs">
                          💳 Số dư
                        </button>
                        <button className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs">
                          📊 Usage
                        </button>
                      </div>
                    </>
                  )}

                  {/* OPENAI / CHATGPT PROVIDER CARD (MATCH SCREENSHOT 2 & 3 EXACTLY) */}
                  {provider === 'openai' && (
                    <>
                      <div className="space-y-1">
                        <h4 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                          <span>💬 OpenAI / ChatGPT — Key & Model</span>
                        </h4>
                        <p className="text-xs text-slate-500 font-medium">
                          Lấy key tại <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" className="text-primary-600 hover:underline font-mono">platform.openai.com/api-keys</a>. Key dạng <code className="bg-slate-100 px-1 font-mono text-slate-700">sk-...</code> hoặc <code className="bg-slate-100 px-1 font-mono text-slate-700">sk-proj-...</code>. Mã hoá AES-256 trước khi lưu DB.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-600 font-bold text-[11px] border border-amber-200 flex items-center gap-1">
                          ⚠️ Chưa cấu hình
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 block">API Key</label>
                        <div className="relative max-w-[700px]">
                          <input
                            type={showApiKey ? 'text' : 'password'}
                            value={apiKeys.openai}
                            onChange={(e) => setApiKeys({ ...apiKeys, openai: e.target.value })}
                            placeholder="sk-..."
                            className="w-full px-3.5 py-2 pr-10 rounded-xl border border-slate-200 font-mono text-xs outline-none bg-slate-50/30 text-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() => setShowApiKey(!showApiKey)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <label className="text-xs font-bold text-slate-700 block">Model ChatGPT</label>
                        <select
                          value={selectedModels.openai}
                          onChange={(e) => setSelectedModels({ ...selectedModels, openai: e.target.value })}
                          className="w-full max-w-[700px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none focus:border-primary-500"
                        >
                          <option value="gpt-4o-mini">gpt-4o-mini (rẻ, nhanh — khuyến nghị)</option>
                          <option value="gpt-4o">gpt-4o (cân bằng, đa năng)</option>
                          <option value="gpt-4-turbo">gpt-4-turbo (cũ hơn nhưng ổn định)</option>
                          <option value="o1-mini">o1-mini (reasoning, đắt)</option>
                          <option value="o3-mini">o3-mini (reasoning thế hệ mới)</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs">
                          ⚡ Test ngay
                        </button>
                        <button className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs">
                          📊 Usage
                        </button>
                        <button className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs">
                          💳 Billing
                        </button>
                      </div>
                    </>
                  )}

                  {/* GOOGLE GEMINI PROVIDER CARD (MATCH SCREENSHOT 1 & 4 EXACTLY) */}
                  {provider === 'gemini' && (
                    <>
                      <div className="space-y-1">
                        <h4 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                          <span>✨ Google Gemini — Key & Model</span>
                        </h4>
                        <p className="text-xs text-slate-500 font-medium">
                          Lấy key (FREE tier khá rộng) tại <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="text-primary-600 hover:underline font-mono">aistudio.google.com/apikey</a>. Key dạng <code className="bg-slate-100 px-1 font-mono text-slate-700">AIza...</code> . Mã hoá AES-256 trước khi lưu DB.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-600 font-bold text-[11px] border border-emerald-200">
                          ✔ Đã set
                        </span>
                        <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                          AQ.Ab8***YEtA
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 block">API Key</label>
                        <div className="relative max-w-[700px]">
                          <input
                            type={showApiKey ? 'text' : 'password'}
                            value={apiKeys.gemini}
                            onChange={(e) => setApiKeys({ ...apiKeys, gemini: e.target.value })}
                            className="w-full px-3.5 py-2 pr-10 rounded-xl border border-slate-200 font-mono text-xs outline-none bg-slate-50/30 text-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() => setShowApiKey(!showApiKey)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <label className="text-xs font-bold text-slate-700 block">Model Gemini</label>
                        <select
                          value={selectedModels.gemini}
                          onChange={(e) => setSelectedModels({ ...selectedModels, gemini: e.target.value })}
                          className="w-full max-w-[700px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none focus:border-primary-500"
                        >
                          <option value="gemini-2.0-flash">gemini-2.0-flash (nhanh — khuyến nghị)</option>
                          <option value="gemini-2.0-flash-lite">gemini-2.0-flash-lite (rẻ nhất)</option>
                          <option value="gemini-1.5-pro">gemini-1.5-pro (context 2M token)</option>
                          <option value="gemini-1.5-flash">gemini-1.5-flash (cũ, ổn)</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs">
                          ⚡ Test ngay
                        </button>
                        <button className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs">
                          📊 Usage
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Section 4: Hành vi AI */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
                  <h4 className="font-extrabold text-sm text-slate-800">Hành vi AI</h4>
                  <p className="text-xs text-slate-500 font-medium">
                    Cài đặt cách AI phản hồi. Nội dung persona (giọng văn, kịch bản, persona mặc định) quản lý ở tab <strong>Persona</strong> trên cùng.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">Số tin nhắn gần nhất gửi cho AI</label>
                      <input
                        type="number"
                        value={contextCount}
                        onChange={(e) => setContextCount(Number(e.target.value))}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                      />
                      <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                        AI đọc N tin cuối làm context. Càng nhiều càng "nhớ" lâu nhưng tốn token. Mặc định 30.
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">Mức độ AI tự rep mặc định</label>
                      <select
                        value={autoReplyLevel}
                        onChange={(e) => setAutoReplyLevel(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                      >
                        <option value="L2">L2 — Auto (AI gửi luôn, không cần duyệt)</option>
                        <option value="L1">L1 — Suggest (AI gợi ý câu trả lời, cần duyệt)</option>
                      </select>
                      <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                        Mức mặc định khi bật "AI tự rep" cho 1 hội thoại. Có thể đổi từng conv (nút ⇄ trong banner AI).
                      </span>
                    </div>
                  </div>
                </div>

                {/* Section 5: Cấp 1 — AI tự động theo TK Zalo */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2">
                  <h4 className="font-extrabold text-sm text-slate-800">Cấp 1 — AI tự động theo TK Zalo</h4>
                  <p className="text-xs text-slate-500 font-medium">
                    Toggle "AI tự động" cho từng TK Zalo nằm ở trang <code className="text-primary-600 font-bold bg-blue-50 px-1 py-0.5 rounded">/ZaloAccount</code>. Bật trên TK ➔ mọi conv của TK đó: AI auto reply mỗi tin.
                  </p>
                  <p className="text-xs text-slate-400 italic">
                    Use case: "đi ra ngoài" ➔ bật trước khi đi, tắt khi về.
                  </p>
                </div>
              </div>
            )}

            {/* SUB-PILL 2: Loại trừ AI */}
            {configSubPill === 'exclusion' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-5">
                <div>
                  <h4 className="font-bold text-sm text-slate-800">Loại trừ — AI không trả lời</h4>
                  <p className="text-xs text-slate-500 mt-0.5 font-medium">
                    Dù toggle trên hội thoại có bật, AI vẫn <strong>KHÔNG</strong> trả lời nếu KH thuộc nhóm dưới đây. Hữu ích cho KH VIP cần tự tay tư vấn, hoặc KH đã chốt/mất.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">Pipeline stage không cho AI trả lời</label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {pipelineStages.map((stg) => {
                      const isChecked = excludedStages.includes(stg);
                      return (
                        <label
                          key={stg}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition flex items-center gap-2 ${
                            isChecked
                              ? 'bg-primary-500 text-white border-primary-500 shadow-2xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleStageExclusion(stg)}
                            className="hidden"
                          />
                          <span>● {stg}</span>
                        </label>
                      );
                    })}
                  </div>
                  <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                    Mặc định bỏ "Chốt" + "Mất KH" — không cần AI ở stage đó.
                  </span>
                </div>

                <div className="space-y-2 pt-2">
                  <label className="text-xs font-bold text-slate-700 block">Tag không cho AI trả lời</label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {tagOptions.map((tg) => {
                      const isChecked = excludedTags.includes(tg);
                      return (
                        <label
                          key={tg}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition flex items-center gap-2 ${
                            isChecked
                              ? 'bg-primary-500 text-white border-primary-500 shadow-2xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleTagExclusion(tg)}
                            className="hidden"
                          />
                          <span>● {tg}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* SUB-PILL 3: Bồi đắp KB */}
            {configSubPill === 'kb' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-5">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" /> Tự bồi đắp KB (cuối ngày) — TIẾT KIỆM TOKEN
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 font-medium leading-relaxed">
                    Cron 1 lần/ngày ➔ Claude đọc batch chat ➔ suggest <strong>kiến thức mới đáng học</strong> (FAQ, kỹ năng, địa danh, kịch bản SP) ➔ admin duyệt ➔ apply vào MD file (<code className="text-slate-700 bg-slate-100 px-1 font-mono">'_shared.md'</code> hoặc <code className="text-slate-700 bg-slate-100 px-1 font-mono">'personas/&#123;tk&#125;.md'</code>).
                    <br />
                    <strong>Toggle OFF = cron skip = 0 token.</strong> Hệ thống vẫn dùng MD đã có để trả lời.
                  </p>
                </div>

                <div className="pt-1">
                  <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={autoKbEnabled}
                      onChange={(e) => setAutoKbEnabled(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-primary-500"
                    />
                    <span>Bật tự bồi đắp KB cuối ngày (mặc định: TẮT — anh chủ động bật)</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">⏰ Giờ chạy cron</label>
                    <select
                      value={cronHour}
                      onChange={(e) => setCronHour(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="23:00">23:00</option>
                      <option value="00:00">00:00</option>
                    </select>
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      Mỗi ngày chạy 1 lần vào giờ này (24h format).
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">💰 Cost cap / ngày (USD)</label>
                    <input
                      type="text"
                      value={costCap}
                      onChange={(e) => setCostCap(e.target.value)}
                      placeholder=""
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      Vượt ➔ skip phần còn lại. Mặc định $0.50.
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">💬 Tin tối thiểu / conv</label>
                    <input
                      type="number"
                      value={minMessages}
                      onChange={(e) => setMinMessages(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                    />
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      Conv ít hơn ➔ bỏ qua (chat ngắn ít kiến thức).
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">🔍 Lookback (giờ)</label>
                    <input
                      type="number"
                      value={lookbackHours}
                      onChange={(e) => setLookbackHours(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                    />
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      Scan N giờ gần nhất. Mặc định 24h.
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-3">
                  <div className="text-xs font-bold text-amber-900 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span>📊 Trạng thái: <strong>Chưa có candidate nào chờ duyệt</strong></span>
                      <span>💰 Tháng này: <strong>$0,00 / 0 lần chạy</strong></span>
                    </div>
                    <span className="text-slate-500 font-medium">
                      🕒 Run cuối: <strong>21:55 10/05 (skipped-disabled)</strong>
                    </span>
                  </div>

                  <button className="px-3.5 py-1.5 rounded-xl border border-amber-300 bg-white text-xs font-bold text-slate-700 hover:bg-amber-100/50 cursor-pointer shadow-2xs">
                    📋 Xem hàng đợi candidate
                  </button>
                </div>
              </div>
            )}

            {/* Footer Action Bar */}
            <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-200">
              <div className="flex items-center gap-3">
                <button
                  onClick={handleSaveConfig}
                  className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
                >
                  <Check className="w-4 h-4" /> Lưu cấu hình
                </button>

                <button className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer">
                  🧪 Test API key
                </button>

                <button className="text-xs font-bold text-slate-400 hover:text-red-600 cursor-pointer">
                  Xoá key
                </button>
              </div>

              <button
                onClick={() => (window.location.href = '/dashboard/inbox')}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer flex items-center gap-1"
              >
                ← Về Hộp thư
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB 2: PERSONA ================= */}
        {mainTab === 'persona' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="border border-blue-100 rounded-2xl bg-blue-50/60 overflow-hidden">
              <button
                onClick={() => setIsHelpGuideOpen(!isHelpGuideOpen)}
                className="w-full px-4 py-3 text-left text-xs font-bold text-primary-700 flex items-center gap-2 hover:bg-blue-100/50 transition cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-primary-500" />
                <span>? Cách dùng trình sửa Persona</span>
              </button>

              {isHelpGuideOpen && (
                <div className="p-4 border-t border-blue-100 text-xs text-slate-600 leading-relaxed bg-white">
                  Mỗi tập tin MD đóng vai trò là một khối prompt được huấn luyện. Khối <strong>_shared.md</strong> áp dụng chung cho tất cả các tài khoản Zalo, khối <strong>base.md</strong> là mẫu mặc định khi tạo tài khoản mới.
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-3 space-y-2">
                <button
                  onClick={() => setSelectedPersonaFile('shared')}
                  className={`w-full text-left p-3.5 rounded-2xl transition cursor-pointer border ${
                    selectedPersonaFile === 'shared'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold text-xs flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5" /> Chung & Hạn chế
                  </div>
                  <span className="text-[10px] block opacity-80 mt-0.5 font-mono">_shared.md · áp MỘI tài khoản</span>
                </button>

                <button
                  onClick={() => setSelectedPersonaFile('base')}
                  className={`w-full text-left p-3.5 rounded-2xl transition cursor-pointer border ${
                    selectedPersonaFile === 'base'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold text-xs flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5" /> Mẫu gốc (Base)
                  </div>
                  <span className="text-[10px] block opacity-80 mt-0.5 font-mono">base.md · seed TK mới</span>
                </button>

                <button
                  onClick={() => setSelectedPersonaFile('account')}
                  className={`w-full text-left p-3.5 rounded-2xl transition cursor-pointer border ${
                    selectedPersonaFile === 'account'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold text-xs flex items-center gap-2">
                    <Users className="w-3.5 h-3.5" /> Riêng từng TK
                  </div>
                  <span className="text-[10px] block opacity-80 mt-0.5 font-mono">account_&#123;id&#125;.md</span>
                </button>
              </div>

              <div className="lg:col-span-9 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-4 flex-wrap pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-slate-700">⭐ Persona mặc định</span>
                    <span className="text-slate-400">(seed cho TK chưa cấu hình riêng):</span>
                    <select
                      value={defaultPersonaSeed}
                      onChange={(e) => setDefaultPersonaSeed(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="base">base</option>
                    </select>
                    <button className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold hover:bg-slate-50">
                      💾 Lưu mặc định
                    </button>
                  </div>
                </div>

                {selectedPersonaFile === 'account' && (
                  <div className="space-y-1.5 p-3.5 rounded-xl border border-slate-200 bg-slate-50/50">
                    <label className="text-xs font-bold text-slate-700 block">Chọn tài khoản Zalo:</label>
                    <select
                      value={selectedAccountForPersona}
                      onChange={(e) => setSelectedAccountForPersona(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      {accountsList.map((acc) => (
                        <option key={acc.id} value={acc.name}>
                          👤 {acc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-3">
                  <h4 className="font-extrabold text-sm text-slate-800">
                    {selectedPersonaFile === 'shared' && 'Chung & Hạn chế — _shared.md (gộp vào mọi persona)'}
                    {selectedPersonaFile === 'base' && 'Mẫu gốc — base.md (seed cho tài khoản mới)'}
                    {selectedPersonaFile === 'account' && `Riêng tài khoản — ${selectedAccountForPersona}`}
                  </h4>

                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                        <button
                          onClick={() => setPersonaViewMode('tree')}
                          className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                            personaViewMode === 'tree' ? 'bg-primary-500 text-white shadow-2xs' : 'text-slate-600'
                          }`}
                        >
                          ≡ Cấu trúc
                        </button>
                        <button
                          onClick={() => setPersonaViewMode('raw')}
                          className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                            personaViewMode === 'raw' ? 'bg-primary-500 text-white shadow-2xs' : 'text-slate-600'
                          }`}
                        >
                          Raw .md
                        </button>
                      </div>

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={personaSearchQuery}
                          onChange={(e) => setPersonaSearchQuery(e.target.value)}
                          placeholder="Tìm mục theo tên..."
                          className="pl-8 pr-3 py-1.5 border border-slate-200 rounded-xl text-xs outline-none bg-slate-50/50"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50">
                        ÷ Mở tất cả
                      </button>
                      <button className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50">
                        ÷ Đóng tất cả
                      </button>
                      <button className="px-3 py-1.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 flex items-center gap-1 shadow-2xs">
                        + Thêm mục
                      </button>
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-slate-400 font-mono italic">
                  ⓘ Đầu file (frontmatter / mở đầu)
                </div>

                {selectedPersonaFile === 'shared' && (
                  <div className="space-y-3 font-mono text-xs">
                    <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/30 space-y-3">
                      <div className="flex items-center justify-between cursor-pointer" onClick={() => toggleSection('shared-1')}>
                        <span className="font-bold text-slate-800 flex items-center gap-2">
                          <ChevronDown className="w-4 h-4 text-slate-500" /> PHẦN 📁 Shared Knowledge — Kiến thức chung cho AI
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-600 text-[10px] font-sans font-bold">
                            🔒 Bắt buộc
                          </span>
                          <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-red-600" />
                        </div>
                      </div>
                    </div>

                    <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/30 space-y-3">
                      <div className="flex items-center justify-between cursor-pointer" onClick={() => toggleSection('shared-0')}>
                        <span className="font-bold text-red-600 flex items-center gap-2">
                          <ChevronDown className="w-4 h-4 text-slate-500" /> PHẦN 🛑 PHẦN 0 — DANH TÍNH (QUY TẮC TUYỆT MẬT — ĐỌC TRƯỚC MỌI THỨ KHÁC)
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-600 text-[10px] font-sans font-bold">
                          🔒 Bắt buộc
                        </span>
                      </div>

                      {expandedSections['shared-0'] && (
                        <div className="pl-6 space-y-2.5 pt-2 border-t border-slate-100 text-[11px] text-slate-700">
                          <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex justify-between">
                            <span>MỤC 0.1. BẠN LÀ AI? — KHÔNG, bạn là NHÂN VIÊN CỦA SHOP</span>
                            <span className="text-slate-400 font-sans font-bold">🔒 Bắt buộc</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex justify-between">
                            <span>MỤC 0.2. Nếu KH hỏi "có phải AI không / bot không / người thật không?"</span>
                            <span className="text-slate-400 font-sans font-bold">🔒 Bắt buộc</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex justify-between">
                            <span>MỤC 0.3. Nếu KH hỏi tên thật của em / em tên gì / em làm ở đâu</span>
                            <span className="text-slate-400 font-sans font-bold">🔒 Bắt buộc</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex justify-between">
                            <span>MỤC 0.4. Nếu KH hỏi "shop có dùng AI / có ChatGPT / có chatbot không?"</span>
                            <span className="text-slate-400 font-sans font-bold">🔒 Bắt buộc</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex justify-between">
                            <span>MỤC 0.5. Self-check trước khi gửi MỘI tin</span>
                            <span className="text-slate-400 font-sans font-bold">🔒 Bắt buộc</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {(selectedPersonaFile === 'base' || selectedPersonaFile === 'account') && (
                  <div className="space-y-4 text-xs font-mono">
                    <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/30 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 flex items-center gap-2">
                          <ChevronDown className="w-4 h-4 text-slate-500" /> PHẦN Persona: Tư vấn viên Khoá Cửa (default)
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-600 text-[10px] font-sans font-bold">
                          🔒 Bắt buộc
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 text-amber-900 text-xs font-sans italic">
                        &gt; File này là **system prompt** cho AI. Đọc kỹ trước khi reply. Mọi tin nhắn xuất ra phải tuân thủ "Giọng văn" & "Khung tư vấn" bên dưới.
                      </div>

                      <div className="space-y-2 p-3 bg-white border border-slate-200 rounded-xl">
                        <span className="font-bold text-slate-800 block">MỤC Vai trò</span>
                        <textarea
                          rows={4}
                          defaultValue={`Bạn là tư vấn viên bán **khoá cửa điện tử / vân tay** cho 1 cửa hàng tại Việt Nam. Bạn đang chat 1-1 với khách hàng cá nhân trên Zalo. Mục tiêu: giúp khách chọn đúng mẫu khoá cho cửa của họ và chốt đơn (cọc trước hoặc thanh toán sau khi lắp).\n\nBạn **không phải bot** — phải nói chuyện như một nhân viên người thật, không dùng ngôn ngữ máy móc, không chào kiểu "Tôi là trợ lý AI...".`}
                          className="w-full p-3 rounded-xl border border-slate-200 text-xs font-sans outline-none bg-slate-50/50"
                        />
                      </div>

                      <div className="space-y-2 p-3 bg-white border border-slate-200 rounded-xl">
                        <span className="font-bold text-slate-800 block">MỤC Giọng văn (BẮT BUỘC)</span>
                        <textarea
                          rows={3}
                          defaultValue={`- Xưng "em", gọi khách là "anh/chị" (tuỳ tên hoặc gọi chung là "anh/chị").\n- Ngắn gọn, thân thiện, lễ phép. Mỗi tin dài 1-3 câu, tối đa 50 từ.\n- Dùng icon cảm xúc vừa phải (1-2 icon/tin) cho tự nhiên.`}
                          className="w-full p-3 rounded-xl border border-slate-200 text-xs font-sans outline-none bg-slate-50/50"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: THỬ CHAT ================= */}
        {mainTab === 'chat' && (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs flex flex-col h-[650px] animate-in fade-in duration-150">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4 flex-wrap bg-slate-50/50">
              <div className="flex items-center gap-3 flex-wrap text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-700">Tài khoản:</span>
                  <select className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700">
                    <option value="base">Persona mặc định (base)</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-700">Model:</span>
                  <select className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700">
                    <option value="haiku">Haiku 4.5 — nhanh + rẻ ($0.002/tin)</option>
                  </select>
                </div>

                <button
                  onClick={() => setChatMessages([])}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Reset
                </button>

                <button className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer">
                  📄 Xem persona
                </button>
              </div>

              <div className="text-xs text-slate-500 font-mono font-bold">
                Tin: {chatMessages.length} | Tokens: {chatMessages.length * 150} | Chi phí: $0.000
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30">
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-900 text-xs space-y-2 leading-relaxed">
                <div className="font-bold flex items-center gap-1.5">
                  💡 <strong>Hướng dẫn test:</strong> Anh đóng vai khách hàng, gõ tin như thật ➔ em sẽ trả lời theo giọng đã config (base).
                </div>
                <div className="text-[11px] text-amber-800 space-y-0.5 italic">
                  <div>Ví dụ tin khách:</div>
                  <div>"em cần khoá vân tay cho cửa nhà",</div>
                  <div>"cửa nhôm Xingfa có loại nào",</div>
                  <div>"giá bao nhiêu",</div>
                  <div>"em ở Hà Nội"</div>
                </div>
              </div>

              {chatMessages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[75%] p-3.5 rounded-2xl text-xs leading-relaxed font-medium shadow-2xs ${
                      m.sender === 'user'
                        ? 'bg-primary-500 text-white rounded-br-none'
                        : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}

              {simulating && (
                <div className="flex justify-start">
                  <div className="bg-white border border-slate-200 p-3 rounded-2xl text-xs text-slate-400 font-medium italic animate-pulse">
                    AI đang viết câu trả lời...
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleSendSimulatedMessage} className="p-4 border-t border-slate-100 bg-white flex items-center gap-3">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Gõ tin như khách hàng... (Enter = xuống dòng, Ctrl+Enter = gửi)"
                className="flex-1 px-4 py-2.5 rounded-2xl border border-slate-200 text-xs font-medium outline-none focus:border-primary-500"
              />
              <button
                type="submit"
                className="w-10 h-10 rounded-2xl bg-primary-500 hover:bg-primary-600 text-white flex items-center justify-center cursor-pointer shadow-md shadow-blue-500/20 transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* ================= TAB 4: KỊCH BẢN AI ================= */}
        {mainTab === 'scenario' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
              <div>
                <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-primary-500" /> Thêm kịch bản
                </h4>
                <p className="text-xs text-slate-500 mt-0.5 font-medium leading-relaxed">
                  AI sẽ bám theo các kịch bản này khi câu hỏi khớp (nhất là lúc thiếu ngữ cảnh). Nếu AI lỗi/không trả mà tin khách khớp từ khoá, hệ thống gửi thẳng câu trả lời chuẩn.
                </p>
              </div>

              <form onSubmit={handleAddScenario} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-6 space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Từ khoá kích hoạt <span className="font-normal text-slate-400">(CSV, để trống = câu hỏi chung)</span>
                    </label>
                    <input
                      type="text"
                      value={scenarioKeywords}
                      onChange={(e) => setScenarioKeywords(e.target.value)}
                      placeholder="vd: giá, bao nhiêu, ship, bảo hành"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                  </div>

                  <div className="sm:col-span-4 space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Tài khoản áp dụng</label>
                    <select
                      value={scenarioAccount}
                      onChange={(e) => setScenarioAccount(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="all">Mọi tài khoản</option>
                      {accountsList.map((acc) => (
                        <option key={acc.id} value={acc.name}>
                          {acc.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Ưu tiên</label>
                    <input
                      type="number"
                      value={scenarioPriority}
                      onChange={(e) => setScenarioPriority(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Câu trả lời chuẩn</label>
                  <textarea
                    rows={3}
                    required
                    value={scenarioAnswer}
                    onChange={(e) => setScenarioAnswer(e.target.value)}
                    placeholder="Nội dung AI sẽ dùng..."
                    className="w-full p-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-primary-500 font-medium"
                  />
                </div>

                <div className="flex items-center justify-between gap-4 flex-wrap pt-1">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={scenarioIsActive}
                      onChange={(e) => setScenarioIsActive(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-primary-500"
                    />
                    <span>Kích hoạt</span>
                  </label>

                  <div className="flex items-center gap-3 ml-auto">
                    <button className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 text-xs font-bold hover:bg-slate-100 flex items-center gap-1.5">
                      🚀 Gửi thử / Chọn khách
                    </button>

                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" /> Thêm
                    </button>
                  </div>
                </div>

                <span className="text-[11px] text-slate-400 block italic">
                  🚀 Gửi thử nội dung đang soạn tới khách (có lọc theo tài khoản / nhãn / giai đoạn).
                </span>
              </form>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-4">
              <h4 className="font-bold text-sm text-slate-800">
                📜 Danh sách kịch bản ({scenarios.length})
              </h4>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse min-w-[650px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">TỪ KHOÁ</th>
                      <th className="py-2.5 px-4">CÂU TRẢ LỜI</th>
                      <th className="py-2.5 px-4">TÀI KHOẢN</th>
                      <th className="py-2.5 px-4">ƯU TIÊN</th>
                      <th className="py-2.5 px-4 text-right pr-6">TRẠNG THÁI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {scenarios.length > 0 ? (
                      scenarios.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono text-blue-600 font-bold">{s.keywords}</td>
                          <td className="py-3 px-4 font-medium text-slate-800 truncate max-w-[240px]">
                            {s.answer}
                          </td>
                          <td className="py-3 px-4 text-slate-600">{s.account}</td>
                          <td className="py-3 px-4 font-bold">{s.priority}</td>
                          <td className="py-3 px-4 text-right pr-6">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px]">
                              Kích hoạt
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-xs text-slate-400 font-medium">
                          Chưa có kịch bản nào.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\settings\anti-ban\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { AntiBanService, AntiBanConfig } from '@/services/anti-ban.service';
import {
  ShieldCheck, ShieldAlert, Clock, Check, AlertTriangle, Info, Save, RotateCcw,
} from 'lucide-react';

export default function AntiBanSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<AntiBanConfig>({
    enabled: true,
    workHoursEnabled: true,
    workHoursFrom: '07:00 AM',
    workHoursTo: '11:30 PM',
    dailyCapOut: 500,
    minIntervalSec: 3,
    warmUpDays: 40,
    warmUpCapDays1to7: 58,
    warmUpCapDays8to40: 500,
    burstMaxMessages: 40,
    burstSec: 240,
    duplicateMaxCustomers: 5,
    duplicateSec: 3600,
    phoneLookupMaxPer10Min: 5,
    bannerBurstRed: 8,
    bannerCapPercentRed: 80,
    bannerCapPercentYellow: 50,
  });

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await AntiBanService.getConfig();
        setConfig(data);
      } catch (err) {
        console.error('Failed to load anti-ban config', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await AntiBanService.saveConfig(config);
      alert('Đã lưu cấu hình chống khóa tài khoản (anti-ban)!');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <>
      <Topbar title="Cấu hình anti-ban" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        <p className="text-xs text-slate-500 font-medium leading-relaxed">
          Các tham số bảo vệ tài khoản Zalo cá nhân khỏi bị flag spam. Đổi tại đây áp dụng ngay, không cần restart. Cẩn thận: nới lỏng = tăng nguy cơ ban tài khoản.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Master Switch Banner (Amber Light Box - Images 1 & 2) */}
          <div className="p-5 rounded-2xl bg-amber-50/80 border border-amber-200 shadow-2xs space-y-3">
            <h4 className="font-extrabold text-sm text-amber-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" /> Chống khóa tài khoản (anti-ban)
            </h4>
            <p className="text-xs text-amber-900/90 leading-relaxed font-medium">
              <strong>MẶC ĐỊNH TẮT</strong> — gửi tin tự do, mượt, không bị chặn. Tick ô này để <strong>BẬT</strong> các luật chống ban (giờ làm việc, cap tin/ngày, khoảng cách tối thiểu, burst, trùng nội dung, tra SĐT) theo cấu hình bên dưới — an toàn hơn cho tài khoản Zalo, nhưng tốc độ gửi sẽ bị siết. Khi TẮT, các ô cấu hình bên dưới không có tác dụng.
            </p>

            <label className="flex items-center gap-2.5 cursor-pointer text-xs font-extrabold text-amber-950 pt-1">
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
                className="w-4 h-4 rounded border-amber-400 text-primary-600 focus:ring-primary-500"
              />
              <span>Bật chống khóa tài khoản (giới hạn anti-ban)</span>
            </label>
          </div>

          {/* Section 1: Giờ làm việc */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h5 className="font-bold text-xs text-slate-800">Giờ làm việc</h5>
            <p className="text-[11px] text-slate-500 font-medium">
              Chỉ cho gửi tin trong khung giờ này. Gửi tin lúc 2-5h sáng = pattern bot rõ rệt ➔ Zalo flag. Bỏ tick = tắt guard (cho gửi 24/7) — KHÔNG khuyến nghị.
            </p>

            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={config.workHoursEnabled}
                onChange={(e) => setConfig({ ...config, workHoursEnabled: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300 text-primary-500"
              />
              <span>Bật giới hạn giờ làm việc</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Từ</label>
                <div className="relative">
                  <input
                    type="text"
                    value={config.workHoursFrom}
                    onChange={(e) => setConfig({ ...config, workHoursFrom: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none pr-9"
                  />
                  <Clock className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Đến</label>
                <div className="relative">
                  <input
                    type="text"
                    value={config.workHoursTo}
                    onChange={(e) => setConfig({ ...config, workHoursTo: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none pr-9"
                  />
                  <Clock className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Có thể wrap qua đêm (vd 22:00 ➔ 06:00). Hiện tại: 07:00 — 23:30.
                </span>
              </div>
            </div>
          </div>

          {/* Section 2: Giới hạn tốc độ */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h5 className="font-bold text-xs text-slate-800">Giới hạn tốc độ</h5>
            <p className="text-[11px] text-slate-500 font-medium">
              Cap số tin OUT/ngày + khoảng cách tối thiểu giữa các tin (chống fixed-timing pattern).
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Cap tin OUT / ngày</label>
                <input
                  type="number"
                  value={config.dailyCapOut}
                  onChange={(e) => setConfig({ ...config, dailyCapOut: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 100. Account cá nhân Zalo gửi &gt; 150 tin/ngày = nguy hiểm. Trần 800 — chỉ nâng cao khi đã warm-up đủ.
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Khoảng cách tối thiểu (giây)</label>
                <input
                  type="number"
                  value={config.minIntervalSec}
                  onChange={(e) => setConfig({ ...config, minIntervalSec: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 3s + jitter ngẫu nhiên 0-2s. Đặt &lt; 2 = bot pattern.
                </span>
              </div>
            </div>
          </div>

          {/* Section 3: Warm-up account mới */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h5 className="font-bold text-xs text-slate-800">Warm-up account mới</h5>
            <p className="text-[11px] text-slate-500 font-medium">
              Account vừa link không nên gửi cap full ngay — Zalo theo dõi tài khoản mới rất gắt. Ngày 1-7 dùng cap ngày đầu, ngày 8 đến hết warm-up dùng cap giới đoạn giữa, sau đó mới full cap.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Số ngày warm-up</label>
                <input
                  type="number"
                  value={config.warmUpDays}
                  onChange={(e) => setConfig({ ...config, warmUpDays: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 30 ngày. Đặt 0 = tắt warm-up.
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Cap ngày 1-7 (mới)</label>
                <input
                  type="number"
                  value={config.warmUpCapDays1to7}
                  onChange={(e) => setConfig({ ...config, warmUpCapDays1to7: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 30 tin/ngày.
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Cap ngày 8 ➔ 40</label>
                <input
                  type="number"
                  value={config.warmUpCapDays8to40}
                  onChange={(e) => setConfig({ ...config, warmUpCapDays8to40: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 70 tin/ngày.
                </span>
              </div>
            </div>
          </div>

          {/* Section 4: Burst guard (chống gửi dồn) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h5 className="font-bold text-xs text-slate-800">Burst guard (chống gửi dồn)</h5>
            <p className="text-[11px] text-slate-500 font-medium">
              Không cho gửi quá N tin trong M giây. Burst (vd 15 tin/30s) = pattern bot thấy rõ nhất, Zalo flag rất nhanh.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Tin tối đa</label>
                <input
                  type="number"
                  value={config.burstMaxMessages}
                  onChange={(e) => setConfig({ ...config, burstMaxMessages: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 10. Đặt cao hơn = nguy cơ flag spam tăng.
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Trong (giây)</label>
                <input
                  type="number"
                  value={config.burstSec}
                  onChange={(e) => setConfig({ ...config, burstSec: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 60s. Vd 10 tin / 60s = 6s/tin trung bình.
                </span>
              </div>
            </div>
          </div>

          {/* Section 5: Duplicate-content guard */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h5 className="font-bold text-xs text-slate-800">Duplicate-content guard (chống broadcast spam)</h5>
            <p className="text-[11px] text-slate-500 font-medium">
              Cùng 1 nội dung text gửi cho &gt; N khách trong M giây — pattern broadcast/spam ➔ khoá tạm. Áp dụng khi gõ tay/quick reply tin trùng nhau cho nhiều KH.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Số KH tối đa</label>
                <input
                  type="number"
                  value={config.duplicateMaxCustomers}
                  onChange={(e) => setConfig({ ...config, duplicateMaxCustomers: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 5 KH. Vượt ➔ khoá, NV phải biến tấu nội dung.
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Trong (giây)</label>
                <input
                  type="number"
                  value={config.duplicateSec}
                  onChange={(e) => setConfig({ ...config, duplicateSec: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 3600 (1 giờ). Đặt 86400 = 24h.
                </span>
              </div>
            </div>
          </div>

          {/* Section 6: Tra cứu SĐT */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h5 className="font-bold text-xs text-slate-800">Tra cứu SĐT (nhắn theo số điện thoại)</h5>
            <p className="text-[11px] text-slate-500 font-medium">
              Khi bạn gõ SĐT vào ô tìm kiếm ở Hộp thư để bắt đầu chat, hệ thống tra Zalo theo số đó. Đây là thao tác <strong>nhạy cảm</strong> — tra quá nhiều/nhanh dễ bị Zalo hạn chế tài khoản. Đặt <strong>thấp = an toàn hơn</strong>. (Hệ thống còn tự giản 2-4 giây giữa mỗi lần tra.)
            </p>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">Số lần tra tối đa / 10 phút / tài khoản</label>
              <input
                type="number"
                value={config.phoneLookupMaxPer10Min}
                onChange={(e) => setConfig({ ...config, phoneLookupMaxPer10Min: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
              />
              <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                Khuyến nghị an toàn: 3-5. Vượt ngưỡng ➔ tạm dừng tra, thử lại sau vài phút.
              </span>
            </div>
          </div>

          {/* Section 7: Banner cảnh báo trên Inbox */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h5 className="font-bold text-xs text-slate-800">
              Banner cảnh báo trên Inbox <span className="font-normal text-slate-500">(chỉ UI, không block)</span>
            </h5>
            <p className="text-[11px] text-slate-500 font-medium">
              Ngưỡng để banner vàng/đỏ xuất hiện trên đầu trang Inbox khi tốc độ gửi tới gần limit. Banner KHÔNG chặn gửi — chân thật sử dụng Burst guard + Cap ngày phía trên. Đây là cảnh báo sớm cho NV biết "đang đi quá nhanh, giảm tốc".
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Burst ➔ banner đỏ (tin/240 s)</label>
                <input
                  type="number"
                  value={config.bannerBurstRed}
                  onChange={(e) => setConfig({ ...config, bannerBurstRed: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 8. Nhỏ thấp hơn "Burst guard.Tin tối đa" (40) để cảnh báo TRƯỚC khi bị chặn. Đặt ngưỡng này ➔ banner đỏ "Burst cao".
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">% cap ngày ➔ banner đỏ</label>
                <input
                  type="number"
                  value={config.bannerCapPercentRed}
                  onChange={(e) => setConfig({ ...config, bannerCapPercentRed: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 80. Vd cap 100 tin ➔ đã gửi 80 tin = banner đỏ "Giảm tốc độ gửi".
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">% cap ngày ➔ banner vàng</label>
                <input
                  type="number"
                  value={config.bannerCapPercentYellow}
                  onChange={(e) => setConfig({ ...config, bannerCapPercentYellow: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 50. Phải nhỏ hơn ngưỡng đỏ. Vd 50% = banner vàng nhắc nhớ "đã dùng nửa cap".
                </span>
              </div>
            </div>
          </div>

          {/* Footer Action Buttons */}
          <div className="flex items-center gap-3 pt-3">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Lưu cấu hình
            </button>
            <button
              type="button"
              onClick={() => alert('Đã khôi phục cài đặt mặc định')}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              Huỷ
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\settings\channels\page.tsx

`typescript
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import ConfirmModal from '@/components/common/ConfirmModal';
import {
  Search,
  Plus,
  RefreshCw,
  ClipboardList,
  Trash2,
  Wifi,
  WifiOff,
  FlaskConical,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  QrCode,
  ShieldCheck,
  Power,
  UserCheck,
  Phone,
} from 'lucide-react';
import {
  ChannelService,
  ChannelItem,
  QrStatusType,
  InitQrResponse,
  ZaloFriend,
} from '@/services/channel.service';

const platformInfo: Record<string, { bg: string; text: string; label: string; color: string }> = {
  zalo: { bg: 'bg-emerald-100', text: 'text-emerald-700', label: 'Zalo', color: 'bg-emerald-500' },
  facebook: { bg: 'bg-indigo-100', text: 'text-indigo-700', label: 'Facebook', color: 'bg-indigo-500' },
  telegram: { bg: 'bg-sky-100', text: 'text-sky-700', label: 'Telegram', color: 'bg-sky-500' },
};

export default function ChannelsPage() {
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);

  // QR Modal State
  const [modalType, setModalType] = useState<'zalo' | 'telegram' | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [qrStatus, setQrStatus] = useState<QrStatusType>('initializing');
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [isInitializing, setIsInitializing] = useState(false);

  // Zalo Friends Modal State
  const [activeZaloChannel, setActiveZaloChannel] = useState<ChannelItem | null>(null);
  const [zaloFriends, setZaloFriends] = useState<ZaloFriend[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [friendSearch, setFriendSearch] = useState('');

  // Delete Confirm Modal State
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  /**
   * Fetch connected channels from backend
   */
  const loadChannels = useCallback(async () => {
    setLoading(true);
    try {
      const data = await ChannelService.getChannels();
      setChannels(data);
    } catch (err) {
      console.error('Lỗi khi tải danh sách kênh:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChannels();
  }, [loadChannels]);

  /**
   * Bắt đầu phiên đăng nhập QR
   */
  const handleOpenQrModal = async (type: 'zalo' | 'telegram') => {
    setModalType(type);
    setSessionId(null);
    setQrCode(null);
    setQrStatus('initializing');
    setStatusMsg('Đang tạo mã QR kết nối...');
    setIsInitializing(true);

    try {
      let res: InitQrResponse;
      if (type === 'zalo') {
        res = await ChannelService.startZaloQr();
      } else {
        res = await ChannelService.startTelegramQr();
      }

      setSessionId(res.sessionId);
      if (res.qrCode) setQrCode(res.qrCode);
      setQrStatus(res.status || 'waiting_scan');
    } catch (err: any) {
      console.error(`Tạo mã QR ${type} thất bại:`, err);
      setQrStatus('failed');
      setStatusMsg(err?.message || 'Không thể tạo mã QR. Vui lòng thử lại sau.');
      toast.error(err?.message || 'Không thể tạo mã QR kết nối');
    } finally {
      setIsInitializing(false);
    }
  };

  /**
   * Đóng QR modal và reset state
   */
  const handleCloseModal = () => {
    setModalType(null);
    setSessionId(null);
    setQrCode(null);
    setQrStatus('initializing');
    setStatusMsg('');
  };

  /**
   * Mở modal Danh bạ Zalo
   */
  const handleOpenZaloFriends = async (channel: ChannelItem) => {
    setActiveZaloChannel(channel);
    setZaloFriends([]);
    setLoadingFriends(true);
    setFriendSearch('');

    try {
      const friends = await ChannelService.getZaloFriends(channel.id);
      setZaloFriends(friends);
      toast.success(`Đã tải ${friends.length} bạn bè từ Zalo`);
    } catch (err: any) {
      console.error('Lỗi tải danh bạ Zalo:', err);
      toast.error(err?.message || 'Không thể tải danh bạ Zalo');
    } finally {
      setLoadingFriends(false);
    }
  };

  /**
   * Test gửi tin nhắn thử nghiệm Telegram
   */
  const handleTestTelegram = async (channel: ChannelItem) => {
    setTestingId(channel.id);
    const toastId = toast.loading('Đang kiểm tra kết nối tới Telegram...');
    try {
      const res = await ChannelService.testTelegram(channel.id);
      if (res.success) {
        toast.success(res.message, { id: toastId });
      } else {
        toast.error(res.message, { id: toastId });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể kiểm tra kết nối Telegram', { id: toastId });
    } finally {
      setTestingId(null);
    }
  };

  /**
   * Polling trạng thái QR code mỗi 2 giây
   */
  useEffect(() => {
    if (!modalType || !sessionId || qrStatus === 'connected' || qrStatus === 'failed' || qrStatus === 'expired') {
      return;
    }

    const interval = setInterval(async () => {
      try {
        const res = modalType === 'zalo'
          ? await ChannelService.getZaloQrStatus(sessionId)
          : await ChannelService.getTelegramQrStatus(sessionId);

        setQrStatus(res.status);
        if (res.qrCode) setQrCode(res.qrCode);
        if (res.message) setStatusMsg(res.message);

        if (res.status === 'connected') {
          clearInterval(interval);
          setStatusMsg('Đăng nhập thành công! Đã kết nối tài khoản.');
          toast.success('Kết nối tài khoản thành công!');
          loadChannels();
          setTimeout(() => {
            handleCloseModal();
          }, 1800);
        }
      } catch (err) {
        console.error('Lỗi khi kiểm tra trạng thái QR:', err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [modalType, sessionId, qrStatus, loadChannels]);

  /**
   * Bật/Tắt cấu hình nhận tin nhắn
   */
  const handleToggleReceive = async (channel: ChannelItem) => {
    try {
      const updated = await ChannelService.toggleReceive(channel.id, !channel.receiveMessages);
      setChannels((prev) => prev.map((c) => (c.id === channel.id ? updated : c)));
      if (updated.receiveMessages) {
        toast.success(`Đã MỞ nhận tin nhắn cho tài khoản ${channel.name}`);
      } else {
        toast.error(`Đã TẮT nhận tin nhắn cho tài khoản ${channel.name}`, { icon: '⏹️' });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể thay đổi cấu hình nhận tin');
    }
  };

  /**
   * Kiểm tra phiên đăng nhập thực tế
   */
  const handleCheckStatus = async (channelId: string) => {
    setCheckingId(channelId);
    const toastId = toast.loading('Đang kiểm tra phiên đăng nhập...');
    try {
      const updated = await ChannelService.checkChannelStatus(channelId);
      setChannels((prev) => prev.map((c) => (c.id === channelId ? updated : c)));
      if (!updated.isConnected) {
        toast.error('Cảnh báo: Tài khoản này đã bị hết session hoặc bị đăng xuất!', { id: toastId });
      } else {
        toast.success('Phiên đăng nhập đang hoạt động bình thường!', { id: toastId });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể kiểm tra trạng thái phiên', { id: toastId });
    } finally {
      setCheckingId(null);
    }
  };

  /**
   * Xóa kênh chat với Popup Xác nhận ConfirmModal
   */
  const handleDeleteChannel = (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const confirmDeleteChannel = async () => {
    if (!deleteTarget) return;
    try {
      await ChannelService.deleteChannel(deleteTarget.id);
      setChannels((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      toast.success(`Đã xóa tài khoản "${deleteTarget.name}" khỏi hệ thống`);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa kênh chat');
    } finally {
      setDeleteTarget(null);
    }
  };

  /**
   * Bật/tắt AI tự động
   */
  const handleToggleAi = async (channel: ChannelItem) => {
    try {
      const updated = await ChannelService.toggleAi(channel.id, !channel.aiEnabled);
      setChannels((prev) => prev.map((c) => (c.id === channel.id ? updated : c)));
      toast.success(updated.aiEnabled ? `Đã BẬT AI tư vấn cho ${channel.name}` : `Đã TẮT AI tư vấn cho ${channel.name}`);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể thay đổi trạng thái AI');
    }
  };

  /**
   * Kết nối lại kênh bị disconnected
   */
  const handleReconnectChannel = (channel: ChannelItem) => {
    if (channel.platform === 'zalo') {
      handleOpenQrModal('zalo');
    } else if (channel.platform === 'telegram') {
      handleOpenQrModal('telegram');
    } else if (channel.platform.includes('fb') || channel.platform === 'facebook') {
      window.location.href = '/dashboard/settings/facebook';
    } else {
      handleOpenQrModal('zalo');
    }
  };

  // Filter channels
  const zaloCount = channels.filter((c) => c.platform === 'zalo').length;
  const fbCount = channels.filter((c) => c.platform === 'facebook' || c.platform === 'fb_official' || c.platform === 'fb_cookie').length;
  const teleCount = channels.filter((c) => c.platform === 'telegram').length;

  const filters = [
    { id: 'all', label: 'Tất cả', count: channels.length },
    { id: 'zalo', label: 'Zalo', count: zaloCount },
    { id: 'facebook', label: 'Facebook', count: fbCount },
    { id: 'telegram', label: 'Telegram', count: teleCount },
  ];

  const filteredChannels = channels.filter((c) => {
    const matchesFilter = activeFilter === 'all'
      ? true
      : activeFilter === 'facebook'
      ? c.platform.includes('fb') || c.platform === 'facebook'
      : c.platform === activeFilter;

    const query = searchQuery.toLowerCase().trim();
    const matchesSearch = !query || c.name.toLowerCase().includes(query) || c.uid.toLowerCase().includes(query);

    return matchesFilter && matchesSearch;
  });

  const filteredFriends = zaloFriends.filter((f) => {
    const q = friendSearch.toLowerCase().trim();
    return !q || f.displayName.toLowerCase().includes(q) || (f.phone && f.phone.includes(q)) || f.userId.includes(q);
  });

  return (
    <>
      <Topbar title="Tài khoản kênh (Zalo · Facebook · Telegram)" />
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {/* Header toolbar */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm tên / SĐT / UID tài khoản..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-[280px] pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 transition"
              />
            </div>
            <div className="flex gap-2">
              {filters.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setActiveFilter(f.id)}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium cursor-pointer transition border ${
                    activeFilter === f.id
                      ? 'bg-primary-500 text-white border-primary-500'
                      : 'bg-white text-slate-500 border-slate-200 hover:border-primary-300 hover:text-primary-500'
                  }`}
                >
                  {f.label} <span className="font-bold ml-1">{f.count}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => handleOpenQrModal('zalo')}
              className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition cursor-pointer flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" /> Liên kết Zalo mới
            </button>
            <button
              onClick={() => handleOpenQrModal('telegram')}
              className="px-4 py-2 rounded-lg bg-sky-500 text-white text-sm font-medium hover:bg-sky-600 transition cursor-pointer flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" /> Liên kết Telegram
            </button>
          </div>
        </div>

        {/* Table list */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80">
                  {['#', 'Tài khoản', 'UID', 'Phiên Đăng nhập', 'Nhận tin nhắn', 'AI tự động', 'Hệ thống đơn', 'Owner', 'Thao tác'].map(
                    (h) => (
                      <th
                        key={h}
                        className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} className="text-center py-8 text-slate-400">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
                        <span>Đang tải danh sách tài khoản...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredChannels.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-10 text-slate-400">
                      <div className="flex flex-col items-center gap-2">
                        <QrCode className="w-10 h-10 text-slate-300 stroke-[1.5]" />
                        <p className="font-medium text-slate-600">Chưa có tài khoản nào được kết nối</p>
                        <p className="text-xs text-slate-400">Bấm "Liên kết Zalo mới" hoặc "Liên kết Telegram" để quét QR đăng nhập thật.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredChannels.map((ch, idx) => {
                    const pf = platformInfo[ch.platform] || {
                      bg: 'bg-slate-100',
                      text: 'text-slate-700',
                      label: ch.platform,
                      color: 'bg-slate-500',
                    };
                    const avatarLetter = ch.name ? ch.name.charAt(0).toUpperCase() : 'C';

                    return (
                      <tr key={ch.id} className="border-b border-slate-100 hover:bg-slate-50/70 transition">
                        <td className="px-4 py-3.5 text-sm text-slate-400">{idx + 1}</td>
                        {/* Tài khoản */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            {ch.avatarUrl ? (
                              <img
                                src={ch.avatarUrl}
                                alt={ch.name}
                                className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 shadow-xs"
                              />
                            ) : (
                              <div
                                className={`w-9 h-9 rounded-full ${pf.color} flex items-center justify-center text-white text-sm font-bold shrink-0 shadow-sm`}
                              >
                                {avatarLetter}
                              </div>
                            )}
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-sm text-slate-800">{ch.name}</span>
                                <span className={`${pf.bg} ${pf.text} text-[10px] font-bold px-1.5 py-0.5 rounded`}>
                                  {pf.label}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>
                        {/* UID */}
                        <td className="px-4 py-3.5 text-sm text-slate-600 font-mono">{ch.uid}</td>

                        {/* 1. Trạng thái Session */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5">
                            {ch.isConnected ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold border border-emerald-200/60">
                                <Wifi className="w-3 h-3 text-emerald-600" /> connected
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-600 text-[11px] font-semibold border border-red-200/60">
                                <WifiOff className="w-3 h-3 text-red-500" /> disconnected
                              </span>
                            )}
                            <button
                              onClick={() => handleCheckStatus(ch.id)}
                              disabled={checkingId === ch.id}
                              className="w-7 h-7 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer disabled:opacity-50"
                              title="Kiểm tra phiên đăng nhập thực tế với Zalo/Telegram"
                            >
                              <RefreshCw className={`w-3 h-3 ${checkingId === ch.id ? 'animate-spin text-primary-500' : ''}`} />
                            </button>
                          </div>
                        </td>

                        {/* 2. Button Mở / Tắt Nhận Tin nhắn */}
                        <td className="px-4 py-3.5">
                          <button
                            onClick={() => handleToggleReceive(ch)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer border shadow-2xs ${
                              ch.receiveMessages
                                ? 'bg-emerald-500 text-white border-emerald-600 hover:bg-emerald-600'
                                : 'bg-slate-200 text-slate-600 border-slate-300 hover:bg-slate-300'
                            }`}
                            title={ch.receiveMessages ? 'Bấm để Tắt nhận tin từ tài khoản này' : 'Bấm để Mở nhận tin từ tài khoản này'}
                          >
                            <Power className="w-3.5 h-3.5" />
                            {ch.receiveMessages ? 'Mở nhận tin' : 'Tắt nhận tin'}
                          </button>
                        </td>

                        {/* AI tự động */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <div
                              onClick={() => handleToggleAi(ch)}
                              className={`relative w-9 h-5 rounded-full cursor-pointer transition-colors ${
                                ch.aiEnabled ? 'bg-primary-500' : 'bg-slate-200'
                              }`}
                            >
                              <div
                                className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                                  ch.aiEnabled ? 'translate-x-4' : ''
                                }`}
                              />
                            </div>
                            <span className="text-xs font-medium text-slate-500">
                              {ch.aiEnabled ? ch.aiLevel || 'L1' : 'Tắt'}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="text-slate-400 text-sm">—</span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-slate-700">Chủ shop PRO</span>
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-600 text-[10px] font-bold w-fit mt-0.5">
                              ADMIN
                            </span>
                          </div>
                        </td>
                        {/* Thao tác */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5">
                            {!ch.isConnected && (
                              <button
                                onClick={() => handleReconnectChannel(ch)}
                                className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-bold hover:bg-amber-100 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                                title="Kết nối lại và quét mã QR"
                              >
                                <QrCode className="w-3.5 h-3.5 text-amber-600" /> Kết nối lại
                              </button>
                            )}
                            {ch.platform === 'zalo' && (
                              <button
                                onClick={() => handleOpenZaloFriends(ch)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-blue-600 hover:bg-blue-50 transition cursor-pointer border border-slate-200/80 hover:border-blue-300"
                                title="Xem Danh bạ bạn bè Zalo"
                              >
                                <ClipboardList className="w-4 h-4" />
                              </button>
                            )}
                            {ch.platform === 'telegram' && (
                              <button
                                onClick={() => handleTestTelegram(ch)}
                                disabled={testingId === ch.id}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-100 hover:border-sky-300 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                                title="Kiểm tra kết nối Telegram"
                              >
                                <FlaskConical className={`w-3.5 h-3.5 text-sky-500 ${testingId === ch.id ? 'animate-spin' : ''}`} /> Test
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteChannel(ch.id, ch.name)}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 transition cursor-pointer"
                              title="Xóa tài khoản"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Xác nhận xóa tài khoản"
        description={`Bạn có chắc chắn muốn xóa tài khoản "${deleteTarget?.name}" khỏi hệ thống? Thao tác này không thể hoàn tác.`}
        confirmText="Xóa tài khoản"
        cancelText="Hủy bỏ"
        variant="danger"
        onConfirm={confirmDeleteChannel}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* QR Login Modal */}
      {modalType && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-lg ${
                    modalType === 'zalo' ? 'bg-emerald-500' : 'bg-sky-500'
                  } flex items-center justify-center text-white font-bold text-sm shadow-sm`}
                >
                  {modalType === 'zalo' ? 'Z' : 'T'}
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">
                    Kết nối tài khoản {modalType === 'zalo' ? 'Zalo' : 'Telegram'}
                  </h3>
                  <p className="text-xs text-slate-500">Quét mã QR thật bằng ứng dụng trên điện thoại</p>
                </div>
              </div>
              <button
                onClick={handleCloseModal}
                className="w-8 h-8 rounded-full hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 flex flex-col items-center text-center space-y-4">
              {/* Status Badge */}
              <div className="flex items-center gap-2">
                {qrStatus === 'initializing' && (
                  <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-600 text-xs font-semibold flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang khởi tạo mã...
                  </span>
                )}
                {qrStatus === 'waiting_scan' && (
                  <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" /> Đang chờ quét mã QR
                  </span>
                )}
                {qrStatus === 'scanned' && (
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 text-xs font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Đã quét! Vui lòng bấm Xác nhận trên máy
                  </span>
                )}
                {qrStatus === 'connecting' && (
                  <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-600 text-xs font-semibold flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang hoàn tất kết nối...
                  </span>
                )}
                {qrStatus === 'connected' && (
                  <span className="px-3 py-1 rounded-full bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Kết nối thành công!
                  </span>
                )}
                {(qrStatus === 'expired' || qrStatus === 'declined' || qrStatus === 'failed') && (
                  <span className="px-3 py-1 rounded-full bg-red-50 text-red-600 text-xs font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" /> {qrStatus === 'expired' ? 'Mã QR đã hết hạn' : 'Kết nối thất bại'}
                  </span>
                )}
              </div>

              {/* QR Image Container */}
              <div className="relative w-64 h-64 border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center p-3 bg-slate-50/50">
                {isInitializing || (qrStatus === 'initializing' && !qrCode) ? (
                  <div className="flex flex-col items-center gap-2 text-slate-400">
                    <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
                    <span className="text-xs font-medium">Đang tạo mã QR...</span>
                  </div>
                ) : qrCode ? (
                  <div className="relative w-full h-full flex items-center justify-center">
                    <img
                      src={qrCode}
                      alt="QR Login"
                      className={`w-full h-full object-contain rounded-xl transition-all duration-300 ${
                        qrStatus === 'expired' || qrStatus === 'failed' ? 'opacity-20 blur-xs' : 'opacity-100'
                      }`}
                    />
                    {qrStatus === 'scanned' && (
                      <div className="absolute inset-0 bg-white/80 backdrop-blur-2xs rounded-xl flex flex-col items-center justify-center p-4">
                        <CheckCircle2 className="w-12 h-12 text-emerald-500 animate-bounce mb-2" />
                        <p className="font-bold text-slate-800 text-sm">Đã nhận diện QR!</p>
                        <p className="text-xs text-slate-500 mt-1">Vui lòng nhấn nút "Đăng nhập" hoặc "Cho phép" trên ứng dụng điện thoại của bạn.</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-slate-400">
                    <AlertCircle className="w-8 h-8 text-amber-500" />
                    <span className="text-xs font-medium">Không thể hiển thị mã QR</span>
                  </div>
                )}
              </div>

              {/* Instructions */}
              <div className="text-left bg-slate-50 rounded-xl p-3.5 border border-slate-100 text-xs text-slate-600 space-y-1.5 w-full">
                <p className="font-bold text-slate-800">Hướng dẫn đăng nhập:</p>
                {modalType === 'zalo' ? (
                  <ol className="list-decimal list-inside space-y-1 text-slate-600">
                    <li>Mở ứng dụng <b>Zalo</b> trên điện thoại.</li>
                    <li>Bấm vào biểu tượng <b>Quét mã QR</b> góc trên bên phải.</li>
                    <li>Quét mã QR trên màn hình này và chọn <b>Đăng nhập</b>.</li>
                  </ol>
                ) : (
                  <ol className="list-decimal list-inside space-y-1 text-slate-600">
                    <li>Mở ứng dụng <b>Telegram</b> trên điện thoại.</li>
                    <li>Vào <b>Settings</b> &rarr; <b>Devices</b> &rarr; <b>Link Desktop Device</b>.</li>
                    <li>Quét mã QR trên màn hình này để xác nhận thiết bị.</li>
                  </ol>
                )}
              </div>

              {/* Retry button if expired or failed */}
              {(qrStatus === 'expired' || qrStatus === 'failed' || qrStatus === 'declined') && (
                <button
                  onClick={() => handleOpenQrModal(modalType)}
                  className="w-full py-2.5 rounded-xl bg-primary-500 text-white text-sm font-semibold hover:bg-primary-600 transition cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                >
                  <RefreshCw className="w-4 h-4" /> Tạo mã QR mới
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Danh bạ Zalo */}
      {activeZaloChannel && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white font-bold text-sm shadow-sm">
                  Z
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">
                    Danh bạ Zalo — {activeZaloChannel.name}
                  </h3>
                  <p className="text-xs text-slate-500">Danh sách bạn bè trên tài khoản Zalo đã kết nối</p>
                </div>
              </div>
              <button
                onClick={() => setActiveZaloChannel(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search */}
            <div className="p-4 border-b border-slate-100 bg-slate-50/30">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm bạn bè theo tên, SĐT hoặc UID..."
                  value={friendSearch}
                  onChange={(e) => setFriendSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 transition bg-white"
                />
              </div>
            </div>

            {/* Friends List */}
            <div className="max-h-96 overflow-y-auto p-4 space-y-2">
              {loadingFriends ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2 text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
                  <span className="text-xs font-medium">Đang tải danh bạ từ Zalo...</span>
                </div>
              ) : filteredFriends.length === 0 ? (
                <div className="text-center py-10 text-slate-400">
                  <UserCheck className="w-8 h-8 text-slate-300 mx-auto mb-1 stroke-[1.5]" />
                  <p className="text-sm font-medium text-slate-600">Không tìm thấy bạn bè nào</p>
                </div>
              ) : (
                filteredFriends.map((friend) => (
                  <div
                    key={friend.userId}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition"
                  >
                    <div className="flex items-center gap-3">
                      {friend.avatar ? (
                        <img
                          src={friend.avatar}
                          alt={friend.displayName}
                          className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-emerald-500 text-white font-bold flex items-center justify-center text-sm shrink-0">
                          {friend.displayName ? friend.displayName.charAt(0).toUpperCase() : 'Z'}
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-sm text-slate-800">{friend.displayName}</p>
                        <p className="text-xs text-slate-400 font-mono">ID: {friend.userId}</p>
                      </div>
                    </div>
                    {friend.phone && (
                      <span className="text-xs text-slate-500 flex items-center gap-1 font-medium bg-slate-100 px-2.5 py-1 rounded-md">
                        <Phone className="w-3 h-3 text-slate-400" /> {friend.phone}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Tổng số: <b>{filteredFriends.length}</b> bạn bè</span>
              <button
                onClick={() => setActiveZaloChannel(null)}
                className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-medium transition cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\settings\facebook\page.tsx

`typescript
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Topbar from '@/components/layout/Topbar';
import { ChannelService, ChannelItem } from '@/services/channel.service';
import {
  Globe, Link2, FileText, Camera, MessageSquare, Check, X, Copy, Eye, EyeOff,
  Plus, RefreshCw, Trash2, Edit3, ShieldAlert, ChevronDown, ChevronUp, CheckCircle2, XCircle,
  AlertTriangle, ExternalLink, HelpCircle, Zap, Bell, Image as ImageIcon, FastForward,
  Bookmark, Download, Info, Loader2
} from 'lucide-react';

const InstagramIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

export default function FacebookConfigPage() {
  const [activeTab, setActiveTab] = useState<'pages' | 'webhook' | 'instagram' | 'autoreply'>('pages');

  // Channels State
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loadingChannels, setLoadingChannels] = useState(true);

  // Modal State for Facebook OAuth Connect (Image 2)
  const [isFbConnectModalOpen, setIsFbConnectModalOpen] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [note, setNote] = useState('');
  const [connecting, setConnecting] = useState(false);

  // App Config Form States (Tab Webhook)
  const [appId, setAppId] = useState('2382483079209399');
  const [appSecret, setAppSecret] = useState('5543cc1f39ae3ff09e083f005554f10f');
  const [showSecret, setShowSecret] = useState(false);
  const [verifyToken, setVerifyToken] = useState('vichat_verify_2026');

  // Modals & Interactive Action States
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Test states (matching user screenshots)
  const [appTestResult, setAppTestResult] = useState<any | null>(null);
  const [testingApp, setTestingApp] = useState(false);
  const [pageTestResults, setPageTestResults] = useState<Record<string, any>>({});
  const [testingPageId, setTestingPageId] = useState<string | null>(null);

  const handleTestAppConfig = async () => {
    setTestingApp(true);
    try {
      const res = await ChannelService.testAppConfig();
      setAppTestResult(res);
    } catch (err) {
      alert('Không thể kiểm tra cấu hình App Meta');
    } finally {
      setTestingApp(false);
    }
  };

  const handleTestPageConfig = async (channelId: string) => {
    setTestingPageId(channelId);
    try {
      const res = await ChannelService.testPageConfig(channelId);
      setPageTestResults((prev) => ({ ...prev, [channelId]: res }));
    } catch (err) {
      alert('Không thể kiểm tra cấu hình Page');
    } finally {
      setTestingPageId(null);
    }
  };

  const [isFooterModalOpen, setIsFooterModalOpen] = useState(false);
  const [footerContent, setFooterContent] = useState(`VD:
📍 Địa chỉ: 123 Nguyễn Trãi, Q1
☎️ Hotline: 0900 123 456
🌐 Website: shop-cua-ban.com`);

  const [isWatermarkModalOpen, setIsWatermarkModalOpen] = useState(false);
  const [selectedWatermark, setSelectedWatermark] = useState('none');

  // Auto-reply Comment States
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(true);
  const [selectedPageForComment, setSelectedPageForComment] = useState('default');
  const [keywords, setKeywords] = useState('inbox,ib');
  const [publicReply, setPublicReply] = useState('bạn check inbox nhé :)');
  const [privateReply, setPrivateReply] = useState('Dạ shop gửi thông tin sản phẩm...');

  // Broadcast States
  const [cookieChannelAllowed, setCookieChannelAllowed] = useState(true);
  const [throttleMin, setThrottleMin] = useState('5');
  const [throttleMax, setThrottleMax] = useState('15');

  // Lấy danh sách kênh chat từ backend
  const loadChannels = useCallback(async () => {
    setLoadingChannels(true);
    try {
      const data = await ChannelService.getChannels();
      // Lọc các kênh Facebook
      const fbChannels = data.filter(
        (c) => c.platform === 'fb_official' || c.platform === 'facebook',
      );
      setChannels(fbChannels);
    } catch (err) {
      console.error('Lỗi khi tải danh sách kênh Facebook:', err);
    } finally {
      setLoadingChannels(false);
    }
  }, []);

  useEffect(() => {
    loadChannels();
  }, [loadChannels]);

  // Lắng nghe sự kiện thông báo kết nối thành công từ cửa sổ Popup OAuth
  useEffect(() => {
    const handleWindowMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'FB_AUTH_SUCCESS') {
        const count = event.data.count || 1;
        setToastMessage(`✓ Kết nối Facebook thành công! Đã thêm ${count} Fanpage vào hệ thống.`);
        setIsFbConnectModalOpen(false);
        setDisplayName('');
        setPurpose('');
        setNote('');
        loadChannels();
        setTimeout(() => setToastMessage(null), 5000);
      }
    };

    window.addEventListener('message', handleWindowMessage);
    return () => window.removeEventListener('message', handleWindowMessage);
  }, [loadChannels]);

  // Bắt đầu luồng kết nối Facebook (Mở Modal -> Mở Popup OAuth)
  const handleOpenFbConnectModal = () => {
    setDisplayName('');
    setPurpose('');
    setNote('');
    setIsFbConnectModalOpen(true);
  };

  const handleStartFbConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      alert('Vui lòng nhập Tên hiển thị định danh cho liên kết Facebook!');
      return;
    }

    setConnecting(true);
    try {
      const res = await ChannelService.getFacebookAuthUrl(displayName, purpose, note);
      if (res?.authUrl) {
        // Mở popup cửa sổ xác nhận Facebook OAuth (Hình 1)
        const width = 600;
        const height = 750;
        const left = window.screen.width / 2 - width / 2;
        const top = window.screen.height / 2 - height / 2;
        window.open(
          res.authUrl,
          'FacebookOAuthPopup',
          `width=${width},height=${height},top=${top},left=${left},scrollbars=yes,status=yes`,
        );
      } else {
        alert('Không sinh được URL kết nối Facebook. Vui lòng kiểm tra lại cấu hình.');
      }
    } catch (err: any) {
      alert(err?.message || 'Có lỗi xảy ra khi tạo liên kết Facebook');
    } finally {
      setConnecting(false);
    }
  };

  // Toggle bật/tắt nhận tin cho kênh
  const handleToggleReceive = async (channelId: string, currentStatus: boolean) => {
    try {
      await ChannelService.toggleReceive(channelId, !currentStatus);
      setToastMessage(
        !currentStatus
          ? '✓ Đã BẬT nhận tin nhắn cho Fanpage'
          : '✓ Đã TẮT nhận tin nhắn cho Fanpage',
      );
      loadChannels();
      setTimeout(() => setToastMessage(null), 4000);
    } catch (err) {
      alert('Lỗi khi bật/tắt nhận tin nhắn');
    }
  };

  // Xoá kênh chat
  const handleDeleteChannel = async (channelId: string, channelName: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xoá kênh "${channelName}" khỏi hệ thống?`)) return;
    try {
      await ChannelService.deleteChannel(channelId);
      setToastMessage('✓ Đã xoá kênh Facebook thành công');
      loadChannels();
      setTimeout(() => setToastMessage(null), 4000);
    } catch (err) {
      alert('Lỗi khi xoá kênh Facebook');
    }
  };

  const getWebhookUrl = () => {
    const origin = (process.env.NEXT_PUBLIC_API_URL || 'https://grievously-untwirling-justa.ngrok-free.dev').replace(/\/+$/, '');
    return `${origin}/channels/fb-bridge/callback`;
  };

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(getWebhookUrl());
    alert('Đã sao chép Callback URL Webhook vào bộ nhớ tạm!');
  };

  return (
    <>
      <Topbar title="Cấu hình Facebook" />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-8 bg-slate-900/90 text-white px-5 py-3 rounded-2xl shadow-2xl z-50 flex items-center justify-between gap-4 animate-in slide-in-from-top-4 duration-200">
          <span className="text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            {toastMessage}
          </span>
          <button
            onClick={() => setToastMessage(null)}
            className="px-2 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-[11px] font-bold transition"
          >
            OK
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        <p className="text-xs text-slate-500 font-medium">
          Kết nối Fanpage Facebook (chính chủ): bấm nút liên kết Facebook ➔ chọn Trang cấp quyền ➔ nhận tin nhắn & comment tự động về Hộp thư.
        </p>

        {/* 4 Main Sub-Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3 flex-wrap">
          <button
            onClick={() => setActiveTab('pages')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'pages'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <FileText className="w-4 h-4" /> Pages (Fanpage đã kết nối)
          </button>

          <button
            onClick={() => setActiveTab('webhook')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'webhook'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Link2 className="w-4 h-4" /> Webhook & Meta App
          </button>

          <button
            onClick={() => setActiveTab('instagram')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'instagram'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <InstagramIcon className="w-4 h-4" /> Instagram
          </button>

          <button
            onClick={() => setActiveTab('autoreply')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'autoreply'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <MessageSquare className="w-4 h-4" /> Auto-reply & Broadcast
          </button>
        </div>

        {/* ================= TAB 1: PAGES (CHÍNH CHỦ) ================= */}
        {activeTab === 'pages' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
                <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" /> Danh sách Fanpage Facebook kết nối
                </h4>
                <button
                  onClick={handleOpenFbConnectModal}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition cursor-pointer shadow-md shadow-blue-600/20 flex items-center gap-2"
                >
                  <ExternalLink className="w-4 h-4" /> Liên kết Facebook
                </button>
              </div>

              {/* Progress / Info Bar */}
              <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center justify-between text-xs font-bold text-slate-700">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                  Đang kết nối <strong>{channels.length} Fanpage Facebook</strong> trong hệ thống
                </span>
                <span className="text-slate-400 font-normal">
                  Nhấn nút "Liên kết Facebook" ở trên để thêm tài khoản/Fanpage mới
                </span>
              </div>

              {/* Table of Connected Pages */}
              {loadingChannels ? (
                <div className="py-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" /> Đang tải danh sách Fanpage...
                </div>
              ) : channels.length === 0 ? (
                <div className="p-10 border border-dashed border-slate-200 rounded-2xl text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                    <Globe className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-800">Chưa có Fanpage Facebook nào được liên kết</p>
                    <p className="text-xs text-slate-500 font-medium max-w-md mx-auto">
                      Hãy bấm nút <strong>"Liên kết Facebook"</strong> ở góc trên bên phải để đăng nhập và cấp quyền cho các Fanpage của bạn.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse min-w-[700px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                        <th className="py-2.5 px-4">#</th>
                        <th className="py-2.5 px-4">TÊN FANPAGE</th>
                        <th className="py-2.5 px-4">PAGE ID</th>
                        <th className="py-2.5 px-4">TRẠNG THÁI</th>
                        <th className="py-2.5 px-4 text-right pr-6">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs font-medium">
                      {channels.map((p, idx) => (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="py-3.5 px-4 text-slate-400 font-bold">{idx + 1}</td>
                          <td className="py-3.5 px-4 font-bold text-slate-800 flex items-center gap-2.5">
                            {p.avatarUrl ? (
                              <img
                                src={p.avatarUrl}
                                alt={p.name}
                                className="w-7 h-7 rounded-full object-cover border border-slate-200 shadow-2xs"
                              />
                            ) : (
                              <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-2xs">
                                FB
                              </div>
                            )}
                            <span>{p.name}</span>
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-pink-600">{p.uid}</td>
                          <td className="py-3.5 px-4 space-x-1.5">
                            {p.isConnected ? (
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px] inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> connected
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 font-bold text-[10px] inline-flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" /> mất kết nối
                              </span>
                            )}
                            {p.receiveMessages ? (
                              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 font-bold text-[10px] inline-flex items-center gap-1">
                                <Bell className="w-3 h-3" /> Đang nhận tin
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-bold text-[10px] inline-flex items-center gap-1">
                                Tắt nhận tin
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right pr-6 space-x-2 flex items-center justify-end flex-wrap gap-y-1.5">
                            <button
                              onClick={() => handleTestPageConfig(p.id)}
                              disabled={testingPageId === p.id}
                              className="px-3 py-1.5 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 font-bold text-xs hover:bg-sky-100 cursor-pointer transition flex items-center gap-1"
                            >
                              <Zap className="w-3.5 h-3.5" />
                              {testingPageId === p.id ? 'Đang test...' : 'Test'}
                            </button>

                            <button
                              onClick={() => handleToggleReceive(p.id, p.receiveMessages)}
                              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 ${
                                p.receiveMessages
                                  ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                  : 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                              }`}
                            >
                              <Bell className="w-3.5 h-3.5" />
                              {p.receiveMessages ? 'Tắt nhận tin' : 'Mở nhận tin'}
                            </button>

                            <button
                              onClick={() => handleDeleteChannel(p.id, p.name)}
                              className="px-3 py-1.5 rounded-xl bg-red-50 text-red-600 border border-red-200 font-bold text-xs hover:bg-red-100 cursor-pointer transition flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Xoá
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Thẻ kết quả kiểm tra trạng thái từng Page (Khớp Ảnh 2) */}
              {channels.map(
                (p) =>
                  pageTestResults[p.id] && (
                    <div
                      key={`test-card-${p.id}`}
                      className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4 text-xs font-medium leading-relaxed animate-in fade-in duration-200"
                    >
                      <h5 className="font-bold text-emerald-600 text-sm flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Page SẴN SÀNG nhận tin & comment · {pageTestResults[p.id].pageName || p.name}
                      </h5>

                      <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-2 text-emerald-900">
                        <p className="font-bold text-[11px] text-emerald-700 tracking-wide uppercase">
                          TRẠNG THÁI HOẠT ĐỘNG (CÁI QUYẾT ĐỊNH)
                        </p>
                        <div className="space-y-1.5 font-bold">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Page token còn sống
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Webhook 'messages' (nhận tin nhắn)
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Webhook 'feed' (nhận comment)
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 pt-1 text-slate-600">
                        <p className="text-slate-500 font-medium">
                          Quyền token đã cấp (tham khảo — đủ quyền vẫn CHƯA chắc chạy, phải 3 mục trên xanh):
                        </p>
                        <div className="space-y-1.5 pl-1 font-mono text-[11px]">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="text-red-700 bg-red-50 px-1.5 py-0.5 rounded">pages_messaging</span>
                            <span className="text-red-600 font-bold font-sans">(bắt buộc)</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="text-red-700 bg-red-50 px-1.5 py-0.5 rounded">pages_manage_metadata</span>
                            <span className="text-red-600 font-bold font-sans">(bắt buộc)</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="text-pink-700 bg-pink-50 px-1.5 py-0.5 rounded">pages_read_engagement</span>
                            <span className="text-slate-400 font-sans">(nên có)</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="text-pink-700 bg-pink-50 px-1.5 py-0.5 rounded">pages_manage_engagement</span>
                            <span className="text-slate-400 font-sans">(nên có)</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="text-pink-700 bg-pink-50 px-1.5 py-0.5 rounded">pages_show_list</span>
                            <span className="text-slate-400 font-sans">(nên có)</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ),
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 2: WEBHOOK & APP ================= */}
        {activeTab === 'webhook' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
                <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-blue-600" /> Cấu hình Webhook Callback URL (Meta Developers)
                </h4>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px] flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Đã hoạt động
                </span>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                Khai báo Callback URL dưới đây lên Meta App (vào Messenger ➔ Settings ➔ Webhooks). Khi khách hàng gửi tin nhắn hoặc comment, Facebook sẽ đẩy thông báo trực tiếp về URL này.
              </p>

              {/* Callback URL Box */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 font-mono text-xs text-slate-700">
                <span className="truncate font-bold text-blue-700">
                  {getWebhookUrl()}
                </span>
                <button
                  onClick={handleCopyWebhook}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-bold text-xs hover:bg-slate-100 cursor-pointer shrink-0 flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
              </div>

              {/* Nút Test cấu hình (App + Webhook) - Khớp Ảnh 1 */}
              <div className="pt-2">
                <button
                  onClick={handleTestAppConfig}
                  disabled={testingApp}
                  className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs cursor-pointer shadow-xs transition flex items-center gap-2"
                >
                  <Zap className="w-4 h-4" />
                  {testingApp ? 'Đang kiểm tra...' : '⚡ Test cấu hình (App + webhook)'}
                </button>
              </div>

              {/* Thẻ kết quả kiểm tra App + Webhook (Khớp Ảnh 1) */}
              {appTestResult && (
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4 font-medium text-xs leading-relaxed animate-in fade-in duration-200">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-600">
                    <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600" />
                    <span>App + webhook sẵn sàng</span>
                  </div>

                  <div className="space-y-1.5 text-slate-700">
                    <div className="flex items-center gap-2 text-emerald-600">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>App ID + App Secret hợp lệ</span>
                    </div>
                    <div className="flex items-center gap-2 text-emerald-600">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Đã đăng ký webhook object 'page' trên Meta</span>
                    </div>
                    <div className="flex items-center gap-2 text-emerald-600">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Webhook page đang active</span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <p className="font-bold text-slate-800">Subscribe fields (object page):</p>
                    <div className="space-y-2 pl-1">
                      <div className="flex items-center gap-2">
                        {appTestResult.fields?.messages ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        )}
                        <code className="text-pink-700 bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold">
                          messages
                        </code>
                        <span className="text-red-600 font-bold">(bắt buộc)</span>
                      </div>

                      <div className="flex items-center gap-2">
                        {appTestResult.fields?.messaging_postbacks ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        )}
                        <code className="text-pink-700 bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold">
                          messaging_postbacks
                        </code>
                        <span className="text-slate-500">
                          (nên có) — {appTestResult.fields?.messaging_postbacks ? 'đã bật' : 'còn thiếu'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {appTestResult.fields?.message_echoes ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        )}
                        <code className="text-pink-700 bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold">
                          message_echoes
                        </code>
                        <span className="text-slate-500">(nên có)</span>
                      </div>

                      <div className="flex items-center gap-2">
                        {appTestResult.fields?.feed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        )}
                        <code className="text-pink-700 bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold">
                          feed
                        </code>
                        <span className="text-red-600 font-bold">(bắt buộc)</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 text-amber-800 space-y-1 font-sans text-[11px]">
                    <p>
                      • Webhook 'page' đầy đủ field: feed = nhận comment, messages = nhận tin nhắn.
                    </p>
                    <p>
                      • Callback URL đã khai trên Meta:{' '}
                      <code className="bg-amber-50 px-1.5 py-0.5 rounded font-mono text-amber-900 font-bold">
                        {getWebhookUrl()}
                      </code>
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 3: INSTAGRAM ================= */}
        {activeTab === 'instagram' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
                <InstagramIcon className="w-4 h-4 text-blue-600" /> Instagram Direct Message (DM)
              </h4>

              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                Nhận & trả lời tin nhắn Instagram (DM) — dùng chung Page Token của Fanpage đã liên kết tài khoản Instagram Business.
              </p>
            </div>
          </div>
        )}

        {/* ================= TAB 4: AUTO-REPLY & BROADCAST ================= */}
        {activeTab === 'autoreply' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-blue-600" /> Auto-reply Comment Facebook
                </h4>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={autoReplyEnabled}
                    onChange={(e) => setAutoReplyEnabled(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600"
                  />
                  <span>Bật auto-reply</span>
                </label>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Keywords (CSV, để trống = mọi comment)</label>
                  <input
                    type="text"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Nội dung rep công khai dưới comment</label>
                  <input
                    type="text"
                    value={publicReply}
                    onChange={(e) => setPublicReply(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                  />
                </div>

                <button className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 cursor-pointer shadow-md shadow-blue-600/20">
                  Lưu Cấu Hình Comment
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= MODAL: LIÊN KẾT FACEBOOK (MATCHING USER SCREENSHOT 2) ================= */}
      {isFbConnectModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150 select-none">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[480px] w-full p-6 space-y-5 animate-in zoom-in-95 duration-150 relative">
            {/* Close Icon Button */}
            <button
              onClick={() => setIsFbConnectModalOpen(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>

            {/* Header */}
            <div className="space-y-1.5 pr-6">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <ExternalLink className="w-5 h-5 text-blue-600" /> Liên kết Facebook
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                Điền thông tin để liên kết tài khoản Facebook. Sau khi tạo, bạn sẽ được chuyển đến trang Facebook để cấp quyền truy cập.
              </p>
            </div>

            {/* Form Fields */}
            <form onSubmit={handleStartFbConnect} className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 block">
                  Tên hiển thị <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="VD: Facebook chính, FB Marketing..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 block">Mục đích sử dụng</label>
                <input
                  type="text"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="VD: Chăm sóc khách hàng, Marketing..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 block">Ghi chú</label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Dùng cho chiến dịch quảng cáo..."
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition resize-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFbConnectModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  disabled={connecting}
                  className="px-5 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {connecting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Đang chuyển đến Facebook...
                    </>
                  ) : (
                    <>
                      <ExternalLink className="w-4 h-4" /> Liên kết Facebook
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\settings\orders\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { OrderDestinationService, OrderEndpoint } from '@/services/order-destination.service';
import {
  Building2, Plus, ArrowLeft, Check, X, ShieldAlert, Key, Database,
  FileText, Link2, Info, CheckCircle2, Play, Trash2, Edit3, Globe,
} from 'lucide-react';

export default function OrderDestinationSettingsPage() {
  const [viewMode, setViewMode] = useState<'list' | 'create'>('list');
  const [endpoints, setEndpoints] = useState<OrderEndpoint[]>([]);
  const [loading, setLoading] = useState(true);

  // Form States
  const [destinationType, setDestinationType] = useState('crm');
  const [systemName, setSystemName] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [orderPath, setOrderPath] = useState('/orders');
  const [productPath, setProductPath] = useState('/products');
  const [bankPath, setBankPath] = useState('/banks');
  const [authType, setAuthType] = useState('apiKey');
  const [headerName, setHeaderName] = useState('X-Api-Key');
  const [headerValue, setHeaderValue] = useState('');
  const [connectionString, setConnectionString] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [showInternalNotesInForm, setShowInternalNotesInForm] = useState(true);

  // Form Field Visibility Checkboxes
  const [showHcmCheckbox, setShowHcmCheckbox] = useState(false);
  const [showSameDayInstall, setShowSameDayInstall] = useState(false);
  const [showSecondaryPhone, setShowSecondaryPhone] = useState(false);
  const [showPaymentSection, setShowPaymentSection] = useState(false);
  const [sqlSchema, setSqlSchema] = useState('lock');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await OrderDestinationService.getEndpoints();
        setEndpoints(data);
      } catch (err) {
        console.error('Failed to load order endpoints', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleCreateEndpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!systemName.trim() || !baseUrl.trim()) return;

    try {
      const created = await OrderDestinationService.createEndpoint({
        name: systemName,
        baseUrl,
        authType,
      });
      setEndpoints([...endpoints, created]);
      setViewMode('list');
      // Reset form
      setSystemName('');
      setBaseUrl('');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <>
      <Topbar title="Hệ thống đơn hàng đích" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* ================= VIEW 1: LIST VIEW (IMAGE 1) ================= */}
        {viewMode === 'list' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Notice Subtext Header Banner */}
            <div className="text-xs text-slate-500 font-medium leading-relaxed bg-blue-50/70 p-4 rounded-2xl border border-blue-100 shadow-2xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-primary-500 shrink-0" />
                <span>
                  <strong>Hệ thống đơn hàng đích:</strong> Cấu hình các website/CRM nhận đơn của shop bạn. Mỗi tài khoản Zalo có thể link tới 1 hệ thống đích. Khi nhân viên/AI tạo đơn từ chat ➔ ViChat đẩy đơn tới endpoint này.
                </span>
              </div>
            </div>

            {/* Primary Action Button */}
            <div className="flex justify-end">
              <button
                onClick={() => setViewMode('create')}
                className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Thêm endpoint mới
              </button>
            </div>

            {/* Endpoints Table */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse min-w-[750px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">TÊN</th>
                      <th className="py-2.5 px-4">BASE URL</th>
                      <th className="py-2.5 px-4">AUTH</th>
                      <th className="py-2.5 px-4">ĐANG DÙNG</th>
                      <th className="py-2.5 px-4">ĐƠN ĐÃ TẠO</th>
                      <th className="py-2.5 px-4">TRẠNG THÁI</th>
                      <th className="py-2.5 px-4 text-right pr-6">THAO TÁC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {endpoints.length > 0 ? (
                      endpoints.map((ep) => (
                        <tr key={ep.id} className="hover:bg-slate-50">
                          <td className="py-3.5 px-4 font-bold text-slate-800">{ep.name}</td>
                          <td className="py-3.5 px-4 font-mono text-blue-600 font-semibold">{ep.baseUrl}</td>
                          <td className="py-3.5 px-4 text-slate-600">{ep.authType}</td>
                          <td className="py-3.5 px-4">
                            {ep.isDefault ? (
                              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-primary-600 font-bold text-[10px]">
                                Mặc định
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-700">{ep.ordersCreatedCount} đơn</td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px]">
                              {ep.status === 'active' ? 'Hoạt động' : 'Tắt'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right pr-6 space-x-2">
                            <button className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50">
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button className="p-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-xs text-slate-400 font-medium">
                          Chưa có endpoint nào — bấm <strong>+ Thêm endpoint mới</strong>.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= VIEW 2: FORM CREATE VIEW (IMAGE 2) ================= */}
        {viewMode === 'create' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            {/* Top Back Link */}
            <button
              onClick={() => setViewMode('list')}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 transition cursor-pointer flex items-center gap-1"
            >
              <ArrowLeft className="w-4 h-4" /> Danh sách
            </button>

            <h3 className="font-extrabold text-base text-slate-800">Thêm endpoint mới</h3>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Form Fields (8 Cols) */}
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
                <form onSubmit={handleCreateEndpoint} className="space-y-5">
                  {/* Destination Type */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Loại đích đến *</label>
                    <select
                      value={destinationType}
                      onChange={(e) => setDestinationType(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="crm">CRM / Website (POST JSON) — đẩy đơn sang web của bạn</option>
                      <option value="gsheet">Google Sheet (ghi thẳng vào bảng tính — không lập trình)</option>
                    </select>
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      CRM: đẩy đơn sang backend có sẵn. Google Sheet: đơn ghi thẳng vào bảng tính, không cần lập trình.
                    </span>
                  </div>

                  {/* System Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Tên hệ thống *</label>
                    <input
                      type="text"
                      required
                      value={systemName}
                      onChange={(e) => setSystemName(e.target.value)}
                      placeholder="vd: Website bán hàng"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      Tên dễ nhớ cho admin (không phải URL)
                    </span>
                  </div>

                  {/* Base URL */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Base URL *</label>
                    <input
                      type="text"
                      required
                      value={baseUrl}
                      onChange={(e) => setBaseUrl(e.target.value)}
                      placeholder="https://shop-cua-ban.com/api"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      Không có dấu / cuối. CRM sẽ ghép thêm path bên dưới.
                    </span>
                  </div>

                  {/* Order Path & Product Path Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">Path tạo đơn</label>
                      <input
                        type="text"
                        value={orderPath}
                        onChange={(e) => setOrderPath(e.target.value)}
                        placeholder="/orders"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                      />
                      <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                        POST &#123;baseUrl&#125;&#123;path&#125; với JSON body
                      </span>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">Path danh sách SP <span className="font-normal text-slate-400">(tuỳ chọn)</span></label>
                      <input
                        type="text"
                        value={productPath}
                        onChange={(e) => setProductPath(e.target.value)}
                        placeholder="/products"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                      />
                      <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                        GET — để CRM fetch SP cho dropdown picker
                      </span>
                    </div>
                  </div>

                  {/* Bank Path */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Path danh sách TK ngân hàng <span className="font-normal text-slate-400">(tuỳ chọn)</span></label>
                    <input
                      type="text"
                      value={bankPath}
                      onChange={(e) => setBankPath(e.target.value)}
                      placeholder="/banks"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      GET — để CRM dropdown chọn TK chuyển khoản khi tạo đơn. Để trống = ẩn dropdown.
                    </span>
                  </div>

                  {/* Section: 🔑 Xác thực */}
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                      🔑 Xác thực
                    </h4>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 block">Loại xác thực</label>
                      <select
                        value={authType}
                        onChange={(e) => setAuthType(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                      >
                        <option value="apiKey">API Key (custom header)</option>
                        <option value="bearer">Bearer Token</option>
                        <option value="basic">Basic Auth</option>
                      </select>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-700 block">Tên header <span className="font-normal text-slate-400">(chỉ cho ApiKey)</span></label>
                          <input
                            type="text"
                            value={headerName}
                            onChange={(e) => setHeaderName(e.target.value)}
                            placeholder="X-Api-Key"
                            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-700 block">Giá trị <span className="font-normal text-slate-400">(key/token/user:pass)</span></label>
                          <input
                            type="password"
                            value={headerValue}
                            onChange={(e) => setHeaderValue(e.target.value)}
                            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none bg-slate-50/50"
                          />
                          <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                            Mã hoá AES-256 trước khi lưu DB. Không hiển thị lại sau khi save.
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Section: 💾 DB sản phẩm (để đồng bộ giá) */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                      💾 DB sản phẩm <span className="font-normal text-slate-500">(để đồng bộ giá)</span>
                    </h4>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">
                        SQL Server Connection String <span className="font-normal text-slate-400">(tuỳ chọn)</span>
                      </label>
                      <input
                        type="text"
                        value={connectionString}
                        onChange={(e) => setConnectionString(e.target.value)}
                        placeholder="Data Source=...;Initial Catalog=...;User ID=...;Password=..."
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono outline-none"
                      />
                      <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                        Conn string thuần (không phải EDMX). Mã hoá AES-256 trước khi lưu DB. Nút "Đồng bộ giá" trong trang SP nối bắt sẻ query bảng <code className="text-slate-700 bg-slate-100 px-1 font-bold">PProduct</code> qua conn này.
                      </span>
                    </div>
                  </div>

                  {/* Section: Ghi chú nội bộ */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <label className="text-xs font-bold text-slate-700 block">Ghi chú nội bộ</label>
                    <textarea
                      rows={3}
                      value={internalNotes}
                      onChange={(e) => setInternalNotes(e.target.value)}
                      className="w-full p-3 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                  </div>

                  {/* General Checkboxes */}
                  <div className="space-y-2 pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={isActive}
                        onChange={(e) => setIsActive(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-primary-500"
                      />
                      <span>Active — cho phép gọi endpoint này</span>
                    </label>

                    <div className="pl-6.5 space-y-0.5">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                        <input
                          type="checkbox"
                          checked={showInternalNotesInForm}
                          onChange={(e) => setShowInternalNotesInForm(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300 text-primary-500"
                        />
                        <span>Hiện ô "Ghi chú nội bộ" trong form tạo đơn</span>
                      </label>
                      <span className="text-[11px] text-slate-400 block font-medium">
                        Tắt nếu shop ít dùng ghi chú nội bộ (vd lắp đặt nhanh chuẩn). Bật cho shop hay có note đặc biệt (vd két sắt cần xác nhận trước khi giao).
                      </span>
                    </div>
                  </div>

                  {/* Section: 📝 Form tạo đơn — hiện/ẩn field */}
                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                      📝 Form tạo đơn — hiện/ẩn field
                    </h4>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Chọn các field xuất hiện trong form "📝 Tạo đơn" cho endpoint này. Mỗi field đều tuỳ chọn — đơn vẫn tạo được dù ẩn.
                    </p>

                    <div className="space-y-3 pl-2">
                      <div className="space-y-0.5">
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                          <input
                            type="checkbox"
                            checked={showHcmCheckbox}
                            onChange={(e) => setShowHcmCheckbox(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500"
                          />
                          <span>Hiện checkbox "Đơn ở Hồ Chí Minh"</span>
                        </label>
                        <span className="text-[11px] text-slate-400 block pl-6 font-medium">
                          Bật cho shop giao 2 miền khác giá (vd khoá cửa). Tắt nếu toàn quốc 1 giá.
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                          <input
                            type="checkbox"
                            checked={showSameDayInstall}
                            onChange={(e) => setShowSameDayInstall(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500"
                          />
                          <span>Hiện checkbox "Lắp luôn (trong ngày)"</span>
                        </label>
                        <span className="text-[11px] text-slate-400 block pl-6 font-medium">
                          Bật cho shop lắp đặt nhanh trong ngày. Tắt nếu luôn giao/lắp theo hẹn (vd két sắt).
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                          <input
                            type="checkbox"
                            checked={showSecondaryPhone}
                            onChange={(e) => setShowSecondaryPhone(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500"
                          />
                          <span>Hiện ô "SĐT phụ"</span>
                        </label>
                        <span className="text-[11px] text-slate-400 block pl-6 font-medium">
                          Bật khi KH hay có người trung gian nhận hàng (vd két sắt).
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                          <input
                            type="checkbox"
                            checked={showPaymentSection}
                            onChange={(e) => setShowPaymentSection(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500"
                          />
                          <span>Hiện section "Thanh toán" (đặt cọc / PTTT / COD / VAT 8%)</span>
                        </label>
                        <span className="text-[11px] text-slate-400 block pl-6 font-medium">
                          Bật cho shop có đặt cọc + COD + VAT (vd két sắt). Tắt cho đơn giản (khoá cửa).
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Schema cột SQL khi "Đồng bộ giá DB" */}
                  <div className="space-y-1 pt-2 border-t border-slate-100">
                    <label className="text-xs font-bold text-slate-700 block">Schema cột SQL khi "Đồng bộ giá DB"</label>
                    <select
                      value={sqlSchema}
                      onChange={(e) => setSqlSchema(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="lock">Khoá cửa — ChatLieu, M+ (vân tay/mặt mã/face...)</option>
                      <option value="core">Core — mặc định chung</option>
                    </select>
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      Quyết định cột nào query từ bảng <code className="text-slate-700 font-bold bg-slate-100 px-1">PProduct</code>. Chọn "Core" nếu DB của bạn không có các cột đặc thù của khoá cửa/két sắt.
                    </span>
                  </div>

                  {/* Submit Action Buttons */}
                  <div className="flex items-center gap-3 pt-3">
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" /> Tạo endpoint
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                    >
                      Huỷ
                    </button>
                  </div>
                </form>
              </div>

              {/* Right Column: Guidance Sidebar (4 Cols - Image 2) */}
              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Info className="w-4 h-4 text-primary-500" /> Hướng dẫn nhanh
                </h4>

                <div className="space-y-3 text-xs text-slate-700 leading-relaxed font-medium">
                  <div>
                    <strong>1. Cấu hình endpoint</strong> — nhập URL + auth của hệ thống đích (website/CRM của bạn).
                  </div>
                  <div>
                    <strong>2. Test ping</strong> — sau khi save, bấm "Test" ở danh sách để verify URL + auth chạy.
                  </div>
                  <div>
                    <strong>3. Link Zalo account</strong> — vào trang Tài khoản Zalo, chọn endpoint cho từng acc.
                  </div>
                  <div>
                    <strong>4. Tạo đơn</strong> — trong chat: bấm "📝 Tạo đơn" ➔ form pre-fill ➔ confirm ➔ CRM POST sang đích.
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 leading-relaxed font-medium pt-3">
                  Phía hệ thống đích cần có sẵn một endpoint nhận POST JSON. Nếu website của bạn chưa có, hãy liên hệ bộ phận hỗ trợ để nhận code mẫu. Shop không có website/backend thì chọn <strong>Google Sheet</strong> ở trên — không cần lập trình.
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\settings\payment\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { PaymentService, CurrentSubscription, PaymentInvoice } from '@/services/payment.service';
import {
  CreditCard, HardDrive, CheckCircle2, XCircle, RefreshCw, Zap,
  Check, X, Shield, Phone, Sparkles, Building2, ChevronRight,
} from 'lucide-react';

export default function PaymentSettingsPage() {
  const [subscription, setSubscription] = useState<CurrentSubscription | null>(null);
  const [invoices, setInvoices] = useState<PaymentInvoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const sub = await PaymentService.getSubscription();
        const invs = await PaymentService.getInvoices();
        setSubscription(sub);
        setInvoices(invs);
      } catch (err) {
        console.error('Failed to load subscription data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleRenew = () => {
    alert('Đang mở cổng thanh toán gia hạn gói Pro...');
  };

  return (
    <>
      <Topbar title="Gói của tôi" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-slate-50/50">
        {/* Top Grid: Current Plan Box + Payment History Table */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Current Plan Card (7 cols) */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-extrabold text-slate-800">
                  {subscription?.planName || 'Pro'}
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  {subscription?.description || 'Tối ưu cho đội bán hàng'}
                </p>
              </div>

              <span className="px-3 py-1 rounded-full bg-emerald-500 text-white font-extrabold text-xs shadow-2xs">
                Đang hoạt động
              </span>
            </div>

            <div className="space-y-1 pt-1 text-xs">
              <div className="font-semibold text-slate-600">
                Hết hạn:{' '}
                <strong className="text-slate-800">
                  {subscription?.expiresAt} (còn {subscription?.daysRemaining} ngày)
                </strong>
              </div>
              <div className="font-semibold text-slate-600">
                Giá:{' '}
                <strong className="text-slate-800">
                  {subscription?.monthlyPrice.toLocaleString('vi-VN')}đ/tháng
                </strong>
              </div>
            </div>

            {/* Storage Progress Bar */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span className="flex items-center gap-1.5">
                  <HardDrive className="w-4 h-4 text-slate-500" /> Dung lượng lưu trữ
                </span>
                <span className="font-mono text-slate-600">
                  {subscription?.usedStorageMb} MB / 20 GB
                </span>
              </div>

              {/* Progress Bar Container */}
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                <div
                  className="h-full bg-primary-500 rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.max(
                      1,
                      ((subscription?.usedStorageMb || 0) / (subscription?.totalStorageMb || 20480)) * 100,
                    )}%`,
                  }}
                />
              </div>

              <div className="space-y-1 text-[11px] text-slate-500 font-medium pt-1">
                <div className="flex justify-between">
                  <span>🖼️ Ảnh/File hội thoại</span>
                  <span className="font-mono font-bold">{subscription?.chatStorageMb} MB</span>
                </div>
                <div className="flex justify-between">
                  <span>🖼️ Ảnh sản phẩm</span>
                  <span className="font-mono font-bold">{subscription?.productStorageMb} MB</span>
                </div>
              </div>
            </div>

            <button
              onClick={handleRenew}
              className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" /> Gia hạn ngay
            </button>
          </div>

          {/* Payment History Table (5 cols) */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
              <CreditCard className="w-4 h-4 text-primary-500" />
              <span>Lịch sử thanh toán</span>
            </h4>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse min-w-[320px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                    <th className="py-2.5 px-3">MÃ ĐƠN</th>
                    <th className="py-2.5 px-3">GÓI</th>
                    <th className="py-2.5 px-3">SỐ TIỀN</th>
                    <th className="py-2.5 px-3">TRẠNG THÁI</th>
                    <th className="py-2.5 px-3 text-right">NGÀY</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50">
                      <td className="py-3 px-3 font-mono font-bold text-pink-600 truncate max-w-[100px]">
                        {inv.code}
                      </td>
                      <td className="py-3 px-3 lowercase font-semibold text-slate-700">{inv.planName}</td>
                      <td className="py-3 px-3 font-bold text-slate-800">
                        {inv.amount.toLocaleString('vi-VN')}đ
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-600 font-bold text-[10px] lowercase">
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-500 text-[11px]">
                        {inv.date}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Bottom Section: ⚡ Nâng cấp / Đổi gói */}
        <div className="space-y-4 pt-2">
          <h3 className="text-base font-extrabold text-slate-800 flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-500" /> Nâng cấp / Đổi gói
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Plan 1: Dùng thử */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800">Dùng thử</h4>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-xl font-black text-slate-900">0đ</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-semibold block">Miễn phí 14 ngày</span>
                </div>

                <ul className="space-y-2 text-xs text-slate-600 font-medium pt-2 border-t border-slate-100">
                  <li className="flex items-center gap-2">
                    <HardDrive className="w-3.5 h-3.5 text-slate-400 shrink-0" /> Dung lượng: <strong>200 MB</strong>
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> 1 tài khoản Zalo
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> 1 nhân viên
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Hộp thư đa kênh
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> AI tư vấn cơ bản
                  </li>
                  <li className="flex items-center gap-2 text-slate-400 line-through">
                    <X className="w-3.5 h-3.5 text-slate-300 shrink-0" /> Tạo đơn từ chat
                  </li>
                  <li className="flex items-center gap-2 text-slate-400 line-through">
                    <X className="w-3.5 h-3.5 text-slate-300 shrink-0" /> Gửi hàng loạt
                  </li>
                  <li className="flex items-center gap-2 text-slate-400 line-through">
                    <X className="w-3.5 h-3.5 text-slate-300 shrink-0" /> Scan tài liệu gửi khách
                  </li>
                </ul>
              </div>

              <button disabled className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-400 text-xs font-bold cursor-not-allowed">
                Gói thấp hơn
              </button>
            </div>

            {/* Plan 2: Starter */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800">Starter</h4>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-xl font-black text-slate-900">1.200.000đ</span>
                    <span className="text-xs text-slate-400 font-semibold">/tháng</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-semibold block">Miễn phí 7 ngày</span>
                </div>

                <ul className="space-y-2 text-xs text-slate-600 font-medium pt-2 border-t border-slate-100">
                  <li className="flex items-center gap-2">
                    <HardDrive className="w-3.5 h-3.5 text-slate-400 shrink-0" /> Dung lượng: <strong>10 GB</strong>
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> 10 tài khoản Zalo
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> 30 nhân viên
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Hộp thư đa kênh
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Scan tài liệu gửi khách (PDF)
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Đăng Facebook + Watermark
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Báo cáo hiệu suất
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Chúc mừng sinh nhật KH
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Gửi hàng loạt + Lịch
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Watermark + Catalog sản phẩm
                  </li>
                </ul>
              </div>

              <button disabled className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-400 text-xs font-bold cursor-not-allowed">
                Gói thấp hơn
              </button>
            </div>

            {/* Plan 3: Pro (CURRENT PLAN — Highlighted) */}
            <div className="bg-blue-50/40 border-2 border-primary-500 rounded-2xl p-5 shadow-md flex flex-col justify-between space-y-4 relative">
              {/* Badge Top */}
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-primary-600 text-white font-extrabold text-[10px] uppercase tracking-wider shadow-xs">
                GÓI HIỆN TẠI
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <h4 className="font-extrabold text-sm text-primary-700">Pro</h4>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-xl font-black text-slate-900">2.600.000đ</span>
                    <span className="text-xs text-slate-400 font-semibold">/tháng</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-semibold block">Miễn phí 7 ngày</span>
                </div>

                <ul className="space-y-2 text-xs text-slate-700 font-medium pt-2 border-t border-blue-200/60">
                  <li className="flex items-center gap-2">
                    <HardDrive className="w-3.5 h-3.5 text-primary-500 shrink-0" /> Dung lượng: <strong>20 GB</strong>
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-bold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> 20 tài khoản Zalo
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-bold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> 50 nhân viên
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-bold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Tất cả tính năng Starter
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-bold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> AI tư vấn + tạo đơn
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-bold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Scan tài liệu gửi khách (PDF)
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-bold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Đăng Facebook · Google Business · YouTube
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-bold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Zalo OA chính thống + ZNS
                  </li>
                </ul>
              </div>

              <button
                onClick={handleRenew}
                className="w-full py-2.5 rounded-xl border border-primary-500 bg-white hover:bg-primary-50 text-primary-600 text-xs font-bold transition cursor-pointer shadow-xs flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Gia hạn
              </button>
            </div>

            {/* Plan 4: Enterprise */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800">Enterprise</h4>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-xl font-black text-slate-900">Liên hệ</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-semibold block">Quy mô lớn, đa chi nhánh</span>
                </div>

                <ul className="space-y-2 text-xs text-slate-600 font-medium pt-2 border-t border-slate-100">
                  <li className="flex items-center gap-2">
                    <HardDrive className="w-3.5 h-3.5 text-slate-400 shrink-0" /> Dung lượng: <strong>Không giới hạn</strong>
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Không giới hạn tài khoản Zalo
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Không giới hạn nhân viên
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Tất cả tính năng Pro
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Zalo OA chính thống + ZNS
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Multi-tenant / nhiều chi nhánh
                  </li>
                  <li className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <Check className="w-3.5 h-3.5 shrink-0" /> Hỗ trợ ưu tiên 1-1
                  </li>
                </ul>
              </div>

              <button
                onClick={() => alert('Đã gửi yêu cầu tư vấn gói Enterprise cho chuyên viên!')}
                className="w-full py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                Liên hệ tư vấn
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\settings\staff\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { StaffService, StaffMember } from '@/services/staff.service';
import {
  UserPlus, Mail, Edit3, PauseCircle, Trash2, Shield, X, Check,
  Info, Send, Loader2, Shuffle, CheckCircle2, Lock,
} from 'lucide-react';

export default function StaffPage() {
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoAssign, setAutoAssign] = useState(false);

  // Modal States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [zaloModalStaff, setZaloModalStaff] = useState<StaffMember | null>(null);

  // Form States — Create Staff
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newMobile, setNewMobile] = useState('');
  const [newRole, setNewRole] = useState('staff');
  const [createSubmitting, setCreateSubmitting] = useState(false);

  // Form States — Invite Staff
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteFullName, setInviteFullName] = useState('');
  const [inviteRole, setInviteRole] = useState('staff');
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [inviteSuccessMsg, setInviteSuccessMsg] = useState('');

  // Form States — Zalo Permission
  const [zaloPermType, setZaloPermType] = useState<'all' | 'custom'>('all');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await StaffService.getStaff();
        setStaffList(data);
      } catch (err) {
        console.error('Failed to load staff list', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Handle Create Staff Submit
  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !newPassword) return;

    setCreateSubmitting(true);
    try {
      const created = await StaffService.createStaff({
        username: newUsername.trim(),
        password: newPassword,
        fullName: newFullName.trim(),
        email: newEmail.trim(),
        phone: newMobile.trim(),
        role: newRole,
      });

      setStaffList([...staffList, created]);
      setIsCreateModalOpen(false);
      // Reset form
      setNewUsername('');
      setNewPassword('');
      setNewFullName('');
      setNewEmail('');
      setNewMobile('');
      setNewRole('staff');
    } catch (err) {
      console.error(err);
    } finally {
      setCreateSubmitting(false);
    }
  };

  // Handle Invite Submit
  const handleInviteStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    setInviteSubmitting(true);
    try {
      const res = await StaffService.inviteStaff({
        email: inviteEmail.trim(),
        fullName: inviteFullName.trim(),
        role: inviteRole,
      });

      setInviteSuccessMsg(res.message);
      setTimeout(() => {
        setIsInviteModalOpen(false);
        setInviteSuccessMsg('');
        setInviteEmail('');
        setInviteFullName('');
      }, 1500);
    } catch (err) {
      console.error(err);
    } finally {
      setInviteSubmitting(false);
    }
  };

  // Handle Edit Submit
  const handleEditStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;

    setStaffList(staffList.map((s) => (s.id === editingStaff.id ? editingStaff : s)));
    setEditingStaff(null);
  };

  // Toggle Toggle Rest/Active
  const toggleStaffStatus = (id: string) => {
    setStaffList(
      staffList.map((s) => {
        if (s.id === id) {
          const nextStatus = s.status === 'active' ? 'inactive' : 'active';
          return { ...s, status: nextStatus };
        }
        return s;
      }),
    );
  };

  // Delete Staff
  const handleDeleteStaff = (id: string) => {
    if (confirm('Bạn có chắc chắn muốn xoá hẳn nhân viên này khỏi hệ thống?')) {
      setStaffList(staffList.filter((s) => s.id !== id));
    }
  };

  // Save Zalo Perm
  const handleSaveZaloPerm = () => {
    if (!zaloModalStaff) return;
    const newPermStr = zaloPermType === 'all' ? 'Toàn bộ (3)' : 'Zalo Shop 1';
    const newBadge = zaloPermType === 'all' ? 'bg-cyan-500 text-white' : 'bg-blue-500 text-white';

    setStaffList(
      staffList.map((s) =>
        s.id === zaloModalStaff.id
          ? { ...s, zaloPermission: newPermStr, zaloPermissionBadge: newBadge }
          : s,
      ),
    );
    setZaloModalStaff(null);
  };

  return (
    <>
      <Topbar title="Quản lý Nhân viên" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Auto Assign Notice Banner */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center font-bold">
              <Shuffle className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-sm text-slate-800 flex items-center gap-2">
                Tự động gán khách hàng
              </span>
              <p className="text-xs text-slate-500 mt-0.5 max-w-[700px] leading-relaxed">
                Khách mới tự chia cho <strong className="text-slate-700">nhân viên active được giao tài khoản đó</strong> — cân tải + ưu tiên NV chốt nhiều đơn (30 ngày gần đây nhận nhiều hơn). Quét mỗi vài phút.
              </p>
            </div>
          </div>

          <button
            onClick={() => setAutoAssign(!autoAssign)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-2 border cursor-pointer ${autoAssign
                ? 'bg-emerald-500 text-white border-emerald-500 shadow-xs'
                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
              }`}
          >
            <span className={`w-2 h-2 rounded-full ${autoAssign ? 'bg-white animate-pulse' : 'bg-slate-400'}`} />
            <span>{autoAssign ? 'Đang BẬT' : 'Đang TẮT'}</span>
          </button>
        </div>

        {/* Action Header Buttons */}
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" /> Thêm nhân viên
          </button>

          <button
            onClick={() => setIsInviteModalOpen(true)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer shadow-2xs flex items-center gap-2"
          >
            <Mail className="w-4 h-4 text-slate-500" /> Mời qua email
          </button>
        </div>

        {/* Staff Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Username</th>
                  <th className="py-3.5 px-5">Họ tên</th>
                  <th className="py-3.5 px-5">Email</th>
                  <th className="py-3.5 px-5">Vai trò</th>
                  <th className="py-3.5 px-5">Quyền Zalo</th>
                  <th className="py-3.5 px-5">Trạng thái</th>
                  <th className="py-3.5 px-5 text-right pr-6">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400 font-medium">
                      Đang tải danh sách nhân viên...
                    </td>
                  </tr>
                ) : staffList.length > 0 ? (
                  staffList.map((staff) => (
                    <tr key={staff.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Username */}
                      <td className="py-4 px-5 font-bold text-slate-800 font-mono">{staff.username}</td>

                      {/* Full Name */}
                      <td className="py-4 px-5 font-semibold text-slate-700">{staff.fullName}</td>

                      {/* Email */}
                      <td className="py-4 px-5 text-slate-500 font-mono text-[11px]">{staff.email}</td>

                      {/* Role */}
                      <td className="py-4 px-5">
                        <span className="px-2.5 py-1 rounded-md bg-slate-500 text-white font-extrabold text-[10px] lowercase tracking-wide">
                          {staff.roleLabel}
                        </span>
                      </td>

                      {/* Zalo Perm */}
                      <td className="py-4 px-5">
                        <span
                          className={`px-2.5 py-1 rounded-md font-bold text-[10px] inline-block ${staff.zaloPermissionBadge}`}
                        >
                          {staff.zaloPermission}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-5">
                        <span
                          className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase ${staff.status === 'active'
                              ? 'bg-emerald-500 text-white'
                              : 'bg-amber-500 text-white'
                            }`}
                        >
                          {staff.status === 'active' ? 'Active' : 'Tạm nghỉ'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-5 text-right pr-6">
                        <div className="flex flex-col gap-1.5 items-end max-w-[130px] ml-auto">
                          {staff.role !== 'orgadmin' && (
                            <button
                              onClick={() => setZaloModalStaff(staff)}
                              className="w-full py-1 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 text-[11px] font-bold hover:bg-slate-50 transition cursor-pointer flex items-center justify-center gap-1 shadow-2xs"
                            >
                              <Shield className="w-3 h-3 text-slate-400" /> Quyền Zalo
                            </button>
                          )}

                          <button
                            onClick={() => setEditingStaff(staff)}
                            className="w-full py-1 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 text-[11px] font-bold hover:bg-slate-50 transition cursor-pointer flex items-center justify-center gap-1 shadow-2xs"
                          >
                            <Edit3 className="w-3 h-3 text-slate-400" /> Sửa
                          </button>

                          <button
                            onClick={() => toggleStaffStatus(staff.id)}
                            className={`w-full py-1 px-3 rounded-lg text-white text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1 ${staff.status === 'active'
                                ? 'bg-amber-500 hover:bg-amber-600'
                                : 'bg-emerald-500 hover:bg-emerald-600'
                              }`}
                          >
                            <PauseCircle className="w-3 h-3" />
                            {staff.status === 'active' ? 'Tạm nghỉ' : 'Kích hoạt'}
                          </button>

                          {staff.role !== 'orgadmin' && (
                            <button
                              onClick={() => handleDeleteStaff(staff.id)}
                              className="w-full py-1 px-3 rounded-lg bg-red-600 text-white text-[11px] font-bold hover:bg-red-700 transition cursor-pointer flex items-center justify-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" /> Xoá hẳn
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ================= MODAL 1: THÊM NHÂN VIÊN MỚI (IMAGE 2) ================= */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[580px] w-full overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5 text-primary-600">
                <UserPlus className="w-5 h-5" />
                <h3 className="text-base font-bold text-slate-800">Thêm nhân viên mới</h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleCreateStaff} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Username */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Username <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="vd: nv01"
                    className="w-full px-3.5 py-2 rounded-xl border border-primary-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                  />
                </div>

                {/* Password */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Mật khẩu <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                  />
                </div>
              </div>

              {/* Full Name */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Họ tên</label>
                <input
                  type="text"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="vd: Nguyễn Văn A"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Email */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Email</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                  />
                </div>

                {/* Mobile */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Mobile</label>
                  <input
                    type="tel"
                    value={newMobile}
                    onChange={(e) => setNewMobile(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                  />
                </div>
              </div>

              {/* Role Dropdown */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Vai trò <span className="text-red-500">*</span>
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-bold text-slate-700 outline-none transition bg-white"
                >
                  <option value="staff">Nhân viên (staff)</option>
                  <option value="admin">Quản trị viên (admin)</option>
                  <option value="orgadmin">Chủ doanh nghiệp (orgadmin)</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-500 pt-1">
                <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Sau khi tạo, vào "Quyền Zalo" để gán tài khoản Zalo nhân viên được dùng.</span>
              </div>

              {/* Footer Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer transition"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={createSubmitting}
                  className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-70"
                >
                  {createSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>Tạo nhân viên</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: MỜI NHÂN VIÊN QUA EMAIL (IMAGE 3) ================= */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[500px] w-full overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5 text-primary-600">
                <Mail className="w-5 h-5" />
                <h3 className="text-base font-bold text-slate-800">Mời nhân viên qua email</h3>
              </div>
              <button
                onClick={() => setIsInviteModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleInviteStaff} className="p-6 space-y-4">
              <p className="text-xs text-slate-500 leading-relaxed">
                Gửi email mời nhân viên tham gia hệ thống. Cần đã cấu hình SMTP trong <strong>Cấu hình Email</strong> (nếu chưa, hệ thống vẫn tạo lời mời và hiện link để bạn gửi tay).
              </p>

              {inviteSuccessMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>{inviteSuccessMsg}</span>
                </div>
              )}

              {/* Email */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Email nhân viên <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="nhanvien@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                />
              </div>

              {/* Full Name */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Họ tên</label>
                <input
                  type="text"
                  value={inviteFullName}
                  onChange={(e) => setInviteFullName(e.target.value)}
                  placeholder="Nguyễn Văn B"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                />
              </div>

              {/* Role Dropdown */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Vai trò</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-bold text-slate-700 outline-none transition bg-white"
                >
                  <option value="staff">Nhân viên (staff)</option>
                  <option value="admin">Quản trị viên (admin)</option>
                </select>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={inviteSubmitting}
                  className="w-full py-3 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  {inviteSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Gửi lời mời</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: QUYỀN ZALO ================= */}
      {zaloModalStaff && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[460px] w-full overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2 text-primary-600">
                <Shield className="w-5 h-5" />
                <h3 className="text-base font-bold text-slate-800">
                  Phân quyền Zalo — {zaloModalStaff.fullName}
                </h3>
              </div>
              <button
                onClick={() => setZaloModalStaff(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-3">
                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="radio"
                    name="zaloPerm"
                    checked={zaloPermType === 'all'}
                    onChange={() => setZaloPermType('all')}
                    className="w-4 h-4 text-primary-500 focus:ring-primary-400"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">Toàn bộ tài khoản (3)</span>
                    <span className="text-[11px] text-slate-500">
                      Nhân viên truy cập và phản hồi tất cả tin nhắn Zalo OA
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="radio"
                    name="zaloPerm"
                    checked={zaloPermType === 'custom'}
                    onChange={() => setZaloPermType('custom')}
                    className="w-4 h-4 text-primary-500 focus:ring-primary-400"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">Tùy chọn Zalo Shop 1</span>
                    <span className="text-[11px] text-slate-500">
                      Chỉ cho phép quản lý Zalo OA Shop 1
                    </span>
                  </div>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setZaloModalStaff(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="button"
                  onClick={handleSaveZaloPerm}
                  className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 cursor-pointer shadow-xs"
                >
                  Lưu quyền Zalo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: SỬA THÔNG TIN NHÂN VIÊN ================= */}
      {editingStaff && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[500px] w-full overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2 text-primary-600">
                <Edit3 className="w-5 h-5" />
                <h3 className="text-base font-bold text-slate-800">
                  Sửa thông tin — @{editingStaff.username}
                </h3>
              </div>
              <button
                onClick={() => setEditingStaff(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditStaffSubmit} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Họ tên</label>
                <input
                  type="text"
                  value={editingStaff.fullName}
                  onChange={(e) => setEditingStaff({ ...editingStaff, fullName: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-primary-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Email</label>
                <input
                  type="email"
                  value={editingStaff.email}
                  onChange={(e) => setEditingStaff({ ...editingStaff, email: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-primary-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Vai trò</label>
                <select
                  value={editingStaff.role}
                  onChange={(e) =>
                    setEditingStaff({
                      ...editingStaff,
                      role: e.target.value as 'staff' | 'admin' | 'orgadmin',
                      roleLabel: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 outline-none"
                >
                  <option value="staff">Nhân viên (staff)</option>
                  <option value="admin">Quản trị viên (admin)</option>
                  <option value="orgadmin">Chủ doanh nghiệp (orgadmin)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 cursor-pointer shadow-xs"
                >
                  Cập nhật
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\tags\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { TagService, TagItem, IndustryTagTemplate } from '@/services/tag.service';
import {
  Tag, MessageSquare, Plus, Edit3, Trash2, ChevronDown, ChevronUp,
  X, Check, Search, Filter, Sparkles, Users, Globe, Eye, ArrowRight,
} from 'lucide-react';

const accountsList = [
  { id: 'acc-1', name: 'Chí Thiện 🔥', avatar: 'C', color: 'bg-amber-500' },
  { id: 'acc-2', name: 'Nguyen Thi Ha', avatar: 'N', color: 'bg-emerald-500' },
  { id: 'acc-3', name: 'Trang của Thiện', avatar: 'T', color: 'bg-blue-500' },
];

const colorSwatches = [
  '#0d6efd', '#198754', '#ffc107', '#dc3545', '#6f42c1',
  '#0dcaf0', '#d63384', '#20c997', '#6c757d', '#fd7e14',
];

export default function TagsPage() {
  const [tags, setTags] = useState<TagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);

  // Form States — Create / Edit Tag
  const [editingTag, setEditingTag] = useState<TagItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formColor, setFormColor] = useState('#0d6efd');
  const [formAccounts, setFormAccounts] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Modal State — Gán nhãn từ chat
  const [isAutoTagModalOpen, setIsAutoTagModalOpen] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedAccountFilter, setSelectedAccountFilter] = useState('all');
  const [selectedTargetTagId, setSelectedTargetTagId] = useState<string>('');
  const [searchResults, setSearchResults] = useState<Array<{ id: string; name: string; phone: string }>>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const industryTemplates = TagService.getIndustryTemplates();

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await TagService.getTags();
        setTags(data);
        if (data.length > 0) setSelectedTargetTagId(data[0].id);
      } catch (err) {
        console.error('Failed to load tags', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleOpenEdit = (t: TagItem) => {
    setEditingTag(t);
    setFormName(t.name);
    setFormColor(t.color);
    setFormAccounts(t.allowedAccounts || []);
  };

  const handleResetForm = () => {
    setEditingTag(null);
    setFormName('');
    setFormColor('#0d6efd');
    setFormAccounts([]);
  };

  const handleSaveTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    setSubmitting(true);
    try {
      if (editingTag) {
        setTags(
          tags.map((t) =>
            t.id === editingTag.id
              ? {
                  ...t,
                  name: formName,
                  color: formColor,
                  allowedAccounts: formAccounts,
                  scope: formAccounts.length > 0 ? 'specific' : 'all',
                }
              : t,
          ),
        );
      } else {
        const created = await TagService.createTag({
          name: formName,
          color: formColor,
          allowedAccounts: formAccounts,
        });
        setTags([...tags, created]);
      }
      handleResetForm();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTag = (id: string) => {
    if (confirm('Bạn có chắc chắn muốn xoá nhãn này?')) {
      setTags(tags.filter((t) => t.id !== id));
    }
  };

  const handleAddTemplateTag = async (tpl: IndustryTagTemplate) => {
    const created = await TagService.createTag({
      name: tpl.name,
      color: tpl.color,
    });
    setTags([...tags, created]);
  };

  const handlePerformKeywordSearch = () => {
    if (!searchKeyword.trim()) return;
    setHasSearched(true);
    setSearchResults([
      { id: 'c-1', name: 'Nguyễn Văn Nam', phone: '0901234567' },
      { id: 'c-2', name: 'Trần Thị Mai', phone: '0987654321' },
    ]);
  };

  const handleApplyTagBulk = () => {
    alert(`Đã gán nhãn hàng loạt cho ${searchResults.length} khách hàng khớp từ khoá!`);
    setIsAutoTagModalOpen(false);
  };

  return (
    <>
      <Topbar title="Quản lý Nhãn" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Notice Subtext Header */}
        <div className="text-xs text-slate-500 font-medium leading-relaxed bg-blue-50/70 p-3.5 rounded-2xl border border-blue-100 shadow-2xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-primary-500 shrink-0" />
            <span>
              <strong>Nhãn khách hàng:</strong> Phân loại KH theo nhãn (vd: VIP, Đã chốt, Báo giá...) — nhãn dùng để lọc nhanh trong Hộp thư & Pipeline.
            </span>
          </div>
        </div>

        {/* Top Action Banner 1: Bulk Auto-Tagging */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between gap-4 flex-wrap">
          <button
            onClick={() => setIsAutoTagModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
          >
            <MessageSquare className="w-4 h-4" /> Gán nhãn từ nội dung chat
          </button>
          <span className="text-xs text-slate-500 font-medium">
            Tìm KH có tin nhắn chứa từ khoá (vd đơn hàng, báo giá) ➔ gán 1 nhãn hàng loạt.
          </span>
        </div>

        {/* Top Action Banner 2: Industry Tag Library */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-3 flex items-center justify-between bg-white">
            <div className="flex items-center gap-2 text-xs">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span className="font-bold text-slate-800">
                Thư viện nhãn theo ngành nghề —{' '}
                <span className="text-slate-500 font-normal">
                  chọn ngành, bấm + Thêm để đưa nhãn (đã set màu) vào danh sách
                </span>
              </span>
            </div>

            <button
              onClick={() => setIsLibraryOpen(!isLibraryOpen)}
              className="px-3 py-1 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition cursor-pointer flex items-center gap-1"
            >
              {isLibraryOpen ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" /> Thu gọn
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" /> Mở thư viện
                </>
              )}
            </button>
          </div>

          {isLibraryOpen && (
            <div className="p-4 border-t border-slate-100 bg-slate-50/50">
              <div className="flex items-center gap-2 flex-wrap">
                {industryTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white flex items-center gap-2 text-xs shadow-2xs"
                  >
                    <span
                      className="px-2.5 py-0.5 rounded-full text-white font-bold text-[11px]"
                      style={{ backgroundColor: tpl.color }}
                    >
                      {tpl.name}
                    </span>
                    <button
                      onClick={() => handleAddTemplateTag(tpl)}
                      className="text-primary-600 font-bold hover:underline cursor-pointer flex items-center gap-0.5 text-[11px]"
                    >
                      <Plus className="w-3 h-3" /> Thêm
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Main Grid: Left Create Form + Right Tags List */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: ➕ Tạo nhãn mới (5 cols) */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Plus className="w-4 h-4 text-primary-500" />
              <span>{editingTag ? 'Sửa nhãn' : 'Tạo nhãn mới'}</span>
            </h4>

            <form onSubmit={handleSaveTag} className="space-y-4">
              {/* Tag Name */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs font-bold text-slate-700">
                  <span>Tên nhãn</span>
                  <span className="text-slate-400 font-normal">(tối đa 25 ký tự)</span>
                </div>
                <input
                  type="text"
                  required
                  maxLength={25}
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="VD: VIP, Khách quen..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-primary-500"
                />
              </div>

              {/* Color Selector */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">Chọn màu</label>
                <div className="flex items-center gap-2 flex-wrap">
                  {colorSwatches.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setFormColor(c)}
                      className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                        formColor === c ? 'scale-110 ring-2 ring-offset-2 ring-primary-500' : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <input
                    type="color"
                    value={formColor}
                    onChange={(e) => setFormColor(e.target.value)}
                    className="w-7 h-7 rounded-full cursor-pointer border border-slate-200 p-0 overflow-hidden"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs font-bold text-slate-500">Mã màu:</span>
                  <input
                    type="text"
                    value={formColor}
                    onChange={(e) => setFormColor(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 font-mono text-xs font-bold w-24 text-slate-700"
                  />
                </div>
              </div>

              {/* Account Scope Checklist */}
              <div className="space-y-2 p-3.5 rounded-2xl border border-slate-200 bg-slate-50/50">
                <label className="text-xs font-bold text-slate-700 block">
                  Phạm vi <span className="text-slate-400 font-normal">(tick nhiều TK — không tick = dùng chung)</span>
                </label>

                <div className="space-y-2">
                  {accountsList.map((acc) => {
                    const isChecked = formAccounts.includes(acc.name);
                    return (
                      <label
                        key={acc.id}
                        className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            if (isChecked) {
                              setFormAccounts(formAccounts.filter((a) => a !== acc.name));
                            } else {
                              setFormAccounts([...formAccounts, acc.name]);
                            }
                          }}
                          className="w-4 h-4 rounded border-slate-300 text-primary-500"
                        />
                        <div
                          className={`w-5 h-5 rounded-full ${acc.color} flex items-center justify-center text-white text-[10px] font-bold`}
                        >
                          {acc.avatar}
                        </div>
                        <span>{acc.name}</span>
                      </label>
                    );
                  })}
                </div>

                <span className="text-[11px] text-slate-400 block leading-tight pt-1">
                  ⓘ Không tick TK nào = dùng chung mọi TK. Tick 1+ TK = nhãn chỉ hiện ở các TK đó.
                </span>
              </div>

              {/* Live Preview */}
              <div className="space-y-1 pt-1">
                <span className="text-[11px] font-bold text-slate-500 block">Xem trước:</span>
                <div className="inline-block">
                  <span
                    className="px-3 py-1 rounded-full text-white text-xs font-bold shadow-2xs"
                    style={{ backgroundColor: formColor }}
                  >
                    {formName || 'Tên nhãn'}
                  </span>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center gap-2 pt-2">
                {editingTag && (
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50"
                  >
                    Huỷ
                  </button>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingTag ? 'Cập nhật nhãn' : 'Thêm nhãn'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: 🏷️ Đã có (6 nhãn) (7 cols) */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <Tag className="w-4 h-4 text-primary-500" />
                <span>Đã có ({tags.length} nhãn)</span>
              </h4>

              <button
                onClick={() => setIsLibraryOpen(!isLibraryOpen)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 flex items-center gap-1.5"
              >
                <Tag className="w-3.5 h-3.5" /> Thư viện nhãn
              </button>
            </div>

            {/* Tag Cards Grid (2 cols) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {tags.map((t) => (
                <div
                  key={t.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs hover:shadow-xs transition-all space-y-3 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-3 py-1 rounded-full text-white text-xs font-extrabold shadow-2xs"
                      style={{ backgroundColor: t.color }}
                    >
                      {t.name}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEdit(t)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition cursor-pointer"
                        title="Sửa nhãn"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteTag(t.id)}
                        className="p-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 transition cursor-pointer"
                        title="Xoá nhãn"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3 text-slate-400" /> {t.customerCount} KH
                    </span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <Globe className="w-3 h-3 text-slate-400" />{' '}
                      {t.scope === 'all' ? 'Chung (mọi TK)' : 'Riêng TK'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ================= MODAL: GÁN NHÃN TỪ CHAT (IMAGE 2) ================= */}
      {isAutoTagModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[680px] w-full p-6 space-y-5 animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-primary-500" /> Gán NHÃN cho KH theo nội dung chat
              </h3>
              <button
                onClick={() => setIsAutoTagModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Account Filter */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">🗄️ Tài khoản:</span>
              <select
                value={selectedAccountFilter}
                onChange={(e) => setSelectedAccountFilter(e.target.value)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
              >
                <option value="all">— Tất cả TK —</option>
                {accountsList.map((acc) => (
                  <option key={acc.id} value={acc.name}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Keyword Search Row */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="Từ khoá... vd: đơn hàng, báo giá, tên/SĐT khách"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-primary-500"
                />

                <select className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700">
                  <option value="both">Cả 2 chiều</option>
                </select>

                <select className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700">
                  <option value="all">Toàn bộ</option>
                </select>

                <button
                  onClick={handlePerformKeywordSearch}
                  className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs flex items-center gap-1.5"
                >
                  <Search className="w-3.5 h-3.5" /> Tìm
                </button>
              </div>

              <span className="text-[11px] text-slate-400 block leading-tight font-medium">
                Tìm trong <strong>nội dung chat</strong> lẫn <strong>tên / SĐT khách</strong>. Nhiều từ khoá cách nhau dấu phẩy = <strong>HOẶC</strong>. Chọn TK ở trên để tìm đúng phạm vi (mặc định: tất cả TK).
              </span>
            </div>

            {/* Search Results Container */}
            <div className="border border-slate-200 rounded-2xl p-8 text-center bg-slate-50/50 min-h-[160px] flex items-center justify-center">
              {hasSearched ? (
                <div className="w-full text-left space-y-2">
                  <span className="text-xs font-bold text-slate-700">
                    Tìm thấy {searchResults.length} khách hàng khớp từ khoá:
                  </span>
                  <div className="divide-y divide-slate-100 bg-white rounded-xl border border-slate-200 overflow-hidden text-xs">
                    {searchResults.map((r) => (
                      <div key={r.id} className="p-2.5 flex justify-between items-center">
                        <span className="font-bold text-slate-800">{r.name}</span>
                        <span className="font-mono text-slate-500">{r.phone}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400 font-medium">
                  Nhập từ khoá rồi bấm <strong>Tìm</strong> để xem danh sách KH khớp.
                </p>
              )}
            </div>

            {/* Footer Tag Selector & Assign Button */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <select
                value={selectedTargetTagId}
                onChange={(e) => setSelectedTargetTagId(e.target.value)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
              >
                {tags.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>

              <button
                onClick={handleApplyTagBulk}
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-emerald-500/20 flex items-center gap-1.5"
              >
                <ArrowRight className="w-4 h-4" /> Gán
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\tasks\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { TaskService, StaffTaskGroup } from '@/services/task.service';
import {
  ClipboardCheck, UserCheck, Clock, MessageCircle, CheckCircle2,
  AlertCircle, Users, Bell, ArrowRight,
} from 'lucide-react';

export default function TasksPage() {
  const [data, setData] = useState<{
    totalAssigned: number;
    unviewedCount: number;
    activeStaffCount: number;
    groups: StaffTaskGroup[];
  }>({
    totalAssigned: 0,
    unviewedCount: 0,
    activeStaffCount: 0,
    groups: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTasks() {
      setLoading(true);
      try {
        const res = await TaskService.getAssignedTasks();
        setData(res);
      } catch (err) {
        console.error('Failed to load tasks', err);
      } finally {
        setLoading(false);
      }
    }
    loadTasks();
  }, []);

  return (
    <>
      <Topbar title="Giao việc" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Header Description Subtext */}
        <div className="text-xs text-slate-500 font-medium leading-relaxed bg-white/70 p-3 rounded-xl border border-slate-200/80 shadow-2xs">
          Theo dõi khách hàng đã giao cho từng nhân viên — ai <strong>đã xem</strong>, ai <strong>chưa xem</strong>. Khi bạn gán KH cho NV, NV nhận thông báo 🔔; NV mở KH lên là chuyển sang <strong>Đã xem</strong>.
        </div>

        {/* Metric Overview Cards (3 Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Card 1: Total Assigned */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between min-h-[90px]">
            <span className="text-3xl font-extrabold text-slate-800 tracking-tight">
              {data.totalAssigned}
            </span>
            <span className="text-xs text-slate-500 font-semibold mt-1">Tổng KH đã giao</span>
          </div>

          {/* Card 2: Unviewed */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between min-h-[90px]">
            <span
              className={`text-3xl font-extrabold tracking-tight ${
                data.unviewedCount > 0 ? 'text-amber-500' : 'text-slate-800'
              }`}
            >
              {data.unviewedCount}
            </span>
            <span className="text-xs text-slate-500 font-semibold mt-1">Chưa được NV xem</span>
          </div>

          {/* Card 3: Active Staff Count */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between min-h-[90px]">
            <span className="text-3xl font-extrabold text-slate-800 tracking-tight">
              {data.activeStaffCount}
            </span>
            <span className="text-xs text-slate-500 font-semibold mt-1">Nhân viên có việc</span>
          </div>
        </div>

        {/* Staff Grouped Tables */}
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 font-medium">
            Đang tải dữ liệu giao việc...
          </div>
        ) : (
          <div className="space-y-5">
            {data.groups.map((group) => (
              <div
                key={group.staffId}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs"
              >
                {/* Staff Group Header Bar */}
                <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50/80 border-b border-slate-200">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-7 h-7 rounded-full ${
                        group.color || 'bg-primary-500'
                      } flex items-center justify-center text-white text-xs font-extrabold shadow-2xs`}
                    >
                      {group.avatar || group.staffName.charAt(0)}
                    </div>
                    <span className="font-bold text-sm text-slate-800">{group.staffName}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[11px] font-bold border border-emerald-100 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      <span>{group.viewedCount} đã xem</span>
                    </span>
                  </div>

                  <span className="text-xs font-semibold text-slate-400">
                    {group.totalCount} khách
                  </span>
                </div>

                {/* Staff Task Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[700px]">
                    <thead>
                      <tr className="bg-white border-b border-slate-100 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                        <th className="py-3 px-5">KHÁCH HÀNG</th>
                        <th className="py-3 px-5">TÀI KHOẢN</th>
                        <th className="py-3 px-5">GIAO LÚC</th>
                        <th className="py-3 px-5">TRẠNG THÁI</th>
                        <th className="py-3 px-5 text-right pr-6">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {group.tasks.map((task) => (
                        <tr key={task.id} className="hover:bg-slate-50/70 transition-colors">
                          {/* Customer Name */}
                          <td className="py-3.5 px-5 font-bold text-slate-800">
                            {task.customerName}
                          </td>

                          {/* Account */}
                          <td className="py-3.5 px-5 font-semibold text-slate-600">
                            {task.accountName}
                          </td>

                          {/* Assigned At */}
                          <td className="py-3.5 px-5 text-slate-500 font-mono text-[11px]">
                            {task.assignedAt}
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-5">
                            {task.status === 'viewed' ? (
                              <div className="flex items-center gap-1.5 text-emerald-600 font-bold text-xs">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                <span>Đã xem · {task.viewedAt}</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 text-amber-600 font-bold text-xs">
                                <Bell className="w-4 h-4 text-amber-500 shrink-0 animate-bounce" />
                                <span>Chưa được NV xem</span>
                              </div>
                            )}
                          </td>

                          {/* Action Button */}
                          <td className="py-3.5 px-5 text-right pr-6">
                            <button
                              onClick={() => (window.location.href = '/dashboard/inbox')}
                              className="px-3.5 py-1.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-2xs inline-flex items-center gap-1.5"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>Mở</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\watermark\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { WatermarkService, WatermarkItem, IndustryWatermarkTemplate } from '@/services/watermark.service';
import {
  Droplets, Plus, LayoutGrid, Eye, Edit3, Power, Trash2, X, Check,
  Sliders, Image as ImageIcon, Sparkles, Zap, Info, Layers, CheckCircle2,
  Download, RefreshCw,
} from 'lucide-react';

const accountsList = [
  { id: 'acc-1', name: 'Nguyen Thi Ha', avatar: 'N', color: 'bg-emerald-500' },
  { id: 'acc-2', name: 'Trang của Thiện', avatar: 'T', color: 'bg-blue-500' },
  { id: 'acc-3', name: 'Chí Thiện 🔥', avatar: 'C', color: 'bg-amber-500' },
];

export default function WatermarkPage() {
  const [watermarks, setWatermarks] = useState<WatermarkItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Live Test states
  const [testImageSrc, setTestImageSrc] = useState<string | null>(null);
  const [selectedTestWmId, setSelectedTestWmId] = useState<string>('wm-1');
  const [testedImageWithWm, setTestedImageWithWm] = useState<boolean>(false);

  // Modal States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingWm, setEditingWm] = useState<WatermarkItem | null>(null);

  // Form States — Create / Edit Watermark
  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState<'text' | 'logo'>('text');
  const [formPosition, setFormPosition] = useState<WatermarkItem['position']>('bottom-right');
  const [formText, setFormText] = useState('SHOP CỦA BẠN · 0900.000.000');
  const [formColor, setFormColor] = useState('#ffffff');
  const [formOpacity, setFormOpacity] = useState<number>(70);
  const [formSize, setFormSize] = useState<number>(25);
  const [formMargin, setFormMargin] = useState<number>(24);
  const [formDefaultAccounts, setFormDefaultAccounts] = useState<string[]>([]);

  const industryTemplates = WatermarkService.getIndustryTemplates();

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await WatermarkService.getWatermarks();
        setWatermarks(data);
        if (data.length > 0) setSelectedTestWmId(data[0].id);
      } catch (err) {
        console.error('Failed to load watermarks', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingWm(null);
    setFormName('');
    setFormType('text');
    setFormPosition('bottom-right');
    setFormText('SHOP CỦA BẠN · 0900.000.000');
    setFormColor('#ffffff');
    setFormOpacity(70);
    setFormSize(25);
    setFormMargin(24);
    setFormDefaultAccounts([]);
    setIsCreateModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (wm: WatermarkItem) => {
    setEditingWm(wm);
    setFormName(wm.name);
    setFormType(wm.type);
    setFormPosition(wm.position);
    setFormText(wm.text || '');
    setFormColor(wm.color || '#ffffff');
    setFormOpacity(wm.opacity);
    setFormSize(wm.size);
    setFormMargin(wm.margin || 24);
    setFormDefaultAccounts(wm.defaultAccounts || []);
    setIsCreateModalOpen(true);
  };

  // Save Watermark
  const handleSaveWatermark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    const posLabelMap: Record<WatermarkItem['position'], string> = {
      'bottom-right': 'Góc phải dưới',
      'bottom-left': 'Góc trái dưới',
      'top-right': 'Góc phải trên',
      'top-left': 'Góc trái trên',
      center: 'Giữa ảnh',
      repeat: 'Lặp toàn ảnh',
    };

    if (editingWm) {
      setWatermarks(
        watermarks.map((w) =>
          w.id === editingWm.id
            ? {
                ...w,
                name: formName,
                type: formType,
                position: formPosition,
                positionLabel: posLabelMap[formPosition],
                text: formText,
                color: formColor,
                opacity: formOpacity,
                size: formSize,
                margin: formMargin,
                defaultAccounts: formDefaultAccounts,
              }
            : w,
        ),
      );
    } else {
      const newWm: WatermarkItem = {
        id: 'wm-' + Date.now(),
        name: formName,
        type: formType,
        position: formPosition,
        positionLabel: posLabelMap[formPosition],
        text: formText,
        color: formColor,
        opacity: formOpacity,
        size: formSize,
        margin: formMargin,
        isActive: true,
        defaultAccounts: formDefaultAccounts,
      };
      setWatermarks([...watermarks, newWm]);
    }

    setIsCreateModalOpen(false);
  };

  // Toggle Power Status
  const toggleWmStatus = (id: string) => {
    setWatermarks(
      watermarks.map((w) => (w.id === id ? { ...w, isActive: !w.isActive } : w)),
    );
  };

  // Delete Watermark
  const handleDeleteWm = (id: string) => {
    if (confirm('Bạn có chắc chắn muốn xoá watermark này?')) {
      setWatermarks(watermarks.filter((w) => w.id !== id));
    }
  };

  // Add template from Industry modal
  const handleAddTemplate = (tpl: IndustryWatermarkTemplate) => {
    const newWm: WatermarkItem = {
      id: 'wm-tpl-' + Date.now(),
      name: tpl.name,
      type: 'text',
      position: tpl.position,
      positionLabel: tpl.positionLabel,
      text: tpl.text,
      color: '#ffffff',
      opacity: tpl.opacity,
      size: tpl.size,
      margin: 24,
      isActive: true,
    };
    setWatermarks([...watermarks, newWm]);
    alert(`Đã thêm mẫu "${tpl.name}" vào kho của bạn!`);
  };

  // Download watermarked image
  const handleDownloadWatermarkedImage = () => {
    if (!testImageSrc) return;
    const targetWm = watermarks.find((w) => w.id === selectedTestWmId) || watermarks[0];
    if (!targetWm) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Draw image
      ctx.drawImage(img, 0, 0);

      // Draw watermark
      ctx.save();
      ctx.globalAlpha = targetWm.opacity / 100;
      ctx.fillStyle = targetWm.color || '#ffffff';

      const fontSize = Math.max(20, (img.width * targetWm.size) / 250);
      ctx.font = `bold ${fontSize}px sans-serif`;

      const text = targetWm.text || 'WATERMARK';
      const textMetrics = ctx.measureText(text);
      const textWidth = textMetrics.width;
      const margin = (img.width * (targetWm.margin || 24)) / 400;

      if (targetWm.position === 'repeat') {
        ctx.rotate((-12 * Math.PI) / 180);
        for (let x = -img.width; x < img.width * 2; x += textWidth + 80) {
          for (let y = -img.height; y < img.height * 2; y += fontSize + 60) {
            ctx.fillText(text, x, y);
          }
        }
      } else if (targetWm.position === 'top-left') {
        ctx.fillText(text, margin, margin + fontSize);
      } else if (targetWm.position === 'top-right') {
        ctx.fillText(text, img.width - textWidth - margin, margin + fontSize);
      } else if (targetWm.position === 'bottom-left') {
        ctx.fillText(text, margin, img.height - margin);
      } else if (targetWm.position === 'bottom-right') {
        ctx.fillText(text, img.width - textWidth - margin, img.height - margin);
      } else if (targetWm.position === 'center') {
        ctx.fillText(text, (img.width - textWidth) / 2, (img.height + fontSize / 2) / 2);
      }

      ctx.restore();

      const link = document.createElement('a');
      link.download = `watermarked-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = testImageSrc;
  };

  const handleResetTestImage = () => {
    setTestImageSrc(null);
    setTestedImageWithWm(false);
  };

  // Helper to render live canvas style for preview cards
  const renderPreviewWatermark = (
    position: WatermarkItem['position'],
    text: string,
    opacity: number,
    color: string = '#ffffff',
    size: number = 30,
  ) => {
    if (position === 'repeat') {
      return (
        <div
          className="absolute inset-0 flex flex-wrap items-center justify-center p-2 gap-4 select-none pointer-events-none overflow-hidden"
          style={{ opacity: opacity / 100 }}
        >
          {Array.from({ length: 20 }).map((_, i) => (
            <span
              key={i}
              className="font-bold text-xs uppercase tracking-wider font-mono transform -rotate-12"
              style={{ color }}
            >
              {text || '@ SHOP'}
            </span>
          ))}
        </div>
      );
    }

    const posClasses: Record<WatermarkItem['position'], string> = {
      'bottom-right': 'bottom-4 right-4 text-right',
      'bottom-left': 'bottom-4 left-4 text-left',
      'top-right': 'top-4 right-4 text-right',
      'top-left': 'top-4 left-4 text-left',
      center: 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center',
      repeat: '',
    };

    return (
      <div
        className={`absolute ${posClasses[position]} select-none pointer-events-none`}
        style={{ opacity: opacity / 100 }}
      >
        <span
          className="font-extrabold font-mono tracking-wider block drop-shadow-md"
          style={{ color, fontSize: `${Math.max(14, Math.min(42, size / 1.5))}px` }}
        >
          {text || 'WATERMARK'}
        </span>
      </div>
    );
  };

  return (
    <>
      <Topbar title="Watermark (đóng dấu ảnh)" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-slate-50/50">
        {/* Notice Subtext Header */}
        <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-4 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-500 text-white flex items-center justify-center font-bold shadow-xs">
              <Droplets className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-sm text-slate-800 flex items-center gap-2">
                Watermark (đóng dấu ảnh)
              </span>
              <p className="text-xs text-slate-500 mt-0.5 max-w-[760px] leading-relaxed">
                Tạo kho watermark sẵn (logo PNG hoặc chữ). Khi <strong className="text-slate-700">Đăng Facebook</strong>, chọn 1 watermark ➔ tự gắn vào ảnh; không chọn thì đăng ảnh gốc.
              </p>
            </div>
          </div>
        </div>

        {/* Top Control Bar */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenCreate}
              className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Thêm watermark
            </button>

            <button
              onClick={() => setIsTemplateModalOpen(true)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer shadow-2xs flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-amber-500" /> Mẫu theo ngành
            </button>
          </div>

          {/* Account Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600">📍 Lọc theo TK:</span>
            <select className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none cursor-pointer">
              <option value="all">— Tất cả watermark —</option>
              {accountsList.map((acc) => (
                <option key={acc.id} value={acc.name}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Testing Box ("Áp thử watermark lên ảnh của bạn") */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
          <h4 className="font-bold text-xs text-slate-800 flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-500" /> Áp thử watermark lên ảnh của bạn
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            {/* File Upload */}
            <div className="md:col-span-5 space-y-1">
              <label className="text-[11px] font-bold text-slate-500 block">
                Chọn ảnh (tối đa 12MB)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                      setTestImageSrc(event.target?.result as string);
                      setTestedImageWithWm(false);
                    };
                    reader.readAsDataURL(e.target.files[0]);
                  }
                }}
                className="w-full p-2 border border-slate-200 rounded-xl bg-slate-50 text-xs font-medium"
              />
            </div>

            {/* Watermark Selector */}
            <div className="md:col-span-5 space-y-1">
              <label className="text-[11px] font-bold text-slate-500 block">Watermark</label>
              <select
                value={selectedTestWmId}
                onChange={(e) => setSelectedTestWmId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
              >
                {watermarks.map((wm) => (
                  <option key={wm.id} value={wm.id}>
                    {wm.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Apply Test Button */}
            <div className="md:col-span-2 pt-5">
              <button
                onClick={() => setTestedImageWithWm(true)}
                className="w-full py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs flex items-center justify-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5" /> Áp thử
              </button>
            </div>
          </div>

          {/* Test Canvas Preview Box & Download / Reset Action Buttons */}
          {testImageSrc && (
            <div className="pt-3 space-y-4 animate-in fade-in">
              <div className="relative w-full max-w-[800px] min-h-[350px] max-h-[500px] rounded-2xl overflow-hidden border border-slate-300 shadow-xl bg-slate-900 mx-auto flex items-center justify-center">
                <img src={testImageSrc} alt="Test" className="w-full h-full object-contain max-h-[500px]" />
                {testedImageWithWm && (
                  (() => {
                    const targetWm = watermarks.find((w) => w.id === selectedTestWmId) || watermarks[0];
                    return targetWm
                      ? renderPreviewWatermark(
                          targetWm.position,
                          targetWm.text || '',
                          targetWm.opacity,
                          targetWm.color,
                          targetWm.size,
                        )
                      : null;
                  })()
                )}
              </div>

              {/* Action Buttons: Tải ảnh đã đóng dấu & Đổi ảnh / Huỷ (Matching user screenshot!) */}
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  onClick={handleDownloadWatermarkedImage}
                  className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow-md shadow-emerald-500/20 transition cursor-pointer flex items-center gap-2"
                >
                  <Download className="w-4 h-4" /> Tải ảnh đã đóng dấu
                </button>

                <button
                  onClick={handleResetTestImage}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition cursor-pointer flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4 text-slate-500" /> Đổi ảnh / Huỷ
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Watermark Gallery Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {watermarks.map((wm) => (
            <div
              key={wm.id}
              className={`bg-white rounded-2xl border overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between ${
                wm.isActive ? 'border-slate-200' : 'border-slate-200 opacity-60'
              }`}
            >
              {/* Preview Dark Canvas Box */}
              <div className="relative aspect-4/3 bg-slate-800 p-3 flex flex-col justify-between overflow-hidden">
                {renderPreviewWatermark(wm.position, wm.text || '', wm.opacity, wm.color, wm.size)}
              </div>

              {/* Card Details */}
              <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-xs text-slate-800 truncate">{wm.name}</h4>
                  <div className="text-[11px] text-slate-500 space-y-0.5 mt-1 font-medium">
                    <div>
                      Chữ <span className="mx-1">|</span> Vị trí: <strong>{wm.positionLabel}</strong>
                    </div>
                    <div>
                      Mờ <strong>{wm.opacity}%</strong> <span className="mx-1">|</span> Cỡ{' '}
                      <strong>{wm.size}%</strong>
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="grid grid-cols-3 gap-1 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => handleOpenEdit(wm)}
                    className="py-1 px-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                  >
                    <Edit3 className="w-3 h-3" /> Sửa
                  </button>
                  <button
                    onClick={() => toggleWmStatus(wm.id)}
                    className={`py-1 px-2 rounded-lg border border-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition ${
                      wm.isActive ? 'text-slate-600 hover:bg-slate-50' : 'bg-slate-100 text-slate-400'
                    }`}
                    title={wm.isActive ? 'Tắt watermark' : 'Bật watermark'}
                  >
                    <Power className="w-3 h-3" /> {wm.isActive ? 'Tắt' : 'Bật'}
                  </button>
                  <button
                    onClick={() => handleDeleteWm(wm.id)}
                    className="py-1 px-2 rounded-lg bg-red-600 text-white hover:bg-red-700 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ================= MODAL 1: THÊM WATERMARK (IMAGE 2) ================= */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[840px] w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2 text-primary-600">
                <Droplets className="w-5 h-5" />
                <h3 className="text-base font-bold text-slate-800">
                  {editingWm ? 'Sửa watermark' : 'Thêm watermark'}
                </h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form Body Grid */}
            <form onSubmit={handleSaveWatermark} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Form Inputs (7 cols) */}
                <div className="lg:col-span-7 space-y-4">
                  {/* Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Tên watermark</label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="vd: Logo shop góc phải"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-primary-500"
                    />
                  </div>

                  {/* Type & Position Grid */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">Loại watermark</label>
                      <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setFormType('text')}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                            formType === 'text'
                              ? 'bg-white text-primary-600 shadow-2xs'
                              : 'text-slate-500'
                          }`}
                        >
                          <span>T Chữ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormType('logo')}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                            formType === 'logo'
                              ? 'bg-white text-primary-600 shadow-2xs'
                              : 'text-slate-500'
                          }`}
                        >
                          <ImageIcon className="w-3.5 h-3.5" /> Logo PNG
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">Vị trí</label>
                      <select
                        value={formPosition}
                        onChange={(e) =>
                          setFormPosition(e.target.value as WatermarkItem['position'])
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none cursor-pointer"
                      >
                        <option value="bottom-right">Góc phải dưới</option>
                        <option value="bottom-left">Góc trái dưới</option>
                        <option value="top-right">Góc phải trên</option>
                        <option value="top-left">Góc trái trên</option>
                        <option value="center">Giữa ảnh</option>
                        <option value="repeat">Lặp toàn ảnh</option>
                      </select>
                    </div>
                  </div>

                  {/* Text Content */}
                  {formType === 'text' && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">Nội dung chữ</label>
                      <input
                        type="text"
                        value={formText}
                        onChange={(e) => setFormText(e.target.value)}
                        placeholder="vd: SHOP CỦA BẠN · 0900.000.000"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-primary-500 font-mono"
                      />
                    </div>
                  )}

                  {/* Color Picker */}
                  <div className="flex items-center gap-3">
                    <label className="text-xs font-bold text-slate-700 block">Màu chữ</label>
                    <input
                      type="color"
                      value={formColor}
                      onChange={(e) => setFormColor(e.target.value)}
                      className="w-8 h-8 rounded-full cursor-pointer border border-slate-200 p-0 overflow-hidden"
                    />
                    <span className="text-xs font-mono text-slate-600 uppercase font-bold">
                      {formColor}
                    </span>
                  </div>

                  {/* Range Sliders */}
                  <div className="grid grid-cols-2 gap-4 pt-1">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-700">Độ mờ:</span>
                        <span className="text-primary-600">{formOpacity}%</span>
                      </div>
                      <input
                        type="range"
                        min="5"
                        max="100"
                        value={formOpacity}
                        onChange={(e) => setFormOpacity(Number(e.target.value))}
                        className="w-full accent-primary-500 cursor-pointer"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-700">Kích thước:</span>
                        <span className="text-primary-600">{formSize}% bề rộng ảnh</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="90"
                        value={formSize}
                        onChange={(e) => setFormSize(Number(e.target.value))}
                        className="w-full accent-primary-500 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Margin */}
                  <div className="space-y-1 max-w-[200px]">
                    <label className="text-xs font-bold text-slate-700 block">Lề (px)</label>
                    <input
                      type="number"
                      value={formMargin}
                      onChange={(e) => setFormMargin(Number(e.target.value))}
                      className="w-full px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                    />
                  </div>

                  {/* Default Accounts Checklist */}
                  <div className="space-y-2 p-3.5 rounded-2xl border border-slate-200 bg-slate-50/50">
                    <label className="text-xs font-bold text-slate-700 block">
                      🔗 Đặt làm watermark mặc định cho tài khoản
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {accountsList.map((acc) => {
                        const isChecked = formDefaultAccounts.includes(acc.name);
                        return (
                          <label
                            key={acc.id}
                            className="flex items-center gap-2 p-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                if (isChecked) {
                                  setFormDefaultAccounts(
                                    formDefaultAccounts.filter((a) => a !== acc.name),
                                  );
                                } else {
                                  setFormDefaultAccounts([...formDefaultAccounts, acc.name]);
                                }
                              }}
                              className="w-4 h-4 rounded border-slate-300 text-primary-500"
                            />
                            <div
                              className={`w-5 h-5 rounded-full ${acc.color} flex items-center justify-center text-white text-[10px] font-bold`}
                            >
                              {acc.avatar}
                            </div>
                            <span className="truncate">{acc.name}</span>
                          </label>
                        );
                      })}
                    </div>
                    <span className="text-[11px] text-slate-400 block leading-tight">
                      Mỗi TK chỉ có 1 watermark mặc định — tick ở đây sẽ tự gỡ TK khỏi watermark khác. Bỏ tick = TK đó không dùng watermark mặc định.
                    </span>
                  </div>
                </div>

                {/* Right Interactive Live Preview Box (5 cols) */}
                <div className="lg:col-span-5 space-y-2">
                  <span className="text-xs font-bold text-slate-700 block flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-primary-500" /> Xem trước trực tiếp
                  </span>

                  <div className="relative aspect-4/3 bg-slate-800 rounded-2xl border border-slate-300 shadow-inner overflow-hidden flex flex-col justify-between p-4">
                    {renderPreviewWatermark(formPosition, formText, formOpacity, formColor, formSize)}
                  </div>

                  <span className="text-[11px] text-slate-400 text-center block pt-1 font-medium">
                    Nền chỉ để minh họa. Mọi thay đổi sẽ hiện ngay lên đây.
                  </span>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Lưu watermark</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: MẪU WATERMARK THEO NGÀNH (IMAGE 3) ================= */}
      {isTemplateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[860px] w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2 text-primary-600">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <h3 className="text-base font-bold text-slate-800">
                  Mẫu watermark theo ngành —{' '}
                  <span className="text-slate-500 font-normal text-xs">
                    xem trước, thấy mẫu nào ưng bấm "Thêm"
                  </span>
                </h3>
              </div>
              <button
                onClick={() => setIsTemplateModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Template Cards Grid */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {industryTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    {/* Preview Box */}
                    <div className="relative aspect-4/3 bg-slate-800 p-3 overflow-hidden">
                      {renderPreviewWatermark(tpl.position, tpl.text, tpl.opacity, '#ffffff', tpl.size)}
                    </div>

                    <div className="p-3.5 space-y-3">
                      <div>
                        <h4 className="font-bold text-xs text-slate-800">{tpl.name}</h4>
                        <span className="text-[11px] text-slate-400 font-mono block mt-0.5">
                          Chữ: {tpl.text}
                        </span>
                      </div>

                      <button
                        onClick={() => handleAddTemplate(tpl)}
                        className="w-full py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" /> Thêm vào kho của tôi
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-slate-100 flex justify-end shrink-0">
              <button
                onClick={() => setIsTemplateModalOpen(false)}
                className="px-5 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

`

---

## FILE: frontend\src\app\dashboard\youtube\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { YouTubeService, YouTubeChannel, YouTubeVideo } from '@/services/youtube.service';
import {
  PlayCircle, Upload, Calendar, Settings, Sparkles, Trash2, Plus,
  AlertTriangle, Info, HelpCircle, Check, X, Shield, Lock, ExternalLink, Send,
} from 'lucide-react';

export default function YouTubePage() {
  const [activeTab, setActiveTab] = useState<'upload' | 'queue' | 'settings'>('upload');
  const [channels, setChannels] = useState<YouTubeChannel[]>([]);
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [loading, setLoading] = useState(true);

  // Form States — Tab 1
  const [selectedChannelId, setSelectedChannelId] = useState('none');
  const [aiPrompt, setAiPrompt] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [videoDescription, setVideoDescription] = useState('');
  const [videoTags, setVideoTags] = useState('khoá cửa, két sắt, ...');
  const [privacyStatus, setPrivacyStatus] = useState('public');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [scheduleTime, setScheduleTime] = useState('');
  const [generatingAi, setGeneratingAi] = useState(false);

  // Accordion Guide State — Tab 3
  const [isGuideOpen, setIsGuideOpen] = useState(true);

  // Modal State
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [clientIdInput, setClientIdInput] = useState('281128295747-3fmadLv8pg.apps.googleusercontent.com');
  const [clientSecretInput, setClientSecretInput] = useState('GOCSPX-xxxxxxxxxxxxx');
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const chans = await YouTubeService.getChannels();
        const vids = await YouTubeService.getVideos();
        setChannels(chans);
        setVideos(vids);
      } catch (err) {
        console.error('Failed to load YouTube data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Generate AI Content
  const handleGenerateAi = () => {
    if (!aiPrompt.trim()) return;
    setGeneratingAi(true);
    setTimeout(() => {
      setVideoTitle(`[Review] ${aiPrompt.slice(0, 60)} - Hàng Chính Hãng Premium`);
      setVideoDescription(
        `📌 ${aiPrompt}\n\n📍 Địa chỉ: 123 Nguyễn Trãi, Q1, TP.HCM\n☎ Hotline: 0900 123 456\n🌐 Website: shop-cua-ban.com\n\n#khoacua #ketsat #review`,
      );
      setGeneratingAi(false);
    }, 800);
  };

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnecting(true);
    try {
      await YouTubeService.connectChannel({
        clientId: clientIdInput,
        clientSecret: clientSecretInput,
      });

      const mockChannel: YouTubeChannel = {
        id: 'chan-' + Date.now(),
        name: 'Trang của Thiện - Official Channel',
        channelId: 'UC1251875854666747',
        clientId: clientIdInput,
        clientSecret: '••••••••••••',
        status: 'connected',
      };
      setChannels([mockChannel, ...channels]);
      setIsConnectModalOpen(false);
      alert('Đã kết nối thành công kênh YouTube!');
    } catch (err) {
      console.error(err);
    } finally {
      setConnecting(false);
    }
  };

  return (
    <>
      <Topbar title="Đăng YouTube" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Navigation Sub-Tabs Bar */}
        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3">
          <button
            onClick={() => setActiveTab('upload')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'upload'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Upload className="w-4 h-4" /> Đăng video
          </button>

          <button
            onClick={() => setActiveTab('queue')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'queue'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Calendar className="w-4 h-4" /> Lịch & Video gần đây
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Settings className="w-4 h-4" /> Cấu hình kết nối
          </button>
        </div>

        {/* ================= TAB 1: ĐĂNG VIDEO (IMAGE 1) ================= */}
        {activeTab === 'upload' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
              <h3 className="font-bold text-base text-slate-800">Tải video lên YouTube</h3>

              {/* Yellow Alert Banner */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  Chưa kết nối kênh nào. Vào tab{' '}
                  <strong
                    onClick={() => setActiveTab('settings')}
                    className="underline text-amber-900 cursor-pointer font-bold"
                  >
                    Cấu hình kết nối
                  </strong>{' '}
                  ➔ bấm <strong>Kết nối kênh YouTube</strong>.
                </span>
              </div>

              {/* YouTube Channel Selector */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Kênh YouTube</label>
                <select
                  value={selectedChannelId}
                  onChange={(e) => setSelectedChannelId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-600 outline-none"
                >
                  <option value="none">— Chưa có kênh (cấu hình kết nối trước) —</option>
                  {channels.map((chan) => (
                    <option key={chan.id} value={chan.id}>
                      {chan.name} ({chan.channelId})
                    </option>
                  ))}
                </select>
              </div>

              {/* AI Generator Box */}
              <div className="p-4 rounded-2xl border border-purple-200 bg-purple-50/40 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-purple-700">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  <span>Dùng AI viết nội dung</span>
                  <span className="text-slate-500 font-normal">
                    (nhập gợi ý ➔ AI tự viết Tiêu đề + Mô tả; để trống nếu muốn tự viết)
                  </span>
                </div>

                <textarea
                  rows={2}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Ví dụ: Bàn giao két sắt Việt Tiệp cho khách ở Q7, khóa vân tay điện tử, bảo hành 36 tháng..."
                  className="w-full p-3 rounded-xl border border-purple-200 bg-white text-xs outline-none focus:border-purple-400 font-medium"
                />

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleGenerateAi}
                    disabled={generatingAi}
                    className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition cursor-pointer shadow-xs flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>{generatingAi ? 'Đang viết...' : 'Tạo nội dung bằng AI'}</span>
                  </button>

                  <button
                    onClick={() => {
                      setAiPrompt('');
                      setVideoTitle('');
                      setVideoDescription('');
                    }}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                  >
                    🧹 Xóa nội dung
                  </button>
                </div>
              </div>

              {/* Title & Description Inputs */}
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Tiêu đề <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                    placeholder="Tiêu đề video (tối đa 100 ký tự)"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-primary-500"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-700">
                    <span>Mô tả</span>
                    <span className="text-slate-400 font-normal">({videoDescription.length}/5000 ký tự)</span>
                  </div>
                  <textarea
                    rows={4}
                    maxLength={5000}
                    value={videoDescription}
                    onChange={(e) => setVideoDescription(e.target.value)}
                    placeholder="Mô tả video..."
                    className="w-full p-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-primary-500 font-medium"
                  />
                </div>

                {/* Tags & Privacy Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Tags <span className="font-normal text-slate-500">(cách nhau dấu phẩy, tổng tối đa 500 ký tự)</span>
                    </label>
                    <input
                      type="text"
                      value={videoTags}
                      onChange={(e) => setVideoTags(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Chế độ hiển thị</label>
                    <select
                      value={privacyStatus}
                      onChange={(e) => setPrivacyStatus(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="public">Công khai (Public)</option>
                      <option value="private">Riêng tư (Private)</option>
                      <option value="unlisted">Không công khai (Unlisted)</option>
                    </select>
                  </div>
                </div>

                {/* Video File Upload */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    File video <span className="text-red-500">*</span>{' '}
                    <span className="font-normal text-slate-500">(mp4/mov/m4v/webm, tối đa 200MB)</span>
                  </label>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setVideoFile(e.target.files[0]);
                      }
                    }}
                    className="w-full p-2 border border-slate-200 rounded-xl bg-slate-50 text-xs font-medium"
                  />
                </div>

                {/* Schedule & Submit Red Button */}
                <div className="flex items-center justify-between gap-4 flex-wrap pt-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700">
                      Đặt lịch <span className="text-slate-400 font-normal">(trống = đăng ngay)</span>
                    </span>
                    <input
                      type="text"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      placeholder="mm/dd/yyyy --:-- --"
                      className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none bg-white w-44"
                    />
                  </div>

                  <button
                    onClick={() => alert('Đã gửi video đăng lên YouTube thành công!')}
                    className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-red-600/20 flex items-center gap-2 ml-auto"
                  >
                    <Send className="w-4 h-4" /> Đăng / Đặt lịch
                  </button>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed pt-1 font-medium">
                  ⓘ Nếu ứng dụng Google <strong>chưa được xác minh (verify)</strong>, YouTube sẽ ép mọi video về chế độ <strong>Riêng tư</strong> bất kể lựa chọn ở trên. Mỗi lần upload tốn ~1.600 quota (mặc định 10.000/ngày ≈ 6 video/ngày).
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: LỊCH & VIDEO GẦN ĐÂY (IMAGE 2) ================= */}
        {activeTab === 'queue' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Section 1: Video đã lên lịch (0) */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-3">
              <h4 className="font-bold text-sm text-slate-800">🗓️ Video đã lên lịch (0)</h4>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">ID</th>
                      <th className="py-2.5 px-4">GIỜ ĐĂNG</th>
                      <th className="py-2.5 px-4">TIÊU ĐỀ</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={3} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Chưa có video đặt lịch.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section 2: Video gần đây */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-3">
              <h4 className="font-bold text-sm text-slate-800">Video gần đây</h4>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">ID</th>
                      <th className="py-2.5 px-4">TRẠNG THÁI</th>
                      <th className="py-2.5 px-4">KÊNH</th>
                      <th className="py-2.5 px-4">TIÊU ĐỀ</th>
                      <th className="py-2.5 px-4 text-right pr-6">LÚC</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Chưa có video nào.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: CẤU HÌNH KẾT NỐI (IMAGE 3) ================= */}
        {activeTab === 'settings' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Section 1: 🔴 Kênh YouTube */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <PlayCircle className="w-4 h-4 text-red-600" /> Kênh YouTube
              </h4>

              {/* Blue Count Box */}
              <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-100 text-primary-700 text-xs font-bold flex items-center gap-2">
                <Info className="w-4 h-4 text-primary-500 shrink-0" />
                <span>Số kênh đang dùng: {channels.length}</span>
              </div>

              {/* Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">TÊN KÊNH</th>
                      <th className="py-2.5 px-4">CHANNEL ID</th>
                      <th className="py-2.5 px-4">CLIENT ID</th>
                      <th className="py-2.5 px-4">CLIENT SECRET</th>
                      <th className="py-2.5 px-4">TRẠNG THÁI</th>
                      <th className="py-2.5 px-4 text-right pr-6">THAO TÁC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {channels.length > 0 ? (
                      channels.map((chan) => (
                        <tr key={chan.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-bold text-slate-800">{chan.name}</td>
                          <td className="py-3 px-4 font-mono text-red-600">{chan.channelId}</td>
                          <td className="py-3 px-4 font-mono text-slate-500 truncate max-w-[120px]">
                            {chan.clientId}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-500">{chan.clientSecret}</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px]">
                              ● Đã kết nối
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right pr-6">
                            <button className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold text-[11px]">
                              Ngắt
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-xs text-slate-400 font-medium">
                          Chưa kết nối kênh nào — bấm nút bên dưới để thêm.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Connect Button Green */}
              <div className="space-y-1 pt-1">
                <button
                  onClick={() => setIsConnectModalOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-emerald-600/20 flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" /> + Kết nối kênh YouTube (đăng nhập Google)
                </button>
                <span className="text-[11px] text-slate-400 block font-medium">
                  ⓘ Bấm ➔ nhập Google Client ID & Secret ➔ đăng nhập Google (chủ kênh) ➔ tự hiện trong bảng trên.
                </span>
              </div>
            </div>

            {/* Section 2: ⚙️ Cấu hình kết nối YouTube */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-800">⚙️ Cấu hình kết nối YouTube</h4>

              {/* Yellow Alert Banner */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium leading-relaxed">
                Dùng chung Google Client với Google Business — chỉ khác scope. Redirect URI khai trong Google:{' '}
                <code className="text-pink-600 font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-amber-200">
                  https://vichat.vn/youtube/callback
                </code>
              </div>

              {/* Accordion Guide Box */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/50">
                <button
                  onClick={() => setIsGuideOpen(!isGuideOpen)}
                  className="w-full px-4 py-3 text-left text-xs font-bold text-slate-700 flex items-center gap-2 hover:bg-slate-100/70 transition cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4 text-blue-600" />
                  <span>? HDSD: bật YouTube API + lấy Client ID/Secret (giao diện Google 2025 mới)</span>
                </button>

                {isGuideOpen && (
                  <div className="p-4 border-t border-slate-200 text-xs text-slate-600 space-y-4 leading-relaxed bg-white font-medium">
                    <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-800 text-[11px]">
                      ⚠️ <strong>Lưu ý:</strong> Google đã gộp "OAuth consent screen" cũ thành <strong>Google Auth Platform</strong> — các mục nằm ở menu trái: <strong>Branding · Audience · Data access · Clients</strong>.
                    </div>

                    <div className="space-y-1">
                      <h5 className="font-bold text-slate-800">Bước 1 — Project & bật API</h5>
                      <p>1. Mở Google Cloud Console ➔ chọn Project (dùng chung với Google Business được).</p>
                      <p>2. APIs & Services ➔ Library ➔ tìm & Enable: <strong>YouTube Data API v3</strong>.</p>
                    </div>

                    <div className="space-y-1">
                      <h5 className="font-bold text-slate-800">Bước 2 — Màn hình xin quyền (Google Auth Platform)</h5>
                      <p>1. <strong>Branding</strong>: điền App name + email hỗ trợ + email liên hệ ➔ Save.</p>
                      <p>2. <strong>Audience</strong>: User type External; mục Test users ➔ + Add users ➔ nhập email Google sở hữu kênh YouTube.</p>
                      <p>
                        3. <strong>Data access</strong> ➔ Add or remove scopes ➔ ô "Manually add scopes" dán{' '}
                        <code className="text-pink-600 font-mono">https://www.googleapis.com/auth/youtube.upload</code> (và{' '}
                        <code className="text-pink-600 font-mono">https://www.googleapis.com/auth/youtube.readonly</code>) ➔ Add to table ➔ Update ➔ Save.
                      </p>
                    </div>

                    <div className="space-y-1">
                      <h5 className="font-bold text-slate-800">Bước 3 — OAuth Client ID</h5>
                      <p>
                        1. <strong>Clients</strong> ➔ Create client ➔ Application type Web application ➔ Authorized redirect URIs ➔ Add URI:{' '}
                        <code className="text-primary-600 font-mono">https://vichat.vn/youtube/callback</code> (nếu dùng chung project với Google Business thì khai CẢ 2 redirect URI: <code className="text-slate-700 font-mono">/GoogleBusiness/Callback</code> và <code className="text-slate-700 font-mono">/Youtube/Callback</code>)
                      </p>
                      <p>2. Create ➔ copy Client ID + Secret ➔ dán ở dưới ➔ Lưu ➔ rồi bấm Kết nối kênh YouTube.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= MODAL: KẾT NỐI KÊNH YOUTUBE ================= */}
      {isConnectModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[560px] w-full p-6 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <PlayCircle className="w-5 h-5 text-red-600" /> Kết nối kênh YouTube
              </h3>
              <button
                onClick={() => setIsConnectModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConnectSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Google Client ID *</label>
                <input
                  type="text"
                  required
                  value={clientIdInput}
                  onChange={(e) => setClientIdInput(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-xs outline-none focus:border-primary-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Google Client Secret *</label>
                <input
                  type="text"
                  required
                  value={clientSecretInput}
                  onChange={(e) => setClientSecretInput(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-xs outline-none focus:border-primary-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 leading-snug">
                Sau khi bấm <strong>Xác nhận kết nối</strong>, hệ thống sẽ mở cửa sổ ủy quyền OAuth2 Google YouTube API để chọn kênh của bạn.
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsConnectModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={connecting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition cursor-pointer shadow-md shadow-emerald-600/20 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Xác nhận kết nối</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

`

---

## FILE: frontend\src\app\forgot-password\page.tsx

`typescript
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthLeftBanner from '@/components/auth/AuthLeftBanner';
import { AuthService } from '@/services/auth.service';
import { Mail, Lock, Eye, EyeOff, ArrowRight, ArrowLeft, ShieldCheck, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1); // 1: Send OTP, 2: Enter OTP & New Password
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Bước 1: Yêu cầu gửi OTP khôi phục
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const res = await AuthService.sendForgotPasswordOtp(email);
      setSuccessMsg(res.message || 'Mã OTP đã được gửi đến email của bạn.');
      toast.success('Đã gửi mã OTP khôi phục mật khẩu!');
      setStep(2);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể gửi mã OTP. Vui lòng kiểm tra lại email.');
      toast.error(err?.message || 'Không thể gửi mã OTP');
    } finally {
      setLoading(false);
    }
  };

  // Bước 2: Nhập OTP & Mật khẩu mới
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (newPassword !== confirmPassword) {
      setErrorMsg('Mật khẩu nhập lại không khớp. Vui lòng kiểm tra lại.');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }

    setLoading(true);
    try {
      const res = await AuthService.resetPassword(email, otp, newPassword);
      toast.success(res.message || 'Đặt lại mật khẩu thành công!');
      setTimeout(() => {
        router.push('/login');
      }, 1500);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Đặt lại mật khẩu thất bại. Vui lòng kiểm tra mã OTP.');
      toast.error(err?.message || 'Đặt lại mật khẩu thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-slate-50 text-slate-900 font-sans antialiased">
      {/* Left Half Showcase Banner */}
      <AuthLeftBanner />

      {/* Right Half Form Area */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-16 bg-white">
        <div className="max-w-[420px] w-full space-y-7">
          {/* Header */}
          <div className="space-y-2 text-center sm:text-left">
            <Link
              href="/login"
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800 transition mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Quay lại Đăng nhập
            </Link>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Quên mật khẩu?
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              {step === 1
                ? 'Nhập email của bạn để nhận mã OTP khôi phục mật khẩu'
                : `Vui lòng nhập mã OTP đã được gửi đến email ${email}`}
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
              {successMsg}
            </div>
          )}

          {/* Form Step 1: Nhập Email */}
          {step === 1 ? (
            <form onSubmit={handleRequestOtp} className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Email đăng ký tài khoản *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nhap@email.com"
                    className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !email}
                className="w-full py-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-xs uppercase tracking-wider transition cursor-pointer shadow-lg shadow-violet-600/25 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{loading ? 'Đang gửi OTP...' : 'GỬI MÃ OTP KHÔI PHỤC'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            /* Form Step 2: Nhập OTP & Mật khẩu mới */
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Mã OTP (6 chữ số) *
                </label>
                <div className="relative">
                  <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="123456"
                    className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold tracking-widest text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Mật khẩu mới *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full pl-11 pr-11 py-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Xác nhận mật khẩu mới *
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                    className="w-full pl-11 pr-11 py-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !otp || !newPassword || !confirmPassword}
                className="w-full py-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-xs uppercase tracking-wider transition cursor-pointer shadow-lg shadow-violet-600/25 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{loading ? 'Đang cập nhật...' : 'XÁC NHẬN ĐỔI MẬT KHẨU'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-semibold text-slate-500 hover:text-violet-600 hover:underline cursor-pointer"
                >
                  Gửi lại mã OTP khác
                </button>
              </div>
            </form>
          )}

          {/* Footer Link */}
          <div className="text-center pt-2 border-t border-slate-100">
            <span className="text-xs text-slate-500 font-medium">
              Đã nhớ mật khẩu?{' '}
            </span>
            <Link
              href="/login"
              className="text-xs font-extrabold text-violet-600 hover:underline cursor-pointer"
            >
              Đăng nhập ngay
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

`

---

## FILE: frontend\src\app\login\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthLeftBanner from '@/components/auth/AuthLeftBanner';
import { AuthService } from '@/services/auth.service';
import { Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (AuthService.isAuthenticated()) {
      router.replace('/dashboard');
    }
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      await AuthService.login(email, password);
      router.push('/dashboard');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Đăng nhập thất bại. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-slate-50 text-slate-900 font-sans antialiased">
      {/* Left Half Showcase Banner */}
      <AuthLeftBanner />

      {/* Right Half Form Area */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-16 bg-white">
        <div className="max-w-[420px] w-full space-y-7">
          {/* Form Header */}
          <div className="space-y-2 text-center sm:text-left">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Đăng nhập
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Vui lòng nhập email và mật khẩu của bạn để tiếp tục
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold">
              {errorMsg}
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Email đăng nhập *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nhap@email.com"
                  className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Mật khẩu *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="w-full pl-11 pr-11 py-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex justify-end pt-0.5">
                <Link
                  href="/forgot-password"
                  tabIndex={-1}
                  className="text-xs font-bold text-violet-600 hover:underline cursor-pointer"
                >
                  Quên mật khẩu?
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-xs uppercase tracking-wider transition cursor-pointer shadow-lg shadow-violet-600/25 flex items-center justify-center gap-2"
            >
              <span>{loading ? 'Đang xử lý...' : 'ĐĂNG NHẬP HỆ THỐNG'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Footer Link to Register */}
          <div className="text-center pt-2">
            <span className="text-xs text-slate-500 font-medium">
              Chưa có tài khoản doanh nghiệp?{' '}
            </span>
            <Link
              href="/register"
              className="text-xs font-extrabold text-violet-600 hover:underline cursor-pointer no-underline"
            >
              Đăng ký dùng thử
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

`

---

## FILE: frontend\src\app\policy\page.tsx

`typescript
'use client';

import React from 'react';
import Link from 'next/link';
import ThemeToggle from '@/components/theme/ThemeToggle';
import {
  ShieldCheck,
  Lock,
  Eye,
  Database,
  UserCheck,
  Mail,
  ArrowLeft,
  CheckCircle2,
  FileText,
  AlertCircle,
} from 'lucide-react';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased selection:bg-violet-600 selection:text-white transition-colors duration-200">
      {/* ================= HEADER NAVBAR ================= */}
      <header className="sticky top-4 z-50 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xs px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 no-underline group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-violet-500/20 group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-lg font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-none">
                ViChat
              </span>
              <span className="block text-[9px] font-bold text-violet-600 dark:text-violet-400 tracking-widest uppercase">
                Privacy Policy
              </span>
            </div>
          </Link>

          {/* Right Controls */}
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/"
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold transition flex items-center gap-1.5 no-underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Trở về trang chủ
            </Link>
          </div>
        </div>
      </header>

      {/* ================= MAIN CONTENT ================= */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-8">
        {/* Title Banner */}
        <div className="bg-gradient-to-br from-violet-600 to-indigo-700 rounded-3xl p-8 text-white shadow-xl space-y-3 relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-white font-bold text-xs backdrop-blur-md">
            <FileText className="w-3.5 h-3.5" /> Điều khoản & Bảo mật dữ liệu
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Chính Sách Quyền Riêng Tư (Privacy Policy)
          </h1>
          <p className="text-violet-100 text-xs sm:text-sm max-w-2xl leading-relaxed">
            Cập nhật mới nhất: Ngày 04 tháng 08 năm 2026. Cam kết bảo mật thông tin cá nhân và tuân thủ các quy định bảo vệ dữ liệu người dùng của Meta (Facebook), Zalo & Telegram Platform.
          </p>
        </div>

        {/* Content Card Body */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-sm space-y-8 leading-relaxed text-slate-700 dark:text-slate-300 text-sm font-medium">
          
          {/* Section 1 */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              <Eye className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              <h2>1. Giới thiệu chung</h2>
            </div>
            <p>
              Chào mừng bạn đến với nền tảng <strong>ViChat</strong> (truy cập tại <code className="text-violet-600 font-mono">https://vichat.vn</code>). ViChat là giải pháp phần mềm quản lý bán hàng đa kênh (SaaS) hỗ trợ kết nối các tài khoản Fanpage Facebook, Zalo OA/Cá nhân, Telegram và tích hợp trí tuệ nhân tạo (AI) giúp tối ưu quy trình phản hồi khách hàng.
            </p>
            <p>
              Chúng tôi coi trọng việc bảo vệ thông tin cá nhân và quyền riêng tư của bạn. Chính sách này mô tả chi tiết cách thức ViChat thu thập, sử dụng, lưu trữ và bảo vệ dữ liệu khi bạn truy cập hoặc kết nối ứng dụng với các kênh truyền thông xã hội.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              <Database className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              <h2>2. Các thông tin chúng tôi thu thập</h2>
            </div>
            <p>Khi bạn đăng ký tài khoản ViChat hoặc kết nối các Kênh bán hàng, chúng tôi có thể thu thập các loại dữ liệu sau:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600 dark:text-slate-400">
              <li><strong>Thông tin tài khoản người dùng:</strong> Họ tên, địa chỉ email, số điện thoại, ảnh đại diện khi bạn đăng ký sử dụng nền tảng.</li>
              <li><strong>Thông tin Kênh kết nối:</strong> Tên Fanpage, ID Trang Facebook (Page ID), Zalo UID, Telegram Bot Username và danh sách người dùng quản trị.</li>
              <li><strong>Dữ liệu cuộc trò chuyện & Tin nhắn:</strong> Nội dung tin nhắn, hình ảnh, tập tin được khách hàng gửi đến các Fanpage / Kênh Zalo / Telegram đã kết nối. Dữ liệu này chỉ được sử dụng để hiển thị trong Hộp thư tập trung (Inbox) và làm dữ liệu đầu vào cho AI tự động trả lời (khi bạn bật tính năng này).</li>
              <li><strong>Mã xác thực (Access Token):</strong> Chuỗi mã thông báo truy cập dài hạn (Page Access Token, Zalo Session Key, Telegram Token) do Facebook / Zalo cấp quyền cho ViChat.</li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              <UserCheck className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              <h2>3. Mục đích sử dụng thông tin</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-4 pt-1">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Hộp thư tập trung đa kênh
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Đồng bộ và hiển thị toàn bộ tin nhắn từ Facebook, Zalo, Telegram về một giao diện duy nhất giúp shop phản hồi nhanh chóng.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Trợ lý AI tự động phản hồi
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Phân tích nội dung thắc mắc của khách hàng để AI đưa ra câu trả lời chuẩn xác theo kịch bản do bạn thiết lập.
                </p>
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-900 text-violet-900 dark:text-violet-300 text-xs font-semibold leading-relaxed">
              🔒 <strong>Cam kết quan trọng:</strong> ViChat KHÔNG BAO GIỜ bán, chia sẻ hay tiết lộ thông tin cá nhân và dữ liệu tin nhắn của khách hàng cho bất kỳ bên thứ ba nào vì mục đích quảng cáo hoặc thương mại.
            </div>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              <Lock className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              <h2>4. Bảo mật dữ liệu & Lưu trữ Access Token</h2>
            </div>
            <p>
              Chúng tôi áp dụng các biện pháp kỹ thuật và an ninh mạng nghiêm ngặt nhất để bảo vệ dữ liệu của bạn:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600 dark:text-slate-400">
              <li>Mã hóa các mã thông báo truy cập (Access Token) bằng thuật toán mã hóa tiên tiến trước khi lưu vào Cơ sở dữ liệu.</li>
              <li>Sử dụng giao thức mã hóa đường truyền <strong>HTTPS (SSL/TLS)</strong> cho toàn bộ các kết nối API giữa Trình duyệt, Server ViChat và Nền tảng Meta/Zalo.</li>
              <li>Hệ thống máy chủ được bảo vệ bởi tường lửa đa lớp, hạn chế quyền truy cập nghiêm ngặt.</li>
            </ul>
          </section>

          {/* Section 5 - Data Deletion */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              <AlertCircle className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              <h2>5. Quyền của người dùng & Hướng dẫn Xóa dữ liệu (Data Deletion)</h2>
            </div>
            <p>Bạn luôn có toàn quyền kiểm soát dữ liệu cá nhân của mình trên ViChat:</p>
            <div className="space-y-2.5">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-1">
                <h3 className="font-bold text-xs text-slate-800 dark:text-slate-200">A. Hủy liên kết Kênh chat:</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Bạn có thể hủy kết nối bất kỳ Fanpage Facebook hoặc Zalo nào tại trang <strong>Cấu hình Kênh</strong>. Khi hủy kết nối, ViChat ngay lập tức ngừng nhận dữ liệu và vô hiệu hóa Access Token tương ứng.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-1">
                <h3 className="font-bold text-xs text-slate-800 dark:text-slate-200">B. Yêu cầu xóa dữ liệu hoàn toàn (User Data Deletion Callback):</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Nếu bạn muốn xóa toàn bộ tài khoản và các dữ liệu liên quan khỏi hệ thống ViChat, vui lòng gửi yêu cầu qua email: <a href="mailto:privacy@vichat.vn" className="text-violet-600 dark:text-violet-400 font-bold underline">privacy@vichat.vn</a> hoặc xóa ứng dụng ViChat khỏi mục <em>Cài đặt ➔ Tiện ích bổ sung & Ứng dụng</em> trên tài khoản Facebook cá nhân của bạn. Đội ngũ hỗ trợ sẽ thực hiện xóa toàn bộ dữ liệu trong vòng 24–48 giờ làm việc.
                </p>
              </div>
            </div>
          </section>

          {/* Section 6 - Meta Compliance */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              <ShieldCheck className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              <h2>6. Cam kết tuân thủ chính sách Meta (Facebook) & Zalo Platform</h2>
            </div>
            <p>
              ViChat tuân thủ đầy đủ các Điều khoản nhà phát triển và Chính sách bảo vệ dữ liệu người dùng của <strong>Meta Platforms Inc. (Facebook Developer Policies)</strong> và <strong>Zalo Open Platform</strong>. Chúng tôi chỉ yêu cầu các quyền truy cập tối thiểu cần thiết (<code className="text-pink-600 font-mono">pages_messaging</code>, <code className="text-pink-600 font-mono">pages_show_list</code>) để vận hành tính năng nhắn tin cho Fanpage của bạn.
            </p>
          </section>

          {/* Section 7 - Contact */}
          <section className="space-y-3 pt-2">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              <Mail className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              <h2>7. Thông tin liên hệ</h2>
            </div>
            <p>Nếu bạn có bất kỳ câu hỏi hoặc thắc mắc nào liên quan đến Chính sách quyền riêng tư này, vui lòng liên hệ với chúng tôi qua:</p>
            <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80 space-y-1.5 font-sans text-xs">
              <p>📍 <strong>Nền tảng ViChat SaaS:</strong> Công ty Cổ phần Công nghệ ViChat Việt Nam</p>
              <p>📧 <strong>Email hỗ trợ bảo mật:</strong> <a href="mailto:privacy@vichat.vn" className="text-violet-600 dark:text-violet-400 font-bold underline">privacy@vichat.vn</a> / <a href="mailto:support@vichat.vn" className="text-violet-600 dark:text-violet-400 font-bold underline">support@vichat.vn</a></p>
              <p>🌐 <strong>Website chính thức:</strong> <a href="https://vichat.vn" className="text-violet-600 dark:text-violet-400 font-bold underline">https://vichat.vn</a></p>
            </div>
          </section>
        </div>

        {/* Footer info */}
        <div className="text-center text-xs text-slate-500 dark:text-slate-400 font-medium">
          © 2026 ViChat SaaS Platform. All rights reserved. Tuân thủ chính sách bảo mật dữ liệu toàn cầu.
        </div>
      </main>
    </div>
  );
}

`

---

## FILE: frontend\src\app\register\page.tsx

`typescript
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthLeftBanner from '@/components/auth/AuthLeftBanner';
import { AuthService } from '@/services/auth.service';
import {
  Building2, User, Phone, Mail, Lock, Eye, EyeOff, ArrowRight, ArrowLeft, KeyRound,
} from 'lucide-react';

type Step = 'form' | 'otp';

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('form');
  const [companyName, setCompanyName] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [devOtp, setDevOtp] = useState('');

  useEffect(() => {
    if (AuthService.isAuthenticated()) {
      router.replace('/dashboard');
    }
  }, [router]);

  // Step 1: send OTP to the provided email
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setDevOtp('');
    setLoading(true);

    try {
      const res = await AuthService.sendRegisterOtp({
        email,
        password,
        fullName,
        companyName,
        phone,
      });
      setStep('otp');
      setInfoMsg(res.message || `Mã OTP đã được gửi tới ${email}`);
      if (res.devOtp) setDevOtp(res.devOtp);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Gửi mã OTP thất bại. Vui lòng thử lại.';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: verify OTP and complete registration
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      await AuthService.verifyOtp(email, otp);
      router.push('/dashboard');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Xác thực OTP thất bại. Vui lòng thử lại.';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    setErrorMsg('');
    setDevOtp('');
    setLoading(true);
    try {
      const res = await AuthService.sendRegisterOtp({
        email,
        password,
        fullName,
        companyName,
        phone,
      });
      setInfoMsg(res.message || `Mã OTP mới đã được gửi tới ${email}`);
      if (res.devOtp) setDevOtp(res.devOtp);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Gửi lại OTP thất bại.';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-slate-50 text-slate-900 font-sans antialiased">
      {/* Left Half Showcase Banner */}
      <AuthLeftBanner />

      {/* Right Half Form Area */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10 lg:p-14 overflow-y-auto bg-white">
        <div className="max-w-[440px] w-full space-y-6 my-auto">
          {/* Top Back Link */}
          {step === 'form' ? (
            <Link
              href="/login"
              className="text-xs font-bold text-slate-500 hover:text-slate-800 transition flex items-center gap-1.5 cursor-pointer no-underline"
            >
              <ArrowLeft className="w-4 h-4" /> Quay lại trang đăng nhập
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                setStep('form');
                setErrorMsg('');
                setInfoMsg('');
                setOtp('');
              }}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 transition flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Quay lại thông tin đăng ký
            </button>
          )}

          {/* Form Header */}
          {step === 'form' ? (
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Đăng ký dùng thử
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Trải nghiệm đầy đủ 100% tính năng PRO trong 30 ngày miễn phí
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Xác thực OTP
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Nhập mã 6 chữ số đã được gửi tới <span className="font-bold text-slate-700">{email}</span>
              </p>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold">
              {errorMsg}
            </div>
          )}

          {step === 'otp' && infoMsg && (
            <div className="p-3.5 rounded-xl bg-violet-50 border border-violet-200 text-violet-700 text-xs font-bold">
              {infoMsg}
            </div>
          )}

          {step === 'form' ? (
            /* ── Registration Form ── */
            <form onSubmit={handleSendOtp} className="space-y-4">
              {/* Company Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Tên công ty / Doanh nghiệp *
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Nhập tên công ty"
                    className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                  />
                </div>
              </div>

              {/* Full Name & Phone Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Họ và tên *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Họ và tên"
                      className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Số điện thoại *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Số điện thoại"
                      className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                    />
                  </div>
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Email đăng nhập *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nhap@email.com"
                    className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Mật khẩu * <span className="font-normal text-slate-400">(tối thiểu 6 ký tự)</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-11 pr-11 py-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-xs uppercase tracking-wider transition cursor-pointer shadow-lg shadow-violet-600/25 flex items-center justify-center gap-2 mt-2"
              >
                <span>{loading ? 'Đang gửi mã...' : 'GỬI MÃ OTP XÁC THỰC'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            /* ── OTP Verification Form ── */
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Mã OTP *
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="Nhập mã 6 chữ số"
                    className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-extrabold tracking-[0.3em] text-slate-800 outline-none focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-500/10 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-xs uppercase tracking-wider transition cursor-pointer shadow-lg shadow-violet-600/25 flex items-center justify-center gap-2 mt-2"
              >
                <span>{loading ? 'Đang xác thực...' : 'HOÀN TẤT ĐĂNG KÝ'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={resendOtp}
                  disabled={loading}
                  className="text-xs font-bold text-violet-600 hover:underline cursor-pointer disabled:opacity-50"
                >
                  Gửi lại mã OTP
                </button>
              </div>
            </form>
          )}

          {/* Footer Link to Login */}
          <div className="text-center pt-1">
            <span className="text-xs text-slate-500 font-medium">
              Đã có tài khoản?{' '}
            </span>
            <Link
              href="/login"
              className="text-xs font-extrabold text-violet-600 hover:underline cursor-pointer no-underline"
            >
              Đăng nhập ngay
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

`

---

