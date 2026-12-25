<script lang="ts">
  import { tick, type Snippet } from "svelte";
  import { setMenubarContext } from "./context";

  interface Props {
    /** Label of the open menu, or `null` when all are closed */
    open?: string | null;
    children: Snippet;
  }

  let { open = $bindable(null), children }: Props = $props();

  let tabStop = $state<string | null>(null);
  let menubar: HTMLDivElement;

  function show(label: string) {
    open = label;
  }

  function close() {
    open = null;
  }

  setMenubarContext({
    get open() {
      return open;
    },
    get tabStop() {
      return tabStop;
    },
    show,
    toggle: (label) => (open === label ? close() : show(label)),
    close,
    register: (label) => (tabStop ??= label),
  });

  function onclick(event: MouseEvent) {
    if (!menubar.contains(event.target as Node)) {
      close();
    }
  }

  // Marked as handled, so one Escape closes only the menu and not whatever
  // sits behind it too
  function ondocumentkeydown(event: KeyboardEvent) {
    if (event.key === "Escape" && open !== null) {
      close();
      event.preventDefault();
    }
  }

  // Keyboard navigation follows the WAI-ARIA menubar pattern:
  // https://www.w3.org/WAI/ARIA/apg/patterns/menubar/

  function getMenus() {
    return Array.from(menubar.querySelectorAll<HTMLElement>("[data-menu]"));
  }

  function getLabel(menu: HTMLElement) {
    return menu.dataset.menu ?? "";
  }

  function getTrigger(menu: HTMLElement) {
    return menu.querySelector<HTMLElement>(":scope > button");
  }

  function getItems(menu: HTMLElement) {
    return Array.from(
      menu.querySelectorAll<HTMLElement>('[role="menu"] [role^="menuitem"]'),
    );
  }

  function wrap<T>(list: T[], index: number): T {
    return list[(index + list.length) % list.length];
  }

  function getLeft(item: HTMLElement) {
    return item.getBoundingClientRect().left;
  }

  /** Groups the items by where they start, from left to right */
  function getColumns(items: HTMLElement[]) {
    const columns: HTMLElement[][] = [];
    for (const item of items.toSorted((a, b) => getLeft(a) - getLeft(b))) {
      const column = columns.at(-1);
      // Groups above each other can be a pixel out of line
      if (column && getLeft(item) - getLeft(column[0]) < 8) column.push(item);
      else columns.push([item]);
    }
    return columns;
  }

  /** Moves to the closest item in the next or previous column */
  function focusBeside(menu: HTMLElement, target: HTMLElement, step: 1 | -1) {
    const items = getItems(menu);
    // With nothing highlighted, both keys start at the first item
    if (!items.includes(target)) {
      items[0]?.focus();
      return;
    }

    const columns = getColumns(items);
    const index = columns.findIndex((column) => column.includes(target));
    const { top } = target.getBoundingClientRect();
    const distance = (item: HTMLElement) =>
      Math.abs(item.getBoundingClientRect().top - top);
    wrap(columns, index + step)
      .toSorted((a, b) => distance(a) - distance(b))[0]
      .focus();
  }

  async function openAndFocus(menu: HTMLElement, item: "first" | "last") {
    show(getLabel(menu));
    await tick();
    const items = getItems(menu);
    (item === "first" ? items[0] : items.at(-1))?.focus();
  }

  /** The next item whose label starts with `char`, searching after `from` */
  function findByFirstLetter(items: HTMLElement[], from: number, char: string) {
    for (let offset = 1; offset <= items.length; offset++) {
      const item = wrap(items, from + offset);
      const text = item.textContent?.trim().toLowerCase() ?? "";
      if (text.startsWith(char.toLowerCase())) return item;
    }
  }

  function onkeydown(event: KeyboardEvent) {
    // Items that handle a key themselves (e.g. `MenuSwitch`) keep it
    if (event.defaultPrevented) return;
    if (event.ctrlKey || event.altKey || event.metaKey) return;

    const target = event.target as HTMLElement;
    const menu = target.closest<HTMLElement>("[data-menu]");
    if (!menu) return;

    const menus = getMenus();
    const menuIndex = menus.indexOf(menu);
    const inMenu = target.closest('[role="menu"]') !== null;

    if (inMenu) {
      const items = getItems(menu);
      const itemIndex = items.indexOf(target);

      switch (event.key) {
        case "ArrowDown":
          wrap(items, itemIndex + 1).focus();
          break;
        case "ArrowUp":
          // From the menu itself (nothing highlighted), start at the bottom
          wrap(items, itemIndex === -1 ? -1 : itemIndex - 1).focus();
          break;
        case "Home":
          items[0]?.focus();
          break;
        case "End":
          items.at(-1)?.focus();
          break;
        case "ArrowRight":
          focusBeside(menu, target, 1);
          break;
        case "ArrowLeft":
          focusBeside(menu, target, -1);
          break;
        case "Escape":
          close();
          getTrigger(menu)?.focus();
          break;
        default:
          if (event.key.length !== 1 || event.key === " ") return;
          findByFirstLetter(items, itemIndex, event.key)?.focus();
      }
    } else {
      switch (event.key) {
        case "ArrowRight":
        case "ArrowLeft": {
          const step = event.key === "ArrowRight" ? 1 : -1;
          const next = wrap(menus, menuIndex + step);
          // Moving along the menubar keeps a menu open if one already was
          if (open !== null) show(getLabel(next));
          getTrigger(next)?.focus();
          break;
        }
        case "Home":
          getTrigger(menus[0])?.focus();
          break;
        case "End":
          getTrigger(wrap(menus, -1))?.focus();
          break;
        case "ArrowDown":
          void openAndFocus(menu, "first");
          break;
        case "ArrowUp":
          void openAndFocus(menu, "last");
          break;
        default:
          return;
      }
    }

    event.preventDefault();
  }

  function onfocusin(event: FocusEvent) {
    const target = event.target as HTMLElement;
    const menu = target.closest<HTMLElement>("[data-menu]");
    if (menu && getTrigger(menu) === target) {
      tabStop = getLabel(menu);
    }
  }

  // Tab, or anything else that takes focus out of the menubar, closes the menu.
  // Clicks on unfocusable parts of the page have no `relatedTarget`, and are
  // handled by `onclick` above instead
  function onfocusout(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (next !== null && !menubar.contains(next)) close();
  }
</script>

<svelte:document {onclick} onkeydown={ondocumentkeydown} />

<div
  class="flex shrink-0 items-center"
  role="menubar"
  tabindex="-1"
  bind:this={menubar}
  {onkeydown}
  {onfocusin}
  {onfocusout}
>
  {@render children()}
</div>
