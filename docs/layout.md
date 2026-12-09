# Layout

Pages sit as bordered boxes on a hatched ground, capped at one width. The navbar, the boxes and the content inside them all line up off a single token.

## Width token

`--container-page: 1200px` in `src/index.css` (`@theme`). It is the only page width. Never hardcode `max-w-[1200px]` or add a second page width; change the token instead, so navbar and boxes move together.

## PageFrame

Use `src/components/PageFrame.jsx` for every top-level page. It renders the hatched ground, `<main>` and the `Footer`, so pages don't import `Footer` themselves.

Every direct child of `PageFrame` becomes a box: 1px `--color-rule` border, capped at `--container-page`, centred, 12px gap between boxes (frame gutter 12px, 24px from `md`). Group anything that should share a box into one element; a stray wrapper `div` becomes its own box.

Case studies render through it via `CaseStudyLayout`. `NotFound` doesn't use it yet and still uses the old `px-[5%]` layout.

## page-container

Put box content inside `.page-container`. It is capped at `--container-page` with `padding-inline: clamp(16px, 5vw, 60px)`, so content sits 60px inside the box edge on desktop.

Never use `%` for horizontal padding on containers. Percentage padding resolves against the parent's width, so the full-width navbar and a capped box get different insets.

Sections set vertical padding only (`py-*`). Horizontal padding on a section is dead inside `PageFrame` (the frame zeroes it) and doubles the inset outside it.

```jsx
// Correct
<PageFrame>
  <section className="py-20 md:py-28">
    <div className="page-container">…</div>
  </section>
</PageFrame>

// Incorrect: % padding, own footer, no frame
<div className="flex min-h-dvh flex-col">
  <main>
    <section className="px-[5%] py-20">…</section>
  </main>
  <Footer />
</div>
```

## Navbar

The navbar's inner wrapper is `max-w-(--container-page)` with no inline padding, inside the same 12px/24px gutter as the frame. Its logo and CTA line up with the box edges, not with the box content. Don't swap it back to `.page-container`, or it will move 60px inward.
