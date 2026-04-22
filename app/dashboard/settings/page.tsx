'use client'

export const dynamic = 'force-dynamic'
import { useState, useEffect } from 'react'
import { Settings, User, Lock, Mail, CheckCircle, AlertCircle, Shield, Key as KeyIcon, Copy, RefreshCw, Eye, EyeOff } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

function Msg({ msg }: { msg: {type:'success'|'error', text:string} | null }) {
  if (!msg) return null
  return (
    <div className={`flex items-center gap-2 text-sm py-2 ${msg.type === 'success' ? 'text-emerald-600' : 'text-red-600'}`}>
      {msg.type === 'success' ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
      {msg.text}
    </div>
  )
}

export default function SettingsPage() {
  const [user, setUser] = useState<any>(null)
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [emailMsg, setEmailMsg] = useState<{type:'success'|'error',text:string}|null>(null)
  const [pwMsg, setPwMsg] = useState<{type:'success'|'error',text:string}|null>(null)
  const [emailLoading, setEmailLoading] = useState(false)
  const [pwLoading, setPwLoading] = useState(false)

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setUser(data.user))
  }, [])

  const [userPlan, setUserPlan] = useState<string | null>(null)
  const [apiKey, setApiKey] = useState<string | null>(null)
  const [apiKeyLoading, setApiKeyLoading] = useState(false)
  const [apiKeyMsg, setApiKeyMsg] = useState<{type:'success'|'error', text:string} | null>(null)
  const [showKey, setShowKey] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const fetchApiKey = async () => {
      const supabase = createClient()
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) return
      const { data } = await supabase.from('users').select('api_key, plan').eq('id', authUser.id).single()
      if (data?.plan) setUserPlan(data.plan)
      if (data?.api_key) setApiKey(data.api_key)
    }
    fetchApiKey()
  }, [])

  async function handleGenerateKey() {
    setApiKeyLoading(true)
    setApiKeyMsg(null)
    try {
      const res = await fetch('/api/user/api-key', { method: 'POST' })
      const data = await res.json()
      if (data.api_key) {
        setApiKey(data.api_key)
        setShowKey(true)
        setApiKeyMsg({ type: 'success', text: 'New API key generated. Copy it now — it will be partially hidden after you leave this page.' })
      } else {
        setApiKeyMsg({ type: 'error', text: data.error || 'Failed to generate key.' })
      }
    } catch {
      setApiKeyMsg({ type: 'error', text: 'Failed to generate key.' })
    } finally {
      setApiKeyLoading(false)
    }
  }

  async function copyKey() {
    if (!apiKey) return
    await navigator.clipboard.writeText(apiKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleEmailChange() {
    if (!newEmail) return
    setEmailLoading(true); setEmailMsg(null)
    const { error } = await createClient().auth.updateUser({ email: newEmail })
    setEmailMsg(error ? { type: 'error', text: error.message } : { type: 'success', text: 'Confirmation sent to new email.' })
    setEmailLoading(false)
  }

  async function handlePasswordChange() {
    if (newPassword !== confirmPassword) { setPwMsg({ type: 'error', text: 'Passwords do not match.' }); return }
    if (newPassword.length < 6) { setPwMsg({ type: 'error', text: 'Min. 6 characters.' }); return }
    setPwLoading(true); setPwMsg(null)
    const { error } = await createClient().auth.updateUser({ password: newPassword })
    if (error) { setPwMsg({ type: 'error', text: error.message }) }
    else { setPwMsg({ type: 'success', text: 'Password updated.' }); setNewPassword(''); setConfirmPassword('') }
    setPwLoading(false)
  }

  const inputClass = "w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-[#1f2937] bg-white dark:bg-[#0d1117] text-stone-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#3b82f6]/20 focus:border-[#3b82f6] transition-colors"
  const btnClass = "px-4 py-2 bg-[#3b82f6] hover:bg-[#2563eb] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-2 mb-8">
        <Settings className="w-5 h-5 text-[#3b82f6]" />
        <h1 className="text-2xl font-bold text-stone-900 dark:text-white">Settings</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left sidebar */}
        <div className="md:col-span-1 flex md:block overflow-x-auto gap-1 md:gap-0 md:space-y-1 -mx-6 md:mx-0 px-6 md:px-0 pb-1 md:pb-0">
          {[
            { icon: User, label: 'Account', id: 'account' },
            { icon: Mail, label: 'Email', id: 'email' },
            { icon: Lock, label: 'Password', id: 'password' },
            { icon: KeyIcon, label: 'API Access', id: 'api' },
          ].map(({ icon: Icon, label, id }) => (
            <a key={id} href={'#' + id}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-stone-600 dark:text-[#6b7280] hover:bg-stone-100 dark:hover:bg-[#1f2937] hover:text-stone-900 dark:hover:text-white transition-colors shrink-0 whitespace-nowrap">
              <Icon className="w-4 h-4" />{label}
            </a>
          ))}
        </div>

        {/* Right content */}
        <div className="md:col-span-2 space-y-6 min-w-0">

          {/* Account */}
          <div id="account" className="bg-white dark:bg-[#111827] rounded-xl border border-stone-200 dark:border-[#1f2937] p-6">
            <div className="flex items-center gap-2 mb-5">
              <User className="w-4 h-4 text-stone-500 dark:text-[#6b7280]" />
              <h2 className="font-semibold text-stone-900 dark:text-white">Account</h2>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-stone-50 dark:bg-[#0d1117] rounded-lg p-3 border border-stone-100 dark:border-[#1f2937]">
                  <p className="text-xs text-stone-400 dark:text-[#4b5563] mb-1">Email</p>
                  <p className="text-sm font-medium text-stone-900 dark:text-white">{user?.email || '—'}</p>
                </div>
                <div className="bg-stone-50 dark:bg-[#0d1117] rounded-lg p-3 border border-stone-100 dark:border-[#1f2937]">
                  <p className="text-xs text-stone-400 dark:text-[#4b5563] mb-1">Member since</p>
                  <p className="text-sm font-medium text-stone-900 dark:text-white">
                    {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : '—'}
                  </p>
                </div>
              </div>
              <div className="bg-stone-50 dark:bg-[#0d1117] rounded-lg p-3 border border-stone-100 dark:border-[#1f2937]">
                <p className="text-xs text-stone-400 dark:text-[#4b5563] mb-1">User ID</p>
                <p className="text-xs font-mono text-stone-500 dark:text-[#6b7280]">{user?.id || '—'}</p>
              </div>
            </div>
          </div>

          {/* Change Email */}
          <div id="email" className="bg-white dark:bg-[#111827] rounded-xl border border-stone-200 dark:border-[#1f2937] p-6">
            <div className="flex items-center gap-2 mb-5">
              <Mail className="w-4 h-4 text-stone-500 dark:text-[#6b7280]" />
              <h2 className="font-semibold text-stone-900 dark:text-white">Change Email</h2>
            </div>
            <div className="space-y-3 max-w-md">
              <div>
                <label className="text-sm font-medium text-stone-700 dark:text-[#d1d5db] block mb-1.5">New email address</label>
                <input type="email" placeholder="new@email.com" value={newEmail}
                  onChange={e => setNewEmail(e.target.value)} className={inputClass} />
              </div>
              <Msg msg={emailMsg} />
              <button onClick={handleEmailChange} disabled={emailLoading} className={btnClass}>
                {emailLoading ? 'Updating...' : 'Update Email'}
              </button>
              <p className="text-xs text-stone-400 dark:text-[#4b5563]">A confirmation link will be sent to your new email.</p>
            </div>
          </div>

          {/* Change Password */}
          <div id="password" className="bg-white dark:bg-[#111827] rounded-xl border border-stone-200 dark:border-[#1f2937] p-6">
            <div className="flex items-center gap-2 mb-5">
              <Lock className="w-4 h-4 text-stone-500 dark:text-[#6b7280]" />
              <h2 className="font-semibold text-stone-900 dark:text-white">Change Password</h2>
            </div>
            <div className="space-y-3 max-w-md">
              <div>
                <label className="text-sm font-medium text-stone-700 dark:text-[#d1d5db] block mb-1.5">New password</label>
                <input type="password" placeholder="Min. 6 characters" value={newPassword}
                  onChange={e => setNewPassword(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className="text-sm font-medium text-stone-700 dark:text-[#d1d5db] block mb-1.5">Confirm new password</label>
                <input type="password" placeholder="Repeat password" value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)} className={inputClass} />
              </div>
              <Msg msg={pwMsg} />
              <button onClick={handlePasswordChange} disabled={pwLoading} className={btnClass}>
                {pwLoading ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </div>


          {/* API Key */}
          <div id="api" className="bg-white dark:bg-[#111827] rounded-xl border border-stone-200 dark:border-[#1f2937] p-6">
            <div className="flex items-center gap-2 mb-5">
              <KeyIcon className="w-4 h-4 text-stone-500 dark:text-[#6b7280]" />
              <h2 className="font-semibold text-stone-900 dark:text-white">API Access</h2>
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 font-medium ml-1">Executive</span>
            </div>
            {userPlan !== 'pro' ? (
              <div className="text-sm text-stone-500 dark:text-[#6b7280]">
                <p>API access is available on the Executive plan.</p>
                <a href="/dashboard/billing" className="text-blue-600 dark:text-blue-400 hover:underline mt-1 inline-block">Upgrade to Executive →</a>
              </div>
            ) : (
              <div className="space-y-4 max-w-md">
                <p className="text-sm text-stone-500 dark:text-[#6b7280]">Use your API key to access Viadomus market intelligence programmatically. View the <a href="/docs" className="text-blue-600 dark:text-blue-400 hover:underline">API documentation</a> for details.</p>
                {apiKey ? (
                  <div>
                    <label className="text-sm font-medium text-stone-700 dark:text-[#d1d5db] block mb-1.5">Your API key</label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 flex items-center gap-2 bg-stone-50 dark:bg-[#0d1117] border border-stone-200 dark:border-[#1f2937] rounded-lg px-3 py-2">
                        <code className="text-xs font-mono text-stone-700 dark:text-[#9ca3af] flex-1 truncate">
                          {showKey ? apiKey : apiKey.slice(0, 8) + '••••••••••••••••••••••••••••••••'}
                        </code>
                        <button onClick={() => setShowKey(!showKey)} className="text-stone-400 hover:text-stone-600 dark:hover:text-white transition-colors">
                          {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                      <button onClick={copyKey} className="px-3 py-2 bg-stone-100 dark:bg-white/10 hover:bg-stone-200 dark:hover:bg-white/15 rounded-lg text-sm transition-colors flex items-center gap-1.5 text-stone-700 dark:text-white">
                        <Copy size={14} />
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-stone-400 dark:text-[#4b5563]">No API key generated yet.</p>
                )}
                <Msg msg={apiKeyMsg} />
                <button onClick={handleGenerateKey} disabled={apiKeyLoading} className="flex items-center gap-2 px-4 py-2 bg-stone-100 dark:bg-white/10 hover:bg-stone-200 dark:hover:bg-white/15 text-stone-700 dark:text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
                  <RefreshCw size={14} className={apiKeyLoading ? 'animate-spin' : ''} />
                  {apiKey ? 'Regenerate API key' : 'Generate API key'}
                </button>
                {apiKey && <p className="text-xs text-stone-400 dark:text-[#4b5563]">Regenerating will invalidate your current key immediately.</p>}
                <div className="border-t border-stone-100 dark:border-[#1f2937] pt-4 space-y-1">
                  <p className="text-xs font-medium text-stone-500 dark:text-[#6b7280]">Monthly limits</p>
                  <p className="text-xs text-stone-400 dark:text-[#4b5563]">500 market reports · 200 deal analyses · 100 searches</p>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  )
}
