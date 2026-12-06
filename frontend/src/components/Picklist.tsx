// A dropdown that matches the app's look, used instead of the browser's own <select>.
// Arrow keys move, Enter picks, Escape closes. Long lists can be searchable.

import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { shouldOpenUpwards } from "../lib/popoverPlacement";
import { ChevronIcon } from "./Icons";

export interface PicklistOption {
  value: string;
  label: string;
}

// An extra last row that does something instead of picking a value, like "+ Add category"
export interface PicklistAction {
  label: string;
  onSelect: () => void;
}

interface PicklistProps {
  labelId: string;
  options: PicklistOption[];
  value: string;
  onChange: (value: string) => void;
  searchable?: boolean;
  disabled?: boolean;
  action?: PicklistAction;
}

export function Picklist({ labelId, options, value, onChange, searchable = false, disabled = false, action }: PicklistProps) {
  const listId = useId();
  const valueId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const [open, setOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [openUp, setOpenUp] = useState(false);

  const typed = searchText.trim().toLowerCase();
  const visibleOptions = options.filter(function (option) {
    return option.label.toLowerCase().includes(typed);
  });

  // The action row, when there is one, comes after the options and can be highlighted like them
  let rowCount = visibleOptions.length;
  if (action !== undefined) {
    rowCount = rowCount + 1;
  }
  const actionIndex = visibleOptions.length;

  let selectedLabel = "";
  for (const option of options) {
    if (option.value === value) {
      selectedLabel = option.label;
    }
  }

  // Close when clicking anywhere outside
  useEffect(
    function () {
      if (!open) {
        return;
      }
      function handleMouseDown(event: MouseEvent) {
        const root = rootRef.current;
        if (root !== null && !root.contains(event.target as Node)) {
          setOpen(false);
        }
      }
      document.addEventListener("mousedown", handleMouseDown);
      return function () {
        document.removeEventListener("mousedown", handleMouseDown);
      };
    },
    [open],
  );

  // Keep the highlighted option in view while moving with the keyboard
  useEffect(
    function () {
      if (!open || listRef.current === null) {
        return;
      }
      const activeItem = listRef.current.querySelector(".picklist-option.active");
      if (activeItem !== null) {
        activeItem.scrollIntoView({ block: "nearest" });
      }
    },
    [open, activeIndex],
  );

  function openList() {
    let startIndex = 0;
    options.forEach(function (option, index) {
      if (option.value === value) {
        startIndex = index;
      }
    });
    setSearchText("");
    setActiveIndex(startIndex);
    // Roughly: 36px per option, at most 240px of list, plus room for the search box
    let panelHeight = Math.min(options.length * 36, 240) + 16;
    if (searchable) {
      panelHeight = panelHeight + 46;
    }
    setOpenUp(shouldOpenUpwards(triggerRef.current, panelHeight));
    setOpen(true);
    if (searchable) {
      // Wait for the search box to appear before focusing it
      setTimeout(function () {
        searchRef.current?.focus();
      }, 0);
    }
  }

  function closeList(returnFocus: boolean) {
    setOpen(false);
    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }

  function choose(option: PicklistOption) {
    onChange(option.value);
    closeList(true);
  }

  function runAction() {
    if (action === undefined) {
      return;
    }
    closeList(false);
    action.onSelect();
  }

  function moveActive(step: number) {
    if (rowCount === 0) {
      return;
    }
    let next = activeIndex + step;
    if (next < 0) {
      next = 0;
    }
    if (next > rowCount - 1) {
      next = rowCount - 1;
    }
    setActiveIndex(next);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (!open) {
      if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown") {
        event.preventDefault();
        openList();
      }
      return;
    }

    if (event.key === "Escape") {
      // Stop here so a dialog around this picklist stays open
      event.preventDefault();
      event.stopPropagation();
      closeList(true);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActive(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(-1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (activeIndex < visibleOptions.length) {
        choose(visibleOptions[activeIndex]);
      } else if (activeIndex === actionIndex) {
        runAction();
      }
    } else if (event.key === "Tab") {
      closeList(false);
    }
  }

  let activeDescendant: string | undefined = undefined;
  if (open && rowCount > 0) {
    activeDescendant = listId + "-" + activeIndex;
  }

  return (
    <div className="picklist" ref={rootRef} onKeyDown={handleKeyDown}>
      <button
        type="button"
        ref={triggerRef}
        className="picklist-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={labelId + " " + valueId}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={searchable ? undefined : activeDescendant}
        disabled={disabled}
        onClick={function () {
          if (open) {
            closeList(true);
          } else {
            openList();
          }
        }}
      >
        <span className="picklist-value" id={valueId}>
          {selectedLabel}
        </span>
        <ChevronIcon />
      </button>

      {open && (
        <div className={openUp ? "popover open-up" : "popover"}>
          {searchable && (
            <input
              ref={searchRef}
              type="text"
              className="picklist-search"
              placeholder="Type to search"
              aria-label="Search"
              aria-controls={listId}
              aria-activedescendant={activeDescendant}
              value={searchText}
              onChange={function (event) {
                setSearchText(event.target.value);
                setActiveIndex(0);
              }}
            />
          )}

          <ul className="picklist-options" id={listId} role="listbox" aria-labelledby={labelId} ref={listRef}>
            {visibleOptions.length === 0 && (
              <li className="picklist-empty">Nothing matches “{searchText}”.</li>
            )}
            {visibleOptions.map(function (option, index) {
              let className = "picklist-option";
              if (index === activeIndex) {
                className = className + " active";
              }
              return (
                <li
                  key={option.value}
                  id={listId + "-" + index}
                  role="option"
                  className={className}
                  aria-selected={option.value === value}
                  onMouseDown={function (event) {
                    // Keep focus where it is until the option is chosen
                    event.preventDefault();
                  }}
                  onMouseMove={function () {
                    if (activeIndex !== index) {
                      setActiveIndex(index);
                    }
                  }}
                  onClick={function () {
                    choose(option);
                  }}
                >
                  {option.label}
                </li>
              );
            })}
            {action !== undefined && (
              <li
                id={listId + "-" + actionIndex}
                role="option"
                aria-selected={false}
                className={activeIndex === actionIndex ? "picklist-option picklist-action active" : "picklist-option picklist-action"}
                onMouseDown={function (event) {
                  event.preventDefault();
                }}
                onMouseMove={function () {
                  if (activeIndex !== actionIndex) {
                    setActiveIndex(actionIndex);
                  }
                }}
                onClick={runAction}
              >
                {action.label}
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
