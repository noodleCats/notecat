<script lang="ts">
  interface Props {
    icon: string; // SVGs are strings when imported ?raw
    // Accessible name.
    // Omit for decorative icons, which are hidden from the accessibility tree
    label?: string;
  }

  let { icon, label }: Props = $props();
</script>

<div
  class="flex size-(--size,20px) items-center justify-center"
  role={label ? "img" : undefined}
  aria-label={label}
  aria-hidden={label ? undefined : "true"}
>
  {@html icon}
</div>
