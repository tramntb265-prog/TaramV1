import type { Locator } from '@playwright/test';
import type { RowsPerPage } from '../../constant/pageConst.js';
import type { TableComponent } from '../../ui/components/table.component.js';

export type TableContractCapabilities = {
  supportsPagination: boolean;
  supportsColumnToggle: boolean;
};

export type TableContractDataset = {
  rowsPerPageSmall: RowsPerPage;
  rowsPerPageLarge: RowsPerPage;
  toggleColumnLabel?: string;
};

export interface TableContractAdapter {
  open(): Promise<void>;
  openToggleMenu?(): Promise<void>;
  refreshPage?(): Promise<void>;
  table: TableComponent;
  capabilities?: Partial<TableContractCapabilities>;
  dataset?: Partial<TableContractDataset>;
  prepareEmptyState?(): Promise<void>;
  resetState?(): Promise<void>;
  getRowIdentity?(row: Locator): Promise<string>;
}
