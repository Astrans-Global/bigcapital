// @ts-nocheck
import React from 'react';
import { FormattedMessage as T } from '@/components';
import { Features } from '@/constants/features';
import {
  SaleInvoiceAction,
  SaleEstimateAction,
  AbilitySubject,
  SaleReceiptAction,
  CustomerAction,
  PaymentReceiveAction,
  BillAction,
  VendorAction,
  PaymentMadeAction,
  AccountAction,
  ManualJournalAction,
  ExpenseAction,
  ItemAction,
  InventoryAdjustmentAction,
  CashflowAction,
  TaxRateAction,
  ReportsAction,
} from './abilityOption';

const report = (ability) => ({
  subject: AbilitySubject.Report,
  ability,
});

export const homepageSections = [
  {
    sectionTitle: 'Sales',
    shortcuts: [
      {
        title: 'Quotations',
        description: 'Prepare a quotation before it becomes an invoice.',
        link: '/quotations',
        icon: 'file-alt',
        subject: AbilitySubject.Estimate,
        ability: SaleEstimateAction.View,
      },
      {
        title: <T id={'sales_estimates'} />,
        description: <T id={'manage_your_sales_estimates_to_create_quotes'} />,
        link: '/estimates',
        icon: 'file-alt',
        subject: AbilitySubject.Estimate,
        ability: SaleEstimateAction.View,
      },
      {
        title: <T id={'sales_invoices'} />,
        description: <T id={'tracking_sales_invoices_with_your_customers'} />,
        link: '/invoices',
        icon: 'receipt-24',
        subject: AbilitySubject.Invoice,
        ability: SaleInvoiceAction.View,
      },
      {
        title: <T id={'sidebar.delivery_prep'} />,
        description: 'See invoices that are ready to go out for delivery.',
        link: '/delivery-prep',
        icon: 'arrow-forward-24',
        subject: AbilitySubject.Invoice,
        ability: SaleInvoiceAction.View,
      },
      {
        title: <T id={'sales_receipts'} />,
        description: <T id={'manage_sales_receipts_for_sales_that_get_paid'} />,
        link: '/receipts',
        icon: 'receipt-24',
        subject: AbilitySubject.Receipt,
        ability: SaleReceiptAction.View,
      },
      {
        title: <T id={'sidebar.credit_notes'} />,
        description: 'Credit notes issued to customers.',
        link: '/credit-notes',
        icon: 'arrow-back-24',
      },
      {
        title: <T id={'customers_payments'} />,
        description: (
          <T id={'manage_payment_transactions_from_your_customers'} />
        ),
        link: '/payments-received',
        icon: 'credit-card',
        subject: AbilitySubject.PaymentReceive,
        ability: PaymentReceiveAction.View,
      },
      {
        title: <T id={'cash_in_hand'} />,
        description: 'Cash collected that has not been deposited yet.',
        link: '/cash-in-hand',
        icon: 'account-balance',
        subject: AbilitySubject.PaymentReceive,
        ability: PaymentReceiveAction.View,
      },
      {
        title: <T id={'cheques_in_hand'} />,
        description: 'Cheques received that are not realized yet.',
        link: '/cheques-in-hand',
        icon: 'file-alt',
        subject: AbilitySubject.PaymentReceive,
        ability: PaymentReceiveAction.View,
      },
    ],
  },
  {
    sectionTitle: 'Purchases',
    shortcuts: [
      {
        title: <T id={'purchase_invoices'} />,
        description: (
          <T id={'manage_the_purchase_invoices_with_your_vendors'} />
        ),
        link: '/bills',
        icon: 'case-16',
        subject: AbilitySubject.Bill,
        ability: BillAction.View,
      },
      {
        title: <T id={'sidebar_vendor_credits'} />,
        description: 'Credit notes received from suppliers.',
        link: '/vendor-credits',
        icon: 'arrow-back-24',
      },
      {
        title: <T id={'vendors_payments'} />,
        description: <T id={'manage_payments_transactions_to_your_vendors'} />,
        link: '/payments-made',
        icon: 'credit-card',
        subject: AbilitySubject.PaymentMade,
        ability: PaymentMadeAction.View,
      },
    ],
  },
  {
    sectionTitle: 'Contacts',
    shortcuts: [
      {
        title: <T id={'customers'} />,
        description: <T id={'manage_the_customers_relations_with_customer'} />,
        link: '/customers',
        icon: 'reader-18',
        subject: AbilitySubject.Customer,
        ability: CustomerAction.View,
      },
      {
        title: <T id={'vendors'} />,
        description: (
          <T id={'manage_the_vendors_relations_with_vendor_relations'} />
        ),
        link: '/vendors',
        icon: 'case-16',
        subject: AbilitySubject.Vendor,
        ability: VendorAction.View,
      },
      {
        title: <T id={'areas'} />,
        description: 'Sales areas used on customers and reports.',
        link: '/customers/areas',
        icon: 'branch-16',
        subject: AbilitySubject.Customer,
        ability: CustomerAction.View,
      },
      {
        title: <T id={'route_cities'} />,
        description: 'Cities on each route, under an area.',
        link: '/customers/route-cities',
        icon: 'arrow-forward-24',
        subject: AbilitySubject.Customer,
        ability: CustomerAction.View,
      },
      {
        title: <T id={'agents'} />,
        description: 'Sales agents linked to customers.',
        link: '/customers/agents',
        icon: 'reader-18',
        subject: AbilitySubject.Customer,
        ability: CustomerAction.View,
      },
    ],
  },
  {
    sectionTitle: 'Products',
    shortcuts: [
      {
        title: <T id={'products_services'} />,
        description: (
          <T id={'manage_your_products_inventory_or_non_inventory'} />
        ),
        link: '/items',
        icon: 'library-add-18',
        subject: AbilitySubject.Item,
        ability: ItemAction.View,
      },
      {
        title: <T id={'products_services_categories'} />,
        description: <T id={'group_your_products_and_service'} />,
        link: '/items/categories',
        icon: 'tag-16',
        subject: AbilitySubject.Item,
        ability: ItemAction.View,
      },
      {
        title: <T id={'subcategories'} />,
        description: 'Finer groups under each product category.',
        link: '/items/subcategories',
        icon: 'tag-16',
        subject: AbilitySubject.Item,
        ability: ItemAction.View,
      },
      {
        title: <T id={'inventory_adjustments'} />,
        description: (
          <T id={'manage_your_inventory_adjustment_of_inventory_items'} />
        ),
        link: '/inventory-adjustments',
        icon: 'swap-vert',
        subject: AbilitySubject.InventoryAdjustment,
        ability: InventoryAdjustmentAction.View,
      },
      {
        title: <T id={'sidebar.warehouse_transfer'} />,
        description: 'Move stock from one warehouse to another.',
        link: '/warehouses-transfers',
        icon: 'warehouse-16',
        feature: Features.Warehouses,
      },
    ],
  },
  {
    sectionTitle: 'Cash and bank',
    shortcuts: [
      {
        title: <T id={'sidebar.cash_bank_accounts'} />,
        description: 'Cash and bank accounts, and the money moving through them.',
        link: '/cashflow-accounts',
        icon: 'account-balance',
        subject: AbilitySubject.Cashflow,
        ability: CashflowAction.View,
      },
      {
        title: 'Bank Recs',
        description: 'Match the bank statement to the books.',
        link: '/bank-recs',
        icon: 'balance-scale',
        subject: AbilitySubject.Cashflow,
        ability: CashflowAction.View,
      },
      {
        title: 'Rules',
        description: 'Rules that sort bank lines as they come in.',
        link: '/bank-rules',
        icon: 'file-alt',
      },
    ],
  },
  {
    sectionTitle: 'Accounting',
    shortcuts: [
      {
        title: <T id={'chart_of_accounts'} />,
        description: (
          <T
            id={
              'manage_your_accounts_chart_to_record_your_transactions_and_categories'
            }
          />
        ),
        link: '/accounts',
        icon: 'reader-18',
        subject: AbilitySubject.Account,
        ability: AccountAction.View,
      },
      {
        title: <T id={'manual_journal'} />,
        description: (
          <T id={'manage_manual_journal_transactions_on_accounts'} />
        ),
        link: '/manual-journals',
        icon: 'file-alt',
        subject: AbilitySubject.ManualJournal,
        ability: ManualJournalAction.View,
      },
      {
        title: <T id={'sidebar.transactions_locaking'} />,
        description: 'Lock a period so earlier transactions stay as they are.',
        link: '/transactions-locking',
        icon: 'cog-16',
      },
      {
        title: 'Tax Rates',
        description: 'Tax rates used on sales and purchases.',
        link: '/tax-rates',
        icon: 'balance-scale',
        subject: AbilitySubject.TaxRate,
        ability: TaxRateAction.View,
      },
    ],
  },
  {
    sectionTitle: 'Expenses',
    shortcuts: [
      {
        title: <T id={'expenses'} />,
        description: (
          <T id={'track_your_indirect_expenses_under_specific_categories'} />
        ),
        link: '/expenses',
        icon: 'receipt-24',
        subject: AbilitySubject.Expense,
        ability: ExpenseAction.View,
      },
    ],
  },
];

export function reportListPath(pathname) {
  const path = String(pathname || '').split('?')[0];
  for (let topicIndex = 0; topicIndex < reportTopics.length; topicIndex += 1) {
    const topic = reportTopics[topicIndex];
    for (let sectionIndex = 0; sectionIndex < topic.sections.length; sectionIndex += 1) {
      const section = topic.sections[sectionIndex];
      for (let shortcutIndex = 0; shortcutIndex < section.shortcuts.length; shortcutIndex += 1) {
        if (section.shortcuts[shortcutIndex].link === path) {
          return `/home/reports/${topic.id}`;
        }
      }
    }
  }
  return null;
}

export const reportTopics = [
  {
    id: 'accounting',
    title: 'Accounting reports',
    description: 'Balance sheet, profit and loss, ledgers, and aging.',
    icon: 'analytics',
    sections: [
      {
        sectionTitle: 'Statements',
        shortcuts: [
          {
            title: <T id={'balance_sheet_report'} />,
            description: (
              <T
                id={'reports_a_company_s_assets_liabilities_and_shareholders'}
              />
            ),
            link: '/financial-reports/balance-sheet',
            icon: 'analytics',
            ...report(ReportsAction.READ_BALANCE_SHEET),
          },
          {
            title: <T id={'trial_balance_sheet'} />,
            description: (
              <T
                id={'summarizes_the_credit_and_debit_balance_of_each_account'}
              />
            ),
            link: '/financial-reports/trial-balance-sheet',
            icon: 'table-16',
            ...report(ReportsAction.READ_TRIAL_BALANCE_SHEET),
          },
          {
            title: <T id={'profit_loss_report'} />,
            description: <T id={'reports_the_revenues_costs_and_expenses'} />,
            link: '/financial-reports/profit-loss-sheet',
            icon: 'analytics',
            ...report(ReportsAction.READ_PROFIT_LOSS),
          },
          {
            title: <T id={'cash_flow_statement'} />,
            description: (
              <T
                id={'reports_inflow_and_outflow_of_cash_and_cash_equivalents'}
              />
            ),
            link: '/financial-reports/cash-flow',
            icon: 'account-balance',
            ...report(ReportsAction.READ_CASHFLOW_ACCOUNT_TRANSACTION),
          },
        ],
      },
      {
        sectionTitle: 'Ledgers',
        shortcuts: [
          {
            title: <T id={'journal_report'} />,
            description: (
              <T id={'the_debit_and_credit_entries_of_system_transactions'} />
            ),
            link: '/financial-reports/journal-sheet',
            icon: 'file-alt',
            ...report(ReportsAction.READ_JOURNAL),
          },
          {
            title: <T id={'general_ledger_report'} />,
            description: (
              <T id={'reports_every_transaction_going_in_and_out_of_your'} />
            ),
            link: '/financial-reports/general-ledger',
            icon: 'reader-18',
            ...report(ReportsAction.READ_GENERAL_LEDGET),
          },
        ],
      },
      {
        sectionTitle: 'Aging',
        shortcuts: [
          {
            title: <T id={'outstanding_aging_summary'} />,
            description: 'How long customer balances have been outstanding.',
            link: '/financial-reports/outstanding-aging-summary',
            icon: 'time-24',
            ...report(ReportsAction.READ_AR_AGING_SUMMARY),
          },
          {
            title: <T id={'rd_outstanding_aging_summary'} />,
            description: 'Outstanding customer balances in the RD layout.',
            link: '/financial-reports/rd-outstanding-aging-summary',
            icon: 'analytics',
            ...report(ReportsAction.READ_AR_AGING_SUMMARY),
          },
          {
            title: <T id={'payable_aging_summary'} />,
            description: (
              <T id={'summarize_total_unpaid_balances_of_vendors_purchase'} />
            ),
            link: '/financial-reports/payable-aging-summary',
            icon: 'time-24',
            ...report(ReportsAction.READ_AP_AGING_SUMMARY),
          },
        ],
      },
    ],
  },
  {
    id: 'sales',
    title: 'Sales reports',
    description: 'What was sold, who owes you, and the monthly RD sales files.',
    icon: 'analytics',
    sections: [
      {
        sectionTitle: 'Activity',
        shortcuts: [
          {
            title: <T id={'sales_by_items'} />,
            description: (
              <T
                id={
                  'summarize_the_business_s_sold_items_quantity_income_and_average_income_rate'
                }
              />
            ),
            link: '/financial-reports/sales-by-items',
            icon: 'library-add-18',
            ...report(ReportsAction.READ_SALES_BY_ITEMS),
          },
          {
            title: <T id={'customers_transactions'} />,
            description: (
              <T
                id={
                  'reports_every_transaction_going_in_and_out_of_each_customer'
                }
              />
            ),
            link: '/financial-reports/transactions-by-customers',
            icon: 'reader-18',
            ...report(ReportsAction.READ_CUSTOMERS_TRANSACTIONS),
          },
          {
            title: <T id={'customers_balance_summary'} />,
            description: (
              <T
                id={
                  'summerize_the_total_amount_of_each_customer_owes_your_business'
                }
              />
            ),
            link: '/financial-reports/customers-balance-summary',
            icon: 'receipt-24',
            ...report(ReportsAction.READ_CUSTOMERS_SUMMARY_BALANCE),
          },
          {
            title: <T id={'secondary_pnl'} />,
            description: 'Secondary sales profit and loss.',
            link: '/reports/secondary-pnl',
            icon: 'analytics',
            ...report(ReportsAction.READ_SALES_BY_ITEMS),
          },
        ],
      },
      {
        sectionTitle: 'Monthly RD',
        shortcuts: [
          {
            title: 'RD Sales',
            description: 'Outlet-wise sales for an area, in the monthly template.',
            link: '/financial-reports/rd-sales',
            icon: 'file-alt',
            ...report(ReportsAction.READ_SALES_BY_ITEMS),
          },
          {
            title: 'RD Sales Breakdown',
            description: 'Primary purchases and secondary sales by product group.',
            link: '/financial-reports/rd-sales-breakdown',
            icon: 'analytics',
            ...report(ReportsAction.READ_SALES_BY_ITEMS),
          },
        ],
      },
    ],
  },
  {
    id: 'purchases',
    title: 'Purchase reports',
    description: 'What was bought, and what you still owe suppliers.',
    icon: 'case-16',
    sections: [
      {
        sectionTitle: 'Purchase reports',
        shortcuts: [
          {
            title: <T id={'purchases_by_items'} />,
            description: (
              <T
                id={
                  'summarize_the_business_s_purchase_items_quantity_cost_and_average'
                }
              />
            ),
            link: '/financial-reports/purchases-by-items',
            icon: 'library-add-18',
            ...report(ReportsAction.READ_PURCHASES_BY_ITEMS),
          },
          {
            title: <T id={'vendors_transactions'} />,
            description: (
              <T
                id={
                  'reports_every_transaction_going_in_and_out_of_each_vendor_supplier'
                }
              />
            ),
            link: '/financial-reports/transactions-by-vendors',
            icon: 'case-16',
            ...report(ReportsAction.READ_VENDORS_TRANSACTIONS),
          },
          {
            title: <T id={'vendors_balance_summary'} />,
            description: (
              <T
                id={'summerize_the_total_amount_your_business_owes_each_vendor'}
              />
            ),
            link: '/financial-reports/vendors-balance-summary',
            icon: 'receipt-24',
            ...report(ReportsAction.READ_VENDORS_SUMMARY_BALANCE),
          },
        ],
      },
    ],
  },
  {
    id: 'inventory',
    title: 'Inventory reports',
    description: 'Stock movement, value, and what each warehouse holds.',
    icon: 'library-add-18',
    sections: [
      {
        sectionTitle: 'Inventory reports',
        shortcuts: [
          {
            title: <T id={'inventory_item_details'} />,
            description: (
              <T
                id={'reports_every_transaction_going_in_and_out_of_your_items'}
              />
            ),
            link: '/financial-reports/inventory-item-details',
            icon: 'library-add-18',
            ...report(ReportsAction.READ_INVENTORY_ITEM_DETAILS),
          },
          {
            title: <T id={'inventory_valuation'} />,
            description: (
              <T id={'summerize_your_transactions_for_each_inventory_item'} />
            ),
            link: '/financial-reports/inventory-valuation',
            icon: 'analytics',
            ...report(ReportsAction.READ_INVENTORY_VALUATION_SUMMARY),
          },
          {
            title: <T id={'warehouse_inventory'} />,
            description: 'Quantity on hand in each warehouse.',
            link: '/reports/warehouse-inventory',
            icon: 'case-16',
            ...report(ReportsAction.READ_INVENTORY_VALUATION_SUMMARY),
          },
        ],
      },
    ],
  },
  {
    id: 'tax',
    title: 'Tax reports',
    description: 'Sales tax collected, and the VAT schedule.',
    icon: 'balance-scale',
    sections: [
      {
        sectionTitle: 'Tax reports',
        shortcuts: [
          {
            title: 'Sales Tax Liability Summary',
            description:
              'Reports the total amount of sales tax collected from customers.',
            link: '/financial-reports/sales-tax-liability-summary',
            icon: 'balance-scale',
            ...report(ReportsAction.READ_SALES_TAX_LIABILITY_SUMMARY),
          },
          {
            title: 'VAT Schedule',
            description:
              'RAMIS S01 / S02 / S04 from delivered invoices, bills, and issued credit notes.',
            link: '/financial-reports/vat-schedule',
            icon: 'file-alt',
            ...report(ReportsAction.READ_SALES_TAX_LIABILITY_SUMMARY),
          },
        ],
      },
    ],
  },
  {
    id: 'collections',
    title: 'Collections',
    description: 'Money that reached a bank in the month, by bank and by area.',
    icon: 'account-balance',
    sections: [
      {
        sectionTitle: 'Collections',
        shortcuts: [
          {
            title: 'RD Collection',
            description:
              'Money that reached a bank in the month, by bank and by area.',
            link: '/financial-reports/rd-collection',
            icon: 'account-balance',
            ...report(ReportsAction.READ_CUSTOMERS_TRANSACTIONS),
          },
        ],
      },
    ],
  },
];
