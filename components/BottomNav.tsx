import React from 'react';
import { Home, Calendar, CreditCard, User } from 'lucide-react';

interface BottomNavProps {
  currentTab: string;
  onChange: (tab: string) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ currentTab, onChange }) => {
  const tabs = [
    { id: 'home', icon: Home, label: '首页' },
    { id: 'courses', icon: Calendar, label: '约课' },
    { id: 'membership', icon: CreditCard, label: '会员卡' },
    { id: 'profile', icon: User, label: '我的' },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-slate-900/90 backdrop-blur-md border-t border-slate-800 pb-safe pt-2 px-2 z-40 max-w-md mx-auto">
      <div className="flex justify-around items-center h-16">
        {tabs.map((tab) => {
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className="flex flex-col items-center justify-center w-full h-full space-y-1 relative group"
            >
              {/* Active Indicator Glow */}
              {isActive && (
                <div className="absolute top-1 w-8 h-8 bg-pink-500/20 rounded-full blur-md"></div>
              )}
              
              <tab.icon 
                className={`w-6 h-6 transition-all duration-300 ${
                  isActive ? 'text-pink-500 scale-110' : 'text-slate-500 group-hover:text-slate-300'
                }`} 
                strokeWidth={isActive ? 2.5 : 2}
              />
              <span className={`text-[10px] transition-colors duration-300 ${
                isActive ? 'text-pink-500 font-medium' : 'text-slate-500'
              }`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNav;
