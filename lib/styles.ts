// ============================================================================
// Shared ClassNames
// ============================================================================

/** Consistent styling for form field labels across the app */
export const LABEL_CX =
  ' text-[12px] font-medium uppercase tracking-[0.04em] text-foreground-muted pointer-events-none'

/** Consistent styling for form inputs across the app */
export const INPUT_CX =
  'w-full bg-surface border border-border hover:border-rock-blue rounded-xl px-4 py-2.5 h-auto min-h-[44px] focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:border-primary focus-visible:bg-surface aria-invalid:border-destructive aria-invalid:hover:border-destructive aria-invalid:focus-visible:border-destructive aria-invalid:focus-visible:ring-destructive/25 transition-all duration-200 font-sans text-sm text-foreground placeholder:text-foreground-muted'

/** Consistent styling for tabs triggers (like in OrgTabs) */
export const TAB_TRIGGER_CX =
  'rounded-none border-0 border-b-2 border-transparent data-[state=active]:border-b-primary data-[state=active]:text-primary data-[state=active]:font-semibold data-[state=active]:shadow-none text-foreground-muted font-medium tracking-tight pb-3.5 px-1 bg-transparent! hover:text-primary transition-colors cursor-pointer text-sm'
