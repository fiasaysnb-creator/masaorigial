export interface ContractTableRow {
  id: string;
  left: string;
  right: string;
}

export interface ContractClause {
  id: string;
  label: string;
  body: string;
}

export interface ContractSection {
  id: string;
  title: string;
  intro?: string;
  clauses?: ContractClause[];
  table?: {
    headers: [string, string];
    rows: ContractTableRow[];
    note?: string;
  };
}

export interface ContractContent {
  contractNumber: string;
  effectiveDate: string;
  title: string;
  subtitle: string;
  definitions: string[];
  agreementLine: string;
  parties: {
    clientName: string;
    clientAddress: string;
    vendorName: string;
    vendorAddress: string;
  };
  packageDetails: {
    packageName: string;
    packagePrice: number;
    duration: string;
    eventDate: string;
    location: string;
  };
  sections: ContractSection[];
  payment: {
    intro: string;
    dp: string;
    fullPayment: string;
    bankName: string;
    accountNumber: string;
    accountHolder: string;
  };
  closing: string;
  signerName: string;
  signerRole: string;
}

export interface ContractRecord {
  id: string;
  clientId: string;
  projectId: string | null;
  contractNumber: string | null;
  effectiveDate: string | null;
  content: ContractContent;
  createdAt?: string;
  updatedAt?: string;
}
