import sheet from "./menu.css" with { type: "css" };
import { CustomElement, syncOutwardAccessibility } from "../../utils.js";
import "./menu-item.js";

const html = `<div class="menu"><slot></slot></div>`;

window.customElements.define(
  "ds-menu",
  class extends CustomElement {
    static template = html;
    static sheet = sheet;

    static meta = {
      attributes: {
        "aria-label": [],
        "aria-labelledby": [],
      },
      slots: {
        default: "Menu items (`<ds-menu-item>`) and separators (`<hr>`).",
      },
      parts: {},
      cssVariables: {},
    };

    #slot;

    #getItems() {
      return this.#slot
        .assignedElements({ flatten: true })
        .filter((el) => el.tagName === "DS-MENU-ITEM");
    }

    #getEnabledItems() {
      return this.#getItems().filter((el) => !el.disabled);
    }

    #syncTabActive = (preferredItem = null) => {
      const items = this.#getItems();
      const enabled = items.filter((el) => !el.disabled);

      let activeItem =
        preferredItem && !preferredItem.disabled ? preferredItem : null;

      if (!activeItem) {
        activeItem = enabled.find((el) => el.isTabActive);
      }

      if (!activeItem) {
        activeItem = enabled[0] ?? null;
      }

      for (const item of items) {
        item.setTabActive?.(item === activeItem);
      }
    };

    #focusItem(item, options) {
      if (!item || item.disabled) return;
      this.#syncTabActive(item);
      item.focus(options);
    }

    focus(options) {
      const enabled = this.#getEnabledItems();
      const active = enabled.find((el) => el.isTabActive) ?? enabled[0];
      this.#focusItem(active, options);
    }

    focusFirst(options) {
      const enabled = this.#getEnabledItems();
      this.#focusItem(enabled[0], options);
    }

    focusLast(options) {
      const enabled = this.#getEnabledItems();
      this.#focusItem(enabled[enabled.length - 1], options);
    }

    #handleFocusIn = (e) => {
      const item = e.target.closest?.("ds-menu-item");
      if (item && !item.disabled && this.contains(item)) {
        this.#syncTabActive(item);
      }
    };

    #handleKeyDown = (e) => {
      const enabled = this.#getEnabledItems();
      if (enabled.length === 0) return;

      const current = e.target.closest?.("ds-menu-item");
      const currentIndex = current ? enabled.indexOf(current) : -1;

      switch (e.key) {
        case "ArrowDown": {
          e.preventDefault();
          const nextIndex =
            currentIndex === -1 ? 0 : (currentIndex + 1) % enabled.length;
          this.#focusItem(enabled[nextIndex], { focusVisible: true });
          break;
        }
        case "ArrowUp": {
          e.preventDefault();
          const prevIndex =
            currentIndex <= 0 ? enabled.length - 1 : currentIndex - 1;
          this.#focusItem(enabled[prevIndex], { focusVisible: true });
          break;
        }
        case "Home": {
          e.preventDefault();
          this.#focusItem(enabled[0], { focusVisible: true });
          break;
        }
        case "End": {
          e.preventDefault();
          this.#focusItem(enabled[enabled.length - 1], { focusVisible: true });
          break;
        }
        case "Enter":
        case " ": {
          if (current && !current.disabled) {
            e.preventDefault();
            current.click();
          }
          break;
        }
      }
    };

    handleStateChange(name, oldValue, newValue) {
      if (name === "aria-label") {
        this.internals.ariaLabel = newValue ?? null;
      } else if (name === "aria-labelledby") {
        syncOutwardAccessibility(this, this.internals);
      }
    }

    connectedCallback() {
      super.connectedCallback();
      queueMicrotask(() => this.#syncTabActive());
    }

    constructor() {
      super();
      this.internals.role = "menu";
      this.#slot = this.shadowRoot.querySelector("slot");

      this.#slot.addEventListener("slotchange", () => this.#syncTabActive());
      this.addEventListener("ds-menu-item-state-change", () =>
        this.#syncTabActive(),
      );
      this.addEventListener("focusin", this.#handleFocusIn);
      this.addEventListener("keydown", this.#handleKeyDown);
    }
  },
);
