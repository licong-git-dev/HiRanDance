import React from 'react';
import { Crown, CheckCircle2, Diamond } from 'lucide-react';
import { MEMBERSHIPS } from '../constants';

const TabMembership: React.FC = () => {
  return (
    <div className="pb-24 animate-fade-in">
      {/* Header */}
      <div className="px-6 py-6 bg-slate-900 sticky top-0 z-10">
        <h2 className="text-2xl font-black text-white">VIP 会员中心</h2>
        <p className="text-slate-400 text-sm mt-1">升级会员，享受更多专属权益</p>
      </div>

      {/* Cards List */}
      <div className="px-4 space-y-6">
        {MEMBERSHIPS.map((card) => (
          <div 
            key={card.id} 
            className={`relative rounded-3xl overflow-hidden p-6 bg-gradient-to-br ${card.color} shadow-lg transition-transform hover:scale-[1.01]`}
          >
            {/* Background Decorations */}
            <div className="absolute top-0 right-0 p-4 opacity-20">
              <Crown className="w-32 h-32 text-white transform rotate-12" />
            </div>

            <div className="relative z-10">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-white font-black text-2xl tracking-wide">{card.name}</h3>
                  <span className="inline-block bg-black/20 text-white text-[10px] px-2 py-0.5 rounded-full mt-2 backdrop-blur-sm">
                    {card.type === 'Count' ? `包含 ${card.credits} 课时` : `有效期 ${card.durationMonths} 个月`}
                  </span>
                </div>
                <div className="text-right">
                   <div className="flex items-baseline gap-1 text-white">
                      <span className="text-sm">¥</span>
                      <span className="text-3xl font-bold">{card.price}</span>
                   </div>
                   <span className="text-white/70 text-xs line-through">原价 ¥{card.originalPrice}</span>
                </div>
              </div>

              <div className="mt-8 space-y-2">
                {card.benefits.map((benefit, i) => (
                  <div key={i} className="flex items-center gap-2 text-white/90">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="text-sm font-medium">{benefit}</span>
                  </div>
                ))}
              </div>

              <button className="w-full mt-6 bg-white text-slate-900 font-bold py-3 rounded-xl shadow-lg hover:bg-slate-50 transition-colors">
                立即开通
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Brand Activity Teaser */}
      <div className="px-4 mt-8">
        <h3 className="text-white font-bold mb-4 flex items-center gap-2">
          <Diamond className="w-5 h-5 text-pink-500" />
          会员福利
        </h3>
        <div className="bg-slate-800 rounded-2xl p-4 border border-slate-700 flex gap-4">
           <img src="https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=200&q=80" className="w-20 h-20 rounded-lg object-cover" alt="Gift" />
           <div>
             <h4 className="text-white font-bold text-sm">邀请好友送课时</h4>
             <p className="text-slate-400 text-xs mt-1">每邀请一位好友成功办卡，双方各得2课时。</p>
             <button className="mt-2 text-pink-400 text-xs font-bold">查看详情 &gt;</button>
           </div>
        </div>
      </div>
    </div>
  );
};

export default TabMembership;