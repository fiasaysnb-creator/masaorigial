import supabase from '../lib/supabaseClient';
import { ContractContent, ContractRecord } from '../types';

const TABLE = 'contracts';

interface ContractRow {
  id: string;
  client_id: string;
  project_id: string | null;
  contract_number: string | null;
  effective_date: string | null;
  content: ContractContent;
  created_at?: string;
  updated_at?: string;
}

function normalizeContract(row: ContractRow): ContractRecord {
  return {
    id: row.id,
    clientId: row.client_id,
    projectId: row.project_id,
    contractNumber: row.contract_number,
    effectiveDate: row.effective_date,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getContractByClient(clientId: string): Promise<ContractRecord | null> {
  if (!clientId) return null;
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('client_id', clientId)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? normalizeContract(data as ContractRow) : null;
}

export async function saveContract(input: {
  id?: string | null;
  clientId: string;
  projectId?: string | null;
  content: ContractContent;
}): Promise<ContractRecord> {
  const payload = {
    client_id: input.clientId,
    project_id: input.projectId ?? null,
    contract_number: input.content.contractNumber || null,
    effective_date: input.content.effectiveDate || null,
    content: input.content,
    updated_at: new Date().toISOString(),
  };

  if (input.id) {
    const { data, error } = await supabase
      .from(TABLE)
      .update(payload)
      .eq('id', input.id)
      .select()
      .single();
    if (error) throw error;
    return normalizeContract(data as ContractRow);
  }

  const { data, error } = await supabase
    .from(TABLE)
    .insert([payload])
    .select()
    .single();
  if (error) throw error;
  return normalizeContract(data as ContractRow);
}

export async function deleteContract(id: string): Promise<void> {
  const { error } = await supabase.from(TABLE).delete().eq('id', id);
  if (error) throw error;
}
