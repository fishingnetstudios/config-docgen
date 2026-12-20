---
name: astryx-design-system
description: Build, edit, review, or troubleshoot Astryx design system UI when Astryx is requested or the target React app uses @astryxdesign/core. Covers templates, responsive layouts, components, icons, theme tokens, accessibility, and browser verification.
---

# Astryx design system

Use this workflow for Astryx UI work, including new screens, changes to existing screens, and visual or interaction reviews.

## Identify the target app

- Locate the package that owns the screen. Read applicable `AGENTS.md` files and generated Astryx project guidance. Check installed versions, imports, app wrappers, shell, active theme, nearby screens, and package scripts. For guidance setup, see `pnpm exec astryx docs working-with-ai` and `pnpm exec astryx docs cli-skill-places`.
- Treat a request to adopt Astryx, an Astryx dependency or import used by the target app, or project instructions naming Astryx as the UI system as evidence that this workflow applies. If the app uses another system and the user did not request Astryx adoption, follow its existing conventions.

## Build or edit the screen

1. **Plan the layout at two widths.** Identify the primary task, action, and content. Define the header, tools, and content at wide and narrow widths. Keep their edges aligned and preserve reading and keyboard order as groups wrap. Check long labels and crowded toolbars at the intended widths.
2. **Choose the frame.** [Scaffold a new screen](#set-up-or-scaffold) or preserve the existing shell and edit only the affected regions.
3. **Choose components.** Use [screen patterns](#screen-patterns) to identify candidates and [check component guidance](#look-up-component-guidance-as-needed) before coding. Use semantic native elements when their browser behavior or semantics are needed.
4. **Apply the active theme.** Start with documented component props, then theme tokens. Use the app's existing style integration. Put shared changes to component appearance, spacing, and colors in the theme.
5. **Finish the interaction.** Implement applicable feedback states, keyboard operation, focus management, and validation. Run the [verification checklist](#verification-checklist).

## CLI and theming

### Use the installed catalog

Run the installed CLI from the app package. Adapt the pnpm examples to the project's package manager and workspace runner.

```sh
pnpm exec astryx --help
pnpm exec astryx search "<query>"
pnpm exec astryx component Button Badge Text
pnpm exec astryx docs
```

Use command-specific help to confirm arguments and availability. If dependencies are missing, use the repo's documented setup when in scope. If the CLI is still unavailable, use installed types or version-matched official docs and record any check you could not run. For a one-off lookup without a local CLI, use the scoped `@astryxdesign/cli` package at the appropriate version when fetching is in scope. The unscoped name passed to `npx` can resolve to a different package. [Astryx CLI](https://astryx.atmeta.com/docs/cli)

### Look up component guidance as needed

1. Use available agent memory, nearby implementations, and template examples to identify patterns. Reuse findings verified for the same installed version. Treat component names in this skill as catalog search terms.
2. Batch related component names as above. Check imports, composition, and callback signatures. Use `pnpm exec astryx component TextInput --props` for focused checks such as `label`, `is*` or `has*` flags, and controlled or uncontrolled input behavior.
3. For unfamiliar or unverified usage, run `pnpm exec astryx component Button --detail full` with the relevant name. Extract the **Best Practices** (Do and Don't) and **Accessibility** sections first. Consult the matching component page if those sections are missing.
4. If composition remains unclear, use `pnpm exec astryx component Button --blocks` to find an example. Inspect showcase or source code only for unresolved questions.

### Set up or scaffold

- For an app that uses the core stylesheets, check the app entry for `@astryxdesign/core/reset.css` and `@astryxdesign/core/astryx.css` in that order. Follow the installed setup guide and load shared styles once. Reuse the existing theme, style pipeline, and framework providers.
- Where supported, run `pnpm exec astryx build "<screen idea>"` for a template recommendation and a list of missing pieces. Use `pnpm exec astryx template <name> <path>` to scaffold a new screen after confirming the target. Keep the frame, gaps, and padding while replacing sample content. Review generated file changes before integrating them.
- Use `pnpm exec astryx template <Block>` to inspect a block where supported. If a command or suitable template is unavailable, use the project's closest established frame and the installed layout components.

### Local styling

Use `className` for CSS or Tailwind and `xstyle` for styles created with `stylex.create()`. Check that the app compiles its own StyleX before copying template styles. Keep hover-only effects inside `@media (hover: hover)`. Consult `pnpm exec astryx docs styling` for overrides and `pnpm exec astryx docs styling-overview` for build or stylesheet issues.

### Light and dark modes

- **Page.** Support both modes with semantic color tokens. Reuse the app's [Theme](https://astryx.atmeta.com/docs/theme) provider. Default to `mode="system"` to follow the browser's color preference and respect an explicit user choice.
- **Local surfaces.** Place [MediaTheme](https://astryx.atmeta.com/components/MediaTheme) inside the element painting a contrasting background, around the text and controls. Use `mode="auto"` to measure that background, `"dark"` or `"light"` for a known background, and `"off"` to inherit the surrounding theme.
- **Images.** Auto mode cannot sample image pixels. Use `useImageMode` for variable images or provide a predictable backdrop. Set `fallback` for auto mode when the surface cannot be measured, including the first render. It defaults to `"dark"`.

### Check the built output

Check `pnpm exec astryx doctor --help` for your version's validation options. Where supported, run `pnpm exec astryx doctor --built <dir>` after a successful app build. Pass the directory produced by the target app's build configuration. Review the findings, fix applicable issues, and rerun Doctor. If the built check is unavailable, use the available equivalent and report the gap.

## Screen patterns

### Structure the page

- Work from the shell inward. Budget space for navigation and panels first. Let data views fill their region and cap prose and forms with `contentWidth`. Keep short forms readable even inside a wide page.
- Give each region a clear heading and one primary action where applicable. Group related content with `Section`, use rows for dense records, and reserve `Card` for self-contained widgets or discrete items.
- Let the container own padding and use stack gaps between siblings. For columns that must reflow, use a responsive `Grid` configuration such as `columns={{minWidth: 240, max: 3}}`. Choose the minimum from the content. A fixed column count stays fixed.
- Consult `pnpm exec astryx docs principles` for composition choices and `pnpm exec astryx docs layout` before changing a frame or its breakpoints.

### Choose components by job

- **Page and dialog regions.** Start with `Layout`, `LayoutHeader`, and `LayoutContent`. Use `HStack`, `VStack`, and `StackItem` to group content and control sizing. Use `Center` for centered states. Use `Heading` and `Text` with an appropriate semantic heading structure.
- **Collections and records.** Use `Table` for comparable columns and `List` with `ListItem` for one row per record. Use `Grid` for genuinely visual collections such as media thumbnails. Use `MetadataList` with `MetadataListItem` for a single record's labeled values, `Avatar` with a fallback for identity, and `Timestamp` for dates. Specify a time zone when the exact time matters to the task. Use `Badge` sparingly for statuses and categories. Use supporting `Text` for counts, durations, and ordinary metadata.
- **Navigation and actions.** Use `Link` for destinations and the app's existing router integration. Use `SideNav` and `SideNavItem` for sections. Consider `TabList` and `Tab` for peer panels. For filters on one results region, choose a selection control whose semantics match filtering. Use `Button` with visible labels for primary or unfamiliar actions, `IconButton` for familiar compact actions, and `DropdownMenu` with `DropdownMenuItem` for grouped actions.
- **Icons.** For the Neutral theme, verify the symbol name in the Neutral icon set using the installed CLI and docs. Follow the configured icon set in other themes. Give icon-only controls names that identify the action and, when necessary, the item, such as “Edit store”. Make icons decorative when visible text already names the control. Use project brand assets where called for.
- **Forms.** Use the control's own label, description, and validation props when available. Reserve `Field` for controls without a built-in field wrapper. Wrapping `TextInput` or `TextArea` again duplicates that structure. Use `TextInput` for a single line, `TextArea` for multiline plain text, and `RichTextEditor` with `RichTextEditorToolbar` for formatted text. Use `Markdown` to display published Markdown. Choose `Switch` for an on/off setting, `Slider` for a bounded range, `NumberInput` for precise numeric entry, `Selector` for choices, and `FileInput` for files.
- **Dialogs.** Use `Dialog` with `DialogHeader`. Match the horizontal padding of the header and body so the title and body content align at every width. Account for built-in padding before adding spacing to nested containers.
- **Image previews.** Use `Lightbox` when users open a gallery thumbnail or image attachment for a larger view.
- **Variants and notifications.** Match each component's documented variant or type to its purpose. Use `variant="destructive"` for a Delete button and confirm irreversible actions. For non-blocking notifications, call `const showToast = useToast()` in the React component and `showToast({type: "error", body: "Upload failed"})` in the failure handler. Show validation errors inline and persistent blocking errors in context with `Banner`.
- **Loading and pending actions.** Show `Skeleton` placeholders shaped like the content while it loads. While an action such as an API request is pending, show a spinner on the affected control or region and guard against duplicate or conflicting actions. Use the component's built-in loading state when available. Clear the busy state on success, failure, or cancellation.
- **Empty and error states.** Use `EmptyState` for empty results. Distinguish an empty collection, no matches, and a failed fetch in the copy. Offer a clear retry path for recoverable failures and preserve edited values on retry.

### Filterable tables

- Share structured filters between quick `Selector` controls and `PowerSearch`. Keep active criteria visible and removable when switching modes, including free text and clauses the selectors cannot express. When applying a saved view, restore its filters, query, sort, and table settings together. Explicitly reset any criteria the view omits.
- When rows are selected, show the selection count, bulk actions, and a way to clear selection in the toolbar. Make the scope of Select all clear across loaded batches and filtered results. Offer keyboard controls for column reordering.
- On narrow surfaces, move overflow filters into an accessible menu or sheet with an active count. Check that sticky columns leave room for useful data. Use a sheet for row details when a side panel would squeeze the table.

### Stepped forms

- Keep `Stepper`, `FormLayout`, and navigation aligned in the form column. Size short inputs to their expected values and let the row wrap. Use `RadioList` for mutually exclusive options with descriptions or prices and `NumberInput` with steppers for quantities.
- When choices change a total, derive the summary and final action label from the same state. Use a sticky `Card` beside the form where it fits. On narrow hosts, place a `Collapsible` summary before the steps with the total visible in its trigger.
- Preserve drafts on Back. Validate intervening steps on forward jumps, show errors beside fields, and focus the first invalid control after rendering. Use `FieldStatus` near navigation to summarize multiple errors. Keep separate values for fields with different recipients, such as delivery instructions and gift messages.

### Split sign-in pages

- Center a width-limited `Card` and use an auto-fitting `Grid` for the form and artwork. Adapt to the available container width. Put a container query on an ancestor of the element it restyles. Keep the form easy to reach by cropping or hiding decorative artwork on small screens. Stack provider buttons when labels no longer fit.
- Use a form with a submit button so Enter works. Give email and password inputs persistent labels and appropriate autocomplete values. Show missing or malformed input errors at the relevant field. Reserve form-level sign-in errors for failed submissions and keep password recovery available before the first attempt.

### Worked example: Work item details

**Page structure.** Keep the title and actions in a wrapping row in `LayoutHeader`, with editable fields on a separate row. Align the title with the contents of each `Section`. Check whether `Section` cancels its parent's padding before adjusting `LayoutContent`. Use a shared inset for aligned sections.

**Responsive details.** On wide screens, place secondary metadata in a complementary `LayoutPanel`. When space runs short, render the same details once below the main content. Keep essential fields near the title. Move Watch, Share, and Notify into an adaptive `MoreMenu` if they no longer fit. Keep the heading hierarchy logical in both layouts.

**Editable metadata.** Use a searchable `Selector` for one assignee, `Tokenizer` with removable `Token` items for multiple labels, and `StatusDot` alongside status text. Derive the editor and read-only summary from the same option data. Show an explicit unknown or unassigned state when a value has no match.

**Subtasks and activity.** Use `CheckboxListItem` for checkable tasks. Derive the completion count and `ProgressBar` from the same list. Give long titles room to wrap and move dates and assignees below them on phones. Let activity timestamps wrap below long author names or events.

**Attachments.** Use `ClickableCard` for a single destination. When a row also has a `MoreMenu`, give the opener and menu separate interactive targets. Verify that opening the menu never triggers navigation or a preview. In the deletion `AlertDialog`, name the attachment and explain the consequence.

### Worked example: Store media

**Wide layout.** Align the page header, toolbar, and media grid to a shared content edge. Place **Store media** and **Upload media** on the first row at opposite ends. Put **All**, **Image**, and **Video** on the left of a separate browsing row, and **Sort by** on the right. Use the existing frame and a grid for thumbnails. Keep an active category apparent visually and to assistive technology.

**Narrow layout.** Let the title and upload action wrap when they stop fitting comfortably. Let sorting move below the categories when the toolbar wraps. Preserve title, upload, categories, sorting, and results in reading order. Keep the primary action visible, allow labels to grow, and check that neither the toolbar nor thumbnails cause page overflow.

**Key states.** Verify a populated grid, loading placeholders, an empty library, and a filter with no matches. For a recoverable upload error, retain valid input where the browser and upload flow allow it, state what failed, and give the user a retry path.

### State and framework integration

- Keep local interaction state near the owning UI. Use a reducer for related transitions when it simplifies a multistep flow. Derive display values from existing state and lift shared state to the nearest owner. Use URL search params for shareable filters, sorting, or pagination when the project supports them.
- Keep persisted records and authorization authoritative on the server. Use the project's existing data conventions and add client state infrastructure only for a demonstrated need.
- In a Next.js app, reuse the existing Astryx `LinkProvider` integration, route loading boundaries, metadata for public routes where required, and `next/image` where the project's optimization fits. Use the local progress provider and router wrapper if one is configured.

## Verification checklist

For a full UI review, consult `pnpm exec astryx docs is-my-code-good`. Trace the route and compare it with sibling screens and documented conventions. Check relevant roles, locales, and right-to-left layouts.

### Build and inspect

- Run relevant project scripts for lint, formatting, typechecking, and builds. Include database checks when the change touches migrations and the project provides them.
- Use the Doctor workflow in [Check the built output](#check-the-built-output). Reread the diff for component API mistakes, unnecessary layout wrappers, hardcoded values where tokens exist, and generated styles the app's compiler cannot process.

### Check the running route

- Test narrow and wide widths and the point where groups wrap. Check shared edges, reading order, clipping, page overflow, touch targets, and the primary action. Include realistic long titles or labels when they can change the layout.
- Use the normal entry point and relevant access roles. Exercise the main action and affected loading, empty, error, and success states. Check that a retry preserves form values when possible and that feedback appears near the action. Verify that shareable filters restore on reload and respond to browser navigation where supported.
- Target WCAG 2.2 AA. Inspect landmarks, heading order, accessible names, field associations, and text alternatives. Check contrast in both light and dark modes, including text, icons, and focus rings on overlays and images. Check reflow, pointer target size, focus visibility, and whether sticky regions obscure focus. Check reduced-motion behavior when the work adds motion. Use text or an accessible name alongside color for status. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- Traverse controls using the keyboard. Check activation and arrow keys where appropriate, modal focus entry and containment, dismissal, and focus return to the trigger or a logical next target. Verify validation and status updates are available to assistive technology.

Report the checks, routes, widths, and states exercised. Identify skipped checks and why. For reviews, give each finding's location, evidence, and a project-appropriate fix. Distinguish source findings from behavior observed in the running app.
