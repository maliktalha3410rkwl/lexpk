# LexPK Design System

LexPK is designed as an authoritative, calm, and approachable legal-tech workspace for Pakistan. The visual language pairs warm ivory paper surfaces with deep emerald green and subtle brass accents, supporting seamless English (LTR) and Urdu (RTL) layouts.

## 1. Color Tokens

| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `--bg-canvas` | `#FAF8F4` | `#0F1613` | Main page background |
| `--bg-surface` | `#FFFFFF` | `#16201C` | Cards, panels, modals |
| `--bg-subtle` | `#F1EDE4` | `#1E2B25` | Recessed containers, table headers |
| `--text-primary` | `#121C18` | `#F4F2EC` | Headings, body copy (WCAG AA+) |
| `--text-secondary` | `#4E5D56` | `#A5B4AC` | Captions, metadata, labels |
| `--border-default` | `#E2DDD2` | `#283831` | Card borders, dividers |
| `--brand-primary` | `#0E4D3A` | `#2AB683` | Primary buttons, active nav, focus rings |
| `--brand-primary-hover` | `#0A3A2B` | `#39C994` | Hover state for primary actions |
| `--brand-accent` | `#B47B2B` | `#E2A84B` | Legal seal badges, highlights |
| `--status-success` | `#16794F` | `#34D399` | Published, verified, valid |
| `--status-warning` | `#B45309` | `#FBBF24` | Draft, stamp duty reminder |
| `--status-danger` | `#B91C1C` | `#F87171` | Destructive actions, high risk |

## 2. Typography

- **Latin (`lang="en"`)**: `Inter`, system-ui, sans-serif.
  - Display: `2.5rem / 1.15`, weight `700`, tracking `-0.025em`
  - H1: `1.875rem / 1.25`, weight `700`
  - H2: `1.375rem / 1.35`, weight `600`
  - Body: `0.9375rem / 1.6`, weight `400`
  - Caption: `0.8125rem / 1.45`, weight `500`
- **Urdu (`lang="ur"`)**: `Noto Nastaliq Urdu`, serif.
  - Uses `line-height: 2.1` for Nastaliq ascenders/descenders and `dir="rtl"` at the document root.

## 3. Spacing, Radius & Shadows

- **Spacing scale**: `4px` base (`4, 8, 12, 16, 20, 24, 32, 48, 64`).
- **Border radius**: `6px` (inputs), `10px` (buttons/cards), `14px` (modals/panels), `9999px` (pills).
- **Shadows**:
  - `--shadow-sm`: `0 1px 2px rgba(14, 30, 22, 0.05)`
  - `--shadow-md`: `0 8px 24px -4px rgba(14, 30, 22, 0.08)`
  - `--shadow-lg`: `0 20px 40px -12px rgba(14, 30, 22, 0.14)`

## 4. Motion & Accessibility

- Transitions: `150ms–220ms cubic-bezier(0.16, 1, 0.3, 1)`.
- Respects `@media (prefers-reduced-motion: reduce)` by disabling transforms/animations.
- Visible `2px` focus rings (`outline: 2px solid var(--brand-primary); outline-offset: 2px`) on all interactive controls.
- Full keyboard navigation (`Ctrl+K` command palette, `Esc` to close dialogs/companion, `Tab` order).
- Logical CSS properties (`ps-`, `pe-`, `ms-`, `me-`, `text-start`, `text-end`) for automatic LTR/RTL mirroring.
