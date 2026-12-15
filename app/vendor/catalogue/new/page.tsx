"use client";

import { DESK, PageHeader } from "@/components/organizer/organizer-primitives";
import { ItemForm } from "@/components/vendor/item-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

const NewItemPage = () => {
  const router = useRouter();
  return (
    <div className={DESK}>
      <PageHeader
        lead="add an"
        accent="item."
        back={{ href: "/vendor/catalogue", label: "Catalogue" }}
      />
      <ItemForm
        onSaved={() => {
          toast.success("Added to your catalogue");
          router.push("/vendor/catalogue");
        }}
      />
    </div>
  );
};

export default NewItemPage;
