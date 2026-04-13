import { createAdminClient } from '@/lib/supabase/admin'

export async function getZillowData(zip: string) {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('zillow_cache')
    .select('*')
    .eq('zip', zip)
    .single()
  
  if (error || !data) return null
  
  return {
    zori_rent: data.zori_rent as number | null,
    zori_rent_yoy_pct: data.zori_rent_yoy_pct as number | null,
    zori_spark: data.zori_spark as number[] | null,
    zori_labels: data.zori_labels as string[] | null,
    zhvi_value: data.zhvi_value as number | null,
    zhvi_value_yoy_pct: data.zhvi_value_yoy_pct as number | null,
    zhvi_spark: data.zhvi_spark as number[] | null,
    zhvi_labels: data.zhvi_labels as string[] | null,
  }
}
