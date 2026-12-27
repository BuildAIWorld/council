export const explorerStyles = `
.contract-explorer { overflow-wrap: anywhere; min-width: 0 }
.contract-explorer .dashline h2 { display: flex; align-items: center; gap: 10px; margin: 0 }
.contract-explorer .dashline + p { margin-top: 6px }
.contract-explorer .dashline span { color: var(--primary); font-weight: 600 }
.cx-grid, .cx-filters { display: grid; gap: 16px; min-width: 0 }
.cx-grid { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); align-items: start }
.cx-filters { margin: 18px 0; grid-template-columns: minmax(0, 1fr) auto auto auto; gap: 8px }
.contract-explorer .cx-filters input, .contract-explorer form input { width: 100% }
.cx-list { max-height: 27rem; overflow: auto; scrollbar-width: thin; border-block: 1px solid var(--color-rule) }
.dashboard .cx-list button {
  display: flex; width: 100%; justify-content: space-between; text-align: start;
  background: transparent; color: var(--night); border: 0; border-bottom: 1px solid var(--color-rule);
  padding: 12px 14px; border-radius: 0; outline-offset: -4px;
}
.cx-list button svg { flex: none }
.cx-list small { display: block; font-weight: 400; margin-bottom: 3px; font-size: var(--text-xs) }
.dashboard .cx-list button:is(:hover,:focus-visible,[aria-pressed=true]) {
  background: var(--night); color: var(--ivory); box-shadow: inset 4px 0 var(--gold); outline-color: var(--jade);
}
.cx-list button:is(:hover,:focus-visible,[aria-pressed=true]) small { color: var(--jade) }
.cx-detail { min-width: 0; background: var(--color-paper-3); border-radius: 12px; padding: clamp(14px, 2vw, 24px) }
.cx-detail > small, .cx-result h3 { color: var(--primary); font-weight: 600 }
.dashboard .cx-detail h3 { margin: 6px 0 12px }
.cx-detail code { display: block; font-size: var(--text-xs); user-select: all; white-space: normal; overflow-wrap: anywhere }
.cx-detail details code { margin-block: 8px }
.cx-detail form label { flex: 1 1 9rem }
.cx-detail form { margin-bottom: 0 }
.cx-detail [role=alert] { color: var(--color-error); margin-top: 12px }
.cx-result { border-top: 1px solid var(--color-rule); margin-top: 16px; padding-top: 8px; max-height: 32rem; overflow: auto }
.cx-result ol { list-style: decimal; padding-inline-start: 24px }
.cx-result li { padding-block: 6px; border-bottom: 1px solid var(--color-rule) }
.dashboard .cx-result dl { display: grid; font-size: var(--text-sm); grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: 6px; margin-block: 8px }
.dashboard .cx-result dl dl { margin-top: 0; text-align: start; border-inline-start: 2px solid var(--color-rule); padding-inline-start: 8px }
.cx-result bdi { user-select: all; white-space: pre-wrap }
@media (max-width: 52rem) {
  .cx-grid { grid-template-columns: minmax(0, 1fr) }
  .cx-list { max-height: 13rem }
  .cx-filters { grid-template-columns: repeat(3, minmax(0, 1fr)) }
  .cx-filters input { grid-column: 1 / -1 }
}
@media (max-width: 34rem) {
  .cx-filters, .dashboard .cx-result dl { grid-template-columns: minmax(0, 1fr) }
  .dashboard .cx-result dd { text-align: start; margin-bottom: 4px }
  .cx-detail form label, .cx-detail form button { flex-basis: 100% }
}
`
