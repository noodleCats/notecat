import { describe, expect, it, vi } from "vitest";
import type * as ChannelModule from "@/data/channel";
import type { UUIDv4 } from "@/shared/uuid";

const FIRST_ID = "ae2579ca-02c1-4482-9b33-828a3ee71c05" as UUIDv4;
const SECOND_ID = "c9a0f6c2-7c1d-4e52-8a44-5f2f5d0b9e22" as UUIDv4;

// Each module instance has a channel of its own, like each tab does
async function openTab(): Promise<typeof ChannelModule> {
  vi.resetModules();
  return import("@/data/channel");
}

describe("notes channel", () => {
  it("tells other tabs which notes changed", async () => {
    const sender = await openTab();
    const receiver = await openTab();
    const onChange = vi.fn<(changed: ChannelModule.ChangedNotes) => void>();
    const unsubscribe = receiver.subscribeToNotesChanges(onChange);

    sender.notifyNotesChanged([FIRST_ID, SECOND_ID]);
    sender.notifyNotesChanged("all");
    await vi.waitFor(() => expect(onChange).toHaveBeenCalledTimes(2));
    unsubscribe();

    expect(onChange.mock.calls).toEqual([[[FIRST_ID, SECOND_ID]], ["all"]]);
  });
});
