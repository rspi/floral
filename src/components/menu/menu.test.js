import { uiTest } from "#test-helper";
import assert from "node:assert";

uiTest(
  "ds-menu should support tab navigation and roving keyboard focus without mutating light DOM attributes",
  async (page) => {
    await page.mount(`
      <button id="before">Before</button>
      <ds-menu aria-label="Actions">
        <ds-menu-item id="item-1" disabled>Disabled</ds-menu-item>
        <ds-menu-item id="item-2">Edit</ds-menu-item>
        <ds-menu-item id="item-3">Duplicate</ds-menu-item>
      </ds-menu>
      <button id="after">After</button>
    `);

    const beforeBtn = page.locator("#before");
    const editItem = page.locator("ds-menu-item", { hasText: "Edit" });
    const duplicateItem = page.locator("ds-menu-item", {
      hasText: "Duplicate",
    });
    const afterBtn = page.locator("#after");

    await beforeBtn.waitFor({ state: "visible" });
    await editItem.waitFor({ state: "visible" });
    await duplicateItem.waitFor({ state: "visible" });

    // Focus starts before the menu
    await beforeBtn.focus();

    // Tab into the menu: focus lands on first enabled item (Edit)
    await page.keyboard.press("Tab");
    assert.ok(
      await editItem.evaluate((el) => el.matches(":focus")),
      "Edit item should receive focus on tab into menu",
    );

    // ArrowDown navigates to Duplicate
    await page.keyboard.press("ArrowDown");
    assert.ok(
      await duplicateItem.evaluate((el) => el.matches(":focus")),
      "Duplicate item should receive focus on ArrowDown",
    );

    // ArrowDown wraps around back to Edit (skipping disabled item-1)
    await page.keyboard.press("ArrowDown");
    assert.ok(
      await editItem.evaluate((el) => el.matches(":focus")),
      "Focus should wrap back to Edit item",
    );

    // Tab moves focus out of the menu to the next focusable element
    await page.keyboard.press("Tab");
    assert.ok(
      await afterBtn.evaluate((el) => el.matches(":focus")),
      "Focus should move out of the menu to the after button",
    );

    // Slotted light DOM items must never have tabindex attribute mutated
    const lightDomHasTabIndex = await page.evaluate(() => [
      document.getElementById("item-1").hasAttribute("tabindex"),
      document.getElementById("item-2").hasAttribute("tabindex"),
      document.getElementById("item-3").hasAttribute("tabindex"),
    ]);
    assert.deepStrictEqual(
      lightDomHasTabIndex,
      [false, false, false],
      "Slotted light DOM elements should not have tabindex attributes",
    );
  },
);

uiTest(
  "ds-menu should support ArrowDown, ArrowUp, Home, and End navigation while skipping disabled items",
  async (page) => {
    await page.mount(`
      <ds-menu aria-label="Actions">
        <ds-menu-item id="item-1">New</ds-menu-item>
        <ds-menu-item id="item-2" disabled>Rename</ds-menu-item>
        <ds-menu-item id="item-3">Duplicate</ds-menu-item>
        <hr />
        <ds-menu-item id="item-4" variant="negative">Delete</ds-menu-item>
      </ds-menu>
    `);

    const newItem = page.locator("ds-menu-item", { hasText: "New" });
    const duplicateItem = page.locator("ds-menu-item", {
      hasText: "Duplicate",
    });
    const deleteItem = page.locator("ds-menu-item", { hasText: "Delete" });

    await newItem.waitFor({ state: "visible" });
    await duplicateItem.waitFor({ state: "visible" });
    await deleteItem.waitFor({ state: "visible" });

    await newItem.focus();
    assert.ok(await newItem.evaluate((el) => el.matches(":focus")));

    // ArrowDown skips disabled Rename item and moves to Duplicate
    await page.keyboard.press("ArrowDown");
    assert.ok(await duplicateItem.evaluate((el) => el.matches(":focus")));

    // ArrowDown moves to Delete
    await page.keyboard.press("ArrowDown");
    assert.ok(await deleteItem.evaluate((el) => el.matches(":focus")));

    // ArrowDown wraps to first enabled item (New)
    await page.keyboard.press("ArrowDown");
    assert.ok(await newItem.evaluate((el) => el.matches(":focus")));

    // ArrowUp wraps to last enabled item (Delete)
    await page.keyboard.press("ArrowUp");
    assert.ok(await deleteItem.evaluate((el) => el.matches(":focus")));

    // Home jumps to first enabled item (New)
    await page.keyboard.press("Home");
    assert.ok(await newItem.evaluate((el) => el.matches(":focus")));

    // End jumps to last enabled item (Delete)
    await page.keyboard.press("End");
    assert.ok(await deleteItem.evaluate((el) => el.matches(":focus")));
  },
);

uiTest(
  "ds-menu should fire select event on click, Enter, and Space",
  async (page) => {
    await page.mount(`
      <ds-menu id="menu" aria-label="Actions">
        <ds-menu-item id="item-1" value="create">
          New file
          <span slot="end">⌘N</span>
        </ds-menu-item>
        <ds-menu-item id="item-2">
          Duplicate
          <span slot="end">⌘D</span>
        </ds-menu-item>
      </ds-menu>
    `);

    const newItem = page.locator("ds-menu-item", { hasText: "New file" });
    const duplicateItem = page.locator("ds-menu-item", {
      hasText: "Duplicate",
    });

    await newItem.waitFor({ state: "visible" });
    await duplicateItem.waitFor({ state: "visible" });

    await page.evaluate(() => {
      window.__selected = [];
      document.getElementById("menu").addEventListener("select", (e) => {
        window.__selected.push({
          id: e.detail.item.id,
          value: e.detail.value,
        });
      });
    });

    await newItem.click();
    await duplicateItem.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press(" ");

    const selected = await page.evaluate(() => window.__selected);
    assert.deepStrictEqual(selected, [
      { id: "item-1", value: "create" },
      { id: "item-2", value: "Duplicate" },
      { id: "item-2", value: "Duplicate" },
    ]);
  },
);

uiTest(
  "ds-menu-item should not fire select or click when disabled, and dynamic disable shifts active tab stop",
  async (page) => {
    await page.mount(`
      <button id="before">Before</button>
      <ds-menu id="menu" aria-label="Actions">
        <ds-menu-item id="item-1" disabled value="nope">Disabled</ds-menu-item>
        <ds-menu-item id="item-2" value="ok">Enabled</ds-menu-item>
        <ds-menu-item id="item-3" value="third">Third</ds-menu-item>
      </ds-menu>
    `);

    const disabledItem = page.locator("ds-menu-item", { hasText: "Disabled" });
    const enabledItem = page.locator("ds-menu-item", { hasText: "Enabled" });
    const thirdItem = page.locator("ds-menu-item", { hasText: "Third" });
    const beforeBtn = page.locator("#before");

    await disabledItem.waitFor({ state: "visible" });
    await enabledItem.waitFor({ state: "visible" });
    await thirdItem.waitFor({ state: "visible" });

    await page.evaluate(() => {
      window.__events = 0;
      const item = document.getElementById("item-1");
      item.addEventListener("click", () => {
        window.__events++;
      });
      document.getElementById("menu").addEventListener("select", () => {
        window.__events++;
      });
      item.click();
    });

    assert.strictEqual(await page.evaluate(() => window.__events), 0);

    // Dynamically disabling the active item shifts tab navigation to next enabled item
    await page.evaluate(() => {
      document.getElementById("item-2").disabled = true;
    });

    await beforeBtn.focus();
    await page.keyboard.press("Tab");
    assert.ok(
      await thirdItem.evaluate((el) => el.matches(":focus")),
      "Focus should skip now-disabled item-2 and land on third item",
    );
  },
);

uiTest("ds-menu should pass accessibility audit", async (page) => {
  await page.mount(`
    <ds-menu aria-label="File actions">
      <ds-menu-item value="new">
        New file
        <span slot="end">⌘N</span>
      </ds-menu-item>
      <ds-menu-item value="duplicate">Duplicate</ds-menu-item>
      <ds-menu-item value="rename" disabled>Rename</ds-menu-item>
      <hr />
      <ds-menu-item value="delete" variant="negative">Delete</ds-menu-item>
    </ds-menu>
  `);

  await page.checkA11y();
});

uiTest(
  "ds-menu should expose menu and menuitem roles in the Accessibility Tree",
  async (page) => {
    await page.mount(`
      <ds-menu aria-label="File actions">
        <ds-menu-item value="new">New file</ds-menu-item>
        <ds-menu-item value="rename" disabled>Rename</ds-menu-item>
      </ds-menu>
    `);

    const client = await page.context().newCDPSession(page);
    const { nodes } = await client.send("Accessibility.getFullAXTree");

    const menuNode = nodes.find(
      (n) => n.role?.value === "menu" && n.name?.value === "File actions",
    );
    assert.ok(menuNode, "Expected menu node in AXTree");

    const newItem = nodes.find(
      (n) => n.role?.value === "menuitem" && n.name?.value === "New file",
    );
    assert.ok(newItem, "Expected 'New file' menuitem in AXTree");

    const disabledItem = nodes.find(
      (n) => n.role?.value === "menuitem" && n.name?.value === "Rename",
    );
    assert.ok(disabledItem, "Expected 'Rename' menuitem in AXTree");
    assert.strictEqual(
      disabledItem.properties?.find((p) => p.name === "disabled")?.value?.value,
      true,
    );
  },
);

uiTest(
  "ds-menu-item should display focus outline during keyboard navigation",
  async (page) => {
    await page.mount(`
      <button id="before">Before</button>
      <ds-menu aria-label="Actions">
        <ds-menu-item id="item-1">Edit</ds-menu-item>
        <ds-menu-item id="item-2">Duplicate</ds-menu-item>
      </ds-menu>
    `);

    await page.focus("#before");
    await page.keyboard.press("Tab");

    const editOutline = await page.evaluate(() => {
      const el = document.getElementById("item-1");
      const inner = el.shadowRoot.querySelector("#inner");
      return getComputedStyle(inner).outline;
    });
    assert.ok(
      editOutline.includes("solid"),
      "Edit item should show focus outline on tab",
    );

    await page.keyboard.press("ArrowDown");
    const dupOutline = await page.evaluate(() => {
      const el = document.getElementById("item-2");
      const inner = el.shadowRoot.querySelector("#inner");
      return getComputedStyle(inner).outline;
    });
    assert.ok(
      dupOutline.includes("solid"),
      "Duplicate item should show focus outline on ArrowDown",
    );
  },
);
