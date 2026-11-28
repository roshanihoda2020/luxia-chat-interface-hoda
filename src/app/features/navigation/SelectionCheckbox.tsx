/**
 * [chats bulk delete] Custom-drawn checkbox for selection lists on the dark sidebar: a native checkbox
 * (keyboard, screen readers, form semantics) under a drawn 18px box with checked / indeterminate marks.
 * Same visual pattern as the Home History selection, in the sidebar's dark tokens.
 */
import { Check, Minus } from "lucide-react";

export function SelectionCheckbox({ checked, indeterminate = false, onChange, label, disabled = false, dataAttr }: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  label: string;
  disabled?: boolean;
  /** Test/automation hook placed on the input (e.g. "data-chats-select-all"). */
  dataAttr?: string;
}) {
  const on = checked || indeterminate;
  return (
    <span className="relative flex size-5 shrink-0 items-center justify-center">
      <input
        type="checkbox"
        checked={checked}
        ref={(element) => { if (element) element.indeterminate = indeterminate && !checked; }}
        onChange={onChange}
        disabled={disabled}
        aria-label={label}
        className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        {...(dataAttr ? { [dataAttr]: "" } : {})}
      />
      <span
        aria-hidden
        className="pointer-events-none flex size-[18px] items-center justify-center rounded-[5px] border-[1.5px] transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[rgba(150,219,251,0.55)]"
        style={on
          ? { background: "var(--luxia-purple-50, #8E63EB)", borderColor: "var(--luxia-purple-50, #8E63EB)", color: "#fff" }
          : { background: "transparent", borderColor: "rgba(255,255,255,0.45)" }}
        data-selection-checkbox={checked ? "checked" : indeterminate ? "mixed" : "unchecked"}
      >
        {checked ? <Check size={12} strokeWidth={3.25} /> : indeterminate ? <Minus size={12} strokeWidth={3.25} /> : null}
      </span>
    </span>
  );
}
