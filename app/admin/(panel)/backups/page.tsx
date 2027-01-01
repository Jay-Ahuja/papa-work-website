import { ActionButton, ActionDialog } from "@/components/admin/ActionDialog";
import {
  cellClass,
  formatTime,
  headCellClass,
  PageTitle,
  panelClass,
  plainButton,
  primaryButton,
} from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { type BackupKind, listBackups } from "@/lib/admin/backups";
import { createBackupAction, restoreBackupAction } from "../../actions";

const KINDS: Record<BackupKind, string> = {
  daily: "Daily backup",
  manual: "Made by hand",
  "before-restore": "Made just before a restore",
};

export default async function BackupsPage() {
  await requireAdmin();
  const backups = await listBackups();

  return (
    <>
      <PageTitle
        actions={
          <ActionButton action={createBackupAction} className={primaryButton}>
            Back up now
          </ActionButton>
        }
      >
        BACKUPS
      </PageTitle>
      <p className="mb-5 max-w-[70ch]">
        A backup holds every product and category. On Vercel one is made each night, and backups are kept for 30 days.
        Download one now and then to keep a copy of your own.
      </p>
      {backups.length === 0 ? (
        <div className={`${panelClass} p-10 text-center`}>There are no backups yet.</div>
      ) : (
        <div className={panelClass}>
          <table className="w-full border-collapse text-[0.95rem]">
            <thead>
              <tr>
                <th className={headCellClass}>Made</th>
                <th className={`${headCellClass} text-right!`}>Use</th>
              </tr>
            </thead>
            <tbody>
              {backups.map((b) => {
                const time = formatTime(b.createdAt);
                return (
                  <tr key={b.name}>
                    <td className={cellClass}>
                      <span className="font-bold text-ink">{time}</span>
                      <div className="text-[0.85rem] text-slate">{KINDS[b.kind]}</div>
                    </td>
                    <td className={cellClass}>
                      <div className="flex flex-wrap justify-end gap-2">
                        <a href={`/admin/backups/download?name=${encodeURIComponent(b.name)}`} className={plainButton}>
                          Download
                        </a>
                        <ActionDialog
                          trigger="Restore"
                          triggerClass={plainButton}
                          title="GO BACK TO THIS BACKUP?"
                          confirm="Restore backup"
                          danger
                          action={restoreBackupAction.bind(null, b.name)}
                        >
                          All products and categories will go back to how they were on {time}. The way they are now is
                          backed up first, so you can change your mind.
                        </ActionDialog>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
