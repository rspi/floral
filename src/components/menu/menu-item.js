import sheet from "./menu-item.css" with { type: "css" };
import { CustomElement } from "../../utils.js";

const html = `
  <div id="inner" class="base" tabindex="-1">
    <slot name="start"></slot>
    <span class="label"><slot></slot></span>
    <span class="end"><slot name="end"></slot></span>
  </div>
`;

window.customElements.define(
  "ds-menu-item",
  class extends CustomElement {
    static template = html;
    static sheet = sheet;
    static delegatesFocus = true;
    static referenceTarget = "inner";

    static meta = {
      hidden: true,
      attributes: {
        disabled: [""],
        variant: ["default", "negative"],
        value: [],
      },
      slots: {
        default: "The menu item label.",
        start: "Leading content such as an icon.",
        end: "Trailing content such as a shortcut hint.",
      },
      parts: {},
      cssVariables: {},
    };

    #inner;
    #defaultSlot;

    #getLabelText() {
      return this.#defaultSlot
        .assignedNodes({ flatten: true })
        .map((n) => n.textContent)
        .join(" ")
        .trim();
    }

    get isTabActive() {
      return this.#inner.tabIndex === 0;
    }

    setTabActive(active) {
      if (this.disabled) {
        this.#inner.tabIndex = -1;
      } else {
        this.#inner.tabIndex = active ? 0 : -1;
      }
    }

    handleStateChange(name, oldValue, newValue) {
      if (name === "disabled") {
        this.internals.ariaDisabled = newValue ? "true" : "false";
        this.dispatchEvent(
          new Event("ds-menu-item-state-change", {
            bubbles: true,
            composed: true,
          }),
        );
      }
    }

    #handleClick = (e) => {
      if (this.disabled) {
        e.stopImmediatePropagation();
        e.preventDefault();
        return;
      }

      this.dispatchEvent(
        new CustomEvent("select", {
          bubbles: true,
          composed: true,
          detail: {
            item: this,
            value: this.value ?? this.#getLabelText(),
          },
        }),
      );
    };

    constructor() {
      super();
      this.internals.role = "menuitem";
      this.internals.ariaDisabled = "false";
      this.#inner = this.shadowRoot.querySelector("#inner");
      this.#defaultSlot = this.shadowRoot.querySelector("slot:not([name])");

      this.addEventListener("click", this.#handleClick);
    }
  },
);
