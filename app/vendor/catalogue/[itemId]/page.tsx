"use client";

import {
  DESK,
  EmptyState,
  PageHeader,
} from "@/components/organizer/organizer-primitives";
import { LinkButton } from "@/components/organizer/vendors/vendor-ui";
import { ItemForm } from "@/components/vendor/item-form";
import { useMyShop } from "@/lib/hooks/use-vendors";
import { ShoppingBag } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

const EditItemPage = () => {
  const { itemId } = useParams<{ itemId: string }>();
  const router = useRouter();
  const shop = useMyShop();
  const item = shop.data?.items.find((entry) => entry.id === itemId);
  return (
    <div className={DESK}>
      <PageHeader
        lead="edit"
        accent={item ? `${item.name.toLowerCase()}.` : "item."}
        back={{ href: "/vendor/catalogue", label: "Catalogue" }}
      />
      {item ? (
        <ItemForm
          key={item.id}
          item={item}
          onSaved={() => {
            toast.success("Item saved");
            router.push("/vendor/catalogue");
          }}
        />
      ) : shop.data ? (
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title="item not found"
          description="It may have been removed from your catalogue."
          action={
            <LinkButton href="/vendor/catalogue">
              Back to your catalogue
            </LinkButton>
          }
        />
      ) : null}
    </div>
  );
};

export default EditItemPage;
