import React, { useState } from 'react';
import BottomNav from './components/BottomNav';
import TabHome from './components/TabHome';
import TabCourses from './components/TabCourses';
import TabMembership from './components/TabMembership';
import TabProfile from './components/TabProfile';
import AIChatModal from './components/AIChatModal';
import { MOCK_USER } from './constants';
import { CourseCategory } from './types';

export default function App() {
  const [currentTab, setCurrentTab] = useState('home');
  // Pass a specific category to the course tab if navigated from Home
  const [selectedCategory, setSelectedCategory] = useState<CourseCategory>(CourseCategory.ALL);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);

  const handleHomeNavigation = (cat: CourseCategory) => {
    setSelectedCategory(cat);
    setCurrentTab('courses');
  };

  const renderContent = () => {
    switch (currentTab) {
      case 'home':
        return <TabHome onNavigate={handleHomeNavigation} />;
      case 'courses':
        return <TabCourses initialCategory={selectedCategory} />;
      case 'membership':
        return <TabMembership />;
      case 'profile':
        return <TabProfile user={MOCK_USER} onOpenAI={() => setIsAIModalOpen(true)} />;
      default:
        return <TabHome onNavigate={handleHomeNavigation} />;
    }
  };

  return (
    // Mobile Wrapper centered
    <div className="bg-black min-h-screen flex justify-center">
      <div className="w-full max-w-md bg-slate-900 min-h-screen relative shadow-2xl overflow-hidden">
        
        {/* Main Content Area */}
        <main className="h-full overflow-y-auto no-scrollbar scroll-smooth">
          {renderContent()}
        </main>

        {/* Bottom Navigation */}
        <BottomNav currentTab={currentTab} onChange={setCurrentTab} />

        {/* Modals */}
        <AIChatModal 
          isOpen={isAIModalOpen} 
          onClose={() => setIsAIModalOpen(false)} 
          user={MOCK_USER}
        />
      </div>
    </div>
  );
}
