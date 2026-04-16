'use client'
import { useState, useEffect } from 'react'
import { Settings, User, Lock, Mail, CheckCircle, AlertCircle, Shield } from 'lucide-react'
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

      <div className="grid grid-cols-3 gap-6">
        {/* Left sidebar */}
        <div className="col-span-1 space-y-1">
          {[
            { icon: User, label: 'Account', id: 'account' },
            { icon: Mail, label: 'Email', id: 'email' },
            { icon: Lock, label: 'Password', id: 'password' },
          ].map(({ icon: Icon, label, id }) => (
            <a key={id} href={'#' + id}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-stone-600 dark:text-[#6b7280] hover:bg-stone-100 dark:hover:bg-[#1f2937] hover:text-stone-900 dark:hover:text-white transition-colors">
              <Icon className="w-4 h-4" />{label}
            </a>
          ))}
        </div>

        {/* Right content */}
        <div className="col-span-2 space-y-6">

          {/* Account */}
          <div id="account" className="bg-white dark:bg-[#111827] rounded-xl border border-stone-200 dark:border-[#1f2937] p-6">
            <div className="flex items-center gap-2 mb-5">
              <User className="w-4 h-4 text-stone-500 dark:text-[#6b7280]" />
              <h2 className="font-semibold text-stone-900 dark:text-white">Account</h2>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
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

        </div>
      </div>
    </div>
  )
}
