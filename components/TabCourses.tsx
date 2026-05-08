import React, { useState } from 'react';
import { Search, Filter, Clock } from 'lucide-react';
import { COURSES } from '../constants';
import { CourseCategory, Course } from '../types';

interface TabCoursesProps {
  initialCategory: CourseCategory;
}

const TabCourses: React.FC<TabCoursesProps> = ({ initialCategory }) => {
  const [activeCategory, setActiveCategory] = useState<CourseCategory>(initialCategory);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredCourses = COURSES.filter(c => {
    const matchesCategory = activeCategory === CourseCategory.ALL || c.category === activeCategory;
    const matchesSearch = c.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          c.instructor.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="pb-24 h-full flex flex-col bg-slate-900">
      {/* Search & Filter Header */}
      <div className="px-4 pt-4 pb-2 sticky top-0 bg-slate-900/95 backdrop-blur z-10">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-2.5 text-slate-500 w-4 h-4" />
          <input 
            type="text" 
            placeholder="搜索课程 / 导师" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-800 text-white pl-10 pr-4 py-2 rounded-xl text-sm border border-slate-700 focus:outline-none focus:border-pink-500"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
          {[
            { id: CourseCategory.ALL, label: '全部' },
            { id: CourseCategory.YOUTH, label: '少儿' },
            { id: CourseCategory.ADULT, label: '成人' },
            { id: CourseCategory.SENIOR, label: '中老年' },
          ].map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                activeCategory === cat.id 
                  ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-lg shadow-pink-900/40' 
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Course List */}
      <div className="px-4 space-y-4 flex-1 overflow-y-auto">
        {filteredCourses.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-slate-500 text-sm">没有找到相关课程 ~</p>
          </div>
        ) : (
          filteredCourses.map((course) => (
            <div key={course.id} className="bg-slate-800 rounded-2xl p-3 flex gap-4 border border-slate-700 shadow-sm active:scale-[0.99] transition-transform">
              <div className="w-24 h-24 rounded-xl overflow-hidden flex-shrink-0">
                <img src={course.imageUrl} alt={course.title} className="w-full h-full object-cover" />
              </div>
              
              <div className="flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start">
                    <h3 className="text-white font-bold text-sm line-clamp-1">{course.title}</h3>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ml-2 whitespace-nowrap ${
                      course.difficulty === 'Entry' ? 'bg-green-500/20 text-green-400' :
                      course.difficulty === 'Intermediate' ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      {course.difficulty === 'Entry' ? '入门' : course.difficulty === 'Intermediate' ? '进阶' : '高阶'}
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mt-1">导师: {course.instructor}</p>
                </div>
                
                <div className="flex items-center gap-1 mt-2 text-slate-500 text-xs">
                  <Clock className="w-3 h-3" />
                  <span>{course.time}</span>
                </div>

                <div className="flex justify-between items-end mt-2">
                  <div className="flex gap-1">
                     {course.tags.slice(0, 1).map(tag => (
                       <span key={tag} className="text-[10px] text-slate-400 border border-slate-600 px-1 rounded">{tag}</span>
                     ))}
                  </div>
                  <button className="bg-pink-600 text-white text-xs font-bold px-4 py-1.5 rounded-full hover:bg-pink-500 transition-colors">
                    预约
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default TabCourses;
