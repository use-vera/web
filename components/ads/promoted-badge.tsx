/** The same small pill the posters use: says it's paid for, no more. */
const PromotedBadge = ({ colours }: { colours?: { bg: string; fg: string } }) => (
  <span
    className="flex h-7 shrink-0 items-center rounded-full bg-foreground px-3 text-xs font-bold text-background"
    style={colours ? { backgroundColor: colours.bg, color: colours.fg } : undefined}
  >
    Promoted
  </span>
);

export default PromotedBadge;
