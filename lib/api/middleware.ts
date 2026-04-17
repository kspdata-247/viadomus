import { createAdminClient } from '@/lib/supabase/admin'

export interface ApiUser {
  id: string
  email: string
  plan: string
  api_calls_market: number
  api_calls_deal: number
  api_calls_search: number
  api_limit_market: number
  api_limit_deal: number
  api_limit_search: number
}

export async function validateApiKey(request: Request): Promise<{ user: ApiUser | null; error: string | null }> {
  const authHeader = request.headers.get('Authorization')
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { user: null, error: 'Missing or invalid Authorization header. Use: Authorization: Bearer YOUR_API_KEY' }
  }

  const apiKey = authHeader.replace('Bearer ', '').trim()
  if (!apiKey.startsWith('vd_')) {
    return { user: null, error: 'Invalid API key format' }
  }

  const admin = createAdminClient()
  const { data, error } = await admin
    .from('users')
    .select('id, email, plan, api_calls_market, api_calls_deal, api_calls_search, api_limit_market, api_limit_deal, api_limit_search')
    .eq('api_key', apiKey)
    .single()

  if (error || !data) {
    return { user: null, error: 'Invalid API key' }
  }

  if (data.plan !== 'pro') {
    return { user: null, error: 'API access requires an Executive plan. Upgrade at viadomus.io/dashboard/billing' }
  }

  return { user: data, error: null }
}

export async function incrementApiUsage(userId: string, endpoint: 'market' | 'deal' | 'search') {
  const admin = createAdminClient()
  await admin.rpc(`increment_api_${endpoint}`, { user_id: userId })
}
