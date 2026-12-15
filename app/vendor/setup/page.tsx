"use client";

import { DESK, PageHeader } from "@/components/organizer/organizer-primitives";
import { ShopForm } from "@/components/vendor/shop-form";
import { Skeleton } from "@/components/ui/skeleton";
import { useMyShop } from "@/lib/hooks/use-vendors";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

const SetupPage = () => {
  const router = useRouter();
  const shop = useMyShop();
  return (
    <div className={DESK}>
      <PageHeader
        lead="set up your"
        accent="shop."
        description="Tell organisers who you are and what you sell. You can change any of it later."
      />
      {shop.isLoading ? (
        <Skeleton className="h-96 w-full rounded-[28px]" />
      ) : (
        <ShopForm
          vendor={shop.data?.vendor}
          submitLabel={shop.data ? "Save changes" : "Create my shop"}
          onSaved={() => {
            toast.success(
              shop.data
                ? "Shop saved"
                : "Your shop is ready. Now add what you sell.",
            );
            router.push(shop.data ? "/vendor" : "/vendor/catalogue/new");
          }}
        />
      )}
    </div>
  );
};

export default SetupPage;
