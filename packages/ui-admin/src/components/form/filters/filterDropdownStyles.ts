export const compactFilterDropdownStyles = {
  trigger:
    "flex h-8 w-full min-w-0 items-center justify-between gap-1.5 rounded-md border border-gray-300 px-2.5 py-1 text-[13px] leading-5 text-gray-700 shadow-none has-[>svg]:px-2.5",
  panel: "absolute z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-lg p-1 shadow-lg",
  option: "flex min-h-7 items-center rounded px-2 py-1 hover:bg-gray-50 [&>label]:w-full",
  checkboxLabel: "text-xs font-normal text-gray-700",
  chevron: "size-3.5 text-gray-400",
} as const;
