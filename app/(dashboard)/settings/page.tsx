"use client";

import { useState } from "react";
import { CheckCircle, Zap, Globe, Bell, Shield, Users, Key } from "lucide-react";
import { cn } from "@/lib/utils";

const INTEGRATIONS = [
  { id:"geotab",    name:"Geotab ELD",            desc:"GPS tracking, HOS logs, engine diagnostics",  connected:true,  icon:"🛰" },
  { id:"samsara",   name:"Samsara Fleet",          desc:"Real-time vehicle tracking and driver safety", connected:false, icon:"📡" },
  { id:"fleetcor",  name:"FleetCor Fuel Card",     desc:"Fuel transaction data and anomaly detection",  connected:true,  icon:"⛽" },
  { id:"quickbooks",name:"QuickBooks Online",      desc:"Cost data sync for accounting and reporting",  connected:false, icon:"💼" },
  { id:"slack",     name:"Slack",                  desc:"Push alert notifications to your team channel",connected:true,  icon:"💬" },
  { id:"twilio",    name:"Twilio SMS",             desc:"Driver SMS alerts and work order notifications",connected:false, icon:"📱" },
];

const TEAM_MEMBERS = [
  { name:"Akshay Keerthi",  role:"Fleet Admin",     email:"akshaykeerthi3301@gmail.com", avatar:"AK", active:true },
  { name:"Marcus Webb",     role:"Driver",           email:"mwebb@fleetsense.io",          avatar:"MW", active:true },
  { name:"Sarah Chen",      role:"Driver",           email:"schen@fleetsense.io",          avatar:"SC", active:true },
  { name:"Dispatch Team",   role:"Dispatcher",       email:"dispatch@fleetsense.io",       avatar:"DT", active:true },
  { name:"Fleet Mechanic",  role:"Maintenance",      email:"shop@fleetsense.io",           avatar:"FM", active:false },
];

export default function SettingsPage() {
  const [integrations, setIntegrations] = useState(INTEGRATIONS);
  const [notifications, setNotifications] = useState({
    criticalEmail: true, criticalSMS: true, criticalSlack: true,
    highEmail: true, highSMS: false, highSlack: true,
    mediumEmail: true, mediumSMS: false, mediumSlack: false,
    weeklyReport: true, dailyDigest: false,
  });

  function toggleIntegration(id: string) {
    setIntegrations(prev => prev.map(i => i.id === id ? { ...i, connected: !i.connected } : i));
  }

  return (
    <div className="max-w-3xl space-y-6">
      {/* Integrations */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-5 border-b border-gray-200 flex items-center gap-2">
          <Zap className="w-4 h-4 text-emerald-500" />
          <h2 className="text-sm font-bold text-gray-900">Integrations</h2>
          <span className="ml-auto text-xs text-gray-500">{integrations.filter(i=>i.connected).length} connected</span>
        </div>
        <div className="divide-y divide-gray-100">
          {integrations.map(intg => (
            <div key={intg.id} className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50 transition-colors">
              <span className="text-2xl w-8 text-center">{intg.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-gray-900">{intg.name}</p>
                  {intg.connected && (
                    <span className="flex items-center gap-1 text-[10px] font-medium text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full">
                      <CheckCircle className="w-2.5 h-2.5" /> Connected
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-0.5">{intg.desc}</p>
              </div>
              <button onClick={() => toggleIntegration(intg.id)}
                className={cn("text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors",
                  intg.connected
                    ? "border-red-200 text-red-600 hover:bg-red-50"
                    : "border-emerald-200 text-emerald-600 hover:bg-emerald-50 bg-emerald-50"
                )}>
                {intg.connected ? "Disconnect" : "Connect"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Notification Settings */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-5 border-b border-gray-200 flex items-center gap-2">
          <Bell className="w-4 h-4 text-blue-500" />
          <h2 className="text-sm font-bold text-gray-900">Notification Preferences</h2>
        </div>
        <div className="p-5">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-gray-500 text-left">
                <th className="pb-3 font-medium">Alert Level</th>
                <th className="pb-3 font-medium text-center"><Globe className="w-3 h-3 inline" /> Email</th>
                <th className="pb-3 font-medium text-center">📱 SMS</th>
                <th className="pb-3 font-medium text-center">💬 Slack</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {[
                { label:"Critical alerts",  emailKey:"criticalEmail", smsKey:"criticalSMS", slackKey:"criticalSlack" },
                { label:"High alerts",      emailKey:"highEmail",     smsKey:"highSMS",     slackKey:"highSlack"     },
                { label:"Medium alerts",    emailKey:"mediumEmail",   smsKey:"mediumSMS",   slackKey:"mediumSlack"   },
                { label:"Weekly report",    emailKey:"weeklyReport",  smsKey:null,          slackKey:null            },
                { label:"Daily digest",     emailKey:"dailyDigest",   smsKey:null,          slackKey:null            },
              ].map(row => (
                <tr key={row.label} className="hover:bg-gray-50">
                  <td className="py-3 text-gray-700 font-medium">{row.label}</td>
                  {([row.emailKey, row.smsKey, row.slackKey] as (string|null)[]).map((key, i) => (
                    <td key={i} className="py-3 text-center">
                      {key ? (
                        <input type="checkbox"
                          checked={notifications[key as keyof typeof notifications] as boolean}
                          onChange={e => setNotifications(p => ({ ...p, [key]: e.target.checked }))}
                          className="w-4 h-4 rounded accent-emerald-500" />
                      ) : <span className="text-gray-200">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Team */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-5 border-b border-gray-200 flex items-center gap-2">
          <Users className="w-4 h-4 text-purple-500" />
          <h2 className="text-sm font-bold text-gray-900">Team Members</h2>
          <button className="ml-auto text-xs font-medium text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg hover:bg-emerald-100 transition-colors">
            + Invite Member
          </button>
        </div>
        <div className="divide-y divide-gray-100">
          {TEAM_MEMBERS.map(m => (
            <div key={m.email} className="flex items-center gap-3 px-5 py-3">
              <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
                {m.avatar}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">{m.name}</p>
                <p className="text-xs text-gray-500">{m.email}</p>
              </div>
              <span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full",
                m.active ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"
              )}>{m.role}</span>
            </div>
          ))}
        </div>
      </div>

      {/* API Keys */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-5 border-b border-gray-200 flex items-center gap-2">
          <Key className="w-4 h-4 text-amber-500" />
          <h2 className="text-sm font-bold text-gray-900">API & Security</h2>
        </div>
        <div className="p-5 space-y-3">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
            <div>
              <p className="text-xs font-medium text-gray-800">Fleet API Key</p>
              <p className="text-xs text-gray-500 font-mono mt-0.5">fs_live_••••••••••••••••••••••••XXXX</p>
            </div>
            <button className="text-xs text-blue-600 hover:underline">Reveal</button>
          </div>
          <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-xl border border-emerald-100">
            <Shield className="w-4 h-4 text-emerald-500 shrink-0" />
            <p className="text-xs text-emerald-700">All API requests are encrypted with TLS 1.3. Last auth: 2 minutes ago.</p>
          </div>
          <div className="flex gap-2">
            <button className="flex-1 py-2 text-xs font-medium border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
              Rotate Key
            </button>
            <button className="flex-1 py-2 text-xs font-medium border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
              View Audit Log
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
