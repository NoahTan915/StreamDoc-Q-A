"use client";

import { useCallback, useState } from "react";
import { Sidebar } from "@/components/sidebar";
import { KnowledgeBase } from "@/components/knowledge-base";
import { Chat } from "@/components/chat";

export type TabId = 'knowledge-base' | 'chat';

export function AppShell() {
  const [selectedSources, setSelectedSources] = useState<string[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeTab, setActiveTab] = useState<TabId>('knowledge-base');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleUploadSuccess = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  return (
    <div className="flex w-full h-[100dvh] overflow-hidden bg-background relative">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 md:hidden" 
          onClick={() => setIsSidebarOpen(false)} 
        />
      )}

      {/* Sidebar Container */}
      <div className={`
        fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 md:relative md:translate-x-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <Sidebar activeTab={activeTab} onTabChange={(tab) => {
          setActiveTab(tab);
          setIsSidebarOpen(false); // Close mobile sidebar after tab selection
        }} />
      </div>
      
      <div className="flex-1 min-w-0 bg-[#161618] flex flex-col relative">
        <div className={`absolute inset-0 transition-opacity duration-300 ${activeTab === 'knowledge-base' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}>
          <KnowledgeBase 
            selectedSources={selectedSources}
            onSelectionChange={setSelectedSources}
            refreshKey={refreshKey}
            onUploadSuccess={handleUploadSuccess}
            onMenuClick={() => setIsSidebarOpen(true)}
          />
        </div>
        <div className={`absolute inset-0 transition-opacity duration-300 ${activeTab === 'chat' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}>
          <Chat 
            selectedSources={selectedSources} 
            onMenuClick={() => setIsSidebarOpen(true)}
          />
        </div>
      </div>
    </div>
  );
}
