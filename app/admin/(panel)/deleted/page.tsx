import { ActionButton, ActionDialog } from "@/components/admin/ActionDialog";
import {
  cellClass,
  formatTime,
  headCellClass,
  PageTitle,
  panelClass,
  plainButton,
  quietDangerButton,
  Thumbnail,
} from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { listDeletedProducts } from "@/lib/admin/products";
import { eraseProductAction, restoreProductAction } from "../../actions";

export default async function DeletedPage() {
  await requireAdmin();
  const products = await listDeletedProducts();

  return (
    <>
      <PageTitle>DELETED PRODUCTS</PageTitle>
      {products.length === 0 ? (
        <div className={`${panelClass} p-10 text-center`}>
          Nothing here. Products you delete can be restored from this page.
        </div>
      ) : (
        <div className={panelClass}>
          <table className="w-full border-collapse text-[0.95rem]">
            <thead>
              <tr>
                <th className={`${headCellClass} w-[88px] max-md:hidden`}>Photo</th>
                <th className={headCellClass}>Product</th>
                <th className={`${headCellClass} text-right!`}>Change</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td className={`${cellClass} max-md:hidden`}>
                    <Thumbnail url={p.photoUrl} />
                  </td>
                  <td className={cellClass}>
                    <span className="font-bold text-ink">{p.name}</span>
                    <div className="text-[0.8rem] text-slate">
                      SKU {p.sku} · {p.category}
                    </div>
                    <div className="text-[0.8rem] text-slate">Deleted {formatTime(p.deletedAt!)}</div>
                  </td>
                  <td className={cellClass}>
                    <div className="flex flex-wrap justify-end gap-2">
                      <ActionButton
                        action={restoreProductAction.bind(null, p.id)}
                        className={plainButton}
                        label={`Restore ${p.name}`}
                      >
                        Restore
                      </ActionButton>
                      <ActionDialog
                        trigger="Erase"
                        triggerLabel={`Erase ${p.name}`}
                        triggerClass={quietDangerButton}
                        title="ERASE FOR GOOD?"
                        confirm="Erase product"
                        danger
                        action={eraseProductAction.bind(null, p.id)}
                      >
                        {p.name} will be gone from this list. Only an earlier backup could bring it back.
                      </ActionDialog>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
