import { formatKobo } from "@/lib/format-currency";
import { type PayLine } from "@/lib/pricing";

/** What's being paid for and the two fees, line by line. */
export const PriceLines = ({ lines }: { lines: PayLine[] }) => (
  <dl className="flex flex-col gap-2 text-[13px]">
    {lines.map((line) => (
      <div key={line.label} className="flex items-baseline justify-between gap-4">
        <dt className="text-muted-foreground">{line.label}</dt>
        <dd className="font-semibold tabular-nums">
          {line.includedKobo ? `${formatKobo(line.includedKobo)} included` : formatKobo(line.amountKobo)}
        </dd>
      </div>
    ))}
  </dl>
);
