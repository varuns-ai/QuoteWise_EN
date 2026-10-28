import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Quote = {
  id: string;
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
  created_at: string;
};
