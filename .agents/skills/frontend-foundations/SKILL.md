---
name: frontend-foundations
description: Guides building, editing, and reviewing web UI across frontend stacks. Use for viewport sizing, responsive layout, overflow, spacing, typography, color and contrast, focus, forms, and feedback. Gives concrete HTML and CSS guidance and maps it to existing components, theme tokens, and styling conventions.
---

# Frontend foundations

## Start with the task

1. Identify who uses the screen, what they need to do, and which content and actions matter most. Use realistic content, including long labels and the states the task can reach.
2. Inspect the affected screen, nearby patterns, and the project's component and styling conventions. For edits, find the cause of the issue and keep the change proportional to the task.
3. During a build or edit, apply the relevant foundations and verify the result. For a review-only request, use the same checks to report findings.

## Viewport and responsive layout

- **Document viewport.** Start new pages with `<meta name="viewport" content="width=device-width, initial-scale=1">` and leave zoom available. Let the page grow vertically. For a full-height panel that can grow with content, use `min-block-size: 100svh` to size against the viewport with browser bars expanded, or use `100dvh` to track their movement. Check a short viewport and the on-screen keyboard before fixing an action to the viewport edge. Account for `env(safe-area-inset-*)` when UI extends into safe areas. [Viewport units](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length#relative_length_units_based_on_viewport)
- **Page frame.** Use `max-inline-size` to cap content on wide screens, `margin-inline: auto` to center the frame, and `padding-inline` for gutters. Size nested content against its container. For example, use `inline-size: 100%` where an inner region should fill the available width. Use logical properties such as `padding-block` and `text-align: start` for layouts that follow the writing direction.
- **Rows and grids.** Use Flexbox with `flex-wrap: wrap` and `gap` for rows of controls that can move to another line. Use Grid for columns that share alignment. Add `min-inline-size: 0` to a flex item whose automatic minimum prevents it from shrinking. Use `minmax(0, 1fr)` for a grid track that needs to shrink below its contents' intrinsic minimum, then handle wrapping or scrolling inside it.
- **Breakpoints and overflow.** Keep visual, reading, and keyboard order aligned when columns stack. Reuse a project breakpoint if it lands where content stops fitting. When a component needs to adapt to its own width, use `@container` with `container-type: inline-size` on the containing element. Wrap long URLs and IDs with `overflow-wrap: anywhere` where appropriate. For a data table that needs two-dimensional scrolling, put `overflow-x: auto` on a reachable table wrapper and keep the rest of the page reflowing. Trace page overflow to the overflowing box. [Container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries)
- **Media.** Supply intrinsic `width` and `height` for images to reserve space. Use `max-inline-size: 100%` and `block-size: auto` for images that should shrink proportionally. Use `aspect-ratio` and `object-fit: cover` when a frame calls for cropping. Check that the crop preserves the subject.

## Spacing and hierarchy

- **Grouping.** Use shared spacing steps. Use `gap` between siblings and `padding` inside a component. Keep related items closer together than separate groups. If the project has no spacing scale, `0.5rem` inside a small group and `1rem` between groups are useful starting points. Adjust for content, control size, and density.
- **Alignment and emphasis.** Align headings, content, and controls to shared edges. Use `align-items: start` for groups that should align at the top as labels wrap. Use weight, size, spacing, and color to make the main action clear. Use borders and dividers when they communicate a section boundary, an interaction, or a state.

## Typography

- **Type roles.** Reuse the project's `font-family`, `font-size`, `font-weight`, and `line-height` roles for headings, body text, labels, and captions. For a new UI, start body text around `1rem` and choose a small set of larger heading sizes. Start with unitless `line-height: 1.5` for body text and around `1.2`–`1.3` for short headings. Give multiline text room to grow. Use a readable fallback family and check the weights that actually render.
- **Measure and scaling.** Start long Latin-script prose around 60–75 characters per line at comfortable widths. Try `max-inline-size: 65ch` and check the actual typeface and language. Size text in relative units such as `rem`. If using `clamp()` for fluid display text, use relative bounds and test browser zoom so the text still enlarges.
- **Wrapping and detail.** Let labels and headings wrap. Use `text-wrap: balance` for short headings when supported. Use `font-variant-numeric: tabular-nums` for changing values or columns users compare. Where space calls for `text-overflow: ellipsis`, give users a keyboard- and touch-accessible way to reach the full value.

## Color and themes

- **Palette roles.** Start with a neutral range for surfaces, borders, and text, an accent for the main action, and status colors where the interface needs them. Vary lightness to create steps in a ramp, keep its hue recognizable, and use stronger chroma for emphasis. Map palette values to roles such as surface, text, action, danger, and focus. Resolve those roles for each theme and keep the existing color notation.
- **Rendered contrast.** Check the computed foreground against the surface behind it, accounting for opacity, overlays, and images. WCAG 2.2 AA calls for `4.5:1` for ordinary text and `3:1` for large text, typically at least `18pt` or `14pt` bold. Check for `3:1` against adjacent colors for visual information needed to identify applicable controls, states, and meaningful graphics. Measure the pairs people encounter, including muted text, errors, selected states, and custom focus indicators. [Text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [Non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- **State and native UI.** Pair color with a label, icon, underline, or shape that conveys the same state. Set `color-scheme` to match the active theme where the app controls it, so browser-rendered controls and scrollbars fit the theme. Check system colors in forced-colors mode.

## Controls, feedback, and motion

- **Semantics and focus.** Use `<button>` for actions, `<a href>` for navigation, and `<label>` for form fields. Give icon-only actions an accessible name. Keep the native focus indicator or use `:focus-visible` with a visible `outline` and `outline-offset`. Set scroll padding on the scroll container when sticky chrome obscures focus or anchors. Move focus into modal dialogs on open and return it to the trigger or a logical successor on close.
- **Pointer targets.** Size the interactive box with padding or minimum dimensions, including for small icons. For standalone controls, aim for about `44 × 44` CSS pixels when density permits. At WCAG 2.2 AA, check the `24 × 24` CSS-pixel minimum or an applicable exception, such as sufficient spacing. Keep hit areas separate. Make actions available on hover also reachable by keyboard and touch. Give drag actions a simple click or tap alternative, such as move buttons. [Target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- **Form fields and feedback.** Use the appropriate `type`, `inputmode`, and `autocomplete` when relevant. Put errors beside their fields and associate them with `aria-describedby` and `aria-invalid="true"` where appropriate. Preserve input on retry. Render explicit pending, empty, error, and success states where they apply. Use `role="status"` for non-urgent updates that need an announcement without moving focus.
- **Motion.** Animate properties that communicate a real change. Name the properties in transitions. Prefer `opacity` and `transform` when they fit the effect. Under `@media (prefers-reduced-motion: reduce)`, reduce or remove motion and keep the result of the action clear.

## Work with the project's design system

The properties above describe the behavior to achieve. Check what the project's existing components and classes already do before changing styles.

1. **Components and variants.** Choose built-in controls, layout components, and supported variants or slots first. Use their semantics, interaction states, and responsive options where available. Use semantic HTML and native controls where the project has no suitable component.
2. **Themes and classes.** Map spacing, type, and color to the project's scales, palette, and semantic theme tokens. Apply the established class convention, such as BEM-style component classes or atomic utilities. For example, express a wrapping row through an existing layout component or classes for wrap, gap, and alignment. Follow system-specific guidance for the actual API.
3. **Shared repairs.** If a shared component or theme token causes the defect and the task covers that layer, make the smallest fix there. Check affected themes and representative consumers. For a screen-level task, make a local repair when feasible and flag the shared issue.
4. **Scoped CSS.** Add CSS for a requirement the available components, tokens, and classes cannot express. Put it in the owning component or use a supported extension point. Reuse existing tokens for any values the rule needs.

### Example

On a settings form, a long label collides with Save at narrow widths. Keep the built-in submit button and error variant. Use the project's wrapping row and spacing scale. If an adjacent description still overflows because the flex item holding it cannot shrink, use the project's equivalent of `min-inline-size: 0` or add that declaration to a scoped class on the flex item if no class exists.

On the same form in plain HTML and CSS, use labeled fields and a native submit button. Give the action group `display: flex`, `flex-wrap: wrap`, and a `gap`. Let the label and action keep their source order as they wrap.

## Verify or review

Exercise the main task in the rendered UI when possible. Use this checklist for the affected screens and states.

- Check a narrow and wide width, both sides of relevant breakpoints, and a short viewport. At the AA reflow baseline of `320` CSS pixels wide for vertically scrolling content, check for clipped actions and page-level horizontal scrolling. Separately check that text can be enlarged up to `200%` without losing content or function. [Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) · [Resize text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)
- Use long labels, translated text where relevant, and realistic values. Inspect the computed size, line height, and the box or grid track that causes overflow.
- Measure relevant contrast pairs in each affected theme. Check the keyboard path, focus in sticky layouts, and the actual pointer target bounds.
- Exercise pending, empty, error, and success states that apply. Check motion with the reduced-motion preference enabled.

For a review, lead with issues that block or hinder the task. Give the location, the width or state when relevant, what happens, the user impact, and the smallest fix that fits the project. Group repeated symptoms with a shared cause. Distinguish what you observed from behavior that still needs runtime verification.
