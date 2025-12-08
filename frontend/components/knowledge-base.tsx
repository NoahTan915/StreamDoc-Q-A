"use client";

import { useCallback, useEffect, useState } from "react";
import { FileText, RefreshCw, Plus, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PdfUpload } from "@/components/pdf-upload";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export interface DocumentMeta {
  id: string;
  filename: string;
  status: string;
  added: string;
  size: string;
}

interface KnowledgeBaseProps {
  selectedSources: string[];
  onSelectionChange: (sources: string[]) => void;
  refreshKey?: number;
  onUploadSuccess?: () => void;
  onMenuClick?: () => void;
}

export function KnowledgeBase({
  selectedSources,
  onSelectionChange,
  refreshKey = 0,
  onUploadSuccess,
  onMenuClick,
}: KnowledgeBaseProps) {
  const [documents, setDocuments] = useState<DocumentMeta[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/documents`);
      if (res.ok) {
        const data: { documents: DocumentMeta[] } = await res.json();
        setDocuments(data.documents);
      }
    } catch {
      /* backend may be offline */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments, refreshKey]);

  const toggleSource = useCallback(
    (source: string) => {
      onSelectionChange(
        selectedSources.includes(source)
          ? selectedSources.filter((s) => s !== source)
          : [...selectedSources, source],
      );
    },
    [selectedSources, onSelectionChange],
  );

  return (
    <div className="flex-1 min-w-0 border-r border-border/10 bg-[#0A0A0C] flex flex-col h-[100dvh]">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center px-4 py-3 border-b border-border/5 bg-[#161618]">
        <Button variant="ghost" size="icon" className="mr-2 text-zinc-400 hover:text-zinc-200" onClick={onMenuClick}>
          <Menu className="size-5" />
        </Button>
        <span className="font-semibold text-zinc-200">Knowledge Base</span>
      </div>

      <div className="flex-1 overflow-auto p-8">
        <h2 className="text-xl font-semibold text-zinc-100 tracking-tight mb-6">Upload Knowledge</h2>

        {/* Upload Area */}
        <div className="mb-10">
          <PdfUpload onUploadSuccess={onUploadSuccess} />
        </div>

        {/* Header for Table */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-2 text-sm text-zinc-400">
              <span>Home</span>
              <span className="text-zinc-600">&gt;</span>
              <span className="text-zinc-200 font-medium">Knowledge Base</span>
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              Click on a document to select it as context for the AI Chat.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-400">
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M4.5 5.5C4.5 4.94772 4.94772 4.5 5.5 4.5H9.5C10.0523 4.5 10.5 4.94772 10.5 5.5V9.5C10.5 10.0523 10.0523 10.5 9.5 10.5H5.5C4.94772 10.5 4.5 10.0523 4.5 9.5V5.5ZM5.5 3.5C4.39543 3.5 3.5 4.39543 3.5 5.5V9.5C3.5 10.6046 4.39543 11.5 5.5 11.5H9.5C10.6046 11.5 11.5 10.6046 11.5 9.5V5.5C11.5 4.39543 10.6046 3.5 9.5 3.5H5.5Z" fill="currentColor" fillRule="evenodd" clipRule="evenodd"></path>
              </svg>
            </Button>
            <Button className="h-8 bg-blue-600 hover:bg-blue-600/90 text-white text-xs px-4">
              <Plus className="size-3 mr-1.5" />
              Add New
            </Button>
          </div>
        </div>

        {/* Table Area */}
        {loading ? (
          <div className="flex items-center justify-center p-8 text-sm text-muted-foreground">
            <RefreshCw className="size-4 animate-spin mr-2" />
            Loading documents...
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center p-8 text-sm text-muted-foreground border border-border/5 rounded-xl bg-white/[0.02]">
            No documents indexed yet.
          </div>
        ) : (
          <div className="border border-border/10 rounded-xl overflow-hidden bg-[#0F0F11]">
            <Table>
              <TableHeader>
                <TableRow className="border-border/10 hover:bg-transparent">
                  <TableHead className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider h-10 px-4">
                    FILE NAME
                  </TableHead>
                  <TableHead className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider h-10 px-4">
                    STATUS
                  </TableHead>

                </TableRow>
              </TableHeader>
              <TableBody>
                {documents.map((doc) => {
                  const isSelected = selectedSources.includes(doc.id);
                  return (
                    <TableRow
                      key={doc.id}
                      className={`
                        border-border/10 cursor-pointer transition-colors
                        ${isSelected ? 'bg-blue-500/10 hover:bg-blue-500/15' : 'hover:bg-white/5'}
                      `}
                      onClick={() => toggleSource(doc.id)}
                    >
                      <TableCell className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className={`
                            size-4 rounded border flex items-center justify-center shrink-0 transition-colors
                            ${isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-zinc-700'}
                          `}>
                            {isSelected && <svg viewBox="0 0 24 24" fill="none" className="size-3" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>}
                          </div>
                          <div className={`p-1.5 rounded-md ${doc.filename.endsWith('.md') ? 'bg-orange-500/10 text-orange-400' : 'bg-blue-500/10 text-blue-400'}`}>
                            <FileText className="size-4" />
                          </div>
                          <span className="text-sm font-medium text-zinc-200">{doc.filename}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-3">
                        <Badge
                          variant="outline"
                          className={`text-[10px] uppercase font-semibold tracking-wider px-2 py-0 border-opacity-20
                            ${doc.status === 'Indexed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500' :
                              doc.status === 'Processing' ? 'bg-amber-500/10 text-amber-400 border-amber-500' :
                                'bg-zinc-500/10 text-zinc-400 border-zinc-500'}`
                          }
                        >
                          {doc.status}
                        </Badge>
                      </TableCell>

                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
