import "server-only";
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/errors";
import type {
  ParticipantRow,
  PaymentRow,
  PaymentRowStatus,
} from "@/lib/payment/standing";

/**
 * All database access for `payments` and `participants`. Only queries and error
 * translation live here; the rules are in service.server.ts.
 *
 * It runs with the service-role client: the schema gives signed-in users SELECT
 * only, so every write is a "trusted backend operation". That needs the GRANTs in
 * docs/sql/payments-service-role-grants.sql.
 */

export interface PaymentRepo {
  insertPending(a: {
    userId: string;
    reference: string;
    amountKobo: number;
    metadata: Record<string, unknown>;
  }): Promise<PaymentRow>;
  findByReference(reference: string): Promise<PaymentRow | null>;
  listForUser(userId: string): Promise<PaymentRow[]>;
  /**
   * Moves a payment to `to`, but ONLY if it is currently in one of `from`.
   * Returns the updated row, or null when it was not in a `from` state (another
   * request already moved it). This conditional update is what makes settling
   * safe to repeat and safe to run twice at once.
   */
  transition(
    reference: string,
    from: PaymentRowStatus[],
    to: PaymentRowStatus,
    patch?: { verifiedAt?: string | null; metadata?: Record<string, unknown> },
  ): Promise<PaymentRow | null>;
  /** Merges keys into metadata without changing the status. */
  mergeMetadata(reference: string, metadata: Record<string, unknown>): Promise<void>;
  getParticipant(userId: string): Promise<ParticipantRow | null>;
  /** Highest seat number handed out so far (people without a seat are ignored). */
  maxSeat(): Promise<number>;
  /** Creates the participant row. `seat` is null: the seat comes later, with claimSeat. */
  insertParticipant(a: {
    userId: string;
    paymentId: string;
    seat: number | null;
  }): Promise<{ row: ParticipantRow } | { conflict: true }>;
  /**
   * Gives a participant that has NO seat yet the seat number `seat`. Only ever fills an
   * empty seat (`seat_number is null`), so two requests at once can't both seat one person.
   * `conflict` = that number was taken meanwhile (unique violation): pick the next one.
   */
  claimSeat(participantId: string, seat: number): Promise<{ row: ParticipantRow } | { conflict: true } | { already: true }>;
  markDriveAccessGranted(participantId: string): Promise<void>;
}

const PAYMENT_COLUMNS =
  "id, user_id, provider_reference, amount_kobo, payment_status, verified_at, metadata, created_at";
const PARTICIPANT_COLUMNS =
  "id, user_id, enrollment_payment_id, seat_number, participant_status, joined_at, drive_access_granted";

function fail(context: string, error: PostgrestError): never {
  const denied = error.code === "42501";
  console.error(
    `[payment] ${context} failed: ${error.message} (code ${error.code})` +
      (denied
        ? " | service_role has no privilege on this table. Run docs/sql/payments-service-role-grants.sql."
        : ""),
  );
  throw new AppError(
    denied ? "database_permission_denied" : "database_error",
    500,
    "We couldn't process your payment record. Please try again.",
  );
}

export function createPaymentRepo(db: SupabaseClient): PaymentRepo {
  return {
    async insertPending({ userId, reference, amountKobo, metadata }) {
      const { data, error } = await db
        .from("payments")
        .insert({
          user_id: userId,
          provider_reference: reference,
          amount_kobo: amountKobo,
          payment_status: "PENDING",
          metadata,
        })
        .select(PAYMENT_COLUMNS)
        .single();
      if (error) fail("insert payment", error);
      return data as PaymentRow;
    },

    async findByReference(reference) {
      const { data, error } = await db
        .from("payments")
        .select(PAYMENT_COLUMNS)
        .eq("provider_reference", reference)
        .maybeSingle();
      if (error) fail("read payment", error);
      return (data as PaymentRow | null) ?? null;
    },

    async listForUser(userId) {
      const { data, error } = await db
        .from("payments")
        .select(PAYMENT_COLUMNS)
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) fail("list payments", error);
      return (data ?? []) as PaymentRow[];
    },

    async transition(reference, from, to, patch = {}) {
      const update: Record<string, unknown> = {
        payment_status: to,
        updated_at: new Date().toISOString(), // the schema has no updated_at trigger
      };
      if (patch.verifiedAt !== undefined) update.verified_at = patch.verifiedAt;
      if (patch.metadata) update.metadata = patch.metadata;
      const { data, error } = await db
        .from("payments")
        .update(update)
        .eq("provider_reference", reference)
        .in("payment_status", from)
        .select(PAYMENT_COLUMNS);
      if (error) fail("update payment", error);
      return (data?.[0] as PaymentRow | undefined) ?? null;
    },

    async mergeMetadata(reference, metadata) {
      const current = await this.findByReference(reference);
      if (!current) return;
      const { error } = await db
        .from("payments")
        .update({
          metadata: { ...current.metadata, ...metadata },
          updated_at: new Date().toISOString(),
        })
        .eq("provider_reference", reference);
      if (error) fail("update payment metadata", error);
    },

    async getParticipant(userId) {
      const { data, error } = await db
        .from("participants")
        .select(PARTICIPANT_COLUMNS)
        .eq("user_id", userId)
        .maybeSingle();
      if (error) fail("read participant", error);
      return (data as ParticipantRow | null) ?? null;
    },

    async markDriveAccessGranted(participantId) {
      const { error } = await db
        .from("participants")
        .update({ drive_access_granted: true })
        .eq("id", participantId)
        .eq("drive_access_granted", false);
      if (error) fail("mark Drive access granted", error);
    },

    async maxSeat() {
      const { data, error } = await db
        .from("participants")
        .select("seat_number")
        .not("seat_number", "is", null)
        .order("seat_number", { ascending: false })
        .limit(1);
      if (error) fail("read highest seat", error);
      return (data?.[0]?.seat_number as number | undefined) ?? 0;
    },

    async claimSeat(participantId, seat) {
      const { data, error } = await db
        .from("participants")
        .update({ seat_number: seat })
        .eq("id", participantId)
        .is("seat_number", null)
        .select(PARTICIPANT_COLUMNS);
      if (error) {
        if (error.code === "23505") return { conflict: true as const };
        fail("claim seat", error);
      }
      const row = data?.[0] as ParticipantRow | undefined;
      return row ? { row } : { already: true as const };
    },

    async insertParticipant({ userId, paymentId, seat }) {
      const { data, error } = await db
        .from("participants")
        .insert({
          user_id: userId,
          enrollment_payment_id: paymentId,
          seat_number: seat,
          participant_status: "ACTIVE",
          drive_access_granted: false,
        })
        .select(PARTICIPANT_COLUMNS)
        .single();
      if (error) {
        if (error.code === "23505") return { conflict: true as const }; // unique violation
        fail("insert participant", error);
      }
      return { row: data as ParticipantRow };
    },
  };
}
