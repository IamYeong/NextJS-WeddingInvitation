import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { Invitation } from "@/server/domain/invitation/entity/Invitation";
import type { InvitationRepository } from "@/server/domain/invitation/repository/InvitationRepository";

export class SqliteInvitationRepository implements InvitationRepository {
  private readonly db: DatabaseSync;

  constructor(path: string) {
    mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec("CREATE TABLE IF NOT EXISTS invitation (id INTEGER PRIMARY KEY CHECK (id = 1), value TEXT NOT NULL)");
  }

  async getPublished(): Promise<Invitation | null> {
    const row = this.db.prepare("SELECT value FROM invitation WHERE id = 1").get() as { value: string } | undefined;
    return row ? JSON.parse(row.value) as Invitation : null;
  }

  async publish(invitation: Invitation): Promise<void> {
    this.db.prepare("INSERT INTO invitation (id, value) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET value = excluded.value").run(JSON.stringify(invitation));
  }
}
