/**
 * Saved choices for the monthly RD reports.
 * These tables do not post journals and do not change invoices, bills,
 * or payments. Deleting a source row drops the saved choice with it.
 */
exports.up = async function (knex) {
  const hasMaps = await knex.schema.hasTable('rd_item_template_maps');
  if (!hasMaps) {
    await knex.schema.createTable('rd_item_template_maps', (table) => {
      table.increments();
      table
        .integer('item_id')
        .unsigned()
        .notNullable()
        .unique()
        .references('id')
        .inTable('items')
        .onDelete('CASCADE');
      table.string('template_row_key', 255).nullable();
      table.boolean('skipped').notNullable().defaultTo(false);
      table.timestamps();
    });
  }

  const hasAreas = await knex.schema.hasTable('rd_area_settings');
  if (!hasAreas) {
    await knex.schema.createTable('rd_area_settings', (table) => {
      table.increments();
      table
        .integer('area_id')
        .unsigned()
        .notNullable()
        .unique()
        .references('id')
        .inTable('customer_areas')
        .onDelete('CASCADE');
      table.string('sales_person_name', 255).nullable();
      table.string('distributor_name', 255).nullable();
      table.string('block_title', 255).nullable();
      table.timestamps();
    });
  }

  const hasPicks = await knex.schema.hasTable('rd_primary_grn_picks');
  if (!hasPicks) {
    await knex.schema.createTable('rd_primary_grn_picks', (table) => {
      table.increments();
      table
        .integer('bill_id')
        .unsigned()
        .notNullable()
        .unique()
        .references('id')
        .inTable('bills')
        .onDelete('CASCADE');
      table
        .integer('area_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('customer_areas')
        .onDelete('CASCADE');
      table.timestamps();
      table.index(['area_id']);
    });
  }

  const hasBanks = await knex.schema.hasTable('rd_bank_labels');
  if (!hasBanks) {
    await knex.schema.createTable('rd_bank_labels', (table) => {
      table.increments();
      table
        .integer('account_id')
        .unsigned()
        .notNullable()
        .unique()
        .references('id')
        .inTable('accounts')
        .onDelete('CASCADE');
      table.string('short_name', 64).nullable();
      table.timestamps();
    });
  }

  const hasBuckets = await knex.schema.hasTable('rd_subcategory_buckets');
  if (!hasBuckets) {
    await knex.schema.createTable('rd_subcategory_buckets', (table) => {
      table.increments();
      table
        .integer('subcategory_id')
        .unsigned()
        .notNullable()
        .unique()
        .references('id')
        .inTable('items_subcategories')
        .onDelete('CASCADE');
      table.string('bucket', 32).notNullable();
      table.timestamps();
    });
  }

  const hasFiles = await knex.schema.hasTable('rd_report_templates');
  if (!hasFiles) {
    await knex.schema.createTable('rd_report_templates', (table) => {
      table.increments();
      table.string('kind', 32).notNullable().unique();
      table.string('filename', 255).notNullable();
      table.specificType('content', 'LONGTEXT').notNullable();
      table.timestamps();
    });
  }
};

exports.down = async function (knex) {
  await knex.schema.dropTableIfExists('rd_report_templates');
  await knex.schema.dropTableIfExists('rd_subcategory_buckets');
  await knex.schema.dropTableIfExists('rd_bank_labels');
  await knex.schema.dropTableIfExists('rd_primary_grn_picks');
  await knex.schema.dropTableIfExists('rd_area_settings');
  await knex.schema.dropTableIfExists('rd_item_template_maps');
};
