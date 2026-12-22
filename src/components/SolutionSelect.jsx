import React, { forwardRef, useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

/* Drop-down for picking one option, styled like the header's Solutions menu.
   A native <select> would open an OS-drawn list that ignores the site's
   theme, so this is a button with a listbox under it.

   Keyboard: Arrow keys / Home / End move, Enter or Space picks, Escape or
   Tab closes. A click outside closes it. */

const SolutionSelect = forwardRef(function SolutionSelect(
  { id, value, options, onChange, onBlur, placeholder, invalid, describedBy },
  buttonRef
) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);
  const listId = useId();
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const openList = () => {
    const index = options.findIndex((option) => option.value === value);
    setActive(index >= 0 ? index : 0);
    setOpen(true);
  };

  const pick = (option) => {
    onChange(option.value);
    setOpen(false);
    buttonRef?.current?.focus();
  };

  const onKeyDown = (event) => {
    const last = options.length - 1;
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp":
        event.preventDefault();
        if (!open) return openList();
        setActive((index) =>
          event.key === "ArrowDown" ? Math.min(last, index + 1) : Math.max(0, index - 1)
        );
        return;
      case "Home":
      case "End":
        if (!open) return;
        event.preventDefault();
        setActive(event.key === "Home" ? 0 : last);
        return;
      case "Enter":
      case " ":
        event.preventDefault();
        if (open) pick(options[active]);
        else openList();
        return;
      case "Escape":
        if (!open) return;
        event.preventDefault();
        event.stopPropagation(); // closes only the list, not the dialog
        setOpen(false);
        return;
      case "Tab":
        setOpen(false);
        return;
      default:
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        onBlur={(event) => {
          // Moving focus into the list (it never takes focus) or picking an
          // option is not leaving the field.
          if (!rootRef.current?.contains(event.relatedTarget)) onBlur?.();
        }}
        className={`demo-field flex w-full items-center justify-between gap-3 text-left ${
          invalid ? "demo-field-invalid" : ""
        }`}
      >
        <span className={selected ? "text-white" : "demo-placeholder"}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-green-500 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <ul
        id={listId}
        role="listbox"
        aria-labelledby={id}
        hidden={!open}
        className="absolute inset-x-0 top-full z-10 mt-2 rounded-xl border border-white/10 bg-[#0a0f1a]/95 p-2 shadow-[0_10px_40px_rgba(0,0,0,0.5)]"
      >
        {options.map((option, index) => {
          const isSelected = option.value === value;
          return (
            <li
              key={option.value}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={isSelected}
              // pointerdown, not click: the button's blur fires before a click
              // lands, and keeping focus on the button avoids a flicker.
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => pick(option)}
              onPointerEnter={() => setActive(index)}
              className={`flex cursor-pointer items-center justify-between rounded-lg px-4 py-2.5 text-[0.9375rem] transition-colors ${
                index === active ? "demo-option-active text-green-400" : "text-muted-ink"
              }`}
            >
              {option.label}
              {isSelected && <Check aria-hidden="true" className="h-4 w-4 text-green-500" />}
            </li>
          );
        })}
      </ul>
    </div>
  );
});

export default SolutionSelect;
