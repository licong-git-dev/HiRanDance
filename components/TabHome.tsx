import React from 'react';
import { MapPin, ChevronRight, Flame, Music, Star, Users } from 'lucide-react';
import { COURSES } from '../constants';
import { CourseCategory } from '../types';

interface TabHomeProps {
  onNavigate: (category: CourseCategory) => void;
}

const TabHome: React.FC<TabHomeProps> = ({ onNavigate }) => {
  return (
    <div className="pb-24 space-y-6 animate-fade-in">
      
      {/* Header / Brand */}
      <div className="px-6 pt-4 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400">
            Hi~燃舞舞
          </h1>
          <p className="text-slate-400 text-xs mt-1 tracking-wider">HI~RAN DANCE STUDIO</p>
        </div>
        <div className="bg-slate-800/80 backdrop-blur border border-slate-700 rounded-full px-3 py-1 flex items-center gap-1">
          <MapPin className="w-3 h-3 text-pink-500" />
          <span className="text-xs text-white">湖北·鄂州燕矶店</span>
        </div>
      </div>

      {/* Hero Banner (Simulated Swiper) */}
      <div className="px-4">
        <div className="relative w-full h-48 rounded-2xl overflow-hidden shadow-2xl shadow-pink-900/20 group">
          <img 
            src="https://images.unsplash.com/photo-1504609773096-104ff2c73ba4?auto=format&fit=crop&w=800&q=80" 
            alt="Hero" 
            className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-6">
            <div>
              <span className="bg-pink-600 text-white text-[10px] font-bold px-2 py-1 rounded mb-2 inline-block">
                热门活动
              </span>
              <h2 className="text-white text-xl font-bold">燃情夏日·街舞集训营</h2>
              <p className="text-slate-300 text-xs mt-1">此夏不留白，释放你的多巴胺！</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Access Categories */}
      <div className="px-4 grid grid-cols-4 gap-4">
        {[
          { icon: Star, label: "少年舞", color: "bg-orange-500", cat: CourseCategory.YOUTH },
          { icon: Flame, label: "成人舞", color: "bg-pink-500", cat: CourseCategory.ADULT },
          { icon: Music, label: "中老年", color: "bg-purple-500", cat: CourseCategory.SENIOR },
          { icon: Users, label: "私教课", color: "bg-cyan-500", cat: CourseCategory.ALL },
        ].map((item, idx) => (
          <button 
            key={idx} 
            onClick={() => onNavigate(item.cat)}
            className="flex flex-col items-center gap-2 group"
          >
            <div className={`${item.color} w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transform group-active:scale-95 transition-all`}>
              <item.icon className="w-7 h-7 text-white" />
            </div>
            <span className="text-slate-300 text-xs font-medium">{item.label}</span>
          </button>
        ))}
      </div>

      {/* Featured Courses (Horizontal Scroll) */}
      <div>
        <div className="px-6 flex justify-between items-end mb-4">
          <h3 className="text-white text-lg font-bold flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500 fill-orange-500" />
            本周热门
          </h3>
          <button onClick={() => onNavigate(CourseCategory.ALL)} className="text-slate-400 text-xs flex items-center hover:text-white">
            全部课程 <ChevronRight className="w-3 h-3" />
          </button>
        </div>
        
        <div className="overflow-x-auto no-scrollbar pl-6 pb-4 flex gap-4">
          {COURSES.slice(0, 3).map((course) => (
            <div key={course.id} className="flex-shrink-0 w-64 bg-slate-800 rounded-2xl overflow-hidden border border-slate-700 shadow-lg">
              <div className="h-32 overflow-hidden relative">
                <img src={course.imageUrl} alt={course.title} className="w-full h-full object-cover" />
                <div className="absolute top-2 right-2 bg-black/60 backdrop-blur px-2 py-0.5 rounded text-[10px] text-white">
                  {course.category === 'SENIOR' ? '中老年' : course.category === 'YOUTH' ? '少儿' : '成人'}
                </div>
              </div>
              <div className="p-3">
                <h4 className="text-white font-bold truncate">{course.title}</h4>
                <p className="text-slate-400 text-xs mt-1">导师: {course.instructor}</p>
                <div className="flex justify-between items-center mt-3">
                   <div className="flex gap-1">
                     {course.tags.slice(0, 2).map(tag => (
                       <span key={tag} className="text-[10px] text-pink-400 bg-pink-500/10 px-1.5 py-0.5 rounded">{tag}</span>
                     ))}
                   </div>
                   <span className="text-white font-bold text-sm">¥{course.price}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Store Location Card */}
      <div className="px-4">
        <div className="bg-slate-800 rounded-2xl p-5 border border-slate-700 flex items-center justify-between">
          <div>
            <h3 className="text-white font-bold mb-1">Hi~燃舞舞 (旗舰店)</h3>
            <p className="text-slate-400 text-xs w-48">湖北省鄂州市鄂城区燕矶镇</p>
            <div className="flex gap-3 mt-3">
              <span className="text-[10px] text-green-400 border border-green-500/30 px-2 py-0.5 rounded">营业中 10:00-22:00</span>
              <span className="text-[10px] text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded">免费停车</span>
            </div>
          </div>
          <div className="w-12 h-12 bg-slate-700 rounded-full flex items-center justify-center border border-slate-600">
             <MapPin className="text-white w-6 h-6" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TabHome;