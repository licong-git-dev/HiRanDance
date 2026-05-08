import React from 'react';
import { Settings, CreditCard, Heart, History, ChevronRight, Sparkles, User as UserIcon, LogOut, Shield } from 'lucide-react';
import { User, UserRole } from '../types';

interface TabProfileProps {
  user: User;
  onOpenAI: () => void;
}

const TabProfile: React.FC<TabProfileProps> = ({ user, onOpenAI }) => {
  return (
    <div className="pb-24 animate-fade-in relative">
      
      {/* Header BG */}
      <div className="absolute top-0 left-0 right-0 h-48 bg-gradient-to-br from-pink-800 to-slate-900 z-0"></div>

      <div className="relative z-10 px-4 pt-12">
        {/* User Card */}
        <div className="flex items-center gap-4 mb-8">
          <div className="relative">
            <img 
              src={user.avatar} 
              alt="Avatar" 
              className="w-16 h-16 rounded-full border-2 border-white/20 shadow-xl"
            />
            <div className="absolute -bottom-1 -right-1 bg-yellow-500 text-black text-[10px] font-bold px-2 py-0.5 rounded-full border border-slate-900">
              {user.membershipLevel}
            </div>
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-white">{user.name}</h2>
            <p className="text-pink-200/70 text-xs mt-1">ID: 8829103</p>
          </div>
          <Settings className="text-white/60 w-6 h-6" />
        </div>

        {/* Stats Row */}
        <div className="bg-slate-800/80 backdrop-blur rounded-2xl p-4 flex justify-between items-center shadow-lg border border-slate-700/50 mb-6">
          <div className="text-center flex-1 border-r border-slate-700">
            <div className="text-2xl font-bold text-white">{user.balance}</div>
            <div className="text-xs text-slate-400">剩余课时</div>
          </div>
          <div className="text-center flex-1 border-r border-slate-700">
            <div className="text-2xl font-bold text-white">{user.points}</div>
            <div className="text-xs text-slate-400">积分</div>
          </div>
          <div className="text-center flex-1">
            <div className="text-2xl font-bold text-white">3</div>
            <div className="text-xs text-slate-400">优惠券</div>
          </div>
        </div>

        {/* AI Assistant Banner */}
        <button 
          onClick={onOpenAI}
          className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 rounded-2xl p-4 flex items-center justify-between shadow-lg shadow-indigo-900/30 mb-6 group active:scale-95 transition-transform"
        >
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-full">
              <Sparkles className="text-white w-5 h-5" />
            </div>
            <div className="text-left">
              <h3 className="text-white font-bold text-sm">AI 燃舞顾问</h3>
              <p className="text-indigo-200 text-xs">不知道学什么？问问 AI 吧！</p>
            </div>
          </div>
          <div className="bg-white text-indigo-700 text-xs font-bold px-3 py-1.5 rounded-full">
            立即提问
          </div>
        </button>

        {/* Menu Grid */}
        <div className="bg-slate-800 rounded-2xl overflow-hidden border border-slate-700">
          {[
            { icon: History, label: '上课记录' },
            { icon: Heart, label: '我的收藏' },
            { icon: CreditCard, label: '消费明细' },
            { icon: UserIcon, label: '家人档案' },
          ].map((item, i) => (
            <div key={i} className="flex items-center justify-between p-4 border-b border-slate-700 last:border-0 active:bg-slate-700/50 transition-colors">
              <div className="flex items-center gap-3">
                <item.icon className="w-5 h-5 text-slate-400" />
                <span className="text-slate-200 text-sm">{item.label}</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-600" />
            </div>
          ))}
        </div>

        {/* Admin / Settings Mock */}
        <div className="mt-6 space-y-3">
             <div className="flex items-center justify-between p-4 bg-slate-800 rounded-2xl border border-slate-700">
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-slate-400" />
                <span className="text-slate-200 text-sm">权限管理 (Admin)</span>
              </div>
               <span className="text-[10px] bg-slate-700 text-slate-400 px-2 py-0.5 rounded">仅管理员</span>
            </div>

            <button className="w-full p-4 bg-slate-800 rounded-2xl border border-slate-700 flex items-center justify-center gap-2 text-red-400 text-sm font-medium">
                <LogOut className="w-4 h-4" />
                退出登录
            </button>
        </div>

      </div>
    </div>
  );
};

export default TabProfile;
