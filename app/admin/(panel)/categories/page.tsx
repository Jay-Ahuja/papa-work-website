import Link from "next/link";
import { ActionDialog } from "@/components/admin/ActionDialog";
import {
  cellClass,
  headCellClass,
  inputClass,
  PageTitle,
  panelClass,
  plainButton,
  plural,
  primaryButton,
  quietDangerButton,
} from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { type AdminCategory, listCategories } from "@/lib/admin/categories";
import { LIMITS } from "@/lib/admin/fields";
import { addCategoryAction, mergeCategoryAction, removeCategoryAction, renameCategoryAction } from "../../actions";

async function add(form: FormData) {
  "use server";
  return addCategoryAction(String(form.get("name")));
}
async function rename(id: number, form: FormData) {
  "use server";
  return renameCategoryAction(id, String(form.get("name")));
}
async function merge(id: number, form: FormData) {
  "use server";
  return mergeCategoryAction(id, Number(form.get("into")));
}

function NameField({ value }: { value?: string }) {
  return (
    <label className="block font-bold text-ink">
      Name
      <input
        name="name"
        defaultValue={value}
        maxLength={LIMITS.category}
        autoComplete="off"
        autoFocus
        className={`${inputClass} mt-1 font-normal`}
      />
    </label>
  );
}

const describe = (c: AdminCategory) =>
  [
    plural(c.published, "product"),
    c.drafts > 0 && plural(c.drafts, "draft"),
    c.deleted > 0 && `${c.deleted.toLocaleString("en-US")} deleted`,
  ]
    .filter(Boolean)
    .join(", ");

export default async function CategoriesPage() {
  await requireAdmin();
  const categories = await listCategories();

  return (
    <>
      <PageTitle
        actions={
          <ActionDialog
            trigger="+ Add category"
            triggerClass={primaryButton}
            title="ADD A CATEGORY"
            confirm="Add category"
            action={add}
          >
            <NameField />
            <p className="mt-2 text-[0.85rem] text-slate">It appears in the shop once it has a published product.</p>
          </ActionDialog>
        }
      >
        CATEGORIES
      </PageTitle>

      <div className={panelClass}>
        <table className="w-full border-collapse text-[0.95rem]">
          <thead>
            <tr>
              <th className={headCellClass}>Category</th>
              <th className={`${headCellClass} text-right!`}>Change</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => {
              const empty = c.published + c.drafts + c.deleted === 0;
              return (
                <tr key={c.id}>
                  <td className={cellClass}>
                    <Link href={`/admin?category=${c.id}`} className="font-bold text-ink hover:text-brand">
                      {c.name}
                    </Link>
                    <div className="text-[0.85rem] text-slate">{describe(c)}</div>
                  </td>
                  <td className={cellClass}>
                    <div className="flex flex-wrap justify-end gap-2">
                      <ActionDialog
                        trigger="Rename"
                        triggerLabel={`Rename ${c.name}`}
                        triggerClass={plainButton}
                        title={`RENAME ${c.name.toUpperCase()}`}
                        confirm="Rename"
                        action={rename.bind(null, c.id)}
                      >
                        <NameField value={c.name} />
                        <p className="mt-2 text-[0.85rem] text-slate">
                          Links to the old name will lead to the new one. The category tiles on the home page keep their
                          own text.
                        </p>
                      </ActionDialog>
                      {empty ? (
                        <ActionDialog
                          trigger="Remove"
                          triggerLabel={`Remove ${c.name}`}
                          triggerClass={quietDangerButton}
                          title={`REMOVE ${c.name.toUpperCase()}?`}
                          confirm="Remove category"
                          danger
                          action={removeCategoryAction.bind(null, c.id)}
                        >
                          It has no products. This can't be undone, but you can add it again.
                        </ActionDialog>
                      ) : (
                        <ActionDialog
                          trigger="Merge"
                          triggerLabel={`Merge ${c.name}`}
                          triggerClass={plainButton}
                          title={`MERGE ${c.name.toUpperCase()}`}
                          confirm="Merge categories"
                          action={merge.bind(null, c.id)}
                        >
                          <label className="block font-bold text-ink">
                            Move everything into
                            <select name="into" defaultValue="" required className={`${inputClass} mt-1 font-normal`}>
                              <option value="" disabled>
                                Choose a category
                              </option>
                              {categories
                                .filter((other) => other.id !== c.id)
                                .map((other) => (
                                  <option key={other.id} value={other.id}>
                                    {other.name}
                                  </option>
                                ))}
                            </select>
                          </label>
                          <p className="mt-2 text-[0.85rem] text-slate">
                            {describe(c)} will move, and {c.name} will be removed. There's no undo button for this, but
                            you can go back to an earlier backup.
                          </p>
                        </ActionDialog>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
