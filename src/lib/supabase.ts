import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Quote = {
  id: string;
  business_id: string;
  business: string;
  client: string;
  project: string;
  description: string;
  hours: number;
  rate: number;
  expenses: number;
  buffer: number;
  margin: number;
  tax: number;
  labor: number;
  subtotal: number;
  tax_amount: number;
  total: number;
  logo_url: string | null;
  expiry_date: string | null;
  scope_exclusions: string | null;
  payment_terms: string | null;
  created_at: string;
};

export type LogoTemplate = {
  id: string;
  business_id: string;
  name: string;
  logo_url: string;
  created_at: string;
};

const BIZ_ID_KEY = 'quotewise_business_id';

export function getBusinessId(): string {
  let id = localStorage.getItem(BIZ_ID_KEY);
  if (!id) {
    id = `biz_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem(BIZ_ID_KEY, id);
  }
  return id;
}

export async function uploadLogo(file: File, businessId: string): Promise<{ url: string; error: string | null }> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
  const fileName = `${businessId}/logo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from('logos').upload(fileName, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (error) return { url: '', error: error.message };
  const { data: urlData } = supabase.storage.from('logos').getPublicUrl(fileName);
  return { url: urlData.publicUrl, error: null };
}
