import { pageToDetails, toNaira } from "@/lib/api/v2/events";
import type { MarketListingV2, PageEditorV2, PageV2, PublicPageV2 } from "@/lib/api/v2/types";
import type {
  EventPageApi,
  EventPageEditorState,
  PageBlock,
  PageTheme,
  PublicEventPage,
} from "@/lib/types/event-page";

const toBlocks = (blocks: PageV2["blocks"]): PageBlock[] =>
  blocks.map((block) => ({
    id: block.id,
    type: block.type as PageBlock["type"],
    props: block.props ?? {},
  }));

/* v2 checks theme values against the same lists the web offers. */
const toTheme = (theme: PageV2["theme"]): PageTheme => theme as PageTheme;

export const toPublicPage = (page: PublicPageV2, market: MarketListingV2[]): PublicEventPage => {
  const details = pageToDetails(page.event);
  const forSale = market.filter((listing) => !listing.mine);
  return {
    canonicalSlug: page.canonicalSlug,
    redirected: page.redirected,
    theme: toTheme(page.theme),
    seo: page.seo,
    blocks: toBlocks(page.blocks),
    event: details.event,
    ratings: details.ratings,
    resale: {
      enabled: page.event.event.resale.enabled,
      listingCount: forSale.length,
      fromPriceNaira: forSale.length
        ? toNaira(Math.min(...forSale.map((listing) => listing.buyerPaysKobo)))
        : null,
    },
  };
};

/** The builder's page. v2 keys a page by its event, so that's its id too. */
export const toEditorPage = (eventId: string, page: PageV2): EventPageApi => ({
  _id: eventId,
  eventId,
  slug: page.slug,
  previousSlugs: page.previousSlugs,
  theme: toTheme(page.theme),
  blocks: toBlocks(page.blocks),
  status: page.status,
  seo: page.seo,
  publishedAt: page.publishedAt,
  updatedAt: page.updatedAt ?? "",
});

export const toEditorState = (eventId: string, editor: PageEditorV2): EventPageEditorState => ({
  page: editor.page ? toEditorPage(eventId, editor.page) : null,
  suggestedSlug: editor.suggestedSlug,
  starterBlocks: editor.starterBlocks ? toBlocks(editor.starterBlocks) : null,
});
