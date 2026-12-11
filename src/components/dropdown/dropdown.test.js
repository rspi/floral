import { uiTest } from "#test-helper";
import assert from "node:assert";

uiTest(
  "ds-dropdown should open on trigger click, focus first enabled item, and toggle closed on second click",
  async (page) => {
    await page.mount(`
      <ds-dropdown id="dd">
        <ds-button id="trigger" slot="trigger">Actions</ds-button>
        <ds-menu id="menu" aria-label="Actions">
          <ds-menu-item id="item-0" disabled>Disabled</ds-menu-item>
          <ds-menu-item id="item-1">Edit</ds-menu-item>
          <ds-menu-item id="item-2">Delete</ds-menu-item>
        </ds-menu>
      </ds-dropdown>
    `);

    const triggerBtn = page.getByRole("button", { name: "Actions" });
    const editItem = page.locator("#item-1");

    await triggerBtn.waitFor({ state: "visible" });

    assert.strictEqual(
      await page.evaluate(() => document.getElementById("dd").isOpen),
      false,
      "Dropdown should be closed initially",
    );

    await triggerBtn.click();
    await editItem.waitFor({ state: "visible" });

    assert.strictEqual(
      await page.evaluate(() => document.getElementById("dd").isOpen),
      true,
      "Dropdown should open on trigger click",
    );

    assert.ok(
      await editItem.evaluate((el) => el.matches(":focus")),
      "First enabled menu item should receive focus when dropdown opens",
    );

    // Click trigger again to close
    await triggerBtn.click();
    await editItem.waitFor({ state: "hidden" });

    assert.strictEqual(
      await page.evaluate(() => document.getElementById("dd").isOpen),
      false,
      "Dropdown should close on second trigger click",
    );
  },
);

uiTest(
  "ds-dropdown should reset focus to first enabled item on reopen",
  async (page) => {
    await page.mount(`
      <ds-dropdown id="dd">
        <ds-button id="trigger" slot="trigger">Actions</ds-button>
        <ds-menu id="menu" aria-label="Actions">
          <ds-menu-item id="item-1">First</ds-menu-item>
          <ds-menu-item id="item-2">Second</ds-menu-item>
          <ds-menu-item id="item-3">Third</ds-menu-item>
        </ds-menu>
      </ds-dropdown>
    `);

    const triggerBtn = page.getByRole("button", { name: "Actions" });
    const firstItem = page.locator("#item-1");
    const thirdItem = page.locator("#item-3");

    await triggerBtn.waitFor({ state: "visible" });

    // Open and arrow down to third item
    await triggerBtn.click();
    await firstItem.waitFor({ state: "visible" });
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    assert.ok(await thirdItem.evaluate((el) => el.matches(":focus")));

    // Close with Escape
    await page.keyboard.press("Escape");
    await firstItem.waitFor({ state: "hidden" });

    // Reopen: focus must reset to the first item, not the third
    await triggerBtn.click();
    await firstItem.waitFor({ state: "visible" });
    assert.ok(
      await firstItem.evaluate((el) => el.matches(":focus")),
      "Reopening dropdown should reset focus to the first enabled item",
    );
  },
);

uiTest(
  "ds-dropdown should support Enter, Space, ArrowDown, and ArrowUp keyboard activation on trigger",
  async (page) => {
    await page.mount(`
      <ds-dropdown id="dd">
        <ds-button id="trigger" slot="trigger">Actions</ds-button>
        <ds-menu id="menu" aria-label="Actions">
          <ds-menu-item id="item-1">First</ds-menu-item>
          <ds-menu-item id="item-2">Second</ds-menu-item>
          <ds-menu-item id="item-3" disabled>Disabled</ds-menu-item>
        </ds-menu>
      </ds-dropdown>
    `);

    const triggerEl = page.locator("#trigger");
    const firstItem = page.locator("#item-1");
    const secondItem = page.locator("#item-2");

    await triggerEl.waitFor({ state: "visible" });

    // Enter opens and focuses first item
    await triggerEl.focus();
    await page.keyboard.press("Enter");
    await firstItem.waitFor({ state: "visible" });
    assert.ok(
      await firstItem.evaluate((el) => el.matches(":focus")),
      "Enter should focus first enabled item",
    );

    // Escape closes and returns focus to trigger
    await page.keyboard.press("Escape");
    await firstItem.waitFor({ state: "hidden" });

    // Space opens and focuses first enabled item
    await page.keyboard.press(" ");
    await firstItem.waitFor({ state: "visible" });
    assert.ok(
      await firstItem.evaluate((el) => el.matches(":focus")),
      "Space should focus first enabled item",
    );

    await page.keyboard.press("Escape");
    await firstItem.waitFor({ state: "hidden" });

    // ArrowDown opens and focuses first enabled item
    await page.keyboard.press("ArrowDown");
    await firstItem.waitFor({ state: "visible" });
    assert.ok(
      await firstItem.evaluate((el) => el.matches(":focus")),
      "ArrowDown on trigger should focus first enabled item",
    );

    await page.keyboard.press("Escape");
    await firstItem.waitFor({ state: "hidden" });

    // ArrowUp opens and focuses last enabled item (skipping disabled item-3)
    await page.keyboard.press("ArrowUp");
    await secondItem.waitFor({ state: "visible" });
    assert.ok(
      await secondItem.evaluate((el) => el.matches(":focus")),
      "ArrowUp on trigger should focus last enabled item",
    );

    // Enter selects the focused item and closes dropdown
    await page.keyboard.press("Enter");
    await secondItem.waitFor({ state: "hidden" });
    assert.strictEqual(
      await page.evaluate(() => document.getElementById("dd").isOpen),
      false,
    );
  },
);

uiTest(
  "ds-dropdown should only show focus-visible on keyboard trigger, not mouse click",
  async (page) => {
    await page.mount(`
      <ds-dropdown id="dd">
        <ds-button id="trigger" slot="trigger">Actions</ds-button>
        <ds-menu id="menu" aria-label="Actions">
          <ds-menu-item id="item-1">First</ds-menu-item>
        </ds-menu>
      </ds-dropdown>
    `);

    const triggerBtn = page.getByRole("button", { name: "Actions" });
    const firstItem = page.locator("#item-1");

    await triggerBtn.waitFor({ state: "visible" });

    // Mouse click: focused, but not :focus-visible
    await triggerBtn.click();
    await firstItem.waitFor({ state: "visible" });

    const mouseFocusVisible = await firstItem.evaluate((el) => {
      const inner = el.shadowRoot?.querySelector(".base");
      return inner ? inner.matches(":focus-visible") : false;
    });
    assert.strictEqual(
      mouseFocusVisible,
      false,
      "Menu item should not match :focus-visible on mouse click",
    );

    await page.keyboard.press("Escape");
    await firstItem.waitFor({ state: "hidden" });

    // Keyboard activation: :focus-visible should be true
    await page.locator("#trigger").focus();
    await page.keyboard.press("Enter");
    await firstItem.waitFor({ state: "visible" });

    const keyboardFocusVisible = await firstItem.evaluate((el) => {
      const inner = el.shadowRoot?.querySelector(".base");
      return inner ? inner.matches(":focus-visible") : false;
    });
    assert.strictEqual(
      keyboardFocusVisible,
      true,
      "Menu item should match :focus-visible on keyboard Enter",
    );
  },
);

uiTest(
  "ds-dropdown should close on Escape and restore focus to trigger",
  async (page) => {
    await page.mount(`
      <ds-dropdown id="dd">
        <ds-button id="trigger" slot="trigger">Actions</ds-button>
        <ds-menu id="menu" aria-label="Actions">
          <ds-menu-item id="item-1">Edit</ds-menu-item>
          <ds-menu-item id="item-2">Delete</ds-menu-item>
        </ds-menu>
      </ds-dropdown>
    `);

    const triggerBtn = page.getByRole("button", { name: "Actions" });
    const editItem = page.locator("#item-1");

    await triggerBtn.waitFor({ state: "visible" });
    await triggerBtn.click();
    await editItem.waitFor({ state: "visible" });

    await page.keyboard.press("Escape");
    await editItem.waitFor({ state: "hidden" });

    assert.strictEqual(
      await page.evaluate(() => document.getElementById("dd").isOpen),
      false,
      "Dropdown should close on Escape",
    );

    assert.ok(
      await page
        .locator("#trigger")
        .evaluate(
          (el) => el.matches(":focus") || el.contains(document.activeElement),
        ),
      "Focus should return to trigger after Escape",
    );
  },
);

uiTest(
  "ds-dropdown should close and restore focus to trigger on menu item selection",
  async (page) => {
    await page.mount(`
      <ds-dropdown id="dd">
        <ds-button id="trigger" slot="trigger">Actions</ds-button>
        <ds-menu id="menu" aria-label="Actions">
          <ds-menu-item id="item-1" value="edit">Edit</ds-menu-item>
          <ds-menu-item id="item-2" value="delete">Delete</ds-menu-item>
        </ds-menu>
      </ds-dropdown>
    `);

    const triggerBtn = page.getByRole("button", { name: "Actions" });
    const editItem = page.locator("#item-1");

    await page.evaluate(() => {
      window.__selectedValues = [];
      document.getElementById("dd").addEventListener("select", (e) => {
        window.__selectedValues.push(e.detail.value);
      });
    });

    await triggerBtn.waitFor({ state: "visible" });
    await triggerBtn.click();
    await editItem.waitFor({ state: "visible" });

    await editItem.click();
    await editItem.waitFor({ state: "hidden" });

    assert.strictEqual(
      await page.evaluate(() => document.getElementById("dd").isOpen),
      false,
      "Dropdown should close after selecting an item",
    );
    assert.deepStrictEqual(await page.evaluate(() => window.__selectedValues), [
      "edit",
    ]);
    assert.ok(
      await page
        .locator("#trigger")
        .evaluate(
          (el) => el.matches(":focus") || el.contains(document.activeElement),
        ),
      "Focus should return to trigger after item selection",
    );
  },
);

uiTest(
  "ds-dropdown should close on outside click without stealing focus back to trigger",
  async (page) => {
    await page.mount(`
      <div id="blank" style="padding: 40px;">
        <ds-dropdown id="dd">
          <ds-button id="trigger" slot="trigger">Actions</ds-button>
          <ds-menu id="menu" aria-label="Actions">
            <ds-menu-item id="item-1">Edit</ds-menu-item>
          </ds-menu>
        </ds-dropdown>
        <button id="outside" style="margin-left: 200px;">Outside</button>
      </div>
    `);

    const triggerBtn = page.getByRole("button", { name: "Actions" });
    const editItem = page.locator("#item-1");
    const outsideBtn = page.locator("#outside");

    await triggerBtn.waitFor({ state: "visible" });

    // Clicking another focusable element closes dropdown and focuses that element
    await triggerBtn.click();
    await editItem.waitFor({ state: "visible" });

    await outsideBtn.click();
    await editItem.waitFor({ state: "hidden" });

    assert.strictEqual(
      await page.evaluate(() => document.getElementById("dd").isOpen),
      false,
    );
    assert.ok(
      await outsideBtn.evaluate((el) => el.matches(":focus")),
      "Focus should stay on clicked outside button",
    );

    // Clicking blank space closes dropdown without yanking focus back to trigger
    await triggerBtn.click();
    await editItem.waitFor({ state: "visible" });

    await page.mouse.click(5, 5);
    await editItem.waitFor({ state: "hidden" });

    assert.strictEqual(
      await page.evaluate(() => document.getElementById("dd").isOpen),
      false,
    );
    assert.strictEqual(
      await page
        .locator("#trigger")
        .evaluate(
          (el) => el.matches(":focus") || el.contains(document.activeElement),
        ),
      false,
      "Clicking blank space should not pull focus back to the trigger",
    );
  },
);

uiTest(
  "only one ds-dropdown should be visible at the same time",
  async (page) => {
    await page.mount(`
    <ds-dropdown id="dd1">
      <ds-button id="trigger1" slot="trigger">Menu 1</ds-button>
      <ds-menu id="menu1" aria-label="Menu 1">
        <ds-menu-item id="item1">Option 1</ds-menu-item>
      </ds-menu>
    </ds-dropdown>
    <ds-dropdown id="dd2">
      <ds-button id="trigger2" slot="trigger">Menu 2</ds-button>
      <ds-menu id="menu2" aria-label="Menu 2">
        <ds-menu-item id="item2">Option 2</ds-menu-item>
      </ds-menu>
    </ds-dropdown>
  `);

    const trigger1 = page.getByRole("button", { name: "Menu 1" });
    const trigger2 = page.getByRole("button", { name: "Menu 2" });
    const item1 = page.locator("#item1");
    const item2 = page.locator("#item2");

    await trigger1.waitFor({ state: "visible" });
    await trigger2.waitFor({ state: "visible" });

    await trigger1.click();
    await item1.waitFor({ state: "visible" });
    assert.strictEqual(
      await page.evaluate(() => document.getElementById("dd1").isOpen),
      true,
    );
    assert.strictEqual(
      await page.evaluate(() => document.getElementById("dd2").isOpen),
      false,
    );

    await trigger2.click();
    await item2.waitFor({ state: "visible" });
    await item1.waitFor({ state: "hidden" });

    assert.strictEqual(
      await page.evaluate(() => document.getElementById("dd1").isOpen),
      false,
      "First dropdown should close when second dropdown opens",
    );
    assert.strictEqual(
      await page.evaluate(() => document.getElementById("dd2").isOpen),
      true,
      "Second dropdown should be open",
    );
  },
);

uiTest(
  "ds-dropdown should dismiss on Tab and advance focus to next element",
  async (page) => {
    await page.mount(`
      <button id="before">Before</button>
      <ds-dropdown id="dd">
        <ds-button id="trigger" slot="trigger">Actions</ds-button>
        <ds-menu id="menu" aria-label="Actions">
          <ds-menu-item id="item-1">First</ds-menu-item>
          <ds-menu-item id="item-2">Second</ds-menu-item>
        </ds-menu>
      </ds-dropdown>
      <button id="after">After</button>
    `);

    const triggerBtn = page.getByRole("button", { name: "Actions" });
    const firstItem = page.locator("#item-1");
    const afterBtn = page.locator("#after");

    await triggerBtn.waitFor({ state: "visible" });
    await triggerBtn.click();
    await firstItem.waitFor({ state: "visible" });

    await page.keyboard.press("Tab");
    await firstItem.waitFor({ state: "hidden" });

    assert.strictEqual(
      await page.evaluate(() => document.getElementById("dd").isOpen),
      false,
      "Dropdown should close on Tab",
    );
    assert.ok(
      await afterBtn.evaluate((el) => el.matches(":focus")),
      "Focus should advance past the dropdown to the next focusable element on Tab",
    );
  },
);

uiTest(
  "ds-dropdown should dismiss on Shift+Tab and move focus to previous element before trigger",
  async (page) => {
    await page.mount(`
      <button id="before">Before</button>
      <ds-dropdown id="dd">
        <ds-button id="trigger" slot="trigger">Actions</ds-button>
        <ds-menu id="menu" aria-label="Actions">
          <ds-menu-item id="item-1">First</ds-menu-item>
          <ds-menu-item id="item-2">Second</ds-menu-item>
        </ds-menu>
      </ds-dropdown>
      <button id="after">After</button>
    `);

    const triggerBtn = page.getByRole("button", { name: "Actions" });
    const firstItem = page.locator("#item-1");
    const beforeBtn = page.locator("#before");

    await triggerBtn.waitFor({ state: "visible" });
    await triggerBtn.click();
    await firstItem.waitFor({ state: "visible" });

    await page.keyboard.press("Shift+Tab");
    await firstItem.waitFor({ state: "hidden" });

    assert.strictEqual(
      await page.evaluate(() => document.getElementById("dd").isOpen),
      false,
      "Dropdown should close on Shift+Tab",
    );
    assert.ok(
      await beforeBtn.evaluate((el) => el.matches(":focus")),
      "Focus should move backward past the trigger to the previous focusable element on Shift+Tab",
    );
  },
);

uiTest("ds-dropdown should not open when trigger is disabled", async (page) => {
  await page.mount(`
      <ds-dropdown id="dd">
        <ds-button id="trigger" slot="trigger" disabled>Actions</ds-button>
        <ds-menu id="menu" aria-label="Actions">
          <ds-menu-item id="item-1">Edit</ds-menu-item>
        </ds-menu>
      </ds-dropdown>
    `);

  const trigger = page.locator("#trigger");
  await trigger.waitFor({ state: "visible" });

  await trigger.click({ force: true });

  assert.strictEqual(
    await page.evaluate(() => document.getElementById("dd").isOpen),
    false,
    "Disabled trigger should not open the dropdown",
  );
});

uiTest(
  "ds-dropdown should flip vertically near viewport bottom and horizontally near viewport right edge",
  async (page) => {
    await page.mount(`
      <div style="position: fixed; bottom: 10px; right: 10px;">
        <ds-dropdown id="dd">
          <ds-button id="trigger" slot="trigger">Actions</ds-button>
          <ds-menu id="menu" aria-label="Actions">
            <ds-menu-item id="item-1">Edit item</ds-menu-item>
            <ds-menu-item id="item-2">Delete item</ds-menu-item>
          </ds-menu>
        </ds-dropdown>
      </div>
    `);

    const triggerBtn = page.getByRole("button", { name: "Actions" });
    const editItem = page.locator("#item-1");

    await triggerBtn.waitFor({ state: "visible" });
    await triggerBtn.click();
    await editItem.waitFor({ state: "visible" });

    const rects = await page.evaluate(() => {
      const triggerRect = document
        .getElementById("trigger")
        .getBoundingClientRect();
      const menuRect = document.getElementById("menu").getBoundingClientRect();
      return {
        triggerTop: triggerRect.top,
        menuBottom: menuRect.bottom,
        menuLeft: menuRect.left,
        menuRight: menuRect.right,
        viewportWidth: window.innerWidth,
      };
    });

    assert.ok(
      rects.menuBottom <= rects.triggerTop,
      "Dropdown should flip above trigger when near bottom of viewport",
    );
    assert.ok(
      rects.menuRight <= rects.viewportWidth && rects.menuLeft >= 0,
      "Dropdown should flip inline to stay within the viewport near the right edge",
    );
  },
);

uiTest(
  "ds-dropdown should preserve slotted light DOM purity and pass accessibility audit",
  async (page) => {
    await page.mount(`
      <ds-dropdown id="dd">
        <ds-button id="trigger" slot="trigger">Actions</ds-button>
        <ds-menu id="menu" aria-label="Actions">
          <ds-menu-item id="item-1">Edit</ds-menu-item>
          <ds-menu-item id="item-2">Delete</ds-menu-item>
        </ds-menu>
      </ds-dropdown>
    `);

    const snapshotAttrs = () =>
      page.evaluate(() => {
        const attrs = (id) =>
          Array.from(document.getElementById(id).attributes).map(
            (a) => `${a.name}=${a.value}`,
          );
        return {
          dd: attrs("dd"),
          trigger: attrs("trigger"),
          menu: attrs("menu"),
          item1: attrs("item-1"),
        };
      });

    const triggerBtn = page.getByRole("button", { name: "Actions" });
    await triggerBtn.waitFor({ state: "visible" });

    const before = await snapshotAttrs();
    await page.checkA11y();

    await triggerBtn.click();
    await page.locator("#item-1").waitFor({ state: "visible" });

    await page.checkA11y();
    const afterOpen = await snapshotAttrs();

    assert.deepStrictEqual(
      afterOpen,
      before,
      "Host and slotted light DOM attributes must never be mutated",
    );
  },
);
