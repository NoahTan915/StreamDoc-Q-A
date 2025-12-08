import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Home, Users, Layers, Library, Hash, Settings, ChevronDown, MessageSquare
} from "lucide-react";
import type { TabId } from "./app-shell";

interface SidebarProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  return (
    <div className="w-[260px] h-[100dvh] flex flex-col bg-[#0F0F11] text-zinc-400 border-r border-border/10 shrink-0">


      <ScrollArea className="flex-1 px-3">

        {/* Workspace */}
        <div className="mt-4 mb-6">
          <p className="px-3 text-[11px] font-semibold tracking-wider text-zinc-500 mb-2">WORKSPACE</p>
          <div className="space-y-0.5">
            <Button
              variant="ghost"
              onClick={() => onTabChange('knowledge-base')}
              className={`w-full justify-start h-9 px-3 ${activeTab === 'knowledge-base' ? 'bg-blue-600 text-white hover:bg-blue-600/90 hover:text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5'}`}
            >
              <Home className="size-4 mr-3" />
              Knowledge Base
            </Button>
            <Button
              variant="ghost"
              onClick={() => onTabChange('chat')}
              className={`w-full justify-start h-9 px-3 ${activeTab === 'chat' ? 'bg-blue-600 text-white hover:bg-blue-600/90 hover:text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5'}`}
            >
              <MessageSquare className="size-4 mr-3" />
              AI Chat
            </Button>

          </div>
        </div>

        {/* Projects */}
        <div className="mb-6">
          <p className="px-3 text-[11px] font-semibold tracking-wider text-zinc-500 mb-2">Past chats</p>
          <div className="space-y-0.5">
            <div className="w-full flex items-center h-9 px-3 text-sm text-zinc-400 hover:text-zinc-200 hover:bg-white/5 rounded-md cursor-pointer">
              <MessageSquare className="size-4 mr-3" />
              Chat
            </div>



          </div>
        </div>


      </ScrollArea>

      {/* Profile  */}
      <div className="p-4 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors">
        <div className="flex items-center gap-3">
          <Avatar className="size-8 rounded-md border border-white/10">
            <AvatarImage src="/avatar.png" alt="John Doe" />
            <AvatarFallback className="rounded-md bg-zinc-800 text-zinc-300 text-xs">JD</AvatarFallback>
          </Avatar>
          <span className="text-sm font-medium text-zinc-100">John Doe</span>
        </div>

      </div>
    </div>
  );
}
