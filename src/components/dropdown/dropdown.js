import sheet from "./dropdown.css" with { type: "css" };
import { CustomElement } from "../../utils.js";

const html = `
  <div id="anchor" class="anchor">
    <slot name="trigger"></slot>
  </div>
  <div id="panel" class="panel" popover="auto">
    <slot></slot>
  </div>
`;

window.customElements.define(
  "ds-dropdown",
  class extends CustomElement {
    static template = html;
    static sheet = sheet;

    static meta = {
      attributes: {
        open: [""],
        position: ["bottom", "top", "left", "right"],
      },
      slots: {
        trigger: "The element that opens and closes the dropdown.",
        default: "The dropdown content, typically a `<ds-menu>`.",
      },
      parts: {},
      cssVariables: {},
    };

    #anchor;
    #panel;
    #triggerSlot;
    #defaultSlot;
    #wasOpenOnPointerDown = false;

    #getTrigger() {
      return this.#triggerSlot.assignedElements({ flatten: true })[0] ?? null;
    }

    #getContent() {
      return this.#defaultSlot.assignedElements({ flatten: true })[0] ?? null;
    }

    #isTriggerDisabled() {
      const trigger = this.#getTrigger();
      return Boolean(trigger?.disabled);
    }

    #focusContent({ focusVisible = false, edge = "first" } = {}) {
      const content = this.#getContent();
      if (!content) return;

      const options = focusVisible ? { focusVisible: true } : undefined;
      if (edge === "last" && typeof content.focusLast === "function") {
        content.focusLast(options);
      } else if (typeof content.focusFirst === "function") {
        content.focusFirst(options);
      } else {
        content.focus?.(options);
      }
    }

    get isOpen() {
      return this.#panel.matches(":popover-open");
    }

    show({ focusVisible = false, edge = "first" } = {}) {
      if (!this.isConnected || this.isOpen) return;

      const trigger = this.#getTrigger();
      this.#panel.showPopover(trigger ? { source: trigger } : undefined);
      this.#focusContent({ focusVisible, edge });
      this.open = true;
    }

    hide({ restoreFocus = false } = {}) {
      if (!this.isOpen) return;

      this.#panel.hidePopover();
      this.open = false;

      if (restoreFocus) {
        this.#getTrigger()?.focus();
      }
    }

    toggle({ focusVisible = false, edge = "first" } = {}) {
      if (this.isOpen) {
        this.hide();
      } else {
        this.show({ focusVisible, edge });
      }
    }

    #handleAnchorPointerDown = () => {
      this.#wasOpenOnPointerDown = this.isOpen;
    };

    #handleAnchorClick = (e) => {
      e.preventDefault();

      const wasOpen = this.#wasOpenOnPointerDown;
      this.#wasOpenOnPointerDown = false;

      if (e.detail > 0 && wasOpen) {
        this.hide();
        return;
      }

      if (this.#isTriggerDisabled()) return;

      const isKeyboard = e.detail === 0;
      this.toggle({ focusVisible: isKeyboard });
    };

    #handleAnchorKeyDown = (e) => {
      if (e.defaultPrevented) return;
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      if (this.#isTriggerDisabled()) return;

      e.preventDefault();
      this.#wasOpenOnPointerDown = false;
      this.show({
        focusVisible: true,
        edge: e.key === "ArrowUp" ? "last" : "first",
      });
    };

    #handlePanelKeyDown = (e) => {
      if (e.defaultPrevented) return;
      if (e.key === "Escape") {
        e.preventDefault();
        this.hide({ restoreFocus: true });
      } else if (e.key === "Tab") {
        // Return focus to the trigger before the browser performs the default
        // Tab / Shift+Tab navigation so Tab exits forward and Shift+Tab exits backward.
        this.hide();
        this.#getTrigger()?.focus();
      }
    };

    #handleSelect = () => {
      if (!this.isOpen) return;
      this.hide({ restoreFocus: true });
    };

    #handleToggle = (e) => {
      this.open = e.newState === "open";
    };

    handleStateChange(name, oldValue, newValue) {
      if (name === "open") {
        if (newValue && !this.isOpen) {
          this.show();
        } else if (!newValue && this.isOpen) {
          this.hide();
        }
      }
    }

    connectedCallback() {
      super.connectedCallback();
      if (this.open && !this.isOpen) {
        this.show();
      }
    }

    constructor() {
      super();
      this.#anchor = this.shadowRoot.getElementById("anchor");
      this.#panel = this.shadowRoot.getElementById("panel");
      this.#triggerSlot = this.shadowRoot.querySelector('slot[name="trigger"]');
      this.#defaultSlot = this.shadowRoot.querySelector("slot:not([name])");

      this.#anchor.addEventListener(
        "pointerdown",
        this.#handleAnchorPointerDown,
      );
      this.#anchor.addEventListener("click", this.#handleAnchorClick);
      this.#anchor.addEventListener("keydown", this.#handleAnchorKeyDown);
      this.#panel.addEventListener("keydown", this.#handlePanelKeyDown);
      this.#panel.addEventListener("toggle", this.#handleToggle);
      this.addEventListener("select", this.#handleSelect);
    }
  },
);
