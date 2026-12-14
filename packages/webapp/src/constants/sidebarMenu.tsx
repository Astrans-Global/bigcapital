// @ts-nocheck
import React from 'react';
import { FormattedMessage as T } from '@/components';
import { Features } from '@/constants/features';
import {
  ISidebarMenuItemType,
  ISidebarMenuOverlayIds,
} from '@/containers/Dashboard/Sidebar/interfaces';
import {
  ReportsAction,
  AbilitySubject,
  ItemAction,
  InventoryAdjustmentAction,
  SaleEstimateAction,
  SaleInvoiceAction,
  SaleReceiptAction,
  PaymentReceiveAction,
  BillAction,
  PaymentMadeAction,
  CustomerAction,
  VendorAction,
  AccountAction,
  ManualJournalAction,
  ExpenseAction,
  CashflowAction,
  PreferencesAbility,
  TaxRateAction,
} from '@/constants/abilityOption';
import { DialogsName } from './dialogs';

export const SidebarMenu = [
  // ---------------
  // # Homepage
  // ---------------
  {
    text: <T id={'sidebar.homepage'} />,
    type: ISidebarMenuItemType.Link,
    disabled: false,
    href: '/',
    matchExact: true,
  },
  // ---------------
  // # Sales & Inventory
  // ---------------
  {
    text: <T id={'sidebar.sales_inventory'} />,
    type: ISidebarMenuItemType.Group,
    children: [
      {
        text: <T id={'sidebar.items'} />,
        type: ISidebarMenuItemType.Overlay,
        overlayId: ISidebarMenuOverlayIds.Items,
        children: [
          {
            text: <T id={'sidebar.items'} />,
            type: ISidebarMenuItemType.Group,
            children: [
              {
                text: <T id={'sidebar.items'} />,
                href: '/items',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Item,
                  ability: ItemAction.View,
                },
              },
              {
                text: <T id={'sidebar.inventory_adjustments'} />,
                href: '/inventory-adjustments',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.InventoryAdjustment,
                  ability: InventoryAdjustmentAction.View,
                },
              },
              {
                text: <T id={'categories_list'} />,
                href: '/items/categories',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Item,
                  ability: ItemAction.View,
                },
              },
              {
                text: <T id={'subcategories'} />,
                href: '/items/subcategories',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Item,
                  ability: ItemAction.View,
                },
              },
              {
                text: <T id={'sidebar.warehouse_transfer'} />,
                href: '/warehouses-transfers',
                type: ISidebarMenuItemType.Link,
                feature: Features.Warehouses,
              },
            ],
          },
          {
            text: <T id={'sidebar.new_tasks'} />,
            type: ISidebarMenuItemType.Group,
            children: [
              {
                text: <T id={'sidebar.new_inventory_item'} />,
                href: '/items/new',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Item,
                  ability: ItemAction.Create,
                },
              },
              {
                text: <T id={'sidebar.new_service'} />,
                href: '/items/new',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Item,
                  ability: ItemAction.Create,
                },
              },
              {
                text: <T id={'sidebar.new_item_category'} />,
                href: '/items/categories/new',
                type: ISidebarMenuItemType.Dialog,
                dialogName: DialogsName.ItemCategoryForm,
                permission: {
                  subject: AbilitySubject.Item,
                  ability: ItemAction.Create,
                },
              },
              {
                text: <T id={'sidebar.new_item_subcategory'} />,
                href: '/items/subcategories/new',
                type: ISidebarMenuItemType.Dialog,
                dialogName: DialogsName.ItemSubcategoryForm,
                permission: {
                  subject: AbilitySubject.Item,
                  ability: ItemAction.Create,
                },
              },
              {
                text: <T id={'sidebar.new_warehouse_transfer'} />,
                href: '/warehouses-transfers/new',
                type: ISidebarMenuItemType.Link,
                feature: Features.Warehouses,
              },
            ],
          },
        ],
      },
    ],
  },
  // ---------------
  // # Sales
  // ---------------
  {
    text: <T id={'sidebar.sales'} />,
    type: ISidebarMenuItemType.Overlay,
    overlayId: ISidebarMenuOverlayIds.Sales,
    children: [
      {
        text: <T id={'sidebar.sales'} />,
        type: ISidebarMenuItemType.Group,
        children: [
          {
            text: 'Quotations',
            href: '/quotations',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Estimate,
              ability: SaleEstimateAction.View,
            },
          },
          {
            text: <T id={'sidebar.estimates'} />,
            href: '/estimates',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Estimate,
              ability: SaleEstimateAction.View,
            },
          },
          {
            text: <T id={'sidebar.invoices'} />,
            href: '/invoices',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Invoice,
              ability: SaleInvoiceAction.View,
            },
          },
          {
            text: <T id={'sidebar.delivery_prep'} />,
            href: '/delivery-prep',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Invoice,
              ability: SaleInvoiceAction.View,
            },
          },
          {
            text: <T id={'sidebar.receipts'} />,
            href: '/receipts',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Receipt,
              ability: SaleReceiptAction.View,
            },
          },
          {
            text: <T id={'sidebar.credit_notes'} />,
            href: '/credit-notes',
            type: ISidebarMenuItemType.Link,
          },
          {
            text: <T id={'sidebar.payments_received'} />,
            href: '/payments-received',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.PaymentReceive,
              ability: PaymentReceiveAction.View,
            },
          },
          {
            text: <T id={'cash_in_hand'} />,
            href: '/cash-in-hand',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.PaymentReceive,
              ability: PaymentReceiveAction.View,
            },
          },
          {
            text: <T id={'cheques_in_hand'} />,
            href: '/cheques-in-hand',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.PaymentReceive,
              ability: PaymentReceiveAction.View,
            },
          },
        ],
      },
      {
        text: <T id={'sidebar.new_tasks'} />,
        type: ISidebarMenuItemType.Group,
        children: [
          {
            text: 'New Quotation',
            href: '/quotations/new',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Estimate,
              ability: SaleEstimateAction.Create,
            },
          },
          {
            text: <T id={'sidebar.new_estimate'} />,
            href: '/estimates/new',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Estimate,
              ability: SaleEstimateAction.Create,
            },
          },
          {
            text: <T id={'sidebar.new_invoice'} />,
            href: '/invoices/new',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Invoice,
              ability: SaleInvoiceAction.Create,
            },
          },
          {
            text: <T id={'sidebar.new_receipt'} />,
            href: '/receipts/new',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Receipt,
              ability: SaleReceiptAction.Create,
            },
          },
          {
            text: <T id={'sidebar.new_credit_note'} />,
            href: '/credit-notes/new',
            type: ISidebarMenuItemType.Link,
          },
          {
            text: <T id={'sidebar.new_payment_received'} />,
            href: '/payment-received/new',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.PaymentReceive,
              ability: PaymentReceiveAction.Create,
            },
          },
        ],
      },
    ],
  },
  // ---------------
  // # Purchases
  // ---------------
  {
    text: <T id={'sidebar.purchases'} />,
    type: ISidebarMenuItemType.Overlay,
    overlayId: ISidebarMenuOverlayIds.Purchases,
    children: [
      {
        text: <T id={'sidebar.purchases'} />,
        type: ISidebarMenuItemType.Group,
        children: [
          {
            text: <T id={'bills'} />,
            href: '/bills',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Bill,
              ability: BillAction.View,
            },
          },
          {
            text: <T id={'sidebar_vendor_credits'} />,
            href: '/vendor-credits',
            type: ISidebarMenuItemType.Link,
          },
          {
            text: <T id={'payments_made'} />,
            href: '/payments-made',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.PaymentMade,
              ability: PaymentMadeAction.View,
            },
          },
        ],
      },
      {
        text: <T id={'sidebar.new_tasks'} />,
        type: ISidebarMenuItemType.Group,
        children: [
          {
            text: <T id={'sidebar.new_purchase_invoice'} />,
            href: '/bills/new',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Bill,
              ability: BillAction.Create,
            },
          },
          {
            text: <T id={'sidebar.new_vendor_credit'} />,
            href: '/vendor-credits/new',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Bill,
              ability: BillAction.Create,
            },
          },
          {
            text: <T id={'sidebar.new_payment_made'} />,
            href: '/payments-made/new',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.PaymentMade,
              ability: PaymentMadeAction.Create,
            },
          },
        ],
      },
    ],
  },
  // ---------------
  // # Contacts
  // ---------------
  {
    text: <T id={'sidebar.contacts'} />,
    type: ISidebarMenuItemType.Overlay,
    overlayId: ISidebarMenuOverlayIds.Contacts,
    children: [
      {
        text: <T id={'sidebar.contacts'} />,
        type: ISidebarMenuItemType.Group,
        children: [
          {
            text: <T id={'sidebar.customers'} />,
            href: '/customers',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Customer,
              ability: CustomerAction.View,
            },
          },
          {
            text: <T id={'sidebar.vendors'} />,
            href: '/vendors',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Vendor,
              ability: VendorAction.Create,
            },
          },
          {
            text: <T id={'areas'} />,
            href: '/customers/areas',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Customer,
              ability: CustomerAction.View,
            },
          },
          {
            text: <T id={'route_cities'} />,
            href: '/customers/route-cities',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Customer,
              ability: CustomerAction.View,
            },
          },
          {
            text: <T id={'agents'} />,
            href: '/customers/agents',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Customer,
              ability: CustomerAction.View,
            },
          },
        ],
      },
      {
        text: <T id={'sidebar.new_tasks'} />,
        type: ISidebarMenuItemType.Group,
        children: [
          {
            text: <T id={'sidebar.new_customer'} />,
            href: '/customers/new',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Customer,
              ability: CustomerAction.View,
            },
          },
          {
            text: <T id={'sidebar.new_vendor'} />,
            href: '/vendors/new',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Vendor,
              ability: VendorAction.View,
            },
          },
          {
            text: <T id={'sidebar.new_area'} />,
            href: '/customers/areas/new',
            type: ISidebarMenuItemType.Dialog,
            dialogName: DialogsName.CustomerAreaForm,
            permission: {
              subject: AbilitySubject.Customer,
              ability: CustomerAction.Create,
            },
          },
          {
            text: <T id={'sidebar.new_route_city'} />,
            href: '/customers/route-cities/new',
            type: ISidebarMenuItemType.Dialog,
            dialogName: DialogsName.CustomerRouteCityForm,
            permission: {
              subject: AbilitySubject.Customer,
              ability: CustomerAction.Create,
            },
          },
          {
            text: <T id={'sidebar.new_agent'} />,
            href: '/customers/agents/new',
            type: ISidebarMenuItemType.Dialog,
            dialogName: DialogsName.SalesAgentForm,
            permission: {
              subject: AbilitySubject.Customer,
              ability: CustomerAction.Create,
            },
          },
        ],
      },
    ],
  },
  // ---------------
  // # Accounting
  // ---------------
  {
    text: <T id={'sidebar.accounting'} />,
    type: ISidebarMenuItemType.Group,
    children: [
      {
        text: <T id={'sidebar.financial'} />,
        type: ISidebarMenuItemType.Overlay,
        overlayId: ISidebarMenuOverlayIds.Financial,
        children: [
          {
            text: <T id={'sidebar.financial'} />,
            type: ISidebarMenuItemType.Group,
            children: [
              {
                text: <T id={'sidebar.accounts_chart'} />,
                href: '/accounts',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Account,
                  ability: AccountAction.View,
                },
              },
              {
                text: <T id={'sidebar.manual_journals'} />,
                href: '/manual-journals',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.ManualJournal,
                  ability: ManualJournalAction.View,
                },
              },
              {
                text: <T id={'sidebar.transactions_locaking'} />,
                href: '/transactions-locking',
                type: ISidebarMenuItemType.Link,
              },
              {
                text: 'Tax Rates',
                href: '/tax-rates',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.TaxRate,
                  ability: TaxRateAction.View,
                },
              },
            ],
          },
          {
            text: <T id={'sidebar.new_tasks'} />,
            type: ISidebarMenuItemType.Group,
            children: [
              {
                text: <T id={'sidebar.make_journal_entry'} />,
                href: '/make-journal-entry',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.ManualJournal,
                  ability: ManualJournalAction.Create,
                },
              },
            ],
          },
        ],
      },
    ],
  },
  // ---------------
  // # Cashflow
  // ---------------
  {
    text: <T id={'sidebar.banking'} />,
    type: ISidebarMenuItemType.Overlay,
    overlayId: ISidebarMenuOverlayIds.Cashflow,
    children: [
      {
        text: <T id={'sidebar.banking'} />,
        type: ISidebarMenuItemType.Group,
        children: [
          {
            text: <T id={'sidebar.cash_bank_accounts'} />,
            href: '/cashflow-accounts',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Cashflow,
              ability: CashflowAction.View,
            },
          },
          {
            text: 'Bank Recs',
            href: '/bank-recs',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Cashflow,
              ability: CashflowAction.View,
            },
          },
          {
            text: 'Rules',
            href: '/bank-rules',
            type: ISidebarMenuItemType.Link,
          },
        ],
      },
      {
        text: <T id={'sidebar.new_tasks'} />,
        type: ISidebarMenuItemType.Group,
        divider: true,
        children: [
          {
            text: <T id={'sidebar.add_money_in'} />,
            href: '/cashflow-accounts',
            type: ISidebarMenuItemType.Dialog,
            dialogName: DialogsName.MoneyInForm,
            permission: {
              subject: AbilitySubject.Cashflow,
              ability: CashflowAction.Create,
            },
          },
          {
            text: <T id={'sidebar.add_money_out'} />,
            href: '/cashflow-accounts',
            type: ISidebarMenuItemType.Dialog,
            dialogName: DialogsName.MoneyOutForm,
            permission: {
              subject: AbilitySubject.Cashflow,
              ability: CashflowAction.Create,
            },
          },
          {
            text: <T id={'sidebar.add_cash_account'} />,
            href: '/cashflow-accounts',
            type: ISidebarMenuItemType.Dialog,
            dialogName: DialogsName.AccountForm,
            permission: {
              subject: AbilitySubject.Cashflow,
              ability: CashflowAction.Create,
            },
          },
          {
            text: <T id={'sidebar.add_bank_account'} />,
            href: '/cashflow-accounts',
            type: ISidebarMenuItemType.Dialog,
            dialogName: DialogsName.AccountForm,
            permission: {
              subject: AbilitySubject.Cashflow,
              ability: CashflowAction.Create,
            },
          },
        ],
      },
    ],
  },
  // ---------------
  // # Expenses
  // ---------------
  {
    text: <T id={'sidebar.expenses'} />,
    type: ISidebarMenuItemType.Overlay,
    overlayId: ISidebarMenuOverlayIds.Expenses,
    children: [
      {
        text: <T id={'sidebar.expenses'} />,
        type: ISidebarMenuItemType.Group,
        children: [
          {
            text: <T id={'sidebar.expenses'} />,
            href: '/expenses',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Expense,
              ability: ExpenseAction.View,
            },
          },
        ],
      },
      {
        text: <T id={'sidebar.new_tasks'} />,
        type: ISidebarMenuItemType.Group,
        children: [
          {
            text: <T id={'sidebar.new_expense'} />,
            href: '/expenses/new',
            type: ISidebarMenuItemType.Link,
            permission: {
              subject: AbilitySubject.Expense,
              ability: ExpenseAction.Create,
            },
          },
        ],
      },
    ],
  },
  // ---------------
  // # Reports
  // ---------------
  {
    text: <T id={'sidebar.reports'} />,
    type: ISidebarMenuItemType.Overlay,
    overlayId: ISidebarMenuOverlayIds.Reports,
    children: [
      {
        text: 'Accounting reports',
        type: ISidebarMenuItemType.Overlay,
        overlayId: ISidebarMenuOverlayIds.ReportsAccounting,
        children: [
          {
            text: 'Statements',
            type: ISidebarMenuItemType.Group,
            children: [
              {
                text: <T id={'sidebar.balance_sheet'} />,
                href: '/financial-reports/balance-sheet',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_BALANCE_SHEET,
                },
              },
              {
                text: <T id={'sidebar.trial_balance_sheet'} />,
                href: '/financial-reports/trial-balance-sheet',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_TRIAL_BALANCE_SHEET,
                },
              },
              {
                text: <T id={'sidebar.profit_loss_sheet'} />,
                href: '/financial-reports/profit-loss-sheet',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_PROFIT_LOSS,
                },
              },
              {
                text: <T id={'sidebar.cash_flow_statement'} />,
                href: '/financial-reports/cash-flow',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_CASHFLOW_ACCOUNT_TRANSACTION,
                },
              },
            ],
          },
          {
            text: 'Ledgers',
            type: ISidebarMenuItemType.Group,
            children: [
              {
                text: <T id={'sidebar.journal'} />,
                href: '/financial-reports/journal-sheet',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_JOURNAL,
                },
              },
              {
                text: <T id={'sidebar.general_ledger'} />,
                href: '/financial-reports/general-ledger',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_GENERAL_LEDGET,
                },
              },
            ],
          },
          {
            text: 'Aging',
            type: ISidebarMenuItemType.Group,
            children: [
              {
                text: <T id={'outstanding_aging_summary'} />,
                href: '/financial-reports/outstanding-aging-summary',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_AR_AGING_SUMMARY,
                },
              },
              {
                text: <T id={'rd_outstanding_aging_summary'} />,
                href: '/financial-reports/rd-outstanding-aging-summary',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_AR_AGING_SUMMARY,
                },
              },
              {
                text: <T id={'sidebar.ap_aging_summary'} />,
                href: '/financial-reports/payable-aging-summary',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_AP_AGING_SUMMARY,
                },
              },
            ],
          },
        ],
      },
      {
        text: 'Sales reports',
        type: ISidebarMenuItemType.Overlay,
        overlayId: ISidebarMenuOverlayIds.ReportsSales,
        children: [
          {
            text: 'Activity',
            type: ISidebarMenuItemType.Group,
            children: [
              {
                text: <T id={'sidebar.sales_by_items'} />,
                href: '/financial-reports/sales-by-items',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_SALES_BY_ITEMS,
                },
              },
              {
                text: <T id={'sidebar.customers_transactions'} />,
                href: '/financial-reports/transactions-by-customers',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_CUSTOMERS_TRANSACTIONS,
                },
              },
              {
                text: <T id={'sidebar.customers_balance_summary'} />,
                href: '/financial-reports/customers-balance-summary',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_CUSTOMERS_SUMMARY_BALANCE,
                },
              },
              {
                text: <T id={'secondary_pnl'} />,
                href: '/reports/secondary-pnl',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_SALES_BY_ITEMS,
                },
              },
            ],
          },
          {
            text: 'Monthly RD',
            type: ISidebarMenuItemType.Group,
            children: [
              {
                text: 'RD Sales',
                href: '/financial-reports/rd-sales',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_SALES_BY_ITEMS,
                },
              },
              {
                text: 'RD Sales Breakdown',
                href: '/financial-reports/rd-sales-breakdown',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_SALES_BY_ITEMS,
                },
              },
            ],
          },
        ],
      },
      {
        text: 'Purchase reports',
        type: ISidebarMenuItemType.Overlay,
        overlayId: ISidebarMenuOverlayIds.ReportsPurchases,
        children: [
          {
            text: 'Purchase reports',
            type: ISidebarMenuItemType.Group,
            children: [
              {
                text: <T id={'sidebar.purchases_by_items'} />,
                type: ISidebarMenuItemType.Link,
                href: '/financial-reports/purchases-by-items',
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_PURCHASES_BY_ITEMS,
                },
              },
              {
                text: <T id={'sidebar.vendors_transactions'} />,
                href: '/financial-reports/transactions-by-vendors',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_VENDORS_TRANSACTIONS,
                },
              },
              {
                text: <T id={'sidebar.vendors_balance_summary'} />,
                href: '/financial-reports/vendors-balance-summary',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_VENDORS_SUMMARY_BALANCE,
                },
              },
            ],
          },
        ],
      },
      {
        text: 'Inventory reports',
        type: ISidebarMenuItemType.Overlay,
        overlayId: ISidebarMenuOverlayIds.ReportsInventory,
        children: [
          {
            text: 'Inventory reports',
            type: ISidebarMenuItemType.Group,
            children: [
              {
                text: <T id={'sidebar.inventory_item_details'} />,
                href: '/financial-reports/inventory-item-details',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_INVENTORY_ITEM_DETAILS,
                },
              },
              {
                text: <T id={'sidebar.inventory_valuation'} />,
                href: '/financial-reports/inventory-valuation',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_INVENTORY_VALUATION_SUMMARY,
                },
              },
              {
                text: <T id={'warehouse_inventory'} />,
                href: '/reports/warehouse-inventory',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_INVENTORY_VALUATION_SUMMARY,
                },
              },
            ],
          },
        ],
      },
      {
        text: 'Tax reports',
        type: ISidebarMenuItemType.Overlay,
        overlayId: ISidebarMenuOverlayIds.ReportsTax,
        children: [
          {
            text: 'Tax reports',
            type: ISidebarMenuItemType.Group,
            children: [
              {
                text: 'Sales Tax Liability Summary',
                href: '/financial-reports/sales-tax-liability-summary',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_SALES_TAX_LIABILITY_SUMMARY,
                },
              },
              {
                text: 'VAT Schedule',
                href: '/financial-reports/vat-schedule',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_SALES_TAX_LIABILITY_SUMMARY,
                },
              },
            ],
          },
        ],
      },
      {
        text: 'Collections',
        type: ISidebarMenuItemType.Overlay,
        overlayId: ISidebarMenuOverlayIds.ReportsCollections,
        children: [
          {
            text: 'Collections',
            type: ISidebarMenuItemType.Group,
            children: [
              {
                text: 'RD Collection',
                href: '/financial-reports/rd-collection',
                type: ISidebarMenuItemType.Link,
                permission: {
                  subject: AbilitySubject.Report,
                  ability: ReportsAction.READ_CUSTOMERS_TRANSACTIONS,
                },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    text: <T id={'sidebar.system'} />,
    type: ISidebarMenuItemType.Group,
    children: [
      {
        text: <T id={'sidebar.preferences'} />,
        href: '/preferences',
        type: ISidebarMenuItemType.Link,
        permission: {
          subject: AbilitySubject.Preferences,
          ability: PreferencesAbility.Mutate,
        },
      },
    ],
  },
];
