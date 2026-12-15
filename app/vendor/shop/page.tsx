"use client";

import { DESK, PageHeader } from "@/components/organizer/organizer-primitives";
import { ShopForm } from "@/components/vendor/shop-form";
import { useMyShop } from "@/lib/hooks/use-vendors";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

/* Editing the shop; the gate makes sure there is one. */
const EditShopPage = () => {
  const router = useRouter();
  const shop = useMyShop();
  return (
    <div className={DESK}>
      <PageHeader
        lead="edit your"
        accent="shop."
        back={{ href: "/vendor", label: "Shop" }}
      />
      {shop.data ? (
        <ShopForm
          vendor={shop.data.vendor}
          submitLabel="Save changes"
          onSaved={() => {
            toast.success("Shop saved");
            router.push("/vendor");
          }}
        />
      ) : null}
    </div>
  );
};

export default EditShopPage;
