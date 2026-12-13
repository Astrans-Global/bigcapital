/**
 * Supplier credit/debit notes and bill disallowed VAT.
 *
 * `vendor_credits.note_kind` is `credit` (stock return, current behaviour)
 * or `debit` (bill adjustment, no stock).
 *
 * `vendor_credit_vat_records` snapshots VAT when the note is opened, the
 * same way `bill_vat_records` snapshots an opened bill. Draft notes and
 * notes opened before this column existed have no row; the VAT Schedule
 * flags those instead of inventing a figure.
 *
 * `bills.disallowed_vat_amount` is an optional amount the accountant can
 * exclude from claimable input VAT. Default 0.
 */
exports.up = async function (knex) {
  const hasKind = await knex.schema.hasColumn('vendor_credits', 'note_kind');
  if (!hasKind) {
    await knex.schema.alterTable('vendor_credits', (table) => {
      table.string('note_kind', 16).notNullable().defaultTo('credit');
    });
  }

  const hasDisallowed = await knex.schema.hasColumn(
    'bills',
    'disallowed_vat_amount',
  );
  if (!hasDisallowed) {
    await knex.schema.alterTable('bills', (table) => {
      table.decimal('disallowed_vat_amount', 13, 2).notNullable().defaultTo(0);
    });
  }

  const hasVat = await knex.schema.hasTable('vendor_credit_vat_records');
  if (!hasVat) {
    await knex.schema.createTable('vendor_credit_vat_records', (table) => {
      table.increments();

      table
        .integer('vendor_credit_id')
        .unsigned()
        .notNullable()
        .unique()
        .references('id')
        .inTable('vendor_credits')
        .onDelete('CASCADE');

      table.string('vendor_credit_number', 255).nullable();
      table.date('vendor_credit_date').notNullable();
      table.integer('vendor_id').unsigned().notNullable();
      table.string('note_kind', 16).notNullable().defaultTo('credit');
      table.string('original_bill_no', 255).nullable();

      table.decimal('vat_rate_percent', 5, 2).notNullable().defaultTo(0);
      table.decimal('taxable_amount', 13, 2).notNullable().defaultTo(0);
      table.decimal('vat_amount', 13, 2).notNullable().defaultTo(0);

      table.timestamps();
      table.index(['vendor_credit_date']);
      table.index(['vendor_id']);
    });
  }
};

exports.down = async function (knex) {
  await knex.schema.dropTableIfExists('vendor_credit_vat_records');

  const hasKind = await knex.schema.hasColumn('vendor_credits', 'note_kind');
  if (hasKind) {
    await knex.schema.alterTable('vendor_credits', (table) => {
      table.dropColumn('note_kind');
    });
  }

  const hasDisallowed = await knex.schema.hasColumn(
    'bills',
    'disallowed_vat_amount',
  );
  if (hasDisallowed) {
    await knex.schema.alterTable('bills', (table) => {
      table.dropColumn('disallowed_vat_amount');
    });
  }
};
