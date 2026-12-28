"use client";
import { Select } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";

/* A small menu. Inline inside a prompt, or as a normal field. */
export function Pick({ label, value, options, onChange, field = false, className }: { label: string; value: string; options: readonly string[]; onChange: (v: string) => void; field?: boolean; className?: string }) {
  return (
    <Select.Root value={value} onValueChange={onChange}>
      <Select.Trigger aria-label={label} className={className ?? (field ? "flex min-h-11 w-full items-center justify-between gap-2 rounded-2xl bg-tint px-4 text-left text-[15px]" : "mark max-w-full text-left leading-[1.21]")}>
        <Select.Value />
        <ChevronDown aria-hidden className={field ? "size-4 flex-none opacity-60" : "ml-1 inline size-[0.72em] opacity-70"} strokeWidth={2.6} />
      </Select.Trigger>
      <Select.Portal>
        <Select.Content position="popper" sideOffset={8} collisionPadding={12} className="frost z-[60] max-h-(--radix-select-content-available-height) max-w-[calc(100vw-24px)] origin-(--radix-select-content-transform-origin) overflow-hidden rounded-[22px] p-1.5 text-ink data-[state=open]:animate-[pop_.24s_var(--ease-soft)]">
          <Select.Viewport>
            {options.map((o) => (
              <Select.Item key={o} value={o} className="flex min-h-10 cursor-pointer items-center justify-between gap-6 rounded-2xl px-3.5 text-[15px] outline-none data-[highlighted]:bg-ink/8">
                <Select.ItemText>{o}</Select.ItemText>
                <Select.ItemIndicator><Check size={16} strokeWidth={2.6} /></Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
