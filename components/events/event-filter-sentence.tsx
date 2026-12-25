"use client";

import { POSTER_TONES, type PosterTone } from "@/components/vera/event-poster";
import { getCategoryIcon } from "@/lib/category-icons";
import {
  type CategoryApi,
  type EventCountryApi,
  type EventListQuery,
} from "@/lib/types/event";
import { cn } from "@/lib/utils";
import { Popover } from "@base-ui/react/popover";
import { ChevronDown, LayoutGrid, LocateFixed, X, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

type When = NonNullable<EventListQuery["filter"]>;
type Price = NonNullable<EventListQuery["ticketType"]>;

export interface EventFilters {
  category: string | null;
  when: When;
  /** One day, YYYY-MM-DD. Takes over from `when`. */
  date: string | null;
  price: Price;
  city: string | null;
}

export const NO_FILTERS: EventFilters = {
  category: null,
  when: "upcoming",
  date: null,
  price: "all",
  city: null,
};

const WHEN_WORDS: { value: When; label: string }[] = [
  { value: "upcoming", label: "any day" },
  { value: "tonight", label: "tonight" },
  { value: "weekend", label: "this weekend" },
  { value: "this-week", label: "this week" },
  { value: "this-month", label: "this month" },
];

const PRICE_WORDS: { value: Price; label: string }[] = [
  { value: "all", label: "any price" },
  { value: "free", label: "free" },
  { value: "paid", label: "paid" },
];

const wordFor = <T,>(words: { value: T; label: string }[], value: T) =>
  words.find((word) => word.value === value)?.label ?? "";

const dayWords = (dateKey: string) => {
  const [year, month, day] = dateKey.split("-").map(Number);
  const label = new Date(year, month - 1, day).toLocaleDateString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return `on ${label.toLowerCase()}`;
};

const todayKey = () => new Intl.DateTimeFormat("en-CA").format(new Date());

interface WordProps {
  /** What this word decides, for screen readers. */
  name: string;
  label: string;
  /** Colour means it's narrowing the list. */
  on: boolean;
  tone: PosterTone;
  wide?: boolean;
  children: (close: () => void) => ReactNode;
}

/** A word in the sentence that opens its choices. */
const Word = ({ name, label, on, tone, wide, children }: WordProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label={`${name}: ${label}`}
        style={on ? { backgroundColor: POSTER_TONES[tone].bg, color: POSTER_TONES[tone].fg } : undefined}
        className={cn(
          "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-2xl px-3.5 py-1 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
          !on && "bg-secondary hover:bg-border",
        )}
      >
        {label}
        <ChevronDown
          aria-hidden="true"
          strokeWidth={2.75}
          className={cn("h-[0.7em] w-[0.7em] shrink-0 transition-transform", open && "rotate-180")}
        />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          align="start"
          sideOffset={8}
          collisionPadding={16}
          className="z-50 outline-none"
        >
          <Popover.Popup
            aria-label={name}
            /* Lets a long list scroll by wheel while Lenis runs the page. */
            data-lenis-prevent
            className={cn(
              "dark max-h-[min(var(--available-height),480px)] origin-[var(--transform-origin)] overflow-y-auto rounded-3xl bg-secondary p-2 text-foreground outline-none transition-[transform,opacity] data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
              wide ? "w-[min(440px,calc(100vw-32px))]" : "w-64",
            )}
          >
            {children(() => setOpen(false))}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
};

interface ChoiceProps {
  label: string;
  chosen: boolean;
  tone: PosterTone;
  icon?: LucideIcon;
  onChoose: () => void;
}

const Choice = ({ label, chosen, tone, icon: Icon, onChoose }: ChoiceProps) => (
  <button
    type="button"
    aria-pressed={chosen}
    onClick={onChoose}
    style={chosen ? { backgroundColor: POSTER_TONES[tone].bg, color: POSTER_TONES[tone].fg } : undefined}
    className={cn(
      "flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-2xl px-3.5 py-2 text-left text-[15px] font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground",
      !chosen && "hover:bg-foreground/10",
    )}
  >
    {Icon ? <Icon aria-hidden="true" className="h-4 w-4 shrink-0" /> : null}
    {label}
  </button>
);

interface NearMe {
  status: "pending" | "granted" | "denied";
  /** Undefined until they've loaded. */
  count?: number;
  onLocate: () => void;
}

/** Where "near you" is turned on, since the section itself only shows once it has events. */
const NearMeChoice = ({ status, count, onLocate }: NearMe) => {
  const [asked, setAsked] = useState(false);
  const answer =
    status === "granted" && count !== undefined
      ? count
        ? `${count} within 25 km, shown on the page`
        : "Nothing within 25 km of you yet"
      : status === "denied" && asked
        ? "Your browser is blocking location. Allow it for this site, then try again."
        : null;

  return (
    <>
      {status === "denied" ? (
        <Choice
          label="use my location"
          chosen={false}
          tone="blue"
          icon={LocateFixed}
          onChoose={() => {
            setAsked(true);
            onLocate();
          }}
        />
      ) : null}
      <p aria-live="polite" className="px-3.5 text-[13px] leading-snug text-muted-foreground not-empty:py-2">
        {answer}
      </p>
    </>
  );
};

interface EventFilterSentenceProps {
  filters: EventFilters;
  onChange: (filters: EventFilters) => void;
  categories: CategoryApi[];
  cities: EventCountryApi[];
  near: NearMe;
  /** Whether anything is narrowed, so there's something to undo. */
  filtered: boolean;
}

/**
 * The events page's filters as one sentence: "show me music, this weekend,
 * free, in lagos." Each word opens its own choices, and only the words you've
 * changed are coloured.
 */
const EventFilterSentence = ({
  filters,
  onChange,
  categories,
  cities,
  near,
  filtered,
}: EventFilterSentenceProps) => {
  const { category, when, date, price, city } = filters;
  const scene = categories.find((item) => item._id === category)?.name.toLowerCase();

  return (
    <div
      role="group"
      aria-label="Filter events"
      className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[clamp(21px,2.3vw,30px)] leading-tight font-extrabold tracking-[-0.035em]"
    >
      <span>show me</span>
      <Word name="Scene" label={scene ?? "everything"} on={Boolean(category)} tone="pink" wide>
        {(close) => {
          const choose = (next: string | null) => {
            onChange({ ...filters, category: next });
            close();
          };
          return (
            <div className="grid grid-cols-2 gap-1">
              <Choice label="everything" chosen={!category} tone="pink" icon={LayoutGrid} onChoose={() => choose(null)} />
              {categories.map((item) => (
                <Choice
                  key={item._id}
                  label={item.name.toLowerCase()}
                  chosen={category === item._id}
                  tone="pink"
                  icon={getCategoryIcon(item.iconKey)}
                  onChoose={() => choose(item._id)}
                />
              ))}
            </div>
          );
        }}
      </Word>
      <Word
        name="When"
        label={date ? dayWords(date) : wordFor(WHEN_WORDS, when)}
        on={Boolean(date) || when !== "upcoming"}
        tone="yellow"
      >
        {(close) => (
          <>
            {WHEN_WORDS.map((word) => (
              <Choice
                key={word.value}
                label={word.label}
                chosen={!date && when === word.value}
                tone="yellow"
                onChoose={() => {
                  onChange({ ...filters, when: word.value, date: null });
                  close();
                }}
              />
            ))}
            <label className="mt-1 flex flex-col gap-1.5 px-3.5 pt-2 pb-2.5 text-[13px] font-semibold text-muted-foreground">
              or pick a day
              <input
                type="date"
                min={todayKey()}
                value={date ?? ""}
                onChange={(event) =>
                  onChange({ ...filters, when: "upcoming", date: event.target.value || null })
                }
                className="h-11 w-full cursor-pointer rounded-xl bg-background px-3 text-[15px] font-semibold text-foreground [color-scheme:dark] focus-visible:outline-2 focus-visible:outline-foreground"
              />
            </label>
          </>
        )}
      </Word>
      <Word name="Price" label={wordFor(PRICE_WORDS, price)} on={price !== "all"} tone="green">
        {(close) =>
          PRICE_WORDS.map((word) => (
            <Choice
              key={word.value}
              label={word.label}
              chosen={price === word.value}
              tone="green"
              onChoose={() => {
                onChange({ ...filters, price: word.value });
                close();
              }}
            />
          ))
        }
      </Word>
      <span className="flex items-center gap-2.5">
        in
        <Word name="City" label={city?.toLowerCase() ?? "any city"} on={Boolean(city)} tone="blue">
          {(close) => {
            const choose = (next: string | null) => {
              onChange({ ...filters, city: next });
              close();
            };
            return (
              <>
                <Choice label="any city" chosen={!city} tone="blue" onChoose={() => choose(null)} />
                {cities.map((item) => (
                  <Choice
                    key={item.country}
                    label={item.country.toLowerCase()}
                    chosen={city === item.country}
                    tone="blue"
                    onChoose={() => choose(item.country)}
                  />
                ))}
                <NearMeChoice {...near} />
              </>
            );
          }}
        </Word>
      </span>
      {filtered ? (
        <button
          type="button"
          onClick={() => onChange(NO_FILTERS)}
          className="flex h-11 cursor-pointer items-center gap-1.5 rounded-2xl px-2 text-[15px] font-semibold tracking-normal text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground"
        >
          <X aria-hidden="true" className="h-4 w-4" />
          Clear
        </button>
      ) : null}
    </div>
  );
};

export default EventFilterSentence;
