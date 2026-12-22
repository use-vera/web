import { buttonVariants } from "@/components/ui/button";
import { formatKobo } from "@/lib/format-currency";
import { type SoldSale } from "@/lib/sold-sale";
import Link from "next/link";

/** What the seller sees once their ticket is someone else's. */
export const SoldTicket = ({ sale }: { sale: SoldSale }) => (
  <div className="flex flex-col items-start gap-5 py-6">
    <h1 className="text-[clamp(40px,6vw,64px)] leading-[0.95] font-extrabold tracking-[-0.04em]">
      sold for <span className="text-primary tabular-nums">{formatKobo(sale.amountKobo)}.</span>
    </h1>
    <p className="max-w-md text-base leading-relaxed text-pretty text-muted-foreground">
      Your ticket{sale.eventName ? ` for ${sale.eventName}` : ""} now belongs to {sale.buyerName || "the buyer"}. Your old
      code no longer works, and the money is yours once the event is over.
    </p>
    <Link href="/account/tickets" className={buttonVariants({ variant: "ink" })}>
      Back to your tickets
    </Link>
  </div>
);
